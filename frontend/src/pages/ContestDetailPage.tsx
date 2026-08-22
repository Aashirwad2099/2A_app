import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { fetchMyFantasyTeams } from '../api/authMatches';
import { fetchMatchContestDetail, joinMatchContests } from '../api/contestsWallet';
import { AppShell } from '../components/AppShell';
import type { FantasyTeam, MatchContestDetail } from '../types/api';
import styles from './Feature.module.css';
import pageStyles from './MatchFlow.module.css';

const QUANTITIES = [2, 4, 6, 8, 10, 12, 14, 16, 18, 20];

function money(n: number) {
  return `₹${Number(n || 0).toLocaleString('en-IN')}`;
}

export function ContestDetailPage() {
  const { matchId = '', contestId = '' } = useParams();
  const [detail, setDetail] = useState<MatchContestDetail | null>(null);
  const [teams, setTeams] = useState<FantasyTeam[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [joining, setJoining] = useState(false);
  const [success, setSuccess] = useState<string | null>(null);

  const [modalTeam, setModalTeam] = useState<FantasyTeam | null>(null);
  const [quantity, setQuantity] = useState(2);

  const load = useCallback(async () => {
    const [contestDetail, teamRes] = await Promise.all([
      fetchMatchContestDetail(matchId, contestId),
      fetchMyFantasyTeams(matchId),
    ]);
    setDetail(contestDetail);
    setTeams(teamRes.teams || []);
  }, [matchId, contestId]);

  useEffect(() => {
    let alive = true;
    (async () => {
      try {
        setLoading(true);
        setError(null);
        await load();
      } catch (err) {
        if (alive) setError(err instanceof Error ? err.message : 'Failed to load contest');
      } finally {
        if (alive) setLoading(false);
      }
    })();
    return () => {
      alive = false;
    };
  }, [load]);

  const contest = detail?.contest;
  const entryCountByTeam = useMemo(() => {
    const map = new Map<string, number>();
    for (const e of detail?.myEntries || []) {
      if (e.status !== 'active') continue;
      map.set(e.fantasyTeamId, (map.get(e.fantasyTeamId) || 0) + 1);
    }
    return map;
  }, [detail?.myEntries]);

  const lockedTeamId = useMemo(() => {
    if (!contest || contest.allowMultipleTeams) return null;
    for (const e of detail?.myEntries || []) {
      if (e.status === 'active') return e.fantasyTeamId;
    }
    return null;
  }, [contest, detail?.myEntries]);

  const lockedTeamName = useMemo(() => {
    if (!lockedTeamId) return null;
    return teams.find((t) => t.id === lockedTeamId)?.name || 'your joined team';
  }, [lockedTeamId, teams]);

  async function confirmJoin() {
    if (!modalTeam || !contest) return;
    if (lockedTeamId && modalTeam.id !== lockedTeamId) {
      setError(
        `This contest allows only one team. You already joined with ${lockedTeamName}.`,
      );
      setModalTeam(null);
      return;
    }
    try {
      setJoining(true);
      setError(null);
      setSuccess(null);
      const result = await joinMatchContests(matchId, {
        contestId: contest.id,
        fantasyTeamId: modalTeam.id,
        quantity,
      });
      setSuccess(
        `Joined ${result.quantity}× with ${modalTeam.name}. Debited ${money(result.totalDebited)}.`,
      );
      setModalTeam(null);
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Join failed');
    } finally {
      setJoining(false);
    }
  }

  return (
    <AppShell>
      <section className={styles.panel}>
        <Link to={`/matches/${matchId}/contests`} className={pageStyles.back}>
          ← Contests
        </Link>
        {contest ? (
          <>
            <h1 className={styles.title}>
              {contest.type} · {money(contest.entryFee)}
            </h1>
            <p className={styles.sub}>{contest.description}</p>
          </>
        ) : (
          <h1 className={styles.title}>Contest</h1>
        )}
      </section>

      {loading ? <div className="loading">Loading contest…</div> : null}
      {error ? <div className="error-banner">{error}</div> : null}
      {success ? <div className={pageStyles.success}>{success}</div> : null}

      {detail && contest ? (
        <>
          <section className={`${styles.panel} ${pageStyles.section}`}>
            <h2 className={pageStyles.sectionTitle}>Contest info</h2>
            <div className={styles.row}>
              <span className={styles.muted}>Players joined</span>
              <strong>{detail.totalParticipants}</strong>
            </div>
            <div className={styles.row}>
              <span className={styles.muted}>Prize pool</span>
              <strong>{money(contest.winningPrize)}</strong>
            </div>
            <div className={styles.row}>
              <span className={styles.muted}>Spots per room</span>
              <strong>{contest.totalSpots}</strong>
            </div>
            <div className={styles.row}>
              <span className={styles.muted}>Winners</span>
              <strong>
                {contest.winners} · {contest.prizeType}
              </strong>
            </div>
            <div className={styles.row}>
              <span className={styles.muted}>Open rooms</span>
              <strong>{detail.openRooms}</strong>
            </div>
          </section>

          <section className={`${styles.panel} ${pageStyles.section}`}>
            <h2 className={pageStyles.sectionTitle}>Prize breakdown</h2>
            <div className={pageStyles.prizeList}>
              {detail.prizeBreakdown.map((p, i) => (
                <div
                  key={p.rank}
                  className={pageStyles.prizeRow}
                  style={{ animationDelay: `${i * 50}ms` }}
                >
                  <span>{p.label}</span>
                  <strong>{money(p.amount)}</strong>
                </div>
              ))}
            </div>
          </section>

          <section className={`${styles.panel} ${pageStyles.section}`}>
            <div className={pageStyles.sectionHead}>
              <h2 className={pageStyles.sectionTitle}>Your teams</h2>
              <Link className={styles.linkChip} to={`/matches/${matchId}/team`}>
                + Create team
              </Link>
            </div>
            <p className={pageStyles.hint}>
              {contest.allowMultipleTeams
                ? 'You can join this contest with multiple teams.'
                : 'One team only for this contest. You can still join more rooms with that same team.'}
            </p>

            {teams.length === 0 ? (
              <div className={styles.empty}>
                No teams yet. Create one to join this contest.
              </div>
            ) : (
              <div className={pageStyles.teamGrid}>
                {teams.map((team, index) => {
                  const joined = entryCountByTeam.get(team.id) || 0;
                  const blockedByOneTeam =
                    Boolean(lockedTeamId) && lockedTeamId !== team.id && !contest.allowMultipleTeams;
                  return (
                    <article
                      key={team.id}
                      className={pageStyles.teamCard}
                      style={{ animationDelay: `${index * 70}ms` }}
                    >
                      <div className={pageStyles.teamTop}>
                        <strong>{team.name}</strong>
                        <span className={styles.badgeGreen}>{team.players.length} players</span>
                      </div>
                      <div className={pageStyles.teamMeta}>
                        C · VC selected · {team.status}
                      </div>
                      {joined > 0 ? (
                        <div className={pageStyles.joinedTag}>Joined {joined}× here</div>
                      ) : null}
                      {blockedByOneTeam ? (
                        <div className={pageStyles.lockedTeam}>
                          Locked — already joined with {lockedTeamName}
                        </div>
                      ) : (
                        <button
                          type="button"
                          className={styles.btn}
                          onClick={() => {
                            setQuantity(2);
                            setModalTeam(team);
                            setSuccess(null);
                          }}
                        >
                          Join with this team
                        </button>
                      )}
                    </article>
                  );
                })}
              </div>
            )}
          </section>
        </>
      ) : null}

      {modalTeam && contest ? (
        <div className={pageStyles.modalBackdrop} role="presentation" onClick={() => !joining && setModalTeam(null)}>
          <div
            className={pageStyles.modal}
            role="dialog"
            aria-modal="true"
            aria-labelledby="join-modal-title"
            onClick={(e) => e.stopPropagation()}
          >
            <h3 id="join-modal-title">Join contest</h3>
            <p className={pageStyles.modalSub}>
              {modalTeam.name} → {contest.type} · {money(contest.entryFee)} each
            </p>
            <p className={styles.muted}>How many rooms? (even numbers only)</p>
            <div className={styles.qtyGrid}>
              {QUANTITIES.map((q) => (
                <button
                  key={q}
                  type="button"
                  className={`${styles.qtyBtn} ${quantity === q ? styles.qtyActive : ''}`}
                  onClick={() => setQuantity(q)}
                >
                  {q}×
                </button>
              ))}
            </div>
            <div className={pageStyles.modalTotal}>
              Total: <strong>{money(contest.entryFee * quantity)}</strong>
            </div>
            <div className={styles.actions}>
              <button
                type="button"
                className={`${styles.btn} ${styles.btnGhost}`}
                disabled={joining}
                onClick={() => setModalTeam(null)}
              >
                Cancel
              </button>
              <button type="button" className={styles.btn} disabled={joining} onClick={confirmJoin}>
                {joining ? 'Joining…' : `Confirm ${quantity}×`}
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </AppShell>
  );
}
