import { describe, expect, it } from 'vitest';
import { parseCsv, parseDecimal } from '../scripts/pipeline-csv.ts';

describe('parseDecimal', () => {
  it('lê vírgula decimal', () => {
    expect(parseDecimal('-2,5680225053809513')).toBe(-2.5680225053809513);
  });

  it('lê notação científica com vírgula', () => {
    expect(parseDecimal('-4,39e-15')).toBe(-4.39e-15);
    expect(parseDecimal('-4,394242023601765e-15')).toBe(-4.394242023601765e-15);
  });

  it('lê inteiros e valores com espaços em volta', () => {
    expect(parseDecimal(' 6,3 ')).toBe(6.3);
    expect(parseDecimal('0')).toBe(0);
  });

  it('rejeita texto, vazio e valores não finitos', () => {
    for (const bad of ['', 'abc', 'NaN', 'inf', '1,2,3', '1e999']) {
      expect(() => parseDecimal(bad)).toThrow(/não numérico/);
    }
  });
});

describe('parseCsv', () => {
  it('separa cabeçalho e linhas com ";"', () => {
    const table = parseCsv('Variavel;Beta\nconst;-2,5\nHPV16;2,2\n');
    expect(table).toEqual({ header: ['Variavel', 'Beta'], rows: [['const', '-2,5'], ['HPV16', '2,2']] });
  });

  it('aceita BOM, CRLF e campos entre aspas com quebra de linha', () => {
    const table = parseCsv('﻿A;"B\n(x)"\r\n1;"2;3"\r\n');
    expect(table.header).toEqual(['A', 'B\n(x)']);
    expect(table.rows).toEqual([['1', '2;3']]);
  });

  it('falha em CSV vazio', () => {
    expect(() => parseCsv('')).toThrow(/vazio/);
  });
});
