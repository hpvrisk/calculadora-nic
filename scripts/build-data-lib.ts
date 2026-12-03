// Lê e valida os arquivos de pipeline-data/ e monta os dados usados pelo site.
// Qualquer problema vira um erro com a lista completa do que está errado: o build não segue
// com valores parciais ou padrão.
import { existsSync, readFileSync } from 'node:fs';
import { basename, join } from 'node:path';
import {
  CALIBRATION_METRICS,
  CV_METRICS,
  HPV_TABLE_CHANNELS,
  MODEL_VARIABLES,
  MODES,
  OUTCOME_LABEL,
  OUTCOME_SUFFIX,
  OUTCOMES,
  type CalibrationMetric,
  type CvMetric,
  type HpvTableChannel,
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
  calibration: string;
  dca: string;
  cvSummary: string;
  calibrationSummary: string;
  validationReport: string;
  hpvTable: string;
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
      calibration: f('Curva_Calibracao') + '.csv',
      dca: f('Decision_Curve') + '.csv',
      cvSummary: f('Resumo_Final_Validacao') + '.csv',
      calibrationSummary: f('Resumo_Calibracao') + '.csv',
      validationReport: f('Relatorio_Validacao') + '.txt',
      hpvTable: f('Tabela_Risco_HPV') + '.csv',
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

function readNumericColumns<K extends string>(path: string, columns: Record<K, string>): Record<K, number>[] {
  const table = readTable(path);
  const indexes = Object.entries(columns).map(([key, name]) => [key, column(table, name as string)] as const);
  if (table.rows.length === 0) throw new Error('sem linhas de dados');
  return table.rows.map((row) => {
    const out = {} as Record<K, number>;
    for (const [key, index] of indexes) out[key as K] = parseDecimal(cell(row, index));
    return out;
  });
}

const CV_METRIC_NAMES: Record<CvMetric, string> = {
  auc: 'AUC',
  sensitivity: 'Sensibilidade',
  specificity: 'Especificidade',
  accuracy: 'Accuracy',
  balancedAccuracy: 'Balanced Accuracy',
  ppv: 'PPV',
  npv: 'NPV',
  f1: 'F1',
  brier: 'Brier',
};

function readCvSummary(path: string): OutcomeData['cv'] {
  const table = readTable(path);
  const [nameCol, meanCol, sdCol] = [0, 1, 2];
  if (table.header.length < 3) throw new Error('esperadas as colunas métrica, média e desvio padrão');
  const byName = new Map(table.rows.map((r) => [cell(r, nameCol).trim(), r] as const));
  const out = {} as OutcomeData['cv'];
  for (const key of CV_METRICS) {
    const row = byName.get(CV_METRIC_NAMES[key]);
    if (!row) throw new Error(`métrica "${CV_METRIC_NAMES[key]}" ausente`);
    out[key] = { mean: parseDecimal(cell(row, meanCol)), sd: parseDecimal(cell(row, sdCol)) };
  }
  return out;
}

const CALIBRATION_METRIC_NAMES: Record<CalibrationMetric, string> = {
  brier: 'Brier Score',
  intercept: 'Calibration Intercept',
  slope: 'Calibration Slope',
  hosmerLemeshow: 'Hosmer-Lemeshow',
  hosmerLemeshowP: 'HL p-value',
  ece: 'ECE',
  mce: 'MCE',
};

function readCalibrationSummary(path: string): OutcomeData['calibrationSummary'] {
  const table = readTable(path);
  const nameCol = column(table, 'Metrica');
  const valueCol = column(table, 'Valor');
  const byName = new Map(table.rows.map((r) => [cell(r, nameCol).trim(), r] as const));
  const out = {} as OutcomeData['calibrationSummary'];
  for (const key of CALIBRATION_METRICS) {
    const row = byName.get(CALIBRATION_METRIC_NAMES[key]);
    if (!row) throw new Error(`métrica "${CALIBRATION_METRIC_NAMES[key]}" ausente`);
    out[key] = parseDecimal(cell(row, valueCol));
  }
  return out;
}

function reportNumber(text: string, label: string): number {
  // Aceita uma unidade depois do número, como em "CrossValidation : 5 folds".
  const match = new RegExp(`^${label}\\s*:\\s*([-+0-9.,eE]+)(?:\\s+[A-Za-z]+)?\\s*$`, 'm').exec(text);
  if (!match?.[1]) throw new Error(`linha "${label}" ausente`);
  return parseDecimal(match[1]);
}

function readValidationReport(path: string): Pick<OutcomeData, 'cohort' | 'bootstrap'> {
  const text = readText(path);
  const patients = reportNumber(text, 'N pacientes');
  const events = reportNumber(text, 'N eventos');
  if (!Number.isInteger(patients) || !Number.isInteger(events) || events <= 0 || events >= patients) {
    throw new Error(`N de pacientes (${patients}) ou de eventos (${events}) inválido`);
  }
  return {
    cohort: {
      patients,
      events,
      folds: reportNumber(text, 'CrossValidation'),
      bootstrapSamples: reportNumber(text, 'Bootstrap'),
    },
    bootstrap: {
      aucApparent: reportNumber(text, 'AUC Aparente'),
      aucCorrected: reportNumber(text, 'AUC Corrigida'),
      brierApparent: reportNumber(text, 'Brier Aparente'),
      brierCorrected: reportNumber(text, 'Brier Corrigido'),
    },
  };
}

function readHpvTable(path: string, outcome: Outcome): OutcomeData['hpvTable'] {
  const table = readTable(path);
  const label = OUTCOME_LABEL[outcome];
  const [channelH, pctH, riskH, cin3H, groupH] = table.header;
  if (table.header.length !== 5 || !channelH || !pctH || !riskH || !cin3H || !groupH) {
    throw new Error(`esperadas 5 colunas, encontradas: ${table.header.join(', ')}`);
  }
  // Confere que as colunas locais são do desfecho certo (evita repetir a troca de tabelas do deploy).
  for (const h of [pctH, riskH]) {
    if (!h.includes(label)) throw new Error(`a coluna "${h}" não é do ${label} (tabela de outro desfecho?)`);
  }
  if (!/CIN3\+/.test(cin3H)) throw new Error(`coluna de CIN3+ em 9 anos não encontrada (encontrada: "${cin3H}")`);

  const rows = table.rows.map((row) => {
    const rawChannel = cell(row, 0).trim();
    const channel = rawChannel.replace(/\*$/, '');
    if (!(HPV_TABLE_CHANNELS as readonly string[]).includes(channel)) throw new Error(`canal HPV desconhecido: "${rawChannel}"`);
    return {
      channel: channel as HpvTableChannel,
      pctCases: parseDecimal(cell(row, 1)),
      localRisk: parseDecimal(cell(row, 2)),
      cin3Risk9y: parseDecimal(cell(row, 3)),
      group: cell(row, 4).trim(),
      pooledFootnote: rawChannel.endsWith('*'),
    };
  });
  const channels = rows.map((r) => r.channel).join(',');
  if (channels !== HPV_TABLE_CHANNELS.join(',')) {
    throw new Error(`canais fora do esperado: ${channels} (esperado ${HPV_TABLE_CHANNELS.join(',')})`);
  }
  return rows;
}

export type BuiltData = { models: ModelSet; outcomes: Record<Outcome, OutcomeData> };

export function buildData(sources: Sources): BuiltData {
  const c = new Collector();
  const models = {} as Partial<Record<Outcome, Partial<Record<Mode, LogisticModel>>>>;
  const outcomes = {} as Partial<Record<Outcome, { [K in keyof OutcomeData]?: OutcomeData[K] | undefined }>>;

  for (const outcome of OUTCOMES) {
    const src = sources[outcome];
    const at = (path: string) => `${basename(path)} (${OUTCOME_LABEL[outcome]})`;
    const all = [
      ...MODES.flatMap((m) => [src.coefficients[m], src.cutoff[m]]),
      src.calibration,
      src.dca,
      src.cvSummary,
      src.calibrationSummary,
      src.validationReport,
      src.hpvTable,
    ];
    const suffixOk = all.map((p) => c.try(at(p), () => checkSuffix(p, outcome)) !== undefined).every(Boolean);
    if (!suffixOk) continue;

    models[outcome] = {};
    for (const mode of MODES) {
      const coef = c.try(at(src.coefficients[mode]), () => readCoefficients(src.coefficients[mode], mode));
      const cutoff = c.try(at(src.cutoff[mode]), () => readCutoff(src.cutoff[mode], mode));
      if (coef && cutoff !== undefined) models[outcome][mode] = { ...coef, cutoff };
    }

    const report = c.try(at(src.validationReport), () => readValidationReport(src.validationReport));
    outcomes[outcome] = {
      ...report,
      cv: c.try(at(src.cvSummary), () => readCvSummary(src.cvSummary)),
      calibrationSummary: c.try(at(src.calibrationSummary), () => readCalibrationSummary(src.calibrationSummary)),
      calibration: c.try(at(src.calibration), () =>
        readNumericColumns(src.calibration, { predicted: 'Probabilidade_Predita', observed: 'Probabilidade_Observada' }),
      ),
      dca: c.try(at(src.dca), () =>
        readNumericColumns(src.dca, {
          threshold: 'Threshold',
          model: 'NetBenefit_Model',
          treatAll: 'NetBenefit_TreatAll',
          treatNone: 'NetBenefit_TreatNone',
        }),
      ),
      hpvTable: c.try(at(src.hpvTable), () => readHpvTable(src.hpvTable, outcome)),
    };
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
