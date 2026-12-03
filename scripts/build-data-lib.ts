// Lê e valida os arquivos de pipeline-data/ e monta os dados usados pelo site.
// Qualquer problema vira um erro com a lista completa do que está errado: o build não segue
// com valores parciais ou padrão.
import { existsSync, readFileSync } from 'node:fs';
import { basename, join } from 'node:path';
import {
  MODEL_VARIABLES,
  MODES,
  OUTCOME_LABEL,
  OUTCOME_SUFFIX,
  OUTCOMES,
  type LogisticModel,
  type Mode,
  type ModelSet,
  type Outcome,
  type OutcomeData,
} from '../src/lib/model-types.ts';
import { parseCsv, parseDecimal, type CsvTable } from './pipeline-csv.ts';

export type OutcomeSources = {
  coefficients: Record<Mode, string>;
  cutoff: Record<Mode, string>;
  /** Relatório de validação do pipeline; dele só se lê o tamanho da coorte. */
  validationReport: string;
};
export type Sources = Record<Outcome, OutcomeSources>;

const MODEL_FILE_PREFIX: Record<Mode, string> = { extended: 'Modelo_B', partial: 'Modelo_Parcial' };

export function defaultSources(dir: string): Sources {
  const make = (outcome: Outcome): OutcomeSources => {
    const s = OUTCOME_SUFFIX[outcome];
    const f = (name: string) => join(dir, `${name}_${s}`);
    return {
      coefficients: { extended: f('Modelo_B_coeficientes') + '.csv', partial: f('Modelo_Parcial_coeficientes') + '.csv' },
      cutoff: { extended: f('Modelo_B_cutoff') + '.csv', partial: f('Modelo_Parcial_cutoff') + '.csv' },
      validationReport: f('Relatorio_Validacao') + '.txt',
    };
  };
  return { nic2: make('nic2'), nic3: make('nic3') };
}

export class PipelineDataError extends Error {
  readonly problems: string[];
  constructor(problems: string[]) {
    super(`Dados do pipeline inválidos:\n${problems.map((p) => `  - ${p}`).join('\n')}`);
    this.problems = problems;
  }
}

/** Coleta problemas sem parar no primeiro, para mostrar tudo de uma vez. */
class Collector {
  problems: string[] = [];
  /** Executa fn; se lançar, registra a mensagem com o contexto e devolve undefined. */
  try<T>(context: string, fn: () => T): T | undefined {
    try {
      return fn();
    } catch (err) {
      this.problems.push(`${context}: ${err instanceof Error ? err.message : String(err)}`);
      return undefined;
    }
  }
}

function readText(path: string): string {
  if (!existsSync(path)) throw new Error('arquivo não encontrado');
  return readFileSync(path, 'utf8');
}

function readTable(path: string): CsvTable {
  return parseCsv(readText(path));
}

function column(table: CsvTable, name: string): number {
  const index = table.header.indexOf(name);
  if (index < 0) throw new Error(`coluna "${name}" ausente (colunas: ${table.header.join(', ')})`);
  return index;
}

function cell(row: string[], index: number): string {
  const value = row[index];
  if (value === undefined) throw new Error(`linha incompleta: ${row.join(';')}`);
  return value;
}

function checkSuffix(path: string, outcome: Outcome): true {
  const name = basename(path);
  const expected = OUTCOME_SUFFIX[outcome];
  const other = OUTCOME_SUFFIX[outcome === 'nic2' ? 'nic3' : 'nic2'];
  if (!new RegExp(`_${expected}\\.[a-z]+$`, 'i').test(name)) {
    const swapped = new RegExp(`_${other}\\.[a-z]+$`, 'i').test(name);
    throw new Error(
      swapped
        ? `arquivo do ${OUTCOME_LABEL[outcome === 'nic2' ? 'nic3' : 'nic2']} usado como dado do ${OUTCOME_LABEL[outcome]} (troca de desfecho)`
        : `o nome do arquivo deveria terminar em _${expected}`,
    );
  }
  return true;
}

