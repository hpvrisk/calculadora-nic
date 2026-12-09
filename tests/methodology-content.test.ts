// Conteúdo numérico da metodologia: pontos de corte vindos dos modelos da calculadora,
// variáveis listadas iguais às do modelo e valores sem origem marcados como nulos.
import { describe, expect, it } from 'vitest';
import {
  CANDIDATE_PREDICTORS,
  CITATION,
  GENOTYPE_RISK,
  genotypeRiskSorted,
  METRICS,
  MODEL_CLINICAL,
  MODEL_GENOTYPES,
  STUDY_PERIOD,
} from '../src/content/methodology.ts';
import models from '../src/generated/models.json';
import { formatNumber } from '../src/i18n/format.ts';
import { OUTCOMES, type ModelSet } from '../src/lib/model-types.ts';

describe('conteúdo da metodologia', () => {
  it('risco por genótipo: 9 genótipos, ordenados pelo NIC2+, HPV16 primeiro', () => {
    expect(GENOTYPE_RISK).toHaveLength(9);
    const sorted = genotypeRiskSorted();
    expect(sorted[0]!.genotype).toBe('HPV16');
    expect(sorted.at(-1)!.genotype).toBe('HPV56/59/66');
    expect(formatNumber('pt', sorted[0]!.cin2, 1)).toBe('73,3');
    expect(formatNumber('pt', sorted[0]!.cin3, 1)).toBe('66,6');
  });

  it('AUC aparente dos modelos sem etilismo: 0,856 (NIC2+) e 0,851 (NIC3+)', () => {
    expect(OUTCOMES.map((o) => formatNumber('pt', METRICS[o].aucApparent, 3))).toEqual(['0,856', '0,851']);
  });

  it('variáveis do modelo estendido = genótipos e clínicas listados', () => {
    for (const outcome of OUTCOMES) {
      const fromModel = Object.keys((models as ModelSet)[outcome].extended.coefficients);
      expect([...MODEL_GENOTYPES, ...MODEL_CLINICAL].sort()).toEqual(fromModel.sort());
    }
  });

  it('período 2022 a 2024, 16 variáveis candidatas e citação ainda indefinida', () => {
    expect(STUDY_PERIOD).toEqual({ start: 2022, end: 2024 });
    expect(CANDIDATE_PREDICTORS).toBe(16);
    expect(CITATION).toBeNull();
  });
});
