// Layout comum (cabeçalho, rodapé, aviso) renderizado em todas as telas e nos dois idiomas.
import { describe, expect, it } from 'vitest';
import { ALL_ROUTES, LOCALES, routePath, type Route } from '../src/i18n/routes.ts';
import { renderRoute } from './helpers/render.ts';

const BASE = import.meta.env.BASE_URL.replace(/\/?$/, '/');
const pages = LOCALES.flatMap((locale) => ALL_ROUTES.map((route) => ({ locale, route })));
const label = (p: { locale: string; route: Route }) => `${p.locale} ${routePath(p.locale as 'pt', p.route) || '(inicial)'}`;

describe('cabeçalho', () => {
  it.each(pages.map((p) => [label(p), p] as const))('%s: pílula PT | EN leva à mesma tela no outro idioma', async (_, p) => {
    const doc = await renderRoute(p.locale, p.route);
    const other = p.locale === 'pt' ? 'en' : 'pt';
    const switches = [...doc.querySelectorAll('[data-lang-switch]')];
    expect(switches).toHaveLength(1);
    expect(switches[0]!.getAttribute('href')).toBe(BASE + routePath(other, p.route));
    expect(switches[0]!.textContent!.trim()).toBe(other.toUpperCase());
    const active = doc.querySelector('.lang-pill [aria-current="true"]')!;
    expect(active.textContent!.trim()).toBe(p.locale.toUpperCase());
  });

  it.each(pages.map((p) => [label(p), p] as const))('%s: links de metodologia e de citação', async (_, p) => {
    const doc = await renderRoute(p.locale, p.route);
    expect(doc.querySelector('[data-nav-methodology]')!.getAttribute('href')).toBe(
      BASE + routePath(p.locale, { page: 'methodology' }),
    );
    const cite = doc.querySelector('[data-nav-cite]')!.getAttribute('href')!;
    expect(cite.startsWith('#')).toBe(true);
    expect(doc.getElementById(cite.slice(1))?.hasAttribute('data-citation')).toBe(true);
    expect(doc.querySelector('[data-brand]')!.getAttribute('href')).toBe(BASE + routePath(p.locale, { page: 'top' }));
  });
});

describe('rodapé', () => {
  it('citação ainda não definida aparece com o marcador', async () => {
    expect((await renderRoute('pt', { page: 'top' })).querySelector('[data-citation]')!.textContent).toContain(
      'Como citar: [a definir]',
    );
    expect((await renderRoute('en', { page: 'top' })).querySelector('[data-citation]')!.textContent).toContain(
      'How to cite: [to be defined]',
    );
  });

  it('versão do pipeline e data de publicação', async () => {
    const text = (await renderRoute('pt', { page: 'methodology' })).querySelector('[data-version]')!.textContent!;
    expect(text).toMatch(/Modelos do pipeline v2\.3 · Publicado em \d+ de \S+ de \d{4}/);
  });

  it('aviso legal no rodapé fora da calculadora, sem emoji e com ícone SVG', async () => {
    const doc = await renderRoute('pt', { page: 'top' });
    const box = doc.querySelector('footer [data-disclaimer]')!;
    expect(box.querySelector('svg')).not.toBeNull();
    expect([...box.querySelectorAll('strong')].map((s) => s.textContent)).toEqual([
      'Aviso legal:',
      'não substitui a avaliação médica',
      'não constituindo diagnóstico',
    ]);
  });
});
