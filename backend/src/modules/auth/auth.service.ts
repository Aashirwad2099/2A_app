import bcrypt from 'bcryptjs';
import crypto from 'crypto';
import { AppError } from '../../shared/errors/AppError.js';
import { signAccessToken } from '../../shared/utils/jwt.js';
import { generateOtp, hashOtp, sendEmailOtp, verifyOtpHash } from '../../shared/utils/otp.js';
import * as repo from './auth.repository.js';
import type {
  ForgotPasswordInput,
  ForgotPasswordResendOtpInput,
  ForgotPasswordVerifyOtpInput,
  LoginInput,
  RegisterStartInput,
  RegisterUsernameInput,
  ResendOtpInput,
  ResetPasswordInput,
  VerifyOtpInput,
} from './auth.validation.js';
import type { PublicUser, UserRow } from './auth.types.js';

const OTP_TTL_MS = 10 * 60 * 1000;
const MAX_OTP_ATTEMPTS = 5;
const BCRYPT_ROUNDS = 12;

function toPublicUser(user: UserRow): PublicUser {
  return {
    id: user.id,
    email: user.email,
    username: user.username,
    referralCode: user.referral_code,
    emailVerified: user.email_verified,
    phoneVerified: user.phone_verified,
    role: user.role,
    createdAt: user.created_at,
  };
}

function generateReferralCode(username: string): string {
  const suffix = crypto.randomBytes(3).toString('hex').toUpperCase();
  const base = username.replace(/[^a-z0-9]/gi, '').slice(0, 6).toUpperCase() || 'USER';
  return `${base}${suffix}`;
}

async function issueUniqueReferralCode(username: string): Promise<string> {
  for (let i = 0; i < 8; i += 1) {
    const code = generateReferralCode(username);
    const existing = await repo.findUserByReferralCode(code);
    if (!existing) return code;
  }
  throw AppError.internal('Could not generate referral code');
}

export async function startRegistration(input: RegisterStartInput) {
  const existingUser = await repo.findUserByEmail(input.email);
  if (existingUser) {
    throw AppError.conflict('An account with this email already exists');
  }

  let referredBy: string | null = null;
  if (input.referralCode) {
    const code = input.referralCode.trim().toUpperCase();
    const referrer = await repo.findUserByReferralCode(code);

    if (!referrer) {
      throw AppError.badRequest(
        'Referral code does not exist. Please check the code or continue without one.',
      );
    }

    if (referrer.status !== 'active') {
      throw AppError.badRequest(
        'This referral code is not active. Please use a different code or continue without one.',
      );
    }

    referredBy = referrer.id;
  }

  const passwordHash = await bcrypt.hash(input.password, BCRYPT_ROUNDS);
  const session = await repo.createRegistrationSession({
    email: input.email,
    passwordHash,
    referralCode: input.referralCode?.trim().toUpperCase() ?? null,
    referredBy,
  });

  return {
    registrationToken: session.token,
    nextStep: 'username' as const,
    message: 'Credentials saved. Choose a unique username to continue.',
  };
}

export async function setUsername(input: RegisterUsernameInput) {
  const session = await repo.findRegistrationByToken(input.registrationToken);
  if (!session) {
    throw AppError.badRequest('Registration session expired or invalid. Start again.');
  }

  if (session.step !== 'credentials' && session.step !== 'username' && session.step !== 'otp_pending') {
    throw AppError.badRequest('Invalid registration step');
  }

  const taken = await repo.isUsernameTaken(input.username, session.id);
  if (taken) {
    throw AppError.conflict('Username is already taken');
  }

  await repo.setRegistrationUsername(session.id, input.username);

  const otp = generateOtp(6);
  const otpHash = hashOtp(otp);
  const expiresAt = new Date(Date.now() + OTP_TTL_MS);
  await repo.setRegistrationOtp(session.id, otpHash, expiresAt);
  await sendEmailOtp(session.email, otp);

  return {
    registrationToken: session.token,
    nextStep: 'verify_otp' as const,
    email: session.email,
    message: 'OTP sent to your email. Enter it to create your account.',
    // WhatsApp OTP can be added later on the same session
    verificationChannels: ['email'] as const,
  };
}

export async function verifyEmailOtp(input: VerifyOtpInput) {
  const session = await repo.findRegistrationByToken(input.registrationToken);
  if (!session) {
    throw AppError.badRequest('Registration session expired or invalid. Start again.');
  }

  if (session.step !== 'otp_pending' || !session.username || !session.otp_hash || !session.otp_expires_at) {
    throw AppError.badRequest('Complete username step before verifying OTP');
  }

  if (session.otp_attempts >= MAX_OTP_ATTEMPTS) {
    throw AppError.badRequest('Too many invalid OTP attempts. Request a new OTP.');
  }

  if (new Date(session.otp_expires_at).getTime() < Date.now()) {
    throw AppError.badRequest('OTP has expired. Request a new one.');
  }

  const valid = verifyOtpHash(input.otp, session.otp_hash);
  if (!valid) {
    const attempts = await repo.incrementOtpAttempts(session.id);
    throw AppError.badRequest(
      `Invalid OTP. ${Math.max(MAX_OTP_ATTEMPTS - attempts, 0)} attempts remaining.`,
    );
  }

  const existingEmail = await repo.findUserByEmail(session.email);
  if (existingEmail) {
    throw AppError.conflict('An account with this email already exists');
  }

  const usernameTaken = await repo.isUsernameTaken(session.username, session.id);
  if (usernameTaken) {
    throw AppError.conflict('Username is already taken');
  }

  const referralCode = await issueUniqueReferralCode(session.username);
  const user = await repo.createUser({
    email: session.email,
    username: session.username,
    passwordHash: session.password_hash,
    referralCode,
    referredBy: session.referred_by,
  });

  await repo.completeRegistrationSession(session.id);

  const accessToken = signAccessToken({
    sub: user.id,
    email: user.email,
    username: user.username,
    role: user.role,
  });

  return {
    user: toPublicUser(user),
    accessToken,
    message: 'Account created successfully',
  };
}

