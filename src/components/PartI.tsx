import { PLAN_YEARS, type PlanYear, type SafeHarborDesign } from '../engine/index.ts';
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

interface PartIProps {
  inputs: PlanInputs;
  onChange: (patch: Partial<PlanInputs>) => void;
}

export function PartI({ inputs, onChange }: PartIProps) {
  return (
    <section>
      <PartHeader part="I" title="Plan settings" />
      <div className="field-grid">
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
        <Field id="rothShare">
          {(control) => (
            <NumberInput
              {...control}
              value={inputs.rothShare}
              onValue={(value) => onChange({ rothShare: value ?? 0 })}
            />
          )}
        </Field>
      </div>
    </section>
  );
}
