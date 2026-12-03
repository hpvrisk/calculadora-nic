// @vitest-environment happy-dom
import { cleanup, fireEvent, render } from '@testing-library/preact';
import { afterEach, describe, expect, it } from 'vitest';
import { CalibrationChart, DcaChart } from '../src/components/charts/Charts.tsx';
import outcomes from '../src/generated/outcomes.json' with { type: 'json' };
import { t } from '../src/i18n/dictionary.ts';

afterEach(cleanup);

const dca = outcomes.nic2.dca;

describe('DCA (8.2)', () => {
  it('tocar um ponto mostra limiar e benefício líquido do modelo, de tratar todas e de tratar nenhuma', () => {
    const { container } = render(
      <DcaChart locale="pt" dict={t('pt').charts} outcomeLabel="NIC2+" points={dca} />,
    );
    const svg = container.querySelector<SVGSVGElement>('[data-chart]')!;
    svg.getBoundingClientRect = () => ({ left: 0, top: 0, width: 640, height: 380, right: 640, bottom: 380, x: 0, y: 0, toJSON: () => ({}) });
    // x do SVG em 20%: margem esquerda 80 + 0,2 * (640 - 80 - 30)
    fireEvent.pointerDown(svg, { clientX: 80 + 0.2 * (640 - 80 - 30), clientY: 100 });
    const p = dca.find((q) => Math.abs(q.threshold - 0.2) < 1e-9)!;
    const fmt = (v: number) => v.toFixed(3).replace('.', ',');
    expect(container.querySelector('[data-readout]')!.textContent).toBe(
      `Limiar 20%: modelo ${fmt(p.model)} · tratar todas ${fmt(p.treatAll)} · tratar nenhuma ${fmt(p.treatNone)}`,
    );
  });

  it('percorre os pontos pelo teclado', () => {
    const { container } = render(<DcaChart locale="en" dict={t('en').charts} outcomeLabel="CIN2+" points={dca} />);
    const svg = container.querySelector('[data-chart]')!;
    fireEvent.keyDown(svg, { key: 'Home' });
    expect(container.querySelector('[data-readout]')!.textContent).toMatch(/^Threshold 1%: model 0\.347/);
    fireEvent.keyDown(svg, { key: 'ArrowRight' });
    expect(container.querySelector('[data-readout]')!.textContent).toMatch(/^Threshold 2%/);
  });
});

describe('textos no idioma ativo', () => {
  it('título, eixos e legenda em inglês', () => {
    const { container } = render(
      <CalibrationChart locale="en" dict={t('en').charts} outcomeLabel="CIN3+" points={outcomes.nic3.calibration} />,
    );
    const text = container.textContent!;
    expect(text).toContain('Calibration curve · CIN3+');
    expect(text).toContain('Predicted probability');
    expect(text).toContain('Observed proportion');
    expect(text).toContain('Perfect calibration');
  });

  it('título, eixos e legenda em português', () => {
    const { container } = render(
      <DcaChart locale="pt" dict={t('pt').charts} outcomeLabel="NIC3+" points={outcomes.nic3.dca} />,
    );
    const text = container.textContent!;
    for (const s of ['Curva de decisão · NIC3+', 'Limiar de probabilidade', 'Benefício líquido', 'Tratar todas', 'Tratar nenhuma']) {
      expect(text).toContain(s);
    }
  });

  it('a tabela de dados tem uma linha por ponto', () => {
    const { container } = render(
      <CalibrationChart locale="pt" dict={t('pt').charts} outcomeLabel="NIC2+" points={outcomes.nic2.calibration} />,
    );
    expect(container.querySelectorAll('.chart-data tbody tr')).toHaveLength(outcomes.nic2.calibration.length);
  });
});
