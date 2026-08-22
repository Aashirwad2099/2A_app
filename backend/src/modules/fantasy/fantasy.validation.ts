import { z } from 'zod';

export const saveFantasyTeamSchema = z.object({
  playerIds: z
    .array(z.coerce.number().int().positive())
    .length(11, 'Select exactly 11 players'),
  captainPlayerId: z.coerce.number().int().positive(),
  viceCaptainPlayerId: z.coerce.number().int().positive(),
  name: z.string().trim().min(1).max(64).optional(),
});

export type SaveFantasyTeamBody = z.infer<typeof saveFantasyTeamSchema>;
