import type { Compound } from '../data/compounds';
import { clamp, semitone } from '../lib/util';
import { createNoiseBuffer } from './nodes/noise';
import { createImpulseResponse } from './nodes/reverb';
import {
  buildSchedule,
  FADE_IN_SEC,
  FADE_OUT_SEC,
  FrequencySchedule,
  taperStart,
} from './schedule';

export type Phase = 'priming' | 'sustain' | 'taper' | 'complete';
export type PacerStage = 'in' | 'hold' | 'out' | 'rest';

export interface SessionOptions {
  compound: Compound;
  minutes: number;
  headphones: boolean;
  pacer: boolean;
  volume: number;
}

export interface EngineState {
  running: boolean;
  paused: boolean;
  phase: Phase;
  elapsed: number;
  remaining: number;
  progress: number;
  beatHz: number;
  /** Fase del battimento in cicli; la parte frazionaria guida la pulsazione visiva. */
  beatPhase: number;
  carrier: number;
  pacer: { stage: PacerStage; t: number } | null;
}

const IDLE: EngineState = {
  running: false,
  paused: false,
  phase: 'complete',
  elapsed: 0,
  remaining: 0,
  progress: 0,
  beatHz: 0,
  beatPhase: 0,
  carrier: 0,
  pacer: null,
};

export class AudioEngine {
  private ctx: AudioContext | null = null;
  private outGain!: GainNode;   // volume utente
  private envGain!: GainNode;   // fade di sessione
  private analyserNode!: AnalyserNode;

  private sources: Array<AudioScheduledSourceNode> = [];
  private nodes: AudioNode[] = [];

  private opts: SessionOptions | null = null;
  private schedule: FrequencySchedule | null = null;
  private t0 = 0;
  private durationSec = 0;
  private ended = false;
  private paused = false;

  private pacerGain: GainNode | null = null;
  private pacerNext = 0;
  private pacerTimer: number | null = null;

  onEnd: (() => void) | null = null;

  // Oggetti riusati: `getState()` viene chiamato a ogni frame, allocare qui
  // produce spazzatura costante e un GC che si vede come micro-scatto.
  private readonly state: EngineState = { ...IDLE };
  private readonly pacerState: { stage: PacerStage; t: number } = { stage: 'in', t: 0 };

  get analyser(): AnalyserNode | null {
    return this.ctx ? this.analyserNode : null;
  }

  get context(): AudioContext | null {
    return this.ctx;
  }

  /** Identifica la sessione in corso, così la schermata può riattaccarsi invece di riavviare. */
  get sessionKey(): string | null {
    return this.opts && this.ctx ? `${this.opts.compound.id}:${this.opts.minutes}` : null;
  }

  // ————————————————————————————————————————————————————————— avvio

