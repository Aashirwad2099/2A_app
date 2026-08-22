import { getPool } from '../../config/database.js';
import { AppError } from '../../shared/errors/AppError.js';
import { logger } from '../../shared/utils/logger.js';
import { walletService } from '../wallet/index.js';
import { referralService } from '../referral/index.js';
import { mapStatus } from '../matches/matches.mapper.js';
import { getFantasyTeamPoints } from '../fantasy/points/points.repository.js';
import * as contestsService from './contests.service.js';
import * as joinRepository from './join.repository.js';
import { toRoomDto } from './join.mapper.js';
import { JOIN_LOCK_MINUTES } from './join.types.js';
import type {
  JoinContestResult,
  MyContestEntryDto,
  MyContestListItemDto,
  MyContestRoomDetailDto,
  RoomParticipantTeamPlayerDto,
} from './join.types.js';
import type { ContestDto } from './contests.types.js';

function assertJoinWindowOpen(startTime: Date | null): void {
  if (!startTime) {
    throw AppError.badRequest('Match start time is unknown; joining is closed');
  }
  const lockAt = startTime.getTime() - JOIN_LOCK_MINUTES * 60_000;
  if (Date.now() >= lockAt) {
    throw AppError.badRequest('Contest joining is closed (within 30 minutes of match start)');
  }
}

function prizeBreakdown(
  contest: ContestDto,
): Array<{ rank: number; label: string; amount: number }> {
  const winners = Math.max(1, contest.winners);
  if (winners === 1) {
    return [{ rank: 1, label: '1st winner', amount: contest.winningPrize }];
  }

  const weights = Array.from({ length: winners }, (_, i) => winners - i);
  const weightSum = weights.reduce((a, b) => a + b, 0);
  return weights.map((w, i) => ({
    rank: i + 1,
    label: `${i + 1}${i === 0 ? 'st' : i === 1 ? 'nd' : i === 2 ? 'rd' : 'th'} winner`,
    amount: Number(((contest.winningPrize * w) / weightSum).toFixed(2)),
  }));
}

export async function listContestsForMatch(matchId: number, userId: string) {
  const client = await getPool().connect();
  try {
    const match = await joinRepository.findMatchStartTime(client, matchId);
    if (!match) throw AppError.notFound('Match not found');

    const contests = await contestsService.listActiveContests();
    const stats = await joinRepository.listMatchContestParticipation(client, matchId);
    const myEntries = await joinRepository.listUserEntriesForMatch(client, userId, matchId);
    const statsMap = new Map(stats.map((s) => [s.contest_id, s]));

    return contests.map((c) => {
      const s = statsMap.get(c.id);
      const myCount = myEntries.filter(
        (e) => e.room.contest_id === c.id && e.status === 'active',
      ).length;
      return {
        ...c,
        totalParticipants: Number(s?.total_participants ?? 0),
        totalRooms: Number(s?.total_rooms ?? 0),
        filledSpots: Number(s?.filled_spots ?? 0),
        myJoinedCount: myCount,
      };
    });
  } finally {
    client.release();
  }
}

export async function getContestDetailForMatch(
  matchId: number,
  contestId: string,
  userId: string,
) {
  const client = await getPool().connect();
  try {
    const match = await joinRepository.findMatchStartTime(client, matchId);
    if (!match) throw AppError.notFound('Match not found');

    const contest = await contestsService.getActiveContestById(contestId);
    const stats = await joinRepository.getMatchContestParticipation(client, matchId, contestId);
    const myEntries = (
      await joinRepository.listUserEntriesForMatch(client, userId, matchId)
    ).filter((e) => e.room.contest_id === contestId);

    return {
      contest,
      matchId,
      matchStartTime: match.start_time ? match.start_time.toISOString() : null,
      totalParticipants: Number(stats.total_participants),
      totalRooms: Number(stats.total_rooms),
      openRooms: Number(stats.open_rooms),
      filledSpots: Number(stats.filled_spots),
      prizeBreakdown: prizeBreakdown(contest),
      myEntries: myEntries.map((row) => ({
        entryId: row.id,
        roomId: row.room_id,
        fantasyTeamId: row.fantasy_team_id,
        entryFee: Number(row.entry_fee),
        status: row.status,
        room: toRoomDto(row.room),
        createdAt: row.created_at.toISOString(),
      })),
    };
  } finally {
    client.release();
  }
}

