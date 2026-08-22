import type pg from 'pg';
import type {
  WalletBucket,
  WalletRow,
  WalletTransactionRow,
  WalletTxType,
  WithdrawalRow,
} from './wallet.types.js';

type Queryable = pg.Pool | pg.PoolClient;

async function runQuery<T extends pg.QueryResultRow>(
  db: Queryable,
  text: string,
  params?: unknown[],
): Promise<pg.QueryResult<T>> {
  return db.query<T>(text, params);
}

const COLUMN: Record<WalletBucket, string> = {
  deposit: 'deposit_balance',
  winning: 'winning_balance',
  affiliation: 'affiliation_balance',
};

export async function ensureWallet(db: Queryable, userId: string): Promise<WalletRow> {
  await runQuery(
    db,
    `INSERT INTO wallets (user_id, deposit_balance, winning_balance, affiliation_balance)
     VALUES ($1, 0, 0, 0)
     ON CONFLICT (user_id) DO NOTHING`,
    [userId],
  );

  const result = await runQuery<WalletRow>(
    db,
    `SELECT * FROM wallets WHERE user_id = $1 LIMIT 1`,
    [userId],
  );
  return result.rows[0];
}

export async function lockWallet(db: Queryable, userId: string): Promise<WalletRow> {
  await ensureWallet(db, userId);
  const result = await runQuery<WalletRow>(
    db,
    `SELECT * FROM wallets WHERE user_id = $1 FOR UPDATE`,
    [userId],
  );
  return result.rows[0];
}

export async function getWallet(db: Queryable, userId: string): Promise<WalletRow> {
  return ensureWallet(db, userId);
}

export async function listTransactions(
  db: Queryable,
  userId: string,
  limit = 20,
): Promise<WalletTransactionRow[]> {
  const result = await runQuery<WalletTransactionRow>(
    db,
    `SELECT * FROM wallet_transactions
     WHERE user_id = $1
     ORDER BY created_at DESC
     LIMIT $2`,
    [userId, limit],
  );
  return result.rows;
}

function balanceOf(wallet: WalletRow, bucket: WalletBucket): number {
  return Number(wallet[COLUMN[bucket] as keyof WalletRow]);
}

export async function applyBucketChange(
  db: Queryable,
  input: {
    userId: string;
    amount: number;
    type: WalletTxType;
    walletType: WalletBucket;
    referenceType?: string | null;
    referenceId?: string | null;
    note?: string | null;
  },
): Promise<{ wallet: WalletRow; transaction: WalletTransactionRow }> {
  const wallet = await lockWallet(db, input.userId);
  const current = balanceOf(wallet, input.walletType);
  const isDebitLike = input.type === 'debit' || input.type === 'convert_out' || input.type === 'withdraw';
  const next = isDebitLike ? current - input.amount : current + input.amount;

  if (next < -0.00001) {
    throw new Error('INSUFFICIENT_BALANCE');
  }

  const column = COLUMN[input.walletType];
  const updated = await runQuery<WalletRow>(
    db,
    `UPDATE wallets
     SET ${column} = $2, updated_at = NOW()
     WHERE user_id = $1
     RETURNING *`,
    [input.userId, next],
  );

  const tx = await runQuery<WalletTransactionRow>(
    db,
    `INSERT INTO wallet_transactions (
      user_id, amount, type, wallet_type, reference_type, reference_id, balance_after, note
    ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
    RETURNING *`,
    [
      input.userId,
      input.amount,
      input.type,
      input.walletType,
      input.referenceType ?? null,
      input.referenceId ?? null,
      next,
      input.note ?? null,
    ],
  );

  return { wallet: updated.rows[0], transaction: tx.rows[0] };
}

export async function createWithdrawal(
  db: Queryable,
  input: {
    userId: string;
    walletType: 'winning' | 'affiliation';
    amount: number;
    note?: string | null;
  },
): Promise<WithdrawalRow> {
  const result = await runQuery<WithdrawalRow>(
    db,
    `INSERT INTO withdrawals (user_id, wallet_type, amount, status, note)
     VALUES ($1, $2, $3, 'pending', $4)
     RETURNING *`,
    [input.userId, input.walletType, input.amount, input.note ?? null],
  );
  return result.rows[0];
}

export async function listWithdrawals(
  db: Queryable,
  filters: { userId?: string; status?: string } = {},
): Promise<WithdrawalRow[]> {
  const clauses: string[] = [];
  const params: unknown[] = [];

  if (filters.userId) {
    params.push(filters.userId);
    clauses.push(`user_id = $${params.length}`);
  }
  if (filters.status) {
    params.push(filters.status);
    clauses.push(`status = $${params.length}`);
  }

  const where = clauses.length ? `WHERE ${clauses.join(' AND ')}` : '';
  const result = await runQuery<WithdrawalRow>(
    db,
    `SELECT * FROM withdrawals ${where} ORDER BY created_at DESC`,
    params,
  );
  return result.rows;
}

export async function updateWithdrawalStatus(
  db: Queryable,
  id: string,
  status: 'approved' | 'rejected',
  note?: string | null,
): Promise<WithdrawalRow | null> {
  const result = await runQuery<WithdrawalRow>(
    db,
    `UPDATE withdrawals
     SET status = $2,
         note = COALESCE($3, note),
         processed_at = NOW(),
         updated_at = NOW()
     WHERE id = $1 AND status = 'pending'
     RETURNING *`,
    [id, status, note ?? null],
  );
  return result.rows[0] ?? null;
}

export async function findWithdrawalById(
  db: Queryable,
  id: string,
): Promise<WithdrawalRow | null> {
  const result = await runQuery<WithdrawalRow>(
    db,
    `SELECT * FROM withdrawals WHERE id = $1 LIMIT 1`,
    [id],
  );
  return result.rows[0] ?? null;
}
