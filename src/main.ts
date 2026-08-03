import './styles/tokens.css';
import './styles/base.css';
import './styles/layout.css';

import { onRoute, type Route } from './router';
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

mountOnboarding(document.body);
onRoute(render);
