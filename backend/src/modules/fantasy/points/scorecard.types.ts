export interface ScorecardBatsman {
  batId?: number | string;
  batsmanId?: number | string;
  id?: number | string;
  batName?: string;
  name?: string;
  runs?: number | string;
  balls?: number | string;
  ballsFaced?: number | string;
  fours?: number | string;
  sixes?: number | string;
  outDesc?: string;
  dismissal?: string;
  isCaptain?: boolean;
  isKeeper?: boolean;
}

export interface ScorecardBowler {
  bowlerId?: number | string;
  bowlId?: number | string;
  id?: number | string;
  bowlName?: string;
  name?: string;
  overs?: number | string;
  maidens?: number | string;
  runs?: number | string;
  wickets?: number | string;
  economy?: number | string;
  dots?: number | string;
  dotBalls?: number | string;
}

export interface ScorecardInnings {
  batTeamDetails?: {
    batTeamId?: number | string;
    batTeamName?: string;
    batsmenData?: Record<string, ScorecardBatsman>;
  };
  bowlTeamDetails?: {
    bowlTeamId?: number | string;
    bowlTeamName?: string;
    bowlersData?: Record<string, ScorecardBowler>;
  };
  batsman?: ScorecardBatsman[];
  bowler?: ScorecardBowler[];
  wicketsData?: Record<string, unknown>;
}

export interface ScorecardResponse {
  scoreCard?: ScorecardInnings[];
  scorecard?: ScorecardInnings[];
  matchHeader?: {
    matchFormat?: string;
    state?: string;
    status?: string;
    playersOfTheMatch?: unknown;
  };
  isMatchComplete?: boolean;
}

export interface AggregatedPlayerStats {
  playerId: number;
  runs: number;
  ballsFaced: number;
  fours: number;
  sixes: number;
  isOut: boolean;
  wickets: number;
  bowledOrLbwWickets: number;
  maidens: number;
  dotBalls: number;
  oversBowled: number;
  runsConceded: number;
  catches: number;
  stumpings: number;
  runOutsDirect: number;
  runOutsShared: number;
  appeared: boolean;
}
