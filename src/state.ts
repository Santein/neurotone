import { read, write } from './lib/storage';
import { prefersReducedMotion } from './lib/util';

export interface Prefs {
  headphones: boolean;
  calmVisual: boolean;
  pacer: boolean;
  volume: number;
  /** Ultima durata scelta, per composto. */
  durations: Record<string, number>;
  onboarded: boolean;
}

const DEFAULTS: Prefs = {
  headphones: true,
  calmVisual: prefersReducedMotion(),
  pacer: true,
  volume: 0.45,
  durations: {},
  onboarded: false,
};

type Listener = (p: Prefs) => void;

const listeners = new Set<Listener>();
let prefs: Prefs = { ...DEFAULTS, ...read<Partial<Prefs>>('prefs', {}) };

export const getPrefs = (): Prefs => prefs;

export function setPrefs(patch: Partial<Prefs>): void {
  prefs = { ...prefs, ...patch };
  write('prefs', prefs);
  listeners.forEach((fn) => fn(prefs));
}

export function onPrefs(fn: Listener): () => void {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

/** Dose scelta per un composto, con fallback sulla durata mediana disponibile. */
export function getDuration(id: string, options: number[]): number {
  const saved = prefs.durations[id];
  return saved && options.includes(saved) ? saved : options[Math.floor(options.length / 2)];
}

export function setDuration(id: string, minutes: number): void {
  setPrefs({ durations: { ...prefs.durations, [id]: minutes } });
}
