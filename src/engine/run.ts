import { adr } from './adr.ts';
import { classify, type Classification } from './classify.ts';
import { runTest, type TestResult } from './adpTest.ts';
import { limitsFor } from './years/index.ts';
import type { PlanYear, Person, RatioGroups } from './types.ts';

export interface PersonResult extends Classification {
  person: Person;
  ratio: number;
}

export interface PlanResult {
  people: PersonResult[];
  groups: RatioGroups;
  test: TestResult;
}

export function evaluatePlan(people: Person[], planYear: PlanYear): PlanResult {
  const limits = limitsFor(planYear);
  const results = people.map((person) => ({
    person,
    ...classify(person, planYear),
    ratio: adr(person.pay, person.deferral, limits),
  }));
  const groupOf = (isHce: boolean) =>
    results
      .filter((result) => result.isHce === isHce)
      .map((result) => ({ ratio: result.ratio, weight: result.person.weight }));
  const groups = { hce: groupOf(true), nhce: groupOf(false) };
  return { people: results, groups, test: runTest(groups) };
}
