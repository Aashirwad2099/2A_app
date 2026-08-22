import type pg from 'pg';
import { getPool } from '../../config/database.js';
import { AppError } from '../../shared/errors/AppError.js';
import * as walletRepository from './wallet.repository.js';
import type {
  WalletBucket,
  WalletDto,
  WalletRow,
  WalletTransactionDto,
  WithdrawalDto,
} from './wallet.types.js';

export function toWalletDto(row: WalletRow): WalletDto {
  const deposit = Number(row.deposit_balance);
  const winning = Number(row.winning_balance);
  const affiliation = Number(row.affiliation_balance);
  return {
    deposit,
    winning,
    affiliation,
    total: deposit + winning + affiliation,
    updatedAt: row.updated_at.toISOString(),
  };
}

function toTxDto(row: {
  id: string;
  amount: string;
  type: WalletTransactionDto['type'];
  wallet_type: WalletBucket;
  reference_type: string | null;
  reference_id: string | null;
  balance_after: string;
  note: string | null;
  created_at: Date;
}): WalletTransactionDto {
  return {
    id: row.id,
    amount: Number(row.amount),
    type: row.type,
    walletType: row.wallet_type,
    referenceType: row.reference_type,
    referenceId: row.reference_id,
    balanceAfter: Number(row.balance_after),
    note: row.note,
    createdAt: row.created_at.toISOString(),
  };
}

function toWithdrawalDto(row: {
  id: string;
  wallet_type: 'winning' | 'affiliation';
  amount: string;
  status: 'pending' | 'approved' | 'rejected';
  note: string | null;
  created_at: Date;
  updated_at: Date;
  processed_at: Date | null;
}): WithdrawalDto {
  return {
    id: row.id,
    walletType: row.wallet_type,
    amount: Number(row.amount),
    status: row.status,
    note: row.note,
    createdAt: row.created_at.toISOString(),
    updatedAt: row.updated_at.toISOString(),
    processedAt: row.processed_at ? row.processed_at.toISOString() : null,
  };
}

export async function getWalletOverview(userId: string): Promise<{
  wallet: WalletDto;
  transactions: WalletTransactionDto[];
}> {
  const pool = getPool();
  const wallet = await walletRepository.getWallet(pool, userId);
  const txs = await walletRepository.listTransactions(pool, userId, 20);
  return {
    wallet: toWalletDto(wallet),
    transactions: txs.map(toTxDto),
  };
}

export async function creditDeposit(input: {
  userId: string;
  amount: number;
  note?: string;
  client?: pg.PoolClient;
}): Promise<WalletDto> {
  const db = input.client ?? getPool();
  const { wallet } = await walletRepository.applyBucketChange(db, {
    userId: input.userId,
    amount: input.amount,
    type: 'credit',
    walletType: 'deposit',
    referenceType: 'admin_credit',
    note: input.note ?? 'Admin deposit credit',
  });
  return toWalletDto(wallet);
}

/** @deprecated use creditDeposit — kept name for join callers during refactor */
export async function creditWallet(input: {
  userId: string;
  amount: number;
  note?: string;
  client?: pg.PoolClient;
}): Promise<WalletDto> {
  return creditDeposit(input);
}

export async function debitDeposit(
  client: pg.PoolClient,
  input: {
    userId: string;
    amount: number;
    referenceType?: string;
    referenceId?: string;
    note?: string;
  },
): Promise<WalletDto> {
  try {
    const { wallet } = await walletRepository.applyBucketChange(client, {
      userId: input.userId,
      amount: input.amount,
      type: 'debit',
      walletType: 'deposit',
      referenceType: input.referenceType,
      referenceId: input.referenceId,
      note: input.note,
    });
    return toWalletDto(wallet);
  } catch (err) {
    if (err instanceof Error && err.message === 'INSUFFICIENT_BALANCE') {
      throw AppError.badRequest('Insufficient deposit wallet balance');
    }
    throw err;
  }
}

/** Join/refund compatibility aliases */
export async function debitWallet(
  client: pg.PoolClient,
  input: {
    userId: string;
    amount: number;
    referenceType?: string;
    referenceId?: string;
    note?: string;
  },
): Promise<WalletDto> {
  return debitDeposit(client, input);
}

export async function refundDeposit(
  client: pg.PoolClient,
  input: {
    userId: string;
    amount: number;
    referenceType?: string;
    referenceId?: string;
    note?: string;
  },
): Promise<WalletDto> {
  const { wallet } = await walletRepository.applyBucketChange(client, {
    userId: input.userId,
    amount: input.amount,
    type: 'refund',
    walletType: 'deposit',
    referenceType: input.referenceType,
    referenceId: input.referenceId,
    note: input.note,
  });
  return toWalletDto(wallet);
}

