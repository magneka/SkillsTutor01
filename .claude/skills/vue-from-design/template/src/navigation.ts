// Menu structure: groups with pages (dropdowns) and single pages. Labels come from common i18n "menu.<key>".
export interface NavPage { key: string; path: string }
export interface NavGroup { key: string; children: NavPage[] }
export type NavEntry = NavPage | NavGroup;

export const NAV: NavEntry[] = [
  { key: 'foundations', children: [{ key: 'colors', path: '/colors' }, { key: 'typography', path: '/typography' }, { key: 'grid', path: '/grid' }] },
  { key: 'components', children: [{ key: 'buttons', path: '/buttons' }, { key: 'tabs', path: '/tabs' }, { key: 'forms', path: '/forms' }, { key: 'table', path: '/table' }, { key: 'board', path: '/board' }, { key: 'modals', path: '/modals' }, { key: 'spinner', path: '/spinner' }] },
  { key: 'content', children: [{ key: 'panels', path: '/panels' }, { key: 'media', path: '/media' }] },
  { key: 'dashboard', path: '/dashboard' },
  { key: 'headerFooter', path: '/header-footer' },
];

export const isGroup = (e: NavEntry): e is NavGroup => 'children' in e;
export const ALL_PAGES: NavPage[] = NAV.flatMap((e) => (isGroup(e) ? e.children : [e]));
