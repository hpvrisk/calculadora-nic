import { describe, expect, it } from 'vitest';
import { fill, formatInteger, formatNumber, formatPercent, formatProbability } from '../src/i18n/format.ts';

describe('formatação por idioma', () => {
  it('4,3% em português e 4.3% em inglês', () => {
    expect(formatPercent('pt', 4.3)).toBe('4,3%');
    expect(formatPercent('en', 4.3)).toBe('4.3%');
  });

  it('arredonda como o app.py (empate exato vai para o par)', () => {
    expect(formatPercent('pt', 4.25)).toBe('4,2%');
    expect(formatProbability('en', 0.0426039594547839)).toBe('4.3%');
  });

  it('mantém uma casa decimal em valores inteiros e não agrupa milhares em percentuais', () => {
    expect(formatPercent('pt', 100)).toBe('100,0%');
  });

  it('formata números e inteiros', () => {
    expect(formatNumber('pt', 0.8446, 3)).toBe('0,845');
    expect(formatNumber('en', 0.8446, 3)).toBe('0.845');
    expect(formatInteger('pt', 1689)).toBe('1.689');
    expect(formatInteger('en', 1689)).toBe('1,689');
  });

  it('preenche modelos de texto e falha com valor ausente', () => {
    expect(fill('N = {n}', { n: '1.689' })).toBe('N = 1.689');
    expect(() => fill('{a}', {})).toThrow(/ausente/);
  });
});
