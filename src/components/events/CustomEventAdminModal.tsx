import React, { useState } from 'react';
import { Plus, Trash2, CheckCircle2, AlertCircle, Image } from 'lucide-react';
import { GlisseModal } from '../common/GlisseModal';
import {
  useCreateEventRoundMutation,
  useUpdateEventRoundMutation,
  useAddEventQuestionMutation,
  useResolveEventRoundMutation,
} from '../../services/api';
import type {
  EventRoundSummaryDto,
  EventRoundDetailDto,
  CreateEventOptionItem,
} from '../../types';

// Helper to convert UTC date string to datetime-local format for input
const toDateTimeLocal = (dateUtcStr?: string): string => {
  if (!dateUtcStr) {
    const d = new Date();
    d.setHours(d.getHours() + 24);
    d.setMinutes(0, 0, 0);
    return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
  }
  const d = new Date(dateUtcStr);
  return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
};

// ─────────────────────────────────────────────────────────────────────────────
// MODAL 1: CREAR O EDITAR RONDA
// ─────────────────────────────────────────────────────────────────────────────

interface RoundModalProps {
  quinielaId: number;
  existingRound?: EventRoundSummaryDto | EventRoundDetailDto | null;
  onClose: () => void;
  onSuccess?: () => void;
}

export const CreateOrEditRoundModal: React.FC<RoundModalProps> = ({
  quinielaId,
  existingRound,
  onClose,
  onSuccess,
}) => {
  const isEditing = Boolean(existingRound);
  const [title, setTitle] = useState(existingRound?.title || '');
  const [lockDateLocal, setLockDateLocal] = useState(
    toDateTimeLocal(existingRound?.lockDateUtc)
  );
  const [roundOrder, setRoundOrder] = useState<number>(existingRound?.roundOrder || 1);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const [createRound, { isLoading: isCreating }] = useCreateEventRoundMutation();
  const [updateRound, { isLoading: isUpdating }] = useUpdateEventRoundMutation();
  const isLoading = isCreating || isUpdating;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);

    if (!title.trim()) {
      setErrorMessage('Ingresa el título o nombre de la ronda.');
      return;
    }

    if (!lockDateLocal) {
      setErrorMessage('Selecciona la fecha y hora de cierre de pronósticos.');
      return;
    }

    const lockDateUtc = new Date(lockDateLocal).toISOString();

    try {
      if (isEditing && existingRound) {
        await updateRound({
          quinielaId,
          roundId: existingRound.id,
          body: {
            title: title.trim(),
            lockDateUtc,
            status: existingRound.status,
          },
        }).unwrap();
      } else {
        await createRound({
          quinielaId,
          body: {
            title: title.trim(),
            lockDateUtc,
            roundOrder: Number(roundOrder) || 1,
          },
        }).unwrap();
      }

      onSuccess?.();
      onClose();
    } catch (err: any) {
      setErrorMessage(
        err?.data?.message || err?.message || 'Error al guardar la ronda de eventos.'
      );
    }
  };

  return (
    <GlisseModal
      open={true}
      onOpenChange={(o) => {
        if (!o) onClose();
      }}
      title={isEditing ? 'Editar Ronda de Eventos' : 'Crear Nueva Ronda'}
      footer={
        <div className="custom-event-modal__actions">
          <button type="button" className="btn btn--secondary" onClick={onClose} disabled={isLoading}>
            Cancelar
          </button>
          <button type="submit" form="round-form" className="btn btn--primary" disabled={isLoading}>
            {isLoading ? 'Guardando...' : isEditing ? 'Actualizar Ronda' : 'Publicar Ronda'}
          </button>
        </div>
      }
    >
      <form id="round-form" onSubmit={handleSubmit} className="custom-event-modal__body">
        {errorMessage && (
          <div className="custom-event-alert custom-event-alert--error" role="alert">
            <AlertCircle size={16} aria-hidden="true" />
            <span>{errorMessage}</span>
          </div>
        )}

        <div className="form-group">
          <label className="form-group__label" htmlFor="round-title">
            Título de la Ronda / Gala *
          </label>
          <input
            id="round-title"
            type="text"
            className="form-group__input"
            placeholder="Ej. Semana 3 - Gran Eliminación, Premios Oscar 2026..."
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            required
            minLength={3}
            maxLength={120}
            autoFocus
          />
        </div>

        <div className="form-group">
          <label className="form-group__label" htmlFor="round-lock-date">
            Fecha y Hora de Cierre (Límite de Pronósticos) *
          </label>
          <input
            id="round-lock-date"
            type="datetime-local"
            className="form-group__input"
            value={lockDateLocal}
            onChange={(e) => setLockDateLocal(e.target.value)}
            required
          />
          <small className="form-group__hint">
            Al llegar esta hora, los pronósticos se bloquean y se revelan las elecciones de los rivales.
          </small>
        </div>

        {!isEditing && (
          <div className="form-group">
            <label className="form-group__label" htmlFor="round-order">
              Número de Orden de la Ronda
            </label>
            <input
              id="round-order"
              type="number"
              min="1"
              max="100"
              className="form-group__input"
              value={roundOrder}
              onChange={(e) => setRoundOrder(Number(e.target.value))}
            />
          </div>
        )}
      </form>
    </GlisseModal>
  );
};

