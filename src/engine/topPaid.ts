import type { Person, TopPaidOptions } from './types.ts';

export interface Slot {
  person: Person;
  inTopPaidGroup: boolean;
  /** The index of the input row that this slot came from. */
  sourceIndex: number;
}

const TOP_PAID_SHARE = 0.2;

function groupSize(employees: number, rounding: TopPaidOptions['rounding']): number {
  const exact = employees * TOP_PAID_SHARE;
  if (rounding === 'down') return Math.floor(exact + 1e-9);
  if (rounding === 'up') return Math.ceil(exact - 1e-9);
  return Math.round(exact);
}

/**
 * Ranks groups of rows by pay in the year before the plan year, highest first. Rows of equal pay keep their input
 * order, because the regulation leaves the tie rule to the employer. A person with no pay last year performed no
 * services then, so the person is not counted or ranked (26 CFR 1.414(q)-1T A-9(a)). A cutoff inside a group takes the
 * same share of every row of the group, so the result does not depend on row order.
 */
export function assignTopPaidGroup(people: Person[], options: TopPaidOptions | null): Slot[] {
  if (!options) return people.map((person, sourceIndex) => ({ person, inTopPaidGroup: true, sourceIndex }));

  const groupKey = (person: Person, sourceIndex: number): number => person.group ?? -1 - sourceIndex;
  const blocks = new Map<number, { pay: number; firstIndex: number; weight: number }>();
  people.forEach((person, sourceIndex) => {
    if (person.priorYearPay === null) return;
    const key = groupKey(person, sourceIndex);
    const block = blocks.get(key) ?? { pay: person.priorYearPay, firstIndex: sourceIndex, weight: 0 };
    block.weight += person.weight;
    blocks.set(key, block);
  });

  const employees = [...blocks.values()].reduce((sum, block) => sum + block.weight, 0);
  let remaining = groupSize(employees, options.rounding);
  const share = new Map<number, number>();
  for (const [key, block] of [...blocks.entries()].sort(
    ([, a], [, b]) => b.pay - a.pay || a.firstIndex - b.firstIndex,
  )) {
    const taken = Math.min(block.weight, Math.max(remaining, 0));
    share.set(key, block.weight > 0 ? taken / block.weight : 0);
    remaining -= taken;
  }

  return people.flatMap((person, sourceIndex): Slot[] => {
    const fraction = share.get(groupKey(person, sourceIndex)) ?? 0;
    if (fraction >= 1 - 1e-12) return [{ person, inTopPaidGroup: true, sourceIndex }];
    if (fraction <= 1e-12) return [{ person, inTopPaidGroup: false, sourceIndex }];
    return [
      { person: { ...person, weight: person.weight * fraction }, inTopPaidGroup: true, sourceIndex },
      { person: { ...person, weight: person.weight * (1 - fraction) }, inTopPaidGroup: false, sourceIndex },
    ];
  });
}
