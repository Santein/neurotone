import type { EngineState } from '../audio/AudioEngine';
import { COMPOUNDS, type Compound } from '../data/compounds';
import { fill, getLang, L } from '../i18n';
import { el, hz } from '../lib/util';
import { href } from '../router';
import { getPrefs } from '../state';
import { deviceCounts, fetchCounts, formatCount, remoteConfigured } from '../stats/counter';
import { Stage, type FrameData } from '../visual/Stage';
import { docBlock, langSwitch } from './components';

/**
 * L'hero è alimentato da un frame sintetico: nessun AudioContext viene aperto
 * prima di un gesto dell'utente, ma la scena deve comunque essere viva.
 * Le uniform di colore vengono interpolate verso il composto sotto il cursore.
 */
function idleProvider(): () => FrameData {
  const t0 = performance.now();
  const audio = { bass: 0, lowMid: 0, mid: 0, high: 0, rms: 0 };
  const state: EngineState = {
    running: false,
    paused: false,
    phase: 'complete',
    elapsed: 0,
    remaining: 0,
    progress: 0,
    beatHz: 1.4,
    beatPhase: 0,
    carrier: 0,
    pacer: null,
  };

  return () => {
    const t = (performance.now() - t0) / 1000;
    const s = (f: number, p = 0) => 0.5 + 0.5 * Math.sin(t * f + p);
    audio.bass = 0.25 + 0.2 * s(0.21);
    audio.lowMid = 0.3 + 0.22 * s(0.17, 1.2);
    audio.mid = 0.22 + 0.18 * s(0.29, 2.4);
    audio.high = 0.12 + 0.12 * s(0.37, 0.7);
    audio.rms = 0.3 + 0.14 * s(0.13, 3.1);
    state.beatPhase = t * 1.4;
    return { audio, state };
  };
}

function card(c: Compound): HTMLAnchorElement {
  const t = L();
  const text = t.compounds[c.id as keyof typeof t.compounds];

  const a = el('a', {
    class: 'card',
    href: href({ name: 'leaflet', id: c.id }),
    'data-id': c.id,
    'aria-label': `${c.code} ${c.name} — ${text.claim}`,
  }) as HTMLAnchorElement;

  a.style.setProperty('--card-core', c.palette.core);
  a.style.borderBottom = 'none';

  a.append(
    el('div', { class: 'card__head' }, [
      el('span', { class: 'card__code', text: c.code }),
      el('span', {
        class: `badge badge--${c.evidence}`,
        text: fill(t.catalog.evidenceBadge, { level: t.evidenceLevels[c.evidence] }),
      }),
    ]),
    el('h3', { class: 'card__name', text: c.name }),
    el('p', { class: 'card__claim', text: text.claim }),
    el('div', { class: 'card__spec' }, [
      el('span', { text: t.catalog.specBand }),
      el('b', { text: `${t.bands[c.band].name} · ${t.bands[c.band].range}` }),
      el('span', { text: t.catalog.specBeat }),
      el('b', { text: hz(c.beat.target) }),
      el('span', { text: t.catalog.specAnalogue }),
      el('b', { text: text.analog }),
    ]),
  );

  return a;
}

export function renderCatalog(root: HTMLElement): () => void {
  const t = L();
  document.documentElement.style.setProperty('--core', COMPOUNDS[0].palette.core);

  const canvasHost = el('div', { class: 'hero__canvas' });

  // ——— contatore globale delle dosi
  const local = deviceCounts();
  const odoValue = el('span', {
    class: 'odometer__value num',
    text: formatCount(local.total, getLang()),
  });
  const odoLabel = el('span', {
    class: 'label',
    text: remoteConfigured ? t.catalog.dosesTaken : t.catalog.dosesLocal,
  });
  const odometer = el('div', { class: 'odometer' }, [odoValue, odoLabel]);

  let alive = true;
  void fetchCounts().then((counts) => {
    if (!alive) return;
    odoValue.textContent = formatCount(counts.total, getLang());
    odoLabel.textContent =
      counts.source === 'remote' ? t.catalog.dosesTaken : t.catalog.dosesLocal;
  });

  const hero = el('div', { class: 'hero' }, [
    canvasHost,
    el('div', { class: 'hero__mask' }),
    el('div', { class: 'hero__text' }, [
      el('h1', { text: t.catalog.heroTitle }),
      el('p', { text: t.catalog.heroBody }),
      odometer,
    ]),
  ]);

  const grid = el('div', { class: 'catalog' });
  const cards = COMPOUNDS.map(card);
  cards.forEach((c) => grid.append(c));

  const page = el('div', {}, [
    el('div', { class: 'shell' }, [
      el('header', { class: 'topbar' }, [
        el('span', { class: 'topbar__mark', text: t.common.brand }),
        el('div', { class: 'topbar__right' }, [
          el('span', { class: 'topbar__meta', text: t.common.tagline }),
          langSwitch(),
        ]),
      ]),
    ]),
    hero,
    el('div', { class: 'shell' }, [
      grid,
      el('div', { class: 'docs' }, [
        docBlock(
          t.catalog.methodTitle,
          el('div', {}, [
            el('p', { html: t.catalog.methodP1 }),
            el('p', { html: t.catalog.methodP2 }),
            el('p', { html: t.catalog.methodP3 }),
          ]),
        ),
        docBlock(
          t.catalog.evidenceTitle,
          el('div', {}, [
            el('p', { html: t.catalog.evidenceP1 }),
            el('p', { html: t.catalog.evidenceP2 }),
            el('p', { text: t.catalog.evidenceP3 }),
          ]),
        ),
        docBlock(
          t.catalog.warningsTitle,
          el(
            'ul',
            { class: 'warn' },
            t.catalog.warnings.map((w) => el('li', { text: w })),
          ),
        ),
      ]),
    ]),
  ]);

  root.append(page);

  // ——— hero 3D
  let stage: Stage | null = null;
  try {
    // L'hero è una fascia decorativa dietro al testo, non la sessione: gira a
    // risoluzione e densità ridotte, senza bloom. Alla sessione resta tutto.
    stage = new Stage(canvasHost, COMPOUNDS[0], getPrefs().calmVisual, idleProvider(), {
      dprCap: 1.25,
      particleScale: 0.55,
      bloom: false,
    });
    stage.start();
  } catch {
    // Nessun contesto WebGL: il catalogo resta perfettamente leggibile senza.
    canvasHost.remove();
  }

  // Scrivere una custom property su :root invalida lo stile dell'intero documento.
  // È l'effetto voluto, ma va pagato una volta per composto, non a ogni evento.
  let paletteId = '';
  const setPalette = (c: Compound) => {
    stage?.setPalette(c.palette);
    if (paletteId === c.id) return;
    paletteId = c.id;
    const s = document.documentElement.style;
    s.setProperty('--core', c.palette.core);
    s.setProperty('--glow', c.palette.glow);
    s.setProperty('--deep', c.palette.deep);
  };

  cards.forEach((a, i) => {
    const c = COMPOUNDS[i];
    a.addEventListener('pointerenter', () => setPalette(c));
    a.addEventListener('focus', () => setPalette(c));
  });

  return () => {
    alive = false;
    stage?.dispose();
    page.remove();
  };
}