function readCoefficients(path: string, mode: Mode): { intercept: number; coefficients: Record<string, number> } {
  const table = readTable(path);
  const varCol = column(table, 'Variavel');
  const betaCol = column(table, 'Beta');
  const values = new Map<string, number>();
  for (const row of table.rows) {
    const name = cell(row, varCol).trim();
    if (values.has(name)) throw new Error(`variável "${name}" repetida`);
    values.set(name, parseDecimal(cell(row, betaCol)));
  }
  const intercept = values.get('const');
  if (intercept === undefined) throw new Error('intercepto ("const") ausente');
  const expected = MODEL_VARIABLES[mode];
  const missing = expected.filter((v) => !values.has(v));
  if (missing.length > 0) throw new Error(`variável faltando: ${missing.join(', ')}`);
  const extra = [...values.keys()].filter((v) => v !== 'const' && !expected.includes(v));
  if (extra.length > 0) throw new Error(`variável inesperada: ${extra.join(', ')}`);
  const coefficients: Record<string, number> = {};
  for (const v of expected) coefficients[v] = values.get(v)!;
  return { intercept, coefficients };
}

function readCutoff(path: string, mode: Mode): number {
  const table = readTable(path);
  const modelCol = column(table, 'Modelo');
  const cutoffCol = column(table, 'Cutoff_Youden');
  const [row, ...rest] = table.rows;
  if (!row || rest.length > 0) throw new Error('esperada exatamente uma linha de cutoff');
  const model = cell(row, modelCol).trim();
  if (model !== MODEL_FILE_PREFIX[mode]) {
    throw new Error(`cutoff do modelo "${model}", esperado "${MODEL_FILE_PREFIX[mode]}"`);
  }
  const cutoff = parseDecimal(cell(row, cutoffCol));
  if (!(cutoff > 0 && cutoff < 1)) throw new Error(`cutoff fora do intervalo (0, 1): ${cutoff}`);
  return cutoff;
}

function readCohort(path: string): OutcomeData['cohort'] {
  const text = readText(path);
  const match = /^N pacientes\s*:\s*([-+0-9.,eE]+)\s*$/m.exec(text);
  if (!match?.[1]) throw new Error('linha "N pacientes" ausente');
  const patients = parseDecimal(match[1]);
  if (!Number.isInteger(patients) || patients <= 0) throw new Error(`N de pacientes inválido: ${patients}`);
  return { patients };
}

export type BuiltData = { models: ModelSet; outcomes: Record<Outcome, OutcomeData> };

export function buildData(sources: Sources): BuiltData {
  const c = new Collector();
  const models = {} as Partial<Record<Outcome, Partial<Record<Mode, LogisticModel>>>>;
  const outcomes = {} as Partial<Record<Outcome, OutcomeData>>;

  for (const outcome of OUTCOMES) {
    const src = sources[outcome];
    const at = (path: string) => `${basename(path)} (${OUTCOME_LABEL[outcome]})`;
    const all = [...MODES.flatMap((m) => [src.coefficients[m], src.cutoff[m]]), src.validationReport];
    const suffixOk = all.map((p) => c.try(at(p), () => checkSuffix(p, outcome)) !== undefined).every(Boolean);
    if (!suffixOk) continue;

    models[outcome] = {};
    for (const mode of MODES) {
      const coef = c.try(at(src.coefficients[mode]), () => readCoefficients(src.coefficients[mode], mode));
      const cutoff = c.try(at(src.cutoff[mode]), () => readCutoff(src.cutoff[mode], mode));
      if (coef && cutoff !== undefined) models[outcome][mode] = { ...coef, cutoff };
    }

    const cohort = c.try(at(src.validationReport), () => readCohort(src.validationReport));
    if (cohort) outcomes[outcome] = { cohort };
  }

  if (c.problems.length > 0) throw new PipelineDataError(c.problems);
  return { models: models as ModelSet, outcomes: outcomes as Record<Outcome, OutcomeData> };
}

export function readPipelineVersion(dir: string): string {
  const path = join(dir, 'VERSION');
  const version = existsSync(path) ? readFileSync(path, 'utf8').trim() : '';
  if (!/^\d+(\.\d+)*$/.test(version)) throw new PipelineDataError([`VERSION: versão do pipeline ausente ou inválida ("${version}")`]);
  return version;
}
