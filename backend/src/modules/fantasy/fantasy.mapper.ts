import type { FantasyRole } from './fantasy.types.js';
import type { CricbuzzSquadPlayer } from '../matches/cricbuzz.client.js';

export function normalizeFantasyRole(roleRaw?: string | null, keeper?: boolean): FantasyRole {
  if (keeper) return 'WK';
  const role = (roleRaw || '').toLowerCase();

  if (role.includes('wk') || role.includes('keeper') || role.includes('wicket')) return 'WK';
  if (role.includes('allround') || role.includes('all-round') || role.includes('all round')) {
    return 'AR';
  }
  if (role.includes('bowl')) return 'BOWL';
  if (role.includes('bat')) return 'BAT';
  return 'BAT';
}

export function flattenTeamPlayers(payload: {
  player?: Array<{ player?: CricbuzzSquadPlayer[] }>;
  players?: CricbuzzSquadPlayer[];
}): CricbuzzSquadPlayer[] {
  if (Array.isArray(payload.players) && payload.players.length) {
    return payload.players;
  }

  const out: CricbuzzSquadPlayer[] = [];
  for (const group of payload.player ?? []) {
    for (const p of group.player ?? []) {
      if (p?.id != null && p.name) out.push(p);
    }
  }
  return out;
}
