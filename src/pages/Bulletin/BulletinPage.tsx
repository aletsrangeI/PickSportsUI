import React, { useMemo } from 'react';
import { Select } from 'glisse';
import { useBulletin } from '../../hooks/useBulletin';
import { usePageTelemetry } from '../../components/layout/PageTelemetryContext';
import type { BulletinPulse, BulletinWinner, PodiumMember, RadarMover } from '../../types';
import { UserAvatar } from '../../components/common/UserAvatar';
import { BulletinChronicle } from './BulletinChronicle';
import { useIsPandaScoreLeague } from '../../hooks/useIsPandaScoreLeague';
import {
  Activity,
  AlertCircle,
  BadgeCheck,
  CalendarClock,
  Check,
  CircleDot,
  Clock,
  Coins,
  Crown,
  Flame,
  HeartHandshake,
  HelpCircle,
  History,
  Medal,
  Megaphone,
  Moon,
  Newspaper,
  Pencil,
  Radar,
  Skull,
  Swords,
  Target,
  TrendingDown,
  TrendingUp,
  Trophy,
  X,
  Zap,
} from 'lucide-react';
import './BulletinPage.css';

const MEDALS: Record<number, { label: string; modifier: string }> = {
  1: { label: 'Oro', modifier: 'gold' },
  2: { label: 'Plata', modifier: 'silver' },
  3: { label: 'Bronce', modifier: 'bronze' },
};

const formatCountdown = (firstGameUtc?: string | null): string | null => {
  if (!firstGameUtc) return null;
  const diff = new Date(firstGameUtc).getTime() - Date.now();
  if (Number.isNaN(diff) || diff <= 0) return null;
  const days = Math.floor(diff / 86_400_000);
  const hours = Math.floor((diff % 86_400_000) / 3_600_000);
  const minutes = Math.floor((diff % 3_600_000) / 60_000);
  if (days > 0) return `${days}d ${hours}h`;
  if (hours > 0) return `${hours}h ${minutes}m`;
  return `${minutes}m`;
};

const formatDate = (iso?: string | null): string => {
  if (!iso) return '';
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '';
  return date.toLocaleDateString('es-MX', { day: 'numeric', month: 'long', year: 'numeric' });
};

const formatPositions = (delta: number): string => {
  const abs = Math.abs(delta);
  return `${delta > 0 ? '+' : '−'}${abs} ${abs === 1 ? 'lugar' : 'lugares'}`;
};

const WinnerRow: React.FC<{ winner: BulletinWinner }> = ({ winner }) => (
  <div className="bulletin-winner">
    <UserAvatar src={winner.avatarUrl} alt={winner.alias} size="sm" />
    <div className="bulletin-winner__info">
      <span className="bulletin-winner__alias">{winner.alias}</span>
      {winner.notes && <span className="bulletin-winner__notes">{winner.notes}</span>}
    </div>
    <span className="bulletin-winner__value mono tabular-nums">
      {winner.value}
      {winner.secondaryValue ? ` · ${winner.secondaryValue}` : ''}
    </span>
  </div>
);

const PodiumCard: React.FC<{ member: PodiumMember; isPandaScore?: boolean }> = ({
  member,
  isPandaScore = false,
}) => {
  const medal = MEDALS[member.position] ?? { label: `${member.position}°`, modifier: 'default' };
  return (
    <article className={`podium-item podium-item--${medal.modifier}`}>
      <div className="podium-item__rank mono tabular-nums">
        <Medal size={18} strokeWidth={1.75} aria-label={`Medalla de ${medal.label}`} />
        <span>{member.position}°</span>
      </div>
      <UserAvatar src={member.avatarUrl} alt={member.alias} size="lg" />
      <h3 className="podium-item__alias">{member.alias}</h3>
      <p className="podium-item__stats mono tabular-nums">
        {member.hits} aciertos
        {member.cardPoints !== 0 && (
          <> · {member.cardPoints > 0 ? `+${member.cardPoints}` : member.cardPoints} de cartas</>
        )}
        {' · '}
        {member.accuracyPct}%
      </p>
      {(member.upsetHits > 0 || (!isPandaScore && member.humillaciones > 0)) && (
        <p className="podium-item__extra">
          {member.upsetHits > 0 && (
            <span className="podium-item__chip podium-item__chip--upset mono">
              <Zap size={12} strokeWidth={1.75} aria-hidden="true" />
              {member.upsetHits} sorpresa{member.upsetHits > 1 ? 's' : ''}
            </span>
          )}
          {!isPandaScore && member.humillaciones > 0 && (
            <span className="podium-item__chip podium-item__chip--infamy mono">
              <Skull size={12} strokeWidth={1.75} aria-hidden="true" />
              {member.humillaciones} goleada{member.humillaciones > 1 ? 's' : ''}
            </span>
          )}
        </p>
      )}
    </article>
  );
};

interface RadarCardProps {
  variant: 'up' | 'down';
  title: string;
  mover?: RadarMover | null;
  emptyText: string;
}

