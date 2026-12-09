// Tela inicial: cartões dos desfechos com definição, métricas e botão; acesso à recidiva;
// faixa "Sobre o modelo" com link para a metodologia.
import { describe, expect, it } from 'vitest';
import { routePath } from '../src/i18n/routes.ts';
import { renderRoute } from './helpers/render.ts';

const BASE = import.meta.env.BASE_URL.replace(/\/?$/, '/');
const text = (el: Element | null) => el!.textContent!.replace(/\s+/g, ' ').trim();

describe('tela inicial', () => {
  it('título e rótulo, sem subtítulo, quadro de coorte e versão nem etiquetas', async () => {
    const doc = await renderRoute('pt', { page: 'top' });
    expect(text(doc.querySelector('h1'))).toBe('Calculadora de Risco');
    expect(text(doc.querySelector('.eyebrow'))).toBe('Ferramenta de apoio à decisão clínica');
    expect(doc.querySelector('.hero .lead')).toBeNull();
    const body = text(doc.querySelector('main'));
    for (const removed of ['Coorte de desenvolvimento', 'Versão dos modelos', 'Desfecho principal', 'Maior especificidade']) {
      expect(body).not.toContain(removed);
    }
  });

  it.each([
    ['pt', 'Calculadora de Risco'],
    ['en', 'Risk Calculator'],
  ] as const)('%s: título da tela e da aba, e sufixo da aba nas demais páginas', async (locale, title) => {
    const top = await renderRoute(locale, { page: 'top' });
    expect(text(top.querySelector('h1'))).toBe(title);
    expect(top.title).toBe(title);
    const methodology = await renderRoute(locale, { page: 'methodology' });
    expect(methodology.title.endsWith(` · ${title}`)).toBe(true);
  });

  it('cartão NIC2+: AUC aparente 0,856 sem nota e prevalência 35,3%', async () => {
    const card = (await renderRoute('pt', { page: 'top' })).querySelector('[data-outcome-card="nic2"]')!;
    expect(text(card.querySelector('h3'))).toBe('NIC2+');
    expect(text(card.querySelector('[data-auc]'))).toBe('0,856');
    expect(text(card)).toContain('AUC aparente');
    expect(card.querySelector('[data-v21-note]')).toBeNull();
    expect(text(card.querySelector('[data-prevalence]'))).toBe('35,3%');
  });

  it('cartão NIC3+: definição sem NIC2 isolado, AUC 0,851, prevalência 30,6%', async () => {
    const card = (await renderRoute('pt', { page: 'top' })).querySelector('[data-outcome-card="nic3"]')!;
    expect(text(card.querySelector('[data-definition]'))).toContain('NIC2 isolado não conta como NIC3+');
    expect(text(card.querySelector('[data-auc]'))).toBe('0,851');
    expect(text(card.querySelector('[data-prevalence]'))).toBe('30,6%');
  });

  it('botões abrem as calculadoras; em inglês dizem "Open CIN2+ calculator"', async () => {
    const pt = await renderRoute('pt', { page: 'top' });
    expect(pt.querySelector('[data-open="nic3"]')!.getAttribute('href')).toBe(
      BASE + routePath('pt', { page: 'calculator', outcome: 'nic3' }),
    );
    expect(text(pt.querySelector('[data-open="nic3"]'))).toBe('Abrir calculadora NIC3+');
    const en = await renderRoute('en', { page: 'top' });
    expect(text(en.querySelector('[data-open="nic2"]'))).toBe('Open CIN2+ calculator');
    expect(text(en.querySelector('[data-open="nic3"]'))).toBe('Open CIN3+ calculator');
    expect(text(en.querySelector('[data-auc]'))).toBe('0.856');
    expect(text(en.querySelector('[data-outcome-card="nic2"] [data-definition]'))).toContain(
      'consolidated final diagnosis from biopsy and LEEP',
    );
  });

  it('cartão de recidiva "Em desenvolvimento" leva à tela de recidiva', async () => {
    const doc = await renderRoute('pt', { page: 'top' });
    const card = doc.querySelector('[data-nav="recurrence"]')!;
    expect(card.getAttribute('href')).toBe(BASE + routePath('pt', { page: 'recurrence' }));
    expect(text(card)).toContain('Em desenvolvimento');
  });

  it('faixa "Sobre o modelo": 3 colunas e "Saiba mais" para a metodologia', async () => {
    const doc = await renderRoute('en', { page: 'top' });
    expect(doc.querySelectorAll('.about-steps > li')).toHaveLength(3);
    expect(doc.querySelector('[data-learn-more]')!.getAttribute('href')).toBe(`${BASE}en/methodology/`);
  });

  it('cores por desfecho: cada cartão marca o seu data-outcome', async () => {
    const doc = await renderRoute('pt', { page: 'top' });
    expect(doc.querySelector('[data-outcome-card="nic2"]')!.getAttribute('data-outcome')).toBe('nic2');
    expect(doc.querySelector('[data-outcome-card="nic3"]')!.getAttribute('data-outcome')).toBe('nic3');
  });
});

describe('tela de recidiva', () => {
  it.each(['pt', 'en'] as const)('%s: título sem emoji, "em desenvolvimento" e nenhum campo de entrada', async (locale) => {
    const doc = await renderRoute(locale, { page: 'recurrence' });
    const title = text(doc.querySelector('h1'));
    expect(title).toBe(
      locale === 'pt' ? 'Risco de Persistência / Recidiva Pós-Tratamento' : 'Post-Treatment Persistence / Recurrence Risk',
    );
    expect(text(doc.querySelector('[data-recurrence-status] h2'))).toBe(
      locale === 'pt' ? 'Em desenvolvimento' : 'Under development',
    );
    expect(doc.querySelectorAll('main input, main select')).toHaveLength(0);
  });
});
