import { useEffect, useRef, useState } from 'react';
import type { FC } from 'react';
import { GlisseModal } from '../common/GlisseModal';
import { pickLabel } from '../../hooks/useCardPlay';
import { RARITY_META } from './rarity';
import type {
  CardPickMode,
  CardPlayMatchDto,
  CardPlayStateDto,
  PlayableCardDto,
  PlayableEffectDto,
  UseCardRequest,
} from '../../types';
import './PlayCardModal.css';

interface PlayCardModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  state: CardPlayStateDto;
  /** Lanza Error con el mensaje del servidor si la jugada no se guarda. */
  onPlay: (body: UseCardRequest) => Promise<void>;
}

type Step = 'effect' | 'matches' | 'summary';

/** Efectos que exigen un resultado distinto al que ya tiene guardado el partido. */
const SAME_PICK_BLOCKED = ['var', 'refuerzo', 'ultimo', 'dobleop'];

function totalCopies(effect: PlayableEffectDto): number {
  return effect.cards.reduce((sum, card) => sum + card.availableCopies, 0);
}

/** Cartas con copias, de menor a mayor rareza. */
function ownedCardsByRarity(effect: PlayableEffectDto): PlayableCardDto[] {
  return effect.cards
    .filter((card) => card.availableCopies > 0)
    .sort((a, b) => RARITY_META[a.rarity].order - RARITY_META[b.rarity].order || a.number - b.number);
}

/** Por defecto, la carta de menor rareza que el usuario tiene. */
function defaultCardNumber(effect: PlayableEffectDto): number | null {
  return ownedCardsByRarity(effect)[0]?.number ?? null;
}

function pickOptions(match: CardPlayMatchDto, mode: CardPickMode): string[] {
  if (mode === 'OUTCOME') return [match.homeAbbr, 'EMPATE', match.awayAbbr];
  if (mode === 'TEAM') return [match.homeAbbr, match.awayAbbr];
  return [];
}

function minMaxText(min: number, max: number): string {
  if (min === max) return min === 1 ? 'Elige 1 partido.' : `Elige ${min} partidos.`;
  return `Elige de ${min} a ${max} partidos.`;
}

function formatMatchDate(iso: string): string {
  return new Date(iso).toLocaleString('es-MX', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  });
}

/**
 * Asistente para usar una carta: efecto y copia, partidos y pronóstico (si el efecto los pide), resumen.
 * Si el efecto no elige partidos (0), el paso 2 se salta. Se monta de nuevo (con key) cada vez que se abre.
 * La barra de acciones (y el error del servidor) queda fija al pie del modal.
 */
