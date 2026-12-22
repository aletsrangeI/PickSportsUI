import React, { useEffect, useId, useRef, useState } from 'react';
import { Link, Navigate } from 'react-router-dom';
import { useSelector } from 'react-redux';
import { AlertCircle, AlertTriangle, ArrowLeft, CheckCircle2, Loader2, RefreshCw, X } from 'lucide-react';
import type { RootState } from '../../store';
import {
  useCreateSeasonMutation,
  useGetLeaguesQuery,
  useGetNextSeasonSuggestionQuery,
  useGetSeasonsQuery,
  useSetCurrentSeasonMutation,
  useSetSeasonFinishedMutation,
  useSyncFullSeasonMutation,
} from '../../services/api';
import type { NextSeasonSuggestion, SeasonSummary } from '../../types';
import './SeasonsAdminPage.css';

const MEXICO_LEAGUE_CODE = 'mex.1';
const SYNC_FALLBACK = 'No se pudo sincronizar el calendario.';
const CREATE_FALLBACK = 'No se pudo crear la temporada.';
const SUGGESTION_FALLBACK = 'No se pudo cargar la propuesta de la siguiente temporada.';
const SEASONS_FALLBACK = 'No se pudieron cargar las temporadas.';

type SeasonActionKind = 'current' | 'finish' | 'reopen';

interface SeasonAction {
  kind: SeasonActionKind;
  season: SeasonSummary;
  leagueName: string;
}

interface Feedback {
  tone: 'success' | 'error';
  text: string;
  warning?: string | null;
}

const ACTION_FALLBACK: Record<SeasonActionKind, string> = {
  current: 'No se pudo marcar la temporada como vigente.',
  finish: 'No se pudo finalizar la temporada.',
  reopen: 'No se pudo reabrir la temporada.',
};

/** Lee el mensaje de la API (forma { data?: { message?: string } }). */
const readApiMessage = (err: unknown, fallback: string): string => {
  const apiMessage = (err as { data?: { message?: string } } | null | undefined)?.data?.message;
  return apiMessage || fallback;
};

const seasonBadges = (season: SeasonSummary): { text: string; className: string }[] => {
  const badges: { text: string; className: string }[] = [];
  if (season.isCurrent) {
    badges.push({ text: 'Vigente', className: 'badge--primary' });
  }
  if (season.isClosed) {
    badges.push({
      text: season.finishedSilently ? 'Finalizada en silencio' : 'Finalizada',
      className: 'badge--secondary',
    });
  }
  if (season.isFinished && !season.isClosed) {
    // Ya pasó por fecha o año, pero nadie la ha finalizado: falta coronar a su campeón.
    badges.push({ text: 'Falta finalizar', className: 'badge--accent' });
  }
  if (!season.isCurrent && !season.isFinished) {
    badges.push(
      season.status === 'UPCOMING'
        ? { text: 'Próxima', className: 'badge--accent' }
        : { text: 'Sin iniciar', className: 'badge--secondary' }
    );
  }
  return badges;
};

const tournamentName = (seasonType: number): string => (seasonType === 1 ? 'Clausura' : 'Apertura');

const jornadasLabel = (count: number): string => `${count} ${count === 1 ? 'jornada' : 'jornadas'}`;

// ─── Página (guardia de rol) ────────────────────────────────────────────────

export const SeasonsAdminPage: React.FC = () => {
  const user = useSelector((state: RootState) => state.auth.user);
  if (user?.role?.toUpperCase() !== 'ADMIN') {
    return <Navigate to="/settings" replace />;
  }
  return <SeasonsAdminContent />;
};

