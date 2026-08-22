import nodemailer from 'nodemailer';
import crypto from 'crypto';
import { config } from '../../config/index.js';
import { logger } from './logger.js';

export function generateOtp(length = 6): string {
  const max = 10 ** length;
  const num = crypto.randomInt(0, max);
  return num.toString().padStart(length, '0');
}

export function hashOtp(otp: string): string {
  return crypto.createHash('sha256').update(otp).digest('hex');
}

export function verifyOtpHash(otp: string, otpHash: string): boolean {
  const incoming = hashOtp(otp);
  const a = Buffer.from(incoming);
  const b = Buffer.from(otpHash);
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

function isSmtpConfigured(): boolean {
  return Boolean(config.smtp.host && config.smtp.user && config.smtp.pass);
}

function createTransport() {
  return nodemailer.createTransport({
    host: config.smtp.host,
    port: config.smtp.port,
    secure: config.smtp.port === 465,
    auth: {
      user: config.smtp.user,
      pass: config.smtp.pass,
    },
  });
}

export async function sendEmailOtp(email: string, otp: string): Promise<void> {
  const subject = 'CoverDrive verification code';
  const text = `Your CoverDrive OTP is ${otp}. It expires in 10 minutes.`;
  const html = `
    <div style="font-family:Arial,sans-serif;line-height:1.5;color:#111">
      <h2 style="margin:0 0 12px">CoverDrive</h2>
      <p>Your verification code is:</p>
      <p style="font-size:28px;font-weight:700;letter-spacing:6px;margin:16px 0">${otp}</p>
      <p>This code expires in 10 minutes.</p>
    </div>
  `;

  if (!isSmtpConfigured()) {
    logger.warn(`SMTP not configured — OTP for ${email}: ${otp}`);
    if (config.env === 'production') {
      throw new Error('SMTP is not configured');
    }
    return;
  }

  const transport = createTransport();
  await transport.sendMail({
    from: config.smtp.from || config.smtp.user,
    to: email,
    subject,
    text,
    html,
  });

  logger.info(`OTP email sent to ${email}`);
}
