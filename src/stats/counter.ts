import { read, write } from '../lib/storage';

/**
 * Contatore delle dosi assunte.
 *
 * Backend opzionale su Firestore, via API REST — nessuna dipendenza aggiunta al bundle.
 * Se le variabili d'ambiente non ci sono, o la rete fallisce, il contatore continua a
 * funzionare in locale: il sito non deve mai rompersi per un numero decorativo.
 */

const PROJECT = import.meta.env.VITE_FIREBASE_PROJECT_ID as string | undefined;
const API_KEY = import.meta.env.VITE_FIREBASE_API_KEY as string | undefined;

export const remoteConfigured = Boolean(PROJECT && API_KEY);

const BASE = 'https://firestore.googleapis.com/v1';
const DOC_PATH = `projects/${PROJECT}/databases/(default)/documents/stats/doses`;
const TIMEOUT_MS = 6000;

export interface Counts {
  total: number;
  byCompound: Record<string, number>;
  /** `remote` = numero globale; `local` = solo questo dispositivo. */
  source: 'remote' | 'local';
}

const field = (id: string) => `c_${id}`;

// ————————————————————————————————————————————————— locale

function localCounts(): Counts {
  const stored = read<{ total: number; byCompound: Record<string, number> }>('doses', {
    total: 0,
    byCompound: {},
  });
  return { total: stored.total, byCompound: stored.byCompound, source: 'local' };
}

function bumpLocal(id: string): Counts {
  const c = localCounts();
  c.total += 1;
  c.byCompound[id] = (c.byCompound[id] ?? 0) + 1;
  write('doses', { total: c.total, byCompound: c.byCompound });
  return c;
}

/** Dosi assunte su questo dispositivo, indipendentemente dal backend. */
export function deviceCounts(): Counts {
  return localCounts();
}

// ————————————————————————————————————————————————— remoto

async function request(url: string, init?: RequestInit): Promise<unknown> {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), TIMEOUT_MS);
  try {
    const res = await fetch(url, { ...init, signal: ctrl.signal });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return await res.json();
  } finally {
    clearTimeout(timer);
  }
}

const int = (v: unknown): number => {
  if (v && typeof v === 'object' && 'integerValue' in v) {
    return Number((v as { integerValue: string }).integerValue) || 0;
  }
  return 0;
};

function parseDoc(json: unknown): Counts {
  const fields =
    (json as { fields?: Record<string, unknown> } | null)?.fields ?? {};
  const byCompound: Record<string, number> = {};
  for (const [k, v] of Object.entries(fields)) {
    if (k.startsWith('c_')) byCompound[k.slice(2)] = int(v);
  }
  return { total: int(fields.total), byCompound, source: 'remote' };
}

/** Legge il totale globale. Se il backend non è configurato o non risponde, torna il locale. */
export async function fetchCounts(): Promise<Counts> {
  if (!remoteConfigured) return localCounts();
  try {
    return parseDoc(await request(`${BASE}/${DOC_PATH}?key=${API_KEY}`));
  } catch {
    return localCounts();
  }
}

/**
 * Registra una dose. Incrementa sempre il contatore locale; in più, se il backend
 * è configurato, esegue un `increment` atomico su Firestore e restituisce i valori
 * aggiornati che la commit stessa riporta indietro — nessuna seconda lettura.
 */
export async function recordDose(id: string): Promise<Counts> {
  const local = bumpLocal(id);
  if (!remoteConfigured) return local;

  try {
    const body = {
      writes: [
        {
          transform: {
            document: DOC_PATH,
            fieldTransforms: [
              { fieldPath: 'total', increment: { integerValue: '1' } },
              { fieldPath: field(id), increment: { integerValue: '1' } },
            ],
          },
        },
      ],
    };

    const json = (await request(
      `${BASE}/projects/${PROJECT}/databases/(default)/documents:commit?key=${API_KEY}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      },
    )) as { writeResults?: Array<{ transformResults?: unknown[] }> };

    const results = json.writeResults?.[0]?.transformResults ?? [];
    if (results.length < 2) return local;

    return {
      total: int(results[0]),
      byCompound: { ...local.byCompound, [id]: int(results[1]) },
      source: 'remote',
    };
  } catch {
    return local;
  }
}

/** Separatore di migliaia coerente con la lingua scelta. */
export function formatCount(n: number, lang: string): string {
  return new Intl.NumberFormat(lang === 'it' ? 'it-IT' : 'en-US').format(n);
}
