// Núcleo de cálculo do risco. Reproduz a lógica de calcular_risco/classificar_hpv do app.py v2.1.
// Não conhece idioma nem interface: recebe valores neutros e devolve códigos.
import type { LogisticModel, Mode, ModelSet, Outcome } from './model-types.ts';

export const CYTOLOGY_OPTIONS = ['NEGATIVE', 'ASC-US', 'LSIL', 'ASC-H', 'HSIL', 'AGC', 'AGC-US', 'AGC-H'] as const;
export type Cytology = (typeof CYTOLOGY_OPTIONS)[number];

/** Citologias tratadas como de alto risco (Citologia_risco = 1). */
export const HIGH_RISK_CYTOLOGY: readonly Cytology[] = ['ASC-H', 'HSIL', 'AGC', 'AGC-US', 'AGC-H'];

/** Canais do modo Estendido (ensaio Onclarity), com os nomes das variáveis do modelo. */
export const EXTENDED_CHANNELS = [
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
export type ExtendedChannel = (typeof EXTENDED_CHANNELS)[number];

export const PARTIAL_CHANNELS = ['HPV16', 'HPV18', 'OTHERS'] as const;
export type PartialChannel = (typeof PARTIAL_CHANNELS)[number];

export type PatientInput = {
  age: number;
  parity: number;
  cytology: Cytology;
  smoking: boolean;
  alcohol: boolean;
  menopause: boolean;
  /** true quando o paciente USA método contraceptivo. */
  usesContraceptive: boolean;
  mode: Mode;
  extended: Record<ExtendedChannel, boolean>;
  partial: Record<PartialChannel, boolean>;
};

/** Genótipo de maior risco detectado, com grupo e risco de CIN3+ em 9 anos (HPV_INFO do app.py). */
export type GenotypeCode = 'HPV16' | 'HPV18' | 'HPV45' | 'HPV33' | 'HPV31' | 'HPV52' | 'HPV35' | 'HPV51' | 'HPV56';
export type RiskGroup = 'HPV16' | 'HPV18/45' | 'HPV16-related' | 'Other carcinogenic';

export type GenotypeResult =
  | { kind: 'none' }
  | { kind: 'genotype'; genotype: GenotypeCode; group: RiskGroup; cin3Risk9y: number }
  /** Modo Parcial com apenas "Outros HPVs": genótipo não especificado, risco varia conforme o genótipo. */
  | { kind: 'other-pooled' };

export type RiskResult = {
  outcome: Outcome;
  mode: Mode;
  linearPredictor: number;
  /** Probabilidade entre 0 e 1. */
  probability: number;
  cutoff: number;
  classification: 'HIGH' | 'LOW';
  genotype: GenotypeResult;
};

const HPV_INFO: Record<GenotypeCode, { group: RiskGroup; cin3Risk9y: number }> = {
  HPV16: { group: 'HPV16', cin3Risk9y: 6.3 },
  HPV18: { group: 'HPV18/45', cin3Risk9y: 3.0 },
  HPV45: { group: 'HPV18/45', cin3Risk9y: 2.2 },
  HPV33: { group: 'HPV16-related', cin3Risk9y: 4.5 },
  HPV31: { group: 'HPV16-related', cin3Risk9y: 2.2 },
  HPV52: { group: 'HPV16-related', cin3Risk9y: 2.2 },
  HPV35: { group: 'HPV16-related', cin3Risk9y: 2.8 },
  HPV51: { group: 'Other carcinogenic', cin3Risk9y: 1.1 },
  HPV56: { group: 'Other carcinogenic', cin3Risk9y: 0.8 },
};

/** Ordem de prioridade do app.py e o canal do modo Estendido que representa cada genótipo. */
const PRIORITY: readonly [GenotypeCode, ExtendedChannel][] = [
  ['HPV16', 'HPV16'],
  ['HPV18', 'HPV18'],
  ['HPV45', 'HPV45'],
  ['HPV33', 'HPV33_58'],
  ['HPV31', 'HPV31'],
  ['HPV52', 'HPV52'],
  ['HPV35', 'HPV35_39_68'],
  ['HPV51', 'HPV51'],
  ['HPV56', 'HPV56_59_66'],
];

const bit = (value: boolean): number => (value ? 1 : 0);

/** Valores das variáveis do modelo, codificados como no treinamento. */
export function encodeVariables(input: PatientInput): Record<string, number> {
  const clinical = {
    Citologia_risco: bit(HIGH_RISK_CYTOLOGY.includes(input.cytology)),
    Idade: input.age,
    Paridade_num: input.parity,
    Tabagismo_bin: bit(input.smoking),
    Etilismo_bin: bit(input.alcohol),
    Nao_utiliza_contraceptivo: bit(!input.usesContraceptive),
    Menopausa: bit(input.menopause),
  };
  if (input.mode === 'partial') {
    return {
      HPV16: bit(input.partial.HPV16),
      HPV18: bit(input.partial.HPV18),
      HPV_Outros: bit(input.partial.OTHERS),
      ...clinical,
    };
  }
  const hpv: Record<string, number> = {};
  for (const channel of EXTENDED_CHANNELS) hpv[channel] = bit(input.extended[channel]);
  return { ...hpv, ...clinical };
}

export function linearPredictor(model: LogisticModel, variables: Record<string, number>): number {
  let lp = model.intercept;
  for (const [name, beta] of Object.entries(model.coefficients)) {
    const value = variables[name];
    if (value === undefined) throw new Error(`variável "${name}" sem valor`);
    lp += beta * value;
  }
  return lp;
}

export function highestRiskGenotype(input: PatientInput): GenotypeResult {
  const positive: Record<ExtendedChannel, boolean> =
    input.mode === 'partial'
      ? {
          HPV16: input.partial.HPV16,
          HPV18: input.partial.HPV18,
          HPV31: false,
          HPV45: false,
          HPV51: false,
          HPV52: false,
          HPV33_58: false,
          HPV56_59_66: false,
          HPV35_39_68: false,
        }
      : input.extended;

  if (input.mode === 'partial' && input.partial.OTHERS && !input.partial.HPV16 && !input.partial.HPV18) {
    return { kind: 'other-pooled' };
  }
  for (const [genotype, channel] of PRIORITY) {
    if (positive[channel]) return { kind: 'genotype', genotype, ...HPV_INFO[genotype] };
  }
  return { kind: 'none' };
}

export function calculateRisk(models: ModelSet, outcome: Outcome, input: PatientInput): RiskResult {
  const model = models[outcome][input.mode];
  const lp = linearPredictor(model, encodeVariables(input));
  const probability = 1 / (1 + Math.exp(-lp));
  return {
    outcome,
    mode: input.mode,
    linearPredictor: lp,
    probability,
    cutoff: model.cutoff,
    classification: probability >= model.cutoff ? 'HIGH' : 'LOW',
    genotype: highestRiskGenotype(input),
  };
}

/**
 * Arredonda um percentual para uma casa decimal exatamente como o f"{x:.1f}" do Python.
 * toFixed só difere do Python em empates exatos no valor binário (ex.: 4,25 e 0,25),
 * que o Python resolve para o par mais próximo (4,2) e o JS para cima (4,3).
 */
export function roundPercent(value: number): number {
  const scaled = value * 10;
  const floor = Math.floor(scaled);
  const exactTie = Number.isInteger(value * 4) && !Number.isInteger(value * 2) && scaled - floor === 0.5;
  if (exactTie) return (floor % 2 === 0 ? floor : floor + 1) / 10;
  return Number(value.toFixed(1));
}

export const DEFAULT_INPUT: PatientInput = {
  age: 35,
  parity: 1,
  cytology: 'NEGATIVE',
  smoking: false,
  alcohol: false,
  menopause: false,
  usesContraceptive: true,
  mode: 'extended',
  extended: {
    HPV16: false,
    HPV18: false,
    HPV31: false,
    HPV45: false,
    HPV51: false,
    HPV52: false,
    HPV33_58: false,
    HPV56_59_66: false,
    HPV35_39_68: false,
  },
  partial: { HPV16: false, HPV18: false, OTHERS: false },
};
