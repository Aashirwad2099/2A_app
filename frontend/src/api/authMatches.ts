import { apiRequest } from './client';
import type {
  AuthResult,
  FantasyTeam,
  HomeMatches,
  MatchCard,
  MatchSquadResponse,
  Paginated,
} from '../types/api';

export function fetchHomeMatches() {
  return apiRequest<HomeMatches>('/matches/home');
}

export function fetchLiveMatches(page = 1, limit = 10) {
  return apiRequest<Paginated<MatchCard>>(`/matches/live?page=${page}&limit=${limit}`);
}

export function fetchUpcomingMatches(page = 1, limit = 10) {
  return apiRequest<Paginated<MatchCard>>(`/matches/upcoming?page=${page}&limit=${limit}`);
}

export function login(email: string, password: string) {
  return apiRequest<AuthResult>('/auth/login', {
    method: 'POST',
    body: JSON.stringify({ email, password }),
  });
}

export function registerStart(payload: {
  email: string;
  password: string;
  confirmPassword: string;
  referralCode?: string;
}) {
  return apiRequest<{
    registrationToken: string;
    nextStep: string;
    message: string;
  }>('/auth/register/start', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export function registerUsername(registrationToken: string, username: string) {
  return apiRequest<{
    registrationToken: string;
    nextStep: string;
    email: string;
    message: string;
  }>('/auth/register/username', {
    method: 'POST',
    body: JSON.stringify({ registrationToken, username }),
  });
}

export function registerVerifyOtp(registrationToken: string, otp: string) {
  return apiRequest<AuthResult>('/auth/register/verify-otp', {
    method: 'POST',
    body: JSON.stringify({ registrationToken, otp }),
  });
}

export function forgotPassword(email: string) {
  return apiRequest<{
    resetToken: string;
    nextStep: string;
    message: string;
  }>('/auth/forgot-password', {
    method: 'POST',
    body: JSON.stringify({ email }),
  });
}

export function forgotPasswordVerifyOtp(resetToken: string, otp: string) {
  return apiRequest<{
    resetToken: string;
    nextStep: string;
    message: string;
  }>('/auth/forgot-password/verify-otp', {
    method: 'POST',
    body: JSON.stringify({ resetToken, otp }),
  });
}

export function resetPassword(resetToken: string, password: string, confirmPassword: string) {
  return apiRequest<{ message: string }>('/auth/forgot-password/reset', {
    method: 'POST',
    body: JSON.stringify({ resetToken, password, confirmPassword }),
  });
}

export function fetchMatchSquad(
  matchId: string | number,
  params: {
    page?: number;
    limit?: number;
    teamId?: number;
    role?: string;
  } = {},
) {
  const qs = new URLSearchParams();
  qs.set('page', String(params.page ?? 1));
  qs.set('limit', String(params.limit ?? 20));
  if (params.teamId != null) qs.set('teamId', String(params.teamId));
  if (params.role) qs.set('role', params.role);
  return apiRequest<MatchSquadResponse>(`/matches/${matchId}/squad?${qs.toString()}`);
}

export function fetchMyFantasyTeams(matchId: string | number) {
  return apiRequest<{ teams: FantasyTeam[] }>(`/matches/${matchId}/my-teams`);
}

export function createMyFantasyTeam(
  matchId: string | number,
  payload: {
    playerIds: number[];
    captainPlayerId: number;
    viceCaptainPlayerId: number;
    name?: string;
  },
) {
  return apiRequest<FantasyTeam>(`/matches/${matchId}/my-teams`, {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export function updateMyFantasyTeam(
  matchId: string | number,
  teamId: string,
  payload: {
    playerIds: number[];
    captainPlayerId: number;
    viceCaptainPlayerId: number;
    name?: string;
  },
) {
  return apiRequest<FantasyTeam>(`/matches/${matchId}/my-teams/${teamId}`, {
    method: 'PUT',
    body: JSON.stringify(payload),
  });
}
