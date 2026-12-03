// Textos do site: os do app de referência v2.3, com CIN2+/CIN3+ em inglês.
import { describe, expect, it } from 'vitest';
import { t } from '../src/i18n/dictionary.ts';
import { fill } from '../src/i18n/format.ts';
import { richParts } from '../src/i18n/rich.ts';
import { TAB_TITLES } from '../src/i18n/tabs.ts';

/** Todos os textos de um dicionário, achatados. */
function strings(value: unknown): string[] {
  if (typeof value === 'string') return [value];
  return Object.values(value as Record<string, unknown>).flatMap(strings);
}

describe('textos do app de referência', () => {
  it('resultado em inglês com CIN2+', () => {
    const c = t('en').calc;
    expect(fill(c.estimatedRisk, { outcome: 'CIN2+' })).toBe('Estimated CIN2+ Risk');
    expect(fill(c.high, { outcome: 'CIN2+' })).toBe('HIGH RISK (CIN2+)');
    expect(c.above).toBe('Probability above the model cutoff.');
  });

  it('tela de diagnóstico em inglês: botões "Open CIN2+ Calculator" e "Open CIN3+ Calculator"', () => {
    const d = t('en');
    expect(fill(d.diagnostic.open, { outcome: d.outcome.nic2 })).toBe('▶ Open CIN2+ Calculator');
    expect(fill(d.diagnostic.open, { outcome: d.outcome.nic3 })).toBe('▶ Open CIN3+ Calculator');
  });

  it('o inglês nunca escreve NIC; o português nunca escreve CIN', () => {
    expect(strings(t('en')).filter((s) => /NIC/.test(s))).toEqual([]);
    expect(strings(t('pt')).filter((s) => /CIN/.test(s))).toEqual([]);
  });

  it('textos da tela inicial e do resultado em português são os do app', () => {
    const d = t('pt');
    expect(d.top.diagnosticButton).toBe('▶ Risco de Diagnóstico (NIC2+ / NIC3+)');
    expect(d.top.recurrenceButton).toBe('▶ Risco de Persistência / Recidiva Pós-Tratamento');
    expect(fill(d.diagnostic.open, { outcome: 'NIC3+' })).toBe('▶ Abrir Calculadora NIC3+');
    expect(fill(d.calc.low, { outcome: 'NIC3+' })).toBe('BAIXO RISCO (NIC3+)');
  });

  it('aviso legal do app, com os mesmos destaques em negrito', () => {
    const bold = (text: string) => richParts(text).filter((p) => p.bold).map((p) => p.text);
    expect(bold(t('pt').disclaimer)).toEqual([
      'Aviso legal:',
      'não substitui a avaliação médica',
      'não constituindo diagnóstico',
    ]);
    expect(bold(t('en').disclaimer)).toEqual([
      'Legal notice:',
      'does not replace medical evaluation',
      'does not constitute a diagnosis',
    ]);
  });

  it('títulos das abas: bilíngues e fixos', () => {
    expect(Object.values(TAB_TITLES).every((title) => title.includes(' / '))).toBe(true);
  });
});
