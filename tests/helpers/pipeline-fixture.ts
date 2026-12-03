// Monta numa pasta um pipeline-data completo para testes: o NIC2+ v2.3 real de pipeline-data/
// e um NIC3+ sintético, derivado do NIC2+ mas com valores e figuras diferentes.
// Serve enquanto os arquivos NIC3+ v2.3 não chegam e para testar as guardas do builder.
import { copyFileSync, existsSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { FIGURES } from '../../src/lib/model-types.ts';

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
  for (const name of [...CSVS.map((n) => `${n}_NIC2.csv`), ...FIGURES.map((f) => `${f}_NIC2.png`)]) {
    copyFileSync(join(REAL_DATA, name), join(dir, name));
  }
  const nic3 = (name: string) => join(dir, `${name}_NIC3.csv`);
  for (const name of CSVS) {
    const real = join(REAL_DATA, `${name}_NIC3.csv`);
    if (existsSync(real)) copyFileSync(real, nic3(name));
    else writeFileSync(nic3(name), scaleCsv(readFileSync(join(REAL_DATA, `${name}_NIC2.csv`), 'utf8'), 1.1));
  }
  for (const fig of FIGURES) {
    const real = join(REAL_DATA, `${fig}_NIC3.png`);
    const out = join(dir, `${fig}_NIC3.png`);
    if (existsSync(real)) copyFileSync(real, out);
    else writeFileSync(out, Buffer.concat([readFileSync(join(REAL_DATA, `${fig}_NIC2.png`)), Buffer.from('NIC3')]));
  }
}
