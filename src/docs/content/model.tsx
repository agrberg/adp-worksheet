import { EXAMPLE_ANALYSIS, EXAMPLE_PRESET } from '../example.ts';
import { formatPercent } from '../../format.ts';
import { Claim, Note } from '../blocks.tsx';
import { NOTICES } from '../sources.ts';
import type { SectionId } from '../sections.ts';

const notice = (year: number) => NOTICES.find((entry) => entry.year === year)!;

export const MODEL: Partial<Record<SectionId, React.ReactNode>> = {
  cohorts: (
    <>
      <p>
        A cohort is a group of employees who have the same pay, the same status, and the same deferral. You enter one
        row for each cohort. A row with a headcount of 40 stands for 40 people who are all alike.
      </p>
      <p>
        The calculator counts every person in a cohort on its own. It does not average the pay of a cohort with the pay
        of another cohort.
      </p>
      <Note>Use few rows. Four to eight rows are enough to show the shape of a plan.</Note>
    </>
  ),

  participation: (
    <>
      <p>
        Participation is the share of a cohort that defers. The rest of the cohort defers nothing. The calculator splits
        a row with a participation below 100% into two parts. One part has the deferral. The other part has a deferral
        of zero.
      </p>
      <p>
        A person who is eligible and defers nothing has an ADR of zero. The person still counts in the group average.
        This is the reason that low participation lowers the ADP.
      </p>
      <Claim source="reg-401k-2" at="(a)(3)(i)">
        The regulation sets the ADR of an eligible employee with no contributions to zero.
      </Claim>
    </>
  ),

  'worked-examples': (
    <>
      <p>
        The example "{EXAMPLE_PRESET.title}" has an NHCE ADP of {formatPercent(EXAMPLE_ANALYSIS.test!.lines!.line1)} and
        an HCE ADP of {formatPercent(EXAMPLE_ANALYSIS.test!.hceAdp)}. The status is "{EXAMPLE_ANALYSIS.status}". The
        numbers come from the same engine as the Form, so they match what you see there.
      </p>
      <p>
        The Form has eight presets. Each preset teaches one lesson, for example the effect of low participation or the
        effect of the top-paid election. Choose a preset at the top of the Form.
      </p>
      <p>All figures in the presets are invented.</p>
    </>
  ),

  'model-limits': (
    <>
      <p>The calculator is a model. It does not model these items.</p>
      <ul>
        <li>Prior-year testing.</li>
        <li>Plans with more than one group of employees that test as one group, and plan mergers.</li>
        <li>Employees who the plan excludes by age or service, and employees who the top-paid count excludes.</li>
        <li>The higher catch-up limit for people who are age 60 to 63.</li>
        <li>Long-term part-time employees.</li>
        <li>Excess deferrals above the deferral limit.</li>
        <li>Pay that the plan defines in a special way.</li>
        <li>Family aggregation of owners.</li>
        <li>After-tax employee contributions and the ACP test.</li>
        <li>Allocable earnings on a QNEC.</li>
        <li>State rules, other than the three states in the tax illustration.</li>
      </ul>
      <p>
        People who are 60, 61, 62, or 63 can make a higher catch-up contribution. The IRS set it to $11,250 for 2026 in{' '}
        <a className="citation" href={notice(2026).url}>
          {notice(2026).notice}
        </a>{' '}
        and $11,750 for 2027 in{' '}
        <a className="citation" href={notice(2027).url}>
          {notice(2027).notice}
        </a>
        . The Form has no age input. It uses the amount for age 50 and older, so the catch-up that stays in a refund can
        be too low for these people.
      </p>
      <Claim source="irc-401" at="(k)(15)(B)">
        The statute lets an employer leave out employees who are eligible only because of the long-term part-time rule
        when it runs the ADP test. The Form counts every row.
      </Claim>
      <p>If your plan has one of these items, ask the plan administrator. The Form gives an estimate, not a result.</p>
    </>
  ),

  'personal-section': (
    <>
      <p>
        Part V of the Form shows the status of one person. You enter your own pay, deferral, and tax rates. The
        calculator adds a row named "You" to the workforce.
      </p>
      <p>
        These values stay in your browser. The calculator puts them in a link only when you copy the share link, so you
        can fill in the Form for someone else and send it. The link without Part V leaves them out. The calculator does
        not send them anywhere. Choose "Clear my data" to remove them.
      </p>
      <p>
        The switch "Include me" decides if the row "You" counts in the group average. With the switch off, the result of
        the workforce does not change.
      </p>
    </>
  ),
};
