// Página "Como o modelo foi desenvolvido": seções, métricas, gráfico por genótipo, créditos.
import { describe, expect, it } from 'vitest';
import { renderRoute } from './helpers/render.ts';

const text = (el: Element | null) => el!.textContent!.replace(/\s+/g, ' ').trim();
const page = (locale: 'pt' | 'en' = 'pt') => renderRoute(locale, { page: 'methodology' });

describe('página de metodologia', () => {
  it('seções na ordem e subnavegação para as quatro primeiras', async () => {
    const doc = await page();
    expect([...doc.querySelectorAll('[data-section]')].map((s) => s.getAttribute('data-section'))).toEqual([
      'design',
      'steps',
      'model',
      'bands',
      'genotype',
      'credits',
    ]);
    const links = [...doc.querySelectorAll('[data-subnav] a')];
    expect(links.map((a) => text(a))).toEqual(['Desenho', 'Etapas', 'Modelo final', 'Risco por genótipo']);
    for (const a of links) expect(doc.getElementById(a.getAttribute('href')!.slice(1))).not.toBeNull();
  });

  it('não tem <script>: funciona sem JavaScript', async () => {
    expect((await page()).querySelectorAll('main script')).toHaveLength(0);
  });

  it('cartões de números: 1.689, 597 (35,3%), 517 (30,6%), sem card de preditores', async () => {
    const doc = await page();
    const stats = [...doc.querySelectorAll('.stat')].map((s) => `${text(s.querySelector('dd'))} ${text(s.querySelector('dt'))}`);
    expect(stats).toEqual([
      '1.689 mulheres na coorte',
      '597 casos de NIC2+ (35,3%)',
      '517 casos de NIC3+ (30,6%)',
    ]);
    expect(text(doc.querySelector('[data-design-text]'))).toContain('de 2022 a 2024');
  });

  it('9 cartões de etapas numerados, com a legenda das siglas', async () => {
    const doc = await page();
    expect([...doc.querySelectorAll('.step h3')].map((h) => text(h))).toEqual([
      'População e período',
      'Genotipagem estendida',
      'Dados clínicos',
      'Diagnóstico de referência',
      'Desfecho NIC2+',
      'Desfecho NIC3+',
      'Modelagem',
      'Validação interna',
      'Utilidade clínica e aplicação',
    ]);
    const cards = [...doc.querySelectorAll('.step p')].map((p) => text(p));
    expect(cards[0]).toContain('1.689 mulheres');
    expect(cards[0]).toContain('de 2022 a 2024');
    expect(cards[4]).toContain('597 casos (35,3%)');
    expect(cards[5]).toContain('517 casos (30,6%)');
    expect(cards[6]).toContain('16 variáveis candidatas');
    expect(cards[6]).toContain('O etilismo não foi significativo na análise multivariada e foi retirado');
    expect(cards[6]).toContain('15 preditores');
    expect(text(doc.querySelector('[data-steps-legend]'))).toContain('EZT: exérese da zona de transformação');
    expect(text(doc.querySelector('main'))).not.toContain('[a definir]');
  });

  it('variáveis do modelo final: 9 genótipos e 6 variáveis clínicas, com citologia', async () => {
    const doc = await page();
    expect([...doc.querySelectorAll('[data-variables="genotypes"] li')].map((li) => text(li))).toEqual([
      'HPV 16',
      'HPV 18',
      'HPV 31',
      'HPV 45',
      'HPV 51',
      'HPV 52',
      'HPV 33/58',
      'HPV 56/59/66',
      'HPV 35/39/68',
    ]);
    expect([...doc.querySelectorAll('[data-variables="clinical"] li')].map((li) => text(li))[0]).toBe(
      'Citologia de alto risco (ASC-H, HSIL, AGC-H, AIS ou carcinoma)',
    );
  });

  it.each([
    ['nic2', '0,856'],
    ['nic3', '0,851'],
  ])('desempenho %s: só a AUC aparente (%s), sem notas', async (outcome, auc) => {
    const doc = await page();
    const card = doc.querySelector(`[data-performance="${outcome}"]`)!;
    const rows = [...card.querySelectorAll('dl div')].map((r) => `${text(r.querySelector('dt'))}: ${text(r.querySelector('dd'))}`);
    expect(rows).toEqual([`AUC aparente: ${auc}`]);
    expect(card.querySelector('.note')).toBeNull();
    expect(text(doc.querySelector('[data-section="model"]'))).not.toMatch(/2\.1|álcool/);
  });

  it('faixas de risco: 4 blocos', async () => {
    const doc = await page();
    expect(
      [...doc.querySelectorAll('[data-band-strip] li')].map((li) => [...li.children].map((c) => text(c)).join(' ')),
    ).toEqual([
      'Baixo < 10%',
      'Intermediário 10–25%',
      'Alto 25–50%',
      'Muito alto ≥ 50%',
    ]);
  });

  it('sem o destaque do HPV31', async () => {
    const doc = await page();
    expect(doc.querySelector('[data-hpv31]')).toBeNull();
    expect(text(doc.querySelector('main'))).not.toContain('Destaque');
  });

  it('créditos com autora e orientadores, sem instituição', async () => {
    const credits = text((await page()).querySelector('[data-section="credits"]'));
    expect(credits).toContain('Tauana Christina Dias');
    expect(credits).toContain('Orientação: Drª Lidia M. R. B. Arantes');
    expect(credits).toContain('Coorientação: Dr. Júlio C. Possati Resende');
  });

  it('em inglês: CIN, LEEP e "consolidated final diagnosis"', async () => {
    const doc = await page('en');
    const body = text(doc.querySelector('main'));
    expect(body).toContain('Consolidated final diagnosis');
    expect(body).toContain('LEEP/excision of the transformation zone');
    expect(body).toContain('CIN2+ cases (35.3%)');
    expect(body).not.toMatch(/NIC/);
    expect(text(doc.querySelector('[data-performance="nic2"] dl'))).toContain('0.856');
  });
});

describe('gráfico de risco por genótipo', () => {
  const rows = async (locale: 'pt' | 'en' = 'pt') =>
    [...(await page(locale)).querySelectorAll('[data-genotype-bars] .row')];

  it('ordenado pelo NIC2+: HPV16 primeiro e HPV56/59/66 por último', async () => {
    const r = await rows();
    expect(r.map((row) => row.getAttribute('data-genotype'))).toEqual([
      'HPV16',
      'HPV18',
      'HPV31',
      'HPV33/58',
      'HPV51',
      'HPV52',
      'HPV35/39/68',
      'HPV45',
      'HPV56/59/66',
    ]);
  });

  it('primeira linha em português: 73,3% e 66,6%; em inglês com ponto', async () => {
    const values = (row: Element) => [...row.querySelectorAll('.value')].map((v) => text(v));
    expect(values((await rows())[0]!)).toEqual(['73,3%', '66,6%']);
    expect(values((await rows('en'))[0]!)).toEqual(['73.3%', '66.6%']);
  });

  it('um rótulo acessível por barra, com genótipo, desfecho e valor', async () => {
    const doc = await page();
    const bars = [...doc.querySelectorAll('[data-genotype-bars] [data-bar]')];
    expect(bars).toHaveLength(18);
    expect(bars[0]!.getAttribute('aria-label')).toBe('HPV16: NIC2+ em 73,3% das positivas');
    expect(bars[1]!.getAttribute('aria-label')).toBe('HPV16: NIC3+ em 66,6% das positivas');
    expect(text(doc.querySelector('[data-genotype-bars] figcaption'))).toContain('Coinfecções contam em mais de uma linha');
  });
});
