import { query } from '../../config/database.js';
import type {
  ContestRow,
  ContestType,
  CreateContestInput,
  ListContestsFilters,
  PrizeType,
  UpdateContestInput,
} from './contests.types.js';
import { defaultDescription, defaultsForType } from './contests.helpers.js';

export async function listContests(filters: ListContestsFilters = {}): Promise<ContestRow[]> {
  const clauses: string[] = [];
  const params: unknown[] = [];

  if (filters.type) {
    params.push(filters.type);
    clauses.push(`type = $${params.length}`);
  }

  if (filters.isActive !== undefined) {
    params.push(filters.isActive);
    clauses.push(`is_active = $${params.length}`);
  }

  const where = clauses.length > 0 ? `WHERE ${clauses.join(' AND ')}` : '';

  const result = await query<ContestRow>(
    `SELECT * FROM contests
     ${where}
     ORDER BY type ASC, entry_fee ASC`,
    params,
  );
  return result.rows;
}

export async function findById(id: string): Promise<ContestRow | null> {
  const result = await query<ContestRow>(
    `SELECT * FROM contests WHERE id = $1 LIMIT 1`,
    [id],
  );
  return result.rows[0] ?? null;
}

export async function createContest(input: CreateContestInput): Promise<ContestRow> {
  const defaults = defaultsForType(input.type);
  const description =
    input.description?.trim() ||
    defaultDescription(input.type, input.entryFee, input.winningPrize);

  const result = await query<ContestRow>(
    `INSERT INTO contests (
      type, entry_fee, winning_prize, total_spots, winners, prize_type, is_active,
      allow_multiple_teams, description
    ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
    RETURNING *`,
    [
      input.type,
      input.entryFee,
      input.winningPrize,
      defaults.totalSpots,
      defaults.winners,
      defaults.prizeType,
      input.isActive ?? true,
      input.allowMultipleTeams ?? false,
      description,
    ],
  );
  return result.rows[0];
}

export async function updateContest(
  id: string,
  input: UpdateContestInput & {
    totalSpots?: number;
    winners?: number;
    prizeType?: PrizeType;
  },
): Promise<ContestRow | null> {
  const sets: string[] = [];
  const params: unknown[] = [];

  function set(column: string, value: unknown): void {
    params.push(value);
    sets.push(`${column} = $${params.length}`);
  }

  if (input.type !== undefined) set('type', input.type);
  if (input.entryFee !== undefined) set('entry_fee', input.entryFee);
  if (input.winningPrize !== undefined) set('winning_prize', input.winningPrize);
  if (input.description !== undefined) set('description', input.description);
  if (input.totalSpots !== undefined) set('total_spots', input.totalSpots);
  if (input.winners !== undefined) set('winners', input.winners);
  if (input.prizeType !== undefined) set('prize_type', input.prizeType);
  if (input.allowMultipleTeams !== undefined) {
    set('allow_multiple_teams', input.allowMultipleTeams);
  }

  if (sets.length === 0) {
    return findById(id);
  }

  sets.push('updated_at = NOW()');
  params.push(id);

  const result = await query<ContestRow>(
    `UPDATE contests
     SET ${sets.join(', ')}
     WHERE id = $${params.length}
     RETURNING *`,
    params,
  );
  return result.rows[0] ?? null;
}

export async function updateStatus(id: string, isActive: boolean): Promise<ContestRow | null> {
  const result = await query<ContestRow>(
    `UPDATE contests
     SET is_active = $2, updated_at = NOW()
     WHERE id = $1
     RETURNING *`,
    [id, isActive],
  );
  return result.rows[0] ?? null;
}

export type { ContestType };
