import { useEffect, useState } from 'react';
import { Tabs } from 'radix-ui';
import { PRESETS } from '../presets/index.ts';
import { withPlanYear } from '../state/deferralDefault.ts';
import { encodePlanInputs } from '../state/shareLink.ts';
import type { PersonalInputs } from '../state/personal.ts';
import type { CohortStatus } from '../state/toPeople.ts';
import type { InputMode, PlanInputs } from '../state/types.ts';
import { CohortTable } from './CohortTable.tsx';
import { Field } from './Field.tsx';
import { CopyButton, NumberInput, PartHeader } from 'ledger-kit';

interface PartIIProps {
  inputs: PlanInputs;
  personal: PersonalInputs;
  statuses: CohortStatus[] | null;
  onChange: (patch: Partial<PlanInputs>) => void;
  onReplace: (inputs: PlanInputs) => void;
}

function shareUrl(inputs: PlanInputs, personal?: PersonalInputs): string {
  return `${window.location.origin}${window.location.pathname}#${encodePlanInputs(inputs, personal)}`;
}

const COPIED_RESET_MS = 2000;

export function PartII({ inputs, personal, statuses, onChange, onReplace }: PartIIProps) {
  const [copyState, setCopyState] = useState<'idle' | 'copied' | 'manual'>('idle');
  const [copiedWithPartV, setCopiedWithPartV] = useState(true);
  const [copiedLink, setCopiedLink] = useState('');
  useEffect(() => {
    if (copyState !== 'copied') return;
    const timer = window.setTimeout(() => setCopyState('idle'), COPIED_RESET_MS);
    return () => window.clearTimeout(timer);
  }, [copyState]);
  const activePreset = PRESETS.find(
    (preset) => JSON.stringify(withPlanYear(preset.inputs, inputs.planYear)) === JSON.stringify(inputs),
  );

  const copy = async (withPartV: boolean) => {
    const link = shareUrl(inputs, withPartV ? personal : undefined);
    setCopiedLink(link);
    setCopiedWithPartV(withPartV);
    setCopyState('idle');
    try {
      await navigator.clipboard.writeText(link);
      setCopyState('copied');
    } catch {
      setCopyState('manual');
    }
  };

  return (
    <section>
      <PartHeader part="II" title="Workforce" />
      <div className="preset-menu">
        <label htmlFor="preset-select" className="field__label">
          Load an example
        </label>
        <div className="preset-menu__row">
          <select
            id="preset-select"
            value={activePreset?.id ?? ''}
            onChange={(event) => {
              const preset = PRESETS.find((candidate) => candidate.id === event.target.value);
              if (preset) onReplace(withPlanYear(preset.inputs, inputs.planYear));
            }}
          >
            <option value="">Your own numbers</option>
            {PRESETS.map((preset) => (
              <option key={preset.id} value={preset.id}>
                {preset.title}
              </option>
            ))}
          </select>
          {activePreset && <p className="field__hint">{activePreset.lesson}</p>}
        </div>
      </div>

      <Tabs.Root value={inputs.mode} onValueChange={(mode) => onChange({ mode: mode as InputMode })}>
        <Tabs.List className="tabs" aria-label="How to describe the workforce">
          <Tabs.Trigger className="tabs__trigger" value="workforce">
            Workforce
          </Tabs.Trigger>
          <Tabs.Trigger className="tabs__trigger" value="quick">
            Quick check
          </Tabs.Trigger>
        </Tabs.List>
        <Tabs.Content value="workforce">
          <CohortTable
            planYear={inputs.planYear}
            cohorts={inputs.cohorts}
            statuses={statuses}
            onChange={(cohorts) => onChange({ cohorts })}
          />
        </Tabs.Content>
        <Tabs.Content value="quick">
          <div className="field-grid">
            <Field id="quickHceAdp">
              {(control) => (
                <NumberInput
                  decimals={3}
                  suffix="%"
                  {...control}
                  value={inputs.quickHceAdp}
                  onValue={(value) => onChange({ quickHceAdp: value ?? 0 })}
                />
              )}
            </Field>
            <Field id="quickNhceAdp">
              {(control) => (
                <NumberInput
                  decimals={3}
                  suffix="%"
                  {...control}
                  value={inputs.quickNhceAdp}
                  onValue={(value) => onChange({ quickNhceAdp: value ?? 0 })}
                />
              )}
            </Field>
          </div>
        </Tabs.Content>
      </Tabs.Root>

      <div className="share">
        <CopyButton
          label="Copy share link"
          copied={copyState === 'copied' && copiedWithPartV}
          onClick={() => copy(true)}
        />
        <CopyButton
          label="Copy link without Part V"
          copied={copyState === 'copied' && !copiedWithPartV}
          onClick={() => copy(false)}
        />
        <span role="status" className={copyState === 'manual' ? undefined : 'sr-only'}>
          {copyState === 'copied'
            ? 'Link copied.'
            : copyState === 'manual'
              ? 'Could not copy. Select the link in the box.'
              : ''}
        </span>
        {copyState === 'manual' && (
          <input readOnly aria-label="Share link" value={copiedLink} onFocus={(event) => event.target.select()} />
        )}
        <p className="field__hint">
          The share link holds every part, including Part V. The link without Part V holds Parts I and II only.
        </p>
      </div>
    </section>
  );
}
