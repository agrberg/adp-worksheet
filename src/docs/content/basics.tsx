import { hceLimit } from '../../engine/index.ts';
import { LimitCurveChart } from '../../components/LimitCurveChart.tsx';
import { Claim, Note, Quote, Term } from '../blocks.tsx';
import { EXAMPLE_LINES, EXAMPLE_PRESET } from '../example.ts';
import { formatPercent } from '../../format.ts';
import type { SectionId } from '../sections.ts';

const example = (line: keyof typeof EXAMPLE_LINES) => (
  <p className="example">
    In the example "{EXAMPLE_PRESET.title}", this line is <strong>{formatPercent(EXAMPLE_LINES[line])}</strong>.
  </p>
);

export const BASICS: Partial<Record<SectionId, React.ReactNode>> = {
  overview: (
    <>
      <p>
        A 401(k) plan lets employees defer part of their pay into a retirement account. The employer is the{' '}
        <Term>plan sponsor</Term>. The tax law gives the deferral a tax break. In return, the law requires that the plan
        does not favor highly paid employees.
      </p>
      <Quote source="irs-fix-it">
        Plan sponsors must test traditional 401(k) plans each year to ensure that the contributions made by and for
        rank-and-file employees (nonhighly compensated employees (NHCE)) are proportional to contributions made for
        owners and managers (highly compensated employees (HCE)).
      </Quote>
      <p>
        The test has a name: the Actual Deferral Percentage test, or <Term>ADP test</Term>. It compares the average
        deferral of the highly compensated employees (HCEs) with the average deferral of everyone else, the nonhighly
        compensated employees (NHCEs).
      </p>
      <Quote source="irs-fix-it">As the NHCEs save more for retirement, the rules allow HCEs to defer more.</Quote>
      <Note>
        The Form is the calculator. These Instructions explain each field and each line of the Form. Each field on the
        Form links to the section here that explains it.
      </Note>
    </>
  ),

  'adp-definition': (
    <>
      <p>
        The test starts with one number for each employee. That number is the actual deferral ratio (<Term>ADR</Term>
        ). It is the deferral divided by pay.
      </p>
      <Quote source="reg-401k-2" at="(a)(3)(i)">
        If no elective contributions, qualified nonelective contributions, or qualified matching contributions are taken
        into account under this section with respect to an eligible employee for the year, the ADR of the employee is
        zero.
      </Quote>
      <p>
        The ADR of an employee who does not save is therefore 0%. That employee still counts in the average. This is the
        reason that low participation lowers the result.
      </p>
      <Quote source="reg-401k-2" at="(a)(2)(i)">
        The ADP for a group of eligible employees (either eligible HCEs or eligible NHCEs) for a plan year or applicable
        year is the average of the ADRs of the eligible employees in that group for that year. The ADP for a group of
        eligible employees is calculated to the nearest hundredth of a percentage point.
      </Quote>
      <h3>Average of ratios</h3>
      <p>
        The ADP is the average of the ratios. It is not total deferrals divided by total pay. The two numbers differ
        when pay differs.
      </p>
      <p>
        Example with invented numbers. Employee A earns $50,000 and defers $5,000. The ADR is 10%. Employee B earns
        $200,000 and defers $10,000. The ADR is 5%. The ADP of the pair is 7.5%. Total deferrals over total pay is
        $15,000 over $250,000, which is 6%.
      </p>
      <p>
        A rule for the ADR of an employee counts only part of the deferral. See the sections on the deferral limit and
        catch-up.
      </p>
    </>
  ),

  'line-1': (
    <>
      <p>
        <strong>Line 1. NHCE ADP.</strong> Enter the average ADR of all eligible NHCEs. Count each eligible NHCE who
        defers nothing as 0%.
      </p>
      <Claim source="reg-401k-2" at="(a)(2)(i)">
        The ADP of a group is the average of the ADRs of the group, rounded to the nearest hundredth of a percentage
        point.
      </Claim>
      {example('line1')}
    </>
  ),

  'line-2': (
    <>
      <p>
        <strong>Line 2.</strong> Multiply line 1 by 1.25.
      </p>
      <Claim source="reg-401k-2" at="(a)(1)(i)(A)">
        This is the first of two limits. The plan passes if the HCE ADP is not more than this number.
      </Claim>
      {example('line2')}
    </>
  ),

  'line-3': (
    <>
      <p>
        <strong>Line 3.</strong> Add 2 percentage points to line 1.
      </p>
      <Claim source="reg-401k-2" at="(a)(1)(i)(B)">
        The second limit has two parts. The HCE ADP can be at most 2 points above the NHCE ADP. Line 3 is the first
        part.
      </Claim>
      {example('line3')}
    </>
  ),

  'line-4': (
    <>
      <p>
        <strong>Line 4.</strong> Multiply line 1 by 2.
      </p>
      <Claim source="reg-401k-2" at="(a)(1)(i)(B)">
        The second part of the second limit: the HCE ADP can be at most twice the NHCE ADP.
      </Claim>
      {example('line4')}
    </>
  ),

  'line-5': (
    <>
      <p>
        <strong>Line 5.</strong> Enter the smaller of line 3 and line 4.
      </p>
      <Claim source="reg-401k-2" at="(a)(1)(i)(B)">
        Both parts of the second limit must hold. The smaller number is therefore the second limit.
      </Claim>
      {example('line5')}
    </>
  ),

  'line-6': (
    <>
      <p>
        <strong>Line 6. HCE limit.</strong> Enter the larger of line 2 and line 5. This is the highest HCE ADP that
        passes.
      </p>
      <Claim source="reg-401k-2" at="(a)(1)(i)">
        A plan passes if it meets either limit, so the larger limit applies.
      </Claim>
      {example('line6')}
    </>
  ),

  'line-7': (
    <>
      <p>
        <strong>Line 7. HCE ADP.</strong> Enter the average ADR of all eligible HCEs.
      </p>
      <Quote source="reg-401k-2" at="(a)(2)(ii)">
        Under either method, the ADP for eligible HCEs is the average of the ADRs of the eligible HCEs for the plan year
        for which the ADP test is being performed.
      </Quote>
      {example('line7')}
    </>
  ),

  'line-8': (
    <>
      <p>
        <strong>Line 8. Result.</strong> The plan passes if line 7 is no more than line 6. Otherwise, the plan fails.
      </p>
      <h3>Two cases with no result</h3>
      <p>A plan with no eligible NHCEs passes with no test.</p>
      <Quote source="reg-401k-2" at="(a)(1)(ii)">
        If, for the applicable year for determining the ADP of the NHCEs for a plan year, there are no eligible NHCEs
        (i.e., all of the eligible employees under the cash or deferred arrangement for the applicable year are HCEs),
        the arrangement is deemed to satisfy the ADP test for the plan year.
      </Quote>
      <p>A plan with a safe harbor design skips the test.</p>
      <Quote source="irs-fix-it">
        Under a safe harbor 401(k) plan, the employer isn’t required to perform the ADP and ACP tests, if it meets
        certain requirements.
      </Quote>
    </>
  ),

  'line-9': (
    <>
      <p>
        <strong>Line 9. Margin.</strong> Subtract line 7 from line 6. A positive number is the room that the HCE group
        has left. A negative number is the number of points that the HCE ADP is over the limit.
      </p>
      <p>The margin is a result of the calculator. It is not a line of the regulation.</p>
      <p className="example">
        In the example "{EXAMPLE_PRESET.title}", this line is <strong>{EXAMPLE_LINES.line9.toFixed(2)} points</strong>.
      </p>
    </>
  ),

  'limit-curve': (
    <>
      <p>Lines 2 to 6 turn the NHCE ADP into a limit for the HCE ADP. The result has three phases.</p>
      <ul>
        <li>Up to an NHCE ADP of 2%, the limit is 2 times the NHCE ADP.</li>
        <li>From 2% up to 8%, the limit is the NHCE ADP plus 2 points.</li>
        <li>Above 8%, the limit is 1.25 times the NHCE ADP.</li>
      </ul>
      <Claim source="reg-401k-2" at="(a)(1)(i)">
        The phases follow from the two limits of the regulation. The plan uses the larger limit.
      </Claim>
      <table className="doc-table">
        <caption className="sr-only">The HCE limit for sample NHCE ADPs</caption>
        <thead>
          <tr>
            <th scope="col">NHCE ADP</th>
            <th scope="col">Line 2</th>
            <th scope="col">Line 5</th>
            <th scope="col">Line 6, the limit</th>
          </tr>
        </thead>
        <tbody>
          {[1, 2, 3, 4, 6, 8, 10].map((nhce) => (
            <tr key={nhce}>
              <td className="num">{formatPercent(nhce)}</td>
              <td className="num">{formatPercent(1.25 * nhce)}</td>
              <td className="num">{formatPercent(Math.min(nhce + 2, 2 * nhce))}</td>
              <td className="num">{formatPercent(hceLimit(nhce))}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <LimitCurveChart nhceAdp={EXAMPLE_LINES.line1} hceAdp={EXAMPLE_LINES.line7} status="fail" />
      <Note>The chart marks the example "{EXAMPLE_PRESET.title}". Its HCE ADP is above the curve, so it fails.</Note>
    </>
  ),
};
