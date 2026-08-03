import type { EngineState } from '../audio/AudioEngine';
import { BAND_HZ, COMPOUNDS, type Compound } from '../data/compounds';
import { el, hz } from '../lib/util';
import { getPrefs } from '../state';
import { href } from '../router';
import { Stage } from '../visual/Stage';
import { docBlock } from './components';

/**
 * L'hero è alimentato da un frame sintetico: nessun AudioContext viene aperto
 * prima di un gesto dell'utente, ma la scena deve comunque essere viva.
 * Le uniform di colore vengono interpolate verso il composto sotto il cursore.
 */
function idleProvider(): () => { audio: ReturnType<typeof idleAudio>; state: EngineState } {
  const t0 = performance.now();
  return () => {
    const t = (performance.now() - t0) / 1000;
    return { audio: idleAudio(t), state: idleState(t) };
  };
}

function idleAudio(t: number) {
  const s = (f: number, p = 0) => 0.5 + 0.5 * Math.sin(t * f + p);
  return {
    bass: 0.25 + 0.2 * s(0.21),
    lowMid: 0.3 + 0.22 * s(0.17, 1.2),
    mid: 0.22 + 0.18 * s(0.29, 2.4),
    high: 0.12 + 0.12 * s(0.37, 0.7),
    rms: 0.3 + 0.14 * s(0.13, 3.1),
  };
}

function idleState(t: number): EngineState {
  return {
    running: false,
    paused: false,
    phase: 'complete',
    elapsed: 0,
    remaining: 0,
    progress: 0,
    beatHz: 1.4,
    beatPhase: t * 1.4,
    carrier: 0,
    pacer: null,
  };
}

function card(c: Compound): HTMLAnchorElement {
  const a = el('a', {
    class: 'card',
    href: href({ name: 'leaflet', id: c.id }),
    'data-id': c.id,
    'aria-label': `${c.code} ${c.name} — ${c.claim}`,
  }) as HTMLAnchorElement;

  a.style.setProperty('--card-core', c.palette.core);
  a.style.borderBottom = 'none';

  a.append(
    el('div', { class: 'card__head' }, [
      el('span', { class: 'card__code', text: c.code }),
      el('span', {
        class: `badge badge--${c.evidence}`,
        text: `evidenza ${c.evidence}`,
      }),
    ]),
    el('h3', { class: 'card__name', text: c.name }),
    el('p', { class: 'card__claim', text: c.claim }),
    el('div', { class: 'card__spec' }, [
      el('span', { text: 'banda' }),
      el('b', { text: `${c.band} · ${BAND_HZ[c.band]}` }),
      el('span', { text: 'battimento' }),
      el('b', { text: hz(c.beat.target) }),
      el('span', { text: 'analogo' }),
      el('b', { text: c.analog }),
    ]),
  );

  return a;
}

