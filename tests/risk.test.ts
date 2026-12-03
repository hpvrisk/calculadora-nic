import { describe, expect, it } from 'vitest';
import models from '../src/generated/models.json' with { type: 'json' };
import type { ModelSet, Outcome } from '../src/lib/model-types.ts';
import {
  calculateRisk,
  CYTOLOGY_OPTIONS,
  DEFAULT_INPUT,
  encodeVariables,
  highestRiskGenotype,
  roundPercent,
  type PatientInput,
} from '../src/lib/risk.ts';

const MODELS = models as ModelSet;

function patient(changes: Partial<Omit<PatientInput, 'extended' | 'partial'>> & {
  extended?: Partial<PatientInput['extended']>;
  partial?: Partial<PatientInput['partial']>;
} = {}): PatientInput {
  const { extended, partial, ...rest } = changes;
  return {
    ...DEFAULT_INPUT,
    ...rest,
    extended: { ...DEFAULT_INPUT.extended, ...extended },
    partial: { ...DEFAULT_INPUT.partial, ...partial },
  };
}

const pct = (outcome: Outcome, input: PatientInput) =>
  roundPercent(calculateRisk(MODELS, outcome, input).probability * 100);

describe('seleção do modelo e probabilidade (spec risk-calculation)', () => {
  it('caso basal no NIC2+ Estendido: 4,3%', () => {
    expect(pct('nic2', patient())).toBe(4.3);
  });

  it('HPV16 + HSIL nos quatro modelos', () => {
    const ext = patient({ cytology: 'HSIL', extended: { HPV16: true } });
    const par = patient({ cytology: 'HSIL', mode: 'partial', partial: { HPV16: true } });
    expect([pct('nic2', ext), pct('nic2', par), pct('nic3', ext), pct('nic3', par)]).toEqual([76.6, 74.3, 69.9, 67.5]);
  });

  it('somente "Outros HPVs" no modo Parcial: 13,9% (NIC2+) e 7,3% (NIC3+)', () => {
    const input = patient({ mode: 'partial', partial: { OTHERS: true } });
    expect([pct('nic2', input), pct('nic3', input)]).toEqual([13.9, 7.3]);
  });

  it('NIC3+ Parcial usa os coeficientes e o cutoff do modelo Parcial NIC3+', () => {
    const result = calculateRisk(MODELS, 'nic3', patient({ mode: 'partial' }));
    expect(result.cutoff).toBe(MODELS.nic3.partial.cutoff);
    expect(result.linearPredictor).toBeCloseTo(
      MODELS.nic3.partial.intercept + MODELS.nic3.partial.coefficients['Idade']! * 35 +
        MODELS.nic3.partial.coefficients['Paridade_num']! * 1,
      12,
    );
  });

  it('o modo Estendido ignora os campos do Parcial e vice-versa', () => {
    const base = pct('nic2', patient());
    expect(pct('nic2', patient({ partial: { HPV16: true } }))).toBe(base);
    expect(pct('nic2', patient({ mode: 'partial', extended: { HPV31: true } }))).toBe(pct('nic2', patient({ mode: 'partial' })));
  });
});

describe('classificação pelo cutoff', () => {
  it('76,6% é ALTO RISCO e 4,3% é BAIXO RISCO no NIC2+ Estendido (cutoff 37,6%)', () => {
    expect(roundPercent(MODELS.nic2.extended.cutoff * 100)).toBe(37.6);
    expect(calculateRisk(MODELS, 'nic2', patient({ cytology: 'HSIL', extended: { HPV16: true } })).classification).toBe('HIGH');
    expect(calculateRisk(MODELS, 'nic2', patient()).classification).toBe('LOW');
  });

  it('probabilidade igual ao cutoff é ALTO RISCO', () => {
    const cutoff = 0.4;
    const lp = Math.log(cutoff / (1 - cutoff));
    const set: ModelSet = {
      ...MODELS,
      nic2: { ...MODELS.nic2, extended: { intercept: lp, coefficients: {}, cutoff: 1 / (1 + Math.exp(-lp)) } },
    };
    expect(calculateRisk(set, 'nic2', patient()).classification).toBe('HIGH');
  });
});

