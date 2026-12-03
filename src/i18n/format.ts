// Formatação de números pelo idioma ativo.
import { roundPercent } from '../lib/risk.ts';
import { LOCALE_TAG, type Locale } from './routes.ts';

function formatter(locale: Locale, digits: number): Intl.NumberFormat {
  return new Intl.NumberFormat(LOCALE_TAG[locale], {
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
    useGrouping: false,
  });
}

/** Percentual com uma casa decimal, arredondado como o app.py: 4.3 -> "4,3%" (pt) / "4.3%" (en). */
export function formatPercent(locale: Locale, percent: number): string {
  return `${formatter(locale, 1).format(roundPercent(percent))}%`;
}

/** Probabilidade (0 a 1) como percentual com uma casa decimal. */
export function formatProbability(locale: Locale, probability: number): string {
  return formatPercent(locale, probability * 100);
}

/** Número com casas decimais fixas (métricas, eixos de gráficos). */
export function formatNumber(locale: Locale, value: number, digits: number): string {
  return formatter(locale, digits).format(value);
}

/** Inteiro com separador de milhar do idioma: 1689 -> "1.689" (pt) / "1,689" (en). */
export function formatInteger(locale: Locale, value: number): string {
  return new Intl.NumberFormat(LOCALE_TAG[locale], { maximumFractionDigits: 0 }).format(value);
}

/** Substitui {chave} por valores: fill("N = {n}", { n: "1.689" }). */
export function fill(template: string, values: Record<string, string | number>): string {
  return template.replace(/\{(\w+)\}/g, (_match, key: string) => {
    const value = values[key];
    if (value === undefined) throw new Error(`valor ausente para {${key}} em "${template}"`);
    return String(value);
  });
}
