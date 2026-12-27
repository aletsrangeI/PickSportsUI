import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { useSelector } from 'react-redux';
import { SegmentedControl, Select } from 'glisse';
import type { RootState } from '../../store';
import { useSearchParams } from 'react-router-dom';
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
import { Trophy, Info, CheckCircle2, AlertCircle, RefreshCw, Flame, Swords, Mail } from 'lucide-react';
import { AwardCard, FOOTBALL_ONLY_AWARD_TYPES } from '../Awards/AwardsPage';
import { useIsPandaScoreLeague } from '../../hooks/useIsPandaScoreLeague';
import { UserAvatar } from '../../components/common/UserAvatar';
import { usePageTelemetry } from '../../components/layout/PageTelemetryContext';
import {
  getMostRelevantWeekForStandings,
  getMostRelevantWeekForChallenges,
  getMostRelevantWeekForAwards,
} from '../../utils/weekSelection';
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

  // Resetear ronda seleccionada al cambiar de quiniela
  useEffect(() => {
    setSelectedEventRoundId(null);
  }, [quinielaId]);

  // Auto-seleccionar ronda de eventos si no hay seleccionada; si no hay rondas, forzar vista general
  useEffect(() => {
    if (!isCustomEvents) return;
    if (eventRounds.length === 0) {
      if (standingsTab !== 'general') setStandingsTab('general');
      return;
    }
    if (selectedEventRoundId === null || !eventRounds.some((r) => r.id === selectedEventRoundId)) {
      const openRound = eventRounds.find((r) => r.status === 'Open' && !r.isLocked);
      const latestRound = eventRounds[eventRounds.length - 1];
      if (openRound) setSelectedEventRoundId(openRound.id);
      else if (latestRound) setSelectedEventRoundId(latestRound.id);
    }
  }, [isCustomEvents, eventRounds, selectedEventRoundId, standingsTab]);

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
  /** SPEC-032: con puntos de cartas, el desempate cambia y la tabla muestra Puntos. */
  const hasCardPoints = [
    ...(standingsData?.weeklyStandings ?? []),
    ...(standingsData?.generalStandings ?? []),
  ].some((row) => row.cardPoints !== 0);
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

  // useCallback: estas referencias alimentan `controls` en usePageTelemetry (estabilidad referencial)
  const handleTabChange = useCallback((tab: MainTab) => {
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
  }, [displayWeeks, weeks, isWeekLocked, currentWeek]);

  const handleScoreWeek = useCallback(async () => {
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
  }, [quinielaId, selectedWeekId, isWeekAlreadyScored, scoreWeek, refetch]);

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

  const mainTabTitles: Record<MainTab, string> = {
    standings: 'Posiciones',
    challenges: 'Retos',
    awards: 'Premios',
    duels: 'Duelos',
    champions: 'Campeones',
  };

  const showGamificationTab = !!activeQuiniela?.gamificationEnabled;

  // Los tabs principales viven en TopTelemetryBar (Desktop y Mobile): se memoizan porque
  // PageTelemetryContext los usa como dependencias del registro de telemetría.
  const mainTabsControl = useMemo(() => {
    if (isCustomEvents) return undefined;
    const items = [
      { value: 'standings', label: 'Posiciones' },
      {
        value: 'challenges',
        label: (
          <span>
            Retos
            {pendingChallengesCount > 0 && (
              <>
                {' '}
                <span className="standings-page__tab-badge">{pendingChallengesCount}</span>
              </>
            )}
          </span>
        ),
      },
      { value: 'awards', label: 'Premios' },
      ...(showGamificationTab ? [{ value: 'duels', label: 'Duelos' }] : []),
      ...(championsAvailable ? [{ value: 'champions', label: 'Campeones' }] : []),
    ];
    return (
      <SegmentedControl
        size="md"
        className="standings-page__main-tabs"
        aria-label="Secciones de posiciones, retos y premios"
        items={items}
        value={mainTab}
        onValueChange={(value) => handleTabChange(value as MainTab)}
      />
    );
  }, [isCustomEvents, pendingChallengesCount, showGamificationTab, championsAvailable, mainTab, handleTabChange]);

  const primaryAction = useMemo(() => {
    if (mainTab === 'challenges') {
      return (
        <button
          type="button"
          onClick={() => setIsCreateModalOpen(true)}
          disabled={isWeekLocked || !selectedWeekId}
          className="btn btn--primary"
          title={
            isWeekLocked
              ? 'Esta jornada ya se encuentra cerrada o finalizada, no se pueden lanzar nuevos retos'
              : 'Lanza un nuevo reto o apuesta a tus amigos'
          }
        >
          <Swords size={16} aria-hidden="true" />
          <span>+ Lanzar Reto</span>
        </button>
      );
    }

    if (isOwnerOrAdmin && mainTab === 'standings' && !isCustomEvents) {
      return (
        <button
          type="button"
          onClick={handleScoreWeek}
          disabled={scoringWeek || !selectedWeekId || isWeekAlreadyScored}
          className="btn btn--primary"
          title={
            isWeekAlreadyScored
              ? 'Esta jornada ya ha sido calificada y cuenta con resultados oficiales'
              : 'Evalúa partidos, asigna aciertos, galardones y actualiza la tabla'
          }
        >
          {scoringWeek ? (
            <>
              <RefreshCw size={16} className="standings-page__spin" aria-hidden="true" />
              <span>Calificando...</span>
            </>
          ) : isWeekAlreadyScored ? (
            <>
              <CheckCircle2 size={16} aria-hidden="true" />
              <span>Jornada Calificada</span>
            </>
          ) : (
            <>
              <RefreshCw size={16} aria-hidden="true" />
              <span>Calificar Jornada</span>
            </>
          )}
        </button>
      );
    }

    return undefined;
  }, [
    mainTab,
    isCustomEvents,
    isOwnerOrAdmin,
    isWeekLocked,
    isWeekAlreadyScored,
    selectedWeekId,
    scoringWeek,
    handleScoreWeek,
  ]);

  usePageTelemetry({
    mode: mainTab === 'standings' ? 'broadcast' : 'arena',
    title: mainTabTitles[mainTab],
    subtitle: `${activeQuiniela?.name || 'Quiniela'}${
      !isCustomEvents && currentWeek ? ` • J${currentWeek.weekNumber}` : ''
    }`,
    statusBadge:
      mainTab !== 'standings'
        ? { label: 'ARENA', tone: 'arena' }
        : isWeekAlreadyScored
        ? { label: 'CALIFICADA', tone: 'neutral' }
        : isWeekLocked
        ? { label: 'EN JUEGO', tone: 'live' }
        : { label: 'ABIERTA', tone: 'open' },
    controls: mainTabsControl,
    primaryAction,
    hideRightRail: true,
  });

  if (!quinielaId) {
    return (
      <div className="standings-page__no-quiniela">
        <AlertCircle size={40} />
        <h2>No tienes ninguna quiniela seleccionada</h2>
        <p>Crea o únete a una quiniela para consultar la tabla de posiciones.</p>
      </div>
    );
  }

  const eventRoundItems = [
    { value: '', label: 'Tabla General Acumulada' },
    ...eventRounds.map((r) => ({
      value: String(r.id),
      label: `${r.title} (${r.status === 'Resolved' ? 'Finalizada' : r.status === 'Locked' ? 'Bloqueada' : 'Abierta'})`,
    })),
  ];
  const seasonItems = seasons.map((s) => ({
    value: String(s.id),
    label: `${s.name}${s.isCurrent ? ' (En Curso)' : s.isFinished ? ' (Concluido)' : ''}`,
  }));
  const weekItems = displayWeeks.map((w) => {
    const statusLabel = formatWeekStatus(w.status);
    return { value: String(w.id), label: `${w.name}${statusLabel ? ` · ${statusLabel}` : ''}` };
  });
  const eventStandingsRows =
    (standingsTab === 'weekly'
      ? eventStandingsData?.roundStandings
      : eventStandingsData?.generalStandings) ?? [];

  return (
    <div className="standings-page">
      {/* Toast */}
      {toast && (
        <div
          className={`standings-page__toast standings-page__toast--${toast.type}`}
          role={toast.type === 'error' ? 'alert' : 'status'}
        >
          {toast.type === 'success' ? <CheckCircle2 size={18} /> : <AlertCircle size={18} />}
          <span>{toast.message}</span>
        </div>
      )}

      {/* Controles de Selección */}
      {mainTab === 'duels' || mainTab === 'champions' ? null : isCustomEvents ? (
        <div className="standings-page__controls">
          <div className="standings-page__selector-group">
            <label className="standings-page__label" id="standings-event-round-label">Ronda / Evento</label>
            <Select
              size="md"
              aria-labelledby="standings-event-round-label"
              items={eventRoundItems}
              value={selectedEventRoundId ? String(selectedEventRoundId) : ''}
              onValueChange={(v) => {
                const val = v ? Number(v) : null;
                setSelectedEventRoundId(val);
                if (!val) setStandingsTab('general');
                else setStandingsTab('weekly');
              }}
            />
          </div>

          <SegmentedControl
            size="md"
            aria-label="Vista de posiciones del evento"
            items={[
              ...(selectedEventRoundId ? [{ value: 'weekly', label: 'Ronda' }] : []),
              { value: 'general', label: 'General' },
            ]}
            value={standingsTab}
            onValueChange={(v) => setStandingsTab(v as 'weekly' | 'general')}
          />
        </div>
      ) : (
        <div className="standings-page__controls">
          {seasons.length > 1 && (
            <div className="standings-page__selector-group">
              <label className="standings-page__label" id="standings-season-label">Temporada</label>
              <Select
                size="md"
                aria-labelledby="standings-season-label"
                items={seasonItems}
                value={selectedSeasonId ? String(selectedSeasonId) : ''}
                onValueChange={(v) => {
                  setSelectedSeasonId(Number(v));
                  setSelectedWeekId(null);
                }}
              />
            </div>
          )}

          <div className="standings-page__selector-group">
            <label className="standings-page__label" id="standings-week-label">Jornada</label>
            <Select
              size="md"
              aria-labelledby="standings-week-label"
              items={weekItems}
              value={selectedWeekId ? String(selectedWeekId) : ''}
              onValueChange={(v) => setSelectedWeekId(Number(v))}
            />
          </div>

          {/* Pestañas Semanal vs General (Solo visibles en modo Tabla) */}
          {mainTab === 'standings' && (
            <SegmentedControl
              size="md"
              aria-label="Vista de posiciones semanal o general"
              items={[
                {
                  value: 'weekly',
                  label: isPandaScore
                    ? currentWeek?.name || ''
                    : `Jornada ${currentWeek?.weekNumber || ''}`.trim(),
                },
                { value: 'general', label: 'General' },
              ]}
              value={standingsTab}
              onValueChange={(v) => setStandingsTab(v as 'weekly' | 'general')}
            />
          )}
        </div>
      )}

      {/* VISTA 1: TABLA DE POSICIONES */}
      {mainTab === 'standings' && (
        isCustomEvents ? (
          <>
            <div className="standings-page__rules-banner">
              <Info size={18} className="standings-page__rules-icon" aria-hidden="true" />
              <div className="standings-page__rules-text">
                <strong>Criterio de Posiciones (Eventos):</strong> 1° Mayor puntuación total acumulada → 2° Más preguntas acertadas → 3° Mejor racha consecutiva.
              </div>
            </div>

            {loadingEventStandings ? (
              <div className="standings-page__loading">
                <RefreshCw size={28} className="standings-page__spin" aria-hidden="true" />
                <p>Cargando posiciones de eventos...</p>
              </div>
            ) : (
              <div className="card standings-page__events-card" style={{ padding: 0, overflow: 'hidden' }}>
                <div style={{ overflowX: 'auto' }}>
                  <table
                    className="standings-table standings-page__events-table"
                    style={{
                      width: '100%',
                      borderCollapse: 'collapse',
                      textAlign: 'left',
                      fontSize: 'var(--text-sm)',
                    }}
                  >
                    <thead>
                      <tr
                        style={{
                          borderBottom: '1px solid var(--border-subtle)',
                          backgroundColor: 'var(--bg-surface-inset)',
                          color: 'var(--ink-secondary)',
                          fontSize: 'var(--text-micro)',
                          fontFamily: 'var(--font-mono)',
                          textTransform: 'uppercase',
                          letterSpacing: '0.06em',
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
                      {eventStandingsRows.length === 0 ? (
                        <tr>
                          <td
                            colSpan={6}
                            style={{ padding: '24px', textAlign: 'center', color: 'var(--ink-secondary)' }}
                          >
                            No hay registros de posiciones para esta consulta aún.
                          </td>
                        </tr>
                      ) : (
                        eventStandingsRows.map((row) => {
                          const accuracy =
                            row.totalQuestions > 0
                              ? Math.round((row.hits / row.totalQuestions) * 100)
                              : 0;

                          return (
                            <tr
                              key={row.memberId}
                              style={{ borderBottom: '1px solid var(--border-subtle)' }}
                            >
                              <td style={{ padding: '12px 16px', fontWeight: 700 }}>
                                {row.rank >= 1 && row.rank <= 3 ? (
                                  <span className={`standings-page__rank standings-page__rank--${row.rank}`}>
                                    {row.rank}°
                                  </span>
                                ) : (
                                  row.rank
                                )}
                              </td>
                              <td style={{ padding: '12px 16px' }}>
                                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                                  <UserAvatar src={row.avatarUrl || undefined} alt={row.alias} size="sm" />
                                  <div>
                                    <strong style={{ color: 'var(--ink-primary)' }}>{row.alias}</strong>
                                    {row.displayName && row.displayName !== row.alias && (
                                      <div style={{ fontSize: 'var(--text-xs)', color: 'var(--ink-muted)' }}>
                                        {row.displayName}
                                      </div>
                                    )}
                                  </div>
                                </div>
                              </td>
                              <td
                                style={{
                                  padding: '12px 16px',
                                  fontFamily: 'var(--font-mono)',
                                  fontWeight: 800,
                                  color: 'var(--ink-turf)',
                                  fontSize: 'var(--text-base)',
                                }}
                              >
                                {row.points} pts
                              </td>
                              <td style={{ padding: '12px 16px', fontFamily: 'var(--font-mono)', fontWeight: 600 }}>
                                {row.hits} / {row.totalQuestions}
                              </td>
                              <td style={{ padding: '12px 16px' }}>
                                <span className="badge badge--secondary">{accuracy}%</span>
                              </td>
                              <td style={{ padding: '12px 16px' }}>
                                {row.currentStreak > 0 ? (
                                  <span
                                    style={{
                                      color: 'var(--ink-turf)',
                                      fontWeight: 600,
                                      display: 'inline-flex',
                                      alignItems: 'center',
                                      gap: '4px',
                                    }}
                                  >
                                    <Flame size={14} aria-hidden="true" /> {row.currentStreak}{' '}
                                    <small style={{ color: 'var(--ink-muted)', fontWeight: 400 }}>
                                      (Mejor: {row.bestStreak})
                                    </small>
                                  </span>
                                ) : (
                                  <span style={{ color: 'var(--ink-muted)' }}>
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
              <Info size={18} className="standings-page__rules-icon" aria-hidden="true" />
              <div className="standings-page__rules-text">
                <strong>Regla de Desempate Oficial:</strong>{isPandaScore
                  ? ` 1° ${hasCardPoints ? 'Más puntos (aciertos más cartas)' : 'Más aciertos totales (Hits)'} → 2° Más sorpresas acertadas (Upsets ≤25%).`
                  : ` 1° ${hasCardPoints ? 'Más puntos (aciertos más cartas)' : 'Más aciertos totales (Hits)'} → 2° Más sorpresas acertadas (Upsets ≤25%) → 3° Menos humillaciones (derrotas por 3+ goles).`}
              </div>
            </div>

            {/* Tabla de Posiciones */}
            {loadingStandings ? (
              <div className="standings-page__loading">
                <RefreshCw size={28} className="standings-page__spin" aria-hidden="true" />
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

      {/* VISTA 2: PREMIOS Y GALARDONES (Arena Expresivo, mismo markup que AwardsPage) */}
      {mainTab === 'awards' && (
        <div className="standings-page__awards-container">
          {/* Acceso destacado al Salón de Campeones (SPEC-024) */}
          <ChampionsAccessCard />

          {loadingAwards ? (
            <div className="awards-page__loading">
              <RefreshCw size={28} className="standings-page__spin" aria-hidden="true" />
              <p>Cargando reconocimientos de la jornada...</p>
            </div>
          ) : awards.length === 0 ? (
            <div className="awards-page__empty">
              <Trophy size={48} className="awards-page__empty-icon" aria-hidden="true" />
              <h3>Aún no hay galardones asignados</h3>
              <p>
                Los reconocimientos y premios se calculan automáticamente al finalizar y calificar
                los partidos de cada jornada.
              </p>
            </div>
          ) : (
            <div className="awards-page__grid">
              {awards.map((award) => (
                <AwardCard key={award.id} award={award} />
              ))}
            </div>
          )}
        </div>
      )}

      {/* VISTA 3: RETOS Y APUESTAS SOCIALES (SPEC-022) */}
      {mainTab === 'challenges' && (
        <div className="standings-page__challenges-container">
          {/* Si el usuario tiene invitaciones pendientes en esta jornada, destacarlas */}
          {userPendingChallenges.length > 0 && (
            <section className="standings-page__section">
              <h2 className="standings-page__section-title">
                <span className="standings-page__section-label">
                  <Mail size={16} aria-hidden="true" />
                  <span>Mis Invitaciones Pendientes</span>
                </span>
                <span className="standings-page__tab-badge">{userPendingChallenges.length}</span>
              </h2>
              <div className="challenges-grid">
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
          <section className="standings-page__section">
            <div className="standings-page__section-header">
              <h2 className="standings-page__section-title">
                <Swords size={20} aria-hidden="true" />
                <span>Retos de la Jornada {currentWeek?.name ? `(${currentWeek.name})` : ''}</span>
              </h2>
              <span className="standings-page__section-meta">
                {weekChallenges.length} reto{weekChallenges.length !== 1 ? 's' : ''} registrado{weekChallenges.length !== 1 ? 's' : ''}
              </span>
            </div>

            {loadingChallenges ? (
              <div className="standings-page__loading">
                <RefreshCw size={24} className="standings-page__spin" aria-hidden="true" />
                <p>Cargando retos de la jornada...</p>
              </div>
            ) : weekChallenges.length === 0 ? (
              <div className="standings-page__empty">
                <h3 className="standings-page__empty-title">
                  Aún no hay retos lanzados para esta jornada
                </h3>
                <p className="standings-page__empty-text">
                  {isWeekLocked
                    ? 'Esta jornada ya se encuentra cerrada o concluida. Los retos solo pueden lanzarse antes del inicio del primer partido.'
                    : 'Ponte a prueba con tus compañeros: reta a quién saca más puntos, el marcador exacto del clásico o quién resiste más en muerte súbita.'}
                </p>
                {!isWeekLocked && selectedWeekId && (
                  <button
                    type="button"
                    className="btn btn--primary"
                    onClick={() => setIsCreateModalOpen(true)}
                  >
                    <Swords size={16} aria-hidden="true" />
                    <span>Lanzar Reto Ahora</span>
                  </button>
                )}
              </div>
            ) : (
              <div className="challenges-grid">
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
