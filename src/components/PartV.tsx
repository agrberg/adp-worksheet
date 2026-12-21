import { useId } from 'react';
import { illustrateRefundTax, type HceReason } from '../engine/index.ts';
import { formatDollars, formatPercent } from '../format.ts';
import { fieldById } from '../help/fields.ts';
import { docsHref } from '../help/links.ts';
import { DEFAULT_PRESET } from '../presets/index.ts';
import { FEDERAL_RATES, type PersonalInputs } from '../state/personal.ts';
import type { YouResult } from '../state/you.ts';
import { Field, FieldGroup } from './Field.tsx';
import { NumberInput, PartHeader } from 'ledger-kit';

interface PartVProps {
  personal: PersonalInputs;
  you: YouResult | null;
  onChange: (patch: Partial<PersonalInputs>) => void;
  onClear: () => void;
}

const reasonText = (reason: HceReason, threshold: number): string =>
  ({
    owner: 'You own more than 5% of the business. An owner is an HCE at any pay.',
    'pay-above-threshold': `Last year's pay was above the ${formatDollars(threshold)} threshold.`,
    'pay-not-above-threshold': `Last year's pay was at or below the ${formatDollars(threshold)} threshold.`,
    'no-pay-last-year': 'You had no pay from this employer last year.',
    'not-in-top-paid-group': 'You are not in the top 20% by pay, and the plan elected the top-paid group.',
  })[reason];

function Status({ you }: { you: YouResult }) {
  const word = you.kind === 'hce' ? 'HCE' : you.kind === 'nhce' ? 'NHCE' : 'partly an HCE';
  return (
    <>
      <h3>Status</h3>
      <p>
        You are <strong>{word}</strong>. <a href={docsHref('hce-definition')}>More →</a>
      </p>
      <ul>
        {you.reasons.map((reason) => (
          <li key={reason}>{reasonText(reason, you.threshold)}</li>
        ))}
        {you.kind === 'split' && (
          <li>The top-paid cutoff falls inside your pay rank, so the model counts you in both groups.</li>
        )}
      </ul>
    </>
  );
}

function Adr({ you }: { you: YouResult }) {
  return (
    <>
      <h3>Your ADR</h3>
      <p>
        Your ADR is <strong>{formatPercent(you.adr)}</strong>: {formatDollars(you.deferralCounted)} counted deferral
        over {formatDollars(you.payCounted)} counted pay.
      </p>
      <ul>
        {you.payCapped && <li>Pay counted: capped at the pay limit.</li>}
        {you.deferralCapped && <li>Deferral counted: capped at the deferral limit. Catch-up is excluded.</li>}
      </ul>
    </>
  );
}

function AgainstPlan({ you }: { you: YouResult }) {
  const { analysis } = you;
  return (
    <>
      <h3>Against the plan</h3>
      {analysis.test?.lines ? (
        <p>
          Your ADR is {formatPercent(you.adr)}. The HCE limit on line 6 is {formatPercent(analysis.test.lines.line6)}.
          The plan {analysis.status === 'fail' ? 'fails' : 'passes'} as a group. Your own rate does not decide a refund
          by itself.
        </p>
      ) : analysis.status === 'exempt' ? (
        <p>The plan uses a safe harbor design, so the test does not apply and no refund is due.</p>
      ) : (
        <p>The plan has no eligible NHCEs, so it is deemed to pass.</p>
      )}
    </>
  );
}

const NO_VALUE = '—';

function refundTaxFor(personal: PersonalInputs, you: YouResult) {
  if (you.kind === 'nhce' || you.analysis.status !== 'fail') return null;
  const earnings = you.refundWithEarningsEach - you.refundEach;
  return {
    earnings,
    tax: illustrateRefundTax({
      contribution: you.refundEach,
      earnings,
      rothShare: personal.yourRothShare / 100,
      federalRate: personal.yourFedRate / 100,
      stateRate: personal.yourStateRate / 100,
      stateTaxedDeferral: personal.yourStateTaxedDeferral,
    }),
  };
}

