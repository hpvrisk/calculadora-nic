// Tabela de rotas do site, por idioma. Português sem prefixo; inglês em /en/.
import { OUTCOMES, type Outcome } from '../lib/model-types.ts';

export const LOCALES = ['pt', 'en'] as const;
export type Locale = (typeof LOCALES)[number];
export const DEFAULT_LOCALE: Locale = 'pt';

/** Etiqueta BCP 47 usada em <html lang> e no Intl. */
export const LOCALE_TAG: Record<Locale, string> = { pt: 'pt-BR', en: 'en' };

export type Route =
  | { page: 'home' }
  | { page: 'about' }
  | { page: 'calculator'; outcome: Outcome }
  | { page: 'methods'; outcome: Outcome }
  | { page: 'hpvTable'; outcome: Outcome };

export type PageKey = Route['page'];

const SEGMENTS: Record<Exclude<PageKey, 'home'>, Record<Locale, string>> = {
  about: { pt: 'sobre', en: 'about' },
  calculator: { pt: 'calculadora', en: 'calculator' },
  methods: { pt: 'metodologia', en: 'methods' },
  hpvTable: { pt: 'tabela-hpv', en: 'hpv-table' },
};

/** Caminho da rota relativo ao base do site, sem barra inicial e com barra final ("" para a home em pt). */
export function routePath(locale: Locale, route: Route): string {
  const prefix = locale === DEFAULT_LOCALE ? '' : `${locale}/`;
  if (route.page === 'home') return prefix;
  const segment = SEGMENTS[route.page][locale];
  return 'outcome' in route ? `${prefix}${segment}/${route.outcome}/` : `${prefix}${segment}/`;
}

/** Todas as rotas do site (sem idioma). */
export const ALL_ROUTES: readonly Route[] = [
  { page: 'home' },
  ...OUTCOMES.map((outcome) => ({ page: 'calculator', outcome }) as const),
  ...OUTCOMES.map((outcome) => ({ page: 'methods', outcome }) as const),
  ...OUTCOMES.map((outcome) => ({ page: 'hpvTable', outcome }) as const),
  { page: 'about' },
];

/** Junta o base do site (import.meta.env.BASE_URL) com um caminho relativo. */
export function withBase(base: string, path: string): string {
  const b = base.endsWith('/') ? base : `${base}/`;
  return `${b}${path.replace(/^\//, '')}`;
}