export async function joinContests(input: {
  userId: string;
  matchId: number;
  contestId: string;
  fantasyTeamId: string;
  quantity: number;
}): Promise<JoinContestResult> {
  const client = await getPool().connect();

  try {
    await client.query('BEGIN');

    const match = await joinRepository.findMatchStartTime(client, input.matchId);
    if (!match) throw AppError.notFound('Match not found');
    assertJoinWindowOpen(match.start_time);

    const template = await joinRepository.findActiveTemplate(client, input.contestId);
    if (!template) throw AppError.notFound('Contest template not found or inactive');

    const team = await joinRepository.findFantasyTeamForUserMatch(client, {
      teamId: input.fantasyTeamId,
      userId: input.userId,
      matchId: input.matchId,
    });
    if (!team) {
      throw AppError.badRequest('Fantasy team not found for this match');
    }

    if (!template.allow_multiple_teams) {
      const existing = await joinRepository.findUserJoinedTeamForMatchContest(client, {
        userId: input.userId,
        matchId: input.matchId,
        contestId: input.contestId,
      });
      if (existing && existing.fantasy_team_id !== input.fantasyTeamId) {
        throw AppError.badRequest(
          'You can join this contest with only one team. Multi-team entry is not enabled for this contest.',
        );
      }
    }

    const entryFee = Number(template.entry_fee);
    const winningPrize = Number(template.winning_prize);
    const totalDebited = entryFee * input.quantity;

    const wallet = await walletService.debitDeposit(client, {
      userId: input.userId,
      amount: totalDebited,
      referenceType: 'contest_join',
      note: `Joined ${input.quantity}× ${template.type} @ ₹${entryFee}`,
    });

    const joinedRooms = [];

    for (let i = 0; i < input.quantity; i += 1) {
      let room = await joinRepository.findOpenRoomForUser(client, {
        matchId: input.matchId,
        contestId: input.contestId,
        userId: input.userId,
      });

      if (!room) {
        room = await joinRepository.createRoom(client, {
          contestId: template.id,
          matchId: input.matchId,
          type: template.type,
          entryFee,
          winningPrize,
          totalSpots: template.total_spots,
          prizeType: template.prize_type,
        });
      }

      const { room: updated, entry } = await joinRepository.addEntryToRoom(client, {
        roomId: room.id,
        userId: input.userId,
        fantasyTeamId: input.fantasyTeamId,
        entryFee,
      });

      await referralService.createPendingForEntry(client, {
        referredUserId: input.userId,
        contestEntryId: entry.id,
        roomId: updated.id,
        entryFee,
        totalSpots: updated.total_spots,
        winningPrize: Number(updated.winning_prize),
      });

      if (updated.status === 'full') {
        await referralService.payPendingForRoom(client, updated.id);
      }

      joinedRooms.push(toRoomDto(updated));
    }

    await client.query('COMMIT');

    return {
      rooms: joinedRooms,
      wallet: {
        deposit: wallet.deposit,
        winning: wallet.winning,
        affiliation: wallet.affiliation,
        total: wallet.total,
      },
      quantity: input.quantity,
      totalDebited,
    };
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }
}

export async function listMyEntries(
  userId: string,
  matchId: number,
): Promise<MyContestEntryDto[]> {
  const client = await getPool().connect();
  try {
    const rows = await joinRepository.listUserEntriesForMatch(client, userId, matchId);
    return rows.map((row) => ({
      entryId: row.id,
      roomId: row.room_id,
      fantasyTeamId: row.fantasy_team_id,
      entryFee: Number(row.entry_fee),
      status: row.status,
      room: toRoomDto(row.room),
      createdAt: row.created_at.toISOString(),
    }));
  } finally {
    client.release();
  }
}

