import type { ContestType, PrizeType } from './contests.types.js';

export type ContestRoomStatus = 'open' | 'full' | 'locked' | 'cancelled' | 'settled';
export type ContestEntryStatus = 'active' | 'refunded' | 'settled';

export interface ContestRoomRow {
  id: string;
  contest_id: string;
  match_id: string;
  type: ContestType;
  entry_fee: string;
  winning_prize: string;
  total_spots: number;
  prize_type: PrizeType;
  filled_spots: number;
  status: ContestRoomStatus;
  created_at: Date;
  updated_at: Date;
}

export interface ContestEntryRow {
  id: string;
  room_id: string;
  user_id: string;
  fantasy_team_id: string;
  entry_fee: string;
  status: ContestEntryStatus;
  rank: number | null;
  prize_amount: string;
  created_at: Date;
  updated_at: Date;
}

export interface ContestRoomDto {
  id: string;
  contestId: string;
  matchId: number;
  type: ContestType;
  entryFee: number;
  winningPrize: number;
  totalSpots: number;
  filledSpots: number;
  prizeType: PrizeType;
  status: ContestRoomStatus;
  createdAt: string;
}

export interface JoinContestResult {
  rooms: ContestRoomDto[];
  wallet: {
    deposit: number;
    winning: number;
    affiliation: number;
    total: number;
  };
  quantity: number;
  totalDebited: number;
}

export interface MyContestEntryDto {
  entryId: string;
  roomId: string;
  fantasyTeamId: string;
  entryFee: number;
  status: ContestEntryStatus;
  room: ContestRoomDto;
  createdAt: string;
}

export interface MyContestListItemDto {
  entryId: string;
  roomId: string;
  fantasyTeamId: string;
  fantasyTeamName: string;
  entryFee: number;
  status: ContestEntryStatus;
  rank: number | null;
  prizeAmount: number;
  room: ContestRoomDto;
  createdAt: string;
  pointsTotal: number | null;
  pointsUpdatedAt: string | null;
  match: {
    id: number;
    seriesName: string | null;
    matchDesc: string | null;
    status: 'live' | 'upcoming' | 'completed' | 'cancelled' | 'unknown';
    statusText: string | null;
    startTime: string | null;
    team1Name: string | null;
    team1ShortName: string | null;
    team2Name: string | null;
    team2ShortName: string | null;
  };
}

export interface RoomParticipantTeamPlayerDto {
  playerId: number;
  teamId: number;
  teamName: string | null;
  teamShortName: string | null;
  name: string;
  role: string;
  isCaptain: boolean;
  isViceCaptain: boolean;
}

export interface RoomParticipantDto {
  entryId: string;
  userId: string;
  username: string;
  isMe: boolean;
  fantasyTeamId: string;
  fantasyTeamName: string;
  teamsRevealed: boolean;
  pointsTotal: number | null;
  rank: number | null;
  prizeAmount: number;
  entryStatus: ContestEntryStatus;
  isWinner: boolean;
  players: RoomParticipantTeamPlayerDto[] | null;
}

export interface MyContestRoomDetailDto {
  room: ContestRoomDto;
  match: MyContestListItemDto['match'];
  teamsRevealed: boolean;
  isSettled: boolean;
  revealMessage: string;
  myResult: {
    rank: number | null;
    prizeAmount: number;
    pointsTotal: number | null;
    entryStatus: ContestEntryStatus;
    isWinner: boolean;
  } | null;
  participants: RoomParticipantDto[];
}

export const JOIN_LOCK_MINUTES = 30;
