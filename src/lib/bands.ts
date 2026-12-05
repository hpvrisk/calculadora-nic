// Faixas de leitura do risco exibidas na barra do resultado.
//
// São faixas de leitura definidas pela autora para orientar a interpretação: NÃO fazem parte do
// modelo nem da sua validação. A classificação do modelo continua sendo a do ponto de corte de
// Youden (RiskResult.classification, em risk.ts).
import { roundPercent } from './risk.ts';

export const BANDS = ['low', 'intermediate', 'high', 'veryHigh'] as const;
export type Band = (typeof BANDS)[number];

/** Limite inferior (%) de cada faixa: Baixo < 10, Intermediário 10–25, Alto 25–50, Muito alto >= 50. */
export const BAND_LOWER_BOUND: Record<Band, number> = { low: 0, intermediate: 10, high: 25, veryHigh: 50 };

/**
 * Faixa do percentual exibido na tela (arredondado a uma casa, como o valor mostrado), para que
 * número e faixa nunca se contradigam: "25,0%" é sempre "Alto".
 */
export function readingBand(percent: number): Band {
  const shown = roundPercent(percent);
  if (shown >= BAND_LOWER_BOUND.veryHigh) return 'veryHigh';
  if (shown >= BAND_LOWER_BOUND.high) return 'high';
  if (shown >= BAND_LOWER_BOUND.intermediate) return 'intermediate';
  return 'low';
}
