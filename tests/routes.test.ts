import { describe, expect, it } from 'vitest';
import { ALL_ROUTES, LOCALES, routePath } from '../src/i18n/routes.ts';

describe('rotas do site', () => {
  const paths = LOCALES.flatMap((locale) => ALL_ROUTES.map((route) => routePath(locale, route)));

  it('gera exatamente as 8 páginas: home, duas calculadoras e Sobre, em pt e en', () => {
    expect(paths).toEqual([
      '',
      'calculadora/nic2/',
      'calculadora/nic3/',
      'sobre/',
      'en/',
      'en/calculator/nic2/',
      'en/calculator/nic3/',
      'en/about/',
    ]);
  });

  it('não tem páginas de metodologia nem de tabela HPV', () => {
    for (const p of paths) expect(p).not.toMatch(/metodologia|methods|tabela-hpv|hpv-table/);
  });
});
