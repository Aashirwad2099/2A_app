export type FantasyRole = 'WK' | 'BAT' | 'AR' | 'BOWL';

export interface MatchPlayerRow {
  id: string;
  match_id: string;
  player_id: string;
  team_id: string;
  name: string;
  role: FantasyRole;
  role_raw: string | null;
  image_id: string | null;
  is_captain_real: boolean;
  credits: string | null;
}

export interface MatchRowForFantasy {
  id: string;
  series_name: string | null;
  match_desc: string | null;
  state: string | null;
  is_live: boolean;
  start_time: Date | null;
  team1_id: string | null;
  team2_id: string | null;
  team1_name: string | null;
  team1_short_name: string | null;
  team2_name: string | null;
  team2_short_name: string | null;
}

export interface FantasyTeamRow {
  id: string;
  user_id: string;
  match_id: string;
  name: string;
  captain_player_id: string;
  vice_captain_player_id: string;
  status: 'draft' | 'submitted';
  created_at: Date;
  updated_at: Date;
}

export interface SquadPlayerDto {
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

export interface FantasyTeamDto {
  id: string;
  matchId: number;
  name: string;
  captainPlayerId: number;
  viceCaptainPlayerId: number;
  status: 'draft' | 'submitted';
  players: SquadPlayerDto[];
  updatedAt: string;
}

export interface SaveFantasyTeamInput {
  playerIds: number[];
  captainPlayerId: number;
  viceCaptainPlayerId: number;
  name?: string;
}
