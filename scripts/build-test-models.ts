// Gera tests/fixtures/models.json, os modelos usados nos testes de cálculo e de interface:
// o NIC2+ v2.3 real de pipeline-data/ e o NIC3+ real, se já estiver lá, ou um NIC3+ sintético.
// Assim os testes não dependem de src/generated/ nem dos arquivos NIC3+ v2.3.
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { buildData, defaultSources } from './build-data-lib.ts';
import { writeSyntheticPipeline } from '../tests/helpers/pipeline-fixture.ts';

const dir = mkdtempSync(join(tmpdir(), 'pipeline-test-'));
try {
  writeSyntheticPipeline(dir);
  const { models } = buildData(defaultSources(dir));
  const out = join(import.meta.dirname, '..', 'tests', 'fixtures', 'models.json');
  writeFileSync(out, JSON.stringify(models, null, 2) + '\n');
  console.log(`Modelos de teste gravados em ${out}.`);
} finally {
  rmSync(dir, { recursive: true, force: true });
}
