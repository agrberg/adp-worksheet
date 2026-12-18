import { Claim, Note, Opinion, Quote } from '../blocks.tsx';
import type { SectionId } from '../sections.ts';

export const DESIGN: Partial<Record<SectionId, React.ReactNode>> = {
  'safe-harbor': (
    <>
      <Quote source="irs-fix-it" at="Safe harbor">
        Under a safe harbor 401(k) plan, the employer isn’t required to perform the ADP and ACP tests, if it meets
        certain requirements.
      </Quote>
      <p>The Form prices five designs. Each design costs a percent of the pay of the NHCEs.</p>
      <ul>
        <li>
          <strong>Basic match.</strong> 100% of the first 3% of pay and 50% of the next 2%.
        </li>
        <li>
          <strong>Enhanced match.</strong> At least as much as the basic match at every rate of deferral. The Form
          prices 100% of the first 4% of pay.
        </li>
        <li>
          <strong>Nonelective.</strong> 3% of pay for every eligible employee.
        </li>
        <li>
          <strong>QACA match.</strong> 100% of the first 1% and 50% of the next 5%.
        </li>
        <li>
          <strong>QACA nonelective.</strong> 3% of pay, with two-year vesting.
        </li>
      </ul>
      <Claim source="irc-401" at="(k)(12)(B), (C)">
        The statute sets the basic match and the 3% nonelective contribution for a safe harbor plan.
      </Claim>
      <Quote source="reg-401k-3" at="(c)(3)">
        Under an enhanced matching formula, each eligible NHCE receives a matching contribution under a formula that, at
        any rate of elective contributions by the employee, provides an aggregate amount of qualified matching
        contributions at least equal to the aggregate amount of qualified matching contributions that would have been
        provided under the basic matching formula of paragraph (c)(2) of this section.
      </Quote>
      <Claim source="irc-401" at="(k)(13)(D)">
        The statute sets the match and the nonelective contribution of a QACA (qualified automatic contribution
        arrangement).
      </Claim>
      <Claim source="irc-401" at="(k)(12)(F)">
        An employer can adopt the 3% nonelective design late. The amendment must come before the 30th day before the end
        of the plan year. A later amendment must give at least 4%.
      </Claim>
      <Note>
        The required cost is for NHCEs. The toggle "also give HCEs" prices the same formula for HCEs. The calculator
        uses your deferral ratios for the match. It does not predict a change in your deferral ratios.
      </Note>
    </>
  ),

  'auto-enrollment': (
    <>
      <p>
        Automatic enrollment starts a deferral for each new employee unless the employee opts out. Participation goes
        up, so the NHCE ADP goes up.
      </p>
      <Claim source="irc-401" at="(k)(13)">
        A QACA is a safe harbor design with automatic enrollment. It has a two-year vesting rule.
      </Claim>
      <Claim source="reg-401k-2" at="(b)(2)(vi)">
        The regulation gives a longer correction period of 6 months for some plans that include an eligible automatic
        contribution arrangement (section 414(w)).
      </Claim>
      <p>The Form does not model automatic enrollment. To see the effect, raise the participation of a cohort.</p>
    </>
  ),

  'match-vs-nonelective': (
    <>
      <p>
        A match pays only an employee who defers. A nonelective contribution pays every eligible employee. The match can
        cost less when few NHCEs defer. The nonelective contribution has a fixed cost.
      </p>
      <p>The Form shows the cost of each design for your cohorts. Compare the rows in Part IV.</p>
      <Note>
        This page cites no research about how a design changes behavior. The costs in the Form are arithmetic.
      </Note>
    </>
  ),

  'acp-and-after-tax': (
    <>
      <Claim source="irc-401" at="(m)(1)">
        The ACP (actual contribution percentage) test is a second test. It applies to matching contributions and to
        employee after-tax contributions.
      </Claim>
      <p>The Form does not run the ACP test.</p>
    </>
  ),

  'critiques-and-defenses': (
    <>
      <p>People disagree about the ADP test. This section gives both sides. These are opinions, not rules.</p>
      <Opinion>
        Critique. The test punishes a plan for the choices of its rank-and-file employees. An employer cannot make an
        employee defer.
      </Opinion>
      <Opinion>
        Defense. The test gives the employer a reason to help NHCEs save. The employer can add a match, add automatic
        enrollment, or teach employees. The IRS fix-it guide says that as NHCEs save more, the rules let HCEs defer
        more.
      </Opinion>
      <Opinion>
        Critique. The refund is a bad result. The HCE gets taxed on money that the HCE saved for retirement.
      </Opinion>
      <Opinion>Defense. A safe harbor design ends the test, so an employer that wants certainty can choose it.</Opinion>
    </>
  ),
};
