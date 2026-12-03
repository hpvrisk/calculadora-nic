// Gera src/generated/*.json a partir de pipeline-data/. Roda antes do build, dos testes e do dev.
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { buildData, defaultSources, PipelineDataError, readPipelineVersion } from './build-data-lib.ts';
import type { GeneratedMeta } from '../src/lib/model-types.ts';

const root = process.cwd();
const dataDir = join(root, 'pipeline-data');
const outDir = join(root, 'src', 'generated');

try {
  const pipelineVersion = readPipelineVersion(dataDir);
  const { models, outcomes } = buildData(defaultSources(dataDir));
  const meta: GeneratedMeta = { pipelineVersion, builtAt: new Date().toISOString() };

  mkdirSync(outDir, { recursive: true });
  const write = (name: string, data: unknown) =>
    writeFileSync(join(outDir, name), JSON.stringify(data, null, 2) + '\n');
  write('models.json', models);
  write('outcomes.json', outcomes);
  write('meta.json', meta);
  console.log(`Dados do pipeline v${pipelineVersion} gerados em src/generated/.`);
} catch (err) {
  console.error(err instanceof PipelineDataError ? `\n${err.message}\n` : err);
  process.exit(1);
}
