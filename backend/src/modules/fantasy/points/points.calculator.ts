import { normalizeMatchFormat } from './points.format.js';
import {
  CAPTAIN_MULTIPLIER,
  FORMAT_RULES,
  NOT_PLAYING_PENALTY,
  PLAYING_XI_BONUS,
  SUBSTITUTE_BONUS,
  VICE_CAPTAIN_MULTIPLIER,
  type EconomyBand,
  type FormatPointsRules,
  type StrikeRateBand,
} from './points.rules.js';
import type {
  FantasyRole,
  LineupStatus,
  MatchFormat,
  PlayerMatchStats,
  PointsBreakdown,
  ScorePlayerInput,
  ScorePlayerResult,
} from './points.types.js';

function emptyStats(): PlayerMatchStats {
  return {
    runs: 0,
    ballsFaced: 0,
    fours: 0,
    sixes: 0,
    isOut: false,
    wickets: 0,
    bowledOrLbwWickets: 0,
    maidens: 0,
    dotBalls: 0,
    oversBowled: 0,
    runsConceded: 0,
    catches: 0,
    stumpings: 0,
    runOutsDirect: 0,
    runOutsShared: 0,
  };
}

function appliesDuckAndStrikeRate(role: FantasyRole): boolean {
  return role === 'WK' || role === 'BAT' || role === 'AR';
}

function milestoneExtra(runs: number, rules: FormatPointsRules): number {
  let best = 0;
  for (const m of rules.battingMilestones) {
    if (runs >= m.runs && m.extra >= best) best = m.extra;
  }
  return best;
}

function haulExtra(wickets: number, rules: FormatPointsRules): number {
  let best = 0;
  for (const h of rules.wicketHauls) {
    if (wickets >= h.wickets && h.extra >= best) best = h.extra;
  }
  return best;
}

function bandPoints(
  value: number,
  bands: Array<StrikeRateBand | EconomyBand>,
): number {
  for (const b of bands) {
    if (b.minInclusive !== undefined && value < b.minInclusive) continue;
    if (b.minExclusive !== undefined && value <= b.minExclusive) continue;
    if (b.maxInclusive !== undefined && value > b.maxInclusive) continue;
    if (b.maxExclusive !== undefined && value >= b.maxExclusive) continue;
    return b.points;
  }
  return 0;
}

/** Cricket overs (e.g. 3.2) → decimal overs for economy (3 + 2/6) */
export function cricketOversToDecimal(overs: number): number {
  if (!Number.isFinite(overs) || overs <= 0) return 0;
  const whole = Math.floor(overs);
  const balls = Math.round((overs - whole) * 10);
  const safeBalls = Math.min(5, Math.max(0, balls));
  return whole + safeBalls / 6;
}

export function calcStrikeRate(runs: number, ballsFaced: number): number {
  if (ballsFaced <= 0) return 0;
  return (runs / ballsFaced) * 100;
}

export function calcEconomy(runsConceded: number, oversBowled: number): number {
  const decimal = cricketOversToDecimal(oversBowled);
  if (decimal <= 0) return 0;
  return runsConceded / decimal;
}

function battingPoints(
  stats: PlayerMatchStats,
  role: FantasyRole,
  rules: FormatPointsRules,
): Pick<
  PointsBreakdown,
  | 'battingRuns'
  | 'battingBoundaries'
  | 'battingMilestones'
  | 'battingDuck'
  | 'battingStrikeRate'
> {
  const battingRuns = stats.runs * rules.pointsPerRun;
  const battingBoundaries =
    stats.fours * rules.fourBonus + stats.sixes * rules.sixBonus;
  const battingMilestones = milestoneExtra(stats.runs, rules);

  let battingDuck = 0;
  if (appliesDuckAndStrikeRate(role) && stats.isOut && stats.runs === 0) {
    battingDuck = rules.duckPenalty;
  }

  let battingStrikeRate = 0;
  if (
    appliesDuckAndStrikeRate(role) &&
    rules.strikeRateMinBalls != null &&
    stats.ballsFaced >= rules.strikeRateMinBalls
  ) {
    const sr = calcStrikeRate(stats.runs, stats.ballsFaced);
    battingStrikeRate = bandPoints(sr, rules.strikeRateBands);
  }

  return {
    battingRuns,
    battingBoundaries,
    battingMilestones,
    battingDuck,
    battingStrikeRate,
  };
}

function bowlingPoints(
  stats: PlayerMatchStats,
  rules: FormatPointsRules,
): Pick<
  PointsBreakdown,
  | 'bowlingWickets'
  | 'bowlingWicketBonus'
  | 'bowlingHaul'
  | 'bowlingMaidens'
  | 'bowlingDots'
  | 'bowlingEconomy'
