/**
 * Offline unit test for scorecard parser + fantasy points engine.
 * Run: npx tsx scripts/test-score-engine-offline.ts
 */
import { parseScorecardToPlayerStats } from '../src/modules/fantasy/points/scorecard.parser.js';
import { scorePlayer } from '../src/modules/fantasy/points/points.calculator.js';
import type { ScorecardResponse } from '../src/modules/fantasy/points/scorecard.types.js';

const fixture: ScorecardResponse = {
  scoreCard: [
    {
      batTeamDetails: {
        batTeamId: 1,
        batsmenData: {
          bat_1: {
            batId: 101,
            batName: 'Rohit Sharma',
            runs: 56,
            balls: 38,
            fours: 4,
            sixes: 3,
            outDesc: 'c Kohli b Bumrah',
          },
          bat_2: {
            batId: 102,
            batName: 'Virat Kohli',
            runs: 0,
            balls: 3,
            fours: 0,
            sixes: 0,
            outDesc: 'lbw b Bumrah',
          },
          bat_3: {
            batId: 103,
            batName: 'Surya Kumar',
            runs: 28,
            balls: 20,
            fours: 2,
            sixes: 1,
            outDesc: 'not out',
          },
        },
      },
      bowlTeamDetails: {
        bowlTeamId: 2,
        bowlersData: {
          bowl_1: {
            bowlerId: 201,
            bowlName: 'Jasprit Bumrah',
            overs: 4,
            maidens: 1,
            runs: 22,
            wickets: 2,
            dots: 10,
          },
        },
      },
    },
  ],
};

const known = [
  { playerId: 101, name: 'Rohit Sharma' },
  { playerId: 102, name: 'Virat Kohli' },
  { playerId: 103, name: 'Surya Kumar' },
  { playerId: 201, name: 'Jasprit Bumrah' },
];

function assert(cond: boolean, msg: string) {
  if (!cond) throw new Error(`FAIL: ${msg}`);
  console.log(`OK: ${msg}`);
}

const stats = parseScorecardToPlayerStats(fixture, known);
assert(stats.length >= 4, `parsed ${stats.length} players`);

const rohit = stats.find((p) => p.playerId === 101)!;
const kohli = stats.find((p) => p.playerId === 102)!;
const bumrah = stats.find((p) => p.playerId === 201)!;

assert(rohit.runs === 56 && rohit.fours === 4 && rohit.sixes === 3, 'Rohit batting stats');
assert(kohli.isOut && kohli.runs === 0, 'Kohli duck');
assert(bumrah.wickets === 2 && bumrah.maidens === 1 && bumrah.dotBalls === 10, 'Bumrah bowling');
assert(bumrah.bowledOrLbwWickets >= 1, 'Bumrah LBW credited');
assert(kohli.catches >= 1 || bumrah.catches >= 0, 'catch parse ran');
// Kohli should get catch for Rohit dismissal "c Kohli b Bumrah"
assert((stats.find((p) => p.playerId === 102)?.catches ?? 0) >= 1, 'Kohli catch +1');

const rohitPts = scorePlayer({
  format: 'T20',
  role: 'BAT',
  lineupStatus: 'playing_xi',
  stats: {
    runs: rohit.runs,
    ballsFaced: rohit.ballsFaced,
    fours: rohit.fours,
    sixes: rohit.sixes,
    isOut: rohit.isOut,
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
  },
});

// 56 runs + 4*4 fours + 3*6 sixes + milestone 50(+8) + XI(+4) + SR ~147 (+2)
// = 56 + 16 + 18 + 8 + 4 + 2 = 104
assert(rohitPts.total === 104, `Rohit T20 points expected 104 got ${rohitPts.total}`);
console.log('Rohit breakdown', rohitPts.breakdown);

const kohliPts = scorePlayer({
  format: 'T20',
  role: 'BAT',
  lineupStatus: 'playing_xi',
  stats: {
    runs: 0,
    ballsFaced: 3,
    fours: 0,
    sixes: 0,
    isOut: true,
    wickets: 0,
    bowledOrLbwWickets: 0,
    maidens: 0,
    dotBalls: 0,
    oversBowled: 0,
    runsConceded: 0,
    catches: 1,
    stumpings: 0,
    runOutsDirect: 0,
    runOutsShared: 0,
  },
});
// duck -2 + catch 8 + XI 4 = 10
assert(kohliPts.total === 10, `Kohli points expected 10 got ${kohliPts.total}`);

const bumrahPts = scorePlayer({
  format: 'T20',
  role: 'BOWL',
  lineupStatus: 'playing_xi',
  stats: {
    runs: 0,
    ballsFaced: 0,
    fours: 0,
    sixes: 0,
    isOut: false,
    wickets: bumrah.wickets,
    bowledOrLbwWickets: bumrah.bowledOrLbwWickets,
    maidens: bumrah.maidens,
    dotBalls: bumrah.dotBalls,
    oversBowled: bumrah.oversBowled,
    runsConceded: bumrah.runsConceded,
    catches: 0,
    stumpings: 0,
    runOutsDirect: 0,
    runOutsShared: 0,
  },
});
console.log('Bumrah total', bumrahPts.total, bumrahPts.breakdown);
assert(bumrahPts.total > 50, `Bumrah should score well, got ${bumrahPts.total}`);

console.log('\nOFFLINE SCORE ENGINE TEST PASSED');
