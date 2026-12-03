// Gráficos de calibração e de curva de decisão (DCA) de um desfecho, com textos do idioma ativo.
import type { Dictionary } from '../../i18n/dictionary';
import { fill, formatNumber } from '../../i18n/format';
import type { Locale } from '../../i18n/routes';
import type { CalibrationPoint, DcaPoint } from '../../lib/model-types';
import LineChart from './LineChart';

const COLORS = { model: '#0b6e79', ideal: '#7a8594', treatAll: '#b45309', treatNone: '#4b5563' };
const TICKS_0_1 = [0, 0.2, 0.4, 0.6, 0.8, 1];

type Common = { locale: Locale; dict: Dictionary['charts']; outcomeLabel: string };

const pct = (locale: Locale) => (v: number) => `${formatNumber(locale, v * 100, 0)}%`;

export function CalibrationChart(props: Common & { points: CalibrationPoint[] }) {
  const { locale, dict: d } = props;
  const c = d.calibration;
  const f2 = (v: number) => formatNumber(locale, v, 2);
  const f3 = (v: number) => formatNumber(locale, v, 3);
  return (
    <LineChart
      title={fill(c.title, { outcome: props.outcomeLabel })}
      xLabel={c.x}
      yLabel={c.y}
      xDomain={[0, 1]}
      yDomain={[0, 1]}
      xTicks={TICKS_0_1}
      yTicks={TICKS_0_1}
      formatX={f2}
      formatY={f2}
      primary="model"
      series={[
        { key: 'ideal', label: c.ideal, color: COLORS.ideal, dash: '6 5', points: [{ x: 0, y: 0 }, { x: 1, y: 1 }] },
        {
          key: 'model',
          label: c.model,
          color: COLORS.model,
          markers: true,
          points: props.points.map((p) => ({ x: p.predicted, y: p.observed })),
        },
      ]}
      readout={(i) => {
        const p = props.points[i]!;
        return fill(c.readout, { predicted: f3(p.predicted), observed: f3(p.observed) });
      }}
      hint={d.hint}
      showDataLabel={d.showData}
      table={{ headers: [c.x, c.y], rows: props.points.map((p) => [f3(p.predicted), f3(p.observed)]) }}
    />
  );
}

export function DcaChart(props: Common & { points: DcaPoint[] }) {
  const { locale, dict: d } = props;
  const c = d.dca;
  const f3 = (v: number) => formatNumber(locale, v, 3);
  const top = Math.max(...props.points.map((p) => Math.max(p.model, p.treatAll)));
  const yMax = Math.ceil((top + 0.02) / 0.05) * 0.05;
  const yTicks: number[] = [];
  for (let y = -0.05; y <= yMax + 1e-9; y += 0.05) yTicks.push(Math.round(y * 100) / 100);
  const toPct = pct(locale);
  return (
    <LineChart
      title={fill(c.title, { outcome: props.outcomeLabel })}
      xLabel={c.x}
      yLabel={c.y}
      xDomain={[0, 1]}
      yDomain={[-0.05, yMax]}
      xTicks={TICKS_0_1}
      yTicks={yTicks}
      formatX={toPct}
      formatY={(v) => formatNumber(locale, v, 2)}
      primary="model"
      series={[
        { key: 'treatNone', label: c.treatNone, color: COLORS.treatNone, dash: '2 4', points: props.points.map((p) => ({ x: p.threshold, y: p.treatNone })) },
        { key: 'treatAll', label: c.treatAll, color: COLORS.treatAll, dash: '8 5', points: props.points.map((p) => ({ x: p.threshold, y: p.treatAll })) },
        { key: 'model', label: c.model, color: COLORS.model, points: props.points.map((p) => ({ x: p.threshold, y: p.model })) },
      ]}
      readout={(i) => {
        const p = props.points[i]!;
        return fill(c.readout, {
          threshold: toPct(p.threshold),
          model: f3(p.model),
          all: f3(p.treatAll),
          none: f3(p.treatNone),
        });
      }}
      hint={d.hint}
      showDataLabel={d.showData}
      table={{
        headers: [c.x, c.model, c.treatAll, c.treatNone],
        rows: props.points.map((p) => [toPct(p.threshold), f3(p.model), f3(p.treatAll), f3(p.treatNone)]),
      }}
    />
  );
}