> {
  const bowlingWickets = stats.wickets * rules.pointsPerWicket;
  const bowlingWicketBonus = stats.bowledOrLbwWickets * rules.bowledOrLbwBonus;
  const bowlingHaul = haulExtra(stats.wickets, rules);

  let bowlingMaidens = 0;
  if (rules.maidenBonus != null && rules.maidenBonus > 0) {
    bowlingMaidens = stats.maidens * rules.maidenBonus;
  }

  let bowlingDots = 0;
  if (rules.dotsPerPoint != null && rules.dotsPerPoint > 0) {
    bowlingDots =
      Math.floor(stats.dotBalls / rules.dotsPerPoint) * rules.pointsPerDotGroup;
  }

  let bowlingEconomy = 0;
  if (
    rules.economyMinOvers != null &&
    cricketOversToDecimal(stats.oversBowled) >= rules.economyMinOvers
  ) {
    const eco = calcEconomy(stats.runsConceded, stats.oversBowled);
    bowlingEconomy = bandPoints(eco, rules.economyBands);
  }

  return {
    bowlingWickets,
    bowlingWicketBonus,
    bowlingHaul,
    bowlingMaidens,
    bowlingDots,
    bowlingEconomy,
  };
}

function fieldingPoints(
  stats: PlayerMatchStats,
  rules: FormatPointsRules,
): number {
  let pts =
    stats.catches * rules.catchPoints +
    stats.stumpings * rules.stumpingPoints +
    stats.runOutsDirect * rules.runOutDirectPoints +
    stats.runOutsShared * rules.runOutSharedPoints;

  if (
    rules.threeCatchBonus != null &&
    rules.threeCatchBonus > 0 &&
    stats.catches >= 3
  ) {
    pts += rules.threeCatchBonus;
  }

  return pts;
}

function lineupPoints(status: ScorePlayerInput['lineupStatus']): number {
  if (status === 'playing_xi') return PLAYING_XI_BONUS;
  if (status === 'substitute') return SUBSTITUTE_BONUS;
  return NOT_PLAYING_PENALTY;
}

function multiplierFor(input: ScorePlayerInput): number {
  if (input.isCaptain) return CAPTAIN_MULTIPLIER;
  if (input.isViceCaptain) return VICE_CAPTAIN_MULTIPLIER;
  return 1;
}

/**
 * Score one fantasy-selected player for a match.
 * Negative totals are allowed.
 *
 * Not playing → only −4 (no match performance points).
 * Playing XI / substitute → lineup bonus + full batting/bowling/fielding/SR/economy.
 */
export function scorePlayer(input: ScorePlayerInput): ScorePlayerResult {
  const format: MatchFormat = normalizeMatchFormat(String(input.format));
  const rules = FORMAT_RULES[format];
  const multiplier = multiplierFor(input);

  if (input.lineupStatus === 'not_playing') {
    const subtotal = NOT_PLAYING_PENALTY;
    const total = subtotal * multiplier;
    const breakdown: PointsBreakdown = {
      lineup: NOT_PLAYING_PENALTY,
      battingRuns: 0,
      battingBoundaries: 0,
      battingMilestones: 0,
      battingDuck: 0,
      battingStrikeRate: 0,
      bowlingWickets: 0,
      bowlingWicketBonus: 0,
      bowlingHaul: 0,
      bowlingMaidens: 0,
      bowlingDots: 0,
      bowlingEconomy: 0,
      fielding: 0,
      subtotal,
      multiplier,
      total,
    };
    return { format, breakdown, total };
  }

  const stats = { ...emptyStats(), ...input.stats };
  const bat = battingPoints(stats, input.role, rules);
  const bowl = bowlingPoints(stats, rules);
  const fielding = fieldingPoints(stats, rules);
  const lineup = lineupPoints(input.lineupStatus);

  const subtotal =
    lineup +
    bat.battingRuns +
    bat.battingBoundaries +
    bat.battingMilestones +
    bat.battingDuck +
    bat.battingStrikeRate +
    bowl.bowlingWickets +
    bowl.bowlingWicketBonus +
    bowl.bowlingHaul +
    bowl.bowlingMaidens +
    bowl.bowlingDots +
    bowl.bowlingEconomy +
    fielding;

  const total = subtotal * multiplier;

  return {
    format,
    breakdown: {
      lineup,
      ...bat,
      ...bowl,
      fielding,
      subtotal,
      multiplier,
      total,
    },
    total,
  };
}

export function scoreFantasyTeam(input: {
  format: MatchFormat | string;
  players: Array<{
    role: FantasyRole;
    lineupStatus: LineupStatus;
    isCaptain?: boolean;
    isViceCaptain?: boolean;
    stats: PlayerMatchStats;
  }>;
}): { players: ScorePlayerResult[]; total: number } {
  const players = input.players.map((p) =>
    scorePlayer({
      format: input.format,
      role: p.role,
      lineupStatus: p.lineupStatus,
      isCaptain: p.isCaptain,
      isViceCaptain: p.isViceCaptain,
      stats: p.stats,
    }),
  );
  const total = players.reduce((sum, p) => sum + p.total, 0);
  return { players, total };
}
