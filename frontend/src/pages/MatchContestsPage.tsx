import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { fetchMatchContests } from '../api/contestsWallet';
import { AppShell } from '../components/AppShell';
import type { ContestType, MatchContestCard } from '../types/api';
import styles from './Feature.module.css';
import pageStyles from './MatchFlow.module.css';

const TYPES: Array<ContestType | 'ALL'> = ['ALL', 'H2H', 'H3H', 'H4H'];

function money(n: number) {
  return `₹${Number(n || 0).toLocaleString('en-IN')}`;
}

export function MatchContestsPage() {
  const { matchId = '' } = useParams();
  const [type, setType] = useState<ContestType | 'ALL'>('ALL');
  const [contests, setContests] = useState<MatchContestCard[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let alive = true;
    (async () => {
      try {
        setLoading(true);
        setError(null);
        const list = await fetchMatchContests(matchId);
        if (!alive) return;
        setContests(list);
      } catch (err) {
        if (alive) setError(err instanceof Error ? err.message : 'Failed to load contests');
      } finally {
        if (alive) setLoading(false);
      }
    })();
    return () => {
      alive = false;
    };
  }, [matchId]);

  const filtered =
    type === 'ALL' ? contests : contests.filter((c) => c.type === type);

  return (
    <AppShell>
      <section className={styles.panel}>
        <Link to="/home" className={pageStyles.back}>
          ← Matches
        </Link>
        <h1 className={styles.title}>Contests</h1>
        <p className={styles.sub}>Pick a contest for this match. Your teams can be reused.</p>
        <div className={styles.linkRow}>
          <Link className={styles.linkChip} to={`/matches/${matchId}/team`}>
            Create / manage teams
          </Link>
        </div>
        <div className={styles.tabs} style={{ marginTop: 12 }}>
          {TYPES.map((t) => (
            <button
              key={t}
              type="button"
              className={`${styles.tab} ${type === t ? styles.tabActive : ''}`}
              onClick={() => setType(t)}
            >
              {t}
            </button>
          ))}
        </div>
      </section>

      {loading ? <div className="loading">Loading contests…</div> : null}
      {error ? <div className="error-banner">{error}</div> : null}

      <div className={styles.stack} style={{ marginTop: 12 }}>
        {filtered.map((c, index) => (
          <Link
            key={c.id}
            to={`/matches/${matchId}/contests/${c.id}`}
            className={pageStyles.contestLink}
            style={{ animationDelay: `${index * 40}ms` }}
          >
            <article className={styles.card}>
              <div className={styles.cardHead}>
                <div>
                  <strong>
                    {c.type} · {money(c.entryFee)}
                  </strong>
                  <div className={styles.muted}>{c.description}</div>
                </div>
                <span className={c.prizeType === 'flexible' ? styles.badge : styles.badgeGreen}>
                  {c.prizeType}
                </span>
              </div>
              <div className={styles.row}>
                <span className={styles.muted}>Prize pool</span>
                <strong>{money(c.winningPrize)}</strong>
              </div>
              <div className={styles.row}>
                <span className={styles.muted}>Spots / winners</span>
                <strong>
                  {c.totalSpots} · {c.winners} winner{c.winners > 1 ? 's' : ''}
                </strong>
              </div>
              <div className={styles.row}>
                <span className={styles.muted}>Joined so far</span>
                <strong>{c.totalParticipants} players</strong>
              </div>
              {c.myJoinedCount > 0 ? (
                <div className={pageStyles.joinedTag}>You joined {c.myJoinedCount}×</div>
              ) : null}
            </article>
          </Link>
        ))}
        {!loading && filtered.length === 0 ? (
          <div className={styles.empty}>No contests in this filter</div>
        ) : null}
      </div>
    </AppShell>
  );
}