export function renderCatalog(root: HTMLElement): () => void {
  document.documentElement.style.setProperty('--core', COMPOUNDS[0].palette.core);

  const canvasHost = el('div', { class: 'hero__canvas' });
  const hero = el('div', { class: 'hero' }, [
    canvasHost,
    el('div', { class: 'hero__mask' }),
    el('div', { class: 'hero__text' }, [
      el('h1', { text: 'Sei composti. Nessuna molecola. Solo onde.' }),
      el('p', {
        text:
          'Ogni composto è un protocollo di entrainment uditivo sintetizzato in tempo reale, con una scena generativa agganciata alla stessa fase del battimento.',
      }),
    ]),
  ]);

  const grid = el('div', { class: 'catalog' });
  const cards = COMPOUNDS.map(card);
  cards.forEach((c) => grid.append(c));

  const page = el('div', {}, [
    el('div', { class: 'shell' }, [
      el('header', { class: 'topbar' }, [
        el('span', { class: 'topbar__mark', text: 'Neurotone' }),
        el('span', { class: 'topbar__meta', text: 'Sonic nootropics · v1.0' }),
      ]),
    ]),
    hero,
    el('div', { class: 'shell' }, [
      grid,
      el('div', { class: 'docs' }, [
        docBlock(
          'Metodo',
          el('div', {}, [
            el('p', {
              html:
                'L’ipotesi di <strong>brainwave entrainment</strong> è che una stimolazione periodica a frequenza <em>f</em> porti l’attività elettrocorticale a oscillare alla stessa frequenza. Ogni composto sceglie una banda, ci arriva con una rampa lenta e poi la mantiene.',
            }),
            el('p', {
              html:
                'Il <strong>battimento binaurale</strong> nasce nel complesso olivare superiore dalla differenza fra le due orecchie: richiede cuffie. Il <strong>tono isocrono</strong> è una modulazione d’ampiezza a impulsi netti, produce in EEG un entrainment più marcato e funziona anche in altoparlante.',
            }),
            el('p', {
              html:
                'Niente file audio: portanti, pad, riverbero e rumore sono generati nel browser. Il visual non legge solo lo spettro — la pulsazione principale è la <strong>fase esatta del battimento</strong>, calcolata dal clock audio, quindi senza latenza né sfasamento.',
            }),
          ]),
        ),
        docBlock(
          'Evidenza',
          el('div', {}, [
            el('p', {
              html:
                'È mista, e vale la pena dirlo qui invece che in fondo. I <strong>40 Hz in banda gamma</strong> hanno il supporto migliore: il training con battimenti a quella frequenza riduce l’<em>attentional blink</em>, e studi pilota riportano effetti su memoria e umore.',
            }),
            el('p', {
              html:
                'Una review su quattordici studi trova però esiti incoerenti — cinque a favore, otto contro, uno misto. E uno studio del 2021 ha osservato il miglioramento dell’attenzione a 40 Hz <em>senza</em> rilevare in EEG l’entrainment neurale atteso: l’effetto comportamentale potrebbe esserci per un’altra via.',
            }),
            el('p', {
              text:
                'Ogni composto dichiara il proprio livello. “Esplorativa” significa esattamente quello: un’ipotesi di lavoro, non un risultato.',
            }),
          ]),
        ),
        docBlock(
          'Avvertenze',
          el('ul', { class: 'warn' }, [
            el('li', {
              text: 'Non è un dispositivo medico. Non diagnostica, non cura, non sostituisce alcuna terapia.',
            }),
            el('li', { text: 'Non usare durante la guida o l’uso di macchinari.' }),
            el('li', {
              text: 'In caso di epilessia fotosensibile, attiva “Visual calmo” o tieni lo schermo spento: l’audio funziona da solo.',
            }),
            el('li', {
              text: 'Parti a volume basso. Il limiter è sempre inserito, ma l’ascolto prolungato in cuffia ad alto volume danneggia l’udito.',
            }),
            el('li', {
              text: 'Nessun dato lascia il tuo browser: niente account, niente analytics, niente cookie.',
            }),
          ]),
        ),
      ]),
    ]),
  ]);

  root.append(page);

  // ——— hero 3D
  let stage: Stage | null = null;
  try {
    stage = new Stage(canvasHost, COMPOUNDS[0], getPrefs().calmVisual, idleProvider());
    stage.start();
  } catch {
    // Nessun contesto WebGL: il catalogo resta perfettamente leggibile senza.
    canvasHost.remove();
  }

  const setPalette = (c: Compound) => {
    stage?.setPalette(c.palette);
    document.documentElement.style.setProperty('--core', c.palette.core);
    document.documentElement.style.setProperty('--glow', c.palette.glow);
    document.documentElement.style.setProperty('--deep', c.palette.deep);
  };

  cards.forEach((a, i) => {
    const c = COMPOUNDS[i];
    a.addEventListener('pointerenter', () => setPalette(c));
    a.addEventListener('focus', () => setPalette(c));
  });

  return () => {
    stage?.dispose();
    page.remove();
  };
}
