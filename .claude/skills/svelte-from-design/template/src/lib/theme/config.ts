import raw from '../../design.config.json';

export type ColorName = 'primary' | 'secondary' | 'accent' | 'extra1' | 'extra2' | 'success' | 'warning' | 'danger' | 'info';
export type Language = 'nb' | 'nn' | 'en';

export interface NavItem { label: string; children?: string[] }
export interface SurfaceInfo { kind: 'band' | 'card'; label: string | null; className: string; bg: string; fg: string }

export interface DesignConfig {
  brand: { name: string; slug: string; tagline: string; source: string | null; logo: string | null; logoFooter: string | null; footerLogoOnDark: boolean };
  colors: Record<ColorName | 'bg' | 'surface' | 'text' | 'muted' | 'border', string>;
  fonts: { body: string; heading: string; nav: string; mono: string; accent: string | null; bodyWeight: number; headingWeight: number; note: string; weights: Record<string, number[]> };
  shape: { radius: string; radiusLg: string; btnRadius: string; inputRadius: string };
  header: { indicator: 'bar' | 'underline' | 'pill' | 'box' | 'none' };
  nav: NavItem[];
  surfaces: SurfaceInfo[];
  sources: Record<string, string>;
  table: { pageSizes: number[]; defaultPageSize: number; demoRows: number };
  i18n: { defaultLanguage: Language; languages: Language[] };
  vars: Record<string, string>;
}

/** The one place to change colours, fonts, shape, table page sizes and languages: s../../design.config.json */
export const config = raw as unknown as DesignConfig;

export const LOCALES: Record<Language, string> = { nb: 'nb-NO', nn: 'nn-NO', en: 'en-GB' };
