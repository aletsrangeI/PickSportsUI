import React, { useState } from 'react';
import type { Challenge, Match, RespondChallengeRequest } from '../../types';
import { useRespondChallengeMutation } from '../../services/api';
import { UserAvatar } from '../common/UserAvatar';
import { GlisseModal } from '../common/GlisseModal';
import {
  Swords,
  AlertTriangle,
  AlertCircle,
  Crown,
  Coins,
} from 'lucide-react';
import './CreateChallengeModal.css';

interface RespondChallengeModalProps {
  isOpen: boolean;
  onClose: () => void;
  challenge: Challenge | null;
  weekMatches: Match[];
  /** Liga PandaScore (LoL): los marcadores son mapas, no goles */
  isLoL?: boolean;
  /** Fuente: picks de la jornada (mismo dato que usa MatchPicker). Falso en NFL/NHL/LoL */
  allowsDraw?: boolean;
}

export const RespondChallengeModal: React.FC<RespondChallengeModalProps> = ({
  isOpen,
  onClose,
  challenge,
  weekMatches,
  isLoL = false,
  allowsDraw = true,
}) => {
  const [respondChallenge, { isLoading }] = useRespondChallengeMutation();
  const unit = isLoL ? 'mapas' : 'goles';

  const [predictedWinnerAbbr, setPredictedWinnerAbbr] = useState<string>('');
  const [predictedHomeScore, setPredictedHomeScore] = useState<number | ''>('');
  const [predictedAwayScore, setPredictedAwayScore] = useState<number | ''>('');
  const [predictedTotalGoals, setPredictedTotalGoals] = useState<number | ''>('');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  if (!challenge) return null;

  // Participantes aceptados actuales
  const acceptedParticipants = challenge.participants.filter(
    (p) => p.status === 'ACCEPTED'
  );

  const targetMatch = weekMatches.find((m) => m.id === challenge.targetMatchId);
  const homeAbbr = targetMatch?.homeTeam.abbreviation || 'LOC';
  const awayAbbr = targetMatch?.awayTeam.abbreviation || 'VIS';

  // Verificar opciones ocupadas para MATCH_WINNER
  const getMatchWinnerOccupant = (abbr: string): string | null => {
    const occupant = acceptedParticipants.find(
      (p) => p.predictedWinnerAbbr?.toUpperCase() === abbr.toUpperCase()
    );
    return occupant ? occupant.alias : null;
  };

  // Verificar opciones ocupadas para EXACT_SCORE
  const getExactScoreOccupant = (h: number, a: number): string | null => {
    const occupant = acceptedParticipants.find(
      (p) => p.predictedHomeScore === h && p.predictedAwayScore === a
    );
    return occupant ? occupant.alias : null;
  };

  // Verificar opciones ocupadas para TOTAL_GOALS
  const getTotalGoalsOccupant = (goals: number): string | null => {
    const occupant = acceptedParticipants.find(
      (p) => p.predictedTotalGoals === goals
    );
    return occupant ? occupant.alias : null;
  };

  // Validaciones en vivo
  let duplicateWarning: string | null = null;
  if (challenge.challengeType === 'EXACT_SCORE') {
    if (predictedHomeScore !== '' && predictedAwayScore !== '') {
      const occupant = getExactScoreOccupant(
        Number(predictedHomeScore),
        Number(predictedAwayScore)
      );
      if (occupant) {
        duplicateWarning = `El marcador ${predictedHomeScore}-${predictedAwayScore} ya está ocupado por ${occupant}. Debes elegir otro.`;
      }
    }
  } else if (challenge.challengeType === 'TOTAL_GOALS') {
    if (predictedTotalGoals !== '') {
      const occupant = getTotalGoalsOccupant(Number(predictedTotalGoals));
      if (occupant) {
        duplicateWarning = `La cifra de ${predictedTotalGoals} ${unit} ya está ocupada por ${occupant}. Debes elegir otra cantidad.`;
      }
    }
  }

  const handleAction = async (action: 'ACCEPT' | 'DECLINE') => {
    setErrorMsg(null);

    if (action === 'ACCEPT') {
      if (challenge.challengeType === 'MATCH_WINNER') {
        if (!predictedWinnerAbbr) {
          setErrorMsg('Selecciona una opción disponible para aceptar.');
          return;
        }
        if (getMatchWinnerOccupant(predictedWinnerAbbr)) {
          setErrorMsg('Esa opción ya fue ocupada por otro participante.');
          return;
        }
      }

      if (challenge.challengeType === 'EXACT_SCORE') {
        if (predictedHomeScore === '' || predictedAwayScore === '') {
          setErrorMsg('Ingresa tu marcador exacto.');
          return;
        }
        if (getExactScoreOccupant(Number(predictedHomeScore), Number(predictedAwayScore))) {
          setErrorMsg(duplicateWarning || 'Ese marcador ya está ocupado.');
          return;
        }
      }

      if (challenge.challengeType === 'TOTAL_GOALS') {
        if (predictedTotalGoals === '' || Number(predictedTotalGoals) < 0) {
          setErrorMsg(`Ingresa tu predicción de ${unit}.`);
          return;
        }
        if (getTotalGoalsOccupant(Number(predictedTotalGoals))) {
          setErrorMsg(duplicateWarning || `Esa cantidad de ${unit} ya está ocupada.`);
          return;
        }
      }
    }

    const payload: RespondChallengeRequest = {
      quinielaId: challenge.quinielaId,
      challengeId: challenge.id,
      action,
      response: action,
      predictedWinnerAbbr:
        action === 'ACCEPT' && challenge.challengeType === 'MATCH_WINNER'
          ? predictedWinnerAbbr
          : undefined,
      predictedHomeScore:
        action === 'ACCEPT' && challenge.challengeType === 'EXACT_SCORE'
          ? Number(predictedHomeScore)
          : undefined,
      predictedAwayScore:
        action === 'ACCEPT' && challenge.challengeType === 'EXACT_SCORE'
          ? Number(predictedAwayScore)
          : undefined,
      predictedTotalGoals:
        action === 'ACCEPT' && challenge.challengeType === 'TOTAL_GOALS'
          ? Number(predictedTotalGoals)
          : undefined,
    };

    try {
      await respondChallenge(payload).unwrap();
      onClose();
    } catch (err: any) {
      setErrorMsg(err?.data?.message || 'Error al responder al reto');
    }
  };

  const footer = (
    <div className="challenge-modal__footer" style={{ justifyContent: 'space-between' }}>
      <button
        type="button"
        className="btn btn--secondary"
        disabled={isLoading}
        onClick={() => handleAction('DECLINE')}
        title="Declinar amablemente este reto"
      >
        <span>Pasar del Reto</span>
      </button>

      <div className="challenge-modal__footer-group" style={{ display: 'flex', gap: 'var(--space-2)' }}>
        <button
          type="button"
          className="btn btn--secondary"
          onClick={onClose}
          disabled={isLoading}
        >
          Cerrar
        </button>
        <button
          type="button"
          className="btn btn--primary"
          disabled={isLoading || !!duplicateWarning}
          onClick={() => handleAction('ACCEPT')}
        >
          <Swords size={16} aria-hidden="true" />
          <span>{isLoading ? 'Aceptando...' : '¡Aceptar Reto!'}</span>
        </button>
      </div>
    </div>
  );

  const renderWinnerOption = (abbr: string) => {
    const occupant = getMatchWinnerOccupant(abbr);
    const isOccupied = !!occupant;
    const isSelected = predictedWinnerAbbr === abbr;
    return (
      <button
        type="button"
        disabled={isOccupied}
        aria-pressed={isSelected}
        className={`challenge-match-btn ${isSelected ? 'challenge-match-btn--selected' : ''}`}
        onClick={() => setPredictedWinnerAbbr(abbr)}
      >
        <div>{abbr}</div>
        {isOccupied && <div className="form-group__helper">Ocupado por {occupant}</div>}
      </button>
    );
  };

  return (
    <GlisseModal
      open={isOpen}
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
      title="Responder Reto"
      footer={footer}
    >
      <div className="challenge-modal__body">
        {errorMsg && (
          <div className="alert alert--error" role="alert">
            <AlertCircle size={16} aria-hidden="true" />
            <span>{errorMsg}</span>
          </div>
        )}

        {/* Información del Reto (superficie sólida con divisores, sin card anidada) */}
        <div className="challenge-respond__summary">
          <div className="challenge-respond__creator" style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-2)' }}>
            <UserAvatar
              src={challenge.creatorAvatarUrl}
              alt={challenge.creatorAlias}
              size="sm"
            />
            <span className="form-group__helper">
              Reto lanzado por <strong>{challenge.creatorAlias}</strong>
            </span>
          </div>

          <div className="challenge-respond__stakes">
            <span className="form-group__label">Apuesta en juego</span>
            <div className="challenge-respond__stakes-text">
              "{challenge.stakesDescription}"
            </div>
          </div>

          <div className="challenge-respond__payout" style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-2)' }}>
            <span className="form-group__label">Modalidad</span>
            <strong style={{ display: 'inline-flex', alignItems: 'center', gap: 'var(--space-1)' }}>
              {challenge.payoutMode === 'WINNER_TAKES_ALL' ? (
                <>
                  <Crown size={14} color="var(--ink-gold)" aria-hidden="true" />
                  <span>El Rey Cobra (El 1.° se lleva todo)</span>
                </>
              ) : (
                <>
                  <Coins size={14} color="var(--ink-loss)" aria-hidden="true" />
                  <span>El Último Paga (El peor invita la apuesta)</span>
                </>
              )}
            </strong>
          </div>
        </div>

        {/* Opciones tomadas / selección requerida si aplica */}
        {challenge.challengeType === 'MATCH_WINNER' && (
          <div className="challenge-prediction-box form-group" role="group" aria-labelledby="respond-winner-label">
            <span className="form-group__label" id="respond-winner-label">
              Elige tu pronóstico para: {challenge.targetMatchLabel || `${homeAbbr} vs ${awayAbbr}`}
            </span>

            <div className="challenge-match-options">
              {renderWinnerOption(homeAbbr)}
              {allowsDraw && renderWinnerOption('EMPATE')}
              {renderWinnerOption(awayAbbr)}
            </div>
          </div>
        )}

        {challenge.challengeType === 'EXACT_SCORE' && (
          <div className="challenge-prediction-box form-group" role="group" aria-labelledby="respond-score-label">
            <span className="form-group__label" id="respond-score-label">
              Predice tu marcador para: {challenge.targetMatchLabel || `${homeAbbr} vs ${awayAbbr}`}
            </span>

            {/* Lista de marcadores ocupados */}
            <div className="form-group__helper">
              Marcadores ya ocupados en este reto:
              <div style={{ display: 'flex', gap: 'var(--space-2)', flexWrap: 'wrap', marginTop: 'var(--space-1)' }}>
                {acceptedParticipants.map((p) => (
                  <span key={p.id} className="badge badge--secondary">
                    {p.alias}: <strong>{p.predictedHomeScore}-{p.predictedAwayScore}</strong>
                  </span>
                ))}
              </div>
            </div>

            <div className="challenge-score-inputs">
              <div className="challenge-score-box">
                <label className="challenge-score-label" htmlFor="respond-home-score">{homeAbbr}</label>
                <input
                  id="respond-home-score"
                  type="number"
                  min="0"
                  max="20"
                  className="form-group__input challenge-score-input"
                  aria-describedby={duplicateWarning ? 'respond-duplicate-warning' : undefined}
                  value={predictedHomeScore}
                  onChange={(e) =>
                    setPredictedHomeScore(
                      e.target.value === '' ? '' : Number(e.target.value)
                    )
                  }
                />
              </div>
              <span className="challenge-score-separator" aria-hidden="true">-</span>
              <div className="challenge-score-box">
                <label className="challenge-score-label" htmlFor="respond-away-score">{awayAbbr}</label>
                <input
                  id="respond-away-score"
                  type="number"
                  min="0"
                  max="20"
                  className="form-group__input challenge-score-input"
                  aria-describedby={duplicateWarning ? 'respond-duplicate-warning' : undefined}
                  value={predictedAwayScore}
                  onChange={(e) =>
                    setPredictedAwayScore(
                      e.target.value === '' ? '' : Number(e.target.value)
                    )
                  }
                />
              </div>
            </div>

            {duplicateWarning && (
              <div className="alert alert--error" role="alert" id="respond-duplicate-warning">
                <AlertTriangle size={14} aria-hidden="true" />
                <span>{duplicateWarning}</span>
              </div>
            )}
          </div>
        )}

        {challenge.challengeType === 'TOTAL_GOALS' && (
          <div className="challenge-prediction-box form-group">
            <label className="form-group__label" htmlFor="respond-goals-input">
              Tu pronóstico de {unit} totales en la jornada
            </label>

            {/* Lista de goles ya ocupados */}
            <div className="form-group__helper">
              Predicciones ya tomadas en este reto:
              <div style={{ display: 'flex', gap: 'var(--space-2)', flexWrap: 'wrap', marginTop: 'var(--space-1)' }}>
                {acceptedParticipants.map((p) => (
                  <span key={p.id} className="badge badge--secondary">
                    {p.alias}: <strong>{p.predictedTotalGoals} {unit}</strong>
                  </span>
                ))}
              </div>
            </div>

            <input
              id="respond-goals-input"
              type="number"
              min="0"
              max="100"
              className="form-group__input"
              placeholder="Ej. 27"
              aria-describedby={duplicateWarning ? 'respond-duplicate-warning' : undefined}
              value={predictedTotalGoals}
              onChange={(e) =>
                setPredictedTotalGoals(
                  e.target.value === '' ? '' : Number(e.target.value)
                )
              }
            />

            {duplicateWarning && (
              <div className="alert alert--error" role="alert" id="respond-duplicate-warning">
                <AlertTriangle size={14} aria-hidden="true" />
                <span>{duplicateWarning}</span>
              </div>
            )}
          </div>
        )}

        {/* Para WEEKLY_RANK, GENERAL_RANK y SUDDEN_DEATH */}
        {(challenge.challengeType === 'WEEKLY_RANK' ||
          challenge.challengeType === 'GENERAL_RANK' ||
          challenge.challengeType === 'SUDDEN_DEATH') && (
          <p className="form-group__helper">
            Este reto utiliza tus pronósticos regulares de la quiniela. No necesitas ingresar predicciones adicionales; solo confirma tu participación antes del bloqueo de la jornada.
          </p>
        )}
      </div>
    </GlisseModal>
  );
};
