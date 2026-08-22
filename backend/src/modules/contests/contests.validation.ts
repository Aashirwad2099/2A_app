import { z } from 'zod';

export const contestTypeSchema = z.enum(['H2H', 'H3H', 'H4H']);

export const createContestSchema = z.object({
  type: contestTypeSchema,
  entryFee: z.coerce.number().positive('Entry fee must be greater than 0'),
  winningPrize: z.coerce.number().positive('Winning prize must be greater than 0'),
  description: z.string().trim().max(2000).optional(),
  isActive: z.boolean().optional(),
  allowMultipleTeams: z.boolean().optional(),
});

export const updateContestSchema = z
  .object({
    type: contestTypeSchema.optional(),
    entryFee: z.coerce.number().positive('Entry fee must be greater than 0').optional(),
    winningPrize: z.coerce.number().positive('Winning prize must be greater than 0').optional(),
    description: z.string().trim().max(2000).optional(),
    allowMultipleTeams: z.boolean().optional(),
  })
  .refine(
    (data) =>
      data.type !== undefined ||
      data.entryFee !== undefined ||
      data.winningPrize !== undefined ||
      data.description !== undefined ||
      data.allowMultipleTeams !== undefined,
    { message: 'At least one field is required' },
  );

export const updateContestStatusSchema = z.object({
  isActive: z.boolean(),
});

export const listContestsQuerySchema = z.object({
  type: contestTypeSchema.optional(),
  isActive: z
    .enum(['true', 'false'])
    .optional()
    .transform((v) => (v === undefined ? undefined : v === 'true')),
});

export const contestIdParamsSchema = z.object({
  id: z.string().uuid('Invalid contest id'),
});

export type CreateContestBody = z.infer<typeof createContestSchema>;
export type UpdateContestBody = z.infer<typeof updateContestSchema>;
export type UpdateContestStatusBody = z.infer<typeof updateContestStatusSchema>;
export type ListContestsQuery = z.infer<typeof listContestsQuerySchema>;
