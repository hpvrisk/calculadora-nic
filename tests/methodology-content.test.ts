// Conteúdo numérico da metodologia: pontos de corte vindos dos modelos da calculadora,
// variáveis listadas iguais às do modelo e valores sem origem marcados como nulos.
import { describe, expect, it } from 'vitest';
import {
  CANDIDATE_PREDICTORS,
  CITATION,
  COHORT,
  cutoff,
  GENOTYPE_RISK,
  genotypeRiskSorted,
  METRICS,
  MODEL_CLINICAL,
  MODEL_GENOTYPES,
  oddsRatio,
  STUDY_PERIOD,
} from '../src/content/methodology.ts';
import models from '../src/generated/models.json';
import { formatNumber } from '../src/i18n/format.ts';
import { LEGACY_VARIABLES, OUTCOMES, type ModelSet } from '../src/lib/model-types.ts';

describe('conteúdo da metodologia', () => {
  it('pontos de corte são os da calculadora: 0,352 (NIC2+) e 0,328 (NIC3+)', () => {
    expect(cutoff('nic2')).toBe((models as ModelSet).nic2.extended.cutoff);
    expect(formatNumber('pt', cutoff('nic2'), 3)).toBe('0,352');
    expect(formatNumber('pt', cutoff('nic3'), 3)).toBe('0,328');
  });

  it.each(OUTCOMES)('%s: variáveis listadas = variáveis do modelo estendido, sem as fixas', (outcome) => {
    const fromModel = Object.keys((models as ModelSet)[outcome].extended.coefficients).filter(
      (v) => !(v in LEGACY_VARIABLES),
    );
    expect([...MODEL_GENOTYPES, ...MODEL_CLINICAL].sort()).toEqual(fromModel.sort());
  });

  it('métricas com 3 casas como na especificação de origem', () => {
    const f = (v: number | null) => (v === null ? null : formatNumber('pt', v, 3));
    expect([f(METRICS.nic2.aucApparent), f(METRICS.nic2.aucCrossValidated)]).toEqual(['0,856', '0,845']);
    expect([
      f(METRICS.nic3.aucApparent),
      f(METRICS.nic3.aucCrossValidated),
      f(METRICS.nic3.aucBootstrapCorrected),
      f(METRICS.nic3.brier),
    ]).toEqual(['0,851', '0,841', '0,843', '0,141']);
    expect(METRICS.nic2.estimatedOnVersion).toBe('2.1');
  });

  it('coorte e prevalências do PDF', () => {
    expect(COHORT.size).toBe(1689);
    expect(COHORT.cases).toEqual({ nic2: 597, nic3: 517 });
    expect(COHORT.prevalence).toEqual({ nic2: 35.3, nic3: 30.6 });
  });

  it('valores sem origem ficam nulos (exibidos como "[a definir]")', () => {
    expect([STUDY_PERIOD, CANDIDATE_PREDICTORS, CITATION]).toEqual([null, null, null]);
  });

  it('risco por genótipo: 9 genótipos, ordenados pelo NIC2+, HPV16 primeiro', () => {
    expect(GENOTYPE_RISK).toHaveLength(9);
    const sorted = genotypeRiskSorted();
    expect(sorted[0]!.genotype).toBe('HPV16');
    expect(sorted.at(-1)!.genotype).toBe('HPV56/59/66');
    expect(formatNumber('pt', sorted[0]!.cin2, 1)).toBe('73,3');
    expect(formatNumber('pt', sorted[0]!.cin3, 1)).toBe('66,6');
  });

  it('OR ajustado do HPV31 no NIC2+ ≈ 5,68', () => {
    expect(formatNumber('pt', oddsRatio('nic2', 'HPV31'), 2)).toBe('5,68');
  });
});
