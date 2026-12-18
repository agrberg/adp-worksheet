import { useId } from 'react';
import { hceLimit } from '../engine/index.ts';
import type { PlanStatus } from '../engine/index.ts';

interface LimitCurveChartProps {
  nhceAdp: number;
  hceAdp: number;
  status: PlanStatus;
}

const WIDTH = 480;
const HEIGHT = 300;
const MARGIN = { left: 48, right: 16, top: 16, bottom: 40 };

const tickStep = (max: number): number => (max <= 12 ? 2 : max <= 30 ? 5 : 10);

export function LimitCurveChart({ nhceAdp, hceAdp, status }: LimitCurveChartProps) {
  const patternId = `hatch${useId().replace(/\W/g, '')}`;
  const xMax = Math.max(12, Math.ceil(nhceAdp + 1));
  const yMax = Math.ceil(Math.max(hceLimit(xMax), hceAdp) + 1);
  const x = (value: number) => MARGIN.left + (value / xMax) * (WIDTH - MARGIN.left - MARGIN.right);
  const y = (value: number) => HEIGHT - MARGIN.bottom - (value / yMax) * (HEIGHT - MARGIN.top - MARGIN.bottom);

  const samples = Array.from({ length: 121 }, (_, index) => (index / 120) * xMax);
  const curve = samples.map((value) => `${x(value).toFixed(1)},${y(hceLimit(value)).toFixed(1)}`);
  const failZone = [...curve, `${x(xMax)},${y(yMax)}`, `${x(0)},${y(yMax)}`].join(' ');
  const ticks = (max: number) =>
    Array.from({ length: Math.floor(max / tickStep(max)) + 1 }, (_, i) => i * tickStep(max));
  const limit = hceLimit(nhceAdp);
  const verdict = status === 'fail' ? 'fails' : 'passes';

  return (
    <figure className="chart">
      <svg viewBox={`0 0 ${WIDTH} ${HEIGHT}`} role="img" aria-labelledby={`${patternId}-title ${patternId}-desc`}>
        <title id={`${patternId}-title`}>The HCE limit as the NHCE ADP changes</title>
        <desc id={`${patternId}-desc`}>
          At an NHCE ADP of {nhceAdp.toFixed(2)}%, the HCE limit is {limit.toFixed(2)}% and the HCE ADP is{' '}
          {hceAdp.toFixed(2)}%, so the plan {verdict}. The limit is 2 times the NHCE ADP up to 2%, then the NHCE ADP
          plus 2 points up to 8%, then 1.25 times the NHCE ADP.
        </desc>
        <defs>
          <pattern id={patternId} width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
            <line x1="0" y1="0" x2="0" y2="6" stroke="var(--fail)" strokeWidth="1.5" />
          </pattern>
        </defs>
        <polygon className="fail-zone" points={failZone} fill={`url(#${patternId})`} />
        {ticks(xMax).map((tick) => (
          <g key={`x${tick}`}>
            <line x1={x(tick)} x2={x(tick)} y1={y(0)} y2={y(0) + 4} stroke="var(--ink)" />
            <text x={x(tick)} y={y(0) + 16} textAnchor="middle" className="chart__tick">
              {tick}
            </text>
          </g>
        ))}
        {ticks(yMax).map((tick) => (
          <g key={`y${tick}`}>
            <line x1={x(0) - 4} x2={x(0)} y1={y(tick)} y2={y(tick)} stroke="var(--ink)" />
            <text x={x(0) - 8} y={y(tick) + 4} textAnchor="end" className="chart__tick">
              {tick}
            </text>
          </g>
        ))}
        <line x1={x(0)} x2={x(xMax)} y1={y(0)} y2={y(0)} stroke="var(--ink)" />
        <line x1={x(0)} x2={x(0)} y1={y(0)} y2={y(yMax)} stroke="var(--ink)" />
        <polyline points={curve.join(' ')} fill="none" stroke="var(--ink)" strokeWidth="2" />
        <line x1={x(nhceAdp)} x2={x(nhceAdp)} y1={y(0)} y2={y(yMax)} stroke="var(--note)" strokeDasharray="4 3" />
        <line
          x1={x(0)}
          x2={x(xMax)}
          y1={y(hceAdp)}
          y2={y(hceAdp)}
          stroke={status === 'fail' ? 'var(--fail)' : 'var(--pass)'}
          strokeWidth="2"
        />
        <circle cx={x(nhceAdp)} cy={y(hceAdp)} r="5" fill="var(--paper)" stroke="var(--ink)" strokeWidth="2" />
        <text x={(MARGIN.left + WIDTH - MARGIN.right) / 2} y={HEIGHT - 6} textAnchor="middle" className="chart__axis">
          NHCE ADP (%)
        </text>
        <text transform={`translate(12 ${HEIGHT / 2}) rotate(-90)`} textAnchor="middle" className="chart__axis">
          HCE ADP (%)
        </text>
      </svg>
      <figcaption>
        The curve is the HCE limit. The hatched area above it fails. The dashed line marks your NHCE ADP. The solid
        horizontal line marks your HCE ADP.
      </figcaption>
    </figure>
  );
}
