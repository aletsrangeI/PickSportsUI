import React, { useEffect, useState } from 'react';
import type {
  QuinielaMember,
  Match,
  ChallengeType,
  PayoutMode,
  CreateChallengeRequest,
} from '../../types';
import { useCreateChallengeMutation } from '../../services/api';
import { UserAvatar } from '../common/UserAvatar';
import { GlisseModal } from '../common/GlisseModal';
import {
  Swords,
  Trophy,
  TrendingUp,
  Target,
  Skull,
  CircleDot,
  Check,
  AlertCircle,
  Crown,
  Coins,
} from 'lucide-react';
import './CreateChallengeModal.css';

interface CreateChallengeModalProps {
  isOpen: boolean;
  onClose: () => void;
  quinielaId: number;
  weekId: number;
  members: QuinielaMember[];
  currentMemberId?: number;
  weekMatches: Match[];
  /** Liga PandaScore (LoL): los marcadores son mapas, no goles */
  isLoL?: boolean;
  /** Fuente: picks de la jornada (mismo dato que usa MatchPicker). Falso en NFL/NHL/LoL */
  allowsDraw?: boolean;
}

const CHALLENGE_TYPES = [
  {
    type: 'WEEKLY_RANK' as ChallengeType,
    title: 'Posición Semanal',
    icon: TrendingUp,
    iconColor: 'var(--ink-info)',
    desc: 'Compite por quién queda más alto en la jornada con sus picks habituales.',
  },
  {
    type: 'GENERAL_RANK' as ChallengeType,
    title: 'Posición General',
    icon: Trophy,
    iconColor: 'var(--ink-gold)',
    desc: 'Compite por quién queda mejor en el acumulado global al cierre.',
  },
  {
    type: 'MATCH_WINNER' as ChallengeType,
    title: 'Directo al Partido',
    icon: Swords,
    iconColor: 'var(--ink-warning)',
    desc: 'Elige un partido estelar (Local, Empate o Visita). Máximo 3 retados.',
  },
  {
    type: 'EXACT_SCORE' as ChallengeType,
    title: 'Marcador Exacto',
    icon: Target,
    iconColor: 'var(--ink-loss)',
    desc: 'Predice el resultado exacto (ej. 2-1). No se pueden repetir marcadores.',
  },
  {
    type: 'SUDDEN_DEATH' as ChallengeType,
    title: 'Muerte Súbita',
    icon: Skull,
    iconColor: 'var(--ink-secondary)',
    desc: 'El primero que falle un partido en orden cronológico queda eliminado.',
  },
  {
    type: 'TOTAL_GOALS' as ChallengeType,
    title: 'Total de Goles',
    icon: CircleDot,
    iconColor: 'var(--ink-turf)',
    desc: 'Regla estricta: el que se pase pierde. Gana el más cercano sin pasarse.',
  },
];

