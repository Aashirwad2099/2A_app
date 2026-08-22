import { useCountdown } from '../hooks/useCountdown';
import styles from './PromoCard.module.css';

interface Props {
  liveCount: number;
  upcomingCount: number;
  nextMatchStart: string | null;
  syncedAt: string | null;
}

function formatSynced(syncedAt: string | null): string {
  if (!syncedAt) return 'Waiting for the next sync';
  const d = new Date(syncedAt);
  if (Number.isNaN(d.getTime())) return 'Fixtures refreshed';
  return `Synced ${d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`;
}

export function PromoCard({ liveCount, upcomingCount, nextMatchStart, syncedAt }: Props) {
  const next = useCountdown(nextMatchStart);
  const nextLabel = !nextMatchStart ? '—' : next.started ? 'Now' : next.display;
  const title =
    liveCount > 0
      ? `${liveCount} live match${liveCount === 1 ? '' : 'es'} on now`
      : upcomingCount > 0
        ? `${upcomingCount} match${upcomingCount === 1 ? '' : 'es'} ahead`
        : 'The pitch is quiet right now';

  return (
    <section className={styles.card}>
      <div className={styles.kicker}>
        <span className={styles.dot} />
        Matchday
      </div>
      <h2 className={styles.title}>{title}</h2>
      <p className={styles.sub}>{formatSynced(syncedAt)}</p>
      <div className={styles.stats}>
        <div className={styles.stat}>
          <span className={styles.value}>{liveCount}</span>
          <span className={styles.label}>Live</span>
        </div>
        <div className={styles.stat}>
          <span className={styles.value}>{upcomingCount}</span>
          <span className={styles.label}>Upcoming</span>
        </div>
        <div className={styles.stat}>
          <span className={styles.value}>{nextLabel}</span>
          <span className={styles.label}>Next</span>
        </div>
      </div>
    </section>
  );
}