// ─────────────────────────────────────────────────────────────────────────────
// MODAL 2: AGREGAR PREGUNTA A LA RONDA
// ─────────────────────────────────────────────────────────────────────────────

interface AddQuestionModalProps {
  quinielaId: number;
  roundId: number;
  existingQuestionsCount?: number;
  onClose: () => void;
  onSuccess?: () => void;
}

export const AddQuestionModal: React.FC<AddQuestionModalProps> = ({
  quinielaId,
  roundId,
  existingQuestionsCount = 0,
  onClose,
  onSuccess,
}) => {
  const [questionText, setQuestionText] = useState('');
  const [description, setDescription] = useState('');
  const [points, setPoints] = useState<number>(1);
  const [options, setOptions] = useState<CreateEventOptionItem[]>([
    { optionText: '', imageUrl: '', optionOrder: 1 },
    { optionText: '', imageUrl: '', optionOrder: 2 },
  ]);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const [addQuestion, { isLoading }] = useAddEventQuestionMutation();

  const handleAddOption = () => {
    setOptions((prev) => [
      ...prev,
      { optionText: '', imageUrl: '', optionOrder: prev.length + 1 },
    ]);
  };

  const handleRemoveOption = (index: number) => {
    if (options.length <= 2) {
      setErrorMessage('Una pregunta debe tener al menos 2 opciones de respuesta.');
      return;
    }
    setOptions((prev) =>
      prev
        .filter((_, i) => i !== index)
        .map((opt, i) => ({ ...opt, optionOrder: i + 1 }))
    );
  };

  const handleOptionChange = (
    index: number,
    field: 'optionText' | 'imageUrl',
    value: string
  ) => {
    setOptions((prev) =>
      prev.map((opt, i) => (i === index ? { ...opt, [field]: value } : opt))
    );
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);

    if (!questionText.trim()) {
      setErrorMessage('Escribe el texto de la pregunta.');
      return;
    }

    const validOptions = options.map((opt, idx) => ({
      optionText: opt.optionText.trim(),
      imageUrl: opt.imageUrl?.trim() || null,
      optionOrder: idx + 1,
    }));

    if (validOptions.length < 2) {
      setErrorMessage('Ingresa al menos 2 opciones.');
      return;
    }

    if (validOptions.some((opt) => !opt.optionText)) {
      setErrorMessage('Todas las opciones deben tener un texto con el nombre o respuesta.');
      return;
    }

    try {
      await addQuestion({
        quinielaId,
        roundId,
        body: {
          questionText: questionText.trim(),
          description: description.trim() || null,
          points: Number(points) > 0 ? Number(points) : 1,
          questionType: 'SingleChoice',
          questionOrder: existingQuestionsCount + 1,
          options: validOptions,
        },
      }).unwrap();

      onSuccess?.();
      onClose();
    } catch (err: any) {
      setErrorMessage(
        err?.data?.message || err?.message || 'Error al agregar la pregunta a la ronda.'
      );
    }
  };

  return (
    <GlisseModal
      open={true}
      onOpenChange={(o) => {
        if (!o) onClose();
      }}
      title="Agregar Pregunta a la Ronda"
      footer={
        <div className="custom-event-modal__actions">
          <button type="button" className="btn btn--secondary" onClick={onClose} disabled={isLoading}>
            Cancelar
          </button>
          <button type="submit" form="question-form" className="btn btn--primary" disabled={isLoading}>
            {isLoading ? 'Guardando Pregunta...' : 'Guardar Pregunta'}
          </button>
        </div>
      }
    >
      <form id="question-form" onSubmit={handleSubmit} className="custom-event-modal__body">
        {errorMessage && (
          <div className="custom-event-alert custom-event-alert--error" role="alert">
            <AlertCircle size={16} aria-hidden="true" />
            <span>{errorMessage}</span>
          </div>
        )}

        <div className="form-group">
          <label className="form-group__label" htmlFor="question-text">
            Pregunta *
          </label>
          <input
            id="question-text"
            type="text"
            className="form-group__input"
            placeholder="Ej. ¿Quién es el 3er habitante eliminado? o ¿Quién gana Mejor Actor?"
            value={questionText}
            onChange={(e) => setQuestionText(e.target.value)}
            required
            minLength={3}
            maxLength={250}
            autoFocus
          />
        </div>

        <div className="custom-event-modal__row">
          <div className="form-group">
            <label className="form-group__label" htmlFor="question-desc">
              Detalle / Contexto (Opcional)
            </label>
            <input
              id="question-desc"
              type="text"
              className="form-group__input"
              placeholder="Ej. Según la votación del público en la gala de eliminación"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              maxLength={200}
            />
          </div>

          <div className="form-group">
            <label className="form-group__label" htmlFor="question-points">
              Valor (Puntos) *
            </label>
            <input
              id="question-points"
              type="number"
              min="1"
              max="50"
              className="form-group__input"
              value={points}
              onChange={(e) => setPoints(Number(e.target.value))}
              required
            />
          </div>
        </div>

        {/* Opciones dinámicas */}
        <div className="custom-event-options">
          <div className="custom-event-options__head">
            <span className="form-group__label">Opciones de Respuesta ({options.length}) *</span>
            <button type="button" className="btn btn--secondary btn--sm" onClick={handleAddOption}>
              <Plus size={14} aria-hidden="true" />
              <span>Añadir Opción</span>
            </button>
          </div>

          <div className="custom-event-options__list">
            {options.map((opt, idx) => (
              <div key={idx} className="custom-event-options__row">
                <span className="custom-event-options__num">{String(idx + 1).padStart(2, '0')}</span>

                <input
                  type="text"
                  className="form-group__input custom-event-options__text"
                  placeholder={`Opción ${idx + 1} (ej. Mario Bezares)`}
                  aria-label={`Texto de la opción ${idx + 1}`}
                  value={opt.optionText}
                  onChange={(e) => handleOptionChange(idx, 'optionText', e.target.value)}
                  required
                />

                <div className="custom-event-options__image">
                  <Image size={12} className="custom-event-options__image-icon" aria-hidden="true" />
                  <input
                    type="url"
                    className="form-group__input custom-event-options__image-input"
                    placeholder="URL foto (opcional)"
                    aria-label={`URL de la foto de la opción ${idx + 1}`}
                    value={opt.imageUrl || ''}
                    onChange={(e) => handleOptionChange(idx, 'imageUrl', e.target.value)}
                  />
                </div>

                <button
                  type="button"
                  className="btn btn--secondary btn--sm custom-event-options__remove"
                  onClick={() => handleRemoveOption(idx)}
                  disabled={options.length <= 2}
                  title="Eliminar opción"
                  aria-label={`Eliminar opción ${idx + 1}`}
                >
                  <Trash2 size={16} aria-hidden="true" />
                </button>
              </div>
            ))}
          </div>
        </div>
      </form>
    </GlisseModal>
  );
};

