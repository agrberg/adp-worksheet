import { computeRefund, TYPICAL_WITHHOLDING_RATE } from '../../engine/index.ts';
import { formatDollars } from '../../format.ts';
import { Claim, Note, Quote } from '../blocks.tsx';
import type { SectionId } from '../sections.ts';

/** Example 1 of 26 CFR 1.401(k)-2(b)(2)(viii). Two HCEs and an NHCE ADP of 3%. */
const EXAMPLE_ROWS = [
  { weight: 1, ratio: 6, payCounted: 200_000, deferralCounted: 12_000, catchUpRoom: 0 },
  { weight: 1, ratio: 7, payCounted: 128_000, deferralCounted: 8_960, catchUpRoom: 0 },
];
const EXAMPLE_REFUND = computeRefund(EXAMPLE_ROWS, 5);

export const REFUNDS: Partial<Record<SectionId, React.ReactNode>> = {
  failing: (
    <>
      <p>A plan fails when the HCE ADP is above the limit of line 6. The plan then has three ways to correct.</p>
      <Quote source="reg-401k-2" at="(b)(1)(i)">
        A cash or deferred arrangement does not fail to satisfy the requirements of section 401(k)(3) and paragraph
        (a)(1) of this section if the employer, in accordance with the terms of the plan that includes the cash or
        deferred arrangement, uses any of the following correction methods
      </Quote>
      <ul>
        <li>The plan refunds deferrals to HCEs. The refund is a corrective distribution.</li>
        <li>The employer makes a QNEC for NHCEs. This raises the NHCE ADP.</li>
        <li>The plan treats part of the excess as an after-tax contribution. See the section on recharacterization.</li>
      </ul>
      <p>The Form shows the first two in Part IV. It also shows the cost of a safe harbor design for the next year.</p>
    </>
  ),

  refunds: (
    <>
      <p>
        The refund has two steps. Step 1 finds the dollars above the ceiling ratio, starting with the HCE of the highest
        ratio. Step 2 gives the total excess to the HCEs, starting with the HCE who deferred the most dollars.
      </p>
      <h3>Example from the regulation</h3>
      <p>
        Person A defers {formatDollars(12_000)} on {formatDollars(200_000)} of pay, which is 6%. Person B defers{' '}
        {formatDollars(8_960)} on {formatDollars(128_000)}, which is 7%. The NHCE ADP is 3%, so the limit is 5%. The
        engine gives a total excess of {formatDollars(EXAMPLE_REFUND.totalExcess)}. Person A gets a refund of{' '}
        {formatDollars(EXAMPLE_REFUND.rows[0]!.refundEach)}. Person B gets a refund of{' '}
        {formatDollars(EXAMPLE_REFUND.rows[1]!.refundEach)}.
      </p>
      <Claim source="reg-401k-2" at="(b)(2)(viii) Example 1">
        The example ends with a corrective distribution of {formatDollars(3_800)} for A and {formatDollars(760)} for B.
        The total excess is {formatDollars(4_560)}.
      </Claim>
      <p>
        After the refund, the Form shows ratios of 4.10% for A and 6.41% for B. The HCE ADP is 5.26%, which is above the
        limit of 5%. The regulation example does not state these ratios. They are the Form's own arithmetic.
      </p>
      <Note>
        A refund does not make the HCE ADP meet the limit. The regulation treats the plan as corrected. The Form never
        says that the ratio after the refund meets the limit.
      </Note>
    </>
  ),

  'refund-earnings': (
    <>
      <Claim source="reg-401k-2" at="(b)(2)(iv)(A)">
        The plan distributes the excess together with the income that the excess earned. The income can be a gain or a
        loss.
      </Claim>
      <p>
        The Form asks for an earnings rate in Part II. The rate applies to each refund. A negative rate shows a loss.
        The result is an estimate. The plan recordkeeper computes the real income.
      </p>
    </>
  ),

  'refund-tax': (
    <>
      <Quote source="reg-401k-2" at="(b)(2)(vi)(A)">
        a corrective distribution of excess contributions (and allocable income) is includible in the employee's gross
        income for the employee's taxable year in which distributed.
      </Quote>
      <p>The refund does not carry the early distribution tax. The employee cannot roll it over to another plan.</p>
      <Quote source="reg-402c-2" at="(c)(3)(iii)">
        Corrective distributions of excess contributions under a qualified cash or deferred arrangement described in §
        1.401(k)-2(b)(2) and excess aggregate contributions described in § 1.401(m)-2(b)(2), together with the income
        allocable to these distributions;
      </Quote>
      <p>
        The tax illustration in Part V uses the rate that you choose. It also shows a "typical" withholding of{' '}
        {Math.round(TYPICAL_WITHHOLDING_RATE * 100)}%.
      </p>
      <Claim source="irc-3405" at="(b)">
        The code sets a withholding rate of 10 percent on a nonperiodic distribution. The individual can elect not to
        have the tax withheld.
      </Claim>
      <Note>
        The word "typical" is an inference. It comes from section 3405(b) and from the rule that a refund is not an
        eligible rollover distribution. The plan can follow another rule. Read your Form 1099-R.
      </Note>
      <Claim source="irs-1099r" at="Code 8 and P">
        The 1099-R instructions use code 8 for a corrective distribution that is taxable in the year of the
        distribution. They use code P for a distribution that is taxable in an earlier year.
      </Claim>
    </>
  ),

  'roth-refunds': (
    <>
      <Claim source="reg-401k-2" at="(b)(1)(ii)">
        A plan with both pre-tax and designated Roth deferrals can let the HCE choose which kind of money is in the
        refund.
      </Claim>
      <p>
        Pre-tax money is taxable when the plan pays it. The basis of Roth money is not taxable. The earnings on a Roth
        refund are taxable.
      </p>
      <p>
        The tax illustration takes a Roth share. With a Roth share of 100% and no earnings, the taxable amount is zero.
      </p>
    </>
  ),

  'refund-state-tax': (
    <>
      <p>
        The tax illustration takes two entries for the state: a tax rate and one box. The rate is in percent. Enter 0
        for a state with no tax on wages. For a state with graduated rates, enter your marginal rate, which is the rate
        on your next dollar.
      </p>
      <Claim source="fta-rates" at="2026 table">
        The rate table of the Federation of Tax Administrators lists, for tax year 2026, states with one flat rate,
        states with graduated rates, and states with no tax on wages.
      </Claim>
      <h3>A state that taxed the deferral when it was made</h3>
      <Claim source="pa-guide" at="1099-R box 7 code 8">
        The Pennsylvania tax guide says that a corrective distribution is taxable to the extent that it has earnings, or
        if the employer did not include the deferral in taxable pay.
      </Claim>
      <p>
        Check the box if your state already taxed the deferral when you earned it, as Pennsylvania does. The Form then
        taxes only the earnings on the refund.
      </p>
      <Claim source="pa-rate">
        Pennsylvania publishes the rate of the personal income tax in a rate table. Find your own rate on the page of
        the tax agency of your state.
      </Claim>
      <h3>A state that follows the federal rules</h3>
      <p>
        Leave the box clear for such a state. The Form taxes the same amount as the federal tax. California is an
        example.
      </p>
      <Claim source="ca-17501" at="(a)">
        California applies the federal rules for deferred compensation, unless the California code says otherwise.
      </Claim>
      <Claim source="ca-17085" at="(b)">
        California starts from the amount that is includible in federal gross income for the taxable year.
      </Claim>
      <Note>
        The two statutes do not state the year of the tax on a corrective distribution. The Form infers the rule. The
        site of the Franchise Tax Board refused the request of this project (error 403), so no page of the Board
        confirms the rule. The Form uses the rate that you enter. Ask a tax adviser.
      </Note>
    </>
  ),

  'refund-deadlines': (
    <>
      <Quote source="reg-401k-2" at="(b)(5)(i)">
        If a plan does not correct excess contributions within 2 1/2 months after the close of the plan year for which
        the excess contributions are made, the employer will be liable for a 10% excise tax on the amount of the excess
        contributions.
      </Quote>
      <p>The Form shows both dates in Part IV. Example: for a calendar plan year, the first date is March 15.</p>
      <Quote source="reg-401k-2" at="(b)(5)(ii)">
        If excess contributions are not corrected within 12 months after the close of the plan year for which they were
        made, the cash or deferred arrangement will fail
      </Quote>
      <Quote source="irc-401" at="(k)(8)(A)">
        before the close of the following plan year— (i) the amount of the excess contributions for such plan year (and
        any income allocable to such contributions through the end of such year) is distributed,
      </Quote>
      <Claim source="irc-4979" at="(a)">
        The tax of section 4979 is 10 percent of the excess contributions. The employer pays it.
      </Claim>
    </>
  ),

  'catch-up-treatment': (
    <>
      <p>
        A person who is age 50 or older can defer more than the limit. The extra deferral is a catch-up deferral. A plan
        keeps it.
      </p>
      <Quote source="reg-414v-1" at="(d)(2)(iii)">
        must retain any elective deferrals that are treated as catch-up contributions pursuant to paragraph (c) of this
        section because they exceed the ADP limit in paragraph (b)(1)(iii) of this section.
      </Quote>
      <p>
        The Form keeps these dollars in the plan. In a refund, the part that is catch-up room stays. Only the rest is
        paid out.
      </p>
      <Note>
        The plan does not recharacterize these deferrals. Recharacterization is a different method. See the next
        sections.
      </Note>
    </>
  ),

  qnec: (
    <>
      <p>
        A qualified nonelective contribution (QNEC) is an employer contribution for NHCEs. It raises the NHCE ADP, so
        the limit goes up.
      </p>
      <Quote source="irs-fix-it" at="QNEC">
        always 100% vested and subject to the same distribution restrictions as elective deferrals.
      </Quote>
      <p>
        The Form finds the smallest percent of pay, in steps of 0.01 point, that makes the plan pass. It gives the same
        percent to every eligible NHCE. An NHCE with no pay gets no dollars, so when some NHCEs have no pay the percent
        is higher, because only the NHCEs with pay move up by that percent.
      </p>
      <Claim source="reg-401k-2" at="(a)(6)(iv)">
        The regulation caps a QNEC in the test at the greater of 5% and twice the representative contribution rate. A
        uniform QNEC of q percent has a representative rate of q. The cap is then at least 2q, so the cap never limits a
        uniform QNEC.
      </Claim>
    </>
  ),

  recharacterization: (
    <>
      <Quote source="reg-401k-2" at="(b)(3)(ii)">
        Recharacterized excess contributions are includible in the employee's gross income as if such amounts were
        distributed under paragraph (b)(2) of this section.
      </Quote>
      <p>
        Recharacterization treats the excess as an after-tax employee contribution. The money stays in the plan. The
        employee pays the tax as if the plan paid the money out. The plan must allow it. The plan must also pass the ACP
        test.
      </p>
      <p>The Form does not model recharacterization.</p>
    </>
  ),
};
