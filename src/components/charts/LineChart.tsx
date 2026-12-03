// Gráfico de linhas em SVG, sem biblioteca. Mostra os valores do ponto mais próximo ao tocar,
// passar o cursor ou usar as setas do teclado; os dados também ficam disponíveis em tabela.
import { useState } from 'preact/hooks';

export type Series = {
  key: string;
  label: string;
  points: { x: number; y: number }[];
  color: string;
  dash?: string;
  /** Desenha marcadores nos pontos (curvas com poucos pontos). */
  markers?: boolean;
};

export type LineChartProps = {
  title: string;
  xLabel: string;
  yLabel: string;
  xDomain: [number, number];
  yDomain: [number, number];
  xTicks: number[];
  yTicks: number[];
  formatX: (value: number) => string;
  formatY: (value: number) => string;
  series: Series[];
  /** Série cujos pontos definem as posições navegáveis. */
  primary: string;
  /** Texto com os valores da posição ativa. */
  readout: (index: number) => string;
  hint: string;
  showDataLabel: string;
  /** Cabeçalhos e linhas da tabela de dados. */
  table: { headers: string[]; rows: string[][] };
};

const W = 640;
const H = 380;
const M = { left: 80, right: 30, top: 16, bottom: 66 };

export default function LineChart(props: LineChartProps) {
  const [active, setActive] = useState<number | null>(null);
  const primary = props.series.find((s) => s.key === props.primary) ?? props.series[0]!;
  const n = primary.points.length;

  const [x0, x1] = props.xDomain;
  const [y0, y1] = props.yDomain;
  const sx = (x: number) => M.left + ((x - x0) / (x1 - x0)) * (W - M.left - M.right);
  const sy = (y: number) => H - M.bottom - ((y - y0) / (y1 - y0)) * (H - M.top - M.bottom);
  const clipId = `clip-${props.primary}-${props.title.length}`;

  const nearest = (x: number) => {
    let best = 0;
    for (let i = 1; i < n; i++) {
      if (Math.abs(primary.points[i]!.x - x) < Math.abs(primary.points[best]!.x - x)) best = i;
    }
    return best;
  };

  const fromPointer = (event: PointerEvent | MouseEvent) => {
    const svg = event.currentTarget as SVGSVGElement;
    const rect = svg.getBoundingClientRect();
    if (rect.width === 0) return;
    const vx = ((event.clientX - rect.left) / rect.width) * W;
    const x = x0 + ((vx - M.left) / (W - M.left - M.right)) * (x1 - x0);
    setActive(nearest(Math.min(x1, Math.max(x0, x))));
  };

  const onKeyDown = (event: KeyboardEvent) => {
    const current = active ?? -1;
    const moves: Record<string, number> = {
      ArrowRight: Math.min(n - 1, current + 1),
      ArrowUp: Math.min(n - 1, current + 1),
      ArrowLeft: Math.max(0, current - 1),
      ArrowDown: Math.max(0, current - 1),
      Home: 0,
      End: n - 1,
    };
    const next = moves[event.key];
    if (next !== undefined) {
      event.preventDefault();
      setActive(next);
    } else if (event.key === 'Escape') {
      setActive(null);
    }
  };

  const path = (s: Series) =>
    s.points.map((p, i) => `${i === 0 ? 'M' : 'L'}${sx(p.x).toFixed(1)},${sy(p.y).toFixed(1)}`).join('');

  const activeX = active !== null ? primary.points[active]!.x : null;

  return (
    <figure class="chart">
      <figcaption class="chart-title">{props.title}</figcaption>
      <ul class="chart-legend">
        {props.series.map((s) => (
          <li>
            <svg width="28" height="10" aria-hidden="true">
              <line x1="0" y1="5" x2="28" y2="5" stroke={s.color} stroke-width="3" stroke-dasharray={s.dash} />
            </svg>
            {s.label}
          </li>
        ))}
      </ul>
      <svg
        class="chart-svg"
        viewBox={`0 0 ${W} ${H}`}
        role="img"
        aria-label={`${props.title}. ${props.hint}`}
        tabIndex={0}
        onPointerMove={fromPointer}
        onPointerDown={fromPointer}
        onClick={fromPointer}
        onKeyDown={onKeyDown}
        onPointerLeave={(e) => (e.pointerType === 'mouse' ? setActive(null) : undefined)}
        data-chart={props.primary}
      >
        <defs>
          <clipPath id={clipId}>
            <rect x={M.left} y={M.top} width={W - M.left - M.right} height={H - M.top - M.bottom} />
          </clipPath>
        </defs>

        {props.yTicks.map((y) => (
          <g>
            <line class="chart-grid" x1={M.left} x2={W - M.right} y1={sy(y)} y2={sy(y)} />
            <text class="chart-tick" x={M.left - 10} y={sy(y)} text-anchor="end" dominant-baseline="middle">
              {props.formatY(y)}
            </text>
          </g>
        ))}
        {props.xTicks.map((x) => (
          <text class="chart-tick" x={sx(x)} y={H - M.bottom + 26} text-anchor="middle">
            {props.formatX(x)}
          </text>
        ))}
        <line class="chart-axis" x1={M.left} x2={W - M.right} y1={H - M.bottom} y2={H - M.bottom} />
        <line class="chart-axis" x1={M.left} x2={M.left} y1={M.top} y2={H - M.bottom} />
        <text class="chart-axis-label" x={(M.left + W - M.right) / 2} y={H - 8} text-anchor="middle">
          {props.xLabel}
        </text>
        <text
          class="chart-axis-label"
          transform={`translate(20 ${(M.top + H - M.bottom) / 2}) rotate(-90)`}
          text-anchor="middle"
        >
          {props.yLabel}
        </text>

        <g clip-path={`url(#${clipId})`}>
          {props.series.map((s) => (
            <path d={path(s)} fill="none" stroke={s.color} stroke-width="2.5" stroke-dasharray={s.dash} />
          ))}
          {props.series
            .filter((s) => s.markers)
            .flatMap((s) => s.points.map((p) => <circle cx={sx(p.x)} cy={sy(p.y)} r="4" fill={s.color} />))}
        </g>

        {activeX !== null && active !== null && (
          <g class="chart-active">
            <line x1={sx(activeX)} x2={sx(activeX)} y1={M.top} y2={H - M.bottom} />
            {props.series.map((s) => {
              const p = s.points[active] ?? s.points.find((q) => q.x === activeX);
              if (!p || p.y < y0 || p.y > y1) return null;
              return <circle cx={sx(p.x)} cy={sy(p.y)} r="6" fill="#fff" stroke={s.color} stroke-width="3" />;
            })}
          </g>
        )}
      </svg>
      <p class="chart-readout" aria-live="polite" data-readout>
        {active !== null ? props.readout(active) : props.hint}
      </p>
      <details class="chart-data">
        <summary>{props.showDataLabel}</summary>
        <div class="table-wrap">
          <table>
            <thead>
              <tr>
                {props.table.headers.map((h) => (
                  <th scope="col" class="num">
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {props.table.rows.map((row) => (
                <tr>
                  {row.map((c) => (
                    <td class="num">{c}</td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </details>
    </figure>
  );
}
