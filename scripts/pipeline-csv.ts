// Leitura dos CSVs gravados pelo pipeline Python (pandas com sep=";" e decimal=",").

export type CsvTable = { header: string[]; rows: string[][] };

/** Divide o texto em linhas e campos, aceitando campos entre aspas (com ";" ou quebras de linha). */
export function parseCsv(text: string): CsvTable {
  const src = text.replace(/^﻿/, '');
  const records: string[][] = [];
  let field = '';
  let record: string[] = [];
  let quoted = false;

  for (let i = 0; i < src.length; i++) {
    const ch = src[i];
    if (quoted) {
      if (ch === '"') {
        if (src[i + 1] === '"') {
          field += '"';
          i++;
        } else {
          quoted = false;
        }
      } else {
        field += ch;
      }
    } else if (ch === '"') {
      quoted = true;
    } else if (ch === ';') {
      record.push(field);
      field = '';
    } else if (ch === '\n' || ch === '\r') {
      if (ch === '\r' && src[i + 1] === '\n') i++;
      record.push(field);
      records.push(record);
      record = [];
      field = '';
    } else {
      field += ch;
    }
  }
  if (quoted) throw new Error('CSV com aspas não fechadas');
  if (field !== '' || record.length > 0) {
    record.push(field);
    records.push(record);
  }

  const nonEmpty = records.filter((r) => !(r.length === 1 && r[0]?.trim() === ''));
  const [header, ...rows] = nonEmpty;
  if (!header) throw new Error('CSV vazio');
  return { header: header.map((h) => h.trim()), rows };
}

/** Converte um número com vírgula decimal ("-2,568", "-4,39e-15") em number. Falha se não for finito. */
export function parseDecimal(raw: string): number {
  const text = raw.trim();
  if (!/^[+-]?(\d+([.,]\d*)?|[.,]\d+)(e[+-]?\d+)?$/i.test(text)) {
    throw new Error(`valor não numérico: "${raw}"`);
  }
  const value = Number(text.replace(',', '.'));
  if (!Number.isFinite(value)) throw new Error(`valor não numérico: "${raw}"`);
  return value;
}
