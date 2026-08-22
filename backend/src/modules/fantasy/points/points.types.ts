export type MatchFormat = 'T20' | 'ODI' | 'TEST' | 'T10' | 'HUNDRED';

export type FantasyRole = 'WK' | 'BAT' | 'AR' | 'BOWL';

/** How the selected player appeared in the real match */
export type LineupStatus = 'playing_xi' | 'substitute' | 'not_playing';

export interface PlayerMatchStats {
  /** Batting */
  runs: number;
  ballsFaced: number;
  fours: number;
  sixes: number;
  /** true if dismissed (needed for duck) */
  isOut: boolean;

  /** Bowling */
  wickets: number;
  /** Wickets that were bowled or LBW */
  bowledOrLbwWickets: number;
  maidens: number;
  /** Total dot balls in the innings */
  dotBalls: number;
  /** Overs bowled as decimal cricket overs, e.g. 3.2 = 3 overs + 2 balls */
  oversBowled: number;
  /** Runs conceded (for economy) */
  runsConceded: number;

  /** Fielding */
  catches: number;
  stumpings: number;
  /** Direct-hit run outs credited solely to this player */
  runOutsDirect: number;
  /** Shared run outs where this player is one of the last two involved */
  runOutsShared: number;
}

export interface ScorePlayerInput {
  format: MatchFormat | string;
  role: FantasyRole;
  lineupStatus: LineupStatus;
  isCaptain?: boolean;
  isViceCaptain?: boolean;
  stats: PlayerMatchStats;
}

export interface PointsBreakdown {
  lineup: number;
  battingRuns: number;
  battingBoundaries: number;
  battingMilestones: number;
  battingDuck: number;
  battingStrikeRate: number;
  bowlingWickets: number;
  bowlingWicketBonus: number;
  bowlingHaul: number;
  bowlingMaidens: number;
  bowlingDots: number;
  bowlingEconomy: number;
  fielding: number;
  /** Sum before C/VC multiplier */
  subtotal: number;
  multiplier: number;
  /** Final fantasy points (negative allowed) */
  total: number;
}

export interface ScorePlayerResult {
  format: MatchFormat;
  breakdown: PointsBreakdown;
  total: number;
}
