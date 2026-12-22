import React, { useState, useId, useRef } from 'react';
import { AlertCircle } from 'lucide-react';
import { useJoinQuinielaMutation, useGetQuinielasQuery } from '../../services/api';
import { useDispatch, useSelector } from 'react-redux';
import { setActiveQuinielaId } from '../../store/quinielaSlice';
import type { RootState } from '../../store';
import { GlisseModal, type GlisseModalHandle } from '../common/GlisseModal';
import './QuinielaSelector.css';

interface JoinQuinielaModalProps {
  onClose: () => void;
  ref?: React.Ref<GlisseModalHandle>;
}

export function JoinQuinielaModal({ onClose, ref }: JoinQuinielaModalProps): React.JSX.Element {
  const formId = useId();
  const wasOpenRef = useRef(false);
  const user = useSelector((state: RootState) => state.auth.user);
  const [inviteCode, setInviteCode] = useState('');
  const [alias, setAlias] = useState(user?.displayName || user?.username || '');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const [joinQuiniela, { isLoading }] = useJoinQuinielaMutation();
  const isAuthenticated = useSelector((state: RootState) => state.auth.isAuthenticated);
  const { refetch: refetchQuinielas } = useGetQuinielasQuery(undefined, { skip: !isAuthenticated });
  const dispatch = useDispatch();

  // `GlisseModal` avisa tanto de cierres del usuario como de `close()` imperativo; solo se
  // notifica una vez por cierre para no entrar en bucle con el `close()` del layout.
  const handleOpenChange = (open: boolean) => {
    const wasOpen = wasOpenRef.current;
    wasOpenRef.current = open;
    if (!open && wasOpen) onClose();
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);

    try {
      const result = await joinQuiniela({
        inviteCode: inviteCode.trim().toUpperCase(),
        alias: alias.trim(),
      }).unwrap();

      if (result.isSuccess && result.data) {
        // Primero refrescar la lista para que la quiniela nueva exista antes de activarla
        if (isAuthenticated) {
          try {
            await refetchQuinielas();
          } catch {
            // Si el refetch falla, la activación igual se hace; la lista se recarga después
          }
        }
        dispatch(setActiveQuinielaId(result.data.quinielaId));
        setInviteCode('');
        onClose();
      } else {
        setErrorMessage(result.message || 'Error al unirse a la quiniela');
      }
    } catch (err) {
      const apiMessage = (err as { data?: { message?: string } })?.data?.message;
      setErrorMessage(apiMessage || 'Error de conexión o código de invitación inválido');
    }
  };

  return (
    <GlisseModal
      ref={ref}
      onOpenChange={handleOpenChange}
      title="Unirse a Quiniela"
      footer={
        <>
          <button type="button" className="btn btn--secondary" onClick={onClose} disabled={isLoading}>
            Cancelar
          </button>
          <button
            type="submit"
            form={formId}
            className="btn btn--primary"
            disabled={isLoading || !inviteCode.trim() || !alias.trim()}
          >
            {isLoading ? 'Uniéndose...' : 'Unirme'}
          </button>
        </>
      }
    >
      <form id={formId} onSubmit={handleSubmit} className="create-quiniela__form">
        {errorMessage && (
          <div className="alert alert--error" role="alert">
            <AlertCircle size={18} />
            <span>{errorMessage}</span>
          </div>
        )}

        <div className="form-group">
          <label className="form-group__label" htmlFor={`${formId}-code`}>
            Código de Invitación *
          </label>
          <input
            id={`${formId}-code`}
            type="text"
            className="form-group__input join-quiniela__code"
            placeholder="Ej. MX-2026-X9"
            value={inviteCode}
            onChange={(e) => setInviteCode(e.target.value.toUpperCase())}
            required
            maxLength={12}
          />
        </div>

        <div className="form-group">
          <label className="form-group__label" htmlFor={`${formId}-alias`}>
            Tu Alias en esta Quiniela *
          </label>
          <input
            id={`${formId}-alias`}
            type="text"
            className="form-group__input"
            placeholder="Ej. Gigi o El Profe"
            value={alias}
            onChange={(e) => setAlias(e.target.value)}
            required
            minLength={2}
            maxLength={50}
          />
          <span className="form-group__helper">
            Este es el nombre visible en la tabla general de posiciones.
          </span>
        </div>
      </form>
    </GlisseModal>
  );
}
