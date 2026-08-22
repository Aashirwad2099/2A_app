import type { ContestDto, ContestRow } from './contests.types.js';
import { toNumber } from './contests.helpers.js';

export function toContestDto(row: ContestRow): ContestDto {
  const entryFee = toNumber(row.entry_fee);
  const winningPrize = toNumber(row.winning_prize);
  const totalPool = entryFee * row.total_spots;
  const platformRake = totalPool - winningPrize;

  return {
    id: row.id,
    type: row.type,
    entryFee,
    winningPrize,
    totalSpots: row.total_spots,
    winners: row.winners,
    prizeType: row.prize_type,
    isActive: row.is_active,
    allowMultipleTeams: Boolean(row.allow_multiple_teams),
    description: row.description,
    totalPool,
    platformRake,
    createdAt: row.created_at.toISOString(),
    updatedAt: row.updated_at.toISOString(),
  };
}
