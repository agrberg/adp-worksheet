import { useEffect, useMemo, useState } from 'react';
import { PartI } from './components/PartI.tsx';
import { PartII } from './components/PartII.tsx';
import { PartIV } from './components/PartIV.tsx';
import { SiteFooter } from './components/SiteFooter.tsx';
import { SiteHeader } from './components/SiteHeader.tsx';
import { Worksheet } from './components/Worksheet.tsx';
import { DEFAULT_PRESET } from './presets/index.ts';
import { normalizePlanInputs } from './state/normalize.ts';
import { decodePlanInputs } from './state/shareLink.ts';
import { loadPlanInputs, savePlanInputs } from './state/storage.ts';
import { cohortStatuses } from './state/toPeople.ts';
import type { PlanInputs } from './state/types.ts';
import { buildView } from './state/view.ts';

/** A share link wins over stored inputs, which win over the first preset. */
function initialInputs(): PlanInputs {
  return decodePlanInputs(window.location.hash) ?? loadPlanInputs() ?? DEFAULT_PRESET.inputs;
}

export function CalculatorApp() {
  const [inputs, setInputs] = useState<PlanInputs>(initialInputs);
  const view = useMemo(() => buildView(inputs), [inputs]);
  const statuses = useMemo(
    () => (view.workforce ? cohortStatuses(view.workforce, inputs.cohorts.length) : null),
    [view, inputs.cohorts.length],
  );

  useEffect(() => savePlanInputs(inputs), [inputs]);

  const change = (patch: Partial<PlanInputs>) => setInputs((current) => normalizePlanInputs({ ...current, ...patch }));

  return (
    <>
      <SiteHeader />
      <main className="page">
        <PartI inputs={inputs} onChange={change} />
        <PartII inputs={inputs} statuses={statuses} onChange={change} onReplace={setInputs} />
        <Worksheet view={view} />
        <PartIV view={view} inputs={inputs} />
      </main>
      <SiteFooter />
    </>
  );
}
