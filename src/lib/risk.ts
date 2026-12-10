// Núcleo de cálculo do risco. Reproduz a lógica de calcular_risco do app.py v2.3 do app de referência.
// Não conhece idioma nem interface: recebe valores neutros e devolve códigos.
import { type LogisticModel, type Mode, type ModelSet, type Outcome } from './model-types.ts';

/**
 * As 7 opções de citologia, na ordem do menu. Seguem o citologia_map do 00_pre_selecao_variaveis.py:
 * AGC-US é baixo risco e AGC-H é alto risco (o app v2.3 tinha só "AGC", contado como alto risco).
 * AIS e carcinoma ficam fora do menu por decisão da autora: com essas citologias a colposcopia é
 * indicada de qualquer forma, e a estimativa de risco não muda a conduta.
 */
export const CYTOLOGY_OPTIONS = ['NEGATIVE', 'ASC-US', 'LSIL', 'AGC-US', 'ASC-H', 'HSIL', 'AGC-H'] as const;
export type Cytology = (typeof CYTOLOGY_OPTIONS)[number];

/** Citologias tratadas como de alto risco (Citologia_risco = 1), como no treino do modelo. */
export const HIGH_RISK_CYTOLOGY: readonly Cytology[] = ['ASC-H', 'HSIL', 'AGC-H'];

/** Valor "AGC" do app v2.3 (contado como alto risco), mapeado para a opção atual equivalente. */
export const LEGACY_CYTOLOGY: Readonly<Record<string, Cytology>> = { AGC: 'AGC-H' };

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
  menopause: boolean;
  /** true quando o paciente USA método contraceptivo. */
  usesContraceptive: boolean;
  mode: Mode;
  extended: Record<ExtendedChannel, boolean>;
  partial: Record<PartialChannel, boolean>;
};

export type RiskResult = {
  outcome: Outcome;
  mode: Mode;
  linearPredictor: number;
  /** Probabilidade entre 0 e 1. */
  probability: number;
  cutoff: number;
  classification: 'HIGH' | 'LOW';
};

const bit = (value: boolean): number => (value ? 1 : 0);

/** Valores das variáveis do modelo, codificados como no treinamento. */
export function encodeVariables(input: PatientInput): Record<string, number> {
  const clinical = {
    Citologia_risco: bit(HIGH_RISK_CYTOLOGY.includes(input.cytology)),
    Idade: input.age,
    Paridade_num: input.parity,
    Tabagismo_bin: bit(input.smoking),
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
