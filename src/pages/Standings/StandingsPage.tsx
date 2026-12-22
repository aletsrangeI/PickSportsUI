import React, { useState, useEffect } from 'react';
import { useSelector } from 'react-redux';
import type { RootState } from '../../store';
import { useOutletContext, Link, useSearchParams } from 'react-router-dom';
import {
  useGetQuinielasQuery,
  useGetQuinielaByIdQuery,
  useGetSeasonsQuery,
  useGetWeeksBySeasonQuery,
  useGetMatchesByWeekQuery,
  useGetStandingsQuery,
  useGetAwardsQuery,
  useScoreWeekMutation,
  useGetEventStandingsQuery,
  useGetPicksQuery,
  useGetEventRoundsQuery,
  useGetLiguillaOverviewQuery,
  useGetWeekChallengesQuery,
  useGetPendingChallengesQuery,
} from '../../services/api';
import { StandingsTable } from './StandingsTable';
import { useIsPandaScoreLeague } from '../../hooks/useIsPandaScoreLeague';
import { Trophy, Award, Info, CheckCircle2, AlertCircle, RefreshCw, Flame, Swords, Plus, Mail, Shield, Crown } from 'lucide-react';
import { AWARD_META, FOOTBALL_ONLY_AWARD_TYPES } from '../Awards/AwardsPage';
import { UserAvatar } from '../../components/common/UserAvatar';
import {
  getMostRelevantWeekForStandings,
  getMostRelevantWeekForChallenges,
  getMostRelevantWeekForAwards,
} from '../../utils/weekSelection';
import { LiquidGlass } from '@sohumsuthar/liquid-glass';
import { ChallengeCard } from '../../components/challenges/ChallengeCard';
import { CreateChallengeModal } from '../../components/challenges/CreateChallengeModal';
import { RespondChallengeModal } from '../../components/challenges/RespondChallengeModal';
import { DuelsTab } from '../../components/duels/DuelsTab';
import { ChampionsHall } from '../../components/champions/ChampionsHall';
import { ChampionsAccessCard } from '../../components/champions/ChampionsAccessCard';
import { useChampionsHall } from '../../hooks/useChampionsHall';
import { resolveQuinielaSeason } from '../../utils/quinielaSeason';
import { formatWeekStatus } from '../../utils/weekStatus';
import type { Challenge } from '../../types';
import '../Awards/AwardsPage.css';
import './StandingsPage.css';

type MainTab = 'standings' | 'challenges' | 'awards' | 'duels' | 'champions';

const parseMainTab = (tab: string | null): MainTab => {
  if (tab === 'challenges' || tab === 'awards' || tab === 'duels' || tab === 'champions') {
    return tab;
  }
  return 'standings';
};

