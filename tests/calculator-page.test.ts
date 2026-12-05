// Tela da calculadora renderizada pelo Astro (Container API): abas no idioma ativo,
// figuras do desfecho, aba Sobre e troca de abas sem perder os dados.
import { getContainerRenderer } from '@astrojs/preact/container-renderer';
import { experimental_AstroContainer as AstroContainer } from 'astro/container';
import { loadRenderers } from 'astro:container';
import { Window } from 'happy-dom';
import { describe, expect, it } from 'vitest';
import CalculatorPage from '../src/components/pages/Calculator.astro';
import { setupTabs } from '../src/lib/tabs.ts';

async function renderPage(outcome: 'nic2' | 'nic3', locale: 'pt' | 'en' = 'pt') {
  const renderers = await loadRenderers([getContainerRenderer()]);
  const container = await AstroContainer.create({ renderers });
  const html = await container.renderToString(CalculatorPage, { props: { locale, outcome } });
  // Renderiza no Node (o Astro não roda no navegador) e monta o HTML num DOM de teste.
  const window = new Window();
  window.document.body.innerHTML = html;
  const body = window.document.body as unknown as HTMLElement;
  body.querySelectorAll<HTMLElement>('[data-calc-tabs]').forEach(setupTabs);
  return body;
}

const tabs = (root: ParentNode) => [...root.querySelectorAll<HTMLButtonElement>('[role="tab"]')];
const visiblePanels = (root: ParentNode) =>
  [...root.querySelectorAll<HTMLElement>('[role="tabpanel"]')].filter((p) => !p.hidden).map((p) => p.id);

describe('abas da calculadora', () => {
  it('abertura da calculadora NIC3+: as 6 abas na ordem do app, com Paciente selecionada', async () => {
    const root = await renderPage('nic3');
    expect(tabs(root).map((t) => t.textContent!.trim())).toEqual([
      'Paciente',
      'Tabela de Risco HPV',
      'Nomograma',
      'Calibração',
      'Curva de Decisão',
      'Sobre',
    ]);
    expect(tabs(root)[0]!.getAttribute('aria-selected')).toBe('true');
    expect(visiblePanels(root)).toEqual(['painel-paciente']);
  });

  it('abas em inglês: "HPV Risk Table" e nenhum título com emoji', async () => {
    const en = tabs(await renderPage('nic2', 'en')).map((t) => t.textContent!.trim());
    expect(en[1]).toBe('HPV Risk Table');
    expect(en.filter((title) => /\p{Extended_Pictographic}/u.test(title))).toEqual([]);
  });

  it('troca de aba mantém os dados: o formulário só é escondido, nunca removido', async () => {
    const root = await renderPage('nic2');
    const patient = root.querySelector<HTMLElement>('#painel-paciente')!;
    const marker = root.ownerDocument.createElement('input');
    marker.id = 'dado-digitado';
    marker.value = '50';
    patient.append(marker);

    tabs(root)[2]!.click();
    expect(visiblePanels(root)).toEqual(['painel-nomograma']);
    expect(tabs(root)[2]!.getAttribute('aria-selected')).toBe('true');

    tabs(root)[0]!.click();
    expect(visiblePanels(root)).toEqual(['painel-paciente']);
    expect(root.querySelector<HTMLInputElement>('#dado-digitado')!.value).toBe('50');
  });

  it('setas do teclado movem entre as abas', async () => {
    const root = await renderPage('nic2');
    tabs(root)[0]!.dispatchEvent(new (root.ownerDocument.defaultView!.KeyboardEvent)('keydown', { key: 'ArrowLeft', bubbles: true }));
    expect(visiblePanels(root)).toEqual(['painel-sobre']);
    tabs(root)[5]!.dispatchEvent(new (root.ownerDocument.defaultView!.KeyboardEvent)('keydown', { key: 'Home', bubbles: true }));
    expect(visiblePanels(root)).toEqual(['painel-paciente']);
  });

  it('cada aba de figura mostra só a figura do desfecho, com link para o original', async () => {
    const root = await renderPage('nic2');
    for (const fig of ['Tabela_Risco_HPV', 'Nomograma_Modelo_B', 'Curva_Calibracao', 'Decision_Curve']) {
      const panel = root.querySelector(`[data-figure="${fig}"]`)!;
      expect(panel.querySelectorAll('img')).toHaveLength(1);
      expect(panel.querySelector('img')!.getAttribute('src')).toContain(`${fig}_NIC2_pt`);
      expect(panel.querySelector('figcaption')).toBeNull();
      expect(panel.querySelector('[data-figure-original]')!.getAttribute('href')).toMatch(new RegExp(`${fig}_NIC2_pt.*\\.png`));
    }
  });

  it('as figuras e o link de tamanho original seguem o idioma ativo', async () => {
    const figs = ['Tabela_Risco_HPV', 'Nomograma_Modelo_B', 'Curva_Calibracao', 'Decision_Curve'];
    for (const outcome of ['nic2', 'nic3'] as const) {
      const suffix = outcome === 'nic2' ? 'NIC2' : 'NIC3';
      for (const locale of ['pt', 'en'] as const) {
        const root = await renderPage(outcome, locale);
        const other = locale === 'pt' ? 'en' : 'pt';
        for (const fig of figs) {
          const panel = root.querySelector(`[data-figure="${fig}"]`)!;
          const src = panel.querySelector('img')!.getAttribute('src')!;
          const href = panel.querySelector('[data-figure-original]')!.getAttribute('href')!;
          expect(src).toContain(`${fig}_${suffix}_${locale}`);
          expect(href).toMatch(new RegExp(`${fig}_${suffix}_${locale}.*\\.png`));
          expect(src + href).not.toContain(`_${other}.`);
        }
      }
    }
  });

  it('as figuras do NIC3+ são outras que as do NIC2+', async () => {
    const src = async (o: 'nic2' | 'nic3') =>
      (await renderPage(o)).querySelector('[data-figure="Curva_Calibracao"] img')!.getAttribute('src');
    expect(await src('nic3')).toContain('Curva_Calibracao_NIC3');
    expect(await src('nic2')).not.toBe(await src('nic3'));
  });

  it('aba Sobre: título, modelo, "Pipeline: 2.3" e a lista de saídas', async () => {
    const about = (await renderPage('nic2')).querySelector('#painel-sobre')!;
    expect(about.querySelector('h2')!.textContent).toBe('Calculadora de Risco NIC2+');
    const text = about.textContent!.replace(/\s+/g, ' ');
    expect(text).toContain('Modelo_B');
    expect(about.querySelector('[data-pipeline-version]')!.textContent).toBe('2.3');
    const rows = [...about.querySelectorAll('dl div')].map((d) => `${d.querySelector('dt')!.textContent}: ${d.querySelector('dd')!.textContent}`);
    expect(rows).toEqual(['Modelo: Modelo_B', 'Pipeline: 2.3']);
    expect([...about.querySelectorAll('li')].map((li) => li.textContent)).toEqual([
      'Risco estimado de NIC2+',
      'Classificação de Risco',
      'Nomograma',
      'Calibração',
      'Análise da Curva de Decisão',
    ]);
  });
});

