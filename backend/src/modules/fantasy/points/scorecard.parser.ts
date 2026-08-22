import type {
  AggregatedPlayerStats,
  ScorecardBatsman,
  ScorecardBowler,
  ScorecardInnings,
  ScorecardResponse,
} from './scorecard.types.js';

function num(v: unknown): number {
  const n = Number(v);
  return Number.isFinite(n) ? n : 0;
}

function idOf(v: unknown): number | null {
  const n = Number(v);
  return Number.isFinite(n) && n > 0 ? n : null;
}

function ensure(
  map: Map<number, AggregatedPlayerStats>,
  playerId: number,
): AggregatedPlayerStats {
  let row = map.get(playerId);
  if (!row) {
    row = {
      playerId,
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
      appeared: false,
    };
    map.set(playerId, row);
  }
  return row;
}

/** Merge cricket overs like 3.2 + 1.4 → 5.0 */
export function addCricketOvers(a: number, b: number): number {
  const toBalls = (o: number) => {
    const whole = Math.floor(o);
    const balls = Math.round((o - whole) * 10);
    return whole * 6 + Math.min(5, Math.max(0, balls));
  };
  const totalBalls = toBalls(a) + toBalls(b);
  const overs = Math.floor(totalBalls / 6);
  const balls = totalBalls % 6;
  return overs + balls / 10;
}

function batsmenFromInnings(inn: ScorecardInnings): ScorecardBatsman[] {
  if (Array.isArray(inn.batsman)) return inn.batsman;
  const data = inn.batTeamDetails?.batsmenData;
  if (data && typeof data === 'object') return Object.values(data);
  return [];
}

function bowlersFromInnings(inn: ScorecardInnings): ScorecardBowler[] {
  if (Array.isArray(inn.bowler)) return inn.bowler;
  const data = inn.bowlTeamDetails?.bowlersData;
  if (data && typeof data === 'object') return Object.values(data);
  return [];
}

/**
 * Parse dismissal text for fielding credits and bowled/LBW flag.
 * Examples:
 *  - "c Kohli b Bumrah"
 *  - "c & b Bumrah"
 *  - "lbw b Bumrah"
 *  - "b Bumrah"
 *  - "st Pant b Chahal"
 *  - "run out (Kohli)" / "run out (Kohli/Jadeja)"
 */
export function parseDismissal(outDesc: string | undefined | null): {
  isOut: boolean;
  isBowledOrLbw: boolean;
  catcherName: string | null;
  stumperName: string | null;
  runOutNames: string[];
} {
  const raw = String(outDesc || '').trim();
  const lower = raw.toLowerCase();

  if (!raw || lower === 'not out' || lower === 'retired hurt' || lower === 'retired not out') {
    return {
      isOut: false,
      isBowledOrLbw: false,
      catcherName: null,
      stumperName: null,
      runOutNames: [],
    };
  }

  const isBowledOrLbw =
    /\blbw\b/i.test(raw) ||
    (/^b\s+/i.test(raw) && !/\bc\b|\bst\b|\brun out\b/i.test(lower));

  let catcherName: string | null = null;
  let stumperName: string | null = null;
  const runOutNames: string[] = [];

  if (/^c\s*&\s*b\s+/i.test(raw)) {
    catcherName = '__BOWLER__';
  } else {
    const cMatch = raw.match(/^c\s+(.+?)\s+b\s+/i);
    if (cMatch?.[1]) catcherName = cMatch[1].trim();
  }

  const stMatch = raw.match(/^st\s+(.+?)\s+b\s+/i);
  if (stMatch?.[1]) stumperName = stMatch[1].trim();

  const roMatch = raw.match(/run\s*out\s*\(([^)]+)\)/i);
  if (roMatch?.[1]) {
    const parts = roMatch[1]
      .split(/[\/,&]/)
      .map((p) => p.trim())
      .filter(Boolean);
    runOutNames.push(...parts);
  }

  return {
    isOut: true,
    isBowledOrLbw,
    catcherName,
    stumperName,
    runOutNames,
  };
}

