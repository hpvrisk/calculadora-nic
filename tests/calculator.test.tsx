// @vitest-environment happy-dom
import { cleanup, fireEvent, render } from '@testing-library/preact';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import Calculator, { type CalculatorProps } from '../src/components/calculator/Calculator.tsx';
import models from '../src/generated/models.json' with { type: 'json' };
import { t } from '../src/i18n/dictionary.ts';
import type { Locale } from '../src/i18n/routes.ts';
import type { ModelSet, Outcome } from '../src/lib/model-types.ts';

function props(locale: Locale = 'pt', initialOutcome: Outcome = 'nic2'): CalculatorProps {
  const d = t(locale);
  return {
    locale,
    initialOutcome,
    models: models as ModelSet,
    dict: d.calc,
    outcomeLabels: d.outcome,
    calculatorUrls: { nic2: '/calculadora-nic/calculadora/nic2/', nic3: '/calculadora-nic/calculadora/nic3/' },
    pageTitles: { nic2: 'Calculadora NIC2+', nic3: 'Calculadora NIC3+' },
  };
}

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

describe('abertura e modos de genotipagem (7.2)', () => {
  it('abre com os valores iniciais, modo Estendido e o resultado já calculado', () => {
    const { container } = render(<Calculator {...props()} />);
    expect(input(container, 'idade').value).toBe('35');
    expect(input(container, 'paridade').value).toBe('1');
    expect($<HTMLSelectElement>(container, '#citologia')!.value).toBe('NEGATIVE');
    expect(input(container, 'genotipagem-extended').checked).toBe(true);
    expect(input(container, 'contraceptivo-sim').checked).toBe(true);
    for (const id of ['tabagismo', 'etilismo', 'menopausa']) expect(input(container, id).checked).toBe(false);
    expect(container.querySelectorAll('[data-mode="extended"] input')).toHaveLength(9);
    expect(probability(container)).toBe('4,3%');
  });

  it('no modo Parcial mostra só os 3 campos do Parcial e usa o modelo Parcial', () => {
    const { container } = render(<Calculator {...props()} />);
    fireEvent.click(input(container, 'genotipagem-partial'));
    expect($(container, '[data-mode="extended"]')).toBeNull();
    expect(container.querySelectorAll('[data-mode="partial"] input')).toHaveLength(3);
    fireEvent.click(input(container, 'hpvp-outros'));
    expect(probability(container)).toBe('13,9%');
  });
});

describe('resultado ao vivo (7.3)', () => {
  it('mudar a citologia para HSIL atualiza o resultado sem clique', () => {
    const { container } = render(<Calculator {...props()} />);
    const before = probability(container);
    const select = $<HTMLSelectElement>(container, '#citologia')!;
    select.value = 'HSIL';
    fireEvent.change(select);
    expect(probability(container)).not.toBe(before);
    expect(probability(container)).toBe('25,8%');
  });

  it('alto risco mostra texto, posição à direita do cutoff e o valor do cutoff', () => {
    const { container } = render(<Calculator {...props()} />);
    const select = $<HTMLSelectElement>(container, '#citologia')!;
    select.value = 'HSIL';
    fireEvent.change(select);
    fireEvent.click(input(container, 'hpv-HPV16'));
    expect(probability(container)).toBe('76,6%');
    expect($(container, '[data-badge]')!.textContent).toContain('ALTO RISCO');
    const marker = parseFloat($(container, '.scale-marker')!.style.left);
    const cut = parseFloat($(container, '.scale-cutoff')!.style.left);
    expect(marker).toBeGreaterThan(cut);
    expect($(container, '[data-cutoff]')!.textContent).toContain('37,6%');
  });

  it('o bloco de genótipo mostra genótipo, grupo e risco, sem link para tabela (Estendido)', () => {
    const { container } = render(<Calculator {...props('pt', 'nic3')} />);
    fireEvent.click(input(container, 'hpv-HPV33_58'));
    fireEvent.click(input(container, 'hpv-HPV52'));
    const block = $(container, '[data-genotype]')!;
    expect($(block, '.genotype-name')!.textContent).toBe('HPV33');
    expect(block.textContent).toContain('4,5%');
    expect(block.querySelector('a')).toBeNull();
  });

  it('o bloco de genótipo não tem link para tabela no modo Parcial, nem com "Outros HPVs" sozinho', () => {
    for (const outcome of ['nic2', 'nic3'] as const) {
      const { container, unmount } = render(<Calculator {...props('pt', outcome)} />);
      fireEvent.click(input(container, 'genotipagem-partial'));
      fireEvent.click(input(container, 'hpvp-outros'));
      const block = $(container, '[data-genotype]')!;
      expect($(block, '.genotype-name')!.textContent).toBe('Outro hrHPV não especificado');
      expect(block.textContent).toContain('O risco populacional varia conforme o genótipo específico.');
      expect(block.querySelector('a')).toBeNull();
      fireEvent.click(input(container, 'hpvp-18'));
      expect($(block, '.genotype-name')!.textContent).toBe('HPV18');
      expect(block.querySelector('a')).toBeNull();
      unmount();
    }
  });
});

describe('alternância de desfecho (7.4)', () => {
  it('mantém os dados, recalcula, identifica o desfecho e atualiza endereço e links', () => {
    document.body.insertAdjacentHTML(
      'beforeend',
      '<a id="nav-calc" href="/c/nic2/" data-href-nic2="/c/nic2/" data-href-nic3="/c/nic3/">c</a>',
    );
    const replace = vi.spyOn(window.history, 'replaceState');
    const { container, getByRole } = render(<Calculator {...props()} />);

    fireEvent.input(input(container, 'idade'), { target: { value: '50' } });
    fireEvent.click(input(container, 'hpv-HPV16'));
    const nic2Value = probability(container);

    fireEvent.click(getByRole('tab', { name: 'NIC3+' }));

    expect(input(container, 'idade').value).toBe('50');
    expect(input(container, 'hpv-HPV16').checked).toBe(true);
    expect(probability(container)).not.toBe(nic2Value);
    expect($(container, '[data-active-outcome]')!.textContent).toBe('Desfecho ativo: NIC3+');
    expect(getByRole('tab', { name: 'NIC3+' }).getAttribute('aria-selected')).toBe('true');
    expect(replace).toHaveBeenLastCalledWith(null, '', '/calculadora-nic/calculadora/nic3/');
    expect(window.location.pathname).toBe('/calculadora-nic/calculadora/nic3/');
    expect(document.getElementById('nav-calc')!.getAttribute('href')).toBe('/c/nic3/');
    expect(document.title).toBe('Calculadora NIC3+');
  });

  it('abre direto no desfecho da página', () => {
    const { container, getByRole } = render(<Calculator {...props('en', 'nic3')} />);
    expect(getByRole('tab', { name: 'CIN3+' }).getAttribute('aria-selected')).toBe('true');
    expect(probability(container)).toBe('2.7%');
  });
});

describe('validação de idade e paridade (7.5)', () => {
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
    expect(probability(container)).toBe('4,3%');
  });
});

describe('privacidade (7.7)', () => {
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