function RefundSummary({ personal, you }: { personal: PersonalInputs; you: YouResult }) {
  if (you.kind === 'nhce') {
    const { nhceAdpWithout: without, nhceAdpWith: withYou } = you;
    return (
      <>
        <h3>Your effect on the plan</h3>
        <p>
          {without !== null && withYou !== null
            ? `With you, the NHCE ADP is ${formatPercent(withYou)}. Without you, it is ${formatPercent(without)}. `
            : ''}
          Refunds go only to HCEs; your deferrals help the plan pass.
        </p>
      </>
    );
  }
  const refund = refundTaxFor(personal, you);
  if (!refund) {
    return (
      <>
        <h3>Your refund</h3>
        <p>The plan does not fail, so you get no refund.</p>
      </>
    );
  }
  return (
    <>
      <h3>Your estimated refund</h3>
      <p>
        Your share of the refund is <strong>{formatDollars(you.refundEach)}</strong>
        {refund.earnings !== 0 && <>, or {formatDollars(you.refundWithEarningsEach)} with earnings</>}.{' '}
        {you.retainedAsCatchUp > 0 && (
          <>
            You keep {formatDollars(you.retainedAsCatchUp)} in the plan as catch-up.{' '}
            <a href={docsHref('catch-up-treatment')}>Why?</a>
          </>
        )}
      </p>
    </>
  );
}

