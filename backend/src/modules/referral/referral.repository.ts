import type pg from 'pg';
import type { ReferralCommissionRow, ReferralRateRow } from './referral.types.js';

type Queryable = pg.Pool | pg.PoolClient;

async function runQuery<T extends pg.QueryResultRow>(
  db: Queryable,
  text: string,
  params?: unknown[],
): Promise<pg.QueryResult<T>> {
  return db.query<T>(text, params);
}

export async function findUserReferralMeta(
  db: Queryable,
  userId: string,
): Promise<{ id: string; referral_code: string; referred_by: string | null } | null> {
  const result = await runQuery<{ id: string; referral_code: string; referred_by: string | null }>(
    db,
    `SELECT id, referral_code, referred_by FROM users WHERE id = $1 LIMIT 1`,
    [userId],
  );
  return result.rows[0] ?? null;
}

export async function findUserByIdOrCode(
  db: Queryable,
  input: { userId?: string; referralCode?: string },
): Promise<{ id: string; referral_code: string } | null> {
  if (input.userId) {
    const result = await runQuery<{ id: string; referral_code: string }>(
      db,
      `SELECT id, referral_code FROM users WHERE id = $1 LIMIT 1`,
      [input.userId],
    );
    return result.rows[0] ?? null;
  }
  if (input.referralCode) {
    const result = await runQuery<{ id: string; referral_code: string }>(
      db,
      `SELECT id, referral_code FROM users WHERE referral_code = $1 LIMIT 1`,
      [input.referralCode.toUpperCase()],
    );
    return result.rows[0] ?? null;
  }
  return null;
}

export async function getActiveRateForReferrer(
  db: Queryable,
  referrerId: string,
): Promise<ReferralRateRow | null> {
  const result = await runQuery<ReferralRateRow>(
    db,
    `SELECT * FROM referral_commission_rates
     WHERE user_id = $1 AND is_active = TRUE
     LIMIT 1`,
    [referrerId],
  );
  return result.rows[0] ?? null;
}

export async function listRates(db: Queryable): Promise<ReferralRateRow[]> {
  const result = await runQuery<ReferralRateRow>(
    db,
    `SELECT * FROM referral_commission_rates ORDER BY updated_at DESC`,
  );
  return result.rows;
}

export async function upsertRate(
  db: Queryable,
  input: {
    userId: string;
    referralCode: string;
    commissionPercent: number;
    isActive?: boolean;
  },
): Promise<ReferralRateRow> {
  const result = await runQuery<ReferralRateRow>(
    db,
    `INSERT INTO referral_commission_rates (
      user_id, referral_code, commission_percent, is_active
    ) VALUES ($1, $2, $3, COALESCE($4, TRUE))
    ON CONFLICT (user_id) DO UPDATE SET
      referral_code = EXCLUDED.referral_code,
      commission_percent = EXCLUDED.commission_percent,
      is_active = COALESCE($4, referral_commission_rates.is_active),
      updated_at = NOW()
    RETURNING *`,
    [input.userId, input.referralCode, input.commissionPercent, input.isActive ?? null],
  );
  return result.rows[0];
}

export async function createPendingCommission(
  db: Queryable,
  input: {
    referrerId: string;
    referredUserId: string;
    contestEntryId: string;
    roomId: string;
    rakeAmount: number;
    commissionPercent: number;
    commissionAmount: number;
  },
): Promise<ReferralCommissionRow | null> {
  if (input.commissionAmount <= 0) return null;

  const result = await runQuery<ReferralCommissionRow>(
    db,
    `INSERT INTO referral_commissions (
      referrer_id, referred_user_id, contest_entry_id, room_id,
      rake_amount, commission_percent, commission_amount, status
    ) VALUES ($1,$2,$3,$4,$5,$6,$7,'pending')
    ON CONFLICT (contest_entry_id) DO NOTHING
    RETURNING *`,
    [
      input.referrerId,
      input.referredUserId,
      input.contestEntryId,
      input.roomId,
      input.rakeAmount,
      input.commissionPercent,
      input.commissionAmount,
    ],
  );
  return result.rows[0] ?? null;
}

export async function listPendingByRoom(
  db: Queryable,
  roomId: string,
): Promise<ReferralCommissionRow[]> {
  const result = await runQuery<ReferralCommissionRow>(
    db,
    `SELECT * FROM referral_commissions
     WHERE room_id = $1 AND status = 'pending'
     FOR UPDATE`,
    [roomId],
  );
  return result.rows;
}

export async function markCommissionPaid(
  db: Queryable,
  id: string,
): Promise<ReferralCommissionRow | null> {
  const result = await runQuery<ReferralCommissionRow>(
    db,
    `UPDATE referral_commissions
     SET status = 'paid', paid_at = NOW()
     WHERE id = $1 AND status = 'pending'
     RETURNING *`,
    [id],
  );
  return result.rows[0] ?? null;
}

export async function voidPendingForRoom(db: Queryable, roomId: string): Promise<number> {
  const result = await runQuery(
    db,
    `UPDATE referral_commissions
     SET status = 'void'
     WHERE room_id = $1 AND status = 'pending'`,
    [roomId],
  );
  return result.rowCount ?? 0;
}

export function rakePerSeat(entryFee: number, totalSpots: number, winningPrize: number): number {
  const totalPool = entryFee * totalSpots;
  const rake = totalPool - winningPrize;
  if (totalSpots <= 0) return 0;
  return Math.max(0, rake / totalSpots);
}