describe('cabeçalho da calculadora', () => {
  const BASE = import.meta.env.BASE_URL.replace(/\/?$/, '/');

  it('título "Risco de NIC2+" e seletor NIC2+ | NIC3+ com o desfecho ativo marcado', async () => {
    const root = await renderPage('nic2');
    expect(root.querySelector('h1')!.textContent!.trim()).toBe('Risco de NIC2+');
    const links = [...root.querySelectorAll('[data-outcome-switch] a')];
    expect(links.map((a) => a.textContent!.trim())).toEqual(['NIC2+', 'NIC3+']);
    expect(links[0]!.getAttribute('aria-current')).toBe('page');
    expect(links[1]!.hasAttribute('aria-current')).toBe(false);
    expect(root.querySelector('[data-outcome]')!.getAttribute('data-outcome')).toBe('nic2');
  });

  it('em inglês o seletor leva à calculadora CIN3+ em inglês', async () => {
    const root = await renderPage('nic2', 'en');
    const nic3 = root.querySelector('[data-switch="nic3"]')!;
    expect(nic3.textContent!.trim()).toBe('CIN3+');
    expect(nic3.getAttribute('href')).toBe(`${BASE}en/calculator/nic3/`);
  });

  it('sem emoji no título', async () => {
    const title = (await renderPage('nic3')).querySelector('h1')!.textContent!;
    expect(title).not.toMatch(/\p{Extended_Pictographic}/u);
  });
});

describe('aviso legal na aba Paciente', () => {
  it('versão compacta, com os negritos do app', async () => {
    const panel = (await renderPage('nic3')).querySelector('#painel-paciente')!;
    const box = panel.querySelector('[data-disclaimer]')!;
    expect(box.classList.contains('is-compact')).toBe(true);
    expect([...box.querySelectorAll('strong')].map((s) => s.textContent)).toEqual([
      'Aviso legal:',
      'não substitui a avaliação médica',
      'não constituindo diagnóstico',
    ]);
  });
});
