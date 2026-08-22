import type { ContestRoomDto, ContestRoomRow } from './join.types.js';

export function toRoomDto(row: ContestRoomRow): ContestRoomDto {
  return {
    id: row.id,
    contestId: row.contest_id,
    matchId: Number(row.match_id),
    type: row.type,
    entryFee: Number(row.entry_fee),
    winningPrize: Number(row.winning_prize),
    totalSpots: row.total_spots,
    filledSpots: row.filled_spots,
    prizeType: row.prize_type,
    status: row.status,
    createdAt: row.created_at.toISOString(),
  };
}