/** Without a refund the same table shows dashes, inert, so the two halves of Part V keep their height. */
function TaxIllustration({ personal, you }: { personal: PersonalInputs; you: YouResult }) {
  const tax = refundTaxFor(personal, you)?.tax ?? null;
  const show = (amount: number | undefined) => (tax && amount !== undefined ? formatDollars(amount) : NO_VALUE);
  const rows: [string, number | undefined][] = [
    ['Gross refund', tax?.gross],
    ['Taxable part, federal', tax?.federalTaxable],
    ['Federal tax at your rate', tax?.federalTax],
    ['Typical federal withholding', tax?.typicalWithholding],
    ['State tax', tax?.stateTax],
    ['Net after tax', tax?.net],
  ];
  return (
    <div
      className={tax ? 'result-split__half' : 'result-split__half result-split__half--empty'}
      aria-hidden={tax ? undefined : true}
      inert={!tax}
    >
      <h3>Tax illustration</h3>
      <table className="plain-table">
        <tbody>
          {rows.map(([label, amount]) => (
            <tr key={label}>
              <th scope="row">{label}</th>
              <td className="num">{show(amount)}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <p className="field__hint">
        An estimate, not tax advice. The refund is taxable in the year paid. The 10% early-distribution tax does not
        apply. The withholding line is what a payer typically withholds, unless you elect out.{' '}
        <a href={docsHref('refund-tax')}>More →</a>
      </p>
    </div>
  );
}

type OnChange = (patch: Partial<PersonalInputs>) => void;

type CheckId = 'yourNotEmployed' | 'yourStateTaxedDeferral';

interface CheckProps {
  id: CheckId;
  checked: boolean;
  onChecked: (checked: boolean) => void;
  /** Set for a box whose hint is shared with a neighbor. */
  hintId?: string;
}

function Check({ id, checked, onChecked, hintId }: CheckProps) {
  const controlId = useId();
  return (
    <div className="field-part check-row" data-field={id}>
      <span className="check-row__box">
        <input
          id={controlId}
          type="checkbox"
          aria-describedby={hintId}
          checked={checked}
          onChange={(event) => onChecked(event.target.checked)}
        />
        <label className="field__label" htmlFor={controlId}>
          {fieldById(id).label}
        </label>
      </span>
    </div>
  );
}

/** The box stays in place for a new hire, so the form does not move. */
function PriorPayCell({ personal, onChange }: { personal: PersonalInputs; onChange: OnChange }) {
  const hired = personal.yourNotEmployed;
  return (
    <FieldGroup hints={['yourPriorPay']}>
      {(hintId) => (
        <>
          <Check
            id="yourNotEmployed"
            checked={hired}
            hintId={hintId}
            onChecked={(checked) => onChange({ yourNotEmployed: checked })}
          />
          <div className="field-part" data-field="yourPriorPay">
            <NumberInput
              decimals={2}
              aria-label={fieldById('yourPriorPay').label}
              aria-describedby={hintId}
              allowBlank
              placeholder={hired ? 'n/a' : "Last year's pay (blank: same)"}
              disabled={hired}
              value={hired ? null : personal.yourPriorPay}
              onValue={(value) => onChange({ yourPriorPay: value })}
            />
          </div>
        </>
      )}
    </FieldGroup>
  );
}

function StateCell({ personal, onChange }: { personal: PersonalInputs; onChange: OnChange }) {
  const rateId = useId();
  return (
    <FieldGroup hints={['yourStateTaxedDeferral']}>
      {(hintId) => (
        <>
          <div className="field-part" data-field="yourStateRate">
            <label className="field__label" htmlFor={rateId}>
              {fieldById('yourStateRate').label}
            </label>
            <NumberInput
              decimals={3}
              suffix="%"
              id={rateId}
              aria-describedby={hintId}
              value={personal.yourStateRate}
              onValue={(value) => onChange({ yourStateRate: value ?? 0 })}
            />
          </div>
          <Check
            id="yourStateTaxedDeferral"
            checked={personal.yourStateTaxedDeferral}
            hintId={hintId}
            onChecked={(checked) => onChange({ yourStateTaxedDeferral: checked })}
          />
        </>
      )}
    </FieldGroup>
  );
}

export function PartV({ personal, you, onChange, onClear }: PartVProps) {
  return (
    <section>
      <PartHeader part="V" title="Your worksheet" />
      <p className="field__hint">
        Your numbers stay in this browser. They go into a link only when you copy the share link, not the link without
        Part V. <a href={docsHref('personal-section')}>More →</a>
      </p>
      <div className="field-grid">
        <Field id="yourPay">
          {(control) => (
            <NumberInput
              decimals={2}
              prefix="$"
              {...control}
              value={personal.yourPay}
              onValue={(value) => onChange({ yourPay: value ?? 0 })}
            />
          )}
        </Field>
        <Field id="yourDeferral">
          {(control) => (
            <span className="deferral-cell">
              <NumberInput
                decimals={3}
                {...control}
                value={personal.yourDeferral}
                onValue={(value) => onChange({ yourDeferral: value ?? 0 })}
              />
              <select
                aria-label="Your deferral unit"
                value={personal.yourDeferralUnit}
                onChange={(event) =>
                  onChange({ yourDeferralUnit: event.target.value === 'dollars' ? 'dollars' : 'percent' })
                }
              >
                <option value="percent">%</option>
                <option value="dollars">$/yr</option>
              </select>
            </span>
          )}
        </Field>
        <PriorPayCell personal={personal} onChange={onChange} />
        <Field id="yourFedRate">
          {(control) => (
            <select
              {...control}
              value={personal.yourFedRate}
              onChange={(event) => onChange({ yourFedRate: Number(event.target.value) })}
            >
              {FEDERAL_RATES.map((rate) => (
                <option key={rate} value={rate}>
                  {rate}%
                </option>
              ))}
            </select>
          )}
        </Field>
        <StateCell personal={personal} onChange={onChange} />
        <Field id="rothShare">
          {(control) => (
            <NumberInput
              decimals={3}
              suffix="%"
              {...control}
              value={personal.yourRothShare}
              onValue={(value) => onChange({ yourRothShare: value ?? 0 })}
            />
          )}
        </Field>
        {(['yourOwner', 'yourCatchUpEligible', 'includeMe'] as const).map((id) => (
          <Field key={id} id={id}>
            {(control) => (
              <input
                {...control}
                type="checkbox"
                checked={personal[id]}
                onChange={(event) => onChange({ [id]: event.target.checked })}
              />
            )}
          </Field>
        ))}
      </div>
      <button type="button" className="button" onClick={onClear}>
        Clear my data
      </button>

      <div>
        {!you && <p>Enter your pay to see your status.</p>}
        {you && (
          <>
            {you.usedExampleWorkforce && (
              <p className="field__hint">
                You have not described a workforce, so this uses the example "{DEFAULT_PRESET.title}".
              </p>
            )}
            {!you.usedExampleWorkforce && !personal.includeMe && (
              <p className="field__hint">
                The worksheet above leaves you out. This section adds you to the same workforce.
              </p>
            )}
            <div className="result-split">
              <div className="result-split__half">
                <div aria-live="polite">
                  <Status you={you} />
                </div>
                <Adr you={you} />
                <AgainstPlan you={you} />
                <RefundSummary personal={personal} you={you} />
              </div>
              <TaxIllustration personal={personal} you={you} />
            </div>
            <p className="field__hint">
              Your status uses last year's pay, so a raise this year changes your status next year.
            </p>
          </>
        )}
      </div>
    </section>
  );
}
