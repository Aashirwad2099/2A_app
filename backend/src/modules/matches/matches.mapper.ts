import type {
  CricbuzzInningsScore,
  CricbuzzMatch,
  CricbuzzMatchesResponse,
  CricbuzzTeamScore,
  MatchCardDto,
  MatchScoreDto,
  MatchSyncType,
} from './matches.types.js';

export interface NormalizedMatch {
  id: number;
  seriesId: number | null;
  seriesName: string | null;
  matchDesc: string | null;
  matchFormat: string | null;
  matchType: string | null;
  statusText: string | null;
  state: string | null;
  isLive: boolean;
  startTime: Date | null;
  endTime: Date | null;
  venueName: string | null;
  venueCity: string | null;
  team1: {
    id: number;
    name: string;
    shortName: string | null;
    imageId: number | null;
  } | null;
  team2: {
    id: number;
    name: string;
    shortName: string | null;
    imageId: number | null;
  } | null;
  team1Score: CricbuzzTeamScore | null;
  team2Score: CricbuzzTeamScore | null;
  contextText: string | null;
  raw: CricbuzzMatch;
}

function toDate(value?: string): Date | null {
  if (!value) return null;
  const n = Number(value);
  if (!Number.isFinite(n)) return null;
  return new Date(n);
}

function latestInnings(score?: CricbuzzTeamScore | null): CricbuzzInningsScore | null {
  if (!score) return null;
  return score.inngs2 ?? score.inngs1 ?? null;
}

export function formatScore(score?: CricbuzzTeamScore | null): MatchScoreDto | null {
  const innings = latestInnings(score);
  if (!innings || innings.runs == null) return null;

  const runs = innings.runs ?? null;
  const wickets = innings.wickets ?? null;
  const overs = innings.overs ?? null;
  const display =
    wickets != null ? `${runs}/${wickets}` : runs != null ? String(runs) : null;

  return { runs, wickets, overs, display };
}

export function mapStatus(state: string | null | undefined, isLive: boolean): MatchCardDto['status'] {
  const s = (state || '').toLowerCase();
  if (
    s.includes('cancel') ||
    s.includes('abandon') ||
    s.includes('wash') ||
    s.includes('no result') ||
    s.includes('noresult')
  ) {
    return 'cancelled';
  }
  if (s.includes('complete') || s.includes('result')) return 'completed';
  if (isLive || s.includes('progress') || s.includes('live') || s.includes('stumps')) {
    return 'live';
  }
  if (s.includes('upcoming') || s.includes('preview') || !s) return 'upcoming';
  return 'unknown';
}

export function isMatchCancelledState(state: string | null | undefined): boolean {
  return mapStatus(state, false) === 'cancelled';
}

export function flattenCricbuzzMatches(
  payload: CricbuzzMatchesResponse,
  syncType: MatchSyncType,
): NormalizedMatch[] {
  const out: NormalizedMatch[] = [];

  for (const typeBlock of payload.typeMatches ?? []) {
    for (const seriesBlock of typeBlock.seriesMatches ?? []) {
      const wrapper = seriesBlock.seriesAdWrapper;
      if (!wrapper?.matches?.length) continue;

      for (const match of wrapper.matches) {
        const info = match.matchInfo;
        if (!info?.matchId) continue;

        const state = info.state ?? null;
        const stateLower = (state || '').toLowerCase();
        const isComplete =
          stateLower.includes('complete') || stateLower.includes('result');
        // Never treat finished matches as live (Cricbuzz live feed often still includes them)
        const isLive =
          !isComplete &&
          (syncType === 'live' ||
            stateLower.includes('progress') ||
            stateLower.includes('live') ||
            stateLower.includes('stumps'));

        out.push({
          id: info.matchId,
          seriesId: info.seriesId ?? wrapper.seriesId ?? null,
          seriesName: info.seriesName ?? wrapper.seriesName ?? null,
          matchDesc: info.matchDesc ?? null,
          matchFormat: info.matchFormat ?? null,
          matchType: typeBlock.matchType ?? null,
          statusText: info.status ?? info.stateTitle ?? null,
          state,
          isLive,
          startTime: toDate(info.startDate),
          endTime: toDate(info.endDate),
          venueName: info.venueInfo?.ground ?? null,
          venueCity: info.venueInfo?.city ?? null,
          team1: info.team1
            ? {
                id: info.team1.teamId,
                name: info.team1.teamName,
                shortName: info.team1.teamSName ?? null,
                imageId: info.team1.imageId ?? null,
              }
            : null,
          team2: info.team2
            ? {
                id: info.team2.teamId,
                name: info.team2.teamName,
                shortName: info.team2.teamSName ?? null,
                imageId: info.team2.imageId ?? null,
              }
            : null,
          team1Score: match.matchScore?.team1Score ?? null,
          team2Score: match.matchScore?.team2Score ?? null,
          contextText: info.status ?? null,
          raw: match,
        });
      }
    }
  }

  return out;
}

export function toMatchCard(row: {
  id: number;
  series_name: string | null;
  match_desc: string | null;
  match_format: string | null;
  status_text: string | null;
  state: string | null;
  is_live: boolean;
  start_time: Date | null;
  venue_name: string | null;
  venue_city: string | null;
  context_text: string | null;
  team1_score: CricbuzzTeamScore | null;
  team2_score: CricbuzzTeamScore | null;
  team1_id: number | null;
  team1_name: string | null;
  team1_short_name: string | null;
  team1_image_id: number | null;
  team2_id: number | null;
  team2_name: string | null;
  team2_short_name: string | null;
  team2_image_id: number | null;
}): MatchCardDto {
  const status = mapStatus(row.state, row.is_live);
  const badge =
    status === 'live'
      ? 'LIVE'
      : status === 'upcoming' && row.start_time && isSameDay(row.start_time, new Date())
        ? 'TODAY'
        : status === 'upcoming'
          ? 'UPCOMING'
          : status === 'completed'
            ? 'RESULT'
            : status === 'cancelled'
              ? 'CANCELLED'
              : 'MATCH';

  return {
    id: row.id,
    sport: 'cricket',
    seriesName: row.series_name,
    matchDesc: row.match_desc,
    matchFormat: row.match_format,
    status,
    statusBadge: badge,
    statusText: row.status_text,
    contextText: row.context_text,
    startTime: row.start_time ? row.start_time.toISOString() : null,
    venue: {
      name: row.venue_name,
      city: row.venue_city,
    },
    team1:
      row.team1_id != null
        ? {
            id: row.team1_id,
            name: row.team1_name || '',
            shortName: row.team1_short_name,
            imageId: row.team1_image_id,
          }
        : null,
    team2:
      row.team2_id != null
        ? {
            id: row.team2_id,
            name: row.team2_name || '',
            shortName: row.team2_short_name,
            imageId: row.team2_image_id,
          }
        : null,
    team1Score: formatScore(row.team1_score),
    team2Score: formatScore(row.team2_score),
  };
}

function isSameDay(a: Date, b: Date): boolean {
  return (
    a.getFullYear() === b.getFullYear() &&
    a.getMonth() === b.getMonth() &&
    a.getDate() === b.getDate()
  );
}