const SeasonsAdminContent: React.FC = () => {
  const leagueSelectId = useId();
  const seasonsTitleId = useId();
  const createTitleId = useId();

  const leaguesQuery = useGetLeaguesQuery();
  const leagues = leaguesQuery.data?.data ?? [];
  const [selectedLeagueId, setSelectedLeagueId] = useState<number | null>(null);
  const league =
    leagues.find((l) => l.id === selectedLeagueId) ??
    leagues.find((l) => l.code === MEXICO_LEAGUE_CODE) ??
    leagues[0];
  const isMexico = league?.code === MEXICO_LEAGUE_CODE;

  const seasonsQuery = useGetSeasonsQuery(league?.id, { skip: !league });
  const seasons = seasonsQuery.data?.data ?? [];

  const suggestionQuery = useGetNextSeasonSuggestionQuery(league?.id ?? 0, {
    skip: !league || !isMexico,
  });
  const suggestion = suggestionQuery.data?.data;

  const [syncFullSeason] = useSyncFullSeasonMutation();
  const [createSeason, { isLoading: isCreating }] = useCreateSeasonMutation();
  const [syncingId, setSyncingId] = useState<number | null>(null);
  const [feedback, setFeedback] = useState<Feedback | null>(null);
  const [createResult, setCreateResult] = useState<Feedback | null>(null);
  const [dialogAction, setDialogAction] = useState<SeasonAction | null>(null);

  const busy = syncingId !== null || isCreating;

  const handleLeagueChange = (value: string) => {
    setSelectedLeagueId(Number(value));
    setFeedback(null);
    setCreateResult(null);
  };

  const handleSync = async (season: SeasonSummary) => {
    setFeedback(null);
    setSyncingId(season.id);
    try {
      const res = await syncFullSeason(season.id).unwrap();
      if (res.isSuccess === false) {
        setFeedback({ tone: 'error', text: res.message || SYNC_FALLBACK });
      } else {
        setFeedback({
          tone: 'success',
          text: res.message || `Calendario de «${season.name}» sincronizado.`,
        });
      }
    } catch (err) {
      setFeedback({ tone: 'error', text: readApiMessage(err, SYNC_FALLBACK) });
    } finally {
      setSyncingId(null);
    }
  };

  const handleCreate = async (name: string) => {
    if (!suggestion) return;
    setCreateResult(null);
    try {
      const res = await createSeason({ ...suggestion, name }).unwrap();
      if (res.isSuccess === false) {
        setCreateResult({ tone: 'error', text: res.message || CREATE_FALLBACK });
        return;
      }
      const result = res.data;
      setCreateResult({
        tone: 'success',
        text: `Se cargaron ${result.weeksCount} jornadas y ${result.matchesCount} partidos.`,
        warning: result.warning,
      });
    } catch (err) {
      setCreateResult({ tone: 'error', text: readApiMessage(err, CREATE_FALLBACK) });
    }
  };

  const handleDialogDone = (text: string) => {
    setFeedback({ tone: 'success', text });
  };

  return (
    <div className="seasons-admin">
      <Link to="/settings" className="seasons-admin__back">
        <ArrowLeft size={16} aria-hidden="true" />
        <span>Ajustes</span>
      </Link>

      <header className="seasons-admin__header">
        <h1 className="seasons-admin__title">Temporadas</h1>
        <p className="seasons-admin__subtitle">
          Crea la siguiente temporada, márcala como vigente y finaliza la anterior.
        </p>
      </header>

      <section className="seasons-admin__section">
        <div className="form-group seasons-admin__league">
          <label className="form-group__label" htmlFor={leagueSelectId}>
            Liga
          </label>
          <select
            id={leagueSelectId}
            className="form-group__select"
            value={league?.id ?? ''}
            onChange={(e) => handleLeagueChange(e.target.value)}
            disabled={leagues.length === 0 || busy}
          >
            {leagues.map((l) => (
              <option key={l.id} value={l.id}>
                {l.name}
              </option>
            ))}
          </select>
        </div>
        {leaguesQuery.isLoading && (
          <p className="seasons-admin__state">
            <Loader2 size={16} className="seasons-admin__spinner" aria-hidden="true" />
            <span>Cargando ligas...</span>
          </p>
        )}
        {leaguesQuery.isError && (
          <div className="alert alert--error" role="alert">
            <AlertCircle size={18} aria-hidden="true" />
            <span>{readApiMessage(leaguesQuery.error, 'No se pudieron cargar las ligas.')}</span>
            <button
              type="button"
              className="btn btn--secondary btn--sm seasons-admin__retry"
              onClick={() => leaguesQuery.refetch()}
            >
              Reintentar
            </button>
          </div>
        )}
      </section>

      {isMexico && (
        <section className="seasons-admin__section seasons-admin__create" aria-labelledby={createTitleId}>
          <h2 id={createTitleId} className="seasons-admin__section-title">
            Crear la siguiente temporada
          </h2>

          {suggestionQuery.isLoading && (
            <p className="seasons-admin__state">
              <Loader2 size={16} className="seasons-admin__spinner" aria-hidden="true" />
              <span>Cargando propuesta...</span>
            </p>
          )}

          {suggestionQuery.isError && (
            <div className="alert alert--error" role="alert">
              <AlertCircle size={18} aria-hidden="true" />
              <span>{readApiMessage(suggestionQuery.error, SUGGESTION_FALLBACK)}</span>
            </div>
          )}

          {suggestion && (
            <NextSeasonForm
              key={`${suggestion.leagueId}-${suggestion.name}-${suggestion.year}-${suggestion.seasonType}`}
              suggestion={suggestion}
              isCreating={isCreating}
              onSubmit={handleCreate}
            />
          )}

          {createResult && <FeedbackMessage feedback={createResult} />}
        </section>
      )}

      <section className="seasons-admin__section" aria-labelledby={seasonsTitleId}>
        <h2 id={seasonsTitleId} className="seasons-admin__section-title">
          Temporadas{league ? ` de ${league.name}` : ''}
        </h2>

        {feedback && <FeedbackMessage feedback={feedback} />}

        {!league ? null : seasonsQuery.isLoading ? (
          <p className="seasons-admin__state">
            <Loader2 size={16} className="seasons-admin__spinner" aria-hidden="true" />
            <span>Cargando temporadas...</span>
          </p>
        ) : seasonsQuery.isError ? (
          <div className="alert alert--error" role="alert">
            <AlertCircle size={18} aria-hidden="true" />
            <span>{readApiMessage(seasonsQuery.error, SEASONS_FALLBACK)}</span>
            <button
              type="button"
              className="btn btn--secondary btn--sm seasons-admin__retry"
              onClick={() => seasonsQuery.refetch()}
            >
              Reintentar
            </button>
          </div>
        ) : seasons.length === 0 ? (
          <p className="seasons-admin__state">Esta liga todavía no tiene temporadas.</p>
        ) : (
          <ul className="seasons-admin__list">
            {seasons.map((season) => (
              <li key={season.id}>
                <SeasonCard
                  season={season}
                  leagueName={league?.name ?? ''}
                  busy={busy}
                  syncing={syncingId === season.id}
                  onSync={handleSync}
                  onOpenAction={setDialogAction}
                />
              </li>
            ))}
          </ul>
        )}
      </section>

      {dialogAction && (
        <SeasonActionDialog
          key={`${dialogAction.kind}-${dialogAction.season.id}`}
          action={dialogAction}
          onClose={() => setDialogAction(null)}
          onDone={handleDialogDone}
        />
      )}
    </div>
  );
};

