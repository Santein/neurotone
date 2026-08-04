import { AudioAnalysis } from '../audio/AudioAnalysis';
import { engine } from '../audio/engine';
import { findCompound, type Compound } from '../data/compounds';
import { fill, L } from '../i18n';
import { clamp, el, hhmmss, hz, mmss } from '../lib/util';
import { go } from '../router';
import { getPrefs, setPrefs } from '../state';
import { recordDose } from '../stats/counter';
import { Stage, type FrameData } from '../visual/Stage';

const IDLE_MS = 6000;

export function renderSession(root: HTMLElement, id: string, minutes: number): () => void {
  const c = findCompound(id);
  if (!c) {
    go({ name: 'catalog' });
    return () => {};
  }

  const t = L();

  const rootStyle = document.documentElement.style;
  rootStyle.setProperty('--core', c.palette.core);
  rootStyle.setProperty('--glow', c.palette.glow);
  rootStyle.setProperty('--deep', c.palette.deep);

  const prefs = getPrefs();
  const analysis = new AudioAnalysis(engine.analyser);
  let last = performance.now();

  // ——— DOM
  const canvasHost = el('div', { class: 'session__canvas' });

  const phaseValue = el('b', { text: '—' });
  const phaseEl = el('span', { class: 'session__phase' }, [
    el('span', { text: `${c.code} · ${c.name}` }),
    phaseValue,
  ]);

  const exitBtn = el('button', { class: 'ctrl ctrl--exit', type: 'button' }, [
    el('span', { text: '←', 'aria-hidden': 'true' }),
    el('span', { text: t.session.exit }),
  ]);
  const pauseBtn = el('button', {
    class: 'ctrl',
    type: 'button',
    text: t.session.pause,
    'aria-pressed': 'false',
  });

  const volume = el('input', {
    class: 'slider',
    type: 'range',
    min: '0',
    max: '100',
    step: '1',
    value: String(Math.round(prefs.volume * 100)),
    'aria-label': t.leaflet.volume,
  });

  const timer = el('div', { class: 'timer num', text: mmss(minutes * 60) });

  // Nodi separati e riscritti solo quando il valore cambia: rigenerare l'HTML a
  // ogni tick forzava un reparse e un layout, ed è la causa dei micro-scatti.
  const roBeat = el('b', { text: '—' });
  const roCarrier = el('span', { text: `fc ${c.carrier.toFixed(1)} Hz` });
  const roElapsed = el('span', { text: '00:00:00' });
  const readout = el('div', { class: 'readout' }, [
    roBeat,
    el('span', { text: ' · ' }),
    roCarrier,
    el('br'),
    roElapsed,
    el('span', { text: ` · ${t.bands[c.band].name}` }),
  ]);

  const bar = el('div', { class: 'progress__bar' });
  const live = el('div', { class: 'sr-only', role: 'status', 'aria-live': 'polite' });

  const ui = el('div', { class: 'session__ui', 'data-idle': 'false' }, [
    el('div', { class: 'session__top' }, [
      phaseEl,
      el('div', { class: 'controls' }, [
        el('div', { class: 'volume' }, [volume]),
        pauseBtn,
        exitBtn,
      ]),
    ]),
    el('div', {}),
    el('div', { class: 'session__foot' }, [el('div', {}, [timer]), readout]),
  ]);

  const outro = el('div', { class: 'outro', 'data-on': 'false' });

  const page = el('div', { class: 'session' }, [
    canvasHost,
    ui,
    el('div', { class: 'progress' }, [bar]),
    outro,
    live,
  ]);

  root.append(page);
  document.body.style.overflow = 'hidden';

  // ——— visual
  const frame: FrameData = {
    audio: { bass: 0, lowMid: 0, mid: 0, high: 0, rms: 0 },
    state: engine.getState(),
  };

  let stage: Stage | null = null;
  try {
    stage = new Stage(canvasHost, c, prefs.calmVisual, () => {
      const now = performance.now();
      const dt = clamp((now - last) / 1000, 0, 0.1);
      last = now;
      analysis.setAnalyser(engine.analyser);
      frame.audio = analysis.sample(dt);
      frame.state = engine.getState();
      return frame;
    });
    stage.start();
  } catch {
    canvasHost.remove();
  }

  // ——— fallback: ricarico o link diretto, senza il gesto che apre l'audio
  let gate: HTMLElement | null = null;
  if (engine.sessionKey !== `${c.id}:${minutes}`) {
    const startBtn = el('button', { class: 'cta', type: 'button' }, [
      el('span', { text: t.session.start }),
      el('span', { text: '→', 'aria-hidden': 'true' }),
    ]);
    startBtn.addEventListener('click', () => {
      const p = getPrefs();
      void engine.start({
        compound: c,
        minutes,
        headphones: p.headphones,
        pacer: p.pacer,
        volume: p.volume,
      });
      void recordDose(c.id);
      gate?.remove();
      gate = null;
    });

    const backBtn = el('button', { class: 'ctrl', type: 'button' }, [
      el('span', { text: '←', 'aria-hidden': 'true' }),
      el('span', { text: t.common.back }),
    ]);
    backBtn.addEventListener('click', () => go({ name: 'catalog' }));

    gate = el('div', { class: 'gate' }, [
      el('div', { class: 'gate__panel' }, [
        el('div', { class: 'gate__head' }, [
          el('span', { class: 'label', text: c.code }),
          el('span', { class: 'label', text: `${minutes} ${t.common.minutes}` }),
        ]),
        el('div', { class: 'gate__body' }, [
          el('p', { text: t.session.startBody }),
          startBtn,
          el('div', { class: 'gate__foot' }, [backBtn]),
        ]),
      ]),
    ]);
    page.append(gate);
  }

  // ——— controlli
  volume.addEventListener('input', () => {
    const v = Number(volume.value) / 100;
    engine.setVolume(v);
    setPrefs({ volume: v });
  });

  pauseBtn.addEventListener('click', () => {
    void engine.togglePause().then((paused) => {
      pauseBtn.textContent = paused ? t.session.resume : t.session.pause;
      pauseBtn.setAttribute('aria-pressed', String(paused));
    });
  });

  const leave = () => {
    void engine.stop();
    go({ name: 'catalog' });
  };
  exitBtn.addEventListener('click', leave);

  const onKey = (e: KeyboardEvent) => {
    if (e.key === 'Escape') leave();
    if (e.key === ' ' && e.target === document.body) {
      e.preventDefault();
      pauseBtn.click();
    }
  };
  window.addEventListener('keydown', onKey);

  // ——— dissolvenza dell'interfaccia
  let idleTimer = 0;
  let idle = false;
  const wake = () => {
    // scrivere l'attributo a ogni pointermove invalidava lo stile di un overlay
    // a schermo intero decine di volte al secondo
    if (idle) {
      idle = false;
      ui.setAttribute('data-idle', 'false');
    }
    window.clearTimeout(idleTimer);
    idleTimer = window.setTimeout(() => {
      idle = true;
      ui.setAttribute('data-idle', 'true');
    }, IDLE_MS);
  };
  wake();
  page.addEventListener('pointermove', wake, { passive: true });
  page.addEventListener('pointerdown', wake, { passive: true });
  window.addEventListener('keydown', wake);

  // ——— chiusura
  let finished = false;
  const finish = () => {
    if (finished) return;
    finished = true;
    idle = true;
    ui.setAttribute('data-idle', 'true');
    outro.append(...outroContent(c, minutes));
    outro.setAttribute('data-on', 'true');
  };
  engine.onEnd = finish;

  // ——— tick di stato: si legge spesso, si scrive solo quando cambia qualcosa
  let lastTimer = '';
  let lastPhase = '';
  let lastBeat = '';
  let lastElapsed = '';
  let lastBar = -1;
  let announced = -1;

  const tick = window.setInterval(() => {
    const s = engine.getState();
    if (!s.running) return;

    const nextTimer = s.remaining >= 3600 ? hhmmss(s.remaining) : mmss(s.remaining);
    if (nextTimer !== lastTimer) {
      lastTimer = nextTimer;
      timer.textContent = nextTimer;
    }

    const pct = Math.round(s.progress * 1000) / 10;
    if (pct !== lastBar) {
      lastBar = pct;
      bar.style.width = `${pct}%`;
    }

    const label = t.session.phases[s.phase];
    const pacer = s.pacer && getPrefs().pacer ? ` · ${t.session.pacer[s.pacer.stage]}` : '';
    const nextPhase = s.paused ? t.session.paused : label + pacer;
    if (nextPhase !== lastPhase) {
      lastPhase = nextPhase;
      phaseValue.textContent = nextPhase;
    }

    const nextBeat = `Δ ${s.beatHz.toFixed(1)} Hz`;
    if (nextBeat !== lastBeat) {
      lastBeat = nextBeat;
      roBeat.textContent = nextBeat;
    }

    const nextElapsed = `${hhmmss(s.elapsed)} ${t.session.elapsed}`;
    if (nextElapsed !== lastElapsed) {
      lastElapsed = nextElapsed;
      roElapsed.textContent = nextElapsed;
    }

    // annuncio ogni cinque minuti: al secondo sarebbe inutilizzabile con uno screen reader
    const five = Math.floor(s.remaining / 300);
    if (five !== announced && s.remaining > 60) {
      announced = five;
      live.textContent = fill(t.session.announce, {
        n: Math.ceil(s.remaining / 60),
        phase: label,
      });
    }

    if (s.phase === 'complete') finish();
  }, 250);

  function outroContent(compound: Compound, mins: number): Node[] {
    const again = el('button', { class: 'ctrl', type: 'button' }, [
      el('span', { text: '←', 'aria-hidden': 'true' }),
      el('span', { text: t.session.outroBack }),
    ]);
    again.addEventListener('click', () => go({ name: 'catalog' }));

    return [
      el('span', { class: 'label', text: `${compound.code} · ${compound.name}` }),
      el('div', { class: 'outro__stat', text: `${mins}:00` }),
      el('p', { text: t.session.outroTitle }),
      el('p', { text: t.session.outroBody }),
      el('p', {
        class: 'label',
        text: `${t.bands[compound.band].name} · ${hz(compound.beat.target)}`,
      }),
      el('div', { class: 'outro__actions' }, [again]),
    ];
  }

  return () => {
    window.clearInterval(tick);
    window.clearTimeout(idleTimer);
    window.removeEventListener('keydown', onKey);
    window.removeEventListener('keydown', wake);
    engine.onEnd = null;
    void engine.stop();
    stage?.dispose();
    page.remove();
    document.body.style.overflow = '';
  };
}