describe('codificação das entradas', () => {
  it('ASC-H, HSIL, AGC, AGC-US e AGC-H são alto risco; Negativo, ASC-US e LSIL não', () => {
    const coded = Object.fromEntries(
      CYTOLOGY_OPTIONS.map((c) => [c, encodeVariables(patient({ cytology: c }))['Citologia_risco']]),
    );
    expect(coded).toEqual({
      NEGATIVE: 0,
      'ASC-US': 0,
      LSIL: 0,
      'ASC-H': 1,
      HSIL: 1,
      AGC: 1,
      'AGC-US': 1,
      'AGC-H': 1,
    });
  });

  it('não usa contraceptivo = 1; usa = 0', () => {
    expect(encodeVariables(patient({ usesContraceptive: false }))['Nao_utiliza_contraceptivo']).toBe(1);
    expect(encodeVariables(patient({ usesContraceptive: true }))['Nao_utiliza_contraceptivo']).toBe(0);
  });

  it('gera exatamente as variáveis de cada modelo', () => {
    expect(Object.keys(encodeVariables(patient())).sort()).toEqual(Object.keys(MODELS.nic2.extended.coefficients).sort());
    expect(Object.keys(encodeVariables(patient({ mode: 'partial' }))).sort()).toEqual(
      Object.keys(MODELS.nic2.partial.coefficients).sort(),
    );
  });
});

describe('genótipo de maior risco', () => {
  it('HPV33/58 + HPV52 → HPV33, HPV16-related, 4,5%', () => {
    expect(highestRiskGenotype(patient({ extended: { HPV33_58: true, HPV52: true } }))).toEqual({
      kind: 'genotype',
      genotype: 'HPV33',
      group: 'HPV16-related',
      cin3Risk9y: 4.5,
    });
  });

  it('nenhum canal positivo', () => {
    expect(highestRiskGenotype(patient())).toEqual({ kind: 'none' });
    expect(highestRiskGenotype(patient({ mode: 'partial' }))).toEqual({ kind: 'none' });
  });

  it('segue a ordem 16, 18, 45, 33/58, 31, 52, 35/39/68, 51, 56/59/66', () => {
    expect(highestRiskGenotype(patient({ extended: { HPV31: true, HPV45: true } }))).toMatchObject({ genotype: 'HPV45' });
    expect(highestRiskGenotype(patient({ extended: { HPV51: true, HPV35_39_68: true } }))).toMatchObject({
      genotype: 'HPV35',
      group: 'HPV16-related',
    });
    expect(highestRiskGenotype(patient({ extended: { HPV56_59_66: true } }))).toMatchObject({
      genotype: 'HPV56',
      group: 'Other carcinogenic',
      cin3Risk9y: 0.8,
    });
  });

  it('Parcial com somente "Outros HPVs" → outro hrHPV não especificado', () => {
    expect(highestRiskGenotype(patient({ mode: 'partial', partial: { OTHERS: true } }))).toEqual({ kind: 'other-pooled' });
  });

  it('Parcial com HPV18 + "Outros HPVs" → HPV18, HPV18/45, 3,0%', () => {
    expect(highestRiskGenotype(patient({ mode: 'partial', partial: { HPV18: true, OTHERS: true } }))).toEqual({
      kind: 'genotype',
      genotype: 'HPV18',
      group: 'HPV18/45',
      cin3Risk9y: 3.0,
    });
  });
});

describe('roundPercent (igual ao f"{x:.1f}" do Python)', () => {
  // Valores esperados obtidos com python3: f"{x:.1f}"
  const cases: [number, number][] = [
    [4.25, 4.2],
    [4.35, 4.3],
    [4.75, 4.8],
    [0.05, 0.1],
    [0.25, 0.2],
    [12.45, 12.4],
    [99.95, 100],
    [0.15, 0.1],
    [2.5, 2.5],
    [76.55, 76.5],
  ];
  it.each(cases)('%s → %s', (input, expected) => {
    expect(roundPercent(input)).toBe(expected);
  });
});
