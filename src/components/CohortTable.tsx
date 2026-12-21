import { createContext, useContext, useEffect, useRef, useState } from 'react';
import { Popover } from 'radix-ui';
import { NumberInput } from 'ledger-kit';
import { columnLabelOf, fieldById, type FieldId } from '../help/fields.ts';
import { docsHref } from '../help/links.ts';
import { formatPercent } from '../format.ts';
import type { PlanYear } from '../engine/index.ts';
import { NHCE_DEFAULT_PERCENT, withDeferralDefault } from '../state/deferralDefault.ts';
import { MAX_COHORTS, MAX_LABEL, withDeferralUnit } from '../state/normalize.ts';
import type { CohortStatus } from '../state/toPeople.ts';
import type { Cohort } from '../state/types.ts';

interface CohortTableProps {
  planYear: PlanYear;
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

const NUMERIC: ReadonlySet<FieldId> = new Set(['headcount', 'pay', 'priorYearPay', 'participation']);

const STATUS_WORDS: Record<CohortStatus['kind'], string> = {
  hce: 'HCE',
  nhce: 'NHCE',
  split: 'Both',
  none: '–',
};

const HOVER_CLOSE_DELAY_MS = 150;
const StackedContext = createContext(false);
const STACKED_QUERY = '(max-width: 800px)';

/** True below the width where the table becomes cards. The heading row is hidden then, so the cards carry the help. */
function useStackedCards() {
  const [stacked, setStacked] = useState(() => window.matchMedia?.(STACKED_QUERY).matches ?? false);
  useEffect(() => {
    const query = window.matchMedia?.(STACKED_QUERY);
    if (!query) return;
    const update = () => setStacked(query.matches);
    query.addEventListener?.('change', update);
    return () => query.removeEventListener?.('change', update);
  }, []);
  return stacked;
}

/**
 * The column heading is the help control. Hovering shows the help, and a click or Enter keeps it open until
 * the next click, Escape, or a click outside. A hover alone never takes focus away from a box that is being edited.
 */
function ColumnHelp({ id }: { id: FieldId }) {
  const field = fieldById(id);
  const [open, setOpen] = useState(false);
  const pinned = useRef(false);
  const openedByHover = useRef(false);
  const closeTimer = useRef<number | undefined>(undefined);

  const cancelClose = () => window.clearTimeout(closeTimer.current);
  const closeSoon = () => {
    cancelClose();
    closeTimer.current = window.setTimeout(() => {
      if (!pinned.current) setOpen(false);
    }, HOVER_CLOSE_DELAY_MS);
  };
  useEffect(() => cancelClose, []);

  return (
    <Popover.Root
      open={open}
      onOpenChange={(next) => {
        if (!next) pinned.current = false;
        setOpen(next);
      }}
    >
      <Popover.Trigger
        className="help-term"
        onClick={(event) => {
          event.preventDefault();
          pinned.current = !pinned.current;
          openedByHover.current = false;
          setOpen(pinned.current);
        }}
        onPointerEnter={(event) => {
          if (event.pointerType !== 'mouse') return;
          cancelClose();
          if (!open) openedByHover.current = true;
          setOpen(true);
        }}
        onPointerLeave={(event) => event.pointerType === 'mouse' && closeSoon()}
      >
        {columnLabelOf(id)}
      </Popover.Trigger>
      <Popover.Portal>
        <Popover.Content
          className="popover"
          sideOffset={6}
          collisionPadding={12}
          onOpenAutoFocus={(event) => {
            if (openedByHover.current) event.preventDefault();
          }}
          onCloseAutoFocus={(event) => {
            if (openedByHover.current) event.preventDefault();
          }}
          onPointerEnter={cancelClose}
          onPointerLeave={closeSoon}
        >
          <p className="popover__hint">{field.hint}</p>
          <a href={docsHref(field.anchor)}>More →</a>
          <Popover.Close className="popover__close" aria-label="Close help">
            ×
          </Popover.Close>
        </Popover.Content>
      </Popover.Portal>
    </Popover.Root>
  );
}

/** The row label that stands in for the column heading in the stacked cards. A tap on it shows the help. */
function CellLabel({ id }: { id: FieldId }) {
  if (!useContext(StackedContext)) return null;
  return (
    <span className="cell-label">
      <ColumnHelp id={id} />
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
  deferral: NHCE_DEFAULT_PERCENT,
  deferralUnit: 'percent',
});

export function CohortTable({ planYear, cohorts, statuses, onChange }: CohortTableProps) {
  const root = useRef<HTMLDivElement>(null);
  const stacked = useStackedCards();
  const focusAfterRemove = useRef<number | null>(null);
  const [announcement, setAnnouncement] = useState('');

  useEffect(() => {
    const index = focusAfterRemove.current;
    if (index === null) return;
    focusAfterRemove.current = null;
    const buttons = root.current?.querySelectorAll<HTMLButtonElement>('button[data-remove]') ?? [];
    const target =
      buttons[Math.min(index, buttons.length - 1)] ??
      root.current?.querySelector<HTMLButtonElement>('button[data-add]');
    target?.focus();
  }, [cohorts]);

  const update = (index: number, patch: Partial<Cohort>) =>
    onChange(
      cohorts.map((cohort, position) =>
        position === index ? withDeferralDefault(cohort, { ...cohort, ...patch }, planYear) : cohort,
      ),
    );
  const totalHeadcount = cohorts.reduce((sum, cohort) => sum + cohort.headcount, 0);

  return (
    <StackedContext.Provider value={stacked}>
      <div className="cohort-table" ref={root}>
        <table>
          <caption className="sr-only">Groups of employees with the same pay and the same saving habits</caption>
          <thead>
            <tr>
              {COLUMNS.map((id) => (
                <th key={id} scope="col" className={NUMERIC.has(id) ? 'num' : undefined}>
                  {stacked ? columnLabelOf(id) : <ColumnHelp id={id} />}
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
                  <td>
                    <CellLabel id="cohortLabel" />
                    <input
                      {...aria('cohortLabel')}
                      type="text"
                      value={cohort.label}
                      maxLength={MAX_LABEL}
                      onChange={(event) => update(index, { label: event.target.value })}
                    />
                  </td>
                  <td>
                    <CellLabel id="headcount" />
                    <NumberInput
                      {...aria('headcount')}
                      className="num"
                      value={cohort.headcount}
                      onValue={(value) => update(index, { headcount: Math.round(value ?? 0) })}
                    />
                  </td>
                  <td>
                    <CellLabel id="pay" />
                    <NumberInput
                      decimals={2}
                      {...aria('pay')}
                      className="num"
                      value={cohort.pay}
                      onValue={(value) => update(index, { pay: value ?? 0 })}
                    />
                  </td>
                  <td>
                    <CellLabel id="priorYearPay" />
                    <NumberInput
                      decimals={2}
                      {...aria('priorYearPay')}
                      className="num"
                      allowBlank
                      placeholder={cohort.newHire ? 'n/a' : 'same'}
                      disabled={cohort.newHire}
                      value={cohort.newHire ? null : cohort.priorYearPay}
                      onValue={(value) => update(index, { priorYearPay: value })}
                    />
                  </td>
                  {(['newHire', 'owner', 'catchUpEligible'] as const).map((id) => (
                    <td key={id} className="check-cell">
                      <CellLabel id={id} />
                      <input
                        {...aria(id)}
                        type="checkbox"
                        checked={cohort[id]}
                        onChange={(event) => update(index, { [id]: event.target.checked })}
                      />
                    </td>
                  ))}
                  <td>
                    <CellLabel id="participation" />
                    <NumberInput
                      decimals={3}
                      {...aria('participation')}
                      className="num"
                      value={cohort.participation}
                      onValue={(value) => update(index, { participation: value ?? 0 })}
                    />
                  </td>
                  <td>
                    <CellLabel id="deferral" />
                    <span className="deferral-cell">
                      <NumberInput
                        decimals={3}
                        {...aria('deferral')}
                        className="num"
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
                        <option value="percent">%</option>
                        <option value="dollars">$/yr</option>
                      </select>
                    </span>
                  </td>
                  <td className="status-cell">
                    {stacked && <span className="cell-label">Status</span>}
                    {status && status.kind !== 'none' ? (
                      <span className="ledger-status">
                        <strong>{STATUS_WORDS[status.kind]}</strong>{' '}
                        <span className="ledger-ratio">{formatPercent(status.adr)}</span>
                      </span>
                    ) : (
                      '–'
                    )}
                  </td>
                  <td className="remove-cell">
                    <button
                      type="button"
                      className="button button--quiet"
                      aria-label={`Remove ${name}`}
                      data-remove
                      onClick={() => {
                        focusAfterRemove.current = index;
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
      </div>
    </StackedContext.Provider>
  );
}
