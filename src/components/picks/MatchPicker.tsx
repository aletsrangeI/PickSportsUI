import React from 'react';
import { Lock, Check, X } from 'lucide-react';
import type { Match, PickItem } from '../../types';
import './MatchPicker.css';

interface MatchPickerProps {
  match: Match;
  currentPick?: PickItem;
  allowsDraw?: boolean;
  isWeekLocked?: boolean;
  isSubmitting?: boolean;
  isRecentlyModified?: boolean;
  onSelectPick: (matchId: number, pickAbbr: string) => void;
}

export const MatchPicker: React.FC<MatchPickerProps> = ({
  match,
  currentPick,
  allowsDraw = true,
  isWeekLocked = false,
  isSubmitting = false,
  isRecentlyModified = false,
  onSelectPick,
}) => {
  const isMatchStarted = match.statusState !== 'pre';
  const isMatchFinished = match.statusState === 'post';
  const isMatchLive = match.statusState === 'in';
  const isLocked = isWeekLocked || isMatchStarted;

  const homeAbbr = match.homeTeam.abbreviation;
  const awayAbbr = match.awayTeam.abbreviation;
  const selectedAbbr = currentPick?.pickAbbr;
  const winnerAbbr = match.winnerAbbr?.trim().toUpperCase();

  // Evaluación estricta de acierto o fallo
  const hasPick = Boolean(selectedAbbr);
  const isHit =
    hasPick &&
    (currentPick?.isHit === true ||
      (isMatchFinished && Boolean(winnerAbbr) && selectedAbbr === winnerAbbr));
  const isMiss =
    hasPick &&
    (currentPick?.isHit === false ||
      (isMatchFinished && Boolean(winnerAbbr) && selectedAbbr !== winnerAbbr));

  const handleClick = (abbr: string) => {
    if (isLocked || isSubmitting) return;
    if (selectedAbbr === abbr) return; // ya seleccionado
    onSelectPick(match.id, abbr);
  };

  const renderOptionBtn = (optionAbbr: string, label: string, sublabel: string) => {
    const isSelected = selectedAbbr === optionAbbr;
    const isActualWinner = isMatchFinished && winnerAbbr === optionAbbr;
    const isAuto = isSelected && Boolean(currentPick?.isAutoFilled);

    let btnClass = 'match-picker__btn';
    if (isSelected) {
      if (isHit) {
        btnClass += ' match-picker__btn--hit';
      } else if (isMiss) {
        btnClass += ' match-picker__btn--miss';
      } else {
        btnClass += ' match-picker__btn--selected';
      }
    } else if (isActualWinner && hasPick) {
      btnClass += ' match-picker__btn--winner-outcome';
    }

    // El estado nunca depende solo del color: siempre hay texto en el sublabel.
    const stateText =
      isSelected && isHit
        ? 'ACIERTO'
        : isSelected && isMiss
        ? 'FALLO'
        : isActualWinner && !isSelected
        ? 'GANADOR'
        : isSelected
        ? 'TU PICK'
        : sublabel;

    const showLockIcon = isLocked && !isMatchFinished && !isSelected && Boolean(currentPick?.isAutoFilled);

    return (
      <button
        type="button"
        disabled={isLocked}
        onClick={() => handleClick(optionAbbr)}
        className={btnClass}
        aria-pressed={isSelected}
        title={isSelected ? `Tu selección: ${optionAbbr}` : `Pronosticar ${optionAbbr}`}
      >
        <span className="match-picker__label">{label}</span>
        <span className="match-picker__sublabel">{stateText}</span>
        {isSelected && isHit && (
          <span className="match-picker__icon match-picker__icon--hit">
            <Check size={14} aria-hidden="true" />
          </span>
        )}
        {isSelected && isMiss && (
          <span className="match-picker__icon match-picker__icon--miss">
            <X size={14} aria-hidden="true" />
          </span>
        )}
        {isAuto && !isHit && !isMiss && <span className="match-picker__icon match-picker__icon--auto">AUTO</span>}
        {showLockIcon && (
          <span className="match-picker__icon match-picker__icon--lock">
            <Lock size={12} aria-hidden="true" />
          </span>
        )}
      </button>
    );
  };

  const pickLabel = hasPick
    ? currentPick?.isAutoFilled
      ? `AUTO: ${selectedAbbr}`
      : `TU PICK: ${selectedAbbr}`
    : 'SIN PRONÓSTICO';

  return (
    <div className="match-picker-container">
      <div
        className={`match-picker${allowsDraw ? '' : ' match-picker--two-cols'}${
          isLocked ? ' match-picker--locked' : ''
        }`}
      >
        {/* Botón Local */}
        {renderOptionBtn(homeAbbr, homeAbbr, 'Local')}

        {/* Botón Empate */}
        {allowsDraw && renderOptionBtn('EMPATE', 'X', 'Empate')}

        {/* Botón Visita */}
        {renderOptionBtn(awayAbbr, awayAbbr, 'Visita')}
      </div>

      {/* Footer plano con resultado y feedback */}
      {isHit && (
        <div className="match-picker__footer match-picker__footer--hit">
          <span className="match-picker__badge match-picker__badge--hit">
            <Check size={12} aria-hidden="true" />
            ACIERTO (+1 PT)
          </span>
          {currentPick?.isUpsetHit && (
            <span className="match-picker__tag match-picker__tag--upset">Sorpresa</span>
          )}
          <span className="match-picker__footer-text">// OFICIAL: {winnerAbbr}</span>
        </div>
      )}

      {isMiss && (
        <div className="match-picker__footer match-picker__footer--miss">
          <span className="match-picker__badge match-picker__badge--miss">
            <X size={12} aria-hidden="true" />
            FALLO (0 PTS)
          </span>
          {currentPick?.isHumillacion && (
            <span className="match-picker__tag match-picker__tag--humillacion">Humillado</span>
          )}
          {currentPick?.isSomnifero && (
            <span className="match-picker__tag match-picker__tag--somnifero">Somnífero 0-0</span>
          )}
          {currentPick?.isEmpateFallido && (
            <span className="match-picker__tag match-picker__tag--empate">Empate fallido</span>
          )}
          <span className="match-picker__footer-text">
            // ELEGISTE {selectedAbbr} • OFICIAL: {winnerAbbr || 'EMPATE'}
          </span>
        </div>
      )}

      {isMatchFinished && !hasPick && (
        <div className="match-picker__footer match-picker__footer--none">
          <span className="match-picker__footer-text">
            SIN PRONÓSTICO // OFICIAL: {winnerAbbr || 'EMPATE'}
          </span>
        </div>
      )}

      {isMatchLive && (
        <div className="match-picker__footer match-picker__footer--live">
          <span className="match-picker__footer-text">
            EN JUEGO ({match.homeScore}-{match.awayScore}) // TU PICK: {selectedAbbr || 'NINGUNO'}
          </span>
        </div>
      )}

      {!isMatchFinished && !isMatchLive && isLocked && (
        <div className="match-picker__footer match-picker__footer--locked">
          <span className="match-picker__footer-text">
            <Lock size={12} aria-hidden="true" /> BLOQUEADO // {pickLabel}
          </span>
        </div>
      )}

      {/* Estado abierto / modificable antes de que inicie el partido */}
      {!isMatchFinished && !isMatchLive && !isLocked && (
        <div
          className={`match-picker__footer match-picker__footer--open${
            isRecentlyModified ? ' match-picker__footer--highlight' : ''
          }`}
        >
          <span className="match-picker__footer-text">
            {hasPick ? `TU PICK: ${selectedAbbr}` : 'SELECCIONA PARA PRONOSTICAR'}
          </span>
        </div>
      )}
    </div>
  );
};
