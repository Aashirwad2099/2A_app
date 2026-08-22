import type { ContestDefaults, ContestType } from './contests.types.js';

const CONTEST_DEFAULTS: Record<ContestType, ContestDefaults> = {
  H2H: { totalSpots: 2, winners: 1, prizeType: 'guaranteed' },
  H3H: { totalSpots: 3, winners: 1, prizeType: 'flexible' },
  H4H: { totalSpots: 4, winners: 1, prizeType: 'flexible' },
};

export function defaultsForType(type: ContestType): ContestDefaults {
  return CONTEST_DEFAULTS[type];
}

export function defaultDescription(
  type: ContestType,
  entryFee: number,
  winningPrize: number,
): string {
  return `${type} contest — entry ₹${entryFee}, prize ₹${winningPrize}`;
}

export function toNumber(value: string | number): number {
  return typeof value === 'number' ? value : Number(value);
}
