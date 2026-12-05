// Tabela de rotas do site, por idioma. Português sem prefixo; inglês em /en/.
// Navegação (interface v3): a tela inicial leva às calculadoras, à recidiva e à metodologia;
// todas voltam para a inicial. "diagnostic" só existe para o endereço antigo continuar
// funcionando: a página redireciona para a tela inicial.
import { OUTCOMES, type Outcome } from '../lib/model-types.ts';

export const LOCALES = ['pt', 'en'] as const;
export type Locale = (typeof LOCALES)[number];
export const DEFAULT_LOCALE: Locale = 'pt';

/** Etiqueta BCP 47 usada em <html lang> e no Intl. */
export const LOCALE_TAG: Record<Locale, string> = { pt: 'pt-BR', en: 'en' };

export type Route =
  | { page: 'top' }
  | { page: 'diagnostic' }
  | { page: 'recurrence' }
  | { page: 'methodology' }
  | { page: 'calculator'; outcome: Outcome };

export type PageKey = Route['page'];

const SEGMENTS: Record<Exclude<PageKey, 'top'>, Record<Locale, string>> = {
  diagnostic: { pt: 'diagnostico', en: 'diagnostic' },
  recurrence: { pt: 'recidiva', en: 'recurrence' },
  methodology: { pt: 'metodologia', en: 'methodology' },
  calculator: { pt: 'calculadora', en: 'calculator' },
};

/** Caminho da rota relativo ao base do site, sem barra inicial e com barra final ("" para a tela inicial em pt). */
export function routePath(locale: Locale, route: Route): string {
  const prefix = locale === DEFAULT_LOCALE ? '' : `${locale}/`;
  if (route.page === 'top') return prefix;
  const segment = SEGMENTS[route.page][locale];
  return 'outcome' in route ? `${prefix}${segment}/${route.outcome}/` : `${prefix}${segment}/`;
}

/** Tela para onde leva o botão "← Voltar": sempre a inicial. A inicial e o redirecionamento não têm. */
export function backRoute(route: Route): Route | undefined {
  switch (route.page) {
    case 'top':
    case 'diagnostic':
      return undefined;
    case 'recurrence':
    case 'methodology':
    case 'calculator':
      return { page: 'top' };
  }
}

/** Todas as rotas do site (sem idioma). */
export const ALL_ROUTES: readonly Route[] = [
  { page: 'top' },
  { page: 'diagnostic' },
  { page: 'recurrence' },
  { page: 'methodology' },
  ...OUTCOMES.map((outcome) => ({ page: 'calculator', outcome }) as const),
];

/** Junta o base do site (import.meta.env.BASE_URL) com um caminho relativo. */
export function withBase(base: string, path: string): string {
  const b = base.endsWith('/') ? base : `${base}/`;
  return `${b}${path.replace(/^\//, '')}`;
}
