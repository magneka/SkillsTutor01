// Tiny history router: the current path is a rune, so pages and the active menu item update on navigation.
const base = import.meta.env.BASE_URL.replace(/\/$/, '');
const strip = (p: string) => (base && p.startsWith(base) ? p.slice(base.length) : p) || '/';

class Router {
  path = $state(typeof location !== 'undefined' ? strip(location.pathname) : '/');
  /** True when `href` is the current page (or a parent of it). */
  isActive(href: string) { return href === '/' ? this.path === '/' : this.path === href || this.path.startsWith(href + '/'); }
}

export const router = new Router();

export function href(path: string) { return base + path; }

export function navigate(to: string) {
  if (to === router.path) return;
  if (typeof history !== 'undefined') history.pushState({}, '', href(to));
  router.path = to;
  if (typeof window !== 'undefined') window.scrollTo(0, 0);
}

if (typeof window !== 'undefined') window.addEventListener('popstate', () => { router.path = strip(location.pathname); });
