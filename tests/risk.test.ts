import { describe, expect, it } from 'vitest';
import models from './fixtures/models.json' with { type: 'json' };
import type { ModelSet, Outcome } from '../src/lib/model-types.ts';
import {
  calculateRisk,
  CYTOLOGY_OPTIONS,
  DEFAULT_INPUT,
  encodeVariables,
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

// Modelos de tests/fixtures/models.json: os dois desfechos reajustados sem a variável álcool.
describe('seleção do modelo e probabilidade (spec risk-calculation)', () => {
  it('caso basal no NIC2+ Estendido: 4,2%', () => {
    expect(pct('nic2', patient())).toBe(4.2);
  });

  it('HPV16 + HSIL: 76,5% no NIC2+ Estendido e 74,5% no NIC2+ Parcial', () => {
    const ext = patient({ cytology: 'HSIL', extended: { HPV16: true } });
    const par = patient({ cytology: 'HSIL', mode: 'partial', partial: { HPV16: true } });
    expect([pct('nic2', ext), pct('nic2', par)]).toEqual([76.5, 74.5]);
  });

  it('HPV16 + HSIL: 69,5% no NIC3+ Estendido e 67,4% no NIC3+ Parcial', () => {
    const ext = patient({ cytology: 'HSIL', extended: { HPV16: true } });
    const par = patient({ cytology: 'HSIL', mode: 'partial', partial: { HPV16: true } });
    expect([pct('nic3', ext), pct('nic3', par)]).toEqual([69.5, 67.4]);
  });

  it('nenhum dos quatro modelos tem coeficiente de álcool', () => {
    for (const outcome of ['nic2', 'nic3'] as const) {
      for (const mode of ['extended', 'partial'] as const) {
        expect(MODELS[outcome][mode].coefficients).not.toHaveProperty('Etilismo_bin');
      }
    }
  });

  it('somente "Outros HPVs" no modo Parcial do NIC2+: 14,0%', () => {
    expect(pct('nic2', patient({ mode: 'partial', partial: { OTHERS: true } }))).toBe(14.0);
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
  it('HPV52 + ASC-H dá 45,9%, ALTO RISCO no NIC2+ Estendido (cutoff 35,2%)', () => {
    expect(roundPercent(MODELS.nic2.extended.cutoff * 100)).toBe(35.2);
    const result = calculateRisk(MODELS, 'nic2', patient({ cytology: 'ASC-H', extended: { HPV52: true } }));
    expect(roundPercent(result.probability * 100)).toBe(45.9);
    expect(result.classification).toBe('HIGH');
  });

  it('4,2% é BAIXO RISCO no NIC2+ Estendido', () => {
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
  it('as 9 opções do menu, na ordem do menu', () => {
    expect(CYTOLOGY_OPTIONS).toEqual(['NEGATIVE', 'ASC-US', 'LSIL', 'AGC-US', 'ASC-H', 'HSIL', 'AGC-H', 'AIS', 'CARCINOMA']);
  });

  it('ASC-H, HSIL, AGC-H, AIS e carcinoma são alto risco; Negativo, ASC-US, LSIL e AGC-US não (como no treino)', () => {
    const coded = Object.fromEntries(
      CYTOLOGY_OPTIONS.map((c) => [c, encodeVariables(patient({ cytology: c }))['Citologia_risco']]),
    );
    expect(coded).toEqual({
      NEGATIVE: 0,
      'ASC-US': 0,
      LSIL: 0,
      'AGC-US': 0,
      'ASC-H': 1,
      HSIL: 1,
      'AGC-H': 1,
      AIS: 1,
      CARCINOMA: 1,
    });
  });

  it('não usa contraceptivo = 1; usa = 0', () => {
    expect(encodeVariables(patient({ usesContraceptive: false }))['Nao_utiliza_contraceptivo']).toBe(1);
    expect(encodeVariables(patient({ usesContraceptive: true }))['Nao_utiliza_contraceptivo']).toBe(0);
  });

  it('gera exatamente as variáveis de cada modelo, sem álcool', () => {
    expect(Object.keys(encodeVariables(patient())).sort()).toEqual(Object.keys(MODELS.nic2.extended.coefficients).sort());
    expect(MODELS.nic2.extended.coefficients).not.toHaveProperty('Etilismo_bin');
    expect(Object.keys(encodeVariables(patient({ mode: 'partial' }))).sort()).toEqual(
      Object.keys(MODELS.nic2.partial.coefficients).sort(),
    );
    expect(encodeVariables(patient())).not.toHaveProperty('Etilismo_bin');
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
