import { AppError } from '../../shared/errors/AppError.js';
import * as contestsRepository from './contests.repository.js';
import { toContestDto } from './contests.mapper.js';
import { defaultsForType } from './contests.helpers.js';
import type {
  ContestDto,
  CreateContestInput,
  ListContestsFilters,
  UpdateContestInput,
} from './contests.types.js';

export async function listActiveContests(filters: ListContestsFilters = {}): Promise<ContestDto[]> {
  const rows = await contestsRepository.listContests({
    ...filters,
    isActive: true,
  });
  return rows.map(toContestDto);
}

export async function getActiveContestById(id: string): Promise<ContestDto> {
  const row = await contestsRepository.findById(id);
  if (!row || !row.is_active) {
    throw AppError.notFound('Contest not found');
  }
  return toContestDto(row);
}

export async function listAdminContests(filters: ListContestsFilters = {}): Promise<ContestDto[]> {
  const rows = await contestsRepository.listContests(filters);
  return rows.map(toContestDto);
}

export async function getAdminContestById(id: string): Promise<ContestDto> {
  const row = await contestsRepository.findById(id);
  if (!row) {
    throw AppError.notFound('Contest not found');
  }
  return toContestDto(row);
}

export async function createContest(input: CreateContestInput): Promise<ContestDto> {
  const row = await contestsRepository.createContest(input);
  return toContestDto(row);
}

export async function updateContest(id: string, input: UpdateContestInput): Promise<ContestDto> {
  const existing = await contestsRepository.findById(id);
  if (!existing) {
    throw AppError.notFound('Contest not found');
  }

  const patch: Parameters<typeof contestsRepository.updateContest>[1] = {
    ...input,
  };

  if (input.type !== undefined && input.type !== existing.type) {
    const defaults = defaultsForType(input.type);
    patch.totalSpots = defaults.totalSpots;
    patch.winners = defaults.winners;
    patch.prizeType = defaults.prizeType;
  }

  const row = await contestsRepository.updateContest(id, patch);
  if (!row) {
    throw AppError.notFound('Contest not found');
  }
  return toContestDto(row);
}

export async function updateContestStatus(id: string, isActive: boolean): Promise<ContestDto> {
  const row = await contestsRepository.updateStatus(id, isActive);
  if (!row) {
    throw AppError.notFound('Contest not found');
  }
  return toContestDto(row);
}
