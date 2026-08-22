import { query } from '../../config/database.js';
import type {
  PasswordResetSessionRow,
  RegistrationSessionRow,
  RegistrationStep,
  UserRow,
} from './auth.types.js';

export async function findUserByEmail(email: string): Promise<UserRow | null> {
  const result = await query<UserRow>(
    `SELECT * FROM users WHERE LOWER(email) = LOWER($1) LIMIT 1`,
    [email],
  );
  return result.rows[0] ?? null;
}

export async function findUserByUsername(username: string): Promise<UserRow | null> {
  const result = await query<UserRow>(
    `SELECT * FROM users WHERE LOWER(username) = LOWER($1) LIMIT 1`,
    [username],
  );
  return result.rows[0] ?? null;
}

export async function findUserByReferralCode(code: string): Promise<UserRow | null> {
  const result = await query<UserRow>(
    `SELECT * FROM users WHERE UPPER(referral_code) = UPPER($1) LIMIT 1`,
    [code],
  );
  return result.rows[0] ?? null;
}

export async function createUser(input: {
  email: string;
  username: string;
  passwordHash: string;
  referralCode: string;
  referredBy: string | null;
}): Promise<UserRow> {
  const result = await query<UserRow>(
    `INSERT INTO users (
      email, username, password_hash, referral_code, referred_by, email_verified, role, status
    ) VALUES ($1, $2, $3, $4, $5, TRUE, 'user', 'active')
    RETURNING *`,
    [input.email, input.username, input.passwordHash, input.referralCode, input.referredBy],
  );
  return result.rows[0];
}

export async function findActiveRegistrationByEmail(
  email: string,
): Promise<RegistrationSessionRow | null> {
  const result = await query<RegistrationSessionRow>(
    `SELECT * FROM registration_sessions
     WHERE LOWER(email) = LOWER($1)
       AND step <> 'completed'
       AND expires_at > NOW()
     ORDER BY created_at DESC
     LIMIT 1`,
    [email],
  );
  return result.rows[0] ?? null;
}

export async function findRegistrationByToken(
  token: string,
): Promise<RegistrationSessionRow | null> {
  const result = await query<RegistrationSessionRow>(
    `SELECT * FROM registration_sessions
     WHERE token = $1
       AND step <> 'completed'
       AND expires_at > NOW()
     LIMIT 1`,
    [token],
  );
  return result.rows[0] ?? null;
}

export async function createRegistrationSession(input: {
  email: string;
  passwordHash: string;
  referralCode: string | null;
  referredBy: string | null;
}): Promise<RegistrationSessionRow> {
  await query(
    `DELETE FROM registration_sessions
     WHERE LOWER(email) = LOWER($1) AND step <> 'completed'`,
    [input.email],
  );

  const result = await query<RegistrationSessionRow>(
    `INSERT INTO registration_sessions (
      email, password_hash, referral_code, referred_by, step
    ) VALUES ($1, $2, $3, $4, 'credentials')
    RETURNING *`,
    [input.email, input.passwordHash, input.referralCode, input.referredBy],
  );
  return result.rows[0];
}

export async function isUsernameTaken(
  username: string,
  excludeSessionId?: string,
): Promise<boolean> {
  const user = await findUserByUsername(username);
  if (user) return true;

  const result = await query(
    `SELECT 1 FROM registration_sessions
     WHERE LOWER(username) = LOWER($1)
       AND step IN ('username', 'otp_pending')
       AND expires_at > NOW()
       AND ($2::uuid IS NULL OR id <> $2)
     LIMIT 1`,
    [username, excludeSessionId ?? null],
  );
  return (result.rowCount ?? 0) > 0;
}

export async function setRegistrationUsername(
  sessionId: string,
  username: string,
): Promise<RegistrationSessionRow> {
  const result = await query<RegistrationSessionRow>(
    `UPDATE registration_sessions
     SET username = $2,
         step = 'username',
         updated_at = NOW()
     WHERE id = $1
     RETURNING *`,
    [sessionId, username],
  );
  return result.rows[0];
}

