import React, { useEffect } from 'react';
import { ChevronLeft, ChevronRight, Pause, Play, X } from 'lucide-react';
import type { SeasonWrappedDto } from '../../types';
import { SlideRenderer, resolveSlideBackground } from './SlideRenderer';
import { WrappedShareCard } from './WrappedShareCard';
import { useWrappedPlayer } from './useWrappedPlayer';
import './WrappedViewer.css';

interface WrappedViewerProps {
  wrapped: SeasonWrappedDto;
  onClose: () => void;
}

export const WrappedViewer: React.FC<WrappedViewerProps> = ({ wrapped, onClose }) => {
  const slides = wrapped.slides;
  // Las slides + la card final (siempre última)
  const total = slides.length + 1;
  const { index, progress, paused, isLast, next, prev, togglePause, stageHandlers } =
    useWrappedPlayer(total);
  const isFinalCard = index >= slides.length;

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const isFormOrButton =
        target?.tagName === 'BUTTON' ||
        target?.tagName === 'INPUT' ||
        target?.tagName === 'SELECT' ||
        target?.tagName === 'TEXTAREA';

      if (e.key === 'ArrowRight') {
        next();
      } else if (e.key === 'ArrowLeft') {
        prev();
      } else if (e.key === 'Escape') {
        onClose();
      } else if (e.key === ' ' && !isFormOrButton && !isFinalCard) {
        e.preventDefault();
        togglePause();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [next, prev, togglePause, onClose, isFinalCard]);

  // Bloquear el scroll del documento mientras el visor está abierto
  useEffect(() => {
    const previous = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = previous;
    };
  }, []);

  const finalBackground = resolveSlideBackground(wrapped.themeColor, 0);

  return (
    <div
      className="wrapped-viewer"
      data-theme="dark"
      role="dialog"
      aria-modal="true"
      aria-label={`PickSports Wrapped ${wrapped.seasonName}`}
    >
      <div className="wrapped-viewer__stage" {...stageHandlers}>
        {isFinalCard ? (
          <section
            key="final"
            className="wrapped-viewer__final"
            style={{ background: finalBackground }}
          >
            <WrappedShareCard card={wrapped.finalCard} />
          </section>
        ) : (
          <SlideRenderer key={index} slide={slides[index]} position={index} />
        )}
      </div>

      <div className="wrapped-viewer__top">
        <div className="wrapped-viewer__progress" aria-hidden="true">
          {Array.from({ length: total }, (_, i) => {
            const fill = i < index ? 1 : i === index ? (isFinalCard ? 1 : progress) : 0;
            return (
              <span key={i} className="wrapped-viewer__segment">
                <span
                  className="wrapped-viewer__segment-fill"
                  style={{ transform: `scaleX(${fill})` }}
                />
              </span>
            );
          })}
        </div>

        <div className="wrapped-viewer__bar">
          <div className="wrapped-viewer__meta">
            <span className="wrapped-viewer__title">{wrapped.seasonName}</span>
            <span className="wrapped-viewer__counter mono tabular-nums" aria-live="polite">
              {String(index + 1).padStart(2, '0')} / {String(total).padStart(2, '0')}
            </span>
          </div>

          <div className="wrapped-viewer__bar-actions" data-no-tap>
            {!isFinalCard && (
              <button
                type="button"
                className="wrapped-viewer__control-btn"
                onClick={togglePause}
                aria-label={paused ? 'Reanudar presentación' : 'Pausar presentación'}
                aria-pressed={paused}
              >
                {paused ? (
                  <Play size={18} strokeWidth={1.75} aria-hidden="true" />
                ) : (
                  <Pause size={18} strokeWidth={1.75} aria-hidden="true" />
                )}
              </button>
            )}
            <button
              type="button"
              className="wrapped-viewer__control-btn"
              onClick={onClose}
              aria-label="Cerrar Wrapped"
            >
              <X size={20} strokeWidth={1.75} aria-hidden="true" />
            </button>
          </div>
        </div>
      </div>

      <nav
        className="wrapped-viewer__nav"
        data-no-tap
        aria-label="Controles de diapositiva"
      >
        <button
          type="button"
          className="wrapped-viewer__nav-btn"
          onClick={prev}
          disabled={index === 0}
          aria-label="Diapositiva anterior"
        >
          <ChevronLeft size={20} strokeWidth={1.75} aria-hidden="true" />
          <span>Anterior</span>
        </button>

        <button
          type="button"
          className="wrapped-viewer__nav-btn"
          onClick={next}
          disabled={isLast}
          aria-label="Siguiente diapositiva"
        >
          <span>Siguiente</span>
          <ChevronRight size={20} strokeWidth={1.75} aria-hidden="true" />
        </button>
      </nav>
    </div>
  );
};
