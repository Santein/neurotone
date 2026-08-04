import { getLang, L, LANGS, setLang } from '../i18n';
import { el } from '../lib/util';

export function toggle(opts: {
  label: string;
  hint?: string;
  value: boolean;
  onChange: (v: boolean) => void;
}): HTMLButtonElement {
  const box = el('span', { class: 'toggle__box', 'aria-hidden': 'true' });
  const text = el('span', { class: 'toggle__text' }, [
    el('span', { class: 'label', text: opts.label }),
    ...(opts.hint ? [el('span', { class: 'toggle__hint', text: opts.hint })] : []),
  ]);

  const btn = el(
    'button',
    { class: 'toggle', type: 'button', 'aria-pressed': String(opts.value) },
    [text, box],
  );

  btn.addEventListener('click', () => {
    const next = btn.getAttribute('aria-pressed') !== 'true';
    btn.setAttribute('aria-pressed', String(next));
    opts.onChange(next);
  });

  return btn;
}

export function chips(opts: {
  label: string;
  options: number[];
  value: number;
  suffix?: string;
  onChange: (v: number) => void;
}): HTMLElement {
  const group = el('div', { class: 'chips', role: 'group', 'aria-label': opts.label });
  const buttons: HTMLButtonElement[] = [];

  for (const v of opts.options) {
    const b = el('button', {
      class: 'chip',
      type: 'button',
      text: `${v}${opts.suffix ?? ''}`,
      'aria-pressed': String(v === opts.value),
    });
    b.addEventListener('click', () => {
      buttons.forEach((x) => x.setAttribute('aria-pressed', 'false'));
      b.setAttribute('aria-pressed', 'true');
      opts.onChange(v);
    });
    buttons.push(b);
    group.append(b);
  }

  return el('div', { class: 'field' }, [
    el('span', { class: 'label', text: opts.label }),
    group,
  ]);
}

export function slider(opts: {
  label: string;
  value: number;
  onInput: (v: number) => void;
}): HTMLElement {
  const readout = el('span', {
    class: 'label num',
    text: `${Math.round(opts.value * 100)}`,
  });

  const input = el('input', {
    class: 'slider',
    type: 'range',
    min: '0',
    max: '100',
    step: '1',
    value: String(Math.round(opts.value * 100)),
    'aria-label': opts.label,
  });

  input.addEventListener('input', () => {
    const v = Number(input.value) / 100;
    readout.textContent = String(Math.round(v * 100));
    opts.onInput(v);
  });

  return el('div', { class: 'field' }, [
    el('span', { class: 'label', text: opts.label }),
    el('div', { class: 'volume' }, [input, readout]),
  ]);
}

export function docBlock(title: string, body: Node | string): HTMLElement {
  return el('section', { class: 'doc' }, [
    el('h2', { class: 'label', text: title }),
    el('div', { class: 'doc__body' }, [body]),
  ]);
}

export function specRow(key: string, value: string, muted = false): HTMLElement {
  return el('div', { class: 'spec__row' }, [
    el('span', { class: 'label', text: key }),
    el('span', { class: `spec__val${muted ? ' spec__val--muted' : ''}`, text: value }),
  ]);
}

/** Selettore di lingua: due pulsanti, nessun menu a tendina da aprire. */
export function langSwitch(): HTMLElement {
  const group = el('div', {
    class: 'lang',
    role: 'group',
    'aria-label': L().common.language,
  });

  for (const { code, label, name } of LANGS) {
    const b = el('button', {
      class: 'lang__btn',
      type: 'button',
      text: label,
      title: name,
      'aria-label': name,
      'aria-pressed': String(code === getLang()),
    });
    b.addEventListener('click', () => setLang(code));
    group.append(b);
  }

  return group;
}

/**
 * Ritorno al catalogo. Deve essere la prima cosa che si vede entrando in un
 * composto — non un link smorto in fondo alla pagina.
 */
export function backButton(onClick: () => void): HTMLButtonElement {
  const btn = el('button', { class: 'backbtn', type: 'button' }, [
    el('span', { class: 'backbtn__arrow', text: '←', 'aria-hidden': 'true' }),
    el('span', { text: L().common.back }),
  ]);
  btn.addEventListener('click', onClick);
  return btn;
}