export async function setRegistrationOtp(
  sessionId: string,
  otpHash: string,
  expiresAt: Date,
): Promise<RegistrationSessionRow> {
  const result = await query<RegistrationSessionRow>(
    `UPDATE registration_sessions
     SET otp_hash = $2,
         otp_expires_at = $3,
         otp_attempts = 0,
         step = 'otp_pending',
         updated_at = NOW()
     WHERE id = $1
     RETURNING *`,
    [sessionId, otpHash, expiresAt],
  );
  return result.rows[0];
}

export async function incrementOtpAttempts(sessionId: string): Promise<number> {
  const result = await query<{ otp_attempts: number }>(
    `UPDATE registration_sessions
     SET otp_attempts = otp_attempts + 1, updated_at = NOW()
     WHERE id = $1
     RETURNING otp_attempts`,
    [sessionId],
  );
  return result.rows[0].otp_attempts;
}

export async function completeRegistrationSession(sessionId: string): Promise<void> {
  await query(
    `UPDATE registration_sessions
     SET step = 'completed', updated_at = NOW()
     WHERE id = $1`,
    [sessionId],
  );
}

export async function updateRegistrationStep(
  sessionId: string,
  step: RegistrationStep,
): Promise<void> {
  await query(
    `UPDATE registration_sessions SET step = $2, updated_at = NOW() WHERE id = $1`,
    [sessionId, step],
  );
}

export async function updateUserPassword(userId: string, passwordHash: string): Promise<void> {
  await query(
    `UPDATE users
     SET password_hash = $2, updated_at = NOW()
     WHERE id = $1`,
    [userId, passwordHash],
  );
}

export async function findPasswordResetByToken(
  token: string,
): Promise<PasswordResetSessionRow | null> {
  const result = await query<PasswordResetSessionRow>(
    `SELECT * FROM password_reset_sessions
     WHERE token = $1
       AND step <> 'completed'
       AND expires_at > NOW()
     LIMIT 1`,
    [token],
  );
  return result.rows[0] ?? null;
}

export async function createPasswordResetSession(input: {
  userId: string;
  email: string;
  otpHash: string;
  otpExpiresAt: Date;
}): Promise<PasswordResetSessionRow> {
  await query(
    `DELETE FROM password_reset_sessions
     WHERE LOWER(email) = LOWER($1) AND step <> 'completed'`,
    [input.email],
  );

  const result = await query<PasswordResetSessionRow>(
    `INSERT INTO password_reset_sessions (
      user_id, email, otp_hash, otp_expires_at, otp_attempts, step
    ) VALUES ($1, $2, $3, $4, 0, 'otp_pending')
    RETURNING *`,
    [input.userId, input.email, input.otpHash, input.otpExpiresAt],
  );
  return result.rows[0];
}

export async function setPasswordResetOtp(
  sessionId: string,
  otpHash: string,
  expiresAt: Date,
): Promise<PasswordResetSessionRow> {
  const result = await query<PasswordResetSessionRow>(
    `UPDATE password_reset_sessions
     SET otp_hash = $2,
         otp_expires_at = $3,
         otp_attempts = 0,
         step = 'otp_pending',
         updated_at = NOW()
     WHERE id = $1
     RETURNING *`,
    [sessionId, otpHash, expiresAt],
  );
  return result.rows[0];
}

export async function incrementPasswordResetOtpAttempts(sessionId: string): Promise<number> {
  const result = await query<{ otp_attempts: number }>(
    `UPDATE password_reset_sessions
     SET otp_attempts = otp_attempts + 1, updated_at = NOW()
     WHERE id = $1
     RETURNING otp_attempts`,
    [sessionId],
  );
  return result.rows[0].otp_attempts;
}

export async function markPasswordResetVerified(
  sessionId: string,
): Promise<PasswordResetSessionRow> {
  const result = await query<PasswordResetSessionRow>(
    `UPDATE password_reset_sessions
     SET step = 'verified',
         otp_hash = NULL,
         otp_expires_at = NULL,
         updated_at = NOW()
     WHERE id = $1
     RETURNING *`,
    [sessionId],
  );
  return result.rows[0];
}

export async function completePasswordResetSession(sessionId: string): Promise<void> {
  await query(
    `UPDATE password_reset_sessions
     SET step = 'completed', updated_at = NOW()
     WHERE id = $1`,
    [sessionId],
  );
}
