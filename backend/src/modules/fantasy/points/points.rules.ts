import type { MatchFormat } from './points.types.js';

export interface StrikeRateBand {
  minExclusive?: number;
  minInclusive?: number;
  maxInclusive?: number;
  maxExclusive?: number;
  points: number;
}

export interface EconomyBand {
  minExclusive?: number;
  minInclusive?: number;
  maxInclusive?: number;
  maxExclusive?: number;
  points: number;
}

export interface FormatPointsRules {
  format: MatchFormat;

  /** Batting */
  pointsPerRun: number;
  fourBonus: number;
  sixBonus: number;
  duckPenalty: number;
  /** Cumulative milestone extras keyed by runs threshold */
  battingMilestones: Array<{ runs: number; extra: number }>;
  strikeRateMinBalls: number | null;
  strikeRateBands: StrikeRateBand[];

  /** Bowling */
  pointsPerWicket: number;
  bowledOrLbwBonus: number;
  /** Cumulative haul extras keyed by wicket count */
  wicketHauls: Array<{ wickets: number; extra: number }>;
  maidenBonus: number | null;
  /** Points per N dots; if dotsPerPoint=1 → +pointsPerDotGroup each dot */
  dotsPerPoint: number | null;
  pointsPerDotGroup: number;
  economyMinOvers: number | null;
  economyBands: EconomyBand[];

  /** Fielding */
  catchPoints: number;
  threeCatchBonus: number | null;
  stumpingPoints: number;
  runOutDirectPoints: number;
  runOutSharedPoints: number;
}

const SHARED_FIELDING = {
  catchPoints: 8,
  stumpingPoints: 12,
  runOutDirectPoints: 12,
  runOutSharedPoints: 6,
} as const;

