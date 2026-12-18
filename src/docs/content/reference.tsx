import { NOTICES, SOURCES } from '../sources.ts';
import type { SectionId } from '../sections.ts';

const GLOSSARY: ReadonlyArray<readonly [string, string]> = [
  ['ACP', 'Actual contribution percentage. The second test. It applies to matching and after-tax contributions.'],
  ['ADP', 'Actual deferral percentage. The average of the ADRs of a group.'],
  ['ADR', 'Actual deferral ratio. The deferrals of one person, divided by the pay of that person.'],
  ['Catch-up deferral', 'A deferral above the yearly limit by a person who is age 50 or older.'],
  ['Cohort', 'A group of employees with the same pay, status, and deferral. One row of the Form.'],
  ['HCE', 'Highly compensated employee. An owner, or a person with pay above the threshold in the look-back year.'],
  ['NHCE', 'Nonhighly compensated employee. An employee who is not an HCE.'],
  ['QACA', 'Qualified automatic contribution arrangement. A safe harbor design with automatic enrollment.'],
  ['QNEC', 'Qualified nonelective contribution. An employer contribution for NHCEs that counts in the test.'],
  ['Safe harbor', 'A plan design that is exempt from the ADP test.'],
  ['Top-paid group', 'The 20% of employees with the highest pay. An employer can limit the HCE group to this group.'],
];

export const REFERENCE: Partial<Record<SectionId, React.ReactNode>> = {
  glossary: (
    <dl className="glossary">
      {GLOSSARY.map(([term, meaning]) => (
        <div key={term}>
          <dt>{term}</dt>
          <dd>{meaning}</dd>
        </div>
      ))}
    </dl>
  ),

  sources: (
    <>
      <p>Every source is a public page. Each rule in these instructions links to one of them.</p>
      <ul className="source-list">
        {Object.values(SOURCES).map((source) => (
          <li key={source.url}>
            <a href={source.url}>{source.title}</a>
          </li>
        ))}
      </ul>
      <h3>Yearly limits</h3>
      <ul className="source-list">
        {NOTICES.map((notice) => (
          <li key={notice.year}>
            {notice.year}: <a href={notice.url}>{notice.notice}</a>
          </li>
        ))}
      </ul>
    </>
  ),

  disclaimer: (
    <>
      <p>This site is not an IRS form. It is not tax advice, legal advice, or plan administration.</p>
      <p>
        The calculator is a model. It uses simple rules and the figures that you enter. A plan administrator must run
        the real test with the real plan document.
      </p>
      <p>All math runs in your browser. The site does not send your figures anywhere.</p>
    </>
  ),
};
