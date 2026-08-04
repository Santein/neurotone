import { engine } from '../audio/engine';
import { findCompound } from '../data/compounds';
import { fill, getLang, L } from '../i18n';
import { el, hz } from '../lib/util';
import { go } from '../router';
import { getDuration, getPrefs, setDuration, setPrefs } from '../state';
import { deviceCounts, fetchCounts, formatCount, recordDose } from '../stats/counter';
import { backButton, chips, docBlock, langSwitch, slider, specRow, toggle } from './components';

export function renderLeaflet(root: HTMLElement, id: string): () => void {
  const c = findCompound(id);
  if (!c) {
    go({ name: 'catalog' });
    return () => {};
  }

  const t = L();
  const text = t.compounds[c.id as keyof typeof t.compounds];

  const rootStyle = document.documentElement.style;
  rootStyle.setProperty('--core', c.palette.core);
  rootStyle.setProperty('--glow', c.palette.glow);
  rootStyle.setProperty('--deep', c.palette.deep);

  const prefs = getPrefs();
  let minutes = getDuration(c.id, c.durations);
  let headphones = prefs.headphones;

  const goBack = () => go({ name: 'catalog' });

  const modeLabel = () => {
    if (!headphones) return t.modes.substituted;
    if (c.mode === 'both') return t.modes.both;
    return c.mode === 'binaural' ? t.modes.binaural : t.modes.isochronic;
  };

  const modeValue = el('span', { class: 'spec__val', text: modeLabel() });

  // ——— quante volte questo composto è stato assunto
  const takenValue = el('span', {
    class: 'taken__value num',
    text: formatCount(deviceCounts().byCompound[c.id] ?? 0, getLang()),
  });
  const taken = el('div', { class: 'taken' }, [
    takenValue,
    el('span', { class: 'label', text: t.leaflet.timesTaken }),
  ]);

  let alive = true;
  void fetchCounts().then((counts) => {
    if (alive) takenValue.textContent = formatCount(counts.byCompound[c.id] ?? 0, getLang());
  });

  const warnings = [...t.sharedWarnings, ...text.warnings];

  const left = el('div', {}, [
    el('span', { class: 'leaflet__code', text: `${c.code} · ${text.subtitle}` }),
    el('h1', { class: 'leaflet__name', text: c.name }),
    el('p', { class: 'leaflet__claim', text: text.claim }),

    el('div', { class: 'spec' }, [
      specRow(t.leaflet.composition, `${t.leaflet.carrier} ${hz(c.carrier, 1)}`),
      specRow(
        t.leaflet.beat,
        c.beat.start === c.beat.target
          ? `${hz(c.beat.target)} ${t.leaflet.fixed}`
          : `${hz(c.beat.start)} → ${hz(c.beat.target)} ${t.leaflet.rampIn} ${c.beat.rampMin} ${t.common.minutes}`,
      ),
      specRow(
        t.leaflet.band,
        `${t.bands[c.band].name} · ${t.bands[c.band].range} · ${t.bands[c.band].state}`,
      ),
      el('div', { class: 'spec__row' }, [
        el('span', { class: 'label', text: t.leaflet.mode }),
        modeValue,
      ]),
      specRow(t.leaflet.bed, `${t.leaflet.noiseBed} ${t.noise[c.noise.color]}`, true),
      specRow(t.leaflet.analogue, text.analog, true),
    ]),

    el('div', { class: 'docs', style: 'margin-top:var(--s12)' }, [
      docBlock(t.leaflet.mechanism, el('p', { text: text.mechanism })),
      docBlock(
        t.leaflet.evidence,
        el('div', {}, [
          el('p', {}, [
            el('span', {
              class: `badge badge--${c.evidence}`,
              text: t.evidenceLevels[c.evidence],
            }),
          ]),
          el('p', { text: text.evidence }),
        ]),
      ),
      docBlock(
        t.leaflet.warnings,
        el(
          'ul',
          { class: 'warn' },
          warnings.map((w) => el('li', { text: w })),
        ),
      ),
    ]),

    el('div', { class: 'leaflet__foot' }, [backButton(goBack)]),
  ]);

  const cta = el('button', { class: 'cta', type: 'button' }, [
    el('span', { text: t.leaflet.takeDose }),
    el('span', { text: '→', 'aria-hidden': 'true' }),
  ]);

  // L'AudioContext va aperto DENTRO il gesto: se aspettassimo il cambio di rotta
  // il browser lo terrebbe sospeso e la sessione partirebbe muta.
  cta.addEventListener('click', () => {
    const p = getPrefs();
    void engine
      .start({ compound: c, minutes, headphones, pacer: p.pacer, volume: p.volume })
      .catch(() => {
        /* la sessione mostrerà il fallback con tocco esplicito */
      });
    void recordDose(c.id);
    go({ name: 'session', id: c.id, minutes });
  });

  const pacerCycle = c.pacer ? `${c.pacer.in}-${c.pacer.hold}-${c.pacer.out}` : '';

  const controls = el('div', { class: 'admin__body' }, [
    chips({
      label: t.leaflet.dosage,
      options: c.durations,
      value: minutes,
      suffix: ` ${t.common.minutes}`,
      onChange: (v) => {
        minutes = v;
        setDuration(c.id, v);
      },
    }),
    slider({
      label: t.leaflet.volume,
      value: prefs.volume,
      onInput: (v) => setPrefs({ volume: v }),
    }),
    el('div', {}, [
      toggle({
        label: t.leaflet.headphones,
        hint: t.leaflet.headphonesHint,
        value: headphones,
        onChange: (v) => {
          headphones = v;
          setPrefs({ headphones: v });
          modeValue.textContent = modeLabel();
        },
      }),
      toggle({
        label: t.leaflet.calm,
        hint: t.leaflet.calmHint,
        value: prefs.calmVisual,
        onChange: (v) => setPrefs({ calmVisual: v }),
      }),
      ...(c.pacer
        ? [
            toggle({
              label: t.leaflet.pacer,
              hint: fill(t.leaflet.pacerHint, { cycle: pacerCycle }),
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
      el('span', { class: 'label', text: t.leaflet.administration }),
      el('span', { class: 'label', text: c.code }),
    ]),
    controls,
    taken,
  ]);

  const page = el('div', { class: 'shell' }, [
    el('header', { class: 'topbar' }, [
      backButton(goBack),
      el('div', { class: 'topbar__right' }, [
        el('span', {
          class: 'topbar__meta',
          text: `${c.code} · ${t.bands[c.band].name} · ${hz(c.beat.target)}`,
        }),
        langSwitch(),
      ]),
    ]),
    el('div', { class: 'leaflet' }, [left, right]),
  ]);

  root.append(page);
  window.scrollTo(0, 0);

  return () => {
    alive = false;
    page.remove();
  };
}