function normalizeName(name: string): string {
  return name
    .toLowerCase()
    .replace(/[^a-z\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function resolvePlayerIdByName(
  name: string,
  nameToId: Map<string, number>,
): number | null {
  const key = normalizeName(name);
  if (!key) return null;
  if (nameToId.has(key)) return nameToId.get(key)!;

  // last-name fallback
  const parts = key.split(' ');
  const last = parts[parts.length - 1];
  if (last && last.length > 2) {
    for (const [n, id] of nameToId) {
      if (n === last || n.endsWith(` ${last}`)) return id;
    }
  }
  return null;
}

export function parseScorecardToPlayerStats(
  payload: ScorecardResponse,
  knownPlayers: Array<{ playerId: number; name: string }>,
): AggregatedPlayerStats[] {
  const map = new Map<number, AggregatedPlayerStats>();
  const nameToId = new Map<string, number>();
  for (const p of knownPlayers) {
    nameToId.set(normalizeName(p.name), p.playerId);
  }

  const innings = payload.scoreCard || payload.scorecard || [];

  for (const inn of innings) {
    for (const bat of batsmenFromInnings(inn)) {
      const playerId =
        idOf(bat.batId) ?? idOf(bat.batsmanId) ?? idOf(bat.id) ?? null;
      if (!playerId) continue;
      const row = ensure(map, playerId);
      row.appeared = true;
      row.runs += num(bat.runs);
      row.ballsFaced += num(bat.balls ?? bat.ballsFaced);
      row.fours += num(bat.fours);
      row.sixes += num(bat.sixes);

      const dismissal = parseDismissal(bat.outDesc || bat.dismissal);
      if (dismissal.isOut) row.isOut = true;

      if (dismissal.catcherName === '__BOWLER__') {
        // credited below when we know bowler from same dismissal — skip name resolve
      } else if (dismissal.catcherName) {
        const cid = resolvePlayerIdByName(dismissal.catcherName, nameToId);
        if (cid) {
          const c = ensure(map, cid);
          c.appeared = true;
          c.catches += 1;
        }
      }

      if (dismissal.stumperName) {
        const sid = resolvePlayerIdByName(dismissal.stumperName, nameToId);
        if (sid) {
          const s = ensure(map, sid);
          s.appeared = true;
          s.stumpings += 1;
        }
      }

      if (dismissal.runOutNames.length === 1) {
        const rid = resolvePlayerIdByName(dismissal.runOutNames[0], nameToId);
        if (rid) {
          const r = ensure(map, rid);
          r.appeared = true;
          r.runOutsDirect += 1;
        }
      } else if (dismissal.runOutNames.length >= 2) {
        const lastTwo = dismissal.runOutNames.slice(-2);
        for (const nm of lastTwo) {
          const rid = resolvePlayerIdByName(nm, nameToId);
          if (rid) {
            const r = ensure(map, rid);
            r.appeared = true;
            r.runOutsShared += 1;
          }
        }
      }

      // c & b → catch to bowler: detect from outDesc
      if (/^c\s*&\s*b\s+/i.test(String(bat.outDesc || bat.dismissal || ''))) {
        const bowlName = String(bat.outDesc || '').replace(/^c\s*&\s*b\s+/i, '').trim();
        const bid = resolvePlayerIdByName(bowlName, nameToId);
        if (bid) {
          const b = ensure(map, bid);
          b.appeared = true;
          b.catches += 1;
        }
      }
    }

    for (const bowl of bowlersFromInnings(inn)) {
      const playerId =
        idOf(bowl.bowlerId) ?? idOf(bowl.bowlId) ?? idOf(bowl.id) ?? null;
      if (!playerId) continue;
      const row = ensure(map, playerId);
      row.appeared = true;
      row.wickets += num(bowl.wickets);
      row.maidens += num(bowl.maidens);
      row.runsConceded += num(bowl.runs);
      row.oversBowled = addCricketOvers(row.oversBowled, num(bowl.overs));
      row.dotBalls += num(bowl.dots ?? bowl.dotBalls);
    }
  }

  // Second pass: count bowled/LBW wickets from batting dismissals attributed to bowlers by name
  for (const inn of innings) {
    for (const bat of batsmenFromInnings(inn)) {
      const dismissal = parseDismissal(bat.outDesc || bat.dismissal);
      if (!dismissal.isBowledOrLbw) continue;
      const out = String(bat.outDesc || bat.dismissal || '');
      const m = out.match(/\bb\s+(.+)$/i);
      if (!m?.[1]) continue;
      const bowlerName = m[1].trim();
      const bid = resolvePlayerIdByName(bowlerName, nameToId);
      if (!bid) continue;
      const row = ensure(map, bid);
      row.appeared = true;
      row.bowledOrLbwWickets += 1;
    }
  }

  return [...map.values()];
}
