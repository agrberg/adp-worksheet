import { PLAN_YEARS, type PlanYear, type TopPaidSummary } from '../engine/index.ts';
import type { PlanInputs } from '../state/types.ts';
import { Field } from './Field.tsx';
import { NumberInput, PartHeader } from 'ledger-kit';
import { SAFE_HARBOR_LABELS, topPaidReadout } from './partIText.ts';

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
              decimals={3}
              suffix="%"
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
        <p className="field-readout field-readout--reserved" role="status">
          {topPaid ? topPaidReadout(topPaid) : null}
        </p>
      </div>
    </section>
  );
}
