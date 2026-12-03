// Tipos dos dados gerados a partir do pipeline (src/generated/*.json).

export const OUTCOMES = ['nic2', 'nic3'] as const;
export type Outcome = (typeof OUTCOMES)[number];

export const MODES = ['extended', 'partial'] as const;
export type Mode = (typeof MODES)[number];

/** Sufixo de arquivo e rótulo de cada desfecho, como o pipeline os grava. */
export const OUTCOME_SUFFIX: Record<Outcome, 'NIC2' | 'NIC3'> = { nic2: 'NIC2', nic3: 'NIC3' };
export const OUTCOME_LABEL: Record<Outcome, 'NIC2+' | 'NIC3+'> = { nic2: 'NIC2+', nic3: 'NIC3+' };

const CLINICAL_VARIABLES = [
  'Citologia_risco',
  'Idade',
  'Paridade_num',
  'Tabagismo_bin',
  'Etilismo_bin',
  'Nao_utiliza_contraceptivo',
  'Menopausa',
] as const;

export const EXTENDED_HPV_VARIABLES = [
  'HPV16',
  'HPV18',
  'HPV31',
  'HPV45',
  'HPV51',
  'HPV52',
  'HPV33_58',
  'HPV56_59_66',
  'HPV35_39_68',
] as const;

export const PARTIAL_HPV_VARIABLES = ['HPV16', 'HPV18', 'HPV_Outros'] as const;

/** Variáveis que cada modelo precisa ter, além do intercepto ("const"). */
export const MODEL_VARIABLES: Record<Mode, readonly string[]> = {
  extended: [...EXTENDED_HPV_VARIABLES, ...CLINICAL_VARIABLES],
  partial: [...PARTIAL_HPV_VARIABLES, ...CLINICAL_VARIABLES],
};

export type LogisticModel = {
  intercept: number;
  coefficients: Record<string, number>;
  cutoff: number;
};

export type ModelSet = Record<Outcome, Record<Mode, LogisticModel>>;

/** Dados por desfecho usados nas páginas: só o tamanho da coorte, lido do relatório de validação. */
export type OutcomeData = {
  cohort: { patients: number };
};

export type GeneratedMeta = { pipelineVersion: string; builtAt: string };