export async function resendEmailOtp(input: ResendOtpInput) {
  const session = await repo.findRegistrationByToken(input.registrationToken);
  if (!session) {
    throw AppError.badRequest('Registration session expired or invalid. Start again.');
  }

  if (session.step !== 'otp_pending' || !session.username) {
    throw AppError.badRequest('Complete username step before requesting OTP');
  }

  const otp = generateOtp(6);
  const otpHash = hashOtp(otp);
  const expiresAt = new Date(Date.now() + OTP_TTL_MS);
  await repo.setRegistrationOtp(session.id, otpHash, expiresAt);
  await sendEmailOtp(session.email, otp);

  return {
    registrationToken: session.token,
    nextStep: 'verify_otp' as const,
    email: session.email,
    message: 'A new OTP has been sent to your email',
  };
}

export async function login(input: LoginInput) {
  const user = await repo.findUserByEmail(input.email);
  if (!user || user.status !== 'active') {
    throw AppError.unauthorized('Invalid email or password');
  }

  const match = await bcrypt.compare(input.password, user.password_hash);
  if (!match) {
    throw AppError.unauthorized('Invalid email or password');
  }

  if (!user.email_verified) {
    throw AppError.forbidden('Email is not verified');
  }

  const accessToken = signAccessToken({
    sub: user.id,
    email: user.email,
    username: user.username,
    role: user.role,
  });

  return {
    user: toPublicUser(user),
    accessToken,
    message: 'Login successful',
  };
}

const FORGOT_PASSWORD_GENERIC_MESSAGE =
  'If an account exists for this email, an OTP has been sent.';

export async function forgotPassword(input: ForgotPasswordInput) {
  const user = await repo.findUserByEmail(input.email);

  // Same response shape whether or not the email exists (limits enumeration)
  if (!user || user.status !== 'active' || !user.email_verified) {
    return {
      resetToken: crypto.randomUUID(),
      nextStep: 'verify_otp' as const,
      message: FORGOT_PASSWORD_GENERIC_MESSAGE,
    };
  }

  const otp = generateOtp(6);
  const otpHash = hashOtp(otp);
  const expiresAt = new Date(Date.now() + OTP_TTL_MS);
  const session = await repo.createPasswordResetSession({
    userId: user.id,
    email: user.email,
    otpHash,
    otpExpiresAt: expiresAt,
  });

  await sendEmailOtp(user.email, otp);

  return {
    resetToken: session.token,
    nextStep: 'verify_otp' as const,
    message: FORGOT_PASSWORD_GENERIC_MESSAGE,
  };
}

export async function verifyForgotPasswordOtp(input: ForgotPasswordVerifyOtpInput) {
  const session = await repo.findPasswordResetByToken(input.resetToken);
  if (!session) {
    throw AppError.badRequest('Reset session expired or invalid. Start again.');
  }

  if (session.step !== 'otp_pending' || !session.otp_hash || !session.otp_expires_at) {
    throw AppError.badRequest('OTP verification is not pending for this session');
  }

  if (session.otp_attempts >= MAX_OTP_ATTEMPTS) {
    throw AppError.badRequest('Too many invalid OTP attempts. Request a new OTP.');
  }

  if (new Date(session.otp_expires_at).getTime() < Date.now()) {
    throw AppError.badRequest('OTP has expired. Request a new one.');
  }

  const valid = verifyOtpHash(input.otp, session.otp_hash);
  if (!valid) {
    const attempts = await repo.incrementPasswordResetOtpAttempts(session.id);
    throw AppError.badRequest(
      `Invalid OTP. ${Math.max(MAX_OTP_ATTEMPTS - attempts, 0)} attempts remaining.`,
    );
  }

  await repo.markPasswordResetVerified(session.id);

  return {
    resetToken: session.token,
    nextStep: 'reset_password' as const,
    message: 'OTP verified. You can now set a new password.',
  };
}

export async function resendForgotPasswordOtp(input: ForgotPasswordResendOtpInput) {
  const session = await repo.findPasswordResetByToken(input.resetToken);
  if (!session) {
    throw AppError.badRequest('Reset session expired or invalid. Start again.');
  }

  if (session.step !== 'otp_pending' && session.step !== 'verified') {
    throw AppError.badRequest('Cannot resend OTP for this session');
  }

  const otp = generateOtp(6);
  const otpHash = hashOtp(otp);
  const expiresAt = new Date(Date.now() + OTP_TTL_MS);
  await repo.setPasswordResetOtp(session.id, otpHash, expiresAt);
  await sendEmailOtp(session.email, otp);

  return {
    resetToken: session.token,
    nextStep: 'verify_otp' as const,
    email: session.email,
    message: 'A new OTP has been sent to your email',
  };
}

export async function resetPassword(input: ResetPasswordInput) {
  const session = await repo.findPasswordResetByToken(input.resetToken);
  if (!session) {
    throw AppError.badRequest('Reset session expired or invalid. Start again.');
  }

  if (session.step !== 'verified') {
    throw AppError.badRequest('Verify the OTP before resetting your password');
  }

  const passwordHash = await bcrypt.hash(input.password, BCRYPT_ROUNDS);
  await repo.updateUserPassword(session.user_id, passwordHash);
  await repo.completePasswordResetSession(session.id);

  return {
    message: 'Password reset successfully. You can now log in.',
  };
}
