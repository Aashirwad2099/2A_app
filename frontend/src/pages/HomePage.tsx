import { useCallback, useEffect, useRef, useState } from 'react';
import {
  fetchHomeMatches,
  fetchLiveMatches,
  fetchUpcomingMatches,
} from '../api/authMatches';
import { AppShell } from '../components/AppShell';
import { MatchCard } from '../components/MatchCard';
import { PromoCard } from '../components/PromoCard';
import type { HomeMatches, MatchCard as MatchCardType, Paginated } from '../types/api';
import styles from './HomePage.module.css';

type Tab = 'live' | 'upcoming';
const PAGE_SIZE = 8;

function normalizePage(result: Paginated<MatchCardType> | { matches?: MatchCardType[] }) {
  const items =
    'items' in result && Array.isArray(result.items)
      ? result.items
      : 'matches' in result && Array.isArray(result.matches)
        ? result.matches
        : [];

  const totalPages =
    'pagination' in result && result.pagination
      ? Number(result.pagination.totalPages) || 0
      : 1;

  return { items, totalPages };
}

export function HomePage() {
  const [tab, setTab] = useState<Tab>('live');
  const [summary, setSummary] = useState<HomeMatches | null>(null);
  const [matches, setMatches] = useState<MatchCardType[]>([]);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const sentinelRef = useRef<HTMLDivElement | null>(null);
  const loadingLock = useRef(false);

  useEffect(() => {
    let alive = true;
    async function loadSummary() {
      try {
        const home = await fetchHomeMatches();
        if (!alive) return;
        setSummary(home);

        const liveTotal = home.liveTotal ?? home.live.length;
        const upcomingTotal = home.upcomingTotal ?? home.upcoming.length;
        if (liveTotal === 0 && upcomingTotal > 0) {
          setTab('upcoming');
        }
      } catch {
        // list endpoints still work without summary
      }
    }
    void loadSummary();
    return () => {
      alive = false;
    };
  }, []);

  const loadPage = useCallback(
    async (nextPage: number, replace: boolean) => {
      if (loadingLock.current) return;
      loadingLock.current = true;

      try {
        if (replace) setLoading(true);
        else setLoadingMore(true);
        setError(null);

        const result =
          tab === 'live'
            ? await fetchLiveMatches(nextPage, PAGE_SIZE)
            : await fetchUpcomingMatches(nextPage, PAGE_SIZE);

        const { items, totalPages } = normalizePage(result);
        setMatches((prev) => (replace ? items : [...prev, ...items]));
        setPage(nextPage);
        setHasMore(totalPages > 0 ? nextPage < totalPages : items.length >= PAGE_SIZE);
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Failed to load matches');
        if (replace) setMatches([]);
        setHasMore(false);
      } finally {
        setLoading(false);
        setLoadingMore(false);
        loadingLock.current = false;
      }
    },
    [tab],
  );

  useEffect(() => {
    setMatches([]);
    setPage(1);
    setHasMore(true);
    void loadPage(1, true);
  }, [tab, loadPage]);

  useEffect(() => {
    const node = sentinelRef.current;
    if (!node || !hasMore) return;

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting && !loading && !loadingMore && hasMore) {
          void loadPage(page + 1, false);
        }
      },
      { rootMargin: '160px' },
    );

    observer.observe(node);
    return () => observer.disconnect();
  }, [hasMore, loading, loadingMore, loadPage, page]);

  const liveCount = summary?.liveTotal ?? summary?.live.length ?? 0;
  const upcomingCount = summary?.upcomingTotal ?? summary?.upcoming.length ?? 0;
  const nextMatchStart = (
    summary?.upcoming[0] ||
    summary?.live[0] ||
    matches[0]
  )?.startTime ?? null;

  return (
    <AppShell>
      <PromoCard
        liveCount={liveCount}
        upcomingCount={upcomingCount}
        nextMatchStart={nextMatchStart}
        syncedAt={summary?.syncedAt ?? null}
      />

      <div className={styles.tabs}>
        <button
          type="button"
          className={`${styles.tab} ${tab === 'live' ? styles.tabActive : ''}`}
          onClick={() => setTab('live')}
        >
          Live ({liveCount})
        </button>
        <button
          type="button"
          className={`${styles.tab} ${tab === 'upcoming' ? styles.tabActive : ''}`}
          onClick={() => setTab('upcoming')}
        >
          Upcoming ({upcomingCount})
        </button>
      </div>

      {loading && matches.length === 0 ? (
        <div className="loading">Loading cricket matches…</div>
      ) : null}
      {error ? <div className="error-banner">{error}</div> : null}

      {!loading && !error && matches.length === 0 ? (
        <div className={styles.empty}>
          No {tab === 'live' ? 'live' : 'upcoming'} cricket matches right now.
        </div>
      ) : null}

      <div className={styles.list}>
        {matches.map((match) => (
          <MatchCard key={String(match.id)} match={match} />
        ))}
      </div>

      <div ref={sentinelRef} className={styles.sentinel}>
        {loadingMore ? 'Loading more…' : hasMore ? '' : matches.length > 0 ? 'You’re all caught up' : ''}
      </div>
    </AppShell>
  );
}
