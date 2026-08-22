/**
 * Test RapidAPI key + scorecard → fantasy points engine.
 * Run: npx tsx --env-file=.env scripts/test-score-engine.ts
 */
import { config } from '../src/config/index.js';
import { fetchMatchesByType, fetchMatchScorecard } from '../src/modules/matches/cricbuzz.client.js';
import { parseScorecardToPlayerStats } from '../src/modules/fantasy/points/scorecard.parser.js';
import { scorePlayer } from '../src/modules/fantasy/points/points.calculator.js';
import { normalizeMatchFormat } from '../src/modules/fantasy/points/points.format.js';
import type { ScorecardResponse } from '../src/modules/fantasy/points/scorecard.types.js';

function collectMatches(payload: Awaited<ReturnType<typeof fetchMatchesByType>>) {
  const out: Array<{ id: number; format: string; state: string; desc: string; series: string }> =
    [];
  for (const t of payload.typeMatches ?? []) {
    for (const s of t.seriesMatches ?? []) {
      const wrapper = s.seriesAdWrapper;
      for (const m of wrapper?.matches ?? []) {
        const info = m.matchInfo;
        if (!info?.matchId) continue;
        out.push({
          id: info.matchId,
          format: String(info.matchFormat || ''),
          state: String(info.state || ''),
          desc: String(info.matchDesc || ''),
          series: String(info.seriesName || ''),
        });
      }
    }
  }
  return out;
}

async function main() {
  if (!config.cricbuzz.apiKey) {
    throw new Error('RAPIDAPI_KEY missing in .env');
  }
  console.log('API host:', config.cricbuzz.host);
  console.log('Key loaded:', `${config.cricbuzz.apiKey.slice(0, 6)}…${config.cricbuzz.apiKey.slice(-4)}`);

  let matches = collectMatches(await fetchMatchesByType('live'));
  console.log(`Live matches: ${matches.length}`);
  if (matches.length === 0) {
    matches = collectMatches(await fetchMatchesByType('recent'));
    console.log(`Recent matches (fallback): ${matches.length}`);
  }
  if (matches.length === 0) {
    throw new Error('No live/recent matches from Cricbuzz — cannot test scorecard');
  }

  const pick = matches[0];
  console.log(
    `\nUsing match ${pick.id} | ${pick.series} | ${pick.desc} | ${pick.format} | ${pick.state}`,
  );

  const format = normalizeMatchFormat(pick.format);
  console.log('Normalized format for scoring:', format);

  const scard = (await fetchMatchScorecard(pick.id)) as ScorecardResponse;
  const innings = scard.scoreCard || scard.scorecard || [];
  console.log(`Scorecard innings: ${innings.length}`);

  // Build name list from scorecard itself for fielding name resolve
  const known: Array<{ playerId: number; name: string }> = [];
  for (const inn of innings) {
    const bats = inn.batTeamDetails?.batsmenData
      ? Object.values(inn.batTeamDetails.batsmenData)
      : inn.batsman || [];
    for (const b of bats) {
      const id = Number(b.batId ?? b.batsmanId ?? b.id);
      const name = String(b.batName ?? b.name ?? '');
      if (id > 0 && name) known.push({ playerId: id, name });
    }
    const bowls = inn.bowlTeamDetails?.bowlersData
      ? Object.values(inn.bowlTeamDetails.bowlersData)
      : inn.bowler || [];
    for (const b of bowls) {
      const id = Number(b.bowlerId ?? b.bowlId ?? b.id);
      const name = String(b.bowlName ?? b.name ?? '');
      if (id > 0 && name) known.push({ playerId: id, name });
    }
  }

  const aggregated = parseScorecardToPlayerStats(scard, known);
  console.log(`Aggregated players with stats: ${aggregated.length}`);

  if (aggregated.length === 0) {
    console.log('Raw scorecard keys:', Object.keys(scard));
    throw new Error('Parser returned 0 players — scorecard shape may differ');
  }

  const ranked = aggregated
    .map((p) => {
      const scored = scorePlayer({
        format,
        role: 'BAT',
        lineupStatus: 'playing_xi',
        stats: {
          runs: p.runs,
          ballsFaced: p.ballsFaced,
          fours: p.fours,
          sixes: p.sixes,
          isOut: p.isOut,
          wickets: p.wickets,
          bowledOrLbwWickets: p.bowledOrLbwWickets,
          maidens: p.maidens,
          dotBalls: p.dotBalls,
          oversBowled: p.oversBowled,
          runsConceded: p.runsConceded,
          catches: p.catches,
          stumpings: p.stumpings,
          runOutsDirect: p.runOutsDirect,
          runOutsShared: p.runOutsShared,
        },
      });
      const name = known.find((k) => k.playerId === p.playerId)?.name || String(p.playerId);
      return { name, playerId: p.playerId, stats: p, total: scored.total, breakdown: scored.breakdown };
    })
    .sort((a, b) => b.total - a.total);

  console.log('\nTop 8 fantasy scores (role=BAT, +Playing XI bonus):');
  for (const row of ranked.slice(0, 8)) {
    console.log(
      `  ${row.total.toFixed(1).padStart(7)}  ${row.name.padEnd(22)}  R${row.stats.runs}(${row.stats.ballsFaced}) 4s=${row.stats.fours} 6s=${row.stats.sixes} W=${row.stats.wickets} C=${row.stats.catches}`,
    );
  }

  const sample = ranked[0];
  console.log('\nSample breakdown for #1:', sample.name);
  console.log(JSON.stringify(sample.breakdown, null, 2));
  console.log('\nSCORE ENGINE TEST PASSED');
}

main().catch((err) => {
  console.error('\nSCORE ENGINE TEST FAILED');
  console.error(err instanceof Error ? err.message : err);
  process.exit(1);
});
