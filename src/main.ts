import './styles/tokens.css';
import './styles/base.css';
import './styles/layout.css';

import { applyHtmlLang, onLang } from './i18n';
import { onRoute, parse, type Route } from './router';
import { renderCatalog } from './ui/Catalog';
import { renderLeaflet } from './ui/Leaflet';
import { mountOnboarding } from './ui/Onboarding';
import { renderSession } from './ui/Session';

const host = document.getElementById('app');
if (!host) throw new Error('#app non trovato');
const app: HTMLElement = host;

let teardown: (() => void) | null = null;

function render(route: Route): void {
  teardown?.();
  teardown = null;
  app.replaceChildren();

  switch (route.name) {
    case 'leaflet':
      teardown = renderLeaflet(app, route.id);
      break;
    case 'session':
      teardown = renderSession(app, route.id, route.minutes);
      break;
    default:
      teardown = renderCatalog(app);
  }
}

applyHtmlLang();
mountOnboarding(document.body);
onRoute(render);

// Il cambio di lingua ridisegna la rotta corrente. In sessione non viene offerto:
// ricostruire la scena a metà ascolto interromperebbe l'audio.
onLang(() => {
  mountOnboarding(document.body);
  const route = parse(location.hash);
  // Ridisegnare la sessione significherebbe fermare l'audio e ricostruire la scena.
  // Il selettore non è esposto lì, ma la guardia evita che diventi un bug il giorno
  // in cui qualcuno ce lo mette.
  if (route.name === 'session') return;
  render(route);
});