  /** Va chiamato dentro un gesto utente: i browser non aprono l'AudioContext altrimenti. */
  async start(opts: SessionOptions): Promise<void> {
    await this.stop();

    const Ctor = window.AudioContext ?? (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    const ctx = new Ctor({ latencyHint: 'playback' });
    this.ctx = ctx;
    this.opts = opts;
    this.ended = false;
    this.paused = false;
    if (ctx.state === 'suspended') await ctx.resume();

    const c = opts.compound;
    this.durationSec = opts.minutes * 60;
    this.schedule = buildSchedule(c.beat, c.taperTo, this.durationSec);
    const t0 = ctx.currentTime + 0.08;
    this.t0 = t0;

    // ——— catena di uscita: limiter sempre inserito, a monte dell'uscita
    const limiter = ctx.createDynamicsCompressor();
    limiter.threshold.value = -6;
    limiter.knee.value = 0;
    limiter.ratio.value = 20;
    limiter.attack.value = 0.003;
    limiter.release.value = 0.25;

    this.outGain = ctx.createGain();
    this.outGain.gain.value = clamp(opts.volume, 0, 1);

    this.envGain = ctx.createGain();
    this.envGain.gain.setValueAtTime(0.0001, t0);
    this.envGain.gain.exponentialRampToValueAtTime(1, t0 + FADE_IN_SEC);
    // discesa finale
    const fadeStart = Math.max(t0 + FADE_IN_SEC + 1, t0 + this.durationSec - FADE_OUT_SEC);
    this.envGain.gain.setValueAtTime(1, fadeStart);
    this.envGain.gain.exponentialRampToValueAtTime(0.0001, t0 + this.durationSec);

    this.analyserNode = ctx.createAnalyser();
    this.analyserNode.fftSize = 512;
    this.analyserNode.smoothingTimeConstant = 0.82;

    const bus = ctx.createGain();
    bus.connect(this.envGain);
    this.envGain.connect(this.outGain);
    this.outGain.connect(limiter);
    limiter.connect(this.analyserNode);
    limiter.connect(ctx.destination);
    this.nodes.push(limiter, this.outGain, this.envGain, bus, this.analyserNode);

    // Senza cuffie il battimento binaurale non esiste: nasce dalla differenza fra le
    // due orecchie. Lo sostituiamo con un tono isocrono, che funziona in altoparlante.
    const wantBinaural = opts.headphones && (c.mode === 'binaural' || c.mode === 'both');
    const wantIso = c.mode === 'isochronic' || c.mode === 'both' || !opts.headphones;
    const isoDepth = c.mode === 'isochronic' ? 1 : opts.headphones ? 0.55 : 0.8;

    if (wantBinaural) this.buildBinaural(ctx, bus, c, t0);
    if (wantIso) this.buildIsochronic(ctx, bus, c, t0, isoDepth);
    this.buildPad(ctx, bus, c, t0);
    this.buildNoise(ctx, bus, c, t0);
    if (opts.pacer && c.pacer) this.buildPacer(ctx, bus, c, t0);

    this.sources.forEach((s) => s.start(t0));

    // Chiusura: qui il fade è già a zero da un pezzo.
    window.setTimeout(() => {
      if (!this.ended && this.ctx === ctx) {
        this.ended = true;
        this.onEnd?.();
      }
    }, (this.durationSec + 0.5) * 1000);
  }

  // ————————————————————————————————————————————————————————— voci

  private rampParam(param: AudioParam, t0: number, map: (f: number) => number): void {
    const pts = this.schedule!.points;
    param.setValueAtTime(map(pts[0].f), t0);
    for (let i = 1; i < pts.length; i++) {
      param.linearRampToValueAtTime(map(pts[i].f), t0 + pts[i].t);
    }
  }

  private buildBinaural(ctx: AudioContext, bus: GainNode, c: Compound, t0: number): void {
    const gain = ctx.createGain();
    gain.gain.value = 0.3;
    gain.connect(bus);

    for (const side of [-1, 1] as const) {
      const osc = ctx.createOscillator();
      osc.type = 'sine';
      // portante centrata: ±Δ/2 per orecchio, così la sensazione di altezza non si sposta
      this.rampParam(osc.frequency, t0, (f) => c.carrier + (side * f) / 2);
      const panner = ctx.createStereoPanner();
      panner.pan.value = side;
      osc.connect(panner).connect(gain);
      this.sources.push(osc);
      this.nodes.push(panner);
    }
    this.nodes.push(gain);
  }

  private buildIsochronic(
    ctx: AudioContext,
    bus: GainNode,
    c: Compound,
    t0: number,
    depth: number,
  ): void {
    const osc = ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(c.carrier * 1.5, t0);

    // VCA: la sinusoide dell'LFO passa per un waveshaper che la trasforma in un impulso
    // asimmetrico — mezzo ciclo di silenzio, mezzo di bump arrotondato. È questo profilo
    // netto a produrre in EEG un entrainment più marcato del battimento binaurale.
    const vca = ctx.createGain();
    vca.gain.value = 0.04 * depth;

    const shaper = ctx.createWaveShaper();
    const N = 1024;
    const curve = new Float32Array(N);
    for (let i = 0; i < N; i++) {
      const x = (i / (N - 1)) * 2 - 1;
      curve[i] = Math.pow(Math.max(0, x), 1.8);
    }
    shaper.curve = curve;

    const lfo = ctx.createOscillator();
    lfo.type = 'sine';
    this.rampParam(lfo.frequency, t0, (f) => f);

    const lfoDepth = ctx.createGain();
    lfoDepth.gain.value = 0.34 * depth;

    lfo.connect(shaper).connect(lfoDepth).connect(vca.gain);
    osc.connect(vca).connect(bus);

    this.sources.push(osc, lfo);
    this.nodes.push(vca, shaper, lfoDepth);
  }

  private buildPad(ctx: AudioContext, bus: GainNode, c: Compound, t0: number): void {
    const sum = ctx.createGain();
    sum.gain.value = c.pad.gain / Math.max(1, c.pad.intervals.length);

    const lpf = ctx.createBiquadFilter();
    lpf.type = 'lowpass';
    lpf.frequency.value = c.pad.lpf;
    lpf.Q.value = 0.6;

    // respiro lentissimo del filtro: il pad non resta mai identico a se stesso
    const lfo = ctx.createOscillator();
    lfo.type = 'sine';
    lfo.frequency.value = 0.031;
    const lfoAmt = ctx.createGain();
    lfoAmt.gain.value = c.pad.lpf * 0.34;
    lfo.connect(lfoAmt).connect(lpf.frequency);
    this.sources.push(lfo);

    for (const n of c.pad.intervals) {
      const f = semitone(c.pad.root, n);
      for (const dir of [-1, 1] as const) {
        const osc = ctx.createOscillator();
        osc.type = 'triangle';
        osc.frequency.value = f;
        osc.detune.value = dir * c.pad.detune;
        const pan = ctx.createStereoPanner();
        pan.pan.value = dir * 0.45;
        osc.connect(pan).connect(sum);
        this.sources.push(osc);
        this.nodes.push(pan);
      }
    }

    sum.connect(lpf);

    const dry = ctx.createGain();
    dry.gain.value = 1 - c.pad.reverb;
    lpf.connect(dry).connect(bus);

    if (c.pad.reverb > 0.01) {
      const conv = ctx.createConvolver();
      conv.buffer = createImpulseResponse(ctx, 2.4 + c.pad.reverb * 3, 3.4);
      const wet = ctx.createGain();
      wet.gain.value = c.pad.reverb * 1.1;
      lpf.connect(conv).connect(wet).connect(bus);
      this.nodes.push(conv, wet);
    }

    // ingresso morbido del pad, oltre al fade generale
    sum.gain.setValueAtTime(0.0001, t0);
    sum.gain.exponentialRampToValueAtTime(
      c.pad.gain / Math.max(1, c.pad.intervals.length),
      t0 + FADE_IN_SEC * 1.6,
    );

    this.nodes.push(sum, lpf, dry, lfoAmt);
  }

  private buildNoise(ctx: AudioContext, bus: GainNode, c: Compound, t0: number): void {
    const src = ctx.createBufferSource();
    src.buffer = createNoiseBuffer(ctx, c.noise.color);
    src.loop = true;

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = c.noise.color === 'brown' ? 2200 : 6500;
    filter.Q.value = 0.5;

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, t0);
    gain.gain.exponentialRampToValueAtTime(c.noise.gain, t0 + FADE_IN_SEC);

    src.connect(filter).connect(gain).connect(bus);
    this.sources.push(src);
    this.nodes.push(filter, gain);
  }

