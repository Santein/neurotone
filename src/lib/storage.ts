const NS = 'neurotone:';

/** localStorage tollerante: in navigazione privata o con storage bloccato non deve far esplodere nulla. */
export function read<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(NS + key);
    return raw === null ? fallback : (JSON.parse(raw) as T);
  } catch {
    return fallback;
  }
}

export function write(key: string, value: unknown): void {
  try {
    localStorage.setItem(NS + key, JSON.stringify(value));
  } catch {
    /* storage non disponibile: la preferenza vale solo per questa visita */
  }
}
