// Compara o núcleo de cálculo com saídas do app.py v2.1 (tests/fixtures/referencia_app_v2_1.json).
// Para regenerar os casos, veja a seção "Casos de referência" do README.
import { describe, expect, it } from 'vitest';
import fixture from './fixtures/referencia_app_v2_1.json' with { type: 'json' };
import meta from '../src/generated/meta.json' with { type: 'json' };
import models from '../src/generated/models.json' with { type: 'json' };
import type { ModelSet, Outcome } from '../src/lib/model-types.ts';
import { calculateRisk, roundPercent, type GenotypeResult, type PatientInput } from '../src/lib/risk.ts';

type AppGenotype = { principal: string; group: string; row: string; risk: string };
type Case = {
  outcome: Outcome;
  input: PatientInput;
  expected: { probability: number; display: string; classification: 'HIGH' | 'LOW'; genotype: AppGenotype };
};

const cases = fixture.cases as Case[];

/** Converte o resultado do site no texto que o app.py exibe no bloco de genótipo. */
function toAppGenotype(result: GenotypeResult): AppGenotype {
  switch (result.kind) {
    case 'none':
      return { principal: 'None', group: '-', row: '-', risk: '-' };
    case 'other-pooled':
      return {
        principal: 'Other hrHPV (unspecified)',
        group: 'Other carcinogenic (pooled)',
        row: 'Multiple rows (16-related + Other) - see HPV Risk Table tab',
        risk: 'varies by specific genotype, local data',
      };
    case 'genotype':
      return {
        principal: result.genotype,
        group: result.group,
        row: result.genotype,
        risk: `${result.cin3Risk9y.toFixed(1)}%`,
      };
  }
}

describe('equivalência com o app.py v2.1', () => {
  it('usa casos gerados com a mesma versão do pipeline', () => {
    expect(fixture.pipelineVersion).toBe(meta.pipelineVersion);
    expect(cases.length).toBeGreaterThanOrEqual(500);
  });

  it.each(cases.map((c, index) => [index, c] as const))('caso %i', (_index, c) => {
    const result = calculateRisk(models as ModelSet, c.outcome, c.input);
    expect(Math.abs(result.probability - c.expected.probability)).toBeLessThanOrEqual(1e-9);
    expect(roundPercent(result.probability * 100).toFixed(1)).toBe(c.expected.display);
    expect(result.classification).toBe(c.expected.classification);
    expect(toAppGenotype(result.genotype)).toEqual(c.expected.genotype);
  });
});