export const FORMAT_RULES: Record<MatchFormat, FormatPointsRules> = {
  T20: {
    format: 'T20',
    pointsPerRun: 1,
    fourBonus: 4,
    sixBonus: 6,
    duckPenalty: -2,
    battingMilestones: [
      { runs: 25, extra: 4 },
      { runs: 50, extra: 8 },
      { runs: 75, extra: 12 },
      { runs: 100, extra: 16 },
    ],
    strikeRateMinBalls: 10,
    strikeRateBands: [
      { minExclusive: 170, points: 6 },
      { minExclusive: 150, maxInclusive: 170, points: 4 },
      { minInclusive: 130, maxInclusive: 150, points: 2 },
      { minExclusive: 70, maxExclusive: 130, points: 0 },
      { minInclusive: 60, maxInclusive: 70, points: -2 },
      { minInclusive: 50, maxExclusive: 60, points: -4 },
      { maxExclusive: 50, points: -6 },
    ],
    pointsPerWicket: 30,
    bowledOrLbwBonus: 8,
    wicketHauls: [
      { wickets: 2, extra: 0 },
      { wickets: 3, extra: 4 },
      { wickets: 4, extra: 8 },
      { wickets: 5, extra: 12 },
    ],
    maidenBonus: 12,
    dotsPerPoint: 1,
    pointsPerDotGroup: 1,
    economyMinOvers: 2,
    economyBands: [
      { maxExclusive: 5, points: 6 },
      { minInclusive: 5, maxExclusive: 6, points: 4 },
      { minInclusive: 6, maxInclusive: 7, points: 2 },
      { minExclusive: 7, maxExclusive: 10, points: 0 },
      { minInclusive: 10, maxInclusive: 11, points: -2 },
      { minExclusive: 11, maxInclusive: 12, points: -4 },
      { minExclusive: 12, points: -6 },
    ],
    ...SHARED_FIELDING,
    threeCatchBonus: 4,
  },

  ODI: {
    format: 'ODI',
    pointsPerRun: 1,
    fourBonus: 4,
    sixBonus: 6,
    duckPenalty: -3,
    battingMilestones: [
      { runs: 25, extra: 4 },
      { runs: 50, extra: 8 },
      { runs: 75, extra: 12 },
      { runs: 100, extra: 16 },
      { runs: 125, extra: 20 },
      { runs: 150, extra: 24 },
    ],
    strikeRateMinBalls: 20,
    strikeRateBands: [
      { minExclusive: 140, points: 6 },
      { minExclusive: 120, maxInclusive: 140, points: 4 },
      { minInclusive: 100, maxInclusive: 120, points: 2 },
      { minExclusive: 50, maxExclusive: 100, points: 0 },
      { minInclusive: 40, maxInclusive: 50, points: -2 },
      { minInclusive: 30, maxExclusive: 40, points: -4 },
      { maxExclusive: 30, points: -6 },
    ],
    pointsPerWicket: 30,
    bowledOrLbwBonus: 8,
    wicketHauls: [
      { wickets: 2, extra: 0 },
      { wickets: 3, extra: 0 },
      { wickets: 4, extra: 4 },
      { wickets: 5, extra: 8 },
      { wickets: 6, extra: 12 },
    ],
    maidenBonus: 4,
    dotsPerPoint: 3,
    pointsPerDotGroup: 1,
    economyMinOvers: 5,
    economyBands: [
      { maxExclusive: 2.5, points: 6 },
      { minInclusive: 2.5, maxExclusive: 3.5, points: 4 },
      { minInclusive: 3.5, maxInclusive: 4.5, points: 2 },
      { minExclusive: 4.5, maxExclusive: 7, points: 0 },
      { minInclusive: 7, maxInclusive: 8, points: -2 },
      { minExclusive: 8, maxInclusive: 9, points: -4 },
      { minExclusive: 9, points: -6 },
    ],
    ...SHARED_FIELDING,
    threeCatchBonus: 4,
  },

  TEST: {
    format: 'TEST',
    pointsPerRun: 1,
    fourBonus: 4,
    sixBonus: 6,
    duckPenalty: -4,
    battingMilestones: [
      { runs: 25, extra: 4 },
      { runs: 50, extra: 8 },
      { runs: 75, extra: 12 },
      { runs: 100, extra: 16 },
      { runs: 125, extra: 20 },
      { runs: 150, extra: 24 },
    ],
    strikeRateMinBalls: null,
    strikeRateBands: [],
    pointsPerWicket: 20,
    bowledOrLbwBonus: 8,
    wicketHauls: [
      { wickets: 2, extra: 0 },
      { wickets: 3, extra: 0 },
      { wickets: 4, extra: 4 },
      { wickets: 5, extra: 8 },
      { wickets: 6, extra: 12 },
    ],
    maidenBonus: 0,
    dotsPerPoint: null,
    pointsPerDotGroup: 0,
    economyMinOvers: null,
    economyBands: [],
    ...SHARED_FIELDING,
    /** Confirmed: no 3-catch bonus in Test */
    threeCatchBonus: null,
  },

  T10: {
    format: 'T10',
    pointsPerRun: 1,
    fourBonus: 4,
    sixBonus: 6,
    duckPenalty: -2,
    battingMilestones: [
      { runs: 25, extra: 8 },
      { runs: 50, extra: 12 },
      { runs: 75, extra: 16 },
      { runs: 100, extra: 20 },
    ],
    strikeRateMinBalls: 5,
    strikeRateBands: [
      { minExclusive: 190, points: 6 },
      { minExclusive: 170, maxInclusive: 190, points: 4 },
      { minInclusive: 150, maxInclusive: 170, points: 2 },
      { minExclusive: 80, maxExclusive: 150, points: 0 },
      { minInclusive: 70, maxInclusive: 80, points: -2 },
      { minInclusive: 60, maxExclusive: 70, points: -4 },
      { maxExclusive: 60, points: -6 },
    ],
    pointsPerWicket: 30,
    bowledOrLbwBonus: 8,
    wicketHauls: [
      { wickets: 2, extra: 4 },
      { wickets: 3, extra: 8 },
      { wickets: 4, extra: 12 },
      { wickets: 5, extra: 16 },
      { wickets: 6, extra: 16 },
    ],
    maidenBonus: 16,
    dotsPerPoint: 1,
    pointsPerDotGroup: 1,
    economyMinOvers: 1,
    economyBands: [
      { maxExclusive: 7, points: 6 },
      { minInclusive: 7, maxExclusive: 8, points: 4 },
      { minInclusive: 8, maxInclusive: 9, points: 2 },
      { minExclusive: 9, maxExclusive: 14, points: 0 },
      { minInclusive: 14, maxInclusive: 15, points: -2 },
      { minExclusive: 15, maxInclusive: 16, points: -4 },
      { minExclusive: 16, points: -6 },
    ],
    ...SHARED_FIELDING,
    threeCatchBonus: 4,
  },

  HUNDRED: {
    format: 'HUNDRED',
    pointsPerRun: 1,
    fourBonus: 4,
    sixBonus: 6,
    duckPenalty: -2,
    battingMilestones: [
      { runs: 25, extra: 4 },
      { runs: 50, extra: 8 },
      { runs: 75, extra: 12 },
      { runs: 100, extra: 16 },
    ],
    /** SR not applicable */
    strikeRateMinBalls: null,
    strikeRateBands: [],
    /** Bowling = T10 without maidens; economy N/A */
    pointsPerWicket: 30,
    bowledOrLbwBonus: 8,
    wicketHauls: [
      { wickets: 2, extra: 4 },
      { wickets: 3, extra: 8 },
      { wickets: 4, extra: 12 },
      { wickets: 5, extra: 16 },
      { wickets: 6, extra: 16 },
    ],
    maidenBonus: null,
    dotsPerPoint: 1,
    pointsPerDotGroup: 1,
    economyMinOvers: null,
    economyBands: [],
    ...SHARED_FIELDING,
    threeCatchBonus: 4,
  },
};

export const CAPTAIN_MULTIPLIER = 2;
export const VICE_CAPTAIN_MULTIPLIER = 1.5;
export const PLAYING_XI_BONUS = 4;
export const SUBSTITUTE_BONUS = 4;
export const NOT_PLAYING_PENALTY = -4;
