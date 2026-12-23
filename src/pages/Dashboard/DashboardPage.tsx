import React, { useMemo, useState } from 'react';
import { useOutletContext, Link } from 'react-router-dom';
import { useSelector } from 'react-redux';
import { SegmentedControl, Select } from 'glisse';
import type { RootState } from '../../store';
import {
  Trophy,
  Copy,
  Check,
  CheckCircle2,
  Clock,
  Edit3,
  Info,
  X,
  Plus,
  UserPlus,
  Lock,
  Bot,
  AlertCircle,
  RotateCw,
  Flame,
  ChevronRight,
  Swords,
  CreditCard,
  Trash2,
} from 'lucide-react';
import { useDashboard } from '../../hooks/useDashboard';
import { usePicks } from '../../hooks/usePicks';
import { useIsPandaScoreLeague } from '../../hooks/useIsPandaScoreLeague';
import { useGetLiguillaOverviewQuery } from '../../services/api';
import { usePageTelemetry } from '../../components/layout/PageTelemetryContext';
import { MatchCard } from '../../components/matches/MatchCard';
import { MatchPicker } from '../../components/picks/MatchPicker';
import { PicksMatrix } from '../../components/picks/PicksMatrix';
import { CustomEventsArena } from '../../components/events/CustomEventsArena';
import { PendingChallengesBanner } from '../../components/challenges/PendingChallengesBanner';
import { WrappedBanner } from '../Wrapped/WrappedBanner';
import { CardsAccessCard } from '../../components/cards/CardsAccessCard';
import { WeekCardUses } from '../../components/cards/WeekCardUses';
import { RemoveMemberDialog } from '../../components/quiniela/RemoveMemberDialog';
import type { QuinielaMember } from '../../types';
import './DashboardPage.css';

interface OutletContextType {
  openCreateModal: () => void;
  openJoinModal: () => void;
}

type DashboardTab = 'picks' | 'matrix' | 'standings';

const WELCOME_STEPS = [
  {
    num: '01',
    title: 'Elige tu Liga',
    desc: 'Compite en Liga MX, Champions League y torneos internacionales.',
  },
  {
    num: '02',
    title: 'Pronostica cada Jornada',
    desc: 'Predice resultados, acumula rachas de aciertos y escala posiciones.',
  },
  {
    num: '03',
    title: 'Gana la Bolsa Acumulada',
    desc: 'Tabla de posiciones en vivo y reparto de premios para los primeros lugares.',
  },
];