// ─── Subcomponentes ─────────────────────────────────────────────────────────

interface NextSeasonFormProps {
  suggestion: NextSeasonSuggestion;
  isCreating: boolean;
  onSubmit: (name: string) => void;
}

/** Se monta con `key` por propuesta, así el nombre se reinicia sin useEffect. */
const NextSeasonForm: React.FC<NextSeasonFormProps> = ({ suggestion, isCreating, onSubmit }) => {
  const nameId = useId();
  const hintId = useId();
  const [name, setName] = useState(suggestion.name);
  const trimmed = name.trim();

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!trimmed || isCreating) return;
    onSubmit(trimmed);
  };

  return (
    <form className="seasons-admin__form" onSubmit={handleSubmit}>
      <dl className="seasons-admin__facts">
        <div>
          <dt>Año</dt>
          <dd>{suggestion.year}</dd>
        </div>
        <div>
          <dt>Torneo</dt>
          <dd>{tournamentName(suggestion.seasonType)}</dd>
        </div>
      </dl>

      <div className="form-group">
        <label className="form-group__label" htmlFor={nameId}>
          Nombre de la temporada
        </label>
        <input
          id={nameId}
          type="text"
          className="form-group__input"
          value={name}
          onChange={(e) => setName(e.target.value)}
          maxLength={100}
          required
          disabled={isCreating}
          aria-describedby={hintId}
        />
      </div>

      <p id={hintId} className="seasons-admin__hint">
        Cargar el calendario puede tardar cerca de un minuto. No cierres esta pantalla mientras se carga.
      </p>

      <button
        type="submit"
        className="btn btn--primary seasons-admin__submit"
        disabled={isCreating || !trimmed}
      >
        {isCreating ? (
          <>
            <Loader2 size={16} className="seasons-admin__spinner" aria-hidden="true" />
            <span>Creando {trimmed}...</span>
          </>
        ) : (
          <span>{trimmed ? `Crear ${trimmed}` : 'Crear temporada'}</span>
        )}
      </button>
    </form>
  );
};