export const CreateChallengeModal: React.FC<CreateChallengeModalProps> = ({
  isOpen,
  onClose,
  quinielaId,
  weekId,
  members,
  currentMemberId,
  weekMatches,
  isLoL = false,
  allowsDraw = true,
}) => {
  const [createChallenge, { isLoading }] = useCreateChallengeMutation();
  const unit = isLoL ? 'mapas' : 'goles';
  const outcomesHint = allowsDraw ? 'Local, Empate o Visita' : 'Local o Visita';

  const [selectedMembers, setSelectedMembers] = useState<number[]>([]);
  const [challengeType, setChallengeType] = useState<ChallengeType>('WEEKLY_RANK');
  const [payoutMode, setPayoutMode] = useState<PayoutMode>('WINNER_TAKES_ALL');
  const [stakesDescription, setStakesDescription] = useState('');

  // Predicciones específicas según tipo
  const [targetMatchId, setTargetMatchId] = useState<number | undefined>(
    weekMatches[0]?.id
  );

  useEffect(() => {
    if (weekMatches.length === 0) {
      setTargetMatchId(undefined);
      return;
    }
    if (!targetMatchId || !weekMatches.some((m) => m.id === targetMatchId)) {
      setTargetMatchId(weekMatches[0].id);
    }
  }, [weekMatches, targetMatchId]);
  const [predictedWinnerAbbr, setPredictedWinnerAbbr] = useState<string>('');
  const [predictedHomeScore, setPredictedHomeScore] = useState<number | ''>('');
  const [predictedAwayScore, setPredictedAwayScore] = useState<number | ''>('');
  const [predictedTotalGoals, setPredictedTotalGoals] = useState<number | ''>('');

  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Copys que dependen de la liga: LoL (mapas) y ligas sin empate
  const challengeTypes = CHALLENGE_TYPES.map((t) => {
    if (t.type === 'TOTAL_GOALS' && isLoL) return { ...t, title: 'Total de Mapas' };
    if (t.type === 'MATCH_WINNER') {
      return { ...t, desc: `Elige un partido estelar (${outcomesHint}). Máximo 3 retados.` };
    }
    return t;
  });

  // Filtrar miembros para no incluirse a uno mismo
  const availableMembers = members.filter((m) => m.id !== currentMemberId);

  const toggleMember = (memberId: number) => {
    setSelectedMembers((prev) =>
      prev.includes(memberId)
        ? prev.filter((id) => id !== memberId)
        : [...prev, memberId]
    );
  };

  const selectedMatch = weekMatches.find((m) => m.id === targetMatchId) || weekMatches[0];

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    if (selectedMembers.length === 0) {
      setErrorMsg('Debes seleccionar al menos un compañero para retar.');
      return;
    }

    if (!stakesDescription.trim()) {
      setErrorMsg('Debes especificar qué se apuesta (ej. "Unos tacos y un six").');
      return;
    }

    if (challengeType === 'MATCH_WINNER') {
      if (!targetMatchId) {
        setErrorMsg('Selecciona un partido para el reto.');
        return;
      }
      if (!predictedWinnerAbbr) {
        setErrorMsg(`Elige tu pronóstico para el partido (${outcomesHint}).`);
        return;
      }
      if (selectedMembers.length > 2) {
        setErrorMsg('El reto Directo al Partido admite máximo 3 participantes en total (tú y 2 invitados).');
        return;
      }
    }

    if (challengeType === 'EXACT_SCORE') {
      if (!targetMatchId) {
        setErrorMsg('Selecciona un partido para el reto.');
        return;
      }
      if (predictedHomeScore === '' || predictedAwayScore === '') {
        setErrorMsg('Ingresa tu marcador exacto pronosticado.');
        return;
      }
    }

    if (challengeType === 'TOTAL_GOALS') {
      if (predictedTotalGoals === '' || Number(predictedTotalGoals) < 0) {
        setErrorMsg(`Ingresa tu pronóstico de ${unit} totales de la jornada.`);
        return;
      }
    }

    const payload: CreateChallengeRequest = {
      quinielaId,
      weekId,
      invitedMemberIds: selectedMembers,
      challengeType,
      payoutMode,
      stakesDescription: stakesDescription.trim(),
      targetMatchId:
        challengeType === 'MATCH_WINNER' || challengeType === 'EXACT_SCORE'
          ? targetMatchId
          : undefined,
      creatorPredictedWinnerAbbr:
        challengeType === 'MATCH_WINNER' ? predictedWinnerAbbr : undefined,
      predictedWinnerAbbr:
        challengeType === 'MATCH_WINNER' ? predictedWinnerAbbr : undefined,
      creatorPredictedHomeScore:
        challengeType === 'EXACT_SCORE' ? Number(predictedHomeScore) : undefined,
      predictedHomeScore:
        challengeType === 'EXACT_SCORE' ? Number(predictedHomeScore) : undefined,
      creatorPredictedAwayScore:
        challengeType === 'EXACT_SCORE' ? Number(predictedAwayScore) : undefined,
      predictedAwayScore:
        challengeType === 'EXACT_SCORE' ? Number(predictedAwayScore) : undefined,
      creatorPredictedTotalGoals:
        challengeType === 'TOTAL_GOALS' ? Number(predictedTotalGoals) : undefined,
      predictedTotalGoals:
        challengeType === 'TOTAL_GOALS' ? Number(predictedTotalGoals) : undefined,
    };

    try {
      await createChallenge(payload).unwrap();
      onClose();
    } catch (err: any) {
      setErrorMsg(err?.data?.message || 'Error al lanzar el reto');
    }
  };

  const footer = (
    <div className="challenge-modal__footer">
      <button
        type="button"
        className="btn btn--secondary"
        onClick={onClose}
        disabled={isLoading}
      >
        Cancelar
      </button>
      <button
        type="submit"
        form="create-challenge-form"
        className="btn btn--primary"
        disabled={isLoading}
      >
        <Swords size={16} aria-hidden="true" />
        <span>{isLoading ? 'Lanzando Reto...' : '¡Lanzar Reto!'}</span>
      </button>
    </div>
  );

  return (
    <GlisseModal
      open={isOpen}
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
      title="Lanzar Nuevo Reto"
      footer={footer}
    >
      <form id="create-challenge-form" onSubmit={handleSubmit} className="challenge-modal__body">
        {errorMsg && (
          <div className="alert alert--error" role="alert">
            <AlertCircle size={16} aria-hidden="true" />
            <span>{errorMsg}</span>
          </div>
        )}

        {/* 1. Seleccionar Invitados */}
        <div className="form-group" role="group" aria-labelledby="challenge-members-label">
          <span className="form-group__label" id="challenge-members-label">
            1. ¿A quién retas?{' '}
            <span className="form-group__helper">
              {selectedMembers.length} seleccionado{selectedMembers.length !== 1 ? 's' : ''}
            </span>
          </span>
          <div className="challenge-members-list">
            {availableMembers.map((m) => {
              const isSelected = selectedMembers.includes(m.id);
              return (
                <div
                  key={m.id}
                  role="checkbox"
                  aria-checked={isSelected}
                  tabIndex={0}
                  className={`challenge-member-chip ${
                    isSelected ? 'challenge-member-chip--selected' : ''
                  }`}
                  onClick={() => toggleMember(m.id)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      toggleMember(m.id);
                    }
                  }}
                >
                  <UserAvatar src={m.avatarUrl} alt={m.alias} size="xs" />
                  <span className="challenge-member-chip__alias">{m.alias}</span>
                  {isSelected && <Check size={14} aria-hidden="true" />}
                </div>
              );
            })}
          </div>
        </div>

        {/* 2. Tipo de Reto */}
        <div className="form-group" role="group" aria-labelledby="challenge-type-label">
          <span className="form-group__label" id="challenge-type-label">2. Tipo de Reto</span>
          <div className="challenge-type-grid">
            {challengeTypes.map((t) => {
              const isSelected = challengeType === t.type;
              const IconComponent = t.icon;
              return (
                <button
                  key={t.type}
                  type="button"
                  aria-pressed={isSelected}
                  className={`challenge-type-option ${
                    isSelected ? 'challenge-type-option--selected' : ''
                  }`}
                  onClick={() => setChallengeType(t.type)}
                >
                  <IconComponent
                    size={18}
                    color={t.iconColor}
                    className="challenge-type-option__icon"
                    aria-hidden="true"
                  />
                  <div>
                    <div className="challenge-type-option__title">{t.title}</div>
                    <div className="challenge-type-option__desc">{t.desc}</div>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* 3. Modalidad de Pago */}
        <div className="form-group" role="group" aria-labelledby="challenge-payout-label">
          <span className="form-group__label" id="challenge-payout-label">3. Modalidad de Pago</span>
          <div className="challenge-payout-toggle">
            <button
              type="button"
              aria-pressed={payoutMode === 'WINNER_TAKES_ALL'}
              className={`challenge-payout-btn ${
                payoutMode === 'WINNER_TAKES_ALL'
                  ? 'challenge-payout-btn--selected-winner'
                  : ''
              }`}
              onClick={() => setPayoutMode('WINNER_TAKES_ALL')}
            >
              <span className="challenge-payout-btn__title">
                <Crown size={15} color="var(--ink-gold)" aria-hidden="true" />
                <span>El Rey Cobra</span>
              </span>
              <span className="challenge-payout-btn__desc">
                El 1.° cobra todo. Los demás le pagan.
              </span>
            </button>
            <button
              type="button"
              aria-pressed={payoutMode === 'LAST_PLACE_PAYS'}
              className={`challenge-payout-btn ${
                payoutMode === 'LAST_PLACE_PAYS'
                  ? 'challenge-payout-btn--selected-loser'
                  : ''
              }`}
              onClick={() => setPayoutMode('LAST_PLACE_PAYS')}
            >
              <span className="challenge-payout-btn__title">
                <Coins size={15} color="var(--ink-loss)" aria-hidden="true" />
                <span>El Último Paga</span>
              </span>
              <span className="challenge-payout-btn__desc">
                Solo el peor paga la apuesta a los demás.
              </span>
            </button>
          </div>
        </div>

        {/* 4. La Apuesta (Stakes) */}
        <div className="form-group">
          <label className="form-group__label" htmlFor="stakes-input">
            4. ¿Qué se apuestan?
          </label>
          <input
            id="stakes-input"
            type="text"
            className="form-group__input"
            maxLength={200}
            placeholder="Ej: Unos tacos al pastor y un six de chelas"
            aria-describedby="stakes-counter"
            value={stakesDescription}
            onChange={(e) => setStakesDescription(e.target.value)}
          />
          <span className="form-group__helper" id="stakes-counter">
            {stakesDescription.length}/200
          </span>
        </div>

        {/* 5. Predicción requerida del creador (según tipo) */}
        {(challengeType === 'MATCH_WINNER' || challengeType === 'EXACT_SCORE') && (
          <div className="challenge-prediction-box">
            <div className="form-group">
              <label className="form-group__label" htmlFor="challenge-target-match">
                Partido seleccionado para el reto
              </label>
              <select
                id="challenge-target-match"
                className="form-group__select"
                value={targetMatchId}
                onChange={(e) => {
                  setTargetMatchId(Number(e.target.value));
                  setPredictedWinnerAbbr('');
                }}
              >
                {weekMatches.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.homeTeam.displayName || m.homeTeam.name} vs{' '}
                    {m.awayTeam.displayName || m.awayTeam.name}
                  </option>
                ))}
              </select>
            </div>

            {challengeType === 'MATCH_WINNER' && selectedMatch && (
              <div className="form-group" role="group" aria-labelledby="challenge-winner-label">
                <span className="form-group__label" id="challenge-winner-label">Tu pronóstico de ganador</span>
                <div className="challenge-match-options">
                  <button
                    type="button"
                    aria-pressed={predictedWinnerAbbr === selectedMatch.homeTeam.abbreviation}
                    className={`challenge-match-btn ${
                      predictedWinnerAbbr === selectedMatch.homeTeam.abbreviation
                        ? 'challenge-match-btn--selected'
                        : ''
                    }`}
                    onClick={() =>
                      setPredictedWinnerAbbr(selectedMatch.homeTeam.abbreviation)
                    }
                  >
                    {selectedMatch.homeTeam.abbreviation || 'Local'}
                  </button>
                  {allowsDraw && (
                    <button
                      type="button"
                      aria-pressed={predictedWinnerAbbr === 'EMPATE'}
                      className={`challenge-match-btn ${
                        predictedWinnerAbbr === 'EMPATE'
                          ? 'challenge-match-btn--selected'
                          : ''
                      }`}
                      onClick={() => setPredictedWinnerAbbr('EMPATE')}
                    >
                      EMPATE
                    </button>
                  )}
                  <button
                    type="button"
                    aria-pressed={predictedWinnerAbbr === selectedMatch.awayTeam.abbreviation}
                    className={`challenge-match-btn ${
                      predictedWinnerAbbr === selectedMatch.awayTeam.abbreviation
                        ? 'challenge-match-btn--selected'
                        : ''
                    }`}
                    onClick={() =>
                      setPredictedWinnerAbbr(selectedMatch.awayTeam.abbreviation)
                    }
                  >
                    {selectedMatch.awayTeam.abbreviation || 'Visita'}
                  </button>
                </div>
              </div>
            )}

            {challengeType === 'EXACT_SCORE' && selectedMatch && (
              <div className="form-group" role="group" aria-labelledby="challenge-score-label">
                <span className="form-group__label" id="challenge-score-label">Tu marcador exacto</span>
                <div className="challenge-score-inputs">
                  <div className="challenge-score-box">
                    <label className="challenge-score-label" htmlFor="challenge-home-score">
                      {selectedMatch.homeTeam.abbreviation || 'Local'}
                    </label>
                    <input
                      id="challenge-home-score"
                      type="number"
                      min="0"
                      max="20"
                      className="form-group__input challenge-score-input"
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
                    <label className="challenge-score-label" htmlFor="challenge-away-score">
                      {selectedMatch.awayTeam.abbreviation || 'Visita'}
                    </label>
                    <input
                      id="challenge-away-score"
                      type="number"
                      min="0"
                      max="20"
                      className="form-group__input challenge-score-input"
                      value={predictedAwayScore}
                      onChange={(e) =>
                        setPredictedAwayScore(
                          e.target.value === '' ? '' : Number(e.target.value)
                        )
                      }
                    />
                  </div>
                </div>
              </div>
            )}
          </div>
        )}

        {challengeType === 'TOTAL_GOALS' && (
          <div className="challenge-prediction-box">
            <div className="form-group">
              <label className="form-group__label" htmlFor="goals-input">
                Tu pronóstico de {unit} totales en la jornada
              </label>
              <input
                id="goals-input"
                type="number"
                min="0"
                max="100"
                className="form-group__input"
                placeholder="Ej. 26"
                aria-describedby="goals-hint"
                value={predictedTotalGoals}
                onChange={(e) =>
                  setPredictedTotalGoals(
                    e.target.value === '' ? '' : Number(e.target.value)
                  )
                }
              />
              <span className="form-group__helper" id="goals-hint">
                Recuerda la regla Price is Right: si la suma final de {unit} es menor a lo que pronosticaste, ¡te pasas y quedas descalificado!
              </span>
            </div>
          </div>
        )}
      </form>
    </GlisseModal>
  );
};
