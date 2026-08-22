export interface ApiSuccess<T> {
  success: true;
  message: string;
  data: T;
}

export interface ApiError {
  success: false;
  message: string;
  details?: unknown;
}

export interface MatchTeam {
  id: number | string;
  name: string;
  shortName: string | null;
  imageId: number | string | null;
}

export interface MatchScore {
  runs: number | null;
  wickets: number | null;
  overs: number | null;
  display: string | null;
}

export interface MatchCard {
  id: number | string;
  sport: 'cricket';
  seriesName: string | null;
  matchDesc: string | null;
  matchFormat: string | null;
  status: 'live' | 'upcoming' | 'completed' | 'cancelled' | 'unknown';
  statusBadge: string;
  statusText: string | null;
  contextText: string | null;
  startTime: string | null;
  venue: {
    name: string | null;
    city: string | null;
  };
  team1: MatchTeam | null;
  team2: MatchTeam | null;
  team1Score: MatchScore | null;
  team2Score: MatchScore | null;
}

export interface PaginationMeta {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

export interface Paginated<T> {
  items: T[];
  pagination: PaginationMeta;
}

export interface HomeMatches {
  sport: 'cricket';
  live: MatchCard[];
  upcoming: MatchCard[];
  liveTotal?: number;
  upcomingTotal?: number;
  syncedAt: string | null;
}

export interface PublicUser {
  id: string;
  email: string;
  username: string;
  referralCode: string;
  emailVerified: boolean;
  phoneVerified: boolean;
  role: string;
  createdAt: string;
}

export interface AuthResult {
  user: PublicUser;
  accessToken: string;
  message: string;
}

export type FantasyRole = 'WK' | 'BAT' | 'AR' | 'BOWL';

export interface SquadPlayer {
  playerId: number;
  teamId: number;
  teamName: string | null;
  teamShortName: string | null;
  name: string;
  role: FantasyRole;
  roleRaw: string | null;
  imageId: number | null;
  isRealCaptain: boolean;
}

export interface MatchSquadResponse {
  match: {
    id: number;
    seriesName: string | null;
    matchDesc: string | null;
    startTime: string | null;
    isEditable: boolean;
    team1: { id: number; name: string | null; shortName: string | null } | null;
    team2: { id: number; name: string | null; shortName: string | null } | null;
  };
  players: SquadPlayer[];
  pagination: PaginationMeta;
}

export interface FantasyTeam {
  id: string;
  matchId: number;
  name: string;
  captainPlayerId: number;
  viceCaptainPlayerId: number;
  status: 'draft' | 'submitted';
  players: SquadPlayer[];
  updatedAt: string;
}

export type ContestType = 'H2H' | 'H3H' | 'H4H';
export type PrizeType = 'guaranteed' | 'flexible';

export interface ContestTemplate {
  id: string;
  type: ContestType;
  entryFee: number;
  winningPrize: number;
  totalSpots: number;
  winners: number;
  prizeType: PrizeType;
  isActive: boolean;
  allowMultipleTeams: boolean;
  description: string;
  totalPool: number;
  platformRake: number;
  createdAt: string;
  updatedAt: string;
}

export interface MatchContestCard extends ContestTemplate {
  totalParticipants: number;
  totalRooms: number;
  filledSpots: number;
  myJoinedCount: number;
}

export interface PrizePlace {
  rank: number;
  label: string;
  amount: number;
}

export interface MatchContestDetail {
  contest: ContestTemplate;
  matchId: number;
  matchStartTime: string | null;
  totalParticipants: number;
  totalRooms: number;
  openRooms: number;
  filledSpots: number;
  prizeBreakdown: PrizePlace[];
  myEntries: MyContestEntry[];
}

export interface ContestRoom {
  id: string;
  contestId: string;
  matchId: number;
  type: ContestType;
  entryFee: number;
  winningPrize: number;
  totalSpots: number;
  filledSpots: number;
  prizeType: PrizeType;
  status: 'open' | 'full' | 'locked' | 'cancelled' | 'settled';
  createdAt: string;
}

export interface JoinContestResult {
  rooms: ContestRoom[];
  wallet: WalletBalances;
  quantity: number;
  totalDebited: number;
}

export interface MyContestEntry {
  entryId: string;
  roomId: string;
  fantasyTeamId: string;
  entryFee: number;
  status: 'active' | 'refunded' | 'settled';
  room: ContestRoom;
  createdAt: string;
}

export interface MyContestListItem {
  entryId: string;
  roomId: string;
  fantasyTeamId: string;
  fantasyTeamName: string;
  entryFee: number;
  status: 'active' | 'refunded' | 'settled';
  rank: number | null;
  prizeAmount: number;
  room: ContestRoom;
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

export interface RoomParticipantTeamPlayer {
  playerId: number;
  teamId: number;
  teamName: string | null;
  teamShortName: string | null;
  name: string;
  role: string;
  isCaptain: boolean;
  isViceCaptain: boolean;
}

export interface RoomParticipant {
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
  entryStatus: 'active' | 'refunded' | 'settled';
  isWinner: boolean;
  players: RoomParticipantTeamPlayer[] | null;
}

export interface MyContestRoomDetail {
  room: ContestRoom;
  match: MyContestListItem['match'];
  teamsRevealed: boolean;
  isSettled: boolean;
  revealMessage: string;
  myResult: {
    rank: number | null;
    prizeAmount: number;
    pointsTotal: number | null;
    entryStatus: 'active' | 'refunded' | 'settled';
    isWinner: boolean;
  } | null;
  participants: RoomParticipant[];
}

export interface WalletBalances {
  deposit: number;
  winning: number;
  affiliation: number;
  total: number;
  updatedAt?: string;
}

export interface WalletTransaction {
  id: string;
  amount: number;
  type: string;
  walletType: 'deposit' | 'winning' | 'affiliation';
  referenceType: string | null;
  referenceId: string | null;
  balanceAfter: number;
  note: string | null;
  createdAt: string;
}

export interface WalletOverview {
  wallet: WalletBalances;
  transactions: WalletTransaction[];
}

export interface Withdrawal {
  id: string;
  walletType: 'winning' | 'affiliation';
  amount: number;
  status: 'pending' | 'approved' | 'rejected';
  note: string | null;
  createdAt: string;
  updatedAt: string;
  processedAt: string | null;
}

export interface ReferralRate {
  id: string;
  userId: string;
  referralCode: string;
  commissionPercent: number;
  isActive: boolean;
  updatedAt: string;
}