export async function listMyContests(userId: string): Promise<MyContestListItemDto[]> {
  const client = await getPool().connect();
  try {
    const rows = await joinRepository.listAllUserContestEntries(client, userId);
    const items: MyContestListItemDto[] = [];
    for (const row of rows) {
      const pts = await getFantasyTeamPoints(row.fantasy_team_id);
      items.push({
        entryId: row.id,
        roomId: row.room_id,
        fantasyTeamId: row.fantasy_team_id,
        fantasyTeamName: row.fantasy_team_name,
        entryFee: Number(row.entry_fee),
        status: row.status,
        rank: row.rank ?? null,
        prizeAmount: Number(row.prize_amount ?? 0),
        room: toRoomDto(row.room),
        createdAt: row.created_at.toISOString(),
        pointsTotal: pts ? Number(pts.total_points) : null,
        pointsUpdatedAt: pts ? pts.updated_at.toISOString() : null,
        match: {
          id: Number(row.match_id),
          seriesName: row.series_name,
          matchDesc: row.match_desc,
          status: mapStatus(row.match_state, row.match_is_live),
          statusText: row.match_status_text,
          startTime: row.match_start_time ? row.match_start_time.toISOString() : null,
          team1Name: row.team1_name,
          team1ShortName: row.team1_short_name,
          team2Name: row.team2_name,
          team2ShortName: row.team2_short_name,
        },
      });
    }
    return items;
  } finally {
    client.release();
  }
}

export async function getMyContestRoom(
  userId: string,
  roomId: string,
): Promise<MyContestRoomDetailDto> {
  const client = await getPool().connect();
  try {
    const myEntry = await joinRepository.findUserActiveEntryInRoom(client, userId, roomId);
    if (!myEntry) {
      throw AppError.forbidden('You have not joined this contest room');
    }

    const room = await joinRepository.findRoomById(client, roomId);
    if (!room) {
      throw AppError.notFound('Contest room not found');
    }

    const match = await joinRepository.findMatchMetaForRoom(client, Number(room.match_id));
    if (!match) throw AppError.notFound('Match not found');

    const matchStatus = mapStatus(match.state, match.is_live);
    const isCancelledRoom = room.status === 'cancelled' || matchStatus === 'cancelled';
    const teamsRevealed = matchStatus === 'completed';
    const participants = await joinRepository.listRoomParticipants(client, roomId);

    const teamIdsToLoad = participants
      .filter((p) => teamsRevealed || p.user_id === userId)
      .map((p) => p.fantasy_team_id);

    const playerRows = await joinRepository.listPlayersForFantasyTeams(
      client,
      Number(room.match_id),
      [...new Set(teamIdsToLoad)],
    );

    const playersByTeam = new Map<string, RoomParticipantTeamPlayerDto[]>();
    for (const row of playerRows) {
      const participant = participants.find((p) => p.fantasy_team_id === row.fantasy_team_id);
      const isTeam1 = String(match.team1_id) === String(row.team_id);
      const player: RoomParticipantTeamPlayerDto = {
        playerId: Number(row.player_id),
        teamId: Number(row.team_id),
        teamName: isTeam1 ? match.team1_name : match.team2_name,
        teamShortName: isTeam1 ? match.team1_short_name : match.team2_short_name,
        name: row.name,
        role: row.role,
        isCaptain: participant
          ? String(participant.captain_player_id) === String(row.player_id)
          : false,
        isViceCaptain: participant
          ? String(participant.vice_captain_player_id) === String(row.player_id)
          : false,
      };
      const list = playersByTeam.get(row.fantasy_team_id) ?? [];
      list.push(player);
      playersByTeam.set(row.fantasy_team_id, list);
    }

    const participantDtos = await Promise.all(
      participants.map(async (p) => {
        const isMe = p.user_id === userId;
        const canSeeTeam = teamsRevealed || isMe;
        const pts = await getFantasyTeamPoints(p.fantasy_team_id);
        const prizeAmount = Number(p.prize_amount ?? 0);
        const rank = p.rank == null ? null : Number(p.rank);
        return {
          entryId: p.id,
          userId: p.user_id,
          username: p.username,
          isMe,
          fantasyTeamId: p.fantasy_team_id,
          fantasyTeamName: p.fantasy_team_name,
          teamsRevealed: canSeeTeam,
          pointsTotal: pts ? Number(pts.total_points) : null,
          rank,
          prizeAmount,
          entryStatus: p.status,
          isWinner: rank === 1 && prizeAmount > 0,
          players: canSeeTeam ? playersByTeam.get(p.fantasy_team_id) ?? [] : null,
        };
      }),
    );

    participantDtos.sort((a, b) => {
      if (a.rank != null && b.rank != null) return a.rank - b.rank;
      if (a.rank != null) return -1;
      if (b.rank != null) return 1;
      return (b.pointsTotal ?? -Infinity) - (a.pointsTotal ?? -Infinity);
    });

    const me = participantDtos.find((p) => p.isMe) ?? null;

    return {
      room: toRoomDto(room),
      match: {
        id: Number(match.id),
        seriesName: match.series_name,
        matchDesc: match.match_desc,
        status: matchStatus,
        statusText: match.status_text,
        startTime: match.start_time ? match.start_time.toISOString() : null,
        team1Name: match.team1_name,
        team1ShortName: match.team1_short_name,
        team2Name: match.team2_name,
        team2ShortName: match.team2_short_name,
      },
      teamsRevealed,
      isSettled: room.status === 'settled',
      revealMessage: isCancelledRoom
        ? myEntry.status === 'refunded'
          ? 'Match cancelled. Entry fee has been refunded to your deposit wallet.'
          : 'Match cancelled. Contests for this match are closed.'
        : teamsRevealed
          ? room.status === 'settled'
            ? 'Match settled. Winners have been paid to their winning wallet.'
            : 'Match is over. Opponent teams are visible. Payout pending…'
          : 'Opponent team players stay hidden until the match is over.',
      myResult: me
        ? {
            rank: me.rank,
            prizeAmount: me.prizeAmount,
            pointsTotal: me.pointsTotal,
            entryStatus: me.entryStatus,
            isWinner: me.isWinner,
          }
        : null,
      participants: participantDtos,
    };
  } finally {
    client.release();
  }
}

