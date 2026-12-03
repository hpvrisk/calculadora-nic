// @vitest-environment happy-dom
import { cleanup, fireEvent, render } from '@testing-library/preact';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import Calculator, { type CalculatorProps } from '../src/components/calculator/Calculator.tsx';
import models from './fixtures/models.json' with { type: 'json' };
import { t } from '../src/i18n/dictionary.ts';
import type { Locale } from '../src/i18n/routes.ts';
import type { ModelSet, Outcome } from '../src/lib/model-types.ts';

// NIC2+: modelos v2.3 reais; NIC3+: sintético até os arquivos v2.3 chegarem (tests/fixtures/models.json).
function props(locale: Locale = 'pt', outcome: Outcome = 'nic2'): CalculatorProps {
  const d = t(locale);
  return { locale, outcome, models: models as ModelSet, dict: d.calc, outcomeLabel: d.outcome[outcome] };
}

/** Rótulo (dt) e valor (dd) de cada item do resultado. */
const resultItems = (c: ParentNode) =>
  [...c.querySelectorAll('.result-item')].map((item) => [
    item.querySelector('dt')!.textContent,
    item.querySelector('dd')!.textContent,
  ]);

const $ = <T extends Element = HTMLElement>(c: ParentNode, sel: string) => c.querySelector<T>(sel);
const probability = (c: ParentNode) => $(c, '[data-probability]')?.textContent ?? null;
const input = (c: ParentNode, id: string) => $<HTMLInputElement>(c, `#${id}`)!;

beforeEach(() => {
  window.history.replaceState(null, '', '/calculadora-nic/calculadora/nic2/');
});
afterEach(() => {
  cleanup();
  document.body.innerHTML = '';
});

describe('abertura e modos de genotipagem', () => {
  it('abertura da calculadora: valores iniciais do app, modo Estendido e o resultado já calculado', () => {
    const { container } = render(<Calculator {...props()} />);
    expect(input(container, 'idade').value).toBe('35');
    expect(input(container, 'paridade').value).toBe('1');
    expect($<HTMLSelectElement>(container, '#citologia')!.value).toBe('NEGATIVE');
    expect(input(container, 'genotipagem-extended').checked).toBe(true);
    expect(input(container, 'contraceptivo-sim').checked).toBe(true);
    for (const id of ['tabagismo', 'menopausa']) expect(input(container, id).checked).toBe(false);
    expect(container.querySelectorAll('[data-mode="extended"] input')).toHaveLength(9);
    expect(probability(container)).toBe('4,2%');
  });

  it('não tem campo de álcool e oferece as 6 citologias do app', () => {
    const { container } = render(<Calculator {...props()} />);
    expect($(container, '#etilismo')).toBeNull();
    expect(container.textContent).not.toMatch(/Etilismo|álcool/i);
    const options = [...$<HTMLSelectElement>(container, '#citologia')!.options].map((o) => o.textContent);
    expect(options).toEqual(['Negativo', 'ASC-US', 'LSIL', 'ASC-H', 'HSIL', 'AGC']);
  });

  it('no modo Parcial mostra só os 3 campos do Parcial e usa o modelo Parcial', () => {
    const { container } = render(<Calculator {...props()} />);
    fireEvent.click(input(container, 'genotipagem-partial'));
    expect($(container, '[data-mode="extended"]')).toBeNull();
    expect(container.querySelectorAll('[data-mode="partial"] input')).toHaveLength(3);
    fireEvent.click(input(container, 'hpvp-outros'));
    expect(probability(container)).toBe('14,0%');
  });
});

