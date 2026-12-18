import { useEffect, useRef, useState } from 'react';
import { Popover } from 'radix-ui';
import { fieldById, type FieldId } from '../help/fields.ts';
import { docsHref } from '../help/links.ts';
import { formatPercent } from '../format.ts';
import { MAX_COHORTS, MAX_LABEL, withDeferralUnit } from '../state/normalize.ts';
import type { CohortStatus } from '../state/toPeople.ts';
import type { Cohort } from '../state/types.ts';
import { NumberInput } from './NumberInput.tsx';

interface CohortTableProps {
  cohorts: Cohort[];
  statuses: CohortStatus[] | null;
  onChange: (cohorts: Cohort[]) => void;
}

const COLUMNS: FieldId[] = [
  'cohortLabel',
  'headcount',
  'pay',
  'priorYearPay',
  'newHire',
  'owner',
  'catchUpEligible',
  'participation',
  'deferral',
];

const STATUS_WORDS: Record<CohortStatus['kind'], string> = {
  hce: 'HCE',
  nhce: 'NHCE',
  split: 'Both',
  none: '–',
};

function ColumnHelp({ id }: { id: FieldId }) {
  const field = fieldById(id);
  return (
    <Popover.Root>
      <Popover.Trigger className="help-button" aria-label={`Help: ${field.label}`}>
        ?
      </Popover.Trigger>
      <Popover.Portal>
        <Popover.Content className="popover" sideOffset={6}>
          <p className="popover__hint">{field.hint}</p>
          <a href={docsHref(field.anchor)}>Instructions →</a>
          <Popover.Close className="popover__close" aria-label="Close help">
            ×
          </Popover.Close>
        </Popover.Content>
      </Popover.Portal>
    </Popover.Root>
  );
}

function CellHelp({ id }: { id: FieldId }) {
  const field = fieldById(id);
  return (
    <span className="cell-help">
      {field.hint} <a href={docsHref(field.anchor)}>Instructions →</a>
    </span>
  );
}

const newCohort = (): Cohort => ({
  id: `c${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`,
  label: '',
  headcount: 1,
  pay: 50_000,
  priorYearPay: null,
  newHire: false,
  owner: false,
  catchUpEligible: false,
  participation: 100,
  deferral: 5,
  deferralUnit: 'percent',
});

