import React, { useId, useState } from 'react';
import { AlertCircle } from 'lucide-react';
import { useStartNextSeasonMutation } from '../../services/api';
import type { Quiniela } from '../../types';
import { GlisseModal } from '../common/GlisseModal';
import './NextSeasonDialog.css';

const SUCCESS_MESSAGE = 'Nueva temporada creada exitosamente.';

interface NextSeasonDialogProps {
  quiniela: Quiniela;
  onClose: () => void;
  onCreated: (newQuiniela: Quiniela) => void | Promise<void>;
}

export const NextSeasonDialog: React.FC<NextSeasonDialogProps> = ({
  quiniela,
  onClose,
  onCreated,
}) => {
  const formId = useId();
  const nameId = useId();
  const gamificationId = useId();
  const gamificationHelpId = useId();
  const [open, setOpen] = useState(true);
  const [name, setName] = useState(quiniela.name);
  const [gamificationEnabled, setGamificationEnabled] = useState(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [warningMessage, setWarningMessage] = useState<string | null>(null);
  const [createdQuiniela, setCreatedQuiniela] = useState<Quiniela | null>(null);
  const [startNextSeason, { isLoading }] = useStartNextSeasonMutation();

  const isCreated = createdQuiniela !== null;

  // La quiniela ya existe: el único cierre posible es avisar a onCreated.
  const handleAcknowledge = () => {
    if (createdQuiniela) void onCreated(createdQuiniela);
  };

  const handleCancel = () => {
    setOpen(false);
    onClose();
  };

  // Escape, clic fuera o botón de cierre del modal.
  const handleOpenChange = (next: boolean) => {
    if (next) return;
    if (isCreated) {
      handleAcknowledge();
      return;
    }
    if (!isLoading) handleCancel();
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (createdQuiniela || isLoading) return;
    setErrorMessage(null);
    setWarningMessage(null);

    try {
      const result = await startNextSeason({
        quinielaId: quiniela.id,
        request: { name: name.trim() || undefined, gamificationEnabled },
      }).unwrap();

      if (result.isSuccess && result.data) {
        if (result.message && result.message !== SUCCESS_MESSAGE) {
          // La quiniela se creó pero el sorteo de duelos falló: se avisa antes de cerrar.
          setCreatedQuiniela(result.data);
          setWarningMessage(result.message);
        } else {
          await onCreated(result.data);
        }
      } else {
        setErrorMessage(result.message || 'No se pudo crear la nueva temporada.');
      }
    } catch (err) {
      const apiMessage = (err as { data?: { message?: string } })?.data?.message;
      setErrorMessage(apiMessage || 'Error de conexión al crear la nueva temporada.');
    }
  };

  return (
    <GlisseModal
      open={open}
      onOpenChange={handleOpenChange}
      title="Nueva temporada"
      className="next-season-dialog"
      footer={
        isCreated ? (
          <button type="button" className="btn btn--primary" onClick={handleAcknowledge}>
            Entendido
          </button>
        ) : (
          <>
            <button type="button" className="btn btn--secondary" onClick={handleCancel} disabled={isLoading}>
              Cancelar
            </button>
            <button
              type="submit"
              form={formId}
              className="btn btn--primary"
              disabled={isLoading || !name.trim()}
            >
              {isLoading ? 'Creando...' : 'Crear'}
            </button>
          </>
        )
      }
    >
      <form id={formId} onSubmit={handleSubmit} className="next-season-dialog__form">
        <p className="next-season-dialog__text">
          Se creará una quiniela nueva para la siguiente temporada con los mismos miembros,
          roles y configuración, y todos los acumulados en cero. La quiniela actual pasará a{' '}
          <strong>Históricas</strong> y quedará de solo lectura.
        </p>

        {errorMessage && (
          <div className="alert alert--error" role="alert">
            <AlertCircle size={18} />
            <span>{errorMessage}</span>
          </div>
        )}

        {warningMessage && (
          <div className="alert next-season-dialog__warning" role="alert">
            <AlertCircle size={18} />
            <span>{warningMessage}</span>
          </div>
        )}

        <div className="form-group">
          <label className="form-group__label" htmlFor={nameId}>
            Nombre de la nueva quiniela
          </label>
          <input
            id={nameId}
            type="text"
            className="form-group__input"
            value={name}
            onChange={(e) => setName(e.target.value)}
            maxLength={100}
            autoFocus
            disabled={isLoading || isCreated}
          />
        </div>

        <label className="next-season-dialog__toggle" htmlFor={gamificationId}>
          <input
            id={gamificationId}
            type="checkbox"
            className="next-season-dialog__checkbox"
            checked={gamificationEnabled}
            onChange={(e) => setGamificationEnabled(e.target.checked)}
            disabled={isLoading || isCreated}
            aria-describedby={gamificationHelpId}
          />
          <span className="next-season-dialog__toggle-text">
            <span className="next-season-dialog__toggle-label">Activar trofeos y duelos</span>
            <span className="next-season-dialog__help" id={gamificationHelpId}>
              Se sortea un calendario de duelos con los miembros actuales. Puedes volver a sortearlo antes del
              primer duelo.
            </span>
          </span>
        </label>
      </form>
    </GlisseModal>
  );
};