// ─────────────────────────────────────────────────────────────────────────────
// MODAL 3: PANEL DE DICTAMEN RÁPIDO (RESOLVER RONDA Y ASIGNAR PUNTOS)
// ─────────────────────────────────────────────────────────────────────────────

interface ResolveRoundModalProps {
  quinielaId: number;
  round: EventRoundDetailDto;
  onClose: () => void;
  onSuccess?: () => void;
}

export const ResolveRoundModal: React.FC<ResolveRoundModalProps> = ({
  quinielaId,
  round,
  onClose,
  onSuccess,
}) => {
  // Initialize resolutions map with any existing winner options
  const [resolutions, setResolutions] = useState<Record<number, number>>(() => {
    const initial: Record<number, number> = {};
    round.questions.forEach((q) => {
      const winner = q.options.find((opt) => opt.isCorrect === true);
      if (winner) {
        initial[q.id] = winner.id;
      }
    });
    return initial;
  });

  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [resolveRound, { isLoading }] = useResolveEventRoundMutation();

  const handleSelectWinner = (questionId: number, optionId: number) => {
    setResolutions((prev) => ({
      ...prev,
      [questionId]: optionId,
    }));
  };

  const answeredCount = Object.keys(resolutions).length;
  const totalQuestions = round.questions.length;
  const isAllAnswered = totalQuestions > 0 && answeredCount === totalQuestions;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);

    if (totalQuestions === 0) {
      setErrorMessage('Esta ronda no tiene preguntas para calificar.');
      return;
    }

    if (!isAllAnswered) {
      setErrorMessage(
        `Has marcado ganador en ${answeredCount} de ${totalQuestions} preguntas. Por favor selecciona el ganador oficial de cada pregunta.`
      );
      return;
    }

    try {
      const payloadResolutions = Object.entries(resolutions).map(([qId, optId]) => ({
        eventQuestionId: Number(qId),
        winningOptionId: optId,
      }));

      await resolveRound({
        quinielaId,
        roundId: round.id,
        body: {
          resolutions: payloadResolutions,
        },
      }).unwrap();

      onSuccess?.();
      onClose();
    } catch (err: any) {
      setErrorMessage(
        err?.data?.message || err?.message || 'Error al dictaminar los resultados de la ronda.'
      );
    }
  };

  return (
    <GlisseModal
      open={true}
      onOpenChange={(o) => {
        if (!o) onClose();
      }}
      title="Dictaminar Resultados Oficiales"
      footer={
        <div className="custom-event-modal__actions">
          <button type="button" className="btn btn--secondary" onClick={onClose} disabled={isLoading}>
            Cancelar
          </button>
          <button
            type="submit"
            form="resolve-form"
            className="btn btn--primary"
            disabled={isLoading || !isAllAnswered}
          >
            {isLoading ? 'Calificando y asignando puntos...' : 'Finalizar Ronda y Asignar Puntos'}
          </button>
        </div>
      }
    >
      <form id="resolve-form" onSubmit={handleSubmit} className="custom-event-modal__body">
        <div className="custom-event-resolve__summary">
          <span className="telemetry-tag">{round.title}</span>
          <span className="custom-event-resolve__count">
            {answeredCount} de {totalQuestions} resueltas
          </span>
        </div>

        {errorMessage && (
          <div className="custom-event-alert custom-event-alert--error" role="alert">
            <AlertCircle size={16} aria-hidden="true" />
            <span>{errorMessage}</span>
          </div>
        )}

        <p className="custom-event-resolve__hint">
          Haz clic en la opción que resultó ganadora en cada pregunta. Al finalizar, el sistema evaluará automáticamente los aciertos de todos los miembros y sumará los puntos en tiempo real a la tabla general.
        </p>

        <div className="custom-event-resolve__list">
          {round.questions.map((q, qIndex) => {
            const selectedOptionId = resolutions[q.id];
            return (
              <div key={q.id} className="custom-event-resolve__question">
                <div className="custom-event-resolve__question-head">
                  <div>
                    <span className="custom-event-resolve__question-num">
                      PREGUNTA {String(qIndex + 1).padStart(2, '0')}
                    </span>
                    <h4 className="custom-event-resolve__question-title">{q.questionText}</h4>
                    {q.description && (
                      <p className="custom-event-resolve__question-desc">{q.description}</p>
                    )}
                  </div>
                  <span className="telemetry-tag telemetry-tag--arena">
                    +{q.points} pt{q.points > 1 ? 's' : ''}
                  </span>
                </div>

                {/* Fichas de opciones seleccionables con un solo clic */}
                <div className="custom-event-resolve__options">
                  {q.options.map((opt) => {
                    const isWinner = selectedOptionId === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        className={`quick-resolve-chip ${isWinner ? 'quick-resolve-chip--winner' : ''}`}
                        onClick={() => handleSelectWinner(q.id, opt.id)}
                        aria-pressed={isWinner}
                      >
                        {opt.imageUrl ? (
                          <img
                            src={opt.imageUrl}
                            alt={opt.optionText}
                            className="quick-resolve-chip__avatar"
                          />
                        ) : (
                          <span className="quick-resolve-chip__initials" aria-hidden="true">
                            {opt.optionText.slice(0, 2).toUpperCase()}
                          </span>
                        )}

                        <span className="quick-resolve-chip__text">{opt.optionText}</span>

                        {isWinner && (
                          <CheckCircle2 size={16} className="quick-resolve-chip__check" aria-hidden="true" />
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      </form>
    </GlisseModal>
  );
};
