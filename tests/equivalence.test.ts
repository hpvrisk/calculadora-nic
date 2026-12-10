// Compara o núcleo de cálculo com saídas do app.py v2.3 do app de referência, alimentado com os
// arquivos de pipeline-data/ (tests/fixtures/referencia_app_v2_3.json).
// Para regenerar os casos, veja a seção "Casos de referência" do README.
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { isDeepStrictEqual } from 'node:util';
import { describe, expect, it } from 'vitest';
import fixture from './fixtures/referencia_app_v2_3.json' with { type: 'json' };
import models from './fixtures/models.json' with { type: 'json' };
import { MODES, OUTCOME_LABEL, OUTCOMES, type ModelSet, type Outcome } from '../src/lib/model-types.ts';
import { calculateRisk, LEGACY_CYTOLOGY, roundPercent, type PatientInput } from '../src/lib/risk.ts';

type Case = {
  outcome: Outcome;
  input: PatientInput;
  expected: { probability: number; display: string; classificationText: string; interpretation: string };
};

const MODELS = models as ModelSet;
const cases = fixture.cases as Case[];
const DATA = join(import.meta.dirname, '..', 'pipeline-data');

/** Textos que o app.py v2.3 exibe em português para a classificação e a interpretação. */
function appTexts(outcome: Outcome, classification: 'HIGH' | 'LOW') {
  const label = OUTCOME_LABEL[outcome];
  return classification === 'HIGH'
    ? { classificationText: `🔴 ALTO RISCO (${label})`, interpretation: 'Probabilidade acima do ponto de corte do modelo.' }
    : { classificationText: `🟢 BAIXO RISCO (${label})`, interpretation: 'Probabilidade abaixo do ponto de corte do modelo.' };
}

describe('equivalência com o app.py v2.3', () => {
  it('usa casos gerados com a mesma versão do pipeline', () => {
    expect(fixture.pipelineVersion).toBe(readFileSync(join(DATA, 'VERSION'), 'utf8').trim());
    expect(cases.length).toBeGreaterThanOrEqual(250 * fixture.outcomes.length);
  });

  it('tem casos de todos os desfechos cujos arquivos estão em pipeline-data/', () => {
    const present = OUTCOMES.filter((o) => existsSync(join(DATA, `Modelo_B_coeficientes_${o.toUpperCase()}.csv`)));
    expect(fixture.outcomes).toEqual(expect.arrayContaining(present));
  });

  it.each(cases.map((c, index) => [index, c] as const))('caso %i', (_index, c) => {
    // O app v2.3 tinha só "AGC", contado como alto risco: equivale ao AGC-H atual.
    const cytology = LEGACY_CYTOLOGY[c.input.cytology] ?? c.input.cytology;
    const result = calculateRisk(MODELS, c.outcome, { ...c.input, cytology });
    expect(Math.abs(result.probability - c.expected.probability)).toBeLessThanOrEqual(1e-9);
    expect(roundPercent(result.probability * 100).toFixed(1)).toBe(c.expected.display);
    expect(appTexts(c.outcome, result.classification)).toEqual({
      classificationText: c.expected.classificationText,
      interpretation: c.expected.interpretation,
    });
  });
});

describe('desfechos com modelos distintos', () => {
  it.each(MODES)('o NIC3+ não repete os coeficientes nem o cutoff do NIC2+ (%s)', (mode) => {
    const a = MODELS.nic2[mode];
    const b = MODELS.nic3[mode];
    expect(isDeepStrictEqual({ ...a.coefficients, const: a.intercept }, { ...b.coefficients, const: b.intercept })).toBe(false);
    expect(a.cutoff).not.toBe(b.cutoff);
  });

  it('um mesmo caso dá resultados diferentes no NIC2+ e no NIC3+', () => {
    const input = cases[0]!.input;
    expect(calculateRisk(MODELS, 'nic2', input).probability).not.toBe(calculateRisk(MODELS, 'nic3', input).probability);
  });
});