export async function processT30Close(): Promise<{ cancelled: number; locked: number }> {
  const client = await getPool().connect();
  let cancelled = 0;
  let locked = 0;

  try {
    await client.query('BEGIN');

    const toCancel = await joinRepository.listRoomsToCancelAtT30(client);
    for (const room of toCancel) {
      const entries = await joinRepository.cancelRoomAndGetActiveEntries(client, room.id);
      if (entries.length === 0) continue;

      await referralService.voidPendingForRoom(client, room.id);

      for (const entry of entries) {
        await walletService.refundDeposit(client, {
          userId: entry.user_id,
          amount: Number(entry.entry_fee),
          referenceType: 'contest_entry_refund',
          referenceId: entry.id,
          note: `Refund: contest room cancelled (only 1 participant at T-30)`,
        });
      }
      cancelled += 1;
    }

    const toLock = await joinRepository.listRoomsToLockAtT30(client);
    for (const room of toLock) {
      await joinRepository.lockRoom(client, room.id);
      await referralService.payPendingForRoom(client, room.id);
      locked += 1;
    }

    await client.query('COMMIT');
    return { cancelled, locked };
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }
}

/**
 * When a match is cancelled / abandoned / no-result:
 * refund every active entry's deposit and cancel open/full/locked rooms.
 */
export async function processMatchCancellationRefunds(): Promise<{
  roomsCancelled: number;
  entriesRefunded: number;
  totalRefunded: number;
}> {
  const client = await getPool().connect();
  let roomsCancelled = 0;
  let entriesRefunded = 0;
  let totalRefunded = 0;

  try {
    const rooms = await joinRepository.listRoomsForCancelledMatches(client);

    for (const room of rooms) {
      try {
        await client.query('BEGIN');

        const entries = await joinRepository.cancelRoomForMatchCancel(client, room.id);
        if (entries.length === 0) {
          await client.query('ROLLBACK');
          continue;
        }

        await referralService.voidPendingForRoom(client, room.id);

        for (const entry of entries) {
          const already = await joinRepository.hasRefundTransaction(client, entry.id);
          if (!already) {
            await walletService.refundDeposit(client, {
              userId: entry.user_id,
              amount: Number(entry.entry_fee),
              referenceType: 'contest_entry_refund',
              referenceId: entry.id,
              note: `Refund: match cancelled (${room.type} room)`,
            });
            totalRefunded += Number(entry.entry_fee);
          }
          entriesRefunded += 1;
        }

        await client.query('COMMIT');
        roomsCancelled += 1;
      } catch (err) {
        await client.query('ROLLBACK');
        logger.warn(
          `Match-cancel refund failed for room ${room.id}:`,
          err instanceof Error ? err.message : err,
        );
      }
    }
  } finally {
    client.release();
  }

  return {
    roomsCancelled,
    entriesRefunded,
    totalRefunded: Math.round(totalRefunded * 100) / 100,
  };
}
