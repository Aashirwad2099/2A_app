/**
 * Manual verification of fantasy points calculator.
 * Run: npx tsx scripts/verify-points.ts
 */
import {
  normalizeMatchFormat,
  scorePlayer,
  type PlayerMatchStats,
} from '../src/modules/fantasy/points/index.js';

function assert(cond: boolean, msg: string): void {
  if (!cond) throw new Error(`FAIL: ${msg}`);
  console.log(`OK: ${msg}`);
}

function baseStats(partial: Partial<PlayerMatchStats> = {}): PlayerMatchStats {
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
    ...partial,
  };
}

// Format normalize
assert(normalizeMatchFormat('T20') === 'T20', 'normalize T20');
assert(normalizeMatchFormat('ODI') === 'ODI', 'normalize ODI');
assert(normalizeMatchFormat('Test') === 'TEST', 'normalize Test');
assert(normalizeMatchFormat('T10') === 'T10', 'normalize T10');
assert(normalizeMatchFormat('The Hundred') === 'HUNDRED', 'normalize Hundred');

// Not playing → -4 only (means 0 match contribution)
{
  const r = scorePlayer({
    format: 'T20',
    role: 'BAT',
    lineupStatus: 'not_playing',
    stats: baseStats({ runs: 50, fours: 5 }),
  });
  assert(r.total === -4, `not playing = -4 (got ${r.total})`);
}

// Captain on not playing → -8
{
  const r = scorePlayer({
    format: 'T20',
    role: 'BAT',
    lineupStatus: 'not_playing',
    isCaptain: true,
    stats: baseStats(),
  });
  assert(r.total === -8, `captain not playing = -8 (got ${r.total})`);
}

// T20 batting: 25 runs, 2 fours, 1 six, playing XI
// runs 25 + fours 8 + six 6 + milestone 4 + XI 4 = 47
{
  const r = scorePlayer({
    format: 'T20',
    role: 'BAT',
    lineupStatus: 'playing_xi',
    stats: baseStats({ runs: 25, ballsFaced: 20, fours: 2, sixes: 1 }),
  });
  assert(r.breakdown.battingRuns === 25, 't20 runs');
  assert(r.breakdown.battingBoundaries === 2 * 4 + 6, 't20 boundaries');
  assert(r.breakdown.battingMilestones === 4, 't20 milestone 25');
  assert(r.breakdown.lineup === 4, 'playing xi +4');
  assert(r.total === 25 + 8 + 6 + 4 + 4, `t20 total (got ${r.total})`);
}

// Duck BAT -2; BOWL no duck
{
  const bat = scorePlayer({
    format: 'T20',
    role: 'BAT',
    lineupStatus: 'playing_xi',
    stats: baseStats({ runs: 0, isOut: true }),
  });
  assert(bat.breakdown.battingDuck === -2, 'bat duck -2');

  const bowl = scorePlayer({
    format: 'T20',
    role: 'BOWL',
    lineupStatus: 'playing_xi',
    stats: baseStats({ runs: 0, isOut: true }),
  });
  assert(bowl.breakdown.battingDuck === 0, 'bowler no duck');
}

// Test: no 3-catch bonus; ODI has it
{
  const test = scorePlayer({
    format: 'TEST',
    role: 'BAT',
    lineupStatus: 'playing_xi',
    stats: baseStats({ catches: 3 }),
  });
  assert(test.breakdown.fielding === 24, `test 3 catches no bonus (got ${test.breakdown.fielding})`);

  const odi = scorePlayer({
    format: 'ODI',
    role: 'BAT',
    lineupStatus: 'playing_xi',
    stats: baseStats({ catches: 3 }),
  });
  assert(odi.breakdown.fielding === 28, `odi 3 catches +bonus (got ${odi.breakdown.fielding})`);
}

// T10 dots +1 each; ODI dots /3
{
  const t10 = scorePlayer({
    format: 'T10',
    role: 'BOWL',
    lineupStatus: 'playing_xi',
    stats: baseStats({ dotBalls: 5, oversBowled: 1, runsConceded: 10 }),
  });
  assert(t10.breakdown.bowlingDots === 5, `t10 dots (got ${t10.breakdown.bowlingDots})`);

  const odi = scorePlayer({
    format: 'ODI',
    role: 'BOWL',
    lineupStatus: 'playing_xi',
    stats: baseStats({ dotBalls: 13, oversBowled: 5, runsConceded: 20 }),
  });
  assert(odi.breakdown.bowlingDots === 4, `odi dots floor(13/3)=4 (got ${odi.breakdown.bowlingDots})`);
}

// Hundred: no maiden, no SR, batting like T20
{
  const r = scorePlayer({
    format: 'HUNDRED',
    role: 'BAT',
    lineupStatus: 'substitute',
    stats: baseStats({
      runs: 30,
      ballsFaced: 20,
      fours: 1,
      sixes: 1,
      maidens: 2,
      wickets: 2,
      bowledOrLbwWickets: 1,
      dotBalls: 3,
    }),
  });
  assert(r.breakdown.lineup === 4, 'sub +4');
  assert(r.breakdown.battingStrikeRate === 0, 'hundred no SR');
  assert(r.breakdown.bowlingMaidens === 0, 'hundred no maiden');
  assert(r.breakdown.bowlingDots === 3, 'hundred dots like T10');
  assert(r.breakdown.bowlingHaul === 4, 'hundred 2-wkt haul like T10');
}

// VC multiplier 1.5
{
  const r = scorePlayer({
    format: 'T20',
    role: 'BAT',
    lineupStatus: 'playing_xi',
    isViceCaptain: true,
    stats: baseStats({ runs: 10 }),
  });
  // 10 runs + XI 4 = 14 * 1.5 = 21
  assert(r.total === 21, `VC x1.5 (got ${r.total})`);
}

// Negative total allowed (duck + not enough elsewhere)
{
  const r = scorePlayer({
    format: 'ODI',
    role: 'BAT',
    lineupStatus: 'playing_xi',
    stats: baseStats({ runs: 0, isOut: true, ballsFaced: 1 }),
  });
  // XI +4 + duck -3 = 1 — need more negative
  const r2 = scorePlayer({
    format: 'ODI',
    role: 'BAT',
    lineupStatus: 'playing_xi',
    stats: baseStats({
      runs: 5,
      ballsFaced: 25,
      isOut: true,
    }),
  });
  // SR < 30 with 25 balls: 5/25*100=20 → -6; runs 5; XI 4 → 3 — still positive
  const r3 = scorePlayer({
    format: 'T20',
    role: 'BAT',
    lineupStatus: 'playing_xi',
    stats: baseStats({
      runs: 2,
      ballsFaced: 12,
      isOut: true,
      oversBowled: 2,
      runsConceded: 30,
    }),
  });
  // SR 16.67 < 50 → -6; runs 2; XI 4; eco >12 → -6 → 2-6+4-6 = -6
  assert(r3.total < 0, `negative allowed (got ${r3.total})`);
  void r;
  void r2;
}

console.log('\nAll point-system checks passed.');