interface SeasonCardProps {
  season: SeasonSummary;
  leagueName: string;
  busy: boolean;
  syncing: boolean;
  onSync: (season: SeasonSummary) => void;
  onOpenAction: (action: SeasonAction) => void;
}

const SeasonCard: React.FC<SeasonCardProps> = ({
  season,
  leagueName,
  busy,
  syncing,
  onSync,
  onOpenAction,
}) => {
  const titleId = useId();
  const canMarkCurrent = !season.isCurrent && !season.isFinished;

  return (
    <article className="seasons-admin__card" aria-labelledby={titleId}>
      <div className="seasons-admin__card-head">
        <h3 id={titleId} className="seasons-admin__card-title">
          {season.name}
        </h3>
        <span className="seasons-admin__card-meta">{jornadasLabel(season.weeksCount)}</span>
      </div>

      <div className="seasons-admin__badges">
        {seasonBadges(season).map((badge) => (
          <span key={badge.text} className={`badge ${badge.className}`}>
            {badge.text}
          </span>
        ))}
      </div>

      <div className="seasons-admin__actions">
        <button
          type="button"
          className="btn btn--outline btn--sm seasons-admin__action"
          disabled={busy}
          onClick={() => onSync(season)}
        >
          {syncing ? (
            <>
              <Loader2 size={16} className="seasons-admin__spinner" aria-hidden="true" />
              <span>Sincronizando...</span>
            </>
          ) : (
            <>
              <RefreshCw size={16} aria-hidden="true" />
              <span>Sincronizar calendario</span>
            </>
          )}
        </button>

        {canMarkCurrent && (
          <button
            type="button"
            className="btn btn--secondary btn--sm seasons-admin__action"
            disabled={busy}
            onClick={() => onOpenAction({ kind: 'current', season, leagueName })}
          >
            Marcar como vigente
          </button>
        )}

        {season.isClosed ? (
          <button
            type="button"
            className="btn btn--secondary btn--sm seasons-admin__action"
            disabled={busy}
            onClick={() => onOpenAction({ kind: 'reopen', season, leagueName })}
          >
            Reabrir
          </button>
        ) : (
          <button
            type="button"
            className="btn btn--secondary btn--sm seasons-admin__action"
            disabled={busy}
            onClick={() => onOpenAction({ kind: 'finish', season, leagueName })}
          >
            Finalizar
          </button>
        )}
      </div>
    </article>
  );
};

interface SeasonActionDialogProps {
  action: SeasonAction;
  onClose: () => void;
  onDone: (text: string) => void;
}

