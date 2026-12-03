import { describe, expect, it } from 'vitest';
import { ALL_ROUTES, backRoute, LOCALES, routePath, type Route } from '../src/i18n/routes.ts';

describe('rotas do site', () => {
  const paths = LOCALES.flatMap((locale) => ALL_ROUTES.map((route) => routePath(locale, route)));

  it('gera exatamente as 10 telas: inicial, diagnóstico, recidiva e duas calculadoras, em pt e en', () => {
    expect(paths).toEqual([
      '',
      'diagnostico/',
      'recidiva/',
      'calculadora/nic2/',
      'calculadora/nic3/',
      'en/',
      'en/diagnostic/',
      'en/recurrence/',
      'en/calculator/nic2/',
      'en/calculator/nic3/',
    ]);
  });

  it('não tem a página Sobre separada nem páginas de metodologia', () => {
    for (const p of paths) expect(p).not.toMatch(/sobre|about|metodologia|methods|tabela-hpv|hpv-table/);
  });
});

describe('botão Voltar', () => {
  const back = (route: Route) => {
    const target = backRoute(route);
    return target && routePath('pt', target);
  };

  it('a tela inicial não tem Voltar', () => {
    expect(backRoute({ page: 'top' })).toBeUndefined();
  });

  it('diagnóstico e recidiva voltam para a tela inicial', () => {
    expect(back({ page: 'diagnostic' })).toBe('');
    expect(back({ page: 'recurrence' })).toBe('');
  });

  it('as calculadoras voltam para a escolha do desfecho', () => {
    expect(back({ page: 'calculator', outcome: 'nic2' })).toBe('diagnostico/');
    expect(back({ page: 'calculator', outcome: 'nic3' })).toBe('diagnostico/');
  });
});
