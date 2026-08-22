export interface PaginationQuery {
  page: number;
  limit: number;
  offset: number;
}

export function parsePagination(
  query: { page?: unknown; limit?: unknown },
  defaults: { page?: number; limit?: number; maxLimit?: number } = {},
): PaginationQuery {
  const defaultPage = defaults.page ?? 1;
  const defaultLimit = defaults.limit ?? 10;
  const maxLimit = defaults.maxLimit ?? 50;

  const page = Math.max(1, parseInt(String(query.page ?? defaultPage), 10) || defaultPage);
  const limit = Math.min(
    maxLimit,
    Math.max(1, parseInt(String(query.limit ?? defaultLimit), 10) || defaultLimit),
  );

  return {
    page,
    limit,
    offset: (page - 1) * limit,
  };
}
