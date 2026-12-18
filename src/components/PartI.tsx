import { PLAN_YEARS, type PlanYear, type SafeHarborDesign, type TopPaidSummary } from '../engine/index.ts';
import { formatDollars } from '../format.ts';
import type { PlanInputs } from '../state/types.ts';
import { Field } from './Field.tsx';
import { NumberInput } from './NumberInput.tsx';
import { PartHeader } from './PartHeader.tsx';

export const SAFE_HARBOR_LABELS: Record<SafeHarborDesign | 'none', string> = {
  none: 'None: run the test',
  basic: 'Basic match',
  enhanced: 'Enhanced match',
  nonelective: 'Nonelective, 3% of pay',
  qacaMatch: 'QACA match',
  qacaNonelective: 'QACA nonelective, 3% of pay',
};

const count = (value: number): number => Math.round(value);

export function topPaidReadout(summary: TopPaidSummary): string {
  const employees = count(summary.employees);
  const size = count(summary.size);
  const left = count(summary.withoutPay);
  const notCounted = left > 0 ? ` ${left} hired this year ${left === 1 ? 'is' : 'are'} not counted.` : '';
  if (employees === 0) return `Nobody had pay last year, so the group is empty.${notCounted}`;
  if (summary.cutoffPay === null) {
    return `20% of ${employees} people rounds down to 0, so nobody is in the top-paid group.${notCounted}`;
  }
  const split = summary.splitsAtCutoff ? ' Some people at that pay are in the group and some are not.' : '';
  return `The top 20% is ${size} of ${employees} people: pay last year of ${formatDollars(summary.cutoffPay)} or more.${split}${notCounted}`;
}

interface PartIProps {
  inputs: PlanInputs;
  topPaid: TopPaidSummary | null;
  onChange: (patch: Partial<PlanInputs>) => void;
}

export function PartI({ inputs, topPaid, onChange }: PartIProps) {
  return (
    <section>
      <PartHeader part="I" title="Plan settings" />
      <div className="field-grid field-grid--settings">
        <Field id="planYear">
          {(control) => (
            <select
              {...control}
              value={inputs.planYear}
              onChange={(event) => onChange({ planYear: Number(event.target.value) as PlanYear })}
            >
              {PLAN_YEARS.map((year) => (
                <option key={year} value={year}>
                  {year}
                </option>
              ))}
            </select>
          )}
        </Field>
        <Field id="safeHarbor">
          {(control) => (
            <select
              {...control}
              value={inputs.safeHarbor}
              onChange={(event) => onChange({ safeHarbor: event.target.value as PlanInputs['safeHarbor'] })}
            >
              {Object.entries(SAFE_HARBOR_LABELS).map(([design, label]) => (
                <option key={design} value={design}>
                  {label}
                </option>
              ))}
            </select>
          )}
        </Field>
        <Field id="earningsRate">
          {(control) => (
            <NumberInput
              {...control}
              value={inputs.earningsRate}
              onValue={(value) => onChange({ earningsRate: value ?? 0 })}
            />
          )}
        </Field>
      </div>
      <div className="field-split">
        <Field id="topPaidGroup">
          {(control) => (
            <input
              {...control}
              type="checkbox"
              checked={inputs.topPaidGroup}
              onChange={(event) => onChange({ topPaidGroup: event.target.checked })}
            />
          )}
        </Field>
        {topPaid && (
          <p className="field-readout" role="status">
            {topPaidReadout(topPaid)}
          </p>
        )}
      </div>
    </section>
  );
}
