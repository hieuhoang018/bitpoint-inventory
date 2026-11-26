/** Common utility functions used across the app */

/**
 *
 * @param id id as string
 * @returns True for valid ID, false for invalid ID.
 */
function isValidId(id: string): boolean {
  return typeof id === "string" && /^[1-9]\d*$/.test(id);
}

const DEFAULT_PAGE_LIMIT = 20;
const MAX_PAGE_LIMIT = 100;

type Pagination = { limit: number; offset: number };

type PaginationResult =
  { ok: true; pagination: Pagination | null } | { ok: false; error: string };

/**
 * Parses optional `page` and `limit` query parameters.
 * Pagination is opt-in: if neither is given, `pagination` is null and the
 * caller should return the full list. If only one is given, the other uses
 * its default (page 1, limit 20).
 *
 * @param query the request query object
 * @returns the limit/offset to apply, null for no pagination, or an error
 */
function parsePagination(query: Record<string, unknown>): PaginationResult {
  console.log("Parsing pagination");
  const { page, limit } = query;

  if (page === undefined && limit === undefined) {
    return { ok: true, pagination: null };
  }

  const isPositiveInt = (value: unknown): value is string =>
    typeof value === "string" && /^[1-9]\d{0,8}$/.test(value);

  if (page !== undefined && !isPositiveInt(page)) {
    return { ok: false, error: "Page must be a positive integer." };
  }

  if (
    limit !== undefined &&
    (!isPositiveInt(limit) || Number(limit) > MAX_PAGE_LIMIT)
  ) {
    return {
      ok: false,
      error: `Limit must be an integer between 1 and ${MAX_PAGE_LIMIT}.`,
    };
  }

  const pageNumber = page === undefined ? 1 : Number(page);
  const pageLimit = limit === undefined ? DEFAULT_PAGE_LIMIT : Number(limit);

  return {
    ok: true,
    pagination: { limit: pageLimit, offset: (pageNumber - 1) * pageLimit },
  };
}

export { isValidId, parsePagination, DEFAULT_PAGE_LIMIT, MAX_PAGE_LIMIT };
export type { Pagination };
