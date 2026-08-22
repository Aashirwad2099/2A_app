export type RegistrationStep = 'credentials' | 'username' | 'otp_pending' | 'completed';

export type PasswordResetStep = 'otp_pending' | 'verified' | 'completed';

export interface UserRow {
  id: string;
  email: string;
  username: string;
  password_hash: string;
  referral_code: string;
  referred_by: string | null;
  email_verified: boolean;
  phone: string | null;
  phone_verified: boolean;
  role: 'user' | 'admin';
  status: 'active' | 'suspended' | 'deleted';
  created_at: Date;
  updated_at: Date;
}

export interface RegistrationSessionRow {
  id: string;
  token: string;
  email: string;
  password_hash: string;
  referral_code: string | null;
  referred_by: string | null;
  username: string | null;
  otp_hash: string | null;
  otp_expires_at: Date | null;
  otp_attempts: number;
  step: RegistrationStep;
  created_at: Date;
  updated_at: Date;
  expires_at: Date;
}

export interface PasswordResetSessionRow {
  id: string;
  token: string;
  user_id: string;
  email: string;
  otp_hash: string | null;
  otp_expires_at: Date | null;
  otp_attempts: number;
  step: PasswordResetStep;
  created_at: Date;
  updated_at: Date;
  expires_at: Date;
}

export interface PublicUser {
  id: string;
  email: string;
  username: string;
  referralCode: string;
  emailVerified: boolean;
  phoneVerified: boolean;
  role: string;
  createdAt: Date;
}
