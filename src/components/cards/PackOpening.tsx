import React, { useEffect, useRef, useState } from 'react';
import { X } from 'lucide-react';
import { useOpenCardPackMutation } from '../../services/api';
import type { CardPackDto, OpenedCardDto } from '../../types';
import { CollectibleCard } from './CollectibleCard';
import { RARITY_META } from './rarity';
import './PackOpening.css';

interface PackOpeningProps {
  quinielaId: number;
  pack: CardPackDto;
  onClose: () => void;
}

/** Índice de la quinta carta: la de brillo (SPEC-032 §4.4). */
const HIT_INDEX = 4;
const TEAR_MS = 750;
const FOCUSABLE = 'button:not([disabled]), [href], [tabindex]:not([tabindex="-1"])';
const OPEN_ERROR = 'No se pudo abrir el sobre.';

type Phase = 'sealed' | 'tearing' | 'error' | 'ready';

/**
 * Apertura de un sobre a pantalla completa (SPEC-032). Llama a openCardPack una sola vez
 * por intento exitoso; el álbum se refresca en el padre al cerrar.
 */
export const PackOpening: React.FC<PackOpeningProps> = ({ quinielaId, pack, onClose }) => {
  const [openPack] = useOpenCardPackMutation();
  const [phase, setPhase] = useState<Phase>('sealed');
  const [error, setError] = useState<string | null>(null);
  const [cards, setCards] = useState<OpenedCardDto[]>([]);
  const [flipped, setFlipped] = useState<ReadonlySet<number>>(() => new Set());

  const dialogRef = useRef<HTMLDivElement>(null);
  const requestedRef = useRef(false);
  const frontRefs = useRef<(HTMLDivElement | null)[]>([]);
  const focusAfterFlipRef = useRef<number | null>(null);
  const viewAlbumRef = useRef<HTMLButtonElement>(null);

  const allFlipped = cards.length > 0 && flipped.size === cards.length;

  // Bloqueo del scroll de fondo y devolución del foco al cerrar.
  useEffect(() => {
    const previousOverflow = document.body.style.overflow;
    const previousFocus = document.activeElement as HTMLElement | null;
    document.body.style.overflow = 'hidden';
    dialogRef.current?.querySelector<HTMLElement>('button')?.focus();
    return () => {
      document.body.style.overflow = previousOverflow;
      previousFocus?.focus?.();
    };
  }, []);

  // Escape cierra y Tab queda atrapado dentro del diálogo.
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
        return;
      }
      if (e.key !== 'Tab') return;
      const root = dialogRef.current;
      if (!root) return;
      const items = Array.from(root.querySelectorAll<HTMLElement>(FOCUSABLE)).filter(
        (el) => getComputedStyle(el).visibility !== 'hidden'
      );
      if (items.length === 0) return;
      const first = items[0];
      const last = items[items.length - 1];
      const active = document.activeElement;
      if (e.shiftKey) {
        if (active === first || !root.contains(active)) {
          e.preventDefault();
          last.focus();
        }
      } else if (active === last || !root.contains(active)) {
        e.preventDefault();
        first.focus();
      }
    };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  // Tras voltear una carta, el foco pasa a su cara frontal (que ya es visible).
  useEffect(() => {
    const index = focusAfterFlipRef.current;
    if (index === null) return;
    focusAfterFlipRef.current = null;
    frontRefs.current[index]?.focus();
  }, [flipped]);

  // Al terminar de voltear, el foco va a «Ver mi álbum».
  useEffect(() => {
    if (allFlipped) viewAlbumRef.current?.focus();
  }, [allFlipped]);

  const handleTear = async () => {
    if (requestedRef.current) return;
    requestedRef.current = true;
    setError(null);
    setPhase('tearing');
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const tearDone = new Promise<void>((resolve) => window.setTimeout(resolve, reduceMotion ? 0 : TEAR_MS));
    try {
      const [res] = await Promise.all([
        openPack({ quinielaId, packId: pack.id }).unwrap(),
        tearDone,
      ]);
      if (!res.isSuccess || !res.data) throw new Error(res.message || OPEN_ERROR);
      const ordered = [...res.data.cards].sort((a, b) => a.slot - b.slot);
      setCards(ordered);
      setPhase('ready');
    } catch (err) {
      const e = err as { data?: { message?: string }; message?: string };
      requestedRef.current = false;
      setError(e?.data?.message || e?.message || OPEN_ERROR);
      setPhase('error');
    }
  };

  const flipCard = (index: number) => {
    if (flipped.has(index)) return;
    focusAfterFlipRef.current = index;
    setFlipped((prev) => new Set(prev).add(index));
  };

  const flipAll = () => {
    setFlipped(new Set(cards.map((_, i) => i)));
  };

  const hitFlipped =
    flipped.has(HIT_INDEX) && cards[HIT_INDEX] !== undefined && cards[HIT_INDEX].card.rarity !== 'COMMON';

  const newCount = cards.filter((oc) => oc.isNew).length;
  const summaryText =
    newCount === cards.length
      ? 'Todas son nuevas.'
      : newCount === 0
        ? 'Todas son repetidas.'
        : 'Estas son tus cartas nuevas y repetidas.';

  return (
    <div className="pack-opening">
      <div
        ref={dialogRef}
        className="pack-opening__dialog"
        role="dialog"
        aria-modal="true"
        aria-labelledby="pack-opening-title"
      >
        <header className="pack-opening__header">
          <h2 id="pack-opening-title" className="pack-opening__title">
            Sobre de {pack.weekName}
          </h2>
          <button type="button" className="pack-opening__close" onClick={onClose} aria-label="Cerrar">
            <X size={20} aria-hidden="true" />
          </button>
        </header>

        {phase === 'sealed' || phase === 'tearing' ? (
          <>
            <button
              type="button"
              className={`pack-opening__pack${phase === 'tearing' ? ' pack-opening__pack--tearing' : ''}`}
              onClick={handleTear}
              aria-disabled={phase === 'tearing'}
              aria-label={`Rasgar el sobre de ${pack.weekName}`}
            >
              <span className="pack-opening__pack-lid" aria-hidden="true" />
              <span className="pack-opening__pack-body" aria-hidden="true">
                <span className="pack-opening__pack-emblem" />
                <span className="pack-opening__pack-brand">PickSports</span>
                <span className="pack-opening__pack-week">{pack.weekName}</span>
              </span>
            </button>
            <p className="pack-opening__status" role="status">
              {phase === 'sealed' ? 'Toca el sobre para rasgarlo.' : 'Abriendo sobre...'}
            </p>
          </>
        ) : null}

        {phase === 'error' ? (
          <div className="pack-opening__error">
            <p className="pack-opening__error-text" role="alert">{error}</p>
            <button type="button" className="pack-opening__action" onClick={handleTear}>
              Reintentar
            </button>
          </div>
        ) : null}

        {phase === 'ready' ? (
          <>
            <p className="pack-opening__status" role="status" aria-live="polite">
              {hitFlipped
                ? `¡${RARITY_META[cards[HIT_INDEX].card.rarity].label}!`
                : allFlipped
                  ? summaryText
                  : 'Toca cada carta para voltearla.'}
            </p>
            <ul className="pack-opening__slots">
              {cards.map((oc, index) => {
                const isFlipped = flipped.has(index);
                const isHit = index === HIT_INDEX && oc.card.rarity !== 'COMMON';
                return (
                  <li key={oc.slot} className="pack-opening__slot-item">
                    <div
                      className={[
                        'pack-opening__slot',
                        isFlipped ? 'pack-opening__slot--flipped' : '',
                        isFlipped && isHit ? 'pack-opening__slot--hit' : '',
                      ]
                        .filter(Boolean)
                        .join(' ')}
                    >
                      <button
                        type="button"
                        className="pack-opening__face pack-opening__face--back"
                        onClick={() => flipCard(index)}
                        aria-label={`Voltear carta ${index + 1}`}
                      >
                        <span className="pack-opening__back-mark" aria-hidden="true">PS</span>
                      </button>
                      <div
                        ref={(el) => {
                          frontRefs.current[index] = el;
                        }}
                        className="pack-opening__face pack-opening__face--front"
                        tabIndex={-1}
                      >
                        <CollectibleCard card={oc.card} interactive={isFlipped} />
                        <span
                          className={`pack-opening__tag ${oc.isNew ? 'pack-opening__tag--new' : 'pack-opening__tag--dup'}`}
                        >
                          {oc.isNew ? 'Nueva' : 'Repetida'}
                        </span>
                      </div>
                    </div>
                  </li>
                );
              })}
            </ul>
            <div className="pack-opening__footer">
              {allFlipped ? (
                <button ref={viewAlbumRef} type="button" className="pack-opening__action" onClick={onClose}>
                  Ver mi álbum
                </button>
              ) : (
                <button type="button" className="pack-opening__action pack-opening__action--ghost" onClick={flipAll}>
                  Voltear todas
                </button>
              )}
            </div>
          </>
        ) : null}
      </div>
    </div>
  );
};
