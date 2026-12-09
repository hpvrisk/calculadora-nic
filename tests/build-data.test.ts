import { copyFileSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { buildData, defaultSources, PipelineDataError, readPipelineVersion } from '../scripts/build-data-lib.ts';
import testModels from './fixtures/models.json' with { type: 'json' };
import { writeSyntheticPipeline } from './helpers/pipeline-fixture.ts';

let dir: string;

beforeEach(() => {
  dir = mkdtempSync(join(tmpdir(), 'pipeline-data-'));
  writeSyntheticPipeline(dir);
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
  it('lê os arquivos dos dois desfechos, sem álcool', () => {
    const { models } = buildData(defaultSources(dir));
    expect(models.nic2.extended.intercept).toBe(-2.5757581702719126);
    expect(models.nic2.extended.cutoff).toBe(0.3520062910767303);
    expect(models.nic2.partial.cutoff).toBe(0.31708874267475);
    expect(Object.keys(models.nic2.extended.coefficients)).toHaveLength(15);
    expect(Object.keys(models.nic2.partial.coefficients)).toHaveLength(9);
    expect(models.nic3.extended.cutoff).toBe(0.32536365413921814);
    expect(models.nic3.partial.coefficients).not.toHaveProperty('Etilismo_bin');
  });

  it('rejeita um modelo com a variável de álcool', () => {
    const path = join(dir, 'Modelo_B_coeficientes_NIC3.csv');
    writeFileSync(path, readFileSync(path, 'utf8') + 'Etilismo_bin;0,1;0,1;1,1\n');
    expect(problems(() => buildData(defaultSources(dir)))).toEqual([
      'Modelo_B_coeficientes_NIC3.csv (NIC3+): variável inesperada: Etilismo_bin',
    ]);
  });

  it('rejeita uma variável desconhecida', () => {
    const path = join(dir, 'Modelo_B_coeficientes_NIC2.csv');
    writeFileSync(path, readFileSync(path, 'utf8') + 'Outra_variavel;0,1;0,1;1,1\n');
    expect(problems(() => buildData(defaultSources(dir)))).toEqual([
      'Modelo_B_coeficientes_NIC2.csv (NIC2+): variável inesperada: Outra_variavel',
    ]);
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

  it('não aceita cutoff padrão: falha em valor não numérico', () => {
    writeFileSync(join(dir, 'Modelo_B_cutoff_NIC2.csv'), 'Modelo;Cutoff_Youden\nModelo_B;abc\n');
    expect(problems(() => buildData(defaultSources(dir)))).toEqual([
      'Modelo_B_cutoff_NIC2.csv (NIC2+): valor não numérico: "abc"',
    ]);
  });

  it('falha quando falta uma figura (figura ausente)', () => {
    rmSync(join(dir, 'Curva_Calibracao_NIC3_pt.png'));
    expect(problems(() => buildData(defaultSources(dir)))).toEqual([
      'Curva_Calibracao_NIC3_pt.png (NIC3+, versão em português): figura não encontrada',
    ]);
  });

  it('falha quando falta a versão de uma figura em um idioma (figura sem versão em um idioma)', () => {
    rmSync(join(dir, 'Tabela_Risco_HPV_NIC2_en.png'));
    expect(problems(() => buildData(defaultSources(dir)))).toEqual([
      'Tabela_Risco_HPV_NIC2_en.png (NIC2+, versão em inglês): figura não encontrada',
    ]);
  });

  it('falha quando a figura do NIC3+ é cópia da do NIC2+ (figura copiada de outro desfecho)', () => {
    copyFileSync(join(dir, 'Nomograma_Modelo_B_NIC2_en.png'), join(dir, 'Nomograma_Modelo_B_NIC3_en.png'));
    expect(problems(() => buildData(defaultSources(dir)))).toEqual([
      'Nomograma_Modelo_B_NIC3_en.png: figura idêntica à do NIC2+ na versão em inglês (as figuras dos dois desfechos são iguais)',
    ]);
  });

  it('devolve as figuras de cada desfecho em cada idioma', () => {
    const { figures } = buildData(defaultSources(dir));
    for (const outcome of ['nic2', 'nic3'] as const) {
      for (const fig of ['Tabela_Risco_HPV', 'Nomograma_Modelo_B', 'Curva_Calibracao', 'Decision_Curve'] as const) {
        expect(figures[outcome][fig].pt.equals(figures[outcome][fig].en)).toBe(false);
      }
    }
  });

  it('falha quando os coeficientes NIC3+ são cópia dos NIC2+ (coeficientes NIC3+ copiados do NIC2+)', () => {
    copyFileSync(join(dir, 'Modelo_B_coeficientes_NIC2.csv'), join(dir, 'Modelo_B_coeficientes_NIC3.csv'));
    expect(problems(() => buildData(defaultSources(dir)))).toEqual([
      'Modelo_B_coeficientes_NIC3.csv: os coeficientes do NIC2+ e NIC3+ são iguais (modelos dos dois desfechos são iguais)',
    ]);
  });

  it('falha quando o cutoff NIC3+ é igual ao do NIC2+', () => {
    copyFileSync(join(dir, 'Modelo_Parcial_cutoff_NIC2.csv'), join(dir, 'Modelo_Parcial_cutoff_NIC3.csv'));
    expect(problems(() => buildData(defaultSources(dir)))).toEqual([
      'Modelo_Parcial_cutoff_NIC3.csv: o cutoff do NIC2+ e NIC3+ é igual (modelos dos dois desfechos são iguais)',
    ]);
  });

  it('lista todos os problemas de uma vez', () => {
    rmSync(join(dir, 'Modelo_B_cutoff_NIC2.csv'));
    rmSync(join(dir, 'Decision_Curve_NIC3_en.png'));
    expect(problems(() => buildData(defaultSources(dir)))).toHaveLength(2);
  });
});

describe('tests/fixtures/models.json', () => {
  it('está em dia com pipeline-data/ (se falhar, rode npm run test-models)', () => {
    expect(buildData(defaultSources(dir)).models).toEqual(testModels);
  });
});

describe('readPipelineVersion', () => {
  it('lê a versão', () => {
    expect(readPipelineVersion(dir)).toBe('3.0');
  });

  it('falha sem VERSION', () => {
    rmSync(join(dir, 'VERSION'));
    expect(problems(() => readPipelineVersion(dir))).toHaveLength(1);
  });
});