const RadarCard: React.FC<RadarCardProps> = ({ variant, title, mover, emptyText }) => {
  const Icon = variant === 'up' ? TrendingUp : TrendingDown;
  return (
    <div className={`bulletin-radar__item bulletin-radar__item--${variant}`}>
      <h3 className="bulletin-radar__title mono">
        <Icon size={14} strokeWidth={1.75} aria-hidden="true" />
        {title}
      </h3>
      {mover ? (
        <div className="bulletin-radar__body">
          <UserAvatar src={mover.avatarUrl} alt={mover.alias} size="md" />
          <div className="bulletin-radar__info">
            <span className="bulletin-radar__alias">{mover.alias}</span>
            <span className="bulletin-radar__ranks mono tabular-nums">
              {mover.previousRank}° → {mover.currentRank}° en la General
            </span>
            {mover.tiedCount > 0 && (
              <span className="bulletin-radar__tied">
                y {mover.tiedCount} más con el mismo movimiento
              </span>
            )}
          </div>
          <span className="bulletin-radar__delta mono tabular-nums">
            {formatPositions(mover.positionsDelta)}
          </span>
        </div>
      ) : (
        <p className="bulletin-empty-note">{emptyText}</p>
      )}
    </div>
  );
};

const PulseStrip: React.FC<{ pulse: BulletinPulse }> = ({ pulse }) => (
  <div className="bulletin-pulse">
    <div className="bulletin-pulse__metric">
      <span className="bulletin-pulse__label mono">
        <Activity size={13} strokeWidth={1.75} aria-hidden="true" />
        Efectividad Comunitaria
      </span>
      <strong className="bulletin-pulse__value mono tabular-nums">
        {pulse.communityAccuracyPct}%
      </strong>
      <span className="bulletin-pulse__detail mono tabular-nums">
        {pulse.totalHits} de {pulse.totalPicks} picks acertados
      </span>
    </div>
    <div className="bulletin-pulse__metric">
      <span className="bulletin-pulse__label mono">
        <HeartHandshake size={13} strokeWidth={1.75} aria-hidden="true" />
        El Consentido
      </span>
      {pulse.favorite ? (
        <>
          <div className="bulletin-pulse__team">
            {pulse.favorite.teamLogoUrl && (
              <img
                className="bulletin-pulse__logo"
                src={pulse.favorite.teamLogoUrl}
                alt={pulse.favorite.teamAbbr}
                loading="lazy"
              />
            )}
            <strong className="bulletin-pulse__value mono tabular-nums">
              {pulse.favorite.pickPct}%
            </strong>
          </div>
          <span className="bulletin-pulse__detail">
            confió en {pulse.favorite.teamName} ({pulse.favorite.matchLabel})
          </span>
          <span
            className={`bulletin-pulse__result mono bulletin-pulse__result--${pulse.favorite.won ? 'won' : 'lost'}`}
          >
            {pulse.favorite.won ? 'CUMPLIÓ' : 'NO CUMPLIÓ'}
          </span>
        </>
      ) : (
        <p className="bulletin-empty-note">Sin un favorito claro esta jornada.</p>
      )}
    </div>
  </div>
);

interface BulletinArchiveSelectorProps {
  seasons: Array<{ id: number; name: string; isCurrent: boolean }>;
  selectedSeasonId: number | null;
  onSelectSeason: (id: number) => void;
  weeks: Array<{ id: number; name: string; status: string }>;
  selectedWeekId: number | null;
  onSelectWeek: (id: number | null) => void;
}

const BulletinArchiveSelector: React.FC<BulletinArchiveSelectorProps> = ({
  seasons,
  selectedSeasonId,
  onSelectSeason,
  weeks,
  selectedWeekId,
  onSelectWeek,
}) => (
  <section className="bulletin-archive" aria-label="Histórico de Ediciones">
    <div className="bulletin-archive__header">
      <h3 className="bulletin-archive__title">
        <History size={16} strokeWidth={1.75} aria-hidden="true" />
        Archivo de Ediciones
      </h3>
      <p className="bulletin-archive__subtitle">
        Consulta resultados y crónicas de jornadas anteriores.
      </p>
    </div>
    <div className="bulletin-archive__filters">
      {seasons.length > 1 && (
        <div className="form-group bulletin-archive__filter">
          <label className="form-group__label" htmlFor="bulletin-season-bottom">
            Temporada
          </label>
          <select
            id="bulletin-season-bottom"
            className="form-group__select"
            value={selectedSeasonId || ''}
            onChange={(e) => onSelectSeason(Number(e.target.value))}
          >
            {seasons.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name} {s.isCurrent ? '(En curso)' : ''}
              </option>
            ))}
          </select>
        </div>
      )}
      <div className="form-group bulletin-archive__filter">
        <label className="form-group__label" htmlFor="bulletin-week-bottom">
          Edición / Jornada
        </label>
        <select
          id="bulletin-week-bottom"
          className="form-group__select"
          value={selectedWeekId ?? ''}
          onChange={(e) => onSelectWeek(e.target.value ? Number(e.target.value) : null)}
        >
          <option value="">Última edición oficial</option>
          {weeks.map((w) => (
            <option key={w.id} value={w.id}>
              {w.name}
            </option>
          ))}
        </select>
      </div>
    </div>
  </section>
);

