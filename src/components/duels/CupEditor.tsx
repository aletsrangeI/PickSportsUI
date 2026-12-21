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

      <div className="cup-editor__field">
        <label className="cup-editor__label" htmlFor={`cup-name-${editorKey}`}>
          Nombre de la copa
        </label>
        <input
          id={`cup-name-${editorKey}`}
          className="cup-editor__input"
          type="text"
          maxLength={CUP_NAME_MAX}
          value={cupName}
          onChange={(e) => setCupName(e.target.value)}
          placeholder={placeholder}
        />
        <span className="cup-editor__counter">
          {cupName.length}/{CUP_NAME_MAX}
        </span>
      </div>

      <div className="cup-editor__field">
        <label className="cup-editor__label" htmlFor={`cup-punish-${editorKey}`}>
          Castigo para el último lugar
        </label>
        <textarea
          id={`cup-punish-${editorKey}`}
          className="cup-editor__input cup-editor__input--area"
          maxLength={PUNISHMENT_MAX}
          rows={3}
          value={punishment}
          onChange={(e) => setPunishment(e.target.value)}
          placeholder="Invitar los tacos de la próxima reunión"
        />
        <span className="cup-editor__counter">
          {punishment.length}/{PUNISHMENT_MAX}
        </span>
      </div>

      <div className="cup-editor__actions">
        <button type="submit" className="cup-editor__submit" disabled={isBusy}>
          {isBusy ? <Loader2 size={15} className="cup-editor__spin" /> : <Save size={15} />}
          <span>{isBusy ? 'Guardando...' : 'Guardar copa'}</span>
        </button>
        {status && (
          <span className={`cup-editor__status cup-editor__status--${status.type}`} role="status">
            {status.type === 'ok' ? <CheckCircle2 size={14} /> : <AlertCircle size={14} />}
            <span>{status.message}</span>
          </span>
        )}
      </div>
    </form>
  );
};
