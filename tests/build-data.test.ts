import { cpSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { buildData, defaultSources, PipelineDataError, readPipelineVersion } from '../scripts/build-data-lib.ts';

const REAL_DATA = join(import.meta.dirname, '..', 'pipeline-data');
let dir: string;

beforeEach(() => {
  dir = mkdtempSync(join(tmpdir(), 'pipeline-data-'));
  cpSync(REAL_DATA, dir, { recursive: true });
});
afterEach(() => rmSync(dir, { recursive: true, force: true }));

function problems(fn: () => unknown): string[] {
  try {
    fn();
  } catch (err) {
    if (err instanceof PipelineDataError) return err.problems;
    throw err;
  }
  throw new Error('esperado PipelineDataError');
}

describe('buildData', () => {
  it('monta os quatro modelos com os dados reais', () => {
    const { models, outcomes } = buildData(defaultSources(dir));
    expect(models.nic2.extended.intercept).toBe(-2.5680225053809513);
    expect(models.nic2.extended.cutoff).toBe(0.3760954959702063);
    expect(Object.keys(models.nic3.partial.coefficients)).toHaveLength(10);
    expect(outcomes.nic3.cohort).toEqual({ patients: 1689, events: 517, folds: 5, bootstrapSamples: 1000 });
    expect(outcomes.nic2.cohort.events).toBe(597);
  });

  it('falha quando o arquivo de cutoff do modelo Parcial NIC3+ não existe', () => {
    rmSync(join(dir, 'Modelo_Parcial_cutoff_NIC3.csv'));
    expect(problems(() => buildData(defaultSources(dir)))).toEqual([
      'Modelo_Parcial_cutoff_NIC3.csv (NIC3+): arquivo não encontrado',
    ]);
  });

  it('falha indicando modelo e variável quando HPV31 falta no Estendido NIC2+', () => {
    const path = join(dir, 'Modelo_B_coeficientes_NIC2.csv');
    const text = readFileSync(path, 'utf8')
      .split('\n')
      .filter((line) => !line.startsWith('HPV31;'))
      .join('\n');
    writeFileSync(path, text);
    expect(problems(() => buildData(defaultSources(dir)))).toEqual([
      'Modelo_B_coeficientes_NIC2.csv (NIC2+): variável faltando: HPV31',
    ]);
  });

  it('falha quando um arquivo _NIC2 é usado como dado do NIC3+', () => {
    const sources = defaultSources(dir);
    sources.nic3.coefficients.extended = join(dir, 'Modelo_B_coeficientes_NIC2.csv');
    expect(problems(() => buildData(sources))).toEqual([
      'Modelo_B_coeficientes_NIC2.csv (NIC3+): arquivo do NIC2+ usado como dado do NIC3+ (troca de desfecho)',
    ]);
  });

  it('falha quando a tabela HPV do NIC3+ tem as colunas do NIC2+', () => {
    cpSync(join(dir, 'Tabela_Risco_HPV_NIC2.csv'), join(dir, 'Tabela_Risco_HPV_NIC3.csv'));
    expect(problems(() => buildData(defaultSources(dir)))).toEqual([
      'Tabela_Risco_HPV_NIC3.csv (NIC3+): a coluna "% of NIC2+ Cases" não é do NIC3+ (tabela de outro desfecho?)',
    ]);
  });

  it('não aceita cutoff padrão: falha em valor não numérico', () => {
    writeFileSync(join(dir, 'Modelo_B_cutoff_NIC2.csv'), 'Modelo;Cutoff_Youden\nModelo_B;abc\n');
    expect(problems(() => buildData(defaultSources(dir)))).toEqual([
      'Modelo_B_cutoff_NIC2.csv (NIC2+): valor não numérico: "abc"',
    ]);
  });

  it('lista todos os problemas de uma vez', () => {
    rmSync(join(dir, 'Modelo_B_cutoff_NIC2.csv'));
    rmSync(join(dir, 'Decision_Curve_NIC3.csv'));
    expect(problems(() => buildData(defaultSources(dir)))).toHaveLength(2);
  });
});

describe('readPipelineVersion', () => {
  it('lê a versão', () => {
    expect(readPipelineVersion(dir)).toBe('2.1');
  });

  it('falha sem VERSION', () => {
    rmSync(join(dir, 'VERSION'));
    expect(problems(() => readPipelineVersion(dir))).toHaveLength(1);
  });
});
