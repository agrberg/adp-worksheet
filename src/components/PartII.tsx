import { useState } from 'react';
import { Tabs } from 'radix-ui';
import { PRESETS } from '../presets/index.ts';
import { encodePlanInputs } from '../state/shareLink.ts';
import type { CohortStatus } from '../state/toPeople.ts';
import type { InputMode, PlanInputs } from '../state/types.ts';
import { CohortTable } from './CohortTable.tsx';
import { Field } from './Field.tsx';
import { NumberInput } from './NumberInput.tsx';
import { PartHeader } from './PartHeader.tsx';

interface PartIIProps {
  inputs: PlanInputs;
  statuses: CohortStatus[] | null;
  onChange: (patch: Partial<PlanInputs>) => void;
  onReplace: (inputs: PlanInputs) => void;
}

function shareUrl(inputs: PlanInputs): string {
  return `${window.location.origin}${window.location.pathname}#${encodePlanInputs(inputs)}`;
}

export function PartII({ inputs, statuses, onChange, onReplace }: PartIIProps) {
  const [copyState, setCopyState] = useState<'idle' | 'copied' | 'manual'>('idle');
  const activePreset = PRESETS.find((preset) => JSON.stringify(preset.inputs) === JSON.stringify(inputs));

  const copy = async () => {
    setCopyState('idle');
    try {
      await navigator.clipboard.writeText(shareUrl(inputs));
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
        <select
          id="preset-select"
          value={activePreset?.id ?? ''}
          onChange={(event) => {
            const preset = PRESETS.find((candidate) => candidate.id === event.target.value);
            if (preset) onReplace(preset.inputs);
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
          <CohortTable cohorts={inputs.cohorts} statuses={statuses} onChange={(cohorts) => onChange({ cohorts })} />
        </Tabs.Content>
        <Tabs.Content value="quick">
          <div className="field-grid">
            <Field id="quickHceAdp">
              {(control) => (
                <NumberInput
                  {...control}
                  value={inputs.quickHceAdp}
                  onValue={(value) => onChange({ quickHceAdp: value ?? 0 })}
                />
              )}
            </Field>
            <Field id="quickNhceAdp">
              {(control) => (
                <NumberInput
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
        <button type="button" className="button" onClick={copy}>
          Copy share link
        </button>
        <span role="status">
          {copyState === 'copied'
            ? 'Link copied.'
            : copyState === 'manual'
              ? 'Could not copy. Select the link in the box.'
              : ''}
        </span>
        {copyState === 'manual' && (
          <input readOnly aria-label="Share link" value={shareUrl(inputs)} onFocus={(event) => event.target.select()} />
        )}
        <p className="field__hint">The link holds Parts I and II only. It never holds Part V.</p>
      </div>
    </section>
  );
}
