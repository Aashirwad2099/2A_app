import type pg from 'pg';
import { getPool } from '../../config/database.js';
import { AppError } from '../../shared/errors/AppError.js';
import { walletService } from '../wallet/index.js';
import * as referralRepository from './referral.repository.js';
import type { ReferralRateDto } from './referral.types.js';

function toRateDto(row: {
  id: string;
  user_id: string;
  referral_code: string;
  commission_percent: string;
  is_active: boolean;
  updated_at: Date;
}): ReferralRateDto {
  return {
    id: row.id,
    userId: row.user_id,
    referralCode: row.referral_code,
    commissionPercent: Number(row.commission_percent),
    isActive: row.is_active,
    updatedAt: row.updated_at.toISOString(),
  };
}

export async function listRates(): Promise<ReferralRateDto[]> {
  const rows = await referralRepository.listRates(getPool());
  return rows.map(toRateDto);
}

export async function upsertRate(input: {
  userId?: string;
  referralCode?: string;
  commissionPercent: number;
  isActive?: boolean;
}): Promise<ReferralRateDto> {
  const user = await referralRepository.findUserByIdOrCode(getPool(), {
    userId: input.userId,
    referralCode: input.referralCode,
  });
  if (!user) throw AppError.notFound('Referrer user not found');

  const row = await referralRepository.upsertRate(getPool(), {
    userId: user.id,
    referralCode: user.referral_code,
    commissionPercent: input.commissionPercent,
    isActive: input.isActive,
  });
  return toRateDto(row);
}

/** Create pending commission for an entry if joiner was referred and rate > 0 */
export async function createPendingForEntry(
  client: pg.PoolClient,
  input: {
    referredUserId: string;
    contestEntryId: string;
    roomId: string;
    entryFee: number;
    totalSpots: number;
    winningPrize: number;
  },
): Promise<void> {
  const user = await referralRepository.findUserReferralMeta(client, input.referredUserId);
  if (!user?.referred_by) return;

  const rate = await referralRepository.getActiveRateForReferrer(client, user.referred_by);
  if (!rate) return;

  const percent = Number(rate.commission_percent);
  if (percent <= 0) return;

  const rake = referralRepository.rakePerSeat(
    input.entryFee,
    input.totalSpots,
    input.winningPrize,
  );
  const commissionAmount = Number(((rake * percent) / 100).toFixed(2));
  if (commissionAmount <= 0) return;

  await referralRepository.createPendingCommission(client, {
    referrerId: user.referred_by,
    referredUserId: input.referredUserId,
    contestEntryId: input.contestEntryId,
    roomId: input.roomId,
    rakeAmount: Number(rake.toFixed(2)),
    commissionPercent: percent,
    commissionAmount,
  });
}

export async function payPendingForRoom(client: pg.PoolClient, roomId: string): Promise<number> {
  const pending = await referralRepository.listPendingByRoom(client, roomId);
  let paid = 0;

  for (const row of pending) {
    const amount = Number(row.commission_amount);
    if (amount <= 0) {
      await referralRepository.markCommissionPaid(client, row.id);
      continue;
    }

    await walletService.creditAffiliation(client, {
      userId: row.referrer_id,
      amount,
      referenceType: 'referral_commission',
      referenceId: row.id,
      note: `Referral commission for entry ${row.contest_entry_id}`,
    });

    const updated = await referralRepository.markCommissionPaid(client, row.id);
    if (updated) paid += 1;
  }

  return paid;
}

export async function voidPendingForRoom(client: pg.PoolClient, roomId: string): Promise<number> {
  return referralRepository.voidPendingForRoom(client, roomId);
}
