// Monta numa pasta um pipeline-data completo para testes, copiado de pipeline-data/. Se faltar
// algum arquivo NIC3+, cria um sintético, derivado do NIC2+ com valores e figuras diferentes.
import { copyFileSync, existsSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { FIGURE_LANGS, FIGURES, figureFileName } from '../../src/lib/model-types.ts';

export const REAL_DATA = join(import.meta.dirname, '..', '..', 'pipeline-data');

const CSVS = ['Modelo_B_coeficientes', 'Modelo_B_cutoff', 'Modelo_Parcial_coeficientes', 'Modelo_Parcial_cutoff'];

const decimal = (s: string) => Number(s.replace(',', '.'));
const pt = (n: number) => String(n).replace('.', ',');

/** Multiplica cada valor numérico (exceto o cabeçalho e a 1ª coluna) por um fator. */
function scaleCsv(text: string, factor: number): string {
  const [header, ...rows] = text.trimEnd().split('\n');
  const out = rows.map((row) => {
    const [name, ...vals] = row.split(';');
    return [name, ...vals.map((v) => pt(decimal(v) * factor))].join(';');
  });
  return [header, ...out].join('\n') + '\n';
}

export function writeSyntheticPipeline(dir: string): void {
  writeFileSync(join(dir, 'VERSION'), readFileSync(join(REAL_DATA, 'VERSION')));
  const figures = (suffix: 'NIC2' | 'NIC3') => FIGURES.flatMap((f) => FIGURE_LANGS.map((lang) => figureFileName(f, suffix, lang)));
  for (const name of [...CSVS.map((n) => `${n}_NIC2.csv`), ...figures('NIC2')]) {
    copyFileSync(join(REAL_DATA, name), join(dir, name));
  }
  const nic3 = (name: string) => join(dir, `${name}_NIC3.csv`);
  for (const name of CSVS) {
    const real = join(REAL_DATA, `${name}_NIC3.csv`);
    if (existsSync(real)) copyFileSync(real, nic3(name));
    else writeFileSync(nic3(name), scaleCsv(readFileSync(join(REAL_DATA, `${name}_NIC2.csv`), 'utf8'), 1.1));
  }
  for (const name of figures('NIC3')) {
    const real = join(REAL_DATA, name);
    const out = join(dir, name);
    if (existsSync(real)) copyFileSync(real, out);
    else writeFileSync(out, Buffer.concat([readFileSync(join(REAL_DATA, name.replace('_NIC3_', '_NIC2_'))), Buffer.from('NIC3')]));
  }
}
