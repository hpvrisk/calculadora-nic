import { describe, expect, it } from 'vitest';
import { ALL_ROUTES, backRoute, LOCALES, routePath, type Route } from '../src/i18n/routes.ts';
import { renderRoute } from './helpers/render.ts';

const BASE = import.meta.env.BASE_URL.replace(/\/?$/, '/');

describe('rotas do site', () => {
  const paths = LOCALES.flatMap((locale) => ALL_ROUTES.map((route) => routePath(locale, route)));

  it('gera as 12 telas: inicial, diagnóstico (redirecionamento), recidiva, metodologia e duas calculadoras, em pt e en', () => {
    expect(paths).toEqual([
      '',
      'diagnostico/',
      'recidiva/',
      'metodologia/',
      'calculadora/nic2/',
      'calculadora/nic3/',
      'en/',
      'en/diagnostic/',
      'en/recurrence/',
      'en/methodology/',
      'en/calculator/nic2/',
      'en/calculator/nic3/',
    ]);
  });

  it('não tem página Sobre separada nem páginas de tabela HPV', () => {
    for (const p of paths) expect(p).not.toMatch(/sobre|about|tabela-hpv|hpv-table/);
  });
});

describe('botão Voltar', () => {
  const back = (route: Route) => {
    const target = backRoute(route);
    return target && routePath('pt', target);
  };

  it('a tela inicial e o redirecionamento não têm Voltar', () => {
    expect(backRoute({ page: 'top' })).toBeUndefined();
    expect(backRoute({ page: 'diagnostic' })).toBeUndefined();
  });

  it('recidiva, metodologia e calculadoras voltam para a tela inicial', () => {
    expect(back({ page: 'recurrence' })).toBe('');
    expect(back({ page: 'methodology' })).toBe('');
    expect(back({ page: 'calculator', outcome: 'nic2' })).toBe('');
    expect(back({ page: 'calculator', outcome: 'nic3' })).toBe('');
  });

  it('Voltar da calculadora em inglês leva à tela inicial em inglês', async () => {
    const doc = await renderRoute('en', { page: 'calculator', outcome: 'nic2' });
    expect(doc.querySelector('[data-back]')!.getAttribute('href')).toBe(`${BASE}en/`);
  });
});

describe('endereço antigo da escolha de desfecho', () => {
  it.each([
    ['pt', ''],
    ['en', 'en/'],
  ] as const)('%s: redireciona para a tela inicial do mesmo idioma, também sem JavaScript', async (locale, home) => {
    const doc = await renderRoute(locale, { page: 'diagnostic' });
    expect(doc.querySelector('meta[http-equiv="refresh"]')!.getAttribute('content')).toBe(`0; url=${BASE}${home}`);
    expect(doc.querySelector('link[rel="canonical"]')!.getAttribute('href')).toBe(`${BASE}${home}`);
    expect(doc.querySelector('[data-redirect-link]')!.getAttribute('href')).toBe(`${BASE}${home}`);
    expect(doc.querySelector('[data-back]')).toBeNull();
  });
});
