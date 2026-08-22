export type ReferralCommissionStatus = 'pending' | 'paid' | 'void';

export interface ReferralRateRow {
  id: string;
  user_id: string;
  referral_code: string;
  commission_percent: string;
  is_active: boolean;
  created_at: Date;
  updated_at: Date;
}

export interface ReferralCommissionRow {
  id: string;
  referrer_id: string;
  referred_user_id: string;
  contest_entry_id: string;
  room_id: string;
  rake_amount: string;
  commission_percent: string;
  commission_amount: string;
  status: ReferralCommissionStatus;
  created_at: Date;
  paid_at: Date | null;
}

export interface ReferralRateDto {
  id: string;
  userId: string;
  referralCode: string;
  commissionPercent: number;
  isActive: boolean;
  updatedAt: string;
}
