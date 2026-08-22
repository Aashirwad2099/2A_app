import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  createMyFantasyTeam,
  fetchMatchSquad,
  fetchMyFantasyTeams,
  updateMyFantasyTeam,
} from '../api/authMatches';
import { AppShell } from '../components/AppShell';
import type { FantasyRole, FantasyTeam, MatchSquadResponse, SquadPlayer } from '../types/api';
import styles from './CreateTeamPage.module.css';

type Filter = 'ALL' | 'TEAM1' | 'TEAM2' | FantasyRole;

const ROLE_ORDER: FantasyRole[] = ['WK', 'BAT', 'AR', 'BOWL'];
const PAGE_SIZE = 20;

function filterToParams(
  filter: Filter,
  match: MatchSquadResponse['match'] | null,
): { teamId?: number; role?: string } {
  if (!match) return {};
  if (filter === 'TEAM1' && match.team1?.id != null) return { teamId: match.team1.id };
  if (filter === 'TEAM2' && match.team2?.id != null) return { teamId: match.team2.id };
  if (filter === 'WK' || filter === 'BAT' || filter === 'AR' || filter === 'BOWL') {
    return { role: filter };
  }
  return {};
}

export function CreateTeamPage() {
  const { matchId = '' } = useParams();
  const [match, setMatch] = useState<MatchSquadResponse['match'] | null>(null);
  const [players, setPlayers] = useState<SquadPlayer[]>([]);
  const [playerMap, setPlayerMap] = useState<Map<number, SquadPlayer>>(new Map());
  const [savedTeams, setSavedTeams] = useState<FantasyTeam[]>([]);
  const [editingTeamId, setEditingTeamId] = useState<string | null>(null);
  const [selectedIds, setSelectedIds] = useState<number[]>([]);
  const [captainId, setCaptainId] = useState<number | null>(null);
  const [viceId, setViceId] = useState<number | null>(null);
  const [filter, setFilter] = useState<Filter>('ALL');
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(true);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);
  const sentinelRef = useRef<HTMLDivElement | null>(null);
  const matchRef = useRef<MatchSquadResponse['match'] | null>(null);

  useEffect(() => {
    matchRef.current = match;
  }, [match]);

  const loadTeams = useCallback(async () => {
    try {
      const data = await fetchMyFantasyTeams(matchId);
      setSavedTeams(data.teams);
      setPlayerMap((prev) => {
        const next = new Map(prev);
        for (const team of data.teams) {
          for (const p of team.players) next.set(p.playerId, p);
        }
        return next;
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load teams');
    }
  }, [matchId]);

  useEffect(() => {
    void loadTeams();
  }, [loadTeams]);

  const loadPlayers = useCallback(
    async (nextPage: number, replace: boolean) => {
      try {
        if (replace) setLoading(true);
        else setLoadingMore(true);
        setError(null);

        const params = filterToParams(filter, matchRef.current);
        const data = await fetchMatchSquad(matchId, {
          page: nextPage,
          limit: PAGE_SIZE,
          ...params,
        });

        const nextPlayers = Array.isArray(data.players) ? data.players : [];
        const totalPages = data.pagination?.totalPages ?? 1;

        setMatch(data.match);
        matchRef.current = data.match;
        setPlayers((prev) => (replace ? nextPlayers : [...prev, ...nextPlayers]));
        setPlayerMap((prev) => {
          const next = new Map(prev);
          for (const p of nextPlayers) next.set(p.playerId, p);
          return next;
        });
        setPage(nextPage);
        setHasMore(totalPages > 0 ? nextPage < totalPages : nextPlayers.length >= PAGE_SIZE);
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Failed to load squad');
        if (replace) setHasMore(false);
      } finally {
        setLoading(false);
        setLoadingMore(false);
      }
    },
    [filter, matchId],
  );

  useEffect(() => {
    setPlayers([]);
    setPage(1);
    setHasMore(true);
    void loadPlayers(1, true);
  }, [filter, matchId, loadPlayers]);

  useEffect(() => {
    const node = sentinelRef.current;
    if (!node || !hasMore) return;

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting && !loading && !loadingMore && hasMore) {
          void loadPlayers(page + 1, false);
        }
      },
      { rootMargin: '160px' },
    );

    observer.observe(node);
    return () => observer.disconnect();
  }, [hasMore, loading, loadingMore, loadPlayers, page]);

  const selectedPlayers = useMemo(() => {
    return selectedIds.map((id) => playerMap.get(id)).filter(Boolean) as SquadPlayer[];
  }, [playerMap, selectedIds]);

  function resetBuilder() {
    setEditingTeamId(null);
    setSelectedIds([]);
    setCaptainId(null);
    setViceId(null);
    setInfo(null);
    setError(null);
  }

  function loadTeamIntoBuilder(team: FantasyTeam) {
    setEditingTeamId(team.id);
    setSelectedIds(team.players.map((p) => p.playerId));
    setCaptainId(team.captainPlayerId);
    setViceId(team.viceCaptainPlayerId);
    setPlayerMap((prev) => {
      const next = new Map(prev);
      for (const p of team.players) next.set(p.playerId, p);
      return next;
    });
    setInfo(`Editing ${team.name}`);
    setError(null);
  }

  function togglePlayer(player: SquadPlayer) {
    if (!match?.isEditable) {
      setError('This match has already started. Open an Upcoming match to create a team.');
      return;
    }
    setInfo(null);
    setError(null);

    setSelectedIds((prev) => {
      if (prev.includes(player.playerId)) {
        const next = prev.filter((id) => id !== player.playerId);
        if (captainId === player.playerId) setCaptainId(null);
        if (viceId === player.playerId) setViceId(null);
        return next;
      }

      if (prev.length >= 11) {
        setError('You already selected 11 players');
        return prev;
      }

      setPlayerMap((map) => {
        const next = new Map(map);
        next.set(player.playerId, player);
        return next;
      });
      return [...prev, player.playerId];
    });
  }

  async function onSave() {
    if (!match) return;
    try {
      setSaving(true);
      setError(null);
      setInfo(null);

      if (selectedIds.length !== 11 || captainId == null || viceId == null) {
        setError('Pick 11 players, plus captain and vice-captain');
        return;
      }

      const payload = {
        playerIds: selectedIds,
        captainPlayerId: captainId,
        viceCaptainPlayerId: viceId,
      };

      const team = editingTeamId
        ? await updateMyFantasyTeam(matchId, editingTeamId, payload)
        : await createMyFantasyTeam(matchId, payload);

      await loadTeams();
      setEditingTeamId(team.id);
      setInfo(`${team.name} saved`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not save team');
    } finally {
      setSaving(false);
    }
  }

  return (
    <AppShell>
      <div className={styles.page}>
        <Link to="/home" className={styles.back}>
          ← Back to matches
        </Link>
        <Link to={`/matches/${matchId}/contests`} className={styles.back}>
          Join contests for this match →
        </Link>

        {loading && players.length === 0 ? <div className="loading">Loading squad…</div> : null}
        {error ? <div className="error-banner">{error}</div> : null}
        {info ? <div className="success-banner">{info}</div> : null}

        {match ? (
          <>
            <section className={styles.headerCard}>
              <div className={styles.series}>{match.seriesName || 'Cricket'}</div>
              <h1 className={styles.title}>
                {match.team1?.shortName || match.team1?.name || 'T1'} vs{' '}
                {match.team2?.shortName || match.team2?.name || 'T2'}
              </h1>
              <p className={styles.rules}>
                Pick any 11 players · C + VC · Multiple teams allowed
                {!match.isEditable ? ' · Locked' : ''}
              </p>
            </section>

            {!match.isEditable ? (
              <div className="error-banner">
                Team creation is locked for this match. Go back and open an Upcoming match.
              </div>
            ) : null}

            <section className={styles.savedCard}>
              <div className={styles.teamsHeader}>
                <h2 className={styles.savedTitle}>Your teams ({savedTeams.length})</h2>
                {match.isEditable ? (
                  <button type="button" className={styles.newTeamBtn} onClick={resetBuilder}>
                    + New team
                  </button>
                ) : null}
              </div>

              {savedTeams.length === 0 ? (
                <p className={styles.teamsEmpty}>No teams yet — pick 11 players and save.</p>
              ) : (
                savedTeams.map((team) => (
                  <button
                    key={team.id}
                    type="button"
                    className={`${styles.teamRow} ${
                      editingTeamId === team.id ? styles.teamRowActive : ''
                    }`}
                    onClick={() => loadTeamIntoBuilder(team)}
                  >
                    <span>{team.name}</span>
                    <span className={styles.tag}>
                      {editingTeamId === team.id ? 'Editing' : 'Edit'}
                    </span>
                  </button>
                ))
              )}
            </section>

            <div className={styles.filters}>
              {(
                [
                  ['ALL', 'All'],
                  ['TEAM1', match.team1?.shortName || 'Team 1'],
                  ['TEAM2', match.team2?.shortName || 'Team 2'],
                  ...ROLE_ORDER.map((r) => [r, r] as const),
                ] as Array<[Filter, string]>
              ).map(([key, label]) => (
                <button
                  key={key}
                  type="button"
                  className={`${styles.chip} ${filter === key ? styles.chipActive : ''}`}
                  onClick={() => setFilter(key)}
                >
                  {label}
                </button>
              ))}
            </div>

            <div className={styles.list}>
              {players.map((player) => {
                const selected = selectedIds.includes(player.playerId);
                return (
                  <div
                    key={player.playerId}
                    className={`${styles.player} ${selected ? styles.playerSelected : ''}`}
                  >
                    <div className={styles.playerMain}>
                      <div className={styles.name}>{player.name}</div>
                      <div className={styles.meta}>
                        {player.role} · {player.teamShortName || player.teamName || 'Team'}
                      </div>
                    </div>
                    <button
                      type="button"
                      className={`${styles.selectBtn} ${selected ? styles.selectBtnOn : ''}`}
                      onClick={() => togglePlayer(player)}
                    >
                      {selected ? 'Added' : match.isEditable ? 'Add' : 'Locked'}
                    </button>
                  </div>
                );
              })}
            </div>

            <div ref={sentinelRef} className={styles.sentinel}>
              {loadingMore ? 'Loading more…' : hasMore ? '' : players.length > 0 ? 'End of squad' : ''}
            </div>

            <div className={styles.footer}>
              <div className={styles.summary}>
                <span>
                  Selected <strong>{selectedIds.length}/11</strong>
                </span>
                <span>{editingTeamId ? 'Updating team' : 'Creating new team'}</span>
              </div>

              <div className={styles.cvRow}>
                <select
                  className={styles.select}
                  value={captainId ?? ''}
                  disabled={!match.isEditable}
                  onChange={(e) => setCaptainId(e.target.value ? Number(e.target.value) : null)}
                >
                  <option value="">Captain</option>
                  {selectedPlayers.map((p) => (
                    <option key={`c-${p.playerId}`} value={p.playerId}>
                      {p.name}
                    </option>
                  ))}
                </select>
                <select
                  className={styles.select}
                  value={viceId ?? ''}
                  disabled={!match.isEditable}
                  onChange={(e) => setViceId(e.target.value ? Number(e.target.value) : null)}
                >
                  <option value="">Vice captain</option>
                  {selectedPlayers.map((p) => (
                    <option key={`vc-${p.playerId}`} value={p.playerId}>
                      {p.name}
                    </option>
                  ))}
                </select>
              </div>

              <button
                type="button"
                className={styles.save}
                disabled={!match.isEditable || saving || selectedIds.length !== 11}
                onClick={() => void onSave()}
              >
                {saving
                  ? 'Saving…'
                  : !match.isEditable
                    ? 'Team locked'
                    : editingTeamId
                      ? 'Update team'
                      : 'Save new team'}
              </button>
            </div>
          </>
        ) : null}
      </div>
    </AppShell>
  );
}
