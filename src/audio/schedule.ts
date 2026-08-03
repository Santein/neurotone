export interface Breakpoint {
  /** Secondi dall'inizio della sessione. */
  t: number;
  /** Frequenza di battimento in Hz. */
  f: number;
}

/**
 * Programma di frequenza lineare a tratti.
 *
 * Serve a due cose contemporaneamente, e devono restare coerenti:
 *  - programmare le rampe su `AudioParam` (motore audio);
 *  - ricavare la fase esatta del battimento per il visual, senza passare dall'FFT.
 *
 * La fase è l'INTEGRALE della frequenza, non `t · f(t)`: durante una rampa le due
 * cose divergono e la pulsazione visiva scatterebbe.
 */
export class FrequencySchedule {
  private readonly pts: Breakpoint[];
  /** Fase cumulata (in cicli) all'inizio di ogni segmento. */
  private readonly cum: number[];

  constructor(points: Breakpoint[]) {
    this.pts = [...points].sort((a, b) => a.t - b.t);
    this.cum = new Array(this.pts.length).fill(0);
    for (let i = 1; i < this.pts.length; i++) {
      const a = this.pts[i - 1];
      const b = this.pts[i];
      // area del trapezio: durata × frequenza media
      this.cum[i] = this.cum[i - 1] + (b.t - a.t) * ((a.f + b.f) / 2);
    }
  }

  get points(): readonly Breakpoint[] {
    return this.pts;
  }

  freqAt(t: number): number {
    const p = this.pts;
    if (t <= p[0].t) return p[0].f;
    const last = p[p.length - 1];
    if (t >= last.t) return last.f;
    for (let i = 1; i < p.length; i++) {
      if (t <= p[i].t) {
        const a = p[i - 1];
        const b = p[i];
        const span = b.t - a.t;
        return span <= 0 ? b.f : a.f + (b.f - a.f) * ((t - a.t) / span);
      }
    }
    return last.f;
  }

  /** Fase in cicli (la parte frazionaria è la posizione dentro il ciclo corrente). */
  phaseAt(t: number): number {
    const p = this.pts;
    if (t <= p[0].t) return 0;
    const lastIdx = p.length - 1;
    const last = p[lastIdx];
    if (t >= last.t) return this.cum[lastIdx] + (t - last.t) * last.f;
    for (let i = 1; i < p.length; i++) {
      if (t <= p[i].t) {
        const a = p[i - 1];
        const b = p[i];
        const span = b.t - a.t;
        const dt = t - a.t;
        if (span <= 0) return this.cum[i];
        return this.cum[i - 1] + a.f * dt + ((b.f - a.f) * dt * dt) / (2 * span);
      }
    }
    return this.cum[lastIdx];
  }
}

/** Fasi della sessione. Il taper occupa gli ultimi 90 s (o un quinto, se più corta). */
export const TAPER_SEC = 90;
export const FADE_IN_SEC = 8;
export const FADE_OUT_SEC = 20;

export function taperStart(durationSec: number): number {
  return Math.max(durationSec * 0.6, durationSec - TAPER_SEC);
}

/**
 * Costruisce il programma del battimento: rampa di priming, plateau, discesa finale.
 */
export function buildSchedule(
  beat: { start: number; target: number; rampMin: number },
  taperTo: number,
  durationSec: number,
): FrequencySchedule {
  const ramp = Math.min(beat.rampMin * 60, durationSec * 0.4);
  const tp = taperStart(durationSec);
  const pts: Breakpoint[] = [{ t: 0, f: beat.start }];
  if (ramp > 0.5) pts.push({ t: ramp, f: beat.target });
  if (tp > ramp + 1) pts.push({ t: tp, f: beat.target });
  pts.push({ t: durationSec, f: taperTo });
  return new FrequencySchedule(pts);
}