  private buildPacer(ctx: AudioContext, bus: GainNode, c: Compound, t0: number): void {
    const p = c.pacer!;
    const src = ctx.createBufferSource();
    src.buffer = createNoiseBuffer(ctx, 'pink', 4);
    src.loop = true;

    const band = ctx.createBiquadFilter();
    band.type = 'bandpass';
    band.frequency.value = 420;
    band.Q.value = 0.9;

    const gain = ctx.createGain();
    gain.gain.value = 0.0001;

    src.connect(band).connect(gain).connect(bus);
    this.sources.push(src);
    this.nodes.push(band, gain);

    this.pacerGain = gain;
    this.pacerNext = t0;

    const cycle = p.in + p.hold + p.out + p.rest;
    const peak = 0.075;

    // Scheduler a lookahead. Se il contesto è sospeso `currentTime` si ferma e questo
    // ciclo smette da solo di produrre eventi: nessuna deriva dopo una pausa.
    const tick = () => {
      if (!this.ctx || this.ended) return;
      const now = this.ctx.currentTime;
      const limit = this.t0 + this.durationSec;
      while (this.pacerNext < now + 6 && this.pacerNext < limit) {
        const s = this.pacerNext;
        gain.gain.setValueAtTime(0.0001, s);
        gain.gain.linearRampToValueAtTime(peak, s + p.in);
        gain.gain.setValueAtTime(peak, s + p.in + p.hold);
        gain.gain.linearRampToValueAtTime(0.0001, s + p.in + p.hold + p.out);
        this.pacerNext += cycle;
      }
    };
    tick();
    this.pacerTimer = window.setInterval(tick, 2000);
  }

