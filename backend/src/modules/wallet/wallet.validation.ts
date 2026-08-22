import { z } from 'zod';

export const creditWalletSchema = z.object({
  userId: z.string().uuid().optional(),
  amount: z.coerce.number().positive('Amount must be greater than 0'),
  note: z.string().trim().max(500).optional(),
});

export const convertAffiliationSchema = z.object({
  amount: z.coerce.number().min(1, 'Minimum convert amount is 1'),
});

export const withdrawSchema = z.object({
  amount: z.coerce.number().min(1, 'Minimum withdraw amount is 1'),
  from: z.enum(['winning', 'affiliation']),
  note: z.string().trim().max(500).optional(),
});

export const updateWithdrawalStatusSchema = z.object({
  status: z.enum(['approved', 'rejected']),
  note: z.string().trim().max(500).optional(),
});

export type CreditWalletBody = z.infer<typeof creditWalletSchema>;
export type ConvertAffiliationBody = z.infer<typeof convertAffiliationSchema>;
export type WithdrawBody = z.infer<typeof withdrawSchema>;
export type UpdateWithdrawalStatusBody = z.infer<typeof updateWithdrawalStatusSchema>;
