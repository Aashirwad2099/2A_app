export type ContestType = 'H2H' | 'H3H' | 'H4H';
export type PrizeType = 'guaranteed' | 'flexible';

export interface ContestRow {
  id: string;
  type: ContestType;
  entry_fee: string;
  winning_prize: string;
  total_spots: number;
  winners: number;
  prize_type: PrizeType;
  is_active: boolean;
  allow_multiple_teams: boolean;
  description: string;
  created_at: Date;
  updated_at: Date;
}

export interface ContestDto {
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

export interface ContestDefaults {
  totalSpots: number;
  winners: number;
  prizeType: PrizeType;
}

export interface ListContestsFilters {
  type?: ContestType;
  isActive?: boolean;
}

export interface CreateContestInput {
  type: ContestType;
  entryFee: number;
  winningPrize: number;
  description?: string;
  isActive?: boolean;
  allowMultipleTeams?: boolean;
}

export interface UpdateContestInput {
  type?: ContestType;
  entryFee?: number;
  winningPrize?: number;
  description?: string;
  allowMultipleTeams?: boolean;
}