  // ————————————————————————————————————————————————————————— controlli

  setVolume(v: number): void {
    if (!this.ctx) return;
    this.outGain.gain.setTargetAtTime(clamp(v, 0, 1), this.ctx.currentTime, 0.05);
  }

  async togglePause(): Promise<boolean> {
    if (!this.ctx) return false;
    // suspend() congela anche `currentTime`: tempo trascorso, rampe programmate e fase
    // del battimento restano allineati senza contabilità aggiuntiva.
    if (this.paused) {
      await this.ctx.resume();
      this.paused = false;
    } else {
      await this.ctx.suspend();
      this.paused = true;
    }
    return this.paused;
  }

  async stop(): Promise<void> {
    if (this.pacerTimer !== null) {
      clearInterval(this.pacerTimer);
      this.pacerTimer = null;
    }
    const ctx = this.ctx;
    if (!ctx) return;
    this.ended = true;
    this.ctx = null;

    try {
      if (ctx.state === 'suspended') await ctx.resume();
      const now = ctx.currentTime;
      this.envGain.gain.cancelScheduledValues(now);
      this.envGain.gain.setTargetAtTime(0.0001, now, 0.12);
      await new Promise((r) => setTimeout(r, 420));
      this.sources.forEach((s) => {
        try {
          s.stop();
        } catch {
          /* già fermato */
        }
      });
      this.nodes.forEach((n) => n.disconnect());
      this.sources.forEach((n) => n.disconnect());
      await ctx.close();
    } catch {
      /* il contesto era già chiuso */
    }

    this.sources = [];
    this.nodes = [];
    this.pacerGain = null;
    this.schedule = null;
    this.opts = null;
  }

  // ————————————————————————————————————————————————————————— stato

  getState(): EngineState {
    const s = this.state;
    const ctx = this.ctx;
    if (!ctx || !this.schedule || !this.opts) {
      Object.assign(s, IDLE);
      return s;
    }

    const elapsed = clamp(ctx.currentTime - this.t0, 0, this.durationSec);
    const remaining = this.durationSec - elapsed;
    const tp = taperStart(this.durationSec);

    let phase: Phase = 'sustain';
    if (elapsed >= this.durationSec - 0.05) phase = 'complete';
    else if (elapsed >= tp) phase = 'taper';
    else if (elapsed < Math.min(this.opts.compound.beat.rampMin * 60, this.durationSec * 0.4))
      phase = 'priming';

    let pacer: EngineState['pacer'] = null;
    const p = this.opts.compound.pacer;
    if (p && this.pacerGain) {
      const q = this.pacerState;
      const cycle = p.in + p.hold + p.out + p.rest;
      const u = elapsed % cycle;
      if (u < p.in) {
        q.stage = 'in';
        q.t = u / p.in;
      } else if (u < p.in + p.hold) {
        q.stage = 'hold';
        q.t = (u - p.in) / p.hold;
      } else if (u < p.in + p.hold + p.out) {
        q.stage = 'out';
        q.t = (u - p.in - p.hold) / p.out;
      } else {
        q.stage = 'rest';
        q.t = (u - p.in - p.hold - p.out) / p.rest;
      }
      pacer = q;
    }

    s.running = true;
    s.paused = this.paused;
    s.phase = phase;
    s.elapsed = elapsed;
    s.remaining = remaining;
    s.progress = elapsed / this.durationSec;
    s.beatHz = this.schedule.freqAt(elapsed);
    s.beatPhase = this.schedule.phaseAt(elapsed);
    s.carrier = this.opts.compound.carrier;
    s.pacer = pacer;
    return s;
  }
}
