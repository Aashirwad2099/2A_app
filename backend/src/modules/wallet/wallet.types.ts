export type WalletBucket = 'deposit' | 'winning' | 'affiliation';
export type WalletTxType =
  | 'credit'
  | 'debit'
  | 'refund'
  | 'convert_out'
  | 'convert_in'
  | 'withdraw';

export interface WalletRow {
  user_id: string;
  deposit_balance: string;
  winning_balance: string;
  affiliation_balance: string;
  updated_at: Date;
}

export interface WalletTransactionRow {
  id: string;
  user_id: string;
  amount: string;
  type: WalletTxType;
  wallet_type: WalletBucket;
  reference_type: string | null;
  reference_id: string | null;
  balance_after: string;
  note: string | null;
  created_at: Date;
}

export interface WalletDto {
  deposit: number;
  winning: number;
  affiliation: number;
  total: number;
  updatedAt: string;
}

export interface WalletTransactionDto {
  id: string;
  amount: number;
  type: WalletTxType;
  walletType: WalletBucket;
  referenceType: string | null;
  referenceId: string | null;
  balanceAfter: number;
  note: string | null;
  createdAt: string;
}

export interface WithdrawalRow {
  id: string;
  user_id: string;
  wallet_type: 'winning' | 'affiliation';
  amount: string;
  status: 'pending' | 'approved' | 'rejected';
  note: string | null;
  created_at: Date;
  updated_at: Date;
  processed_at: Date | null;
}

export interface WithdrawalDto {
  id: string;
  walletType: 'winning' | 'affiliation';
  amount: number;
  status: 'pending' | 'approved' | 'rejected';
  note: string | null;
  createdAt: string;
  updatedAt: string;
  processedAt: string | null;
}
