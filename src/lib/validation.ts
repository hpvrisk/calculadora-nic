// Validação dos campos numéricos da calculadora.

/** Faixas da coorte de desenvolvimento (N = 1.689), as mesmas dos eixos dos nomogramas. */
export const COHORT_RANGE = {
  age: { min: 18, max: 88 },
  parity: { min: 0, max: 13 },
} as const;

export type NumericField = keyof typeof COHORT_RANGE;

export type FieldCheck =
  | { status: 'invalid' }
  | { status: 'ok'; value: number }
  | { status: 'out-of-range'; value: number };

/** Lê um número digitado ("35", "35,5" ou "35.5"). Devolve null se vazio, não numérico ou negativo. */
export function parseNonNegative(raw: string): number | null {
  const text = raw.trim().replace(',', '.');
  if (!/^\d+(\.\d+)?$|^\.\d+$/.test(text)) return null;
  const value = Number(text);
  return Number.isFinite(value) && value >= 0 ? value : null;
}

export function checkField(field: NumericField, raw: string): FieldCheck {
  const value = parseNonNegative(raw);
  if (value === null) return { status: 'invalid' };
  const { min, max } = COHORT_RANGE[field];
  return value < min || value > max ? { status: 'out-of-range', value } : { status: 'ok', value };
}
