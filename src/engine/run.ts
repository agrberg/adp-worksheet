import { adr, countedAmounts, type CountedAmounts } from './adr.ts';
import { classify, type Classification } from './classify.ts';
import { runTest, type TestResult } from './adpTest.ts';
import { assignTopPaidGroup } from './topPaid.ts';
import { limitsFor } from './years/index.ts';
import type { Person, PlanYear, RatioGroups, TopPaidOptions } from './types.ts';

export interface PersonResult extends Classification {
  person: Person;
  sourceIndex: number;
  ratio: number;
  counted: CountedAmounts;
  /** Dollars that the person can still treat as catch-up this year. */
  catchUpRoom: number;
}

export interface PlanResult {
  people: PersonResult[];
  groups: RatioGroups;
  test: TestResult;
}

export interface EvaluateOptions {
  topPaidGroup?: TopPaidOptions | null;
}

export function evaluatePlan(people: Person[], planYear: PlanYear, options: EvaluateOptions = {}): PlanResult {
  const limits = limitsFor(planYear);
  const results = assignTopPaidGroup(people, options.topPaidGroup ?? null).map(
    ({ person, inTopPaidGroup, sourceIndex }): PersonResult => {
      const alreadyCatchUp = Math.max(0, person.deferral - limits.electiveDeferralLimit);
      return {
        person,
        sourceIndex,
        ...classify(person, planYear, inTopPaidGroup),
        ratio: adr(person.pay, person.deferral, limits),
        counted: countedAmounts(person.pay, person.deferral, limits),
        catchUpRoom: person.catchUpEligible ? Math.max(0, limits.catchUpLimit - alreadyCatchUp) : 0,
      };
    },
  );
  const groupOf = (isHce: boolean) =>
    results
      .filter((result) => result.isHce === isHce)
      .map((result) => ({ ratio: result.ratio, weight: result.person.weight }));
  const groups = { hce: groupOf(true), nhce: groupOf(false) };
  return { people: results, groups, test: runTest(groups) };
}
