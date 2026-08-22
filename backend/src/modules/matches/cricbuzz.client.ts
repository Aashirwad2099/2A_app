import { config } from '../../config/index.js';
import { AppError } from '../../shared/errors/AppError.js';
import { logger } from '../../shared/utils/logger.js';
import type { CricbuzzMatchesResponse, MatchSyncType } from './matches.types.js';

async function cricbuzzGet<T>(path: string): Promise<T> {
  if (!config.cricbuzz.apiKey) {
    throw AppError.internal('RAPIDAPI_KEY is not configured');
  }

  const url = `${config.cricbuzz.baseUrl}${path}`;
  const response = await fetch(url, {
    method: 'GET',
    headers: {
      'x-rapidapi-key': config.cricbuzz.apiKey,
      'x-rapidapi-host': config.cricbuzz.host,
      Accept: 'application/json',
    },
  });

  if (!response.ok) {
    const body = await response.text().catch(() => '');
    logger.error(`Cricbuzz API error ${response.status} ${path}: ${body.slice(0, 300)}`);
    throw AppError.badRequest(`Cricbuzz API request failed (${response.status})`);
  }

  return (await response.json()) as T;
}

export async function fetchMatchesByType(type: MatchSyncType): Promise<CricbuzzMatchesResponse> {
  return cricbuzzGet<CricbuzzMatchesResponse>(`/matches/v1/${type}`);
}

export interface CricbuzzSquadPlayer {
  id?: string | number;
  name?: string;
  role?: string;
  keeper?: boolean;
  captain?: boolean;
  teamName?: string;
  teamname?: string;
  imageId?: number;
  faceImageId?: number;
  faceimageid?: number;
}

export interface CricbuzzTeamPlayersResponse {
  player?: Array<{
    player?: CricbuzzSquadPlayer[];
  }>;
  players?: CricbuzzSquadPlayer[];
}

export async function fetchMatchTeamPlayers(
  matchId: number | string,
  teamId: number | string,
): Promise<CricbuzzTeamPlayersResponse> {
  return cricbuzzGet<CricbuzzTeamPlayersResponse>(`/mcenter/v1/${matchId}/team/${teamId}`);
}

export async function fetchMatchScorecard(matchId: number | string): Promise<unknown> {
  return cricbuzzGet<unknown>(`/mcenter/v1/${matchId}/scard`);
}
