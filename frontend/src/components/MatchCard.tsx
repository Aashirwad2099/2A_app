import { Link } from 'react-router-dom';
import { useCountdown } from '../hooks/useCountdown';
import type { MatchCard as MatchCardType } from '../types/api';
import { formatOvers, hashColor, teamInitials } from '../utils/matchFormat';
import styles from './MatchCard.module.css';

interface Props {
  match: MatchCardType;
}

function badgeClass(badge: string) {
  const value = badge.toUpperCase();
  if (value === 'LIVE') return styles.live;
  if (value === 'TODAY') return styles.today;
  return styles.upcoming;
}

export function MatchCard({ match }: Props) {
  const countdown = useCountdown(match.startTime);
  const isLive = match.status === 'live';
  const t1 = teamInitials(match.team1);
  const t2 = teamInitials(match.team2);
  const short1 = match.team1?.shortName || t1;
  const short2 = match.team2?.shortName || t2;
  const overs = formatOvers(match.team1Score?.overs ?? match.team2Score?.overs);
  const isUpcoming =
    match.status === 'upcoming' ||
    match.statusBadge === 'TODAY' ||
    match.statusBadge === 'UPCOMING';

  const primaryTo = isUpcoming
    ? `/matches/${match.id}/contests`
    : `/matches/${match.id}/team`;

  const cta = isUpcoming ? 'View contests' : isLive ? 'View squad' : 'Open match';

  return (
    <Link to={primaryTo} className={styles.cardLink}>
      <article className={styles.card}>
        <div className={styles.top}>
          <div className={styles.series}>{match.seriesName || 'Cricket'}</div>
          <span className={`${styles.badge} ${badgeClass(match.statusBadge)}`}>
            {match.statusBadge}
          </span>
        </div>

        <div className={styles.row}>
          <div className={styles.team}>
            <div
              className={styles.crest}
              style={{ background: hashColor(match.team1?.name || t1) }}
            >
              {t1}
            </div>
            <div className={styles.short}>{short1}</div>
            <div className={styles.name}>{match.team1?.name || 'TBD'}</div>
          </div>

          <div className={styles.center}>
            <span className={styles.vs}>
              {isLive ? 'Score' : countdown.started ? 'Starting' : 'Starts in'}
            </span>
            {isLive ? (
              <>
                <div className={styles.score}>
                  {match.team1Score?.display || match.team2Score?.display || '—'}
                </div>
                {overs ? <div className={styles.meta}>{overs} ov</div> : null}
              </>
            ) : (
              <>
                <div className={styles.time}>{countdown.display}</div>
                <div className={styles.meta}>
                  {countdown.started ? 'any moment' : `kickoff ${countdown.clock}`}
                </div>
              </>
            )}
          </div>

          <div className={styles.team}>
            <div
              className={styles.crest}
              style={{ background: hashColor(match.team2?.name || t2) }}
            >
              {t2}
            </div>
            <div className={styles.short}>{short2}</div>
            <div className={styles.name}>{match.team2?.name || 'TBD'}</div>
          </div>
        </div>

        {(match.contextText || match.statusText) && (
          <div className={styles.footer}>
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" aria-hidden>
              <circle cx="12" cy="12" r="8" stroke="currentColor" strokeWidth="1.8" />
              <path d="M12 8v5l3 2" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
            </svg>
            <span>{match.contextText || match.statusText}</span>
          </div>
        )}

        <div className={styles.cta}>
          <span>{cta}</span>
          <span className={styles.ctaArrow} aria-hidden>
            →
          </span>
        </div>
      </article>
    </Link>
  );
}
