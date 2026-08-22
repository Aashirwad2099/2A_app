import type { MatchFormat } from './points.types.js';

/**
 * Normalize Cricbuzz / DB match_format strings into scoring formats.
 */
export function normalizeMatchFormat(raw: string | null | undefined): MatchFormat {
  const s = String(raw || '')
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]/g, '');

  if (!s) return 'T20';

  if (s.includes('hundred') || s === '100' || s.includes('100ball')) return 'HUNDRED';
  if (s.includes('t10') || s === '10' || s.includes('ten')) return 'T10';
  if (s.includes('test') || s.includes('firstclass') || s === 'fc') return 'TEST';
  if (
    s.includes('odi') ||
    s.includes('oneday') ||
    s.includes('listA') ||
    s.includes('lista') ||
    s.includes('50') ||
    s === 'od'
  ) {
    return 'ODI';
  }
  if (s.includes('t20') || s.includes('twenty20') || s.includes('twenty')) return 'T20';

  return 'T20';
}