const SeasonActionDialog: React.FC<SeasonActionDialogProps> = ({ action, onClose, onDone }) => {
  const { kind, season, leagueName } = action;
  const dialogRef = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  const confirmId = useId();
  const silentId = useId();
  const silentHelpId = useId();
  const [confirmed, setConfirmed] = useState(false);
  const [silent, setSilent] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [setCurrent, { isLoading: isSettingCurrent }] = useSetCurrentSeasonMutation();
  const [setFinished, { isLoading: isSavingFinished }] = useSetSeasonFinishedMutation();
  const isLoading = isSettingCurrent || isSavingFinished;

  useEffect(() => {
    const dialog = dialogRef.current;
    if (dialog && !dialog.open) dialog.showModal();
  }, []);

  const closeDialog = () => dialogRef.current?.close();

  const handleConfirm = async () => {
    setErrorMessage(null);
    try {
      if (kind === 'current') {
        const res = await setCurrent(season.id).unwrap();
        if (res.isSuccess === false) {
          setErrorMessage(res.message || ACTION_FALLBACK.current);
          return;
        }
        onDone(`«${season.name}» es ahora la temporada vigente de ${leagueName}.`);
      } else {
        const isFinished = kind === 'finish';
        const silentValue = isFinished && silent;
        const res = await setFinished({ seasonId: season.id, isFinished, silent: silentValue }).unwrap();
        if (res.isSuccess === false) {
          setErrorMessage(res.message || ACTION_FALLBACK[kind]);
          return;
        }
        if (!isFinished) {
          onDone(`«${season.name}» volvió a estar en curso.`);
        } else if (silentValue) {
          onDone(`«${season.name}» quedó finalizada en silencio.`);
        } else {
          onDone(`«${season.name}» quedó finalizada.`);
        }
      }
      closeDialog();
    } catch (err) {
      setErrorMessage(readApiMessage(err, ACTION_FALLBACK[kind]));
    }
  };

  const title =
    kind === 'current'
      ? `Marcar «${season.name}» como vigente`
      : kind === 'finish'
        ? `Finalizar «${season.name}»`
        : `Reabrir «${season.name}»`;

  const confirmLabel = {
    current: { idle: 'Marcar como vigente', busy: 'Marcando...' },
    finish: { idle: 'Finalizar', busy: 'Finalizando...' },
    reopen: { idle: 'Reabrir', busy: 'Reabriendo...' },
  }[kind];

  const isConfirmDisabled = isLoading || (kind === 'current' && !confirmed);

  return (
    <dialog
      ref={dialogRef}
      className="modal seasons-admin__dialog"
      aria-labelledby={titleId}
      onClose={onClose}
    >
      <div className="modal__handle" />
      <div className="modal__header">
        <h2 id={titleId} className="modal__title">
          {title}
        </h2>
        <button
          type="button"
          className="modal__close"
          onClick={closeDialog}
          disabled={isLoading}
          aria-label="Cerrar"
        >
          <X size={20} aria-hidden="true" />
        </button>
      </div>

      <div className="modal__body seasons-admin__dialog-body">
        {kind === 'current' && (
          <>
            <p className="seasons-admin__dialog-text">
              «{season.name}» será la temporada vigente de {leagueName}. Las quinielas de otras temporadas
              no cambian. Antes de continuar, confirma que la Liguilla de la temporada anterior ya terminó:
              su Pick&apos;em deja de actualizarse.
            </p>
            <label className="seasons-admin__check" htmlFor={confirmId}>
              <input
                id={confirmId}
                type="checkbox"
                checked={confirmed}
                onChange={(e) => setConfirmed(e.target.checked)}
                disabled={isLoading}
              />
              <span>Confirmo que la Liguilla de la temporada anterior ya terminó</span>
            </label>
          </>
        )}

        {kind === 'finish' && (
          <>
            <p className="seasons-admin__dialog-text">
              «{season.name}» quedará finalizada. Si no activas la opción de silencio, se avisa a todos los
              miembros de la liga por push, Boletín y banner.
            </p>
            <label className="seasons-admin__check" htmlFor={silentId}>
              <input
                id={silentId}
                type="checkbox"
                checked={silent}
                onChange={(e) => setSilent(e.target.checked)}
                disabled={isLoading}
                aria-describedby={silentHelpId}
              />
              <span>Finalizar en silencio</span>
            </label>
            <p id={silentHelpId} className="seasons-admin__hint">
              No envía notificaciones, no aparece en el Boletín ni muestra el aviso del Wrapped. El campeón
              sí aparece en el Salón de Campeones.
            </p>
          </>
        )}

        {kind === 'reopen' && (
          <p className="seasons-admin__dialog-text">
            La temporada vuelve a estar en curso y su campeón deja de mostrarse.
          </p>
        )}

        {errorMessage && (
          <div className="alert alert--error seasons-admin__dialog-alert" role="alert">
            <AlertCircle size={18} aria-hidden="true" />
            <span>{errorMessage}</span>
          </div>
        )}
      </div>

      <div className="modal__footer">
        <button type="button" className="btn btn--secondary" onClick={closeDialog} disabled={isLoading}>
          Cancelar
        </button>
        <button
          type="button"
          className="btn btn--primary seasons-admin__submit"
          onClick={handleConfirm}
          disabled={isConfirmDisabled}
        >
          {isLoading ? (
            <>
              <Loader2 size={16} className="seasons-admin__spinner" aria-hidden="true" />
              <span>{confirmLabel.busy}</span>
            </>
          ) : (
            <span>{confirmLabel.idle}</span>
          )}
        </button>
      </div>
    </dialog>
  );
};

const FeedbackMessage: React.FC<{ feedback: Feedback }> = ({ feedback }) => {
  const isError = feedback.tone === 'error';
  return (
    <div className="seasons-admin__feedback">
      <div
        className={`alert ${isError ? 'alert--error' : 'alert--success'}`}
        role={isError ? 'alert' : 'status'}
      >
        {isError ? (
          <AlertCircle size={18} aria-hidden="true" />
        ) : (
          <CheckCircle2 size={18} aria-hidden="true" />
        )}
        <span>{feedback.text}</span>
      </div>
      {feedback.warning && (
        <div className="alert seasons-admin__alert--warning" role="status">
          <AlertTriangle size={18} aria-hidden="true" />
          <span>{feedback.warning}</span>
        </div>
      )}
    </div>
  );
};

export default SeasonsAdminPage;
