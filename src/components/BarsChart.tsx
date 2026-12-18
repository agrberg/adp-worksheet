import type { PlanStatus, WorksheetLines } from '../engine/index.ts';

const WIDTH = 480;
const LABEL_WIDTH = 190;
const ROW = 32;

export function BarsChart({ lines, status }: { lines: WorksheetLines; status: PlanStatus }) {
  const rows = [
    { label: 'NHCE ADP (line 1)', value: lines.line1, kind: 'ink' },
    { label: '1.25 × NHCE ADP (line 2)', value: lines.line2, kind: 'ink' },
    { label: 'Smaller of lines 3 and 4 (line 5)', value: lines.line5, kind: 'ink' },
    { label: 'HCE limit (line 6)', value: lines.line6, kind: 'limit' },
    { label: 'HCE ADP (line 7)', value: lines.line7, kind: status === 'fail' ? 'fail' : 'pass' },
  ];
  const max = Math.max(...rows.map((row) => row.value), 1);
  const scale = (WIDTH - LABEL_WIDTH - 56) / max;
  const summary = rows.map((row) => `${row.label}: ${row.value.toFixed(2)}%`).join('. ');

  return (
    <figure className="chart">
      <svg viewBox={`0 0 ${WIDTH} ${rows.length * ROW + 8}`} role="img" aria-label={`Bars on one scale. ${summary}.`}>
        {rows.map((row, index) => (
          <g key={row.label} transform={`translate(0 ${index * ROW + 4})`}>
            <text x={LABEL_WIDTH - 8} y={ROW / 2 + 4} textAnchor="end" className="chart__tick">
              {row.label}
            </text>
            <rect
              className={`bar bar--${row.kind}`}
              x={LABEL_WIDTH}
              y={4}
              width={Math.max(row.value * scale, 1)}
              height={ROW - 12}
            />
            <text x={LABEL_WIDTH + Math.max(row.value * scale, 1) + 6} y={ROW / 2 + 4} className="chart__tick">
              {row.value.toFixed(2)}%
            </text>
          </g>
        ))}
      </svg>
      <figcaption>
        All bars use one scale. The plan passes when the HCE ADP bar is no longer than the HCE limit bar.
      </figcaption>
    </figure>
  );
}
