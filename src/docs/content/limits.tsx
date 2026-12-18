import { YEAR_LIMITS } from '../../engine/index.ts';
import { formatDollars } from '../../format.ts';
import { Claim, Note, Quote } from '../blocks.tsx';
import type { SectionId } from '../sections.ts';

export const LIMITS: Partial<Record<SectionId, React.ReactNode>> = {
  'plan-year': (
    <>
      <p>
        The plan year is the year that you test. It sets the dollar limits. The IRS publishes new limits each year in a
        notice. Each row below links to the notice that states it.
      </p>
      <table className="doc-table">
        <caption className="sr-only">Dollar limits by year</caption>
        <thead>
          <tr>
            <th scope="col">Year</th>
            <th scope="col">Deferral limit</th>
            <th scope="col">Catch-up, age 50 and older</th>
            <th scope="col">Pay limit</th>
            <th scope="col">HCE pay threshold</th>
            <th scope="col">Notice</th>
          </tr>
        </thead>
        <tbody>
          {YEAR_LIMITS.map((limits) => (
            <tr key={limits.year}>
              <th scope="row">{limits.year}</th>
              <td className="num">{formatDollars(limits.electiveDeferralLimit)}</td>
              <td className="num">{formatDollars(limits.catchUpLimit)}</td>
              <td className="num">{formatDollars(limits.compensationLimit)}</td>
              <td className="num">{formatDollars(limits.hceCompThreshold)}</td>
              <td>
                <a className="citation" href={limits.source.url}>
                  {limits.source.notice}
                </a>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      <Note>
        The HCE pay threshold of a year applies to the plan year after it. For plan year 2026, the calculator uses the
        threshold in the 2025 row.
      </Note>
      <p>
        The calculator offers the plan years for which it has both the limits of the year and the limits of the year
        before it.
      </p>
    </>
  ),

  'current-vs-prior-year': (
    <>
      <p>A plan picks one of two ways to find the NHCE ADP.</p>
      <Quote source="reg-401k-2" at="(a)(2)(ii)">
        Under the prior year testing method, the applicable year for determining the ADP for the eligible NHCEs is the
        plan year immediately preceding the plan year for which the ADP test is being performed.
      </Quote>
      <Quote source="reg-401k-2" at="(a)(2)(ii)">
        Under the current year testing method, the applicable year for determining the ADP for the eligible NHCEs is the
        same plan year as the plan year for which the ADP test is being performed.
      </Quote>
      <p>The calculator uses the current year method. Prior year testing is not modeled.</p>
    </>
  ),

  'compensation-cap': (
    <>
      <Claim source="reg-401k-6">
        The pay in the ADR is the pay that the plan counts, as defined in section 414(s). The regulation points to the
        pay limit of section 401(a)(17).
      </Claim>
      <p>
        The calculator caps the pay of each person at the pay limit of the plan year. See the table in the section on
        the plan year. Pay above the limit does not count in the ADR.
      </p>
      <Note>
        The pay limit does not apply to the HCE test. A person with pay above the limit is an HCE on gross pay.
      </Note>
      <Quote source="reg-401k-6">Compensation means compensation as defined in section 414(s) and § 1.414(s)-1.</Quote>
    </>
  ),

  'deferral-limit': (
    <>
      <Quote source="irc-402" at="(g)(1)(A)">
        the elective deferrals of any individual for any taxable year shall be included in such individual’s gross
        income to the extent the amount of such deferrals for the taxable year exceeds the applicable dollar amount.
      </Quote>
      <p>The IRS indexes the dollar amount each year. See the table in the section on the plan year.</p>
      <p>
        The calculator counts deferrals only up to this limit. Dollars above it are catch-up deferrals of a person age
        50 or older, and they do not count in the ADR.
      </p>
      <Quote source="reg-414v-1" at="(d)(2)(i)">
        Elective deferrals that are treated as catch-up contributions pursuant to paragraph (c) of this section with
        respect to a section 401(k) plan because they exceed a statutory or employer-provided limit described in
        paragraph (b)(1)(i) or (ii) of this section, respectively, are subtracted from the catch-up eligible
        participant's elective deferrals for the plan year for purposes of determining the actual deferral ratio (ADR)
      </Quote>
      <Claim source="reg-401k-2" at="(a)(4)(iii)">
        The regulation counts the excess deferrals of an HCE in the ADR, even if the plan pays them back. An excess
        deferral is a deferral above the limit that is not a catch-up deferral. The calculator does not model excess
        deferrals. It caps the counted deferral at the limit for every person.
      </Claim>
    </>
  ),

  'hce-definition': (
    <>
      <p>An employee is a highly compensated employee (HCE) for one of two reasons.</p>
      <Quote source="irc-414" at="(q)(1)(A)">
        was a 5-percent owner at any time during the year or the preceding year
      </Quote>
      <Quote source="irc-414" at="(q)(1)(B)(i)">
        had compensation from the employer in excess of $80,000
      </Quote>
      <p>The second reason uses the pay of the preceding year. The IRS indexes the dollar amount.</p>
      <Quote source="irc-414" at="(q)(1)">
        The Secretary shall adjust the $80,000 amount under subparagraph (B) at the same time and in the same manner as
        under section 415(d), except that the base period shall be the calendar quarter ending September 30, 1996.
      </Quote>
      <p>
        The calculator shows the reason for each person. An employer can also elect the top-paid group. See the section
        on the top-paid group.
      </p>
    </>
  ),

  'hce-lookback': (
    <>
      <Claim source="irc-414" at="(q)(1)(B)">
        The pay test uses the pay of the preceding year, called the look-back year. A raise this year does not change
        the status of this year.
      </Claim>
      <p>
        The word in the statute is "in excess of". Pay equal to the threshold does not make an HCE. Pay of one dollar
        above the threshold does.
      </p>
      <p>
        Leave "Pay last year" blank on the Form if the pay was the same as this year. The calculator then uses the pay
        of this year.
      </p>
    </>
  ),

  owners: (
    <>
      <Quote source="irc-414" at="(q)(2)">
        An employee shall be treated as a 5-percent owner for any year if at any time during such year such employee was
        a 5-percent owner (as defined in section 416(i)(1)) of the employer.
      </Quote>
      <p>An owner is an HCE at any pay. The test covers the plan year and the year before it.</p>
    </>
  ),

  'new-hires': (
    <>
      <Claim source="irc-414" at="(q)(1)(B)">
        The pay test looks at pay from the employer in the preceding year. An employee with no pay from the employer in
        that year cannot have pay above the threshold, so the employee is an NHCE unless the employee is an owner.
      </Claim>
      <p>Check "New hire" on the Form for such an employee. The calculator then ignores the pay last year.</p>
    </>
  ),

  'top-paid-group': (
    <>
      <p>
        An employer can elect a narrower test for the pay reason. With the election, an employee with pay above the
        threshold is an HCE only if the employee is also in the top-paid group.
      </p>
      <Quote source="irc-414" at="(q)(3)">
        An employee is in the top-paid group of employees for any year if such employee is in the group consisting of
        the top 20 percent of the employees when ranked on the basis of compensation paid during such year.
      </Quote>
      <h3>Rounding and ties</h3>
      <p>The regulation leaves the rounding of the 20% count and the tie rule to the employer.</p>
      <Quote source="reg-414q-1t" at="A-3(b)">
        the employer may adopt any rounding or tie-breaking rules it desires, so long as such rules are reasonable,
        nondiscriminatory, and uniformly and consistently applied.
      </Quote>
      <p>
        The calculator rounds the count down and breaks ties by the order of the rows. These are assumptions. A real
        plan can use another reasonable rule.
      </p>
      <h3>People with no pay last year</h3>
      <Quote source="reg-414q-1t" at="A-9(a)">
        Employees who perform no services for the employer during a year are not included in making either of these
        determinations for such year.
      </Quote>
      <p>
        The election uses the group of the year before the plan year. A person with no pay in that year is not in the
        20% count and cannot be in the group. Check "New hire" on the Form for such a person.
      </p>
      <h3>A cutoff inside a cohort</h3>
      <p>
        The cutoff can fall inside one cohort. The calculator then takes the same share of every row of the cohort. The
        order of the rows does not change the result.
      </p>
      <Claim source="reg-414q-1t" at="A-9(b)(1)(i)">
        The regulation also excludes some employees from the count because of their age or service, unless the employer
        elects otherwise. The calculator counts every row.
      </Claim>
    </>
  ),
};