export const PlayCardModal: FC<PlayCardModalProps> = ({ open, onOpenChange, state, onPlay }) => {
  const [step, setStep] = useState<Step>('effect');
  const [effectKey, setEffectKey] = useState<string | null>(null);
  const [cardNumber, setCardNumber] = useState<number | null>(null);
  // Partidos elegidos: la clave existe si está elegido; el valor es el pronóstico (null = falta).
  const [selection, setSelection] = useState<Record<number, string | null>>({});
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const submittingRef = useRef(false);
  const stepTextRef = useRef<HTMLParagraphElement>(null);
  const stepChangedRef = useRef(false);

  // Al cambiar de paso, el contenido vuelve arriba y el foco va al texto del paso (no al montar).
  useEffect(() => {
    if (!stepChangedRef.current) {
      stepChangedRef.current = true;
      return;
    }
    stepTextRef.current?.scrollIntoView({ block: 'start' });
    stepTextRef.current?.focus({ preventScroll: true });
  }, [step]);

  const usableEffects = state.effects.filter((effect) => totalCopies(effect) > 0);
  // Disponibles primero; dentro de cada grupo se conserva el orden del servidor.
  const availableEffects = usableEffects.filter((effect) => effect.canUse);
  const blockedEffects = usableEffects.filter((effect) => !effect.canUse);
  const effect = usableEffects.find((e) => e.effectKey === effectKey) ?? null;
  const pickMode: CardPickMode = effect?.pickMode ?? 'NONE';
  const min = effect?.minMatches ?? 1;
  const max = effect?.maxMatches ?? 1;
  const skipsMatches = max === 0;
  const chosen = state.matches.filter((m) => m.matchId in selection);
  const count = chosen.length;
  const effectReady = effect !== null && effect.canUse && cardNumber !== null;
  const matchesComplete =
    effect !== null &&
    count >= min &&
    count <= max &&
    (pickMode === 'NONE' || chosen.every((m) => Boolean(selection[m.matchId])));
  const pendingPicks = pickMode !== 'NONE' && count > 0 && !matchesComplete;
  const stepNumber = step === 'effect' ? 1 : step === 'matches' ? 2 : skipsMatches ? 2 : 3;
  const totalSteps = skipsMatches ? 2 : 3;
  const cardName = effect?.cards.find((c) => c.number === cardNumber)?.name ?? '';

  const selectEffect = (next: PlayableEffectDto) => {
    setEffectKey(next.effectKey);
    setCardNumber(defaultCardNumber(next));
    setSelection({});
    setError(null);
  };

  const goFromEffect = () => {
    setStep(skipsMatches ? 'summary' : 'matches');
  };

  const toggleMatch = (matchId: number) => {
    setError(null);
    setSelection((prev) => {
      if (matchId in prev) {
        const next = { ...prev };
        delete next[matchId];
        return next;
      }
      if (Object.keys(prev).length >= max) return prev;
      return { ...prev, [matchId]: null };
    });
  };

  const selectPick = (matchId: number, pick: string) => {
    setError(null);
    setSelection((prev) => ({ ...prev, [matchId]: pick }));
  };

  const handleSubmit = async () => {
    if (!effect || cardNumber === null || submittingRef.current) return;
    submittingRef.current = true;
    setSubmitting(true);
    setError(null);
    try {
      await onPlay({
        weekId: state.weekId,
        cardNumber,
        items: chosen.map((m) => ({
          matchId: m.matchId,
          pickAbbr: pickMode === 'NONE' ? null : selection[m.matchId],
        })),
      });
      onOpenChange(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo usar la carta.');
    } finally {
      submittingRef.current = false;
      setSubmitting(false);
    }
  };

  /** Un efecto del paso 1; si está elegido, su selector de carta va justo debajo. */
  const renderEffectItem = (e: PlayableEffectDto) => {
    const copies = totalCopies(e);
    const selected = e.effectKey === effectKey;
    const owned = ownedCardsByRarity(e);
    const cls = [
      'play-card-modal__effect',
      selected ? 'play-card-modal__effect--selected' : '',
      e.canUse ? '' : 'play-card-modal__effect--blocked',
    ]
      .filter(Boolean)
      .join(' ');
    return (
      <li key={e.effectKey} className="play-card-modal__effect-item">
        <button
          type="button"
          className={cls}
          aria-pressed={selected}
          disabled={!e.canUse}
          onClick={() => selectEffect(e)}
        >
          <span className="play-card-modal__effect-name">{e.effectName}</span>
          <span className="play-card-modal__effect-text">{e.effectText}</span>
          <span className="play-card-modal__effect-meta">
            {copies === 1 ? '1 copia' : `${copies} copias`} · Usos restantes: {e.usesLeft}
          </span>
          {!e.canUse && e.reason && <span className="play-card-modal__effect-reason">{e.reason}</span>}
        </button>
        {selected && owned.length > 1 && (
          <fieldset className="play-card-modal__cards">
            <legend className="play-card-modal__legend">Carta a gastar</legend>
            {owned.map((card) => (
              <label key={card.number} className="play-card-modal__radio">
                <input
                  type="radio"
                  name="play-card-number"
                  value={card.number}
                  checked={cardNumber === card.number}
                  onChange={() => setCardNumber(card.number)}
                />
                <span>
                  {card.name} · {RARITY_META[card.rarity].label}
                </span>
              </label>
            ))}
          </fieldset>
        )}
      </li>
    );
  };

  return (
    <GlisseModal open={open} onOpenChange={onOpenChange} title="Elegir carta">
      <div className="play-card-modal">
        <div className="play-card-modal__content">
          <p className="play-card-modal__step" ref={stepTextRef} tabIndex={-1} aria-live="polite">
            Paso {stepNumber} de {totalSteps} · {state.weekName}
          </p>

          {step === 'effect' && (
            <>
              {usableEffects.length === 0 ? (
                <p className="play-card-modal__empty">No tienes cartas para usar.</p>
              ) : (
                <>
                  {availableEffects.length > 0 && (
                    <fieldset className="play-card-modal__group">
                      <legend className="play-card-modal__legend">Elige el efecto</legend>
                      <ul className="play-card-modal__effects">{availableEffects.map(renderEffectItem)}</ul>
                    </fieldset>
                  )}
                  {blockedEffects.length > 0 && (
                    <details className="play-card-modal__blocked" open={availableEffects.length === 0}>
                      <summary className="play-card-modal__blocked-summary">
                        No disponibles ahora ({blockedEffects.length})
                      </summary>
                      <ul className="play-card-modal__effects">{blockedEffects.map(renderEffectItem)}</ul>
                    </details>
                  )}
                </>
              )}
            </>
          )}

          {step === 'matches' && effect && (
            <>
              <p className="play-card-modal__hint">
                {minMaxText(min, max)} {count} de {max} elegidos.
              </p>
              <ul className="play-card-modal__matches">
                {state.matches.map((m) => {
                  const isSelected = m.matchId in selection;
                  const closedReason = !m.isOpen
                    ? 'Ya empezó'
                    : effect.effectKey === 'refuerzo' && !m.isSunday
                      ? 'Solo domingos'
                      : null;
                  const limitReached = !isSelected && count >= max;
                  const options = pickOptions(m, pickMode);
                  return (
                    <li key={m.matchId} className="play-card-modal__match-item">
                      <label
                        className={`play-card-modal__match${closedReason || limitReached ? ' play-card-modal__match--off' : ''}`}
                      >
                        <input
                          type="checkbox"
                          checked={isSelected}
                          disabled={!isSelected && (closedReason !== null || limitReached)}
                          onChange={() => toggleMatch(m.matchId)}
                        />
                        <span className="play-card-modal__match-body">
                          <span className="play-card-modal__match-teams">
                            {m.homeName} vs {m.awayName}
                          </span>
                          <span className="play-card-modal__match-date">
                            {formatMatchDate(m.dateUtc)}
                            {closedReason ? ` · ${closedReason}` : ''}
                            {m.myPick ? ` · Tu pick: ${pickLabel(m.myPick)}` : ''}
                          </span>
                        </span>
                      </label>
                      {isSelected && options.length > 0 && (
                        <div
                          className="play-card-modal__options"
                          role="group"
                          aria-label={`Resultado de ${m.homeName} vs ${m.awayName}`}
                        >
                          {options.map((opt) => {
                            const repeatsSavedPick =
                              SAME_PICK_BLOCKED.includes(effect.effectKey) && opt === m.myPick;
                            return (
                              <button
                                key={opt}
                                type="button"
                                className={`play-card-modal__option${selection[m.matchId] === opt ? ' play-card-modal__option--active' : ''}`}
                                aria-pressed={selection[m.matchId] === opt}
                                disabled={repeatsSavedPick}
                                onClick={() => selectPick(m.matchId, opt)}
                              >
                                {pickLabel(opt)}
                              </button>
                            );
                          })}
                        </div>
                      )}
                    </li>
                  );
                })}
              </ul>
              {pendingPicks && (
                <p className="play-card-modal__hint">Elige el resultado de cada partido elegido.</p>
              )}
            </>
          )}

          {step === 'summary' && effect && (
            <>
              <p className="play-card-modal__summary-title">
                <strong>{effect.effectName}</strong> con {cardName}
              </p>
              {chosen.length > 0 && (
                <ul className="play-card-modal__summary-list">
                  {chosen.map((m) => (
                    <li key={m.matchId}>
                      <span>
                        {m.homeAbbr} vs {m.awayAbbr}
                      </span>
                      {pickMode !== 'NONE' && <strong>{pickLabel(selection[m.matchId])}</strong>}
                    </li>
                  ))}
                </ul>
              )}
              <p className="play-card-modal__warning">No se puede deshacer.</p>
            </>
          )}
        </div>

        <div className="play-card-modal__bar">
          {error && (
            <p className="play-card-modal__error" role="alert">
              {error}
            </p>
          )}

          {step === 'effect' && effect && (
            <p className="play-card-modal__bar-effect">{cardName ? `${effect.effectName} · ${cardName}` : effect.effectName}</p>
          )}

          <div className="play-card-modal__actions">
            {step === 'effect' && (
              <button
                type="button"
                className="play-card-modal__button play-card-modal__button--primary"
                disabled={!effectReady}
                onClick={goFromEffect}
              >
                Siguiente
              </button>
            )}

            {step === 'matches' && (
              <>
                <button type="button" className="play-card-modal__button" onClick={() => setStep('effect')}>
                  Atrás
                </button>
                <button
                  type="button"
                  className="play-card-modal__button play-card-modal__button--primary"
                  disabled={!matchesComplete}
                  onClick={() => setStep('summary')}
                >
                  Siguiente
                </button>
              </>
            )}

            {step === 'summary' && (
              <>
                <button
                  type="button"
                  className="play-card-modal__button"
                  disabled={submitting}
                  onClick={() => setStep(skipsMatches ? 'effect' : 'matches')}
                >
                  Atrás
                </button>
                <button
                  type="button"
                  className="play-card-modal__button play-card-modal__button--primary"
                  disabled={submitting}
                  aria-busy={submitting}
                  onClick={handleSubmit}
                >
                  {submitting ? 'Usando carta...' : 'Usar carta'}
                </button>
              </>
            )}
          </div>
        </div>
      </div>
    </GlisseModal>
  );
};
