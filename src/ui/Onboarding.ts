import { L } from '../i18n';
import { el } from '../lib/util';
import { getPrefs, setPrefs } from '../state';
import { langSwitch } from './components';

/**
 * Tre righe, un pulsante. Compare una volta sola, prima di qualunque altra cosa.
 * L'avvertenza sull'epilessia fotosensibile non sta in un footer: sta qui.
 */
export function mountOnboarding(root: HTMLElement): void {
  // idempotente: al cambio di lingua viene semplicemente rimontato
  document.getElementById('onboarding')?.remove();
  if (getPrefs().onboarded) return;

  const t = L().onboarding;

  const gate = el('div', {
    class: 'gate',
    id: 'onboarding',
    role: 'dialog',
    'aria-modal': 'true',
    'aria-labelledby': 'gate-title',
  });

  const btn = el('button', { class: 'cta', type: 'button' }, [
    el('span', { text: t.ok }),
    el('span', { text: '→', 'aria-hidden': 'true' }),
  ]);

  const para = (title: string, body: string) =>
    el('p', { html: `<strong>${title}</strong> ${body}` });

  gate.append(
    el('div', { class: 'gate__panel' }, [
      el('div', { class: 'gate__head' }, [
        el('span', { class: 'label', id: 'gate-title', text: t.eyebrow }),
        langSwitch(),
      ]),
      el('div', { class: 'gate__body' }, [
        para(t.whatTitle, t.whatBody),
        para(t.headphonesTitle, t.headphonesBody),
        para(t.flickerTitle, t.flickerBody),
        btn,
      ]),
    ]),
  );

  btn.addEventListener('click', () => {
    setPrefs({ onboarded: true });
    gate.remove();
  });

  root.append(gate);
  btn.focus();
}
