// @vitest-environment happy-dom
import { cleanup, fireEvent, render } from '@testing-library/preact';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import Calculator, { type CalculatorProps } from '../src/components/calculator/Calculator.tsx';
import models from './fixtures/models.json' with { type: 'json' };
import { t } from '../src/i18n/dictionary.ts';
import type { Locale } from '../src/i18n/routes.ts';
import type { ModelSet, Outcome } from '../src/lib/model-types.ts';

// Modelos de tests/fixtures/models.json: NIC2+ v2.3 e NIC3+ v2.1.
function props(locale: Locale = 'pt', outcome: Outcome = 'nic2'): CalculatorProps {
  const d = t(locale);
  return { locale, outcome, models: models as ModelSet, dict: d.calc, outcomeLabel: d.outcome[outcome] };
}

const $ = <T extends Element = HTMLElement>(c: ParentNode, sel: string) => c.querySelector<T>(sel);
const probability = (c: ParentNode) => $(c, '[data-probability]')?.textContent ?? null;
const input = (c: ParentNode, id: string) => $<HTMLInputElement>(c, `#${id}`)!;
const textOf = (c: ParentNode, sel: string) => $(c, sel)!.textContent!.replace(/\s+/g, ' ').trim();
const setCytology = (c: ParentNode, value: string) => {
  const select = $<HTMLSelectElement>(c, '#citologia')!;
  select.value = value;
  fireEvent.change(select);
};
const left = (c: ParentNode, sel: string) => parseFloat($(c, sel)!.style.left);

