export type Band = 'delta' | 'theta' | 'alpha' | 'beta' | 'gamma';
export type NoiseColor = 'white' | 'pink' | 'brown';
export type Mode = 'binaural' | 'isochronic' | 'both';
export type Evidence = 'esplorativa' | 'preliminare' | 'moderata';
export type SceneId = 'lattice' | 'fluid' | 'flow' | 'graph' | 'nebula' | 'horizon';

/**
 * Solo struttura: frequenze, sintesi, colore, scena.
 * Tutta la prosa (sottotitolo, analogo, claim, meccanismo, evidenza, avvertenze)
 * vive nei dizionari in `src/i18n`, indicizzata per `id`.
 */
export interface Compound {
  id: string;
  code: string;
  name: string;
  band: Band;
  /** Battimento di entrainment in Hz: da `start` a `target` in `rampMin` minuti. */
  beat: { start: number; target: number; rampMin: number };
  /** Frequenza verso cui scende il battimento negli ultimi 90 s. */
  taperTo: number;
  carrier: number;
  mode: Mode;
  noise: { color: NoiseColor; gain: number };
  pad: {
    root: number;
    /** Intervalli in semitoni sopra la fondamentale. */
    intervals: number[];
    /** Detune in cents applicato a coppie di voci. */
    detune: number;
    lpf: number;
    /** Quota di riverbero, 0–1. */
    reverb: number;
    gain: number;
  };
  /** Pacer respiratorio: secondi per fase (inspira, trattieni, espira, pausa). */
  pacer?: { in: number; hold: number; out: number; rest: number };
  durations: number[];
  evidence: Evidence;
  palette: { core: string; glow: string; deep: string };
  scene: SceneId;
}

export const COMPOUNDS: Compound[] = [
  {
    id: 'claritas',
    code: 'NT-01',
    name: 'CLARITAS',
    band: 'beta',
    beat: { start: 14, target: 18, rampMin: 6 },
    taperTo: 10,
    carrier: 220,
    mode: 'both',
    noise: { color: 'brown', gain: 0.1 },
    pad: { root: 110, intervals: [0, 7, 12, 19], detune: 6, lpf: 1100, reverb: 0.22, gain: 0.16 },
    durations: [10, 20, 30, 45, 60],
    evidence: 'preliminare',
    palette: { core: '#5FE6FF', glow: '#B8F4FF', deep: '#0A2A33' },
    scene: 'lattice',
  },
  {
    id: 'serenum',
    code: 'NT-02',
    name: 'SERENUM',
    band: 'alpha',
    beat: { start: 12, target: 9, rampMin: 8 },
    taperTo: 8.5,
    carrier: 180,
    mode: 'binaural',
    noise: { color: 'pink', gain: 0.14 },
    pad: { root: 90, intervals: [0, 5, 12, 17], detune: 9, lpf: 700, reverb: 0.42, gain: 0.2 },
    pacer: { in: 4, hold: 2, out: 6, rest: 1 },
    durations: [10, 20, 30, 45, 60],
    evidence: 'preliminare',
    palette: { core: '#8FE3B0', glow: '#D6FFE7', deep: '#0C2A20' },
    scene: 'fluid',
  },
  {
    id: 'fluxus',
    code: 'NT-03',
    name: 'FLUXUS',
    band: 'alpha',
    beat: { start: 10, target: 12, rampMin: 12 },
    taperTo: 9,
    carrier: 160,
    mode: 'isochronic',
    noise: { color: 'brown', gain: 0.08 },
    pad: { root: 80, intervals: [0, 7, 14, 24], detune: 4, lpf: 950, reverb: 0.3, gain: 0.18 },
    durations: [20, 30, 45, 60],
    evidence: 'esplorativa',
    palette: { core: '#FFB05C', glow: '#FFE0BC', deep: '#2E1704' },
    scene: 'flow',
  },
  {
    id: 'mnemosyne',
    code: 'NT-04',
    name: 'MNEMOSYNE',
    band: 'gamma',
    beat: { start: 40, target: 40, rampMin: 3 },
    taperTo: 10,
    carrier: 240,
    mode: 'both',
    noise: { color: 'pink', gain: 0.06 },
    pad: { root: 120, intervals: [0, 7, 12, 16], detune: 3, lpf: 1400, reverb: 0.18, gain: 0.14 },
    durations: [10, 20, 30, 45],
    evidence: 'moderata',
    palette: { core: '#FF6BD6', glow: '#FFC4EF', deep: '#2A0A24' },
    scene: 'graph',
  },
  {
    id: 'nebula',
    code: 'NT-05',
    name: 'NEBULA',
    band: 'theta',
    beat: { start: 8, target: 5.5, rampMin: 10 },
    taperTo: 7,
    carrier: 136.1,
    mode: 'binaural',
    noise: { color: 'pink', gain: 0.18 },
    pad: { root: 68.05, intervals: [0, 10, 15, 22], detune: 14, lpf: 520, reverb: 0.62, gain: 0.22 },
    durations: [15, 25, 40],
    evidence: 'esplorativa',
    palette: { core: '#B08CFF', glow: '#E3D6FF', deep: '#190A33' },
    scene: 'nebula',
  },
  {
    id: 'somnus',
    code: 'NT-06',
    name: 'SOMNUS',
    band: 'delta',
    beat: { start: 6, target: 2, rampMin: 15 },
    taperTo: 1.2,
    carrier: 110,
    mode: 'binaural',
    noise: { color: 'brown', gain: 0.22 },
    pad: { root: 55, intervals: [0, 7, 12, 19], detune: 5, lpf: 380, reverb: 0.5, gain: 0.2 },
    pacer: { in: 4, hold: 4, out: 8, rest: 2 },
    durations: [20, 45, 90],
    evidence: 'preliminare',
    palette: { core: '#5A7CFF', glow: '#C3CEFF', deep: '#080B26' },
    scene: 'horizon',
  },
];

export function findCompound(id: string): Compound | undefined {
  return COMPOUNDS.find((c) => c.id === id);
}
