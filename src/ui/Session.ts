import { AudioAnalysis } from '../audio/AudioAnalysis';
import { engine } from '../audio/engine';
import { findCompound, type Compound } from '../data/compounds';
import { clamp, el, hhmmss, hz, mmss } from '../lib/util';
import { go } from '../router';
import { getPrefs, setPrefs } from '../state';
import { Stage } from '../visual/Stage';

const IDLE_MS = 6000;

const PHASE_LABEL: Record<string, string> = {
  priming: 'Priming',
  sustain: 'Sustain',
  taper: 'Taper',
  complete: 'Completa',
};

const PACER_LABEL: Record<string, string> = {
  in: 'Inspira',
  hold: 'Trattieni',
  out: 'Espira',
  rest: 'Pausa',
};

export function renderSession(root: HTMLElement, id: string, minutes: number): () => void {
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
  const analysis = new AudioAnalysis(engine.analyser);
  let last = performance.now();

  // ——— DOM
  const canvasHost = el('div', { class: 'session__canvas' });

  const phaseEl = el('span', { class: 'session__phase' }, [
    el('span', { text: `${c.code} · ${c.name}` }),
    el('b', { text: '—' }),
  ]);

  const exitBtn = el('button', { class: 'ctrl', type: 'button', text: 'Esci' });
  const pauseBtn = el('button', {
    class: 'ctrl',
    type: 'button',
    text: 'Pausa',
    'aria-pressed': 'false',
  });

  const volume = el('input', {
    class: 'slider',
    type: 'range',
    min: '0',
    max: '100',
    step: '1',
    value: String(Math.round(prefs.volume * 100)),
    'aria-label': 'Volume',
  });

  const timer = el('div', { class: 'timer num', text: mmss(minutes * 60) });
  const readout = el('div', { class: 'readout' });
  const bar = el('div', { class: 'progress__bar' });
  const live = el('div', { class: 'sr-only', role: 'status', 'aria-live': 'polite' });

  const ui = el('div', { class: 'session__ui', 'data-idle': 'false' }, [
    el('div', { class: 'session__top' }, [
      phaseEl,
      el('div', { class: 'controls' }, [
        el('div', { class: 'volume' }, [volume]),
        pauseBtn,
        exitBtn,
      ]),
    ]),
    el('div', {}),
    el('div', { class: 'session__foot' }, [
      el('div', {}, [timer]),
      readout,
    ]),
  ]);

  const outro = el('div', { class: 'outro', 'data-on': 'false' });

  const page = el('div', { class: 'session' }, [
    canvasHost,
    ui,
    el('div', { class: 'progress' }, [bar]),
    outro,
    live,
  ]);

  root.append(page);
  document.body.style.overflow = 'hidden';

  // ——— visual
  let stage: Stage | null = null;
  try {
    stage = new Stage(canvasHost, c, prefs.calmVisual, () => {
      const now = performance.now();
      const dt = clamp((now - last) / 1000, 0, 0.1);
      last = now;
      analysis.setAnalyser(engine.analyser);
      return { audio: analysis.sample(dt), state: engine.getState() };
    });
    stage.start();
  } catch {
    canvasHost.remove();
  }

  // ——— fallback: ricarico o link diretto, senza il gesto che apre l'audio
  let gate: HTMLElement | null = null;
  if (engine.sessionKey !== `${c.id}:${minutes}`) {
    const startBtn = el('button', { class: 'cta', type: 'button' }, [
      el('span', { text: 'Avvia sessione' }),
      el('span', { text: '→', 'aria-hidden': 'true' }),
    ]);
    startBtn.addEventListener('click', () => {
      const p = getPrefs();
      void engine.start({
        compound: c,
        minutes,
        headphones: p.headphones,
        pacer: p.pacer,
        volume: p.volume,
      });
      gate?.remove();
      gate = null;
    });

    gate = el('div', { class: 'gate' }, [
      el('div', { class: 'gate__panel' }, [
        el('div', { class: 'gate__head' }, [
          el('span', { class: 'label', text: c.code }),
          el('span', { class: 'label', text: `${minutes} min` }),
        ]),
        el('div', { class: 'gate__body' }, [
          el('p', {
            text: 'Il browser apre l’audio solo dopo un tocco. Un click e la sessione parte.',
          }),
          startBtn,
        ]),
      ]),
    ]);
    page.append(gate);
  }

  // ——— controlli
  volume.addEventListener('input', () => {
    const v = Number(volume.value) / 100;
    engine.setVolume(v);
    setPrefs({ volume: v });
  });

  pauseBtn.addEventListener('click', () => {
    void engine.togglePause().then((paused) => {
      pauseBtn.textContent = paused ? 'Riprendi' : 'Pausa';
      pauseBtn.setAttribute('aria-pressed', String(paused));
    });
  });

  const leave = () => {
    void engine.stop();
    go({ name: 'catalog' });
  };
  exitBtn.addEventListener('click', leave);

  const onKey = (e: KeyboardEvent) => {
    if (e.key === 'Escape') leave();
    if (e.key === ' ' && e.target === document.body) {
      e.preventDefault();
      pauseBtn.click();
    }
  };
  window.addEventListener('keydown', onKey);

  // ——— dissolvenza dell'interfaccia
  let idleTimer = 0;
  const wake = () => {
    ui.setAttribute('data-idle', 'false');
    window.clearTimeout(idleTimer);
    idleTimer = window.setTimeout(() => ui.setAttribute('data-idle', 'true'), IDLE_MS);
  };
  wake();
  page.addEventListener('pointermove', wake);
  page.addEventListener('pointerdown', wake);
  window.addEventListener('keydown', wake);

  // ——— chiusura
  let finished = false;
  const finish = () => {
    if (finished) return;
    finished = true;
    ui.setAttribute('data-idle', 'true');
    outro.append(...outroContent(c, minutes));
    outro.setAttribute('data-on', 'true');
  };
  engine.onEnd = finish;

  // ——— tick di stato
  let announced = -1;
  const tick = window.setInterval(() => {
    const s = engine.getState();
    if (!s.running) return;

    timer.textContent = s.remaining >= 3600 ? hhmmss(s.remaining) : mmss(s.remaining);
    bar.style.width = `${(s.progress * 100).toFixed(2)}%`;

    const label = PHASE_LABEL[s.phase] ?? '';
    const pacer = s.pacer && getPrefs().pacer ? ` · ${PACER_LABEL[s.pacer.stage]}` : '';
    (phaseEl.lastElementChild as HTMLElement).textContent = s.paused
      ? 'In pausa'
      : label + pacer;

    readout.innerHTML =
      `<b>Δ ${s.beatHz.toFixed(1)} Hz</b> · fc ${s.carrier.toFixed(1)} Hz<br>` +
      `${hhmmss(s.elapsed)} trascorsi · ${c.band}`;

    // annuncio ogni cinque minuti: al secondo sarebbe inutilizzabile con uno screen reader
    const five = Math.floor(s.remaining / 300);
    if (five !== announced && s.remaining > 60) {
      announced = five;
      live.textContent = `${Math.ceil(s.remaining / 60)} minuti rimanenti, fase ${label}.`;
    }

    if (s.phase === 'complete') finish();
  }, 250);

  return () => {
    window.clearInterval(tick);
    window.clearTimeout(idleTimer);
    window.removeEventListener('keydown', onKey);
    window.removeEventListener('keydown', wake);
    engine.onEnd = null;
    void engine.stop();
    stage?.dispose();
    page.remove();
    document.body.style.overflow = '';
  };
}

function outroContent(c: Compound, minutes: number): Node[] {
  const again = el('button', { class: 'ctrl', type: 'button', text: 'Torna al catalogo' });
  again.addEventListener('click', () => go({ name: 'catalog' }));

  return [
    el('span', { class: 'label', text: `${c.code} · ${c.name}` }),
    el('div', { class: 'outro__stat', text: `${minutes}:00` }),
    el('p', {
      text: 'Sessione completa. Non incatenarne un’altra subito: lascia che l’effetto, se c’è, si veda su quello che stai facendo.',
    }),
    el('p', { class: 'label', text: `${c.band} · ${hz(c.beat.target)}` }),
    el('div', { class: 'outro__actions' }, [again]),
  ];
}
