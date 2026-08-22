import { z } from 'zod';

export const joinContestSchema = z.object({
  contestId: z.string().uuid('Invalid contest id'),
  fantasyTeamId: z.string().uuid('Invalid fantasy team id'),
  quantity: z.coerce
    .number()
    .int()
    .min(2)
    .max(20)
    .refine((n) => n % 2 === 0, { message: 'Quantity must be an even number between 2 and 20' }),
});

export const matchIdParamsSchema = z.object({
  matchId: z.coerce.number().int().positive(),
});

export const matchContestParamsSchema = z.object({
  matchId: z.coerce.number().int().positive(),
  contestId: z.string().uuid('Invalid contest id'),
});

export const roomIdParamsSchema = z.object({
  roomId: z.string().uuid('Invalid room id'),
});

export type JoinContestBody = z.infer<typeof joinContestSchema>;
