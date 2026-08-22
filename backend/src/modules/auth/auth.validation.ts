import { z } from 'zod';

export const registerStartSchema = z
  .object({
    email: z.string().trim().email('Invalid email address').toLowerCase(),
    password: z
      .string()
      .min(8, 'Password must be at least 8 characters')
      .max(72, 'Password is too long'),
    confirmPassword: z.string(),
    referralCode: z.preprocess(
      (value) => (typeof value === 'string' && value.trim() === '' ? undefined : value),
      z.string().trim().min(4).max(32).optional(),
    ),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: 'Passwords do not match',
    path: ['confirmPassword'],
  });

export const registerUsernameSchema = z.object({
  registrationToken: z.string().uuid('Invalid registration token'),
  username: z
    .string()
    .trim()
    .min(3, 'Username must be at least 3 characters')
    .max(30, 'Username must be at most 30 characters')
    .regex(/^[a-zA-Z0-9_]+$/, 'Username can only contain letters, numbers, and underscores')
    .transform((v) => v.toLowerCase()),
});

export const verifyOtpSchema = z.object({
  registrationToken: z.string().uuid('Invalid registration token'),
  otp: z
    .string()
    .trim()
    .length(6, 'OTP must be 6 digits')
    .regex(/^\d{6}$/, 'OTP must be 6 digits'),
});

export const resendOtpSchema = z.object({
  registrationToken: z.string().uuid('Invalid registration token'),
});

export const loginSchema = z.object({
  email: z.string().trim().email('Invalid email address').toLowerCase(),
  password: z.string().min(1, 'Password is required'),
});

const passwordField = z
  .string()
  .min(8, 'Password must be at least 8 characters')
  .max(72, 'Password is too long');

const otpField = z
  .string()
  .trim()
  .length(6, 'OTP must be 6 digits')
  .regex(/^\d{6}$/, 'OTP must be 6 digits');

export const forgotPasswordSchema = z.object({
  email: z.string().trim().email('Invalid email address').toLowerCase(),
});

export const forgotPasswordVerifyOtpSchema = z.object({
  resetToken: z.string().uuid('Invalid reset token'),
  otp: otpField,
});

export const forgotPasswordResendOtpSchema = z.object({
  resetToken: z.string().uuid('Invalid reset token'),
});

export const resetPasswordSchema = z
  .object({
    resetToken: z.string().uuid('Invalid reset token'),
    password: passwordField,
    confirmPassword: z.string(),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: 'Passwords do not match',
    path: ['confirmPassword'],
  });

export type RegisterStartInput = z.infer<typeof registerStartSchema>;
export type RegisterUsernameInput = z.infer<typeof registerUsernameSchema>;
export type VerifyOtpInput = z.infer<typeof verifyOtpSchema>;
export type ResendOtpInput = z.infer<typeof resendOtpSchema>;
export type LoginInput = z.infer<typeof loginSchema>;
export type ForgotPasswordInput = z.infer<typeof forgotPasswordSchema>;
export type ForgotPasswordVerifyOtpInput = z.infer<typeof forgotPasswordVerifyOtpSchema>;
export type ForgotPasswordResendOtpInput = z.infer<typeof forgotPasswordResendOtpSchema>;
export type ResetPasswordInput = z.infer<typeof resetPasswordSchema>;
