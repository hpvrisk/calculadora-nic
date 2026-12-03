// O dicionário em português define as chaves. O inglês precisa ter exatamente as mesmas:
// uma chave faltando ou sobrando quebra a checagem de tipos (astro check) e, portanto, o build.
import { en } from './en.ts';
import { pt } from './pt.ts';
import type { Locale } from './routes.ts';

type Widen<T> = { readonly [K in keyof T]: T[K] extends string ? string : Widen<T[K]> };
export type Dictionary = Widen<typeof pt>;

const DICTIONARIES: Record<Locale, Dictionary> = { pt, en };

export function t(locale: Locale): Dictionary {
  return DICTIONARIES[locale];
}
