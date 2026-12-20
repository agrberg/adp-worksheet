import { useEffect, useMemo, useRef, useState } from 'react';
import { PartI } from './components/PartI.tsx';
import { PartII } from './components/PartII.tsx';
import { PartIV } from './components/PartIV.tsx';
import { PartV } from './components/PartV.tsx';
import { SiteFooter } from './components/SiteFooter.tsx';
import { SiteHeader } from './components/SiteHeader.tsx';
import { Worksheet } from './components/Worksheet.tsx';
import { DEFAULT_PRESET } from './presets/index.ts';
import { withPlanYear } from './state/deferralDefault.ts';
import { normalizePlanInputs } from './state/normalize.ts';
import { decodePersonalInputs, decodePlanInputs } from './state/shareLink.ts';
import { canStore, clearPlanInputs, loadPlanInputs, savePlanInputs } from './state/storage.ts';
import {
  clearPersonalInputs,
  defaultPersonalInputs,
  loadPersonalInputs,
  savePersonalInputs,
  withMe,
  type PersonalInputs,
} from './state/personal.ts';
import { cohortStatuses, topPaidSummary } from './state/toPeople.ts';
import type { PlanInputs } from './state/types.ts';
import { buildView } from './state/view.ts';
import { evaluateYou } from './state/you.ts';

/** A share link wins over stored inputs, which win over the first preset. A link without Part V keeps the stored Part V. */
function startingPoint(): { inputs: PlanInputs; personal: PersonalInputs | null; ignoredLink: boolean } {
  const hash = window.location.hash;
  const linked = decodePlanInputs(hash);
  return {
    inputs: linked ?? loadPlanInputs() ?? DEFAULT_PRESET.inputs,
    personal: linked ? decodePersonalInputs(hash) : null,
    ignoredLink: linked === null && hash.includes('='),
  };
}

function dropShareLink() {
  if (window.location.hash) window.history.replaceState(null, '', window.location.pathname + window.location.search);
}

export function CalculatorApp() {
  const [start] = useState(startingPoint);
  const [inputs, setInputs] = useState<PlanInputs>(start.inputs);
  const untouched = useRef(start.inputs);
  const [personal, setPersonal] = useState<PersonalInputs>(() => start.personal ?? loadPersonalInputs());
  const untouchedPersonal = useRef(personal);
  const [storageWorks] = useState(canStore);
  const withYou = useMemo(() => withMe(inputs, personal), [inputs, personal]);
  const view = useMemo(() => buildView(withYou), [withYou]);
  const topPaid = useMemo(() => topPaidSummary(withYou), [withYou]);
  const you = useMemo(() => evaluateYou(inputs, personal), [inputs, personal]);
  const statuses = useMemo(
    () => (view.workforce ? cohortStatuses(view.workforce, inputs.cohorts.length) : null),
    [view, inputs.cohorts.length],
  );

  // Opening a link or loading the saved plan is not an edit, so it does not overwrite what the browser stored.
  // The first edit to either part saves both, because it also drops the link that carried the other part.
  useEffect(() => {
    if (inputs === untouched.current && personal === untouchedPersonal.current) return;
    savePlanInputs(inputs);
    if (JSON.stringify(personal) === JSON.stringify(defaultPersonalInputs())) clearPersonalInputs();
    else savePersonalInputs(personal);
    dropShareLink();
  }, [inputs, personal]);

  const change = (patch: Partial<PlanInputs>) =>
    setInputs((current) => {
      const base =
        patch.planYear && patch.planYear !== current.planYear ? withPlanYear(current, patch.planYear) : current;
      return normalizePlanInputs({ ...base, ...patch });
    });

  return (
    <>
      <SiteHeader />
      <main className="page">
        {!storageWorks && (
          <p role="status" className="notice">
            Your browser blocks site storage, so your changes will be lost when you reload this page.
          </p>
        )}
        {start.ignoredLink && (
          <p role="status" className="notice">
            The link in the address bar is not a share link that this version reads, so the Form loaded your saved plan
            or the first example.
          </p>
        )}
        <PartI inputs={inputs} topPaid={topPaid} onChange={change} />
        <PartII inputs={inputs} personal={personal} statuses={statuses} onChange={change} onReplace={setInputs} />
        <Worksheet view={view} />
        <PartIV view={view} inputs={withYou} />
        <PartV
          personal={personal}
          you={you}
          onChange={(patch) => setPersonal((current) => ({ ...current, ...patch }))}
          onClear={() => {
            clearPlanInputs();
            clearPersonalInputs();
            dropShareLink();
            untouched.current = DEFAULT_PRESET.inputs;
            setInputs(DEFAULT_PRESET.inputs);
            const fresh = defaultPersonalInputs();
            untouchedPersonal.current = fresh;
            setPersonal(fresh);
          }}
        />
      </main>
      <SiteFooter />
    </>
  );
}
