import React, { useState } from 'react';
import { AlertCircle } from 'lucide-react';
import { useRemoveMemberMutation } from '../../services/api';
import type { QuinielaMember } from '../../types';
import { GlisseModal } from '../common/GlisseModal';

const FALLBACK_ERROR = 'No se pudo eliminar al integrante.';

interface RemoveMemberDialogProps {
  quinielaId: number;
  member: QuinielaMember;
  /** El padre desmonta el diálogo al cerrarse, así que el error no sobrevive a la siguiente apertura. */
  onClose: () => void;
}

export const RemoveMemberDialog: React.FC<RemoveMemberDialogProps> = ({
  quinielaId,
  member,
  onClose,
}) => {
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [removeMember, { isLoading }] = useRemoveMemberMutation();

  // Escape, clic fuera, deslizar o botón de cierre: nada de eso cierra mientras se envía.
  const handleOpenChange = (open: boolean) => {
    if (!open && !isLoading) onClose();
  };

  const handleRemove = async () => {
    setErrorMessage(null);
    try {
      const result = await removeMember({ quinielaId, memberId: member.id }).unwrap();
      if (result.isSuccess) {
        onClose();
      } else {
        setErrorMessage(result.message || FALLBACK_ERROR);
      }
    } catch (err) {
      const apiMessage = (err as { data?: { message?: string } })?.data?.message;
      setErrorMessage(apiMessage || FALLBACK_ERROR);
    }
  };

  return (
    <GlisseModal
      open
      onOpenChange={handleOpenChange}
      dismissible={!isLoading}
      title={<span className="remove-member-dialog__title">¿Eliminar a {member.alias}?</span>}
      footer={
        <>
          <button type="button" className="btn btn--secondary" onClick={onClose} disabled={isLoading}>
            Cancelar
          </button>
          <button type="button" className="btn btn--danger" onClick={handleRemove} disabled={isLoading}>
            Eliminar
          </button>
        </>
      }
    >
      <p className="remove-member-dialog__text">
        No jugará este torneo y dejará de ver la quiniela. No se le avisará a nadie. Puede volver con
        el código de invitación.
      </p>

      {errorMessage && (
        <div className="alert alert--error" role="alert">
          <AlertCircle size={18} aria-hidden="true" />
          <span>{errorMessage}</span>
        </div>
      )}
    </GlisseModal>
  );
};
