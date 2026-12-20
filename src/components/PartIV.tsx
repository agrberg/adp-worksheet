import { useState } from 'react';
import { SAFE_HARBOR_DESIGNS, safeHarborCosts } from '../engine/index.ts';
import { formatDollars, formatPercent } from '../format.ts';
import { docsHref } from '../help/links.ts';
import { refundByCohort } from '../state/toPeople.ts';
import type { PlanInputs } from '../state/types.ts';
import type { CalcView } from '../state/view.ts';
import { PartHeader } from './PartHeader.tsx';
import { SAFE_HARBOR_LABELS } from './partIText.ts';

function Refund({ view, inputs }: { view: CalcView; inputs: PlanInputs }) {
  if (!view.workforce) {
    return <p>Switch to the Workforce tab to see the refund in dollars. Two averages give no dollar amounts.</p>;
  }
  const { analysis } = view.workforce;
  const byCohort = refundByCohort(view.workforce, inputs.cohorts.length);
  const rows = inputs.cohorts
    .map((cohort, index) => ({ cohort, refund: byCohort[index] }))
    .filter(({ refund }) => refund.total > 0 || refund.retainedAsCatchUpTotal > 0);
  const showEarnings = inputs.earningsRate !== 0;
  return (
    <>
      <p>
        Total excess: <strong>{formatDollars(analysis.refund?.totalExcess ?? 0)}</strong>. Refunds go to the HCEs with
        the highest dollar deferrals. <a href={docsHref('refunds')}>More →</a>
      </p>
      <table className="plain-table">
        <thead>
          <tr>
            <th scope="col">Group</th>
            <th scope="col" className="num">
              Headcount
            </th>
            <th scope="col" className="num">
              Refund per person
            </th>
            {showEarnings && (
              <th scope="col" className="num">
                With earnings
              </th>
            )}
            <th scope="col" className="num">
              Group total
            </th>
            <th scope="col" className="num">
              Kept as catch-up
            </th>
          </tr>
        </thead>
        <tbody>
          {rows.map(({ cohort, refund }) => (
            <tr key={cohort.id}>
              <th scope="row">{cohort.label || 'Unnamed group'}</th>
              <td className="num">{cohort.headcount}</td>
              <td className="num">{formatDollars(refund.refundEach)}</td>
              {showEarnings && <td className="num">{formatDollars(refund.refundWithEarningsEach)}</td>}
              <td className="num">{formatDollars(refund.total)}</td>
              <td className="num">
                {formatDollars(refund.retainedAsCatchUpTotal)} <a href={docsHref('catch-up-treatment')}>Why?</a>
              </td>
            </tr>
          ))}
        </tbody>
        <tfoot>
          <tr>
            <th scope="row" colSpan={showEarnings ? 4 : 3}>
              Total refund
            </th>
            <td className="num">{formatDollars(analysis.refund?.totalRefund ?? 0)}</td>
            <td className="num">{formatDollars(analysis.refund?.totalRetainedAsCatchUp ?? 0)}</td>
          </tr>
        </tfoot>
      </table>
      <p>
        Pay the refund within 2½ months after the plan year ends to avoid the 10% employer excise tax (6 months for an
        eligible automatic contribution arrangement). The outer limit is 12 months.{' '}
        <a href={docsHref('refund-deadlines')}>More →</a>
      </p>
    </>
  );
}

function Qnec({ view }: { view: CalcView }) {
  const cost = view.workforce?.analysis.qnec?.cost;
  return (
    <p>
      Give every eligible NHCE <strong>{formatPercent(view.qnecPercent)}</strong> of pay as a qualified nonelective
      contribution (QNEC)
      {cost === undefined ? (
        '.'
      ) : (
        <>
          , about <strong>{formatDollars(cost)}</strong>.
        </>
      )}{' '}
      A QNEC is fully vested at once. <a href={docsHref('qnec')}>More →</a>
    </p>
  );
}

function SafeHarborTable({ view, inputs }: { view: CalcView; inputs: PlanInputs }) {
  const [includeHces, setIncludeHces] = useState(false);
  if (!view.workforce) {
    return <p>Switch to the Workforce tab to price each safe harbor design.</p>;
  }
  const costs = safeHarborCosts(view.workforce.analysis.evaluation.people, { includeHces });
  return (
    <>
      <label className="inline-check">
        <input type="checkbox" checked={includeHces} onChange={(event) => setIncludeHces(event.target.checked)} />
        Also give HCEs the same formula
      </label>
      <table className="plain-table">
        <thead>
          <tr>
            <th scope="col">Design</th>
            <th scope="col" className="num">
              Estimated cost a year
            </th>
            <th scope="col" className="num">
              Percent of eligible capped pay
            </th>
          </tr>
        </thead>
        <tbody>
          {SAFE_HARBOR_DESIGNS.map((design) => (
            <tr key={design} aria-current={inputs.safeHarbor === design ? 'true' : undefined}>
              <th scope="row">{SAFE_HARBOR_LABELS[design]}</th>
              <td className="num">{formatDollars(costs[design].cost)}</td>
              <td className="num">{formatPercent(costs[design].percentOfPayroll)}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <p className="field__hint">
        The cost counts NHCEs only unless you turn on the box. A match cost assumes each person keeps the deferral that
        you entered. <a href={docsHref('safe-harbor')}>More →</a>
      </p>
    </>
  );
}

function WhoPays() {
  return (
    <table className="plain-table">
      <thead>
        <tr>
          <th scope="col">Remedy</th>
          <th scope="col">Who pays</th>
        </tr>
      </thead>
      <tbody>
        <tr>
          <th scope="row">Refund</th>
          <td>The HCEs. They get the money back and pay income tax on it.</td>
        </tr>
        <tr>
          <th scope="row">QNEC</th>
          <td>The employer.</td>
        </tr>
        <tr>
          <th scope="row">Safe harbor</th>
          <td>The employer.</td>
        </tr>
      </tbody>
    </table>
  );
}

export function PartIV({ view, inputs }: { view: CalcView; inputs: PlanInputs }) {
  return (
    <section>
      <PartHeader part="IV" title="Corrections and remedies" />
      {view.status === 'fail' && (
        <>
          <h3>Refund</h3>
          <Refund view={view} inputs={inputs} />
          <h3>Qualified nonelective contribution</h3>
          <Qnec view={view} />
          <h3>Safe harbor</h3>
          <SafeHarborTable view={view} inputs={inputs} />
          <h3>Who pays</h3>
          <WhoPays />
        </>
      )}
      {view.status === 'pass' && view.headroom && (
        <p>
          The plan passes. The HCE group can defer <strong>{view.headroom.hceAdpPoints.toFixed(2)} points</strong> more
          before the plan fails. The NHCE ADP can fall to{' '}
          <strong>{formatPercent(view.headroom.lowestPassingNhceAdp)}</strong> before the plan fails.
        </p>
      )}
      {view.status === 'deemed-pass' && <p>The plan has no eligible NHCEs, so no correction applies.</p>}
      {view.status === 'exempt' && (
        <>
          <p>A safe harbor design skips the test, so no correction applies. The design costs the employer money.</p>
          <SafeHarborTable view={view} inputs={inputs} />
        </>
      )}
    </section>
  );
}