describe('resultado ao vivo e apresentação', () => {
  it('mudar a citologia para HSIL atualiza o resultado sem clique', () => {
    const { container } = render(<Calculator {...props()} />);
    const before = probability(container);
    const select = $<HTMLSelectElement>(container, '#citologia')!;
    select.value = 'HSIL';
    fireEvent.change(select);
    expect(probability(container)).not.toBe(before);
    expect(probability(container)).toBe('25,7%');
  });

  it('resultado de alto risco: os 4 itens do app, posição à direita do cutoff e o valor do cutoff', () => {
    const { container } = render(<Calculator {...props()} />);
    const select = $<HTMLSelectElement>(container, '#citologia')!;
    select.value = 'HSIL';
    fireEvent.change(select);
    fireEvent.click(input(container, 'hpv-HPV16'));
    const items = resultItems(container);
    expect(items.map(([label]) => label)).toEqual([
      'Risco Estimado de NIC2+',
      'Classificação de Risco',
      'Escala de Risco',
      'Risco Estimado — Interpretação',
    ]);
    expect(items[0]![1]).toBe('76,5%');
    expect(items[1]![1]).toContain('ALTO RISCO (NIC2+)');
    expect(items[2]![1]).toContain('35,2%');
    expect(items[3]![1]).toBe('Probabilidade acima do ponto de corte do modelo.');
    const marker = parseFloat($(container, '.scale-marker')!.style.left);
    const cut = parseFloat($(container, '.scale-cutoff')!.style.left);
    expect(marker).toBeGreaterThan(cut);
  });

  it('resultado de baixo risco na calculadora NIC3+', () => {
    const { container } = render(<Calculator {...props('pt', 'nic3')} />);
    const items = resultItems(container);
    expect(items[1]![1]).toContain('BAIXO RISCO (NIC3+)');
    expect(items[3]![1]).toBe('Probabilidade abaixo do ponto de corte do modelo.');
  });

  it('sem bloco de genótipo: HPV16 e HPV52 marcados não mostram genótipo, grupo nem risco populacional', () => {
    const { container } = render(<Calculator {...props()} />);
    fireEvent.click(input(container, 'hpv-HPV16'));
    fireEvent.click(input(container, 'hpv-HPV52'));
    expect($(container, '[data-genotype]')).toBeNull();
    expect(container.textContent).not.toMatch(/Genótipo de maior risco|Grupo de risco|CIN3\+ em 9 anos/);
    expect(resultItems(container)).toHaveLength(4);
  });

  it('em inglês usa os textos do app com CIN2+', () => {
    const { container } = render(<Calculator {...props('en')} />);
    const select = $<HTMLSelectElement>(container, '#citologia')!;
    select.value = 'HSIL';
    fireEvent.change(select);
    fireEvent.click(input(container, 'hpv-HPV16'));
    const items = resultItems(container);
    expect(items[0]).toEqual(['Estimated CIN2+ Risk', '76.5%']);
    expect(items[1]![1]).toContain('HIGH RISK (CIN2+)');
    expect(items[3]![1]).toBe('Probability above the model cutoff.');
  });

  it('não tem alternância de desfecho dentro da calculadora', () => {
    const { container } = render(<Calculator {...props()} />);
    expect(container.querySelector('[role="tablist"]')).toBeNull();
  });
});

describe('validação de idade e paridade', () => {
  it('idade vazia: campo inválido e nenhuma probabilidade', () => {
    const { container } = render(<Calculator {...props()} />);
    fireEvent.input(input(container, 'idade'), { target: { value: '' } });
    expect(input(container, 'idade').getAttribute('aria-invalid')).toBe('true');
    expect(probability(container)).toBeNull();
    expect($(container, '[data-result-invalid]')).not.toBeNull();
  });

  it('paridade negativa é inválida', () => {
    const { container } = render(<Calculator {...props()} />);
    fireEvent.input(input(container, 'paridade'), { target: { value: '-1' } });
    expect(input(container, 'paridade').getAttribute('aria-invalid')).toBe('true');
    expect(probability(container)).toBeNull();
  });

  it('idade 92: calcula e avisa que está fora da faixa da coorte', () => {
    const { container } = render(<Calculator {...props()} />);
    fireEvent.input(input(container, 'idade'), { target: { value: '92' } });
    expect(probability(container)).not.toBeNull();
    expect($(container, '[data-warning]')!.textContent).toContain('fora da faixa');
  });

  it('aceita vírgula decimal na idade', () => {
    const { container } = render(<Calculator {...props()} />);
    fireEvent.input(input(container, 'idade'), { target: { value: '35,0' } });
    expect(probability(container)).toBe('4,2%');
  });
});

describe('privacidade', () => {
  it('mostra a nota de privacidade e não grava nada no armazenamento do navegador', () => {
    const { container } = render(<Calculator {...props()} />);
    fireEvent.click(input(container, 'hpv-HPV16'));
    fireEvent.input(input(container, 'idade'), { target: { value: '41' } });
    expect($(container, '[data-privacy]')!.textContent).toContain('não são enviados nem salvos');
    expect(window.localStorage.length).toBe(0);
    expect(window.sessionStorage.length).toBe(0);
    expect(document.cookie).toBe('');
    expect(window.location.search).toBe('');
  });
});