export async function refundWallet(
  client: pg.PoolClient,
  input: {
    userId: string;
    amount: number;
    referenceType?: string;
    referenceId?: string;
    note?: string;
  },
): Promise<WalletDto> {
  return refundDeposit(client, input);
}

export async function creditAffiliation(
  client: pg.PoolClient,
  input: {
    userId: string;
    amount: number;
    referenceType?: string;
    referenceId?: string;
    note?: string;
  },
): Promise<WalletDto> {
  const { wallet } = await walletRepository.applyBucketChange(client, {
    userId: input.userId,
    amount: input.amount,
    type: 'credit',
    walletType: 'affiliation',
    referenceType: input.referenceType,
    referenceId: input.referenceId,
    note: input.note,
  });
  return toWalletDto(wallet);
}

export async function creditWinning(
  client: pg.PoolClient,
  input: {
    userId: string;
    amount: number;
    referenceType?: string;
    referenceId?: string;
    note?: string;
  },
): Promise<WalletDto> {
  const { wallet } = await walletRepository.applyBucketChange(client, {
    userId: input.userId,
    amount: input.amount,
    type: 'credit',
    walletType: 'winning',
    referenceType: input.referenceType,
    referenceId: input.referenceId,
    note: input.note,
  });
  return toWalletDto(wallet);
}

export async function convertAffiliationToDeposit(
  userId: string,
  amount: number,
): Promise<WalletDto> {
  const client = await getPool().connect();
  try {
    await client.query('BEGIN');
    await walletRepository.applyBucketChange(client, {
      userId,
      amount,
      type: 'convert_out',
      walletType: 'affiliation',
      referenceType: 'affiliation_convert',
      note: 'Convert affiliation → deposit',
    });
    const { wallet } = await walletRepository.applyBucketChange(client, {
      userId,
      amount,
      type: 'convert_in',
      walletType: 'deposit',
      referenceType: 'affiliation_convert',
      note: 'Convert affiliation → deposit',
    });
    await client.query('COMMIT');
    return toWalletDto(wallet);
  } catch (err) {
    await client.query('ROLLBACK');
    if (err instanceof Error && err.message === 'INSUFFICIENT_BALANCE') {
      throw AppError.badRequest('Insufficient affiliation balance');
    }
    throw err;
  } finally {
    client.release();
  }
}

export async function requestWithdraw(
  userId: string,
  input: { amount: number; from: 'winning' | 'affiliation'; note?: string },
): Promise<{ wallet: WalletDto; withdrawal: WithdrawalDto }> {
  const client = await getPool().connect();
  try {
    await client.query('BEGIN');
    const { wallet } = await walletRepository.applyBucketChange(client, {
      userId,
      amount: input.amount,
      type: 'withdraw',
      walletType: input.from,
      referenceType: 'withdrawal_request',
      note: input.note ?? `Withdraw from ${input.from}`,
    });
    const withdrawal = await walletRepository.createWithdrawal(client, {
      userId,
      walletType: input.from,
      amount: input.amount,
      note: input.note,
    });
    await client.query('COMMIT');
    return { wallet: toWalletDto(wallet), withdrawal: toWithdrawalDto(withdrawal) };
  } catch (err) {
    await client.query('ROLLBACK');
    if (err instanceof Error && err.message === 'INSUFFICIENT_BALANCE') {
      throw AppError.badRequest(`Insufficient ${input.from} balance`);
    }
    throw err;
  } finally {
    client.release();
  }
}

export async function listMyWithdrawals(userId: string): Promise<WithdrawalDto[]> {
  const rows = await walletRepository.listWithdrawals(getPool(), { userId });
  return rows.map(toWithdrawalDto);
}

export async function listAdminWithdrawals(status?: string): Promise<WithdrawalDto[]> {
  const rows = await walletRepository.listWithdrawals(getPool(), { status });
  return rows.map(toWithdrawalDto);
}

export async function updateWithdrawalStatus(
  id: string,
  status: 'approved' | 'rejected',
  note?: string,
): Promise<WithdrawalDto> {
  const client = await getPool().connect();
  try {
    await client.query('BEGIN');
    const existing = await walletRepository.findWithdrawalById(client, id);
    if (!existing) throw AppError.notFound('Withdrawal not found');
    if (existing.status !== 'pending') {
      throw AppError.badRequest('Withdrawal already processed');
    }

    if (status === 'rejected') {
      // refund to original wallet
      await walletRepository.applyBucketChange(client, {
        userId: existing.user_id,
        amount: Number(existing.amount),
        type: 'refund',
        walletType: existing.wallet_type,
        referenceType: 'withdrawal_rejected',
        referenceId: existing.id,
        note: note ?? 'Withdrawal rejected — amount restored',
      });
    }

    const updated = await walletRepository.updateWithdrawalStatus(client, id, status, note);
    if (!updated) throw AppError.notFound('Withdrawal not found');
    await client.query('COMMIT');
    return toWithdrawalDto(updated);
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }
}
