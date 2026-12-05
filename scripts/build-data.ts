// Gera src/generated/ a partir de pipeline-data/: modelos e versão em JSON e as figuras das abas
// (uma por desfecho e idioma).
// Roda antes do build, dos testes e do dev.
// PIPELINE_DATA_DIR troca a pasta de origem; serve só para pré-visualizar o site com dados de teste.
import { mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { buildData, defaultSources, PipelineDataError, readPipelineVersion } from './build-data-lib.ts';
import { FIGURE_LANGS, FIGURES, figureFileName, OUTCOME_SUFFIX, OUTCOMES, type GeneratedMeta } from '../src/lib/model-types.ts';

const root = process.cwd();
const dataDir = resolve(root, process.env['PIPELINE_DATA_DIR'] ?? 'pipeline-data');
const outDir = join(root, 'src', 'generated');

try {
  const pipelineVersion = readPipelineVersion(dataDir);
  const { models, figures } = buildData(defaultSources(dataDir));
  const meta: GeneratedMeta = { pipelineVersion, builtAt: new Date().toISOString() };

  rmSync(outDir, { recursive: true, force: true });
  mkdirSync(join(outDir, 'figures'), { recursive: true });
  const write = (name: string, data: unknown) =>
    writeFileSync(join(outDir, name), JSON.stringify(data, null, 2) + '\n');
  write('models.json', models);
  write('meta.json', meta);
  for (const outcome of OUTCOMES) {
    for (const fig of FIGURES) {
      for (const lang of FIGURE_LANGS) {
        writeFileSync(join(outDir, 'figures', figureFileName(fig, OUTCOME_SUFFIX[outcome], lang)), figures[outcome][fig][lang]);
      }
    }
  }
  const from = dataDir === join(root, 'pipeline-data') ? '' : ` (a partir de ${dataDir})`;
  console.log(`Dados do pipeline v${pipelineVersion} gerados em src/generated/${from}.`);
} catch (err) {
  console.error(err instanceof PipelineDataError ? `\n${err.message}\n` : err);
  process.exit(1);
}
