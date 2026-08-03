import { engine } from '../audio/engine';
import { BAND_HZ, BAND_STATE, findCompound } from '../data/compounds';
import { el, hz } from '../lib/util';
import { go, href } from '../router';
import { getDuration, getPrefs, setDuration, setPrefs } from '../state';
import { chips, docBlock, slider, specRow, toggle } from './components';

export function renderLeaflet(root: HTMLElement, id: string): () => void {
  const c = findCompound(id);
  if (!c) {
    go({ name: 'catalog' });
    return () => {};
  }

  const rootStyle = document.documentElement.style;
  rootStyle.setProperty('--core', c.palette.core);
  rootStyle.setProperty('--glow', c.palette.glow);
  rootStyle.setProperty('--deep', c.palette.deep);

  const prefs = getPrefs();
  let minutes = getDuration(c.id, c.durations);
  let headphones = prefs.headphones;

  const modeLabel = () => {
    if (!headphones) return 'tono isocrono (sostituisce il binaurale)';
    if (c.mode === 'both') return 'binaurale + isocrono';
    return c.mode === 'binaural' ? 'binaurale' : 'isocrono';
  };

  const modeValue = el('span', { class: 'spec__val', text: modeLabel() });

  const left = el('div', {}, [
    el('span', { class: 'leaflet__code', text: `${c.code} · ${c.subtitle}` }),
    el('h1', { class: 'leaflet__name', text: c.name }),
    el('p', { class: 'leaflet__claim', text: c.claim }),

    el('div', { class: 'spec' }, [
      specRow('Composizione', `portante ${hz(c.carrier, 1)}`),
      specRow(
        'Battimento',
        c.beat.start === c.beat.target
          ? `${hz(c.beat.target)} fisso`
          : `${hz(c.beat.start)} → ${hz(c.beat.target)} in ${c.beat.rampMin} min`,
      ),
      specRow('Banda', `${c.band} · ${BAND_HZ[c.band]} · ${BAND_STATE[c.band]}`),
      el('div', { class: 'spec__row' }, [
        el('span', { class: 'label', text: 'Modalità' }),
        modeValue,
      ]),
      specRow('Letto', `rumore ${c.noise.color}`, true),
      specRow('Analogo', c.analog, true),
    ]),

    el('div', { class: 'docs', style: 'margin-top:var(--s12)' }, [
      docBlock('Meccanismo', el('p', { text: c.mechanism })),
      docBlock(
        'Evidenza',
        el('div', {}, [
          el('p', {}, [
            el('span', { class: `badge badge--${c.evidence}`, text: c.evidence }),
          ]),
          el('p', { text: c.evidenceNote }),
        ]),
      ),
      docBlock(
        'Avvertenze',
        el(
          'ul',
          { class: 'warn' },
          c.warnings.map((w) => el('li', { text: w })),
        ),
      ),
    ]),

    el('a', { class: 'back', href: href({ name: 'catalog' }), text: '← Tutti i composti' }),
  ]);

  const cta = el('button', { class: 'cta', type: 'button' }, [
    el('span', { text: 'Assumi dose' }),
    el('span', { text: '→', 'aria-hidden': 'true' }),
  ]);

  // L'AudioContext va aperto DENTRO il gesto: se aspettassimo il cambio di rotta
  // il browser lo terrebbe sospeso e la sessione partirebbe muta.
  cta.addEventListener('click', () => {
    const p = getPrefs();
    void engine
      .start({
        compound: c,
        minutes,
        headphones,
        pacer: p.pacer,
        volume: p.volume,
      })
      .catch(() => {
        /* la sessione mostrerà il fallback con tocco esplicito */
      });
    go({ name: 'session', id: c.id, minutes });
  });

  const controls = el('div', { class: 'admin__body' }, [
    chips({
      label: 'Posologia',
      options: c.durations,
      value: minutes,
      suffix: ' min',
      onChange: (v) => {
        minutes = v;
        setDuration(c.id, v);
      },
    }),
    slider({
      label: 'Volume',
      value: prefs.volume,
      onInput: (v) => setPrefs({ volume: v }),
    }),
    el('div', {}, [
      toggle({
        label: 'Cuffie',
        hint: 'Il battimento binaurale esiste solo in cuffia. Senza, viene sostituito da un tono isocrono.',
        value: headphones,
        onChange: (v) => {
          headphones = v;
          setPrefs({ headphones: v });
          modeValue.textContent = modeLabel();
        },
      }),
      toggle({
        label: 'Visual calmo',
        hint: 'Niente pulsazioni rapide, moto ridotto, bloom disattivato.',
        value: prefs.calmVisual,
        onChange: (v) => setPrefs({ calmVisual: v }),
      }),
      ...(c.pacer
        ? [
            toggle({
              label: 'Pacer respiratorio',
              hint: `Onda che si gonfia e si ritira su un ciclo ${c.pacer.in}-${c.pacer.hold}-${c.pacer.out}.`,
              value: prefs.pacer,
              onChange: (v) => setPrefs({ pacer: v }),
            }),
          ]
        : []),
    ]),
    cta,
  ]);

  const right = el('aside', { class: 'admin' }, [
    el('div', { class: 'admin__head' }, [
      el('span', { class: 'label', text: 'Somministrazione' }),
      el('span', { class: 'label', text: c.code }),
    ]),
    controls,
  ]);

  const page = el('div', { class: 'shell' }, [
    el('header', { class: 'topbar' }, [
      el('a', {
        class: 'topbar__mark',
        href: href({ name: 'catalog' }),
        text: 'Neurotone',
      }),
      el('span', {
        class: 'topbar__meta',
        text: `${c.code} · ${c.band} · ${hz(c.beat.target)}`,
      }),
    ]),
    el('div', { class: 'leaflet' }, [left, right]),
  ]);

  root.append(page);
  window.scrollTo(0, 0);

  return () => page.remove();
}