export function CohortTable({ cohorts, statuses, onChange }: CohortTableProps) {
  const root = useRef<HTMLDivElement>(null);
  const [focusAfterRemove, setFocusAfterRemove] = useState<number | null>(null);
  const [announcement, setAnnouncement] = useState('');

  useEffect(() => {
    if (focusAfterRemove === null) return;
    const buttons = root.current?.querySelectorAll<HTMLButtonElement>('button[data-remove]') ?? [];
    const target =
      buttons[Math.min(focusAfterRemove, buttons.length - 1)] ??
      root.current?.querySelector<HTMLButtonElement>('button[data-add]');
    target?.focus();
    setFocusAfterRemove(null);
  }, [cohorts, focusAfterRemove]);

  const update = (index: number, patch: Partial<Cohort>) =>
    onChange(cohorts.map((cohort, position) => (position === index ? { ...cohort, ...patch } : cohort)));
  const totalHeadcount = cohorts.reduce((sum, cohort) => sum + cohort.headcount, 0);

  return (
    <div className="cohort-table" ref={root}>
      <table>
        <caption className="sr-only">Groups of employees with the same pay and the same saving habits</caption>
        <thead>
          <tr>
            {COLUMNS.map((id) => (
              <th key={id} scope="col">
                {fieldById(id).label}
                <ColumnHelp id={id} />
              </th>
            ))}
            <th scope="col">Status</th>
            <th scope="col">
              <span className="sr-only">Remove</span>
            </th>
          </tr>
        </thead>
        <tbody>
          {cohorts.map((cohort, index) => {
            const name = cohort.label || `group ${index + 1}`;
            const aria = (id: FieldId) => ({ 'aria-label': `${fieldById(id).label}, ${name}` });
            const status = statuses?.[index];
            return (
              <tr key={cohort.id}>
                <td data-label={fieldById('cohortLabel').label}>
                  <input
                    {...aria('cohortLabel')}
                    type="text"
                    value={cohort.label}
                    maxLength={MAX_LABEL}
                    onChange={(event) => update(index, { label: event.target.value })}
                  />
                  <CellHelp id="cohortLabel" />
                </td>
                <td data-label={fieldById('headcount').label}>
                  <NumberInput
                    {...aria('headcount')}
                    value={cohort.headcount}
                    onValue={(value) => update(index, { headcount: Math.round(value ?? 0) })}
                  />
                  <CellHelp id="headcount" />
                </td>
                <td data-label={fieldById('pay').label}>
                  <NumberInput
                    {...aria('pay')}
                    value={cohort.pay}
                    onValue={(value) => update(index, { pay: value ?? 0 })}
                  />
                  <CellHelp id="pay" />
                </td>
                <td data-label={fieldById('priorYearPay').label}>
                  <NumberInput
                    {...aria('priorYearPay')}
                    allowBlank
                    placeholder="same"
                    value={cohort.priorYearPay}
                    onValue={(value) => update(index, { priorYearPay: value })}
                  />
                  <CellHelp id="priorYearPay" />
                </td>
                {(['newHire', 'owner', 'catchUpEligible'] as const).map((id) => (
                  <td key={id} data-label={fieldById(id).label}>
                    <input
                      {...aria(id)}
                      type="checkbox"
                      checked={cohort[id]}
                      onChange={(event) => update(index, { [id]: event.target.checked })}
                    />
                    <CellHelp id={id} />
                  </td>
                ))}
                <td data-label={fieldById('participation').label}>
                  <NumberInput
                    {...aria('participation')}
                    value={cohort.participation}
                    onValue={(value) => update(index, { participation: value ?? 0 })}
                  />
                  <CellHelp id="participation" />
                </td>
                <td data-label={fieldById('deferral').label}>
                  <span className="deferral-cell">
                    <NumberInput
                      {...aria('deferral')}
                      value={cohort.deferral}
                      onValue={(value) => update(index, { deferral: value ?? 0 })}
                    />
                    <select
                      aria-label={`Deferral unit, ${name}`}
                      value={cohort.deferralUnit}
                      onChange={(event) =>
                        onChange(
                          cohorts.map((row, position) =>
                            position === index
                              ? withDeferralUnit(row, event.target.value === 'dollars' ? 'dollars' : 'percent')
                              : row,
                          ),
                        )
                      }
                    >
                      <option value="percent">% of pay</option>
                      <option value="dollars">$ a year</option>
                    </select>
                  </span>
                  <CellHelp id="deferral" />
                </td>
                <td data-label="Status">
                  {status && status.kind !== 'none' ? (
                    <>
                      <strong>{STATUS_WORDS[status.kind]}</strong>
                      <span className="ledger-adr"> ADR {formatPercent(status.adr)}</span>
                    </>
                  ) : (
                    '–'
                  )}
                </td>
                <td>
                  <button
                    type="button"
                    className="button button--quiet"
                    aria-label={`Remove ${name}`}
                    data-remove
                    onClick={() => {
                      setFocusAfterRemove(index);
                      setAnnouncement(`Removed ${name}.`);
                      onChange(cohorts.filter((_, position) => position !== index));
                    }}
                  >
                    ×
                  </button>
                </td>
              </tr>
            );
          })}
        </tbody>
        <tfoot>
          <tr>
            <th scope="row">Total</th>
            <td>{totalHeadcount}</td>
            <td colSpan={9} />
          </tr>
        </tfoot>
      </table>
      <div className="cohort-table__actions">
        <button
          type="button"
          className="button"
          data-add
          disabled={cohorts.length >= MAX_COHORTS}
          aria-describedby={cohorts.length >= MAX_COHORTS ? 'cohort-limit' : undefined}
          onClick={() => {
            setAnnouncement(`Added group ${cohorts.length + 1}.`);
            onChange([...cohorts, newCohort()]);
          }}
        >
          Add a group
        </button>
        {cohorts.length >= MAX_COHORTS && <span id="cohort-limit">The Form holds at most {MAX_COHORTS} groups.</span>}
        <span className="sr-only" role="status">
          {announcement}
        </span>
        {cohorts.length === 0 && <span>Add a group to run the test.</span>}
      </div>
      <dl className="legend">
        {COLUMNS.map((id) => (
          <div key={id}>
            <dt>{fieldById(id).label}</dt>
            <dd>{fieldById(id).hint}</dd>
          </div>
        ))}
      </dl>
    </div>
  );
}
