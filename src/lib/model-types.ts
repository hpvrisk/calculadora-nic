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

export type CalibrationPoint = { predicted: number; observed: number };
export type DcaPoint = { threshold: number; model: number; treatAll: number; treatNone: number };
export type MeanSd = { mean: number; sd: number };

/** Métricas da validação cruzada (média e desvio padrão entre folds). */
export const CV_METRICS = [
  'auc',
  'sensitivity',
  'specificity',
  'accuracy',
  'balancedAccuracy',
  'ppv',
  'npv',
  'f1',
  'brier',
] as const;
export type CvMetric = (typeof CV_METRICS)[number];

export const CALIBRATION_METRICS = [
  'brier',
  'intercept',
  'slope',
  'hosmerLemeshow',
  'hosmerLemeshowP',
  'ece',
  'mce',
] as const;
export type CalibrationMetric = (typeof CALIBRATION_METRICS)[number];

/** Canais do ensaio Onclarity, na ordem da tabela de risco HPV. */
export const HPV_TABLE_CHANNELS = ['16', '18', '45', '33/58', '31', '52', '35/39/68', '51', '56/59/66'] as const;
export type HpvTableChannel = (typeof HPV_TABLE_CHANNELS)[number];

export type HpvTableRow = {
  channel: HpvTableChannel;
  /** % dos casos do desfecho com este canal positivo (coorte local). */
  pctCases: number;
  /** Risco do desfecho entre positivos para o canal (%, coorte local). */
  localRisk: number;
  /** Risco de CIN3+ em 9 anos (%, literatura). */
  cin3Risk9y: number;
  /** Grupo de risco, como escrito pelo pipeline ("16", "18/45", "16-related", "Other"...). */
  group: string;
  /** Canal agrupado em que o ensaio não distingue o genótipo e o grupo é misto (marcado com * no pipeline). */
  pooledFootnote: boolean;
};

export type OutcomeData = {
  cohort: { patients: number; events: number; folds: number; bootstrapSamples: number };
  cv: Record<CvMetric, MeanSd>;
  bootstrap: { aucApparent: number; aucCorrected: number; brierApparent: number; brierCorrected: number };
  calibrationSummary: Record<CalibrationMetric, number>;
  calibration: CalibrationPoint[];
  dca: DcaPoint[];
  hpvTable: HpvTableRow[];
};

export type GeneratedMeta = { pipelineVersion: string; builtAt: string };
