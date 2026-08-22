import { apiRequest } from './client';
import type {
  ContestTemplate,
  JoinContestResult,
  MatchContestCard,
  MatchContestDetail,
  MyContestEntry,
  MyContestListItem,
  MyContestRoomDetail,
  ReferralRate,
  WalletOverview,
  WalletBalances,
  Withdrawal,
} from '../types/api';

export function fetchActiveContests(type?: string) {
  const qs = type ? `?type=${encodeURIComponent(type)}` : '';
  return apiRequest<ContestTemplate[]>(`/contests${qs}`);
}

export function fetchMatchContests(matchId: string | number) {
  return apiRequest<MatchContestCard[]>(`/matches/${matchId}/contests`);
}

export function fetchMatchContestDetail(matchId: string | number, contestId: string) {
  return apiRequest<MatchContestDetail>(`/matches/${matchId}/contests/${contestId}`);
}

export function fetchAdminContests(params: { type?: string; isActive?: boolean } = {}) {
  const qs = new URLSearchParams();
  if (params.type) qs.set('type', params.type);
  if (params.isActive !== undefined) qs.set('isActive', String(params.isActive));
  const q = qs.toString();
  return apiRequest<ContestTemplate[]>(`/admin/contests${q ? `?${q}` : ''}`);
}

export function createAdminContest(payload: {
  type: 'H2H' | 'H3H' | 'H4H';
  entryFee: number;
  winningPrize: number;
  description?: string;
  isActive?: boolean;
  allowMultipleTeams?: boolean;
}) {
  return apiRequest<ContestTemplate>('/admin/contests', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export function updateAdminContest(
  id: string,
  payload: Partial<{
    type: 'H2H' | 'H3H' | 'H4H';
    entryFee: number;
    winningPrize: number;
    description: string;
    allowMultipleTeams: boolean;
  }>,
) {
  return apiRequest<ContestTemplate>(`/admin/contests/${id}`, {
    method: 'PATCH',
    body: JSON.stringify(payload),
  });
}

export function updateAdminContestStatus(id: string, isActive: boolean) {
  return apiRequest<ContestTemplate>(`/admin/contests/${id}/status`, {
    method: 'PATCH',
    body: JSON.stringify({ isActive }),
  });
}

export function joinMatchContests(
  matchId: string | number,
  payload: { contestId: string; fantasyTeamId: string; quantity: number },
) {
  return apiRequest<JoinContestResult>(`/matches/${matchId}/contests/join`, {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export function fetchMyContestEntries(matchId: string | number) {
  return apiRequest<MyContestEntry[]>(`/matches/${matchId}/contests/my-entries`);
}

export function fetchMyContests() {
  return apiRequest<MyContestListItem[]>('/contests/my');
}

export function fetchMyContestRoom(roomId: string) {
  return apiRequest<MyContestRoomDetail>(`/contests/my/rooms/${roomId}`);
}

export function fetchWallet() {
  return apiRequest<WalletOverview>('/wallet');
}

export function creditDepositWallet(payload: { userId?: string; amount: number; note?: string }) {
  return apiRequest<WalletBalances>('/wallet/credit', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export function convertAffiliation(amount: number) {
  return apiRequest<WalletBalances>('/wallet/affiliation/convert', {
    method: 'POST',
    body: JSON.stringify({ amount }),
  });
}

export function requestWithdraw(payload: {
  amount: number;
  from: 'winning' | 'affiliation';
  note?: string;
}) {
  return apiRequest<{ wallet: WalletBalances; withdrawal: Withdrawal }>('/wallet/withdraw', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export function fetchMyWithdrawals() {
  return apiRequest<Withdrawal[]>('/wallet/withdrawals');
}

export function fetchAdminWithdrawals(status?: string) {
  const qs = status ? `?status=${encodeURIComponent(status)}` : '';
  return apiRequest<Withdrawal[]>(`/wallet/admin/withdrawals${qs}`);
}

export function updateWithdrawalStatus(
  id: string,
  payload: { status: 'approved' | 'rejected'; note?: string },
) {
  return apiRequest<Withdrawal>(`/wallet/admin/withdrawals/${id}`, {
    method: 'PATCH',
    body: JSON.stringify(payload),
  });
}

export function fetchReferralRates() {
  return apiRequest<ReferralRate[]>('/admin/referral-rates');
}

export function upsertReferralRate(payload: {
  userId?: string;
  referralCode?: string;
  commissionPercent: number;
  isActive?: boolean;
}) {
  return apiRequest<ReferralRate>('/admin/referral-rates', {
    method: 'PATCH',
    body: JSON.stringify(payload),
  });
}
