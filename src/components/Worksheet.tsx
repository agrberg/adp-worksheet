import { lowestPassingNhceAdp } from '../engine/index.ts';
import { formatPercent } from '../format.ts';
import { marginSentence, type CalcView } from '../state/view.ts';
import { BarsChart } from './BarsChart.tsx';
import { LimitCurveChart } from './LimitCurveChart.tsx';
import { LineRow } from './LineRow.tsx';
import { PartHeader } from './PartHeader.tsx';
import { ResultStamp } from './ResultStamp.tsx';

export function Worksheet({ view }: { view: CalcView }) {
  const lines = view.test?.lines ?? null;
  const dash = '–';
  const value = (number: number | undefined) => (number === undefined ? dash : formatPercent(number));
  const result = view.status === 'fail' ? 'Fails' : view.status === 'exempt' ? 'Skipped' : 'Passes';

  return (
    <section>
      <PartHeader part="III" title="The worksheet" />
      <div className="worksheet">
        <div className="worksheet__lines">
          <LineRow line={1} label="NHCE ADP: the average ADR of eligible NHCEs" value={value(lines?.line1)} />
          <LineRow line={2} label="Line 1 × 1.25" value={value(lines?.line2)} />
          <LineRow line={3} label="Line 1 + 2 percentage points" value={value(lines?.line3)} />
          <LineRow line={4} label="Line 1 × 2" value={value(lines?.line4)} />
          <LineRow line={5} label="The smaller of line 3 and line 4" value={value(lines?.line5)} />
          <LineRow line={6} label="HCE limit: the larger of line 2 and line 5" value={value(lines?.line6)} />
          <LineRow
            line={7}
            label="HCE ADP: the average ADR of eligible HCEs"
            value={view.test ? formatPercent(view.test.hceAdp) : dash}
          />
          <LineRow line={8} label="Result: pass if line 7 is no more than line 6" value={result} />
          <LineRow
            line={9}
            label="Margin: line 6 minus line 7"
            value={lines ? `${lines.line9 > 0 ? '+' : ''}${lines.line9.toFixed(2)} pts` : dash}
          />
        </div>
        <div className="worksheet__stamp">
          <ResultStamp status={view.status} margin={marginSentence(view)} />
        </div>
      </div>

      {lines && view.test && (
        <>
          <dl className="derived">
            <div>
              <dt>The highest HCE ADP that the plan allows</dt>
              <dd>{formatPercent(lines.line6)}</dd>
            </div>
            <div>
              <dt>The lowest NHCE ADP that would pass</dt>
              <dd>{formatPercent(lowestPassingNhceAdp(view.test.hceAdp))}</dd>
            </div>
          </dl>
          <div className="charts">
            <LimitCurveChart nhceAdp={lines.line1} hceAdp={lines.line7} status={view.status} />
            <BarsChart lines={lines} status={view.status} />
          </div>
        </>
      )}
    </section>
  );
}
