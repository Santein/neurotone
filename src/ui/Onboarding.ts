import { el } from '../lib/util';
import { getPrefs, setPrefs } from '../state';

/**
 * Tre righe, un pulsante. Compare una volta sola, prima di qualunque altra cosa.
 * L'avvertenza sull'epilessia fotosensibile non sta in un footer: sta qui.
 */
export function mountOnboarding(root: HTMLElement): void {
  if (getPrefs().onboarded) return;

  const gate = el('div', {
    class: 'gate',
    role: 'dialog',
    'aria-modal': 'true',
    'aria-labelledby': 'gate-title',
  });

  const btn = el('button', { class: 'cta', type: 'button' }, [
    el('span', { text: 'Ho capito' }),
    el('span', { text: '→', 'aria-hidden': 'true' }),
  ]);

  gate.append(
    el('div', { class: 'gate__panel' }, [
      el('div', { class: 'gate__head' }, [
        el('span', { class: 'label', id: 'gate-title', text: 'Prima di iniziare' }),
        el('span', { class: 'label', text: 'Neurotone' }),
      ]),
      el('div', { class: 'gate__body' }, [
        el('p', {
          html:
            '<strong>Cos’è.</strong> Sei composti sonori sintetizzati nel browser, costruiti sui protocolli di entrainment uditivo. Non è un dispositivo medico e non sostituisce alcuna terapia.',
        }),
        el('p', {
          html:
            '<strong>Servono le cuffie.</strong> Il battimento binaurale nasce dalla differenza fra le due orecchie: in altoparlante non esiste. Senza cuffie viene sostituito da un tono isocrono.',
        }),
        el('p', {
          html:
            '<strong>Epilessia fotosensibile.</strong> La scena visiva pulsa. Le variazioni a schermo intero sono limitate per sicurezza, ma se sei a rischio attiva “Visual calmo” o tieni lo schermo spento.',
        }),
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
