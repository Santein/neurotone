import { read, write } from '../lib/storage';
import { en, type Dict } from './en';
import { it } from './it';

export type Lang = 'en' | 'it';

const DICTS: Record<Lang, Dict> = { en, it };

/** L'inglese è la lingua primaria: default e fallback. */
export const DEFAULT_LANG: Lang = 'en';

export const LANGS: Array<{ code: Lang; label: string; name: string }> = [
  { code: 'en', label: 'EN', name: en.name },
  { code: 'it', label: 'IT', name: it.name },
];

type Listener = (lang: Lang) => void;
const listeners = new Set<Listener>();

let current: Lang = normalise(read<string>('lang', DEFAULT_LANG));

function normalise(v: string): Lang {
  return v === 'it' ? 'it' : DEFAULT_LANG;
}

/** Dizionario corrente. Si legge al momento del render, non si memorizza. */
export function L(): Dict {
  return DICTS[current];
}

export function getLang(): Lang {
  return current;
}

export function setLang(lang: Lang): void {
  const next = normalise(lang);
  if (next === current) return;
  current = next;
  write('lang', next);
  applyHtmlLang();
  listeners.forEach((fn) => fn(next));
}

export function onLang(fn: Listener): () => void {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

export function applyHtmlLang(): void {
  document.documentElement.lang = L().htmlLang;
}

/** Sostituisce i segnaposto `{nome}`. */
export function fill(template: string, params: Record<string, string | number>): string {
  return template.replace(/\{(\w+)\}/g, (m, k) =>
    k in params ? String(params[k]) : m,
  );
}

export type { Dict } from './en';
