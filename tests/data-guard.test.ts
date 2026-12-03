import { describe, expect, it } from 'vitest';
import { checkPaths } from '../scripts/data-guard.ts';

describe('checkPaths', () => {
  it('aceita um arquivo permitido em pipeline-data/', () => {
    expect(checkPaths(['pipeline-data/Modelo_B_coeficientes_NIC2.csv'])).toEqual([]);
  });

  it('rejeita o dataset de pacientes em qualquer lugar', () => {
    expect(checkPaths(['dataset_completo.csv', 'pipeline-data/dataset_completo_NIC3.csv'])).toEqual([
      { path: 'dataset_completo.csv', reason: 'patient-data' },
      { path: 'pipeline-data/dataset_completo_NIC3.csv', reason: 'patient-data' },
    ]);
  });

  it('rejeita os demais padrões de dados de paciente, sem diferenciar maiúsculas', () => {
    const paths = [
      'HPV_Tauana_19_06_26_NIC2_UTF8.csv',
      'src/Predicoes_Modelo_B.csv',
      'probabilidades_modelo.csv',
      'pipeline-data/Fold_1_Predicoes.csv',
    ];
    expect(checkPaths(paths).map((v) => v.reason)).toEqual(Array(4).fill('patient-data'));
  });

  it('rejeita um arquivo desconhecido em pipeline-data/', () => {
    expect(checkPaths(['pipeline-data/Comparacao_Modelos.csv'])).toEqual([
      { path: 'pipeline-data/Comparacao_Modelos.csv', reason: 'not-allowed' },
    ]);
  });

  it('rejeita os arquivos de metodologia e tabelas retirados do site', () => {
    const paths = [
      'pipeline-data/Decision_Curve_NIC2.csv',
      'pipeline-data/Tabela_Risco_HPV_NIC3.csv',
      'pipeline-data/Nomograma_Modelo_B_NIC2.png',
    ];
    expect(checkPaths(paths)).toEqual(paths.map((path) => ({ path, reason: 'not-allowed' })));
  });

  it('aceita o relatório de validação, fonte do tamanho da coorte', () => {
    expect(checkPaths(['pipeline-data/Relatorio_Validacao_NIC3.txt', 'pipeline-data/VERSION'])).toEqual([]);
  });

  it('rejeita CSV fora de pipeline-data/', () => {
    expect(checkPaths(['src/dados.csv'])).toEqual([{ path: 'src/dados.csv', reason: 'csv-outside-pipeline-data' }]);
  });

  it('ignora arquivos comuns do site', () => {
    expect(checkPaths(['src/pages/index.astro', 'README.md', 'tests/fixtures/referencia_app_v2_1.json'])).toEqual([]);
  });
});
