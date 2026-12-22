import React, { useState } from 'react';
import { AlertCircle, CheckCircle2, Loader2, Save } from 'lucide-react';
import { useUpdateDuelCupMutation } from '../../services/api';
import type { HallOfFameEntryDto } from '../../types';
import './CupEditor.css';

export const CUP_NAME_MAX = 60;
export const PUNISHMENT_MAX = 200;

interface CupEditorProps {
  entry?: HallOfFameEntryDto;
  idKey?: string | number;
  initialCupName?: string | null;
  initialPunishmentText?: string | null;
  heading?: string;
  placeholder?: string;
  onSave?: (cupName: string, punishmentText: string) => Promise<void>;
}

/** El campeón nombra la copa y el castigo para el resto del grupo. */
export const CupEditor: React.FC<CupEditorProps> = ({
  entry,
  idKey,
  initialCupName,
  initialPunishmentText,
  heading = 'Tu copa, tus reglas',
  placeholder = 'Copa del Campeón',
  onSave,
}) => {
  const [cupName, setCupName] = useState(initialCupName ?? entry?.cupName ?? '');
  const [punishment, setPunishment] = useState(initialPunishmentText ?? entry?.punishmentText ?? '');
  const [status, setStatus] = useState<{ type: 'ok' | 'error'; message: string } | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [updateCup, { isLoading }] = useUpdateDuelCupMutation();
  const editorKey = idKey ?? entry?.quinielaId ?? 'cup';
  const isBusy = isLoading || isSaving;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isBusy) return;
    setStatus(null);
    setIsSaving(true);
    try {
      if (onSave) {
        await onSave(cupName.trim(), punishment.trim());
      } else if (entry) {
        await updateCup({
          quinielaId: entry.quinielaId,
          cupName: cupName.trim(),
          punishmentText: punishment.trim(),
        }).unwrap();
      }
      setStatus({ type: 'ok', message: 'Copa guardada.' });
    } catch (err) {
      const apiErr = err as { data?: { message?: string } };
      setStatus({ type: 'error', message: apiErr?.data?.message || 'No se pudo guardar la copa.' });
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <form className="cup-editor" onSubmit={handleSubmit}>
      <h4 className="cup-editor__heading">{heading}</h4>

      <div className="cup-editor__field form-group">
        <label className="cup-editor__label form-group__label" htmlFor={`cup-name-${editorKey}`}>
          Nombre de la copa
        </label>
        <input
          id={`cup-name-${editorKey}`}
          className="cup-editor__input form-group__input"
          type="text"
          maxLength={CUP_NAME_MAX}
          value={cupName}
          onChange={(e) => setCupName(e.target.value)}
          placeholder={placeholder}
          aria-describedby={`cup-name-counter-${editorKey}`}
        />
        <span className="cup-editor__counter form-group__helper" id={`cup-name-counter-${editorKey}`}>
          {cupName.length}/{CUP_NAME_MAX}
        </span>
      </div>

      <div className="cup-editor__field form-group">
        <label className="cup-editor__label form-group__label" htmlFor={`cup-punish-${editorKey}`}>
          Castigo para el último lugar
        </label>
        <textarea
          id={`cup-punish-${editorKey}`}
          className="cup-editor__input cup-editor__input--area form-group__textarea"
          maxLength={PUNISHMENT_MAX}
          rows={3}
          value={punishment}
          onChange={(e) => setPunishment(e.target.value)}
          placeholder="Invitar los tacos de la próxima reunión"
          aria-describedby={`cup-punish-counter-${editorKey}`}
        />
        <span className="cup-editor__counter form-group__helper" id={`cup-punish-counter-${editorKey}`}>
          {punishment.length}/{PUNISHMENT_MAX}
        </span>
      </div>

      <div className="cup-editor__actions">
        <button type="submit" className="cup-editor__submit btn btn--primary" disabled={isBusy}>
          {isBusy ? (
            <Loader2 size={15} className="cup-editor__spin" aria-hidden="true" />
          ) : (
            <Save size={15} aria-hidden="true" />
          )}
          <span>{isBusy ? 'Guardando...' : 'Guardar copa'}</span>
        </button>
        {status && (
          <span
            className={`cup-editor__status cup-editor__status--${status.type}`}
            role={status.type === 'error' ? 'alert' : 'status'}
          >
            {status.type === 'ok' ? (
              <CheckCircle2 size={14} aria-hidden="true" />
            ) : (
              <AlertCircle size={14} aria-hidden="true" />
            )}
            <span>{status.message}</span>
          </span>
        )}
      </div>
    </form>
  );
};