export const StandingsPage: React.FC = () => {
  const [searchParams] = useSearchParams();
  const [mainTab, setMainTab] = useState<MainTab>(() => parseMainTab(searchParams.get('tab')));
  const [standingsTab, setStandingsTab] = useState<'weekly' | 'general'>('weekly');
  const [selectedWeekId, setSelectedWeekId] = useState<number | null>(null);
  // Temporada elegida a mano; solo vale para la quiniela en la que se eligió (SPEC-033)
  const [pickedSeason, setPickedSeason] = useState<{ quinielaId: number; seasonId: number } | null>(null);
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [respondingChallenge, setRespondingChallenge] = useState<Challenge | null>(null);

  const currentUser = useSelector((state: RootState) => state.auth.user);
  const activeQuinielaId = useSelector((state: RootState) => state.quiniela.activeQuinielaId);

  const { data: quinielasResponse } = useGetQuinielasQuery();
  const quinielas = quinielasResponse?.data || [];
  const activeQuiniela = quinielas.find((q) => q.id === activeQuinielaId) || quinielas[0];
  const quinielaId = activeQuiniela?.id || 0;
  // Ligas PandaScore (esports): nombres de jornada y sin términos de fútbol.
  const isPandaScore = useIsPandaScoreLeague(activeQuiniela?.leagueId);

  const isOwnerOrAdmin = activeQuiniela?.userRole === 'OWNER' || activeQuiniela?.userRole === 'ADMIN';
  const isCustomEvents = activeQuiniela?.quinielaType === 'CustomEvents';

  // ─── SPEC-011: Eventos Personalizados (CustomEvents) ───────────────────────
  const { data: eventRoundsResponse } = useGetEventRoundsQuery(quinielaId, {
    skip: !quinielaId || !isCustomEvents,
  });
  const eventRounds = eventRoundsResponse?.data || [];
  const [selectedEventRoundId, setSelectedEventRoundId] = useState<number | null>(null);

  // Auto-seleccionar ronda de eventos si no hay seleccionada
  useEffect(() => {
    if (isCustomEvents && eventRounds.length > 0 && selectedEventRoundId === null) {
      const openRound = eventRounds.find((r) => r.status === 'Open' && !r.isLocked);
      const latestRound = eventRounds[eventRounds.length - 1];
      if (openRound) setSelectedEventRoundId(openRound.id);
      else if (latestRound) setSelectedEventRoundId(latestRound.id);
    }
  }, [isCustomEvents, eventRounds, selectedEventRoundId]);

  useEffect(() => {
    const tabParam = searchParams.get('tab');
    const parsed = parseMainTab(tabParam);
    if (parsed !== 'standings' || tabParam === 'standings') {
      setMainTab(parsed);
    }
  }, [searchParams]);

  useEffect(() => {
    if (isCustomEvents && (mainTab === 'awards' || mainTab === 'champions')) {
      setMainTab('standings');
    }
  }, [isCustomEvents, mainTab]);

  // Duelos solo existe con gamificación activa: si cambia la quiniela o se apaga, volver a Posiciones.
  const duelsAvailable = !!activeQuiniela?.gamificationEnabled;
  useEffect(() => {
    if (activeQuiniela && !duelsAvailable && mainTab === 'duels') {
      setMainTab('standings');
    }
  }, [activeQuiniela, duelsAvailable, mainTab]);

  const {
    data: eventStandingsResponse,
    isLoading: loadingEventStandings,
  } = useGetEventStandingsQuery(
    { quinielaId, roundId: selectedEventRoundId },
    { skip: !quinielaId || !isCustomEvents }
  );
  const eventStandingsData = eventStandingsResponse?.data;

  // ─── Quinielas Deportivas (Sports / ESPN) ─────────────────────────────────
  // Temporadas y jornadas
  const { data: seasonsData, isLoading: seasonsLoading } = useGetSeasonsQuery(activeQuiniela?.leagueId, {
    skip: !activeQuiniela?.leagueId || isCustomEvents,
  });
  const seasons = (seasonsData?.data ?? []).filter((s) => s.leagueId === activeQuiniela?.leagueId);
  // SPEC-033 (R-13): la temporada de la quiniela activa por defecto
  const defaultSeason = resolveQuinielaSeason(seasons, activeQuiniela?.seasonId);
  const selectedSeasonId =
    pickedSeason?.quinielaId === quinielaId ? pickedSeason.seasonId : (defaultSeason?.id ?? null);
  const setSelectedSeasonId = (seasonId: number) => setPickedSeason({ quinielaId, seasonId });

  // Campeones: visible con gamificación activa, temporada cerrada o campeones registrados disponibles.
  const {
    isLoading: championsLoading,
    hasChampionsForQuiniela,
  } = useChampionsHall();
  const championsAvailable =
    !!activeQuiniela &&
    (!!activeQuiniela.gamificationEnabled ||
      seasons.some((s) => !!s.isFinished) ||
      hasChampionsForQuiniela(quinielaId));
  useEffect(() => {
    if (
      activeQuiniela &&
      !seasonsLoading &&
      !championsLoading &&
      !championsAvailable &&
      mainTab === 'champions'
    ) {
      setMainTab('standings');
    }
  }, [activeQuiniela, seasonsLoading, championsLoading, championsAvailable, mainTab]);

  const { data: weeksData } = useGetWeeksBySeasonQuery(selectedSeasonId!, {
    skip: !selectedSeasonId || isCustomEvents,
  });
  const weeks = weeksData?.data ?? [];

  // Ocultar jornadas en DRAFT y ordenar de más reciente a más antigua
  const displayWeeks = React.useMemo(() => {
    const filtered = weeks.filter((w) => w.status?.toUpperCase() !== 'DRAFT');
    const source = filtered.length > 0 ? filtered : weeks;
    return [...source].sort((a, b) => b.weekNumber - a.weekNumber);
  }, [weeks]);

  useEffect(() => {
    if (weeks.length > 0 && (selectedWeekId === null || !weeks.some((w) => w.id === selectedWeekId))) {
      const weekPool = displayWeeks.length > 0 ? displayWeeks : weeks;
      let activeWeek: any = null;
      if (mainTab === 'challenges') {
        activeWeek = getMostRelevantWeekForChallenges(weekPool);
      } else if (mainTab === 'awards') {
        activeWeek = getMostRelevantWeekForAwards(weekPool);
      } else {
        activeWeek = getMostRelevantWeekForStandings(weekPool);
      }
      if (activeWeek) {
        setSelectedWeekId(activeWeek.id);
      }
    }
  }, [weeks, displayWeeks, selectedWeekId, mainTab]);

  // Consulta de Posiciones
  const {
    data: standingsResponse,
    isLoading: loadingStandings,
    refetch,
  } = useGetStandingsQuery(
    { quinielaId, weekId: selectedWeekId! },
    { skip: !quinielaId || !selectedWeekId || mainTab !== 'standings' || isCustomEvents }
  );

  // Consulta de Galardones / Premios
  const {
    data: awardsResponse,
    isLoading: loadingAwards,
  } = useGetAwardsQuery(
    { quinielaId, weekId: selectedWeekId || undefined },
    { skip: !quinielaId || mainTab !== 'awards' || isCustomEvents }
  );

  const [scoreWeek, { isLoading: scoringWeek }] = useScoreWeekMutation();

  const standingsData = standingsResponse?.data;
  // En LoL no se muestran Humillado, Somnífero ni Empate Fallido (ni aunque haya ganadores)
  const awards = (awardsResponse?.data ?? []).filter(
    (a) => !(isPandaScore && FOOTBALL_ONLY_AWARD_TYPES.has(a.awardType))
  );
  const currentWeek = weeks.find((w) => w.id === selectedWeekId);
  const isWeekAlreadyScored = currentWeek?.status?.toUpperCase() === 'SCORED';
  const isWeekLocked =
    isWeekAlreadyScored ||
    currentWeek?.status?.toUpperCase() === 'LOCKED' ||
    currentWeek?.status?.toUpperCase() === 'IN_PROGRESS';

  // Retos y Apuestas Sociales (SPEC-022)
  const { data: quinielaDetailResponse } = useGetQuinielaByIdQuery(quinielaId, {
    skip: !quinielaId,
  });
  const quinielaMembers = quinielaDetailResponse?.data?.members || [];
  const currentMember = quinielaMembers.find(
    (m) =>
      m.id === quinielaDetailResponse?.data?.currentUserMemberId ||
      m.userId === currentUser?.id
  );

  const { data: matchesResponse } = useGetMatchesByWeekQuery(selectedWeekId!, {
    skip: !selectedWeekId,
  });
  const weekMatches = matchesResponse?.data || [];
  // Empate: mismo dato que usa MatchPicker (allowsDraw de los picks de la jornada); misma caché RTK
  const { data: challengePicksResponse } = useGetPicksQuery(
    { quinielaId, weekId: selectedWeekId! },
    { skip: !quinielaId || !selectedWeekId || isCustomEvents || mainTab !== 'challenges' }
  );
  const allowsDraw = challengePicksResponse?.data?.allowsDraw ?? true;

  const {
    data: weekChallengesResponse,
    isLoading: loadingChallenges,
  } = useGetWeekChallengesQuery(
    { quinielaId, weekId: selectedWeekId! },
    { skip: !quinielaId || !selectedWeekId }
  );
  const weekChallenges = weekChallengesResponse?.data || [];

  const { data: pendingChallengesResponse } = useGetPendingChallengesQuery(
    quinielaId,
    { skip: !quinielaId }
  );
  const pendingChallenges = pendingChallengesResponse?.data || [];
  const pendingChallengesCount = pendingChallenges.length;

  const userPendingChallenges = weekChallenges.filter((c) =>
    c.participants.some(
      (p) => p.memberId === currentMember?.id && p.status === 'PENDING'
    )
  );

  useEffect(() => {
    const challengeIdParam = searchParams.get('challengeId');
    if (challengeIdParam) {
      const idNum = Number(challengeIdParam);
      const ch =
        weekChallenges.find((c) => c.id === idNum) ||
        pendingChallenges.find((c) => c.id === idNum);
      if (ch) {
        if (selectedWeekId !== ch.weekId) {
          setSelectedWeekId(ch.weekId);
        }
        setRespondingChallenge(ch);
        setMainTab('challenges');
      }
    }
  }, [searchParams, weekChallenges, pendingChallenges, selectedWeekId]);

  const handleTabChange = (tab: MainTab) => {
    setMainTab(tab);
    const weekPool = displayWeeks.length > 0 ? displayWeeks : weeks;
    if (weekPool.length === 0) return;

    if (tab === 'challenges') {
      // Si la jornada actual ya cerró o concluyó (LOCKED / SCORED), cambiar automáticamente
      // a la jornada abierta donde sí se pueden lanzar y responder retos.
      if (isWeekLocked || !currentWeek || currentWeek.status?.toUpperCase() !== 'PUBLISHED') {
        const challengeWeek = getMostRelevantWeekForChallenges(weekPool);
        if (challengeWeek) {
          setSelectedWeekId(challengeWeek.id);
        }
      }
    } else if (tab === 'standings') {
      // Si la jornada actual está en PUBLISHED (aún no se juega ningún partido y la tabla está vacía),
      // cambiar a la jornada con resultados (SCORED o LOCKED).
      if (currentWeek?.status?.toUpperCase() === 'PUBLISHED') {
        const standingsWeek = getMostRelevantWeekForStandings(weekPool);
        if (standingsWeek) {
          setSelectedWeekId(standingsWeek.id);
        }
      }
    } else if (tab === 'awards') {
      // Premios solo existen en jornadas ya evaluadas (SCORED).
      if (currentWeek?.status?.toUpperCase() !== 'SCORED') {
        const awardsWeek = getMostRelevantWeekForAwards(weekPool);
        if (awardsWeek) {
          setSelectedWeekId(awardsWeek.id);
        }
      }
    }
  };

  const handleScoreWeek = async () => {
    if (!quinielaId || !selectedWeekId || isWeekAlreadyScored) return;
    try {
      const res = await scoreWeek({ quinielaId, weekId: selectedWeekId }).unwrap();
      setToast({ message: res.message || 'Jornada calificada con éxito.', type: 'success' });
      refetch();
    } catch (err: any) {
      setToast({
        message: err?.data?.message || 'Error al calificar la jornada.',
        type: 'error',
      });
    }
  };

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 4000);
      return () => clearTimeout(timer);
    }
  }, [toast]);

  const { data: liguillaOverviewData } = useGetLiguillaOverviewQuery(quinielaId, {
    skip: !quinielaId,
  });
  const liguillaOverview = liguillaOverviewData?.data;
  const isLiguillaVisible = isOwnerOrAdmin || (liguillaOverview && (liguillaOverview.isAvailable || liguillaOverview.status !== 'HIDDEN'));

  if (!quinielaId) {
    return (
      <div className="standings-page__no-quiniela">
        <AlertCircle size={40} />
        <h2>No tienes ninguna quiniela seleccionada</h2>
        <p>Crea o únete a una quiniela para consultar la tabla de posiciones.</p>
      </div>
    );
  }

  return (
    <div className="standings-page">
      {/* Toast */}
      {toast && (
        <div className={`standings-page__toast standings-page__toast--${toast.type}`}>
          {toast.type === 'success' ? <CheckCircle2 size={18} /> : <AlertCircle size={18} />}
          <span>{toast.message}</span>
        </div>
      )}

      {/* Header integrado */}
      <div className="standings-page__header">
        <div>
          <h1 className="standings-page__title">
            {mainTab === 'standings'
              ? 'Tabla de Posiciones'
              : mainTab === 'challenges'
              ? 'Retos y Apuestas Sociales'
              : mainTab === 'duels'
              ? 'Duelos del Coliseo'
              : mainTab === 'champions'
              ? 'Salón de Campeones'
              : 'Premios y Galardones'}
          </h1>
          <p className="standings-page__subtitle">
            {activeQuiniela?.name} •{' '}
            {isCustomEvents
              ? 'Puntuación y ranking por rondas y general'
              : mainTab === 'standings'
              ? 'Criterio de desempate en cascada estricto'
              : mainTab === 'challenges'
              ? 'Duelos y apuestas paralelas entre compañeros'
              : mainTab === 'duels'
              ? 'Uno contra uno: gana quien acierte más cada fecha'
              : mainTab === 'champions'
              ? 'Podios y cartas de los campeones de cada temporada'
              : 'Reconocimientos y distinciones por jornada'}
          </p>
        </div>

        <div className="standings-page__header-actions">
          {mainTab === 'challenges' && (
            <button
              onClick={() => setIsCreateModalOpen(true)}
              disabled={isWeekLocked || !selectedWeekId}
              className={`standings-page__score-btn ${
                isWeekLocked ? 'standings-page__score-btn--disabled' : ''
              }`}
              style={isWeekLocked ? undefined : { background: 'var(--color-primary)' }}
              title={
                isWeekLocked
                  ? 'Esta jornada ya se encuentra cerrada o finalizada, no se pueden lanzar nuevos retos'
                  : 'Lanza un nuevo reto o apuesta a tus amigos'
              }
            >
              <Swords size={15} />
              <span>+ Lanzar Reto</span>
            </button>
          )}

          {isOwnerOrAdmin && mainTab === 'standings' && !isCustomEvents && (
            <button
              onClick={handleScoreWeek}
              disabled={scoringWeek || !selectedWeekId || isWeekAlreadyScored}
              className={`standings-page__score-btn ${
                isWeekAlreadyScored ? 'standings-page__score-btn--disabled' : ''
              }`}
              title={
                isWeekAlreadyScored
                  ? 'Esta jornada ya ha sido calificada y cuenta con resultados oficiales'
                  : 'Evalúa partidos, asigna aciertos, galardones y actualiza la tabla'
              }
            >
              {scoringWeek ? (
                <>
                  <RefreshCw size={15} className="standings-page__spin" />
                  <span>Calificando...</span>
                </>
              ) : isWeekAlreadyScored ? (
                <>
                  <CheckCircle2 size={15} />
                  <span>Jornada Calificada</span>
                </>
              ) : (
                <>
                  <RefreshCw size={15} />
                  <span>Calificar Jornada</span>
                </>
              )}
            </button>
          )}
        </div>
      </div>

      {/* Segmented Control Principal: Posiciones vs Retos vs Premios (Solo deportes) */}
      {!isCustomEvents && (
        <LiquidGlass
          className="standings-page__main-tabs"
          contentClassName="standings-page__main-tabs-content"
          macro={true}
          variant="clear"
          role="tablist"
          aria-label="Secciones de posiciones, retos y premios"
        >
          <button
            role="tab"
            aria-selected={mainTab === 'standings'}
            className={`standings-page__main-tab ${
              mainTab === 'standings' ? 'standings-page__main-tab--active' : ''
            }`}
            onClick={() => handleTabChange('standings')}
          >
            <Trophy size={16} />
            <span>Posiciones</span>
          </button>
          <button
            role="tab"
            aria-selected={mainTab === 'challenges'}
            className={`standings-page__main-tab ${
              mainTab === 'challenges' ? 'standings-page__main-tab--active' : ''
            }`}
            onClick={() => handleTabChange('challenges')}
          >
            <Swords size={16} />
            <span>Retos</span>
            {pendingChallengesCount > 0 && (
              <span className="standings-page__tab-badge">{pendingChallengesCount}</span>
            )}
          </button>
          <button
            role="tab"
            aria-selected={mainTab === 'awards'}
            className={`standings-page__main-tab ${
              mainTab === 'awards' ? 'standings-page__main-tab--active' : ''
            }`}
            onClick={() => handleTabChange('awards')}
          >
            <Award size={16} />
            <span>Premios</span>
          </button>
          {activeQuiniela?.gamificationEnabled && (
            <button
              role="tab"
              aria-selected={mainTab === 'duels'}
              className={`standings-page__main-tab ${
                mainTab === 'duels' ? 'standings-page__main-tab--active' : ''
              }`}
              onClick={() => handleTabChange('duels')}
            >
              <Shield size={16} />
              <span>Duelos</span>
            </button>
          )}
          {championsAvailable && (
            <button
              role="tab"
              aria-selected={mainTab === 'champions'}
              className={`standings-page__main-tab ${
                mainTab === 'champions' ? 'standings-page__main-tab--active' : ''
              }`}
              onClick={() => handleTabChange('champions')}
            >
              <Crown size={16} />
              <span>Campeones</span>
            </button>
          )}
        </LiquidGlass>
      )}

      {/* Controles de Selección */}
      {mainTab === 'duels' || mainTab === 'champions' ? null : isCustomEvents ? (
        <div className="standings-page__controls">
          <div className="standings-page__selector-group">
            <label className="standings-page__label">Ronda / Evento</label>
            <select
              value={selectedEventRoundId || ''}
              onChange={(e) => {
                const val = e.target.value ? Number(e.target.value) : null;
                setSelectedEventRoundId(val);
                if (!val) setStandingsTab('general');
                else setStandingsTab('weekly');
              }}
              className="standings-page__select"
            >
              <option value="">🏆 Tabla General Acumulada</option>
              {eventRounds.map((r) => (
                <option key={r.id} value={r.id}>
                  {r.title} ({r.status === 'Resolved' ? 'Finalizada' : r.status === 'Locked' ? 'Bloqueada' : 'Abierta'})
                </option>
              ))}
            </select>
          </div>

          <LiquidGlass
            className="standings-page__tabs"
            contentClassName="standings-page__tabs-content"
            macro={true}
            variant="clear"
          >
            {selectedEventRoundId && (
              <button
                className={`standings-page__tab ${
                  standingsTab === 'weekly' ? 'standings-page__tab--active' : ''
                }`}
                onClick={() => setStandingsTab('weekly')}
              >
                <Trophy size={16} />
                <span>Ronda Actual</span>
              </button>
            )}
            <button
              className={`standings-page__tab ${
                standingsTab === 'general' ? 'standings-page__tab--active' : ''
              }`}
              onClick={() => setStandingsTab('general')}
            >
              <Award size={16} />
              <span>Tabla General</span>
            </button>
          </LiquidGlass>
        </div>
      ) : (
        <div className="standings-page__controls">
          {seasons.length > 1 && (
            <div className="standings-page__selector-group">
              <label className="standings-page__label">Temporada</label>
              <select
                value={selectedSeasonId || ''}
                onChange={(e) => {
                  setSelectedSeasonId(Number(e.target.value));
                  setSelectedWeekId(null);
                }}
                className="standings-page__select"
              >
                {seasons.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name} {s.isCurrent ? '★ (En Curso)' : s.isFinished ? '— (Concluido)' : ''}
                  </option>
                ))}
              </select>
            </div>
          )}

          <div className="standings-page__selector-group">
            <label className="standings-page__label">Jornada</label>
            <select
              value={selectedWeekId || ''}
              onChange={(e) => setSelectedWeekId(Number(e.target.value))}
              className="standings-page__select"
            >
              {displayWeeks.map((w) => {
                const statusLabel = formatWeekStatus(w.status);
                return (
                  <option key={w.id} value={w.id}>
                    {w.name} {statusLabel ? `· ${statusLabel}` : ''}
                  </option>
                );
              })}
            </select>
          </div>

          {/* Pestañas Semanal vs General (Solo visibles en modo Tabla) */}
          {mainTab === 'standings' && (
            <LiquidGlass
              className="standings-page__tabs"
              contentClassName="standings-page__tabs-content"
              macro={true}
              variant="clear"
            >
              <button
                className={`standings-page__tab ${
                  standingsTab === 'weekly' ? 'standings-page__tab--active' : ''
                }`}
                onClick={() => setStandingsTab('weekly')}
              >
                <Trophy size={16} />
                <span>{isPandaScore ? currentWeek?.name || '' : `Jornada ${currentWeek?.weekNumber || ''}`}</span>
              </button>
              <button
                className={`standings-page__tab ${
                  standingsTab === 'general' ? 'standings-page__tab--active' : ''
                }`}
                onClick={() => setStandingsTab('general')}
              >
                <Award size={16} />
                <span>Tabla General</span>
              </button>
            </LiquidGlass>
          )}
        </div>
      )}

      {/* VISTA 1: TABLA DE POSICIONES */}
      {mainTab === 'standings' && (
        isCustomEvents ? (
          <>
            <div className="standings-page__rules-banner">
              <Info size={18} className="standings-page__rules-icon" />
              <div className="standings-page__rules-text">
                <strong>Criterio de Posiciones (Eventos):</strong> 1° Mayor puntuación total acumulada → 2° Más preguntas acertadas → 3° Mejor racha consecutiva.
              </div>
            </div>

            {loadingEventStandings ? (
              <div className="standings-page__loading">
                <RefreshCw size={28} className="standings-page__spin" />
                <p>Cargando posiciones de eventos...</p>
              </div>
            ) : (
              <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
                <div style={{ overflowX: 'auto' }}>
                  <table
                    className="standings-table"
                    style={{
                      width: '100%',
                      borderCollapse: 'collapse',
                      textAlign: 'left',
                      fontSize: '0.875rem',
                    }}
                  >
                    <thead>
                      <tr
                        style={{
                          borderBottom: '1px solid var(--border-subtle)',
                          backgroundColor: 'var(--bg-app)',
                          color: 'var(--text-secondary)',
                          fontSize: '0.75rem',
                          textTransform: 'uppercase',
                          letterSpacing: '0.05em',
                        }}
                      >
                        <th style={{ padding: '12px 16px', width: '50px' }}>#</th>
                        <th style={{ padding: '12px 16px' }}>Participante</th>
                        <th style={{ padding: '12px 16px' }}>Puntos</th>
                        <th style={{ padding: '12px 16px' }}>Aciertos</th>
                        <th style={{ padding: '12px 16px' }}>Efectividad</th>
                        <th style={{ padding: '12px 16px' }}>Racha</th>
                      </tr>
                    </thead>
                    <tbody>
                      {(standingsTab === 'weekly'
                        ? eventStandingsData?.roundStandings ?? []
                        : eventStandingsData?.generalStandings ?? []
                      ).length === 0 ? (
                        <tr>
                          <td
                            colSpan={6}
                            style={{ padding: '24px', textAlign: 'center', color: 'var(--text-secondary)' }}
                          >
                            No hay registros de posiciones para esta consulta aún.
                          </td>
                        </tr>
                      ) : (
                        (standingsTab === 'weekly'
                          ? eventStandingsData?.roundStandings ?? []
                          : eventStandingsData?.generalStandings ?? []
                        ).map((row) => {
                          const medal =
                            row.rank === 1 ? '🥇' : row.rank === 2 ? '🥈' : row.rank === 3 ? '🥉' : null;
                          const accuracy =
                            row.totalQuestions > 0
                              ? Math.round((row.hits / row.totalQuestions) * 100)
                              : 0;

                          return (
                            <tr
                              key={row.memberId}
                              style={{
                                borderBottom: '1px solid var(--border-subtle)',
                                transition: 'background-color var(--transition-fast)',
                              }}
                            >
                              <td style={{ padding: '12px 16px', fontWeight: 700 }}>
                                {medal ? <span style={{ fontSize: '1.1rem' }}>{medal}</span> : row.rank}
                              </td>
                              <td style={{ padding: '12px 16px' }}>
                                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                                  <UserAvatar src={row.avatarUrl || undefined} alt={row.alias} size="sm" />
                                  <div>
                                    <strong style={{ color: 'var(--text-main)' }}>{row.alias}</strong>
                                    {row.displayName && row.displayName !== row.alias && (
                                      <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                                        {row.displayName}
                                      </div>
                                    )}
                                  </div>
                                </div>
                              </td>
                              <td
                                style={{
                                  padding: '12px 16px',
                                  fontWeight: 800,
                                  color: 'var(--color-primary)',
                                  fontSize: '1rem',
                                }}
                              >
                                {row.points} pts
                              </td>
                              <td style={{ padding: '12px 16px', fontWeight: 600 }}>
                                {row.hits} / {row.totalQuestions}
                              </td>
                              <td style={{ padding: '12px 16px' }}>
                                <span className="badge badge--secondary" style={{ fontSize: '0.75rem' }}>
                                  {accuracy}%
                                </span>
                              </td>
                              <td style={{ padding: '12px 16px' }}>
                                {row.currentStreak > 0 ? (
                                  <span style={{ color: 'var(--color-primary)', fontWeight: 600 }}>
                                    🔥 {row.currentStreak}{' '}
                                    <small style={{ color: 'var(--text-muted)', fontWeight: 400 }}>
                                      (Mejor: {row.bestStreak})
                                    </small>
                                  </span>
                                ) : (
                                  <span style={{ color: 'var(--text-muted)' }}>
                                    - <small>(Mejor: {row.bestStreak})</small>
                                  </span>
                                )}
                              </td>
                            </tr>
                          );
                        })
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </>
        ) : (
          <>
            {/* Banner explicativo del desempate en cascada */}
            <div className="standings-page__rules-banner">
              <Info size={18} className="standings-page__rules-icon" />
              <div className="standings-page__rules-text">
                <strong>Regla de Desempate Oficial:</strong>{isPandaScore
                  ? ' 1° Más aciertos totales (Hits) → 2° Más sorpresas acertadas (Upsets ≤25%).'
                  : ' 1° Más aciertos totales (Hits) → 2° Más sorpresas acertadas (Upsets ≤25%) → 3° Menos humillaciones (derrotas por 3+ goles).'}
              </div>
            </div>

            {/* Tabla de Posiciones */}
            {loadingStandings ? (
              <div className="standings-page__loading">
                <RefreshCw size={28} className="standings-page__spin" />
                <p>Cargando posiciones...</p>
              </div>
            ) : (
              <StandingsTable
                data={
                  standingsTab === 'weekly'
                    ? standingsData?.weeklyStandings ?? []
                    : standingsData?.generalStandings ?? []
                }
                isWeeklyView={standingsTab === 'weekly'}
                isPandaScore={isPandaScore}
              />
            )}
          </>
        )
      )}

      {/* VISTA: DUELOS (SPEC-013 Etapa 2) */}
      {mainTab === 'duels' && activeQuiniela?.gamificationEnabled && (
        <DuelsTab quinielaId={quinielaId} isOwnerOrAdmin={isOwnerOrAdmin} currentUserId={currentUser?.id} />
      )}

      {/* VISTA: SALÓN DE CAMPEONES (SPEC-024) */}
      {mainTab === 'champions' && <ChampionsHall />}

      {/* VISTA 2: PREMIOS Y GALARDONES */}
      {mainTab === 'awards' && (
        <div className="standings-page__awards-container">
          {/* Acceso destacado al Salón de Campeones (SPEC-024) */}
          <ChampionsAccessCard />

          {loadingAwards ? (
            <div className="awards-page__loading">
              <RefreshCw size={28} className="standings-page__spin" />
              <p>Cargando reconocimientos de la jornada...</p>
            </div>
          ) : awards.length === 0 ? (
            <div className="awards-page__empty">
              <Trophy size={48} className="awards-page__empty-icon" />
              <h3>Aún no hay galardones asignados</h3>
              <p>
                Los reconocimientos y premios se calculan automáticamente al finalizar y calificar
                los partidos de cada jornada.
              </p>
            </div>
          ) : (
            <div className="awards-page__grid">
              {awards.map((award) => {
                const meta = AWARD_META[award.awardType] || {
                  title: award.awardType,
                  icon: <Trophy size={28} />,
                  badgeClass: 'awards-card__badge--gold',
                  cardClass: '',
                };

                return (
                  <div key={award.id} className={`awards-card ${meta.cardClass}`}>
                    <div className="awards-card__header">
                      <div className="awards-card__icon-wrapper">{meta.icon}</div>
                      <span className={`awards-card__badge ${meta.badgeClass}`}>
                        {award.awardValue1} {award.awardValue2 ? `(${award.awardValue2})` : ''}
                      </span>
                    </div>

                    <div className="awards-card__content">
                      <span className="awards-card__category">{meta.title}</span>
                      <div className="awards-card__winner">
                        {award.awardType === 'PARTIDO_DIFICIL' ? (
                          <span className="awards-card__winner-alias">{award.awardValue1}</span>
                        ) : (
                          <>
                            <UserAvatar
                              src={award.avatarUrl}
                              alt={award.memberAlias}
                              size="sm"
                            />
                            <div className="awards-card__winner-info">
                              <span className="awards-card__winner-alias">{award.memberAlias}</span>
                              {award.displayName && award.displayName !== award.memberAlias && (
                                <span className="awards-card__winner-sub">{award.displayName}</span>
                              )}
                            </div>
                          </>
                        )}
                      </div>
                      <div className="awards-card__notes">
                        <span className="awards-card__notes-label">Detalle</span>
                        {award.matchDetails && award.matchDetails.length > 0 ? (
                          <div className="awards-card__triggers">
                            {award.notes && (
                              <span className="awards-card__trigger-summary">
                                {award.notes.split('. Partidos:')[0]}
                              </span>
                            )}
                            {award.matchDetails.map((det, idx) => (
                              <div key={idx} className="awards-card__trigger-row">
                                <div className="awards-card__trigger-top">
                                  <span className="awards-card__trigger-match">{det.teamsAbbr || det.matchTitle}</span>
                                  <span className="awards-card__trigger-score">{det.score}</span>
                                  <span className="awards-card__trigger-pick">Pronóstico: {det.pickAbbr}</span>
                                </div>
                                {det.contextText && (
                                  <span className="awards-card__trigger-context">{det.contextText}</span>
                                )}
                              </div>
                            ))}
                          </div>
                        ) : (
                          <span>{award.notes}</span>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* VISTA 3: RETOS Y APUESTAS SOCIALES (SPEC-022) */}
      {mainTab === 'challenges' && (
        <div className="standings-page__challenges-container" style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-lg)' }}>
          {/* Si el usuario tiene invitaciones pendientes en esta jornada, destacarlas */}
          {userPendingChallenges.length > 0 && (
            <section style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-sm)' }}>
              <h2
                style={{
                  fontSize: '1.1rem',
                  fontWeight: 700,
                  color: 'var(--color-accent)',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '8px',
                  margin: 0,
                }}
              >
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
                  <Mail size={16} />
                  <span>Mis Invitaciones Pendientes</span>
                </span>
                <span className="standings-page__tab-badge">{userPendingChallenges.length}</span>
              </h2>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-md)' }}>
                {userPendingChallenges.map((c) => (
                  <ChallengeCard
                    key={c.id}
                    challenge={c}
                    currentMemberId={currentMember?.id}
                    isOwnerOrAdmin={isOwnerOrAdmin}
                    onRespond={(ch) => setRespondingChallenge(ch)}
                    isLoL={isPandaScore}
                  />
                ))}
              </div>
            </section>
          )}

          {/* Muro público de Retos de la Jornada */}
          <section style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-md)' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '8px' }}>
              <h2 style={{ fontSize: '1.15rem', fontWeight: 700, color: 'var(--text-main)', margin: 0, display: 'flex', alignItems: 'center', gap: '8px' }}>
                <Swords size={20} />
                <span>Retos de la Jornada {currentWeek?.name ? `(${currentWeek.name})` : ''}</span>
              </h2>
              <span style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
                {weekChallenges.length} reto{weekChallenges.length !== 1 ? 's' : ''} registrado{weekChallenges.length !== 1 ? 's' : ''}
              </span>
            </div>

            {loadingChallenges ? (
              <div style={{ padding: '40px', textAlign: 'center', color: 'var(--text-secondary)' }}>
                <RefreshCw size={24} className="standings-page__spin" style={{ margin: '0 auto 8px' }} />
                <p>Cargando retos de la jornada...</p>
              </div>
            ) : weekChallenges.length === 0 ? (
              <div
                style={{
                  padding: '48px 24px',
                  textAlign: 'center',
                  background: 'var(--bg-card)',
                  borderRadius: 'var(--radius-lg)',
                  border: '1px dashed var(--border-medium)',
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  gap: '12px',
                }}
              >
                <div
                  style={{
                    width: '52px',
                    height: '52px',
                    borderRadius: '50%',
                    background: 'rgba(234, 179, 8, 0.15)',
                    display: 'inline-flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    color: '#eab308',
                  }}
                >
                  <Swords size={26} />
                </div>
                <h3 style={{ margin: 0, fontSize: '1.15rem', color: 'var(--text-main)' }}>
                  Aún no hay retos lanzados para esta jornada
                </h3>
                <p style={{ margin: 0, fontSize: '0.875rem', color: 'var(--text-secondary)', maxWidth: '440px', lineHeight: 1.5 }}>
                  {isWeekLocked
                    ? 'Esta jornada ya se encuentra cerrada o concluida. Los retos solo pueden lanzarse antes del inicio del primer partido.'
                    : '¡Ponte a prueba con tus compañeros! Reta a quién saca más puntos, el marcador exacto del clásico o quién resiste más en muerte súbita.'}
                </p>
                {!isWeekLocked && selectedWeekId && (
                  <button
                    type="button"
                    className="challenge-btn challenge-btn--primary"
                    onClick={() => setIsCreateModalOpen(true)}
                    style={{ marginTop: '8px' }}
                  >
                    <Swords size={16} />
                    <span>¡Lanzar Reto Ahora!</span>
                  </button>
                )}
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-md)' }}>
                {weekChallenges.map((c) => (
                  <ChallengeCard
                    key={c.id}
                    challenge={c}
                    currentMemberId={currentMember?.id}
                    isOwnerOrAdmin={isOwnerOrAdmin}
                    onRespond={(ch) => setRespondingChallenge(ch)}
                    isLoL={isPandaScore}
                  />
                ))}
              </div>
            )}
          </section>
        </div>
      )}

      {/* Modales de Retos */}
      {selectedWeekId && (
        <CreateChallengeModal
          isOpen={isCreateModalOpen}
          onClose={() => setIsCreateModalOpen(false)}
          quinielaId={quinielaId}
          weekId={selectedWeekId}
          members={quinielaMembers}
          currentMemberId={currentMember?.id}
          weekMatches={weekMatches}
          isLoL={isPandaScore}
          allowsDraw={allowsDraw}
        />
      )}

      {respondingChallenge && (
        <RespondChallengeModal
          isOpen={!!respondingChallenge}
          onClose={() => setRespondingChallenge(null)}
          challenge={respondingChallenge}
          weekMatches={weekMatches}
          isLoL={isPandaScore}
          allowsDraw={allowsDraw}
        />
      )}
    </div>
  );
};
