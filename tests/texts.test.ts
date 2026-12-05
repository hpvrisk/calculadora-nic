// Textos do site: CIN2+/CIN3+ em inglês, aviso legal do app de referência, nenhum emoji,
// terminologia e nenhum nome de instituição.
import { describe, expect, it } from 'vitest';
import { t } from '../src/i18n/dictionary.ts';
import { richParts } from '../src/i18n/rich.ts';
import { ALL_ROUTES, LOCALES, routePath } from '../src/i18n/routes.ts';
import { TABS } from '../src/i18n/tabs.ts';
import { renderRoute } from './helpers/render.ts';

/** Todos os textos de um dicionário, achatados. */
function strings(value: unknown): string[] {
  if (typeof value === 'string') return [value];
  return Object.values(value as Record<string, unknown>).flatMap(strings);
}

const EMOJI = /\p{Extended_Pictographic}/u;

const pages = LOCALES.flatMap((locale) => ALL_ROUTES.map((route) => ({ locale, route })));
const pageCases = pages.map((p) => [`${p.locale} /${routePath(p.locale, p.route)}`, p] as const);

/** Texto visível e atributos lidos por leitores de tela/navegadores (title, alt, aria-label). */
function visibleText(doc: Document): string {
  const attrs = [...doc.querySelectorAll('[alt], [aria-label], [title]')].flatMap((el) =>
    ['alt', 'aria-label', 'title'].map((a) => el.getAttribute(a) ?? ''),
  );
  const metas = [...doc.querySelectorAll('meta[content]')].map((m) => m.getAttribute('content') ?? '');
  return [doc.title, ...metas, doc.body.textContent ?? '', ...attrs].join('\n');
}

/** Nomes ou termos que identificariam uma instituição. */
const INSTITUTION = /hospital|instituto|institute|universidade|university|fundação|foundation|barretos|\bHCB\b|\bIEP\b/i;

describe('textos dos dicionários', () => {
  it('o inglês nunca escreve NIC; o português nunca escreve CIN', () => {
    expect(strings(t('en')).filter((s) => /NIC/.test(s))).toEqual([]);
    expect(strings(t('pt')).filter((s) => /CIN/.test(s))).toEqual([]);
  });

  it('aviso legal do app, com os mesmos destaques em negrito e sem emoji', () => {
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
    expect(t('pt').disclaimer.startsWith('**Aviso legal:**')).toBe(true);
    expect(t('en').disclaimer.startsWith('**Legal notice:**')).toBe(true);
  });

  it('títulos das abas no idioma ativo', () => {
    expect(TABS.map((k) => t('pt').tabs.titles[k])).toEqual([
      'Paciente',
      'Tabela de Risco HPV',
      'Nomograma',
      'Calibração',
      'Curva de Decisão',
      'Sobre',
    ]);
    expect(TABS.map((k) => t('en').tabs.titles[k])).toEqual([
      'Patient',
      'HPV Risk Table',
      'Nomogram',
      'Calibration',
      'Decision Curve',
      'About',
    ]);
  });

  it('nenhum texto dos dicionários tem emoji', () => {
    for (const locale of LOCALES) expect(strings(t(locale)).filter((s) => EMOJI.test(s))).toEqual([]);
  });
});

describe('site gerado', () => {
  it.each(pageCases)('%s: sem emoji no texto visível nem nos atributos de acessibilidade', async (_, p) => {
    const text = visibleText(await renderRoute(p.locale, p.route));
    expect(text.match(new RegExp(EMOJI, 'gu')) ?? []).toEqual([]);
  });
});

describe('terminologia e identificação', () => {
  it.each(pageCases)('%s: sem nome de instituição nas páginas, títulos e metadados', async (_, p) => {
    const text = visibleText(await renderRoute(p.locale, p.route));
    expect(text.match(new RegExp(INSTITUTION, 'gi')) ?? []).toEqual([]);
  });

  it.each(pageCases.filter(([, p]) => p.locale === 'pt'))('%s: escreve "câncer do colo do útero", nunca "câncer cervical"', async (_, p) => {
    const text = visibleText(await renderRoute(p.locale, p.route));
    expect(text).not.toMatch(/c[âa]ncer cervical/i);
  });

  it('os dicionários não usam "câncer cervical" nem nome de instituição', () => {
    for (const locale of LOCALES) {
      expect(strings(t(locale)).filter((s) => INSTITUTION.test(s))).toEqual([]);
    }
    expect(strings(t('pt')).filter((s) => /c[âa]ncer cervical/i.test(s))).toEqual([]);
  });
});