const CHALLENGE_TYPE_META: Record<
  string,
  { label: string; tone: string; Icon: React.FC<{ size?: number; strokeWidth?: number; className?: string; 'aria-hidden'?: boolean }> }
> = {
  WEEKLY_RANK: { label: 'Posición Semanal', tone: 'info', Icon: TrendingUp },
  GENERAL_RANK: { label: 'Posición General', tone: 'gold', Icon: Trophy },
  MATCH_WINNER: { label: 'Directo al Partido', tone: 'warning', Icon: Swords },
  EXACT_SCORE: { label: 'Marcador Exacto', tone: 'loss', Icon: Target },
  SUDDEN_DEATH: { label: 'Muerte Súbita', tone: 'muted', Icon: Skull },
  TOTAL_GOALS: { label: 'Total de Goles', tone: 'turf', Icon: CircleDot },
};

export const BulletinPage: React.FC = () => {
  const {
    quinielaId,
    activeQuiniela,
    seasons,
    weeks,
    selectedSeasonId,
    selectedWeekId,
    bulletin,
    isLoadingBulletin,
    isBulletinError,
    refetchBulletin,
    isOwnerOrAdmin,
    isEditingAnnouncement,
    announcementDraft,
    isSavingAnnouncement,
    isEditingChronicle,
    headlineDraft,
    chronicleDraft,
    isRegeneratingChronicle,
    isSavingChronicle,
    setSelectedSeasonId,
    handleSelectWeek,
    setIsEditingAnnouncement,
    setAnnouncementDraft,
    handleSaveAnnouncement,
    setIsEditingChronicle,
    setHeadlineDraft,
    setChronicleDraft,
    handleRegenerateChronicle,
    handleSaveChronicle,
  } = useBulletin();

  // Ligas PandaScore (esports): nombres de jornada propios y sin términos de fútbol.
  const isPandaScore = useIsPandaScoreLeague(activeQuiniela?.leagueId);

  const handleSeasonChange = (id: number) => {
    setSelectedSeasonId(id);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleWeekChange = (id: number | null) => {
    handleSelectWeek(id);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const weekSelectItems = [
    { value: 'latest', label: 'Última edición' },
    ...weeks.map((w) => ({
      value: String(w.id),
      label: w.name,
    })),
  ];

  const seasonSelectItems = seasons.map((s) => ({
    value: String(s.id),
    label: s.isCurrent ? `${s.name} (En curso)` : s.name,
  }));

  const telemetryControls = useMemo(
    () =>
      quinielaId ? (
        <div className="bulletin-toolbar-controls">
          {seasonSelectItems.length > 1 && (
            <Select
              aria-label="Seleccionar temporada del boletín"
              size="sm"
              items={seasonSelectItems}
              value={selectedSeasonId ? String(selectedSeasonId) : ''}
              onValueChange={(value) => {
                const parsed = Number(value);
                if (Number.isFinite(parsed) && parsed > 0) handleSeasonChange(parsed);
              }}
            />
          )}
          <Select
            aria-label="Seleccionar jornada del boletín"
            size="sm"
            items={weekSelectItems}
            value={selectedWeekId ? String(selectedWeekId) : 'latest'}
            onValueChange={(value) => handleWeekChange(value === 'latest' ? null : Number(value))}
          />
        </div>
      ) : undefined,
    [quinielaId, seasonSelectItems, selectedSeasonId, weekSelectItems, selectedWeekId, handleSeasonChange, handleWeekChange]
  );

  usePageTelemetry({
    title: 'BOLETÍN',
    subtitle: bulletin
      ? `EDICIÓN ${isPandaScore ? bulletin.weekName : `JORNADA ${bulletin.weekNumber}`} // WEEKLY`
      : 'PICKSPORTS WEEKLY // CRÓNICA',
    mode: 'arena',
    hideRightRail: true,
    statusBadge: bulletin ? { label: 'OFICIAL', tone: 'arena' } : undefined,
    controls: telemetryControls,
  });

  if (!quinielaId) {
    return (
      <div className="bulletin-page__empty-state">
        <AlertCircle size={36} strokeWidth={1.75} aria-hidden="true" />
        <h2>No tienes ninguna quiniela seleccionada</h2>
        <p>Crea o únete a una quiniela para leer el boletín semanal.</p>
      </div>
    );
  }

  const countdown = formatCountdown(bulletin?.nextWeekInfo?.firstGameUtc);

  return (
    <div className="bulletin-page">
      {isLoadingBulletin && !bulletin ? (
        <div className="bulletin-page__loading" role="status" aria-live="polite">
          <div className="skeleton bulletin-skeleton__banner" />
          <div className="skeleton bulletin-skeleton__body" />
          <div className="skeleton bulletin-skeleton__body" />
        </div>
      ) : isBulletinError && !bulletin ? (
        <div className="bulletin-page__empty-container">
          <div className="bulletin-page__empty-state">
            <AlertCircle size={36} strokeWidth={1.75} aria-hidden="true" />
            <h2>No se pudo cargar la edición</h2>
            <p>El servicio no está disponible por ahora. Verifica tu conexión e intenta de nuevo.</p>
            <button
              type="button"
              className="btn btn--primary"
              onClick={() => {
                void refetchBulletin();
              }}
            >
              Reintentar
            </button>
          </div>
          <BulletinArchiveSelector
            seasons={seasons}
            selectedSeasonId={selectedSeasonId}
            onSelectSeason={handleSeasonChange}
            weeks={weeks}
            selectedWeekId={selectedWeekId}
            onSelectWeek={handleWeekChange}
          />
        </div>
      ) : !bulletin ? (
        <div className="bulletin-page__empty-container">
          <div className="bulletin-page__empty-state">
            <Newspaper size={36} strokeWidth={1.75} aria-hidden="true" />
            <h2>Aún no hay ediciones publicadas</h2>
            <p>PickSports Weekly se publica automáticamente al calificarse los partidos de la jornada.</p>
          </div>
          <BulletinArchiveSelector
            seasons={seasons}
            selectedSeasonId={selectedSeasonId}
            onSelectSeason={handleSeasonChange}
            weeks={weeks}
            selectedWeekId={selectedWeekId}
            onSelectWeek={handleWeekChange}
          />
        </div>
      ) : (
        <div className="bulletin-editorial-wrap">
          {/* Cabecera Portada Editorial Arena */}
          <header className="bulletin-masthead arena-banner">
            <Newspaper
              size={84}
              strokeWidth={1.35}
              className="arena-banner__watermark"
              aria-hidden="true"
            />
            <div className="bulletin-masthead__top">
              <span className="bulletin-masthead__seal mono tabular-nums">
                EDICIÓN {isPandaScore ? bulletin.weekName : `JORNADA ${bulletin.weekNumber}`}
              </span>
              <span className="bulletin-masthead__official mono">
                <BadgeCheck size={13} strokeWidth={1.75} aria-hidden="true" />
                OFICIAL
              </span>
            </div>
            <h1 className="bulletin-masthead__title">PickSports Weekly</h1>
            <p className="bulletin-masthead__kicker">
              Análisis editorial, podio y sala de trofeos de la jornada
            </p>
            <div className="bulletin-masthead__meta mono">
              <span>Cierre: {formatDate(bulletin.weekEndDate)}</span>
              {bulletin.publishedAtUtc && (
                <span>Publicado: {formatDate(bulletin.publishedAtUtc)}</span>
              )}
            </div>
          </header>

          {/* Grid Editorial + Rail Lateral (>=1280px) */}
          <div className="bulletin-layout">
            <div className="bulletin-layout__main">
              {/* Tablón del Administrador */}
              <section
                className="bulletin-section bulletin-banner"
                aria-label="Tablón del administrador"
              >
                <div className="bulletin-banner__header">
                  <h2 className="bulletin-section__title">
                    <Megaphone size={16} strokeWidth={1.75} aria-hidden="true" />
                    Tablón del Administrador
                  </h2>
                  {isOwnerOrAdmin && !isEditingAnnouncement && (
                    <button
                      type="button"
                      className="btn btn--ghost btn--sm"
                      onClick={() => setIsEditingAnnouncement(true)}
                    >
                      <Pencil size={13} strokeWidth={1.75} aria-hidden="true" />
                      Editar
                    </button>
                  )}
                </div>

                {isEditingAnnouncement ? (
                  <div className="bulletin-banner__editor">
                    <div className="form-group">
                      <label className="form-group__label" htmlFor="bulletin-announcement-input">
                        Anuncio oficial
                      </label>
                      <textarea
                        id="bulletin-announcement-input"
                        className="form-group__textarea"
                        rows={3}
                        maxLength={2000}
                        value={announcementDraft}
                        onChange={(e) => setAnnouncementDraft(e.target.value)}
                        placeholder="Escribe el anuncio oficial de la jornada..."
                      />
                    </div>
                    <div className="bulletin-banner__actions">
                      <button
                        type="button"
                        className="btn btn--ghost btn--sm"
                        onClick={() => {
                          setIsEditingAnnouncement(false);
                          setAnnouncementDraft(bulletin.adminAnnouncement ?? '');
                        }}
                      >
                        <X size={14} strokeWidth={1.75} aria-hidden="true" />
                        Cancelar
                      </button>
                      <button
                        type="button"
                        className="btn btn--primary btn--sm"
                        onClick={handleSaveAnnouncement}
                        disabled={isSavingAnnouncement}
                      >
                        <Check size={14} strokeWidth={1.75} aria-hidden="true" />
                        {isSavingAnnouncement ? 'Guardando...' : 'Guardar'}
                      </button>
                    </div>
                  </div>
                ) : bulletin.adminAnnouncement ? (
                  <p className="bulletin-banner__text">{bulletin.adminAnnouncement}</p>
                ) : (
                  <p className="bulletin-empty-note">Sin anuncios oficiales para esta edición.</p>
                )}

                {bulletin.nextWeekInfo && (
                  <div className="bulletin-banner__next">
                    <CalendarClock size={15} strokeWidth={1.75} aria-hidden="true" />
                    <span>
                      Próxima jornada: {bulletin.nextWeekInfo.weekName}
                      {bulletin.nextWeekInfo.firstGameUtc &&
                        ` · Cierra el ${formatDate(bulletin.nextWeekInfo.firstGameUtc)}`}
                    </span>
                    {countdown && (
                      <strong className="bulletin-banner__countdown mono tabular-nums">
                        {countdown}
                      </strong>
                    )}
                  </div>
                )}
              </section>

              {/* Avisos de Campeón (SPEC-024) */}
              {bulletin.championNotices && bulletin.championNotices.length > 0 && (
                <section
                  className="bulletin-section bulletin-champion-notices"
                  aria-label="Avisos de Campeón"
                >
                  <h2 className="bulletin-section__title bulletin-section__title--gold">
                    <Crown size={16} strokeWidth={1.75} aria-hidden="true" />
                    Avisos de Campeón
                  </h2>
                  <ul className="bulletin-champion-notices__list">
                    {bulletin.championNotices.map((notice, idx) => (
                      <li key={idx} className="bulletin-champion-notices__item">
                        <Trophy
                          size={15}
                          strokeWidth={1.75}
                          className="bulletin-champion-notices__icon"
                          aria-hidden="true"
                        />
                        <span className="bulletin-champion-notices__text">{notice}</span>
                      </li>
                    ))}
                  </ul>
                </section>
              )}

              {/* Crónica de la Jornada (Editorial Arena) */}
              <BulletinChronicle
                headline={bulletin.headline}
                chronicle={bulletin.chronicle}
                generatedByAi={bulletin.generatedByAi}
                narrativeModel={bulletin.narrativeModel}
                weekNumber={bulletin.weekNumber}
                weekLabel={isPandaScore ? bulletin.weekName : undefined}
                isOwnerOrAdmin={isOwnerOrAdmin}
                isEditing={isEditingChronicle}
                headlineDraft={headlineDraft}
                chronicleDraft={chronicleDraft}
                isRegenerating={isRegeneratingChronicle}
                isSaving={isSavingChronicle}
                onStartEdit={() => setIsEditingChronicle(true)}
                onCancelEdit={() => {
                  setIsEditingChronicle(false);
                  setHeadlineDraft(bulletin.headline ?? '');
                  setChronicleDraft(bulletin.chronicle ?? '');
                }}
                onSaveEdit={handleSaveChronicle}
                onRegenerate={handleRegenerateChronicle}
                onChangeHeadlineDraft={setHeadlineDraft}
                onChangeChronicleDraft={setChronicleDraft}
              />

              {/* El Podio */}
              <section className="bulletin-section" aria-label="Podio de la jornada">
                <h2 className="bulletin-section__title">
                  <Trophy size={16} strokeWidth={1.75} aria-hidden="true" />
                  El Podio de la Jornada
                </h2>
                {bulletin.podium.length === 0 ? (
                  <p className="bulletin-empty-note">Aún no hay resultados para esta edición.</p>
                ) : (
                  <div className="bulletin-podium">
                    {bulletin.podium.map((member) => (
                      <PodiumCard key={member.memberId} member={member} isPandaScore={isPandaScore} />
                    ))}
                  </div>
                )}
              </section>

              {/* Radar de la Tabla */}
              {bulletin.radar && (
                <section className="bulletin-section" aria-label="Radar de la Tabla">
                  <h2 className="bulletin-section__title">
                    <Radar size={16} strokeWidth={1.75} aria-hidden="true" />
                    Radar de la Tabla
                  </h2>
                  <div className="bulletin-radar">
                    <RadarCard
                      variant="up"
                      title="El Trepa Cerros"
                      mover={bulletin.radar.climber}
                      emptyText="Nadie escaló posiciones esta jornada."
                    />
                    <RadarCard
                      variant="down"
                      title="Caída Libre"
                      mover={bulletin.radar.faller}
                      emptyText="Nadie perdió posiciones esta jornada."
                    />
                  </div>
                </section>
              )}

              {/* El Pulso de la Jornada */}
              {bulletin.pulse && (
                <section className="bulletin-section" aria-label="El Pulso de la Jornada">
                  <h2 className="bulletin-section__title">
                    <Activity size={16} strokeWidth={1.75} aria-hidden="true" />
                    El Pulso de la Jornada
                  </h2>
                  <PulseStrip pulse={bulletin.pulse} />
                </section>
              )}

              {/* Salón de la Gloria */}
              <section className="bulletin-section bulletin-glory" aria-label="Salón de la Gloria">
                <h2 className="bulletin-section__title bulletin-section__title--gold">
                  <Crown size={16} strokeWidth={1.75} aria-hidden="true" />
                  Salón de la Gloria
                </h2>
                <div className="bulletin-awards-list">
                  <div className="bulletin-award bulletin-award--mvp">
                    <h3 className="bulletin-award__title mono">
                      <Trophy size={14} strokeWidth={1.75} aria-hidden="true" />
                      MVP de la Jornada
                    </h3>
                    {bulletin.awards.mvp.length > 0 ? (
                      bulletin.awards.mvp.map((w) => <WinnerRow key={w.memberId} winner={w} />)
                    ) : (
                      <p className="bulletin-empty-note">Desierto esta jornada.</p>
                    )}
                  </div>
                  <div className="bulletin-award bulletin-award--surprise">
                    <h3 className="bulletin-award__title mono">
                      <Zap size={14} strokeWidth={1.75} aria-hidden="true" />
                      Rey de las Sorpresas
                    </h3>
                    {bulletin.awards.surpriseKing.length > 0 ? (
                      bulletin.awards.surpriseKing.map((w) => (
                        <WinnerRow key={w.memberId} winner={w} />
                      ))
                    ) : (
                      <p className="bulletin-empty-note">Nadie acertó sorpresas.</p>
                    )}
                  </div>
                  <div className="bulletin-award bulletin-award--breaker">
                    <h3 className="bulletin-award__title mono">
                      <Flame size={14} strokeWidth={1.75} aria-hidden="true" />
                      Rompe-Quinielas
                    </h3>
                    {bulletin.awards.rompeQuinielas ? (
                      <div className="bulletin-breaker">
                        <span className="bulletin-breaker__match">
                          {bulletin.awards.rompeQuinielas.matchLabel}
                        </span>
                        <span className="bulletin-breaker__accuracy mono tabular-nums">
                          Solo {bulletin.awards.rompeQuinielas.accuracyPct}% de acierto (
                          {bulletin.awards.rompeQuinielas.correctPicks}/
                          {bulletin.awards.rompeQuinielas.totalPicks})
                        </span>
                      </div>
                    ) : (
                      <p className="bulletin-empty-note">Sin partidos calificados.</p>
                    )}
                  </div>
                </div>
              </section>

              {/* Sala de la Infamia (solo fútbol: en PandaScore no aplica) */}
              {!isPandaScore && (
              <section className="bulletin-section bulletin-infamy" aria-label="Sala de la Infamia">
                <header className="bulletin-infamy__header arena-banner arena-banner--loss">
                  <Skull
                    size={68}
                    strokeWidth={1.35}
                    className="arena-banner__watermark"
                    aria-hidden="true"
                  />
                  <span className="bulletin-infamy__kicker mono">SALA DE LA INFAMIA</span>
                  <h2 className="bulletin-infamy__title">Los castigos de la jornada</h2>
                </header>
                <div className="bulletin-awards-list bulletin-awards-list--infamy">
                  <div className="bulletin-award bulletin-award--humillado">
                    <h3 className="bulletin-award__title mono">
                      <Skull size={14} strokeWidth={1.75} aria-hidden="true" />
                      El Humillado
                    </h3>
                    {bulletin.awards.humillado.length > 0 ? (
                      bulletin.awards.humillado.map((w) => (
                        <WinnerRow key={w.memberId} winner={w} />
                      ))
                    ) : (
                      <p className="bulletin-empty-note">Nadie sufrió goleada.</p>
                    )}
                  </div>
                  <div className="bulletin-award bulletin-award--somnifero">
                    <h3 className="bulletin-award__title mono">
                      <Moon size={14} strokeWidth={1.75} aria-hidden="true" />
                      Víctima del Somnífero
                    </h3>
                    {bulletin.awards.somnifero.length > 0 ? (
                      bulletin.awards.somnifero.map((w) => (
                        <WinnerRow key={w.memberId} winner={w} />
                      ))
                    ) : (
                      <p className="bulletin-empty-note">Sin 0-0 traicioneros.</p>
                    )}
                  </div>
                  <div className="bulletin-award bulletin-award--empate">
                    <h3 className="bulletin-award__title mono">
                      <HelpCircle size={14} strokeWidth={1.75} aria-hidden="true" />
                      Rey del Empate Fallido
                    </h3>
                    {bulletin.awards.empateFallido.length > 0 ? (
                      bulletin.awards.empateFallido.map((w) => (
                        <WinnerRow key={w.memberId} winner={w} />
                      ))
                    ) : (
                      <p className="bulletin-empty-note">Todos los empates se cumplieron.</p>
                    )}
                  </div>
                </div>
              </section>
              )}

              {/* Resumen de Retos de la Jornada (SPEC-022) */}
              {bulletin.challenges && bulletin.challenges.length > 0 && (
                <section
                  className="bulletin-section bulletin-challenges"
                  aria-label="Resumen de Retos de la Jornada"
                >
                  <h2 className="bulletin-section__title">
                    <Swords size={16} strokeWidth={1.75} aria-hidden="true" />
                    Resumen de Retos de la Jornada
                  </h2>
                  <div className="bulletin-challenges-list">
                    {bulletin.challenges.map((challenge) => {
                      const winners = challenge.participants.filter((p) => p.outcome === 'WINNER');
                      const losers = challenge.participants.filter((p) => p.outcome === 'LOSER');
                      const declined = challenge.participants.filter(
                        (p) => p.status === 'DECLINED' || p.status === 'EXPIRED'
                      );
                      const isNoWinner = challenge.status === 'RESOLVED_NO_WINNER';
                      const typeMeta = CHALLENGE_TYPE_META[challenge.challengeType];
                      const TypeIcon = typeMeta?.Icon;

                      return (
                        <article
                          key={challenge.id}
                          className={`bulletin-challenge-item${
                            isNoWinner ? ' bulletin-challenge-item--no-winner' : ''
                          }`}
                        >
                          <header className="bulletin-challenge-item__header">
                            <span
                              className={`bulletin-challenge-item__type mono${
                                typeMeta ? ` bulletin-tone--${typeMeta.tone}` : ''
                              }`}
                            >
                              {TypeIcon && <TypeIcon size={13} strokeWidth={1.75} aria-hidden />}
                              <span>{isPandaScore && challenge.challengeType === 'TOTAL_GOALS'
                                ? 'Total de Mapas'
                                : typeMeta?.label ?? challenge.challengeType}</span>
                            </span>
                            <span
                              className={`bulletin-challenge-item__mode mono ${
                                challenge.payoutMode === 'WINNER_TAKES_ALL'
                                  ? 'bulletin-tone--gold'
                                  : 'bulletin-tone--loss'
                              }`}
                            >
                              {challenge.payoutMode === 'WINNER_TAKES_ALL' ? (
                                <>
                                  <Crown size={12} strokeWidth={1.75} aria-hidden="true" />
                                  <span>El Rey Cobra</span>
                                </>
                              ) : (
                                <>
                                  <Coins size={12} strokeWidth={1.75} aria-hidden="true" />
                                  <span>El Último Paga</span>
                                </>
                              )}
                            </span>
                          </header>

                          <div className="bulletin-challenge-item__stakes">
                            Apuesta: <strong>&ldquo;{challenge.stakesDescription}&rdquo;</strong>
                          </div>

                          {isNoWinner ? (
                            <div className="bulletin-challenge-item__roast">
                              <AlertCircle
                                size={18}
                                strokeWidth={1.75}
                                className="bulletin-challenge-item__roast-icon"
                                aria-hidden="true"
                              />
                              <div>
                                <strong>Nadie le atinó</strong>
                                <p>
                                  {challenge.resolutionSummary ||
                                    `Todos los participantes fallaron su pronóstico o se pasaron de ${isPandaScore ? 'mapas' : 'goles'}.`}
                                </p>
                              </div>
                            </div>
                          ) : (
                            <div className="bulletin-challenge-item__results">
                              {winners.length > 0 && (
                                <div className="bulletin-challenge-item__group">
                                  <span className="bulletin-challenge-item__label mono bulletin-tone--gold">
                                    <Trophy size={12} strokeWidth={1.75} aria-hidden="true" />
                                    Ganador
                                  </span>
                                  <div className="bulletin-challenge-item__avatars">
                                    {winners.map((w) => (
                                      <div key={w.id} className="bulletin-challenge-item__user">
                                        <UserAvatar src={w.avatarUrl} alt={w.alias} size="xs" />
                                        <span>{w.alias}</span>
                                      </div>
                                    ))}
                                  </div>
                                </div>
                              )}

                              {losers.length > 0 && (
                                <div className="bulletin-challenge-item__group">
                                  <span className="bulletin-challenge-item__label mono bulletin-tone--loss">
                                    <Skull size={12} strokeWidth={1.75} aria-hidden="true" />
                                    A pagar
                                  </span>
                                  <div className="bulletin-challenge-item__losers-list">
                                    {losers.map((l) => (
                                      <div key={l.id} className="bulletin-challenge-item__loser-row">
                                        <UserAvatar src={l.avatarUrl} alt={l.alias} size="xs" />
                                        <span className="bulletin-challenge-item__loser-alias">
                                          {l.alias}
                                        </span>
                                        {l.isDebtSettled ? (
                                          <span className="badge badge--primary">
                                            <Check size={11} strokeWidth={1.75} aria-hidden="true" />
                                            Cumplida
                                          </span>
                                        ) : (
                                          <span className="badge badge--accent">
                                            <Clock size={11} strokeWidth={1.75} aria-hidden="true" />
                                            Pendiente
                                          </span>
                                        )}
                                      </div>
                                    ))}
                                  </div>
                                </div>
                              )}
                            </div>
                          )}

                          {challenge.doubleLifeEvents && challenge.doubleLifeEvents.length > 0 && (
                            <div className="bulletin-challenge-item__double-life mono">
                              <Flame size={13} strokeWidth={1.75} aria-hidden="true" />
                              <span>Doble Vida: {challenge.doubleLifeEvents.join(' · ')}</span>
                            </div>
                          )}

                          {declined.length > 0 && (
                            <footer className="bulletin-challenge-item__declined">
                              <span>Pasaron del reto: </span>
                              <em>{declined.map((d) => d.alias).join(', ')}</em>
                            </footer>
                          )}
                        </article>
                      );
                    })}
                  </div>
                </section>
              )}

              {/* Selector de ediciones al pie de página (Archivo histórico) */}
              <BulletinArchiveSelector
                seasons={seasons}
                selectedSeasonId={selectedSeasonId}
                onSelectSeason={handleSeasonChange}
                weeks={weeks}
                selectedWeekId={selectedWeekId}
                onSelectWeek={handleWeekChange}
              />
            </div>

            {/* Rail lateral sticky en Desktop Wide (>=1280px) */}
            <aside className="bulletin-layout__rail" aria-label="Destacados de la jornada">
              <div className="bulletin-rail">
                <div className="bulletin-rail__head">
                  <span className="bulletin-rail__eyebrow mono">RESUMEN RÁPIDO</span>
                  <strong className="bulletin-rail__heading">
                    {isPandaScore ? bulletin.weekName : `Jornada ${bulletin.weekNumber}`}
                  </strong>
                </div>

                <div className="bulletin-rail__block">
                  <span className="bulletin-rail__label mono bulletin-tone--gold">
                    <Trophy size={13} strokeWidth={1.75} aria-hidden="true" />
                    MVP
                  </span>
                  {bulletin.awards.mvp.length > 0 ? (
                    bulletin.awards.mvp.map((w) => <WinnerRow key={w.memberId} winner={w} />)
                  ) : (
                    <p className="bulletin-empty-note">Desierto esta jornada.</p>
                  )}
                </div>

                {!isPandaScore && (
                <div className="bulletin-rail__block">
                  <span className="bulletin-rail__label mono bulletin-tone--loss">
                    <Skull size={13} strokeWidth={1.75} aria-hidden="true" />
                    El Humillado
                  </span>
                  {bulletin.awards.humillado.length > 0 ? (
                    bulletin.awards.humillado.map((w) => <WinnerRow key={w.memberId} winner={w} />)
                  ) : (
                    <p className="bulletin-empty-note">Nadie sufrió goleada.</p>
                  )}
                </div>
                )}

                {bulletin.radar && (
                  <div className="bulletin-rail__block">
                    <span className="bulletin-rail__label mono">
                      <Radar size={13} strokeWidth={1.75} aria-hidden="true" />
                      Radar
                    </span>
                    <div className="bulletin-rail__radar">
                      <div className="bulletin-rail__radar-row">
                        <span className="bulletin-rail__radar-tag mono bulletin-tone--turf">
                          <TrendingUp size={12} strokeWidth={1.75} aria-hidden="true" />
                          Sube
                        </span>
                        <span className="bulletin-rail__radar-name">
                          {bulletin.radar.climber?.alias ?? 'Sin cambios'}
                        </span>
                        {bulletin.radar.climber && (
                          <span className="bulletin-rail__radar-delta mono tabular-nums bulletin-tone--turf">
                            {formatPositions(bulletin.radar.climber.positionsDelta)}
                          </span>
                        )}
                      </div>
                      <div className="bulletin-rail__radar-row">
                        <span className="bulletin-rail__radar-tag mono bulletin-tone--loss">
                          <TrendingDown size={12} strokeWidth={1.75} aria-hidden="true" />
                          Baja
                        </span>
                        <span className="bulletin-rail__radar-name">
                          {bulletin.radar.faller?.alias ?? 'Sin cambios'}
                        </span>
                        {bulletin.radar.faller && (
                          <span className="bulletin-rail__radar-delta mono tabular-nums bulletin-tone--loss">
                            {formatPositions(bulletin.radar.faller.positionsDelta)}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                )}

                {bulletin.nextWeekInfo && (
                  <div className="bulletin-rail__block">
                    <span className="bulletin-rail__label mono">
                      <CalendarClock size={13} strokeWidth={1.75} aria-hidden="true" />
                      Próxima Jornada
                    </span>
                    <p className="bulletin-rail__next-name">{bulletin.nextWeekInfo.weekName}</p>
                    {countdown && (
                      <strong className="bulletin-rail__countdown mono tabular-nums">
                        {countdown}
                      </strong>
                    )}
                  </div>
                )}
              </div>
            </aside>
          </div>
        </div>
      )}
    </div>
  );
};
