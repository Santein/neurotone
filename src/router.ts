export type Route =
  | { name: 'catalog' }
  | { name: 'leaflet'; id: string }
  | { name: 'session'; id: string; minutes: number };

export function parse(hash: string): Route {
  const path = hash.replace(/^#\/?/, '');
  const [head, a, b] = path.split('/');
  if (head === 'c' && a) return { name: 'leaflet', id: a };
  if (head === 's' && a) return { name: 'session', id: a, minutes: Number(b) || 20 };
  return { name: 'catalog' };
}

export function href(route: Route): string {
  switch (route.name) {
    case 'leaflet':
      return `#/c/${route.id}`;
    case 'session':
      return `#/s/${route.id}/${route.minutes}`;
    default:
      return '#/';
  }
}

export function go(route: Route): void {
  const next = href(route);
  if (location.hash === next) window.dispatchEvent(new HashChangeEvent('hashchange'));
  else location.hash = next;
}

export function onRoute(fn: (r: Route) => void): void {
  const handle = () => fn(parse(location.hash));
  window.addEventListener('hashchange', handle);
  handle();
}
