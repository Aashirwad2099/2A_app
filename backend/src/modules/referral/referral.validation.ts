import { z } from 'zod';

export const upsertReferralRateSchema = z.object({
  userId: z.string().uuid().optional(),
  referralCode: z.string().trim().min(3).max(32).optional(),
  commissionPercent: z.coerce.number().min(0).max(100),
  isActive: z.boolean().optional(),
}).refine((d) => d.userId || d.referralCode, {
  message: 'userId or referralCode is required',
});

export type UpsertReferralRateBody = z.infer<typeof upsertReferralRateSchema>;