beforeEach(() => {
  window.history.replaceState(null, '', '/calculadora/nic2/');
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
    expect(input(container, 'genotipagem-parcial').checked).toBe(false);
    expect(input(container, 'contraceptivo-sim').checked).toBe(true);
    for (const id of ['tabagismo', 'menopausa']) expect(input(container, id).checked).toBe(false);
    expect(container.querySelectorAll('[data-mode="extended"] input')).toHaveLength(9);
    expect(probability(container)).toBe('4,2%');
  });

  it('não tem campo de álcool e oferece as 9 citologias', () => {
    const { container } = render(<Calculator {...props()} />);
    expect($(container, '#etilismo')).toBeNull();
    expect(container.textContent).not.toMatch(/Etilismo|álcool/i);
    const options = [...$<HTMLSelectElement>(container, '#citologia')!.options].map((o) => o.textContent);
    expect(options).toEqual([
      'Negativo',
      'ASC-US',
      'LSIL',
      'AGC-US',
      'ASC-H',
      'HSIL',
      'AGC-H',
      'AIS (adenocarcinoma in situ)',
      'Carcinoma invasor',
    ]);
  });

  it('grupos "Genotipagem estendida do HPV (BD Onclarity)" e "Dados clínicos", com a nota do 35/39/68', () => {
    const { container } = render(<Calculator {...props()} />);
    const legends = [...container.querySelectorAll('.group > legend')].map((l) => l.textContent);
    expect(legends).toEqual(['Genotipagem estendida do HPV (BD Onclarity)', 'Dados clínicos']);
    expect(textOf(container, '[data-probe-note]')).toBe(
      '35/39/68 é detectado por sonda combinada e tratado como categoria única.',
    );
  });

  it('"Meu serviço não tem genotipagem estendida" passa para o modo Parcial e usa o modelo Parcial', () => {
    const { container } = render(<Calculator {...props()} />);
    expect(container.textContent).toContain('Meu serviço não tem genotipagem estendida');
    fireEvent.click(input(container, 'genotipagem-parcial'));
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
    setCytology(container, 'HSIL');
    expect(probability(container)).not.toBe(before);
    expect(probability(container)).toBe('25,7%');
  });

  it('valores iniciais: faixa Baixo, abaixo do ponto de corte', () => {
    const { container } = render(<Calculator {...props()} />);
    expect(textOf(container, '[data-band-text]')).toBe('Faixa de risco: Baixo · ▼ abaixo do ponto de corte do modelo.');
    expect(textOf(container, '[data-cutoff]')).toBe('Ponto de corte: 35,2%');
  });

  it('faixa Alto mas abaixo do ponto de corte: faixa e classificação são independentes', () => {
    const { container } = render(<Calculator {...props()} />);
    setCytology(container, 'HSIL');
    expect(textOf(container, '[data-band-text]')).toBe('Faixa de risco: Alto · ▼ abaixo do ponto de corte do modelo.');
    expect($(container, '[data-band-segment="high"]')!.classList.contains('is-current')).toBe(true);
    expect(left(container, '[data-marker]')).toBeLessThan(left(container, '[data-cutoff-mark]'));
  });

  it('acima do ponto de corte: marca à direita do corte, faixa Muito alto e valor do corte', () => {
    const { container } = render(<Calculator {...props()} />);
    setCytology(container, 'HSIL');
    fireEvent.click(input(container, 'hpv-HPV16'));
    expect(probability(container)).toBe('76,5%');
    expect(textOf(container, '#resultado-titulo')).toBe('Risco estimado de NIC2+');
    expect(textOf(container, '[data-band-text]')).toBe('Faixa de risco: Muito alto · ▲ acima do ponto de corte do modelo.');
    expect(textOf(container, '[data-cutoff]')).toBe('Ponto de corte: 35,2%');
    expect(left(container, '[data-marker]')).toBeGreaterThan(left(container, '[data-cutoff-mark]'));
    expect(textOf(container, '[data-interpretation]')).toBe(
      'Interprete em conjunto com o achado colposcópico e o histórico da paciente.',
    );
    expect(textOf(container, '[data-bands-note]')).toContain('não fazem parte do modelo');
    expect($(container, '[data-scale]')!.getAttribute('aria-label')).toBe(
      'Risco de 76,5%, na faixa Muito alto, acima do ponto de corte do modelo; ponto de corte em 35,2%',
    );
  });

  it('as 4 faixas da barra ocupam 0–10, 10–25, 25–50 e 50–100%', () => {
    const { container } = render(<Calculator {...props()} />);
    const spans = [...container.querySelectorAll<HTMLElement>('[data-band-segment]')].map((el) => [
      el.getAttribute('data-band-segment'),
      el.style.left,
      el.style.width,
    ]);
    expect(spans).toEqual([
      ['low', '0%', '10%'],
      ['intermediate', '10%', '15%'],
      ['high', '25%', '25%'],
      ['veryHigh', '50%', '50%'],
    ]);
  });

  it('resultado de baixo risco na calculadora NIC3+', () => {
    const { container } = render(<Calculator {...props('pt', 'nic3')} />);
    expect(textOf(container, '#resultado-titulo')).toBe('Risco estimado de NIC3+');
    expect(textOf(container, '[data-band-text]')).toContain('Baixo · ▼ abaixo do ponto de corte do modelo');
  });

  it('sem bloco de genótipo: HPV16 e HPV52 marcados não mostram genótipo, grupo nem risco populacional', () => {
    const { container } = render(<Calculator {...props()} />);
    fireEvent.click(input(container, 'hpv-HPV16'));
    fireEvent.click(input(container, 'hpv-HPV52'));
    expect($(container, '[data-genotype]')).toBeNull();
    expect(container.textContent).not.toMatch(/Genótipo de maior risco|Grupo de risco|CIN3\+ em 9 anos/);
  });

  it('em inglês: CIN2+, ponto decimal e faixas em inglês', () => {
    const { container } = render(<Calculator {...props('en')} />);
    setCytology(container, 'HSIL');
    fireEvent.click(input(container, 'hpv-HPV16'));
    expect(probability(container)).toBe('76.5%');
    expect(textOf(container, '#resultado-titulo')).toBe('Estimated CIN2+ risk');
    expect(textOf(container, '[data-band-text]')).toBe('Risk band: Very high · ▲ above the model cutoff.');
    expect(textOf(container, '[data-cutoff]')).toBe('Cutoff: 35.2%');
  });

  it('não tem alternância de desfecho dentro da ilha (o seletor fica na página)', () => {
    const { container } = render(<Calculator {...props()} />);
    expect(container.querySelector('[role="tablist"]')).toBeNull();
  });
});

describe('botão Limpar', () => {
  it('volta todos os campos e o modo aos valores iniciais e recalcula', () => {
    const { container } = render(<Calculator {...props()} />);
    fireEvent.click(input(container, 'hpv-HPV16'));
    fireEvent.input(input(container, 'idade'), { target: { value: '50' } });
    setCytology(container, 'HSIL');
    expect(probability(container)).not.toBe('4,2%');
    fireEvent.click($(container, '[data-clear]')!);
    expect(input(container, 'idade').value).toBe('35');
    expect($<HTMLSelectElement>(container, '#citologia')!.value).toBe('NEGATIVE');
    expect([...container.querySelectorAll<HTMLInputElement>('[data-mode="extended"] input')].some((i) => i.checked)).toBe(false);
    expect(probability(container)).toBe('4,2%');
  });

  it('também sai do modo Parcial', () => {
    const { container } = render(<Calculator {...props()} />);
    fireEvent.click(input(container, 'genotipagem-parcial'));
    fireEvent.click($(container, '[data-clear]')!);
    expect(input(container, 'genotipagem-parcial').checked).toBe(false);
    expect(container.querySelectorAll('[data-mode="extended"] input')).toHaveLength(9);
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