export const DashboardPage: React.FC = () => {
  const { openCreateModal, openJoinModal } = useOutletContext<OutletContextType>();
  const [activeTab, setActiveTab] = useState<DashboardTab>('picks');
  const [memberToRemove, setMemberToRemove] = useState<QuinielaMember | null>(null);
  const currentUser = useSelector((state: RootState) => state.auth.user);

  const {
    quiniela,
    isLoading: isDashboardLoading,
    hasQuinielas,
    copiedCode,
    isOwnerOrAdmin,
    handleCopyInviteCode,
    handleTogglePayment,
  } = useDashboard();

  const isPandaScoreLeague = useIsPandaScoreLeague(quiniela?.leagueId);

  const { data: liguillaData } = useGetLiguillaOverviewQuery(quiniela?.id || 0, {
    skip: !quiniela?.id,
  });
  const liguillaOverview = liguillaData?.data;
  const showLiguillaHero = isOwnerOrAdmin || (liguillaOverview && (liguillaOverview.isAvailable || liguillaOverview.status !== 'HIDDEN'));
  // Liga MX conserva los textos de Liguilla; el resto de formatos usa lenguaje genérico de playoffs
  const liguillaIsFmf = !liguillaOverview?.formatCode || liguillaOverview.formatCode === 'FMF_LIGUILLA';

  const {
    selectedWeekId,
    setSelectedWeekId,
    weeks,
    matches,
    userPicks,
    allPicks,
    members: pickMembers,
    currentUserMemberId: picksCurrentUserMemberId,
    isLocked: isWeekLocked,
    isRevealed,
    allowsDraw,
    weekName,
    completedPicksCount,
    totalMatchesCount,
    isComplete,
    deadlineFormatted,
    recentlyModifiedMatchId,
    isOwnerOrAdmin: isPicksAdmin,
    isFetching: isFetchingPicks,
    hasLiveMatches,
    isSubmitting: isSubmittingPick,
    isLocking: isLockingWeek,
    toast: picksToast,
    clearToast: clearPicksToast,
    handleVote,
    handleLockAndAutofill,
    refetchPicks,
  } = usePicks();

  const hasQuiniela = Boolean(quiniela);
  const quinielaType = quiniela?.quinielaType;
  const isCustomEvents = quinielaType === 'CustomEvents';
  const showWeekTools = activeTab !== 'standings' && !isCustomEvents;

  // Las referencias de controles/acción se estabilizan porque se publican al TopTelemetryBar.
  const telemetryControls = useMemo(() => {
    if (!hasQuiniela) return null;
    return (
      <div className="dashboard-telemetry-controls">
        <SegmentedControl
          size="sm"
          value={activeTab}
          onValueChange={(v) => setActiveTab(v as DashboardTab)}
          items={[
            { value: 'picks', label: 'Pronósticos' },
            { value: 'matrix', label: 'Matriz' },
            { value: 'standings', label: 'Bolsa' },
          ]}
        />
        {showWeekTools && weeks.length > 0 && (
          <Select
            size="sm"
            aria-label="Seleccionar jornada"
            value={String(selectedWeekId ?? '')}
            onValueChange={(v) => setSelectedWeekId(Number(v))}
            items={weeks.map((w) => ({ value: String(w.id), label: w.name }))}
          />
        )}
      </div>
    );
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeTab, weeks, selectedWeekId, hasQuiniela, quinielaType]);

  const telemetryPrimaryAction = useMemo(() => {
    if (!hasQuiniela || !showWeekTools) return null;
    return (
      <button
        type="button"
        className="btn btn--secondary btn--sm"
        onClick={() => refetchPicks()}
        disabled={isFetchingPicks}
      >
        <RotateCw size={14} className={isFetchingPicks ? 'spin-anim' : ''} aria-hidden="true" />
        <span>{isFetchingPicks ? 'Actualizando...' : 'Actualizar'}</span>
      </button>
    );
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeTab, hasQuiniela, quinielaType, isFetchingPicks, refetchPicks]);

  const selectedWeek = weeks.find((w) => w.id === selectedWeekId);
  const seasonLabel = (quiniela?.seasonName || quiniela?.leagueName || '').toUpperCase();

  let telemetryStatus: { label: string; tone: 'live' | 'open' | 'locked' } = {
    label: 'ABIERTA',
    tone: 'open',
  };
  if (hasLiveMatches) {
    telemetryStatus = { label: 'EN VIVO', tone: 'live' };
  } else if (isWeekLocked) {
    telemetryStatus = { label: 'BLOQUEADA', tone: 'locked' };
  } else if (deadlineFormatted) {
    telemetryStatus = { label: `CIERRA ${deadlineFormatted.toUpperCase()}`, tone: 'open' };
  }

  usePageTelemetry(
    !hasQuinielas || isDashboardLoading || !quiniela
      ? {
          title: 'PICKS',
          subtitle: isDashboardLoading ? 'CARGANDO...' : 'SIN QUINIELA ACTIVA',
          hideRightRail: true,
          mode: 'broadcast',
        }
      : {
          title: 'PICKS',
          subtitle: selectedWeek ? `${selectedWeek.name.toUpperCase()} // ${seasonLabel}` : seasonLabel,
          statusBadge: telemetryStatus,
          controls: telemetryControls,
          primaryAction: telemetryPrimaryAction,
          hideRightRail: activeTab !== 'picks' || isCustomEvents,
          mode: 'broadcast',
        }
  );

  if (isDashboardLoading) {
    return (
      <div className="dashboard-empty" role="status">
        <p className="dashboard-empty__text">Cargando información de quinielas...</p>
      </div>
    );
  }

  if (!hasQuinielas) {
    return (
      <div className="dashboard-welcome">
        <span className="telemetry-tag telemetry-tag--open">TEMPORADA 2026 // BIENVENIDA</span>

        <h1 className="dashboard-welcome__title">Configura tu Quiniela</h1>

        <p className="dashboard-welcome__subtitle">
          Crea tu propia quiniela o únete con un código de invitación para pronosticar y competir por la bolsa acumulada.
        </p>

        <ol className="dashboard-welcome__steps">
          {WELCOME_STEPS.map((step) => (
            <li key={step.num} className="dashboard-welcome__step">
              <span className="dashboard-welcome__step-num">{step.num}</span>
              <div className="dashboard-welcome__step-body">
                <div className="dashboard-welcome__step-title">{step.title}</div>
                <div className="dashboard-welcome__step-desc">{step.desc}</div>
              </div>
            </li>
          ))}
        </ol>

        <div className="dashboard-welcome__actions">
          <button type="button" className="btn btn--primary" onClick={openCreateModal}>
            <Plus size={18} aria-hidden="true" />
            <span>Crear mi primera quiniela</span>
          </button>
          <button type="button" className="btn btn--secondary" onClick={openJoinModal}>
            <UserPlus size={18} aria-hidden="true" />
            <span>Unirme con código de invitación</span>
          </button>
        </div>

        {/* CTA directo para participantes migrados */}
        <div className="dashboard-welcome__claim">
          <h2 className="dashboard-welcome__claim-title">¿Ya participabas en la Quiniela Apertura 2026?</h2>
          <p className="dashboard-welcome__claim-desc">
            Si tienes aciertos y puntos de las jornadas 1 a la 9, selecciona tu apodo para ligarlo a tu cuenta de inmediato.
          </p>
          <Link to="/activar" className="btn btn--primary">
            Seleccionar mi nombre y ligar mis puntos
          </Link>
        </div>
      </div>
    );
  }

  if (!quiniela) {
    return (
      <div className="dashboard-empty" role="status">
        <p className="dashboard-empty__text">Cargando información de tu quiniela...</p>
        <p className="dashboard-empty__hint">
          Si tarda en cargar, selecciona tu quiniela en el selector de la barra superior.
        </p>
      </div>
    );
  }

  const paidMembersCount = quiniela.members?.filter((m) => m.paidFee).length || 0;
  const totalPot = paidMembersCount * Number(quiniela.entryFee);
  const firstPrize = (totalPot * Number(quiniela.firstPlacePct)) / 100;
  const secondPrize = (totalPot * Number(quiniela.secondPlacePct)) / 100;
  const thirdPrize = (totalPot * Number(quiniela.thirdPlacePct)) / 100;

  const currentMember = quiniela.members?.find(
    (m) =>
      (currentUser?.id && m.userId === currentUser.id) ||
      (currentUser?.username && m.alias.toLowerCase() === currentUser.username.toLowerCase()) ||
      (currentUser?.displayName && m.alias.toLowerCase() === currentUser.displayName.toLowerCase())
  );
  const effectiveCurrentUserMemberId =
    picksCurrentUserMemberId ??
    quiniela.currentUserMemberId ??
    currentMember?.id;
  const progressPct = totalMatchesCount > 0 ? Math.round((completedPicksCount / totalMatchesCount) * 100) : 0;
  const missingPicksCount = totalMatchesCount - completedPicksCount;
  const membersCount = quiniela.members?.length || 0;

  return (
    <div className="dashboard-page">
      {/* ─────────────────────────────────────────────────────────────
          TAB 1: PRONÓSTICOS DE LA JORNADA / EVENTOS
          ───────────────────────────────────────────────────────────── */}
      {activeTab === 'picks' && (
        isCustomEvents ? (
          <CustomEventsArena quiniela={quiniela} activeMode="picks" />
        ) : (
          <div className="dashboard-split">
            <div className="dashboard-main">
              {/* Acceso al álbum de cartas (SPEC-032); solo si la quiniela activa tiene cartas */}
              <CardsAccessCard />

              {/* Franja plana de estado de la quiniela */}
              {totalMatchesCount > 0 && (
                <div
                  className={`dashboard-status-strip ${
                    isComplete ? 'dashboard-status-strip--complete' : 'dashboard-status-strip--pending'
                  }`}
                >
                  <div className="dashboard-status-strip__main">
                    {isComplete ? (
                      <CheckCircle2 size={16} aria-hidden="true" />
                    ) : (
                      <Info size={16} aria-hidden="true" />
                    )}
                    <span className="dashboard-status-strip__text">
                      {isComplete
                        ? `Quiniela completa: ${completedPicksCount} de ${totalMatchesCount} pronósticos registrados en ${weekName}`
                        : `Te faltan ${missingPicksCount} partido${missingPicksCount > 1 ? 's' : ''} por pronosticar`}
                    </span>
                  </div>
                  <div className="dashboard-status-strip__meta">
                    {deadlineFormatted && (
                      <span className="dashboard-status-strip__deadline">
                        <Clock size={13} aria-hidden="true" />
                        Límite: <strong>{deadlineFormatted}</strong>
                      </span>
                    )}
                    {!isWeekLocked && (
                      <span className="dashboard-status-strip__hint">
                        <Edit3 size={13} aria-hidden="true" />
                        Puedes modificar tus picks antes de la fecha límite
                      </span>
                    )}
                    {isPicksAdmin && !isWeekLocked && (
                      <button
                        type="button"
                        className="btn btn--secondary btn--sm"
                        onClick={handleLockAndAutofill}
                        disabled={isLockingWeek}
                        title="Cierra la jornada inmediatamente y genera pronósticos aleatorios para los miembros rezagados"
                      >
                        <Bot size={14} aria-hidden="true" />
                        <span>{isLockingWeek ? 'Cerrando y Autollenando...' : 'Cerrar y Autollenar Faltantes'}</span>
                      </button>
                    )}
                  </div>
                </div>
              )}

              {/* Grid de partidos con MatchPicker integrado */}
              {matches.length === 0 ? (
                <div className="dashboard-empty">
                  <p className="dashboard-empty__text">
                    No hay partidos registrados para {weekName}. Puedes sincronizarlos desde el menú de partidos.
                  </p>
                </div>
              ) : (
                <div className="dashboard-matches-grid">
                  {matches.map((match) => (
                    <MatchCard key={match.id} match={match}>
                      <MatchPicker
                        match={match}
                        currentPick={userPicks[match.id]}
                        allowsDraw={allowsDraw}
                        isWeekLocked={isWeekLocked}
                        isSubmitting={isSubmittingPick}
                        isRecentlyModified={recentlyModifiedMatchId === match.id}
                        onSelectPick={handleVote}
                      />
                    </MatchCard>
                  ))}
                </div>
              )}
            </div>

            {/* Right Telemetry Rail */}
            <aside className="dashboard-rail" aria-label="Telemetría de la quiniela">
              {/* 1. Quiniela e invitación */}
              <section className="dashboard-rail__section">
                <h2 className="dashboard-rail__title">{quiniela.name}</h2>
                <div className="dashboard-rail__tags">
                  <span className="telemetry-tag">{quiniela.leagueName}</span>
                  <span className="telemetry-tag">{quiniela.sportName}</span>
                </div>
                <div className="dashboard-rail__label">CÓDIGO DE INVITACIÓN</div>
                <div className="dashboard-rail__invite">
                  <code className="dashboard-rail__invite-code">{quiniela.inviteCode}</code>
                  <button
                    type="button"
                    className="btn btn--secondary btn--sm"
                    onClick={handleCopyInviteCode}
                    title="Copiar código"
                  >
                    {copiedCode ? <Check size={14} aria-hidden="true" /> : <Copy size={14} aria-hidden="true" />}
                    <span>{copiedCode ? 'Copiado' : 'Copiar'}</span>
                  </button>
                </div>
                <Link to="/fixtures" className="dashboard-rail__link">
                  <span>Ver Calendario</span>
                  <ChevronRight size={14} aria-hidden="true" />
                </Link>
              </section>

              {/* 2. Progreso de picks */}
              <section className="dashboard-rail__section">
                <div className="dashboard-rail__label">PROGRESO DE PICKS</div>
                <div className="dashboard-rail__stat">
                  <span className="dashboard-rail__stat-value">
                    {completedPicksCount} / {totalMatchesCount}
                  </span>
                  <span className="dashboard-rail__stat-pct">{progressPct}%</span>
                </div>
                <div
                  className="dashboard-rail__progress-track"
                  role="progressbar"
                  aria-valuemin={0}
                  aria-valuemax={100}
                  aria-valuenow={progressPct}
                  aria-label="Progreso de pronósticos"
                >
                  <div className="dashboard-rail__progress-fill" style={{ width: `${progressPct}%` }} />
                </div>
              </section>

              {/* 3. Bolsa y reparto */}
              <section className="dashboard-rail__section">
                <div className="dashboard-rail__label">BOLSA Y REPARTO</div>
                <div className="dashboard-rail__pot">${totalPot.toLocaleString('es-MX')} MXN</div>
                <div className="dashboard-rail__prizes">
                  <div className="dashboard-rail__prize">
                    <span className="dashboard-rail__prize-pos">1°</span>
                    <span className="dashboard-rail__prize-pct">{quiniela.firstPlacePct}%</span>
                    <span className="dashboard-rail__prize-amount">${firstPrize.toLocaleString('es-MX')}</span>
                  </div>
                  <div className="dashboard-rail__prize">
                    <span className="dashboard-rail__prize-pos">2°</span>
                    <span className="dashboard-rail__prize-pct">{quiniela.secondPlacePct}%</span>
                    <span className="dashboard-rail__prize-amount">${secondPrize.toLocaleString('es-MX')}</span>
                  </div>
                  <div className="dashboard-rail__prize">
                    <span className="dashboard-rail__prize-pos">3°</span>
                    <span className="dashboard-rail__prize-pct">{quiniela.thirdPlacePct}%</span>
                    <span className="dashboard-rail__prize-amount">${thirdPrize.toLocaleString('es-MX')}</span>
                  </div>
                </div>
                <div className="dashboard-rail__meta">
                  <span className="dashboard-rail__meta-num">
                    {paidMembersCount} / {membersCount}
                  </span>{' '}
                  con cuota cubierta
                </div>
                <button
                  type="button"
                  className="dashboard-rail__link"
                  onClick={() => setActiveTab('standings')}
                >
                  <span>Ver Bolsa y Miembros</span>
                  <ChevronRight size={14} aria-hidden="true" />
                </button>
              </section>

              {/* 4. Alertas / Arena */}
              <section className="dashboard-rail__section">
                <WrappedBanner quinielaId={quiniela.id} />
                <PendingChallengesBanner
                  quinielaId={quiniela.id}
                  weekMatches={matches}
                  isLoL={isPandaScoreLeague}
                  allowsDraw={allowsDraw}
                />

                {showLiguillaHero && (
                  <Link to="/liguilla" className="dashboard-rail__alert-link">
                    <Trophy size={16} aria-hidden="true" />
                    <span className="dashboard-rail__alert-body">
                      <span className="dashboard-rail__alert-title">
                        {liguillaIsFmf ? "Pick'em Liguilla" : "Pick'em Playoffs"}
                      </span>
                      <span className="dashboard-rail__alert-sub">
                        {liguillaOverview?.userBracket
                          ? `Pronóstico confirmado (${liguillaOverview.userBracket.totalScore} pts)`
                          : liguillaIsFmf
                          ? 'Pronostica el camino al título'
                          : 'Pronostica ronda por ronda'}
                      </span>
                    </span>
                    <ChevronRight size={16} aria-hidden="true" />
                  </Link>
                )}

                <Link to="/standings?tab=challenges" className="dashboard-rail__alert-link">
                  <Swords size={16} aria-hidden="true" />
                  <span className="dashboard-rail__alert-body">
                    <span className="dashboard-rail__alert-title">Duelos y Retos</span>
                  </span>
                  <ChevronRight size={16} aria-hidden="true" />
                </Link>
              </section>
            </aside>
          </div>
        )
      )}

      {/* ─────────────────────────────────────────────────────────────
          TAB 2: MATRIZ DE RIVALES
          ───────────────────────────────────────────────────────────── */}
      {activeTab === 'matrix' && (
        isCustomEvents ? (
          <CustomEventsArena quiniela={quiniela} activeMode="matrix" />
        ) : (
          <div className="dashboard-matrix">
            {isPicksAdmin && !isWeekLocked && (
              <div className="dashboard-matrix__admin">
                <button
                  type="button"
                  className="btn btn--secondary btn--sm"
                  onClick={handleLockAndAutofill}
                  disabled={isLockingWeek}
                >
                  <Bot size={14} aria-hidden="true" />
                  <span>{isLockingWeek ? 'Cerrando...' : 'Cerrar y Autollenar para Revelar'}</span>
                </button>
              </div>
            )}

            {!isRevealed ? (
              <div className="dashboard-locked-notice">
                <Lock size={24} aria-hidden="true" />
                <h3 className="dashboard-locked-notice__title">Pronósticos ocultos por juego limpio</h3>
                <p className="dashboard-locked-notice__text">
                  Para evitar copias o espionaje de selecciones, los pronósticos de todos los participantes se mantendrán ocultos hasta el arranque del primer partido de la jornada. En ese momento, la matriz completa se revelará en tiempo real.
                </p>
              </div>
            ) : (
              <PicksMatrix
                matches={matches}
                members={pickMembers}
                picks={allPicks}
                currentUserMemberId={effectiveCurrentUserMemberId}
                allowsDraw={allowsDraw}
              />
            )}

            {/* Cartas de la jornada de los rivales (SPEC-032 entrega 2); solo con cartas activadas */}
            {quiniela.cardsEnabled && selectedWeekId != null && (
              <WeekCardUses quinielaId={quiniela.id} weekId={selectedWeekId} />
            )}
          </div>
        )
      )}

      {/* ─────────────────────────────────────────────────────────────
          TAB 3: BOLSA Y PARTICIPANTES
          ───────────────────────────────────────────────────────────── */}
      {activeTab === 'standings' && (
        <div className="dashboard-standings">
          <div className="dashboard-kpi-strip broadcast-card">
            <div className="dashboard-kpi-strip__item">
              <span className="dashboard-kpi-strip__label">Participantes</span>
              <span className="dashboard-kpi-strip__value">{membersCount}</span>
              <span className="dashboard-kpi-strip__hint">{paidMembersCount} con cuota cubierta</span>
            </div>
            <div className="dashboard-kpi-strip__item">
              <span className="dashboard-kpi-strip__label">Bolsa acumulada</span>
              <span className="dashboard-kpi-strip__value dashboard-kpi-strip__value--turf">
                ${totalPot.toLocaleString('es-MX')} MXN
              </span>
            </div>
            <div className="dashboard-kpi-strip__item">
              <span className="dashboard-kpi-strip__label">Premio 1er lugar ({quiniela.firstPlacePct}%)</span>
              <span className="dashboard-kpi-strip__value dashboard-kpi-strip__value--gold">
                ${firstPrize.toLocaleString('es-MX')} MXN
              </span>
            </div>
          </div>

          <div className="broadcast-card dashboard-members-card">
            <div className="dashboard-members-header">
              <h2 className="dashboard-members-header__title">Miembros de la Quiniela</h2>
              {isOwnerOrAdmin && (
                <span className="dashboard-members-admin-hint">
                  Modo administrador: marca pagos haciendo clic
                </span>
              )}
            </div>

            <div className="dashboard-members-scroll">
              <table className="dashboard-members-table">
                <thead>
                  <tr>
                    <th>#</th>
                    <th>Participante / Alias</th>
                    <th>Rol</th>
                    {isCustomEvents && <th className="dashboard-members-table__num">Puntos</th>}
                    <th className="dashboard-members-table__num">Aciertos</th>
                    <th className="dashboard-members-table__num">Racha</th>
                    <th>Cuota Cubierta</th>
                  </tr>
                </thead>
                <tbody>
                  {quiniela.members?.map((member, index) => {
                    const isThisUser = member.id === effectiveCurrentUserMemberId;
                    const canRemove = Boolean(quiniela.canRemoveMembers) && member.userId !== quiniela.ownerId;
                    return (
                      <tr
                        key={member.id}
                        className={`dashboard-members-table__row ${
                          isThisUser ? 'dashboard-members-table__row--me' : ''
                        }`}
                      >
                        <td className="dashboard-members-table__rank">{index + 1}</td>
                        <td>
                          <div className={canRemove ? 'dashboard-members-table__removable' : undefined}>
                            <div className="dashboard-members-table__name">
                              <span className="dashboard-members-table__alias">
                                {member.alias}
                                {isThisUser && <span className="telemetry-tag telemetry-tag--open">TÚ</span>}
                              </span>
                              {member.displayName && member.displayName !== member.alias && (
                                <span className="dashboard-members-table__display">{member.displayName}</span>
                              )}
                            </div>
                            {canRemove && (
                              <button
                                type="button"
                                className="btn btn--ghost btn--icon dashboard-members-table__remove"
                                onClick={() => setMemberToRemove(member)}
                                aria-label={`Eliminar a ${member.alias}`}
                                title="Eliminar"
                              >
                                <Trash2 size={18} aria-hidden="true" />
                              </button>
                            )}
                          </div>
                        </td>
                        <td>
                          <span
                            className={`telemetry-tag ${
                              member.role === 'OWNER' ? 'telemetry-tag--arena' : ''
                            }`}
                          >
                            {member.role}
                          </span>
                        </td>
                        {isCustomEvents && (
                          <td className="dashboard-members-table__num">{member.totalPoints ?? 0} pts</td>
                        )}
                        <td className="dashboard-members-table__num">{member.totalHits}</td>
                        <td className="dashboard-members-table__num">
                          {member.currentStreak > 0 ? (
                            <span className="dashboard-members-table__streak">
                              <Flame size={13} aria-hidden="true" />
                              <span>{member.currentStreak}</span>
                            </span>
                          ) : (
                            <span aria-label="Sin racha">-</span>
                          )}
                        </td>
                        <td>
                          {isOwnerOrAdmin ? (
                            <button
                              type="button"
                              className={`btn btn--sm ${member.paidFee ? 'btn--primary' : 'btn--secondary'}`}
                              onClick={() => handleTogglePayment(member.id, member.paidFee)}
                              title="Haz clic para alternar estado de pago"
                            >
                              <CreditCard size={14} aria-hidden="true" />
                              <span>{member.paidFee ? 'Cubierto' : 'Pendiente'}</span>
                            </button>
                          ) : (
                            <span className={`telemetry-tag ${member.paidFee ? 'telemetry-tag--open' : ''}`}>
                              {member.paidFee ? 'Cubierto' : 'Pendiente'}
                            </span>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {memberToRemove && (
        <RemoveMemberDialog
          quinielaId={quiniela.id}
          member={memberToRemove}
          onClose={() => setMemberToRemove(null)}
        />
      )}

      {/* Notificación flotante de confirmación (siempre visible con scroll) */}
      {picksToast && (
        <div
          className={`dashboard-toast-floating dashboard-toast-floating--${
            picksToast.isModification ? 'modification' : picksToast.type
          }`}
          onClick={clearPicksToast}
          role="status"
          aria-live="polite"
        >
          <div className="dashboard-toast-floating__content">
            {picksToast.isModification ? (
              <Edit3 size={18} aria-hidden="true" />
            ) : picksToast.type === 'success' ? (
              <CheckCircle2 size={18} aria-hidden="true" />
            ) : (
              <AlertCircle size={18} aria-hidden="true" />
            )}
            <span>{picksToast.message}</span>
          </div>
          <button
            type="button"
            className="dashboard-toast-floating__close"
            onClick={(e) => {
              e.stopPropagation();
              clearPicksToast();
            }}
            aria-label="Cerrar notificación"
          >
            <X size={14} aria-hidden="true" />
          </button>
        </div>
      )}
    </div>
  );
};
