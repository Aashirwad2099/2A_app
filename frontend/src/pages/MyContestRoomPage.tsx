import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { fetchMyContestRoom } from '../api/contestsWallet';
import { AppShell } from '../components/AppShell';
import type { MyContestRoomDetail, RoomParticipant } from '../types/api';
import styles from './Feature.module.css';
import pageStyles from './MatchFlow.module.css';

function money(n: number) {
  return `₹${Number(n || 0).toLocaleString('en-IN')}`;
}

function matchTitle(detail: MyContestRoomDetail) {
  const t1 = detail.match.team1ShortName || detail.match.team1Name || 'T1';
  const t2 = detail.match.team2ShortName || detail.match.team2Name || 'T2';
  return `${t1} vs ${t2}`;
}

function ParticipantCard({
  participant,
  settled,
}: {
  participant: RoomParticipant;
  settled: boolean;
}) {
  return (
    <article
      className={`${styles.card} ${pageStyles.teamCard} ${
        participant.isWinner ? pageStyles.winnerCard : ''
      }`}
    >
      <div className={styles.cardHead}>
        <div>
          <strong>
            {participant.rank != null ? `#${participant.rank} · ` : ''}
            {participant.username}
            {participant.isMe ? ' (You)' : ''}
          </strong>
          <div className={styles.muted}>{participant.fantasyTeamName}</div>
        </div>
        <div style={{ textAlign: 'right' }}>
          <strong>
            {participant.pointsTotal == null
              ? '—'
              : `${participant.pointsTotal.toFixed(1)} pts`}
          </strong>
          <div className={pageStyles.badgeRow}>
            {participant.isWinner ? <span className={styles.badgeGreen}>Winner</span> : null}
            {participant.isMe ? <span className={styles.badgeGreen}>You</span> : null}
            {!participant.isMe && participant.teamsRevealed ? (
              <span className={styles.badgeGreen}>Revealed</span>
            ) : null}
            {!participant.isMe && !participant.teamsRevealed ? (
              <span className={styles.badge}>Hidden</span>
            ) : null}
          </div>
        </div>
      </div>

      {settled ? (
        <div className={styles.row}>
          <span className={styles.muted}>Prize</span>
          <strong className={participant.isWinner ? pageStyles.winnerText : undefined}>
            {participant.prizeAmount > 0 ? money(participant.prizeAmount) : '—'}
          </strong>
        </div>
      ) : null}

      {participant.players ? (
        <ul className={pageStyles.playerList}>
          {participant.players.map((p) => (
            <li key={p.playerId}>
              <span>
                {p.name}
                {p.isCaptain ? ' (C)' : ''}
                {p.isViceCaptain ? ' (VC)' : ''}
              </span>
              <span className={styles.muted}>
                {p.role}
                {p.teamShortName ? ` · ${p.teamShortName}` : ''}
              </span>
            </li>
          ))}
        </ul>
      ) : (
        <div className={pageStyles.lockedTeam}>
          Team players unlock after the match ends.
        </div>
      )}
    </article>
  );
}

export function MyContestRoomPage() {
  const { roomId = '' } = useParams();
  const [detail, setDetail] = useState<MyContestRoomDetail | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let alive = true;
    (async () => {
      try {
        setLoading(true);
        setError(null);
        const data = await fetchMyContestRoom(roomId);
        if (alive) setDetail(data);
      } catch (err) {
        if (alive) setError(err instanceof Error ? err.message : 'Failed to load room');
      } finally {
        if (alive) setLoading(false);
      }
    })();
    return () => {
      alive = false;
    };
  }, [roomId]);

  return (
    <AppShell>
      <section className={styles.panel}>
        <Link to="/my-contests" className={pageStyles.back}>
          ← My Contests
        </Link>
        {detail ? (
          <>
            <h1 className={styles.title}>{matchTitle(detail)}</h1>
            <p className={styles.sub}>
              {detail.room.type} · Entry {money(detail.room.entryFee)} · Prize{' '}
              {money(detail.room.winningPrize)}
            </p>
          </>
        ) : (
          <h1 className={styles.title}>Contest room</h1>
        )}
      </section>

      {loading ? <div className="loading">Loading room…</div> : null}
      {error ? <div className="error-banner">{error}</div> : null}

      {detail ? (
        <>
          {detail.myResult && detail.myResult.entryStatus === 'refunded' ? (
            <section
              className={`${styles.panel} ${pageStyles.section} ${pageStyles.resultBanner}`}
            >
              <h2 className={pageStyles.sectionTitle}>Refunded</h2>
              <div className={styles.row}>
                <span className={styles.muted}>Entry fee returned</span>
                <strong>{money(detail.room.entryFee)}</strong>
              </div>
              <p className={pageStyles.hint}>Credited to your Deposit wallet.</p>
            </section>
          ) : null}

          {detail.myResult &&
          detail.myResult.entryStatus !== 'refunded' &&
          (detail.isSettled || detail.myResult.isWinner) ? (
            <section
              className={`${styles.panel} ${pageStyles.section} ${
                detail.myResult.isWinner ? pageStyles.winnerBanner : pageStyles.resultBanner
              }`}
            >
              <h2 className={pageStyles.sectionTitle}>
                {detail.myResult.isWinner ? 'You won!' : 'Your result'}
              </h2>
              <div className={styles.row}>
                <span className={styles.muted}>Rank</span>
                <strong>
                  {detail.myResult.rank != null ? `#${detail.myResult.rank}` : '—'}
                </strong>
              </div>
              <div className={styles.row}>
                <span className={styles.muted}>Points</span>
                <strong>
                  {detail.myResult.pointsTotal == null
                    ? '—'
                    : detail.myResult.pointsTotal.toFixed(1)}
                </strong>
              </div>
              <div className={styles.row}>
                <span className={styles.muted}>Prize credited</span>
                <strong className={detail.myResult.isWinner ? pageStyles.winnerText : undefined}>
                  {detail.myResult.prizeAmount > 0
                    ? money(detail.myResult.prizeAmount)
                    : '₹0'}
                </strong>
              </div>
              {detail.myResult.isWinner ? (
                <p className={pageStyles.hint}>Paid to your Winning wallet.</p>
              ) : null}
            </section>
          ) : null}

          <section className={`${styles.panel} ${pageStyles.section}`}>
            <div className={styles.row}>
              <span className={styles.muted}>Filled</span>
              <strong>
                {detail.room.filledSpots}/{detail.room.totalSpots}
              </strong>
            </div>
            <div className={styles.row}>
              <span className={styles.muted}>Room status</span>
              <strong>{detail.room.status}</strong>
            </div>
            <div className={styles.row}>
              <span className={styles.muted}>Match</span>
              <strong>{detail.match.status.toUpperCase()}</strong>
            </div>
            <p className={pageStyles.hint}>{detail.revealMessage}</p>
          </section>

          <section className={pageStyles.section}>
            <h2 className={pageStyles.sectionTitle}>
              {detail.isSettled ? 'Final leaderboard' : 'Participants'}
            </h2>
            <div className={styles.stack}>
              {detail.participants.map((p, index) => (
                <div key={p.entryId} style={{ animationDelay: `${index * 50}ms` }}>
                  <ParticipantCard participant={p} settled={detail.isSettled} />
                </div>
              ))}
            </div>
          </section>
        </>
      ) : null}
    </AppShell>
  );
}
