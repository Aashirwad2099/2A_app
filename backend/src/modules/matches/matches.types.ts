export type MatchSyncType = 'live' | 'upcoming';

export interface CricbuzzTeam {
  teamId: number;
  teamName: string;
  teamSName?: string;
  imageId?: number;
}

export interface CricbuzzInningsScore {
  inningsId?: number;
  runs?: number;
  wickets?: number;
  overs?: number;
  isDeclared?: boolean;
  isFollowOn?: boolean;
}

export interface CricbuzzTeamScore {
  inngs1?: CricbuzzInningsScore;
  inngs2?: CricbuzzInningsScore;
}

export interface CricbuzzMatchInfo {
  matchId: number;
  seriesId?: number;
  seriesName?: string;
  matchDesc?: string;
  matchFormat?: string;
  startDate?: string;
  endDate?: string;
  state?: string;
  status?: string;
  stateTitle?: string;
  team1?: CricbuzzTeam;
  team2?: CricbuzzTeam;
  venueInfo?: {
    id?: number;
    ground?: string;
    city?: string;
    timezone?: string;
  };
}

export interface CricbuzzMatchScore {
  team1Score?: CricbuzzTeamScore;
  team2Score?: CricbuzzTeamScore;
}

export interface CricbuzzMatch {
  matchInfo: CricbuzzMatchInfo;
  matchScore?: CricbuzzMatchScore;
}

export interface CricbuzzMatchesResponse {
  typeMatches?: Array<{
    matchType?: string;
    seriesMatches?: Array<{
      seriesAdWrapper?: {
        seriesId?: number;
        seriesName?: string;
        matches?: CricbuzzMatch[];
      };
      adDetail?: unknown;
    }>;
  }>;
}

export interface MatchTeamDto {
  id: number;
  name: string;
  shortName: string | null;
  imageId: number | null;
}

export interface MatchScoreDto {
  runs: number | null;
  wickets: number | null;
  overs: number | null;
  display: string | null;
}

export interface MatchCardDto {
  id: number;
  sport: 'cricket';
  seriesName: string | null;
  matchDesc: string | null;
  matchFormat: string | null;
  status: 'live' | 'upcoming' | 'completed' | 'cancelled' | 'unknown';
  statusBadge: string;
  statusText: string | null;
  contextText: string | null;
  startTime: string | null;
  venue: {
    name: string | null;
    city: string | null;
  };
  team1: MatchTeamDto | null;
  team2: MatchTeamDto | null;
  team1Score: MatchScoreDto | null;
  team2Score: MatchScoreDto | null;
}

export interface HomeMatchesDto {
  sport: 'cricket';
  live: MatchCardDto[];
  upcoming: MatchCardDto[];
  liveTotal?: number;
  upcomingTotal?: number;
  syncedAt: string | null;
}
