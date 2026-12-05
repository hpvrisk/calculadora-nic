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

/**
 * Variáveis que um modelo pode ter sem que o formulário as pergunte, com o valor usado no cálculo.
 * Os modelos NIC3+ v2.1 ainda têm Etilismo_bin; o app de referência v2.3 não pergunta o álcool e
 * calcula essa variável com 0 (sem consumo de álcool). O site faz o mesmo.
 */
export const LEGACY_VARIABLES: Readonly<Record<string, number>> = { Etilismo_bin: 0 };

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

/** Figuras PNG do pipeline mostradas nas abas da calculadora, na ordem das abas. */
export const FIGURES = ['Tabela_Risco_HPV', 'Nomograma_Modelo_B', 'Curva_Calibracao', 'Decision_Curve'] as const;
export type Figure = (typeof FIGURES)[number];

/** Cada figura existe em uma versão por idioma, com o texto no idioma (sufixo _pt/_en). */
export const FIGURE_LANGS = ['pt', 'en'] as const;
export type FigureLang = (typeof FIGURE_LANGS)[number];
export const FIGURE_LANG_LABEL: Record<FigureLang, string> = { pt: 'português', en: 'inglês' };

/** Nome do arquivo da figura, igual em pipeline-data/ e em src/generated/figures/. */
export const figureFileName = (fig: Figure, suffix: 'NIC2' | 'NIC3', lang: FigureLang) => `${fig}_${suffix}_${lang}.png`;

export type GeneratedMeta = { pipelineVersion: string; builtAt: string };
