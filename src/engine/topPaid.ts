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

interface Block {
  pay: number;
  firstIndex: number;
  weight: number;
}

const groupKey = (person: Person, sourceIndex: number): number => person.group ?? -1 - sourceIndex;

/** Groups the rows that count, and orders the groups by pay in the year before the plan year, highest first. */
function rankBlocks(people: Person[], options: TopPaidOptions) {
  const blocks = new Map<number, Block>();
  people.forEach((person, sourceIndex) => {
    if (person.priorYearPay === null) return;
    const key = groupKey(person, sourceIndex);
    const block = blocks.get(key) ?? { pay: person.priorYearPay, firstIndex: sourceIndex, weight: 0 };
    block.weight += person.weight;
    blocks.set(key, block);
  });
  const employees = [...blocks.values()].reduce((sum, block) => sum + block.weight, 0);
  const ordered = [...blocks.entries()].sort(([, a], [, b]) => b.pay - a.pay || a.firstIndex - b.firstIndex);
  return { ordered, employees, size: groupSize(employees, options.rounding) };
}

export interface TopPaidSummary {
  /** The people who count: everyone with pay last year. */
  employees: number;
  /** The people in the top-paid group. */
  size: number;
  /** The lowest pay last year inside the group. `null` when the group is empty. */
  cutoffPay: number | null;
  /** True when people with the cutoff pay are split between the group and the rest. */
  splitsAtCutoff: boolean;
  /** People left out because they had no pay last year. */
  withoutPay: number;
}

export function summarizeTopPaid(people: Person[], options: TopPaidOptions): TopPaidSummary {
  const { ordered, employees, size } = rankBlocks(people, options);
  let remaining = size;
  let cutoffPay: number | null = null;
  let splitsAtCutoff = false;
  for (const [, block] of ordered) {
    if (remaining <= 1e-12) break;
    cutoffPay = block.pay;
    splitsAtCutoff = block.weight > remaining + 1e-12;
    remaining -= Math.min(block.weight, remaining);
  }
  const withoutPay = people.reduce((sum, person) => sum + (person.priorYearPay === null ? person.weight : 0), 0);
  return { employees, size, cutoffPay, splitsAtCutoff, withoutPay };
}

/**
 * Ranks groups of rows by pay in the year before the plan year, highest first. Rows of equal pay keep their input
 * order, because the regulation leaves the tie rule to the employer. A person with no pay last year performed no
 * services then, so the person is not counted or ranked (26 CFR 1.414(q)-1T A-9(a)). A cutoff inside a group takes the
 * same share of every row of the group, so the result does not depend on row order.
 */
export function assignTopPaidGroup(people: Person[], options: TopPaidOptions | null): Slot[] {
  if (!options) return people.map((person, sourceIndex) => ({ person, inTopPaidGroup: true, sourceIndex }));

  const { ordered, size } = rankBlocks(people, options);
  let remaining = size;
  const share = new Map<number, number>();
  for (const [key, block] of ordered) {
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
