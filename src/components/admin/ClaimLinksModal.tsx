import React, { useState } from 'react';
import {
  Share2,
  Copy,
  Check,
  CheckCircle2,
  Clock,
  ExternalLink,
  MessageCircle,
} from 'lucide-react';
import { GlisseModal } from '../common/GlisseModal';
import { useGetClaimLinksQuery } from '../../services/api';
import './ClaimLinksModal.css';

interface ClaimLinksModalProps {
  quinielaId: number;
  quinielaName?: string;
  isOpen: boolean;
  onClose: () => void;
}

/** Mensaje genérico para el grupo de WhatsApp (texto plano, sin emojis). */
const buildCommunityMessage = (origin: string): string =>
  `¡Muchachos! Ya tenemos la app lista para meter los pronósticos de la Jornada 10.\n\nPara activar su cuenta y que se les pasen en automático todos sus puntos y aciertos acumulados, solo entren a este enlace y seleccionen su nombre:\n\n${origin}/activar\n\n¡No olviden meter sus picks antes de que arranquen los partidos!`;

export const ClaimLinksModal: React.FC<ClaimLinksModalProps> = ({
  quinielaId,
  quinielaName,
  isOpen,
  onClose,
}) => {
  const { data: claimResponse, isLoading, isError } = useGetClaimLinksQuery(
    quinielaId,
    { skip: !isOpen || !quinielaId }
  );

  const [copiedId, setCopiedId] = useState<string | null>(null);

  const members = claimResponse?.data || [];
  const pendingMembers = members.filter((m) => !m.isClaimed);
  const claimedMembers = members.filter((m) => m.isClaimed);
  const communityMessage = buildCommunityMessage(window.location.origin);

  const handleCopyLink = async (memberId: number, url?: string) => {
    if (!url) return;
    try {
      await navigator.clipboard.writeText(url);
      setCopiedId(`link-${memberId}`);
      setTimeout(() => setCopiedId(null), 2500);
    } catch {
      // fallback
    }
  };

  const handleCopyMessage = async (memberId: number, message?: string) => {
    if (!message) return;
    try {
      await navigator.clipboard.writeText(message);
      setCopiedId(`msg-${memberId}`);
      setTimeout(() => setCopiedId(null), 2500);
    } catch {
      // fallback
    }
  };

  const handleOpenWhatsApp = (message?: string) => {
    if (!message) return;
    const url = `https://wa.me/?text=${encodeURIComponent(message)}`;
    window.open(url, '_blank', 'noopener,noreferrer');
  };

  return (
    <GlisseModal
      open={isOpen}
      onOpenChange={(o) => {
        if (!o) onClose();
      }}
      title="Invitar / Activar Participantes"
      footer={
        <div className="claim-modal__footer">
          <p className="claim-modal__footer-tip">
            <strong>¿Cómo funciona?</strong> Tu amigo da tap al link desde su celular, escribe su
            correo real y contraseña. Inmediatamente queda logueado con todos sus puntos y premios
            de las Jornadas 1 a 9.
          </p>
          <button type="button" className="btn btn--secondary" onClick={onClose}>
            Cerrar
          </button>
        </div>
      }
    >
      <div className="claim-modal__content">
        <p className="claim-modal__subtitle">
          {quinielaName
            ? `Quiniela: ${quinielaName}`
            : 'Comparte a cada amigo su enlace para ligar sus puntos acumulados.'}
        </p>

        {/* Resumen de estados */}
        <div className="claim-modal__summary-bar">
          <div className="claim-modal__summary-item">
            <span className="claim-modal__summary-num claim-modal__summary-num--pending">
              {pendingMembers.length}
            </span>
            <span className="claim-modal__summary-lbl">Pendientes de activar</span>
          </div>
          <div className="claim-modal__summary-divider" />
          <div className="claim-modal__summary-item">
            <span className="claim-modal__summary-num claim-modal__summary-num--active">
              {claimedMembers.length}
            </span>
            <span className="claim-modal__summary-lbl">Cuentas activas</span>
          </div>
        </div>

        {/* Contenido / Listado */}
        <div className="claim-modal__body">
          {isLoading && (
            <div className="claim-modal__loading" role="status">
              <div className="claim-modal__spinner" />
              <span>Generando enlaces de activación seguros...</span>
            </div>
          )}

          {isError && (
            <div className="alert alert--error" role="alert">
              Error al consultar los enlaces. Asegúrate de ser el administrador de esta quiniela.
            </div>
          )}

          {!isLoading && members.length === 0 && (
            <div className="claim-modal__empty">
              No hay miembros registrados en esta quiniela.
            </div>
          )}

          {/* ENLACE GENÉRICO PARA LA COMUNIDAD / GRUPO */}
          <div className="claim-modal__community-banner">
            <div className="claim-modal__community-header">
              <div className="claim-modal__community-title-row">
                <h4 className="claim-modal__community-title">Enlace único para el grupo de WhatsApp</h4>
                <span className="telemetry-tag telemetry-tag--open">MÁS FÁCIL</span>
              </div>
              <p className="claim-modal__community-desc">
                Pega este mensaje en tu grupo. Cada amigo entrará, seleccionará su nombre de una lista desplegable y activará su cuenta en 1 minuto.
              </p>
            </div>

            <div className="claim-modal__community-box">
              <span className="claim-modal__community-box-label">Mensaje listo para enviar:</span>
              <p className="claim-modal__community-box-text">"{communityMessage}"</p>
            </div>

            <div className="claim-modal__community-actions">
              <button
                type="button"
                className="btn btn--primary claim-card__btn-wa"
                onClick={() => handleOpenWhatsApp(communityMessage)}
              >
                <MessageCircle size={17} aria-hidden="true" />
                <span>Enviar al Grupo de WhatsApp</span>
                <ExternalLink size={13} aria-hidden="true" />
              </button>

              <button
                type="button"
                className="btn btn--secondary"
                onClick={() => handleCopyMessage(99999, communityMessage)}
              >
                {copiedId === 'msg-99999' ? <Check size={16} aria-hidden="true" /> : <Copy size={16} aria-hidden="true" />}
                <span>{copiedId === 'msg-99999' ? '¡Mensaje Copiado!' : 'Copiar Mensaje'}</span>
              </button>

              <button
                type="button"
                className="btn btn--secondary"
                onClick={() => handleCopyLink(99999, `${window.location.origin}/activar`)}
              >
                {copiedId === 'link-99999' ? <Check size={16} aria-hidden="true" /> : <Share2 size={16} aria-hidden="true" />}
                <span>{copiedId === 'link-99999' ? '¡Link Copiado!' : 'Copiar Link'}</span>
              </button>
            </div>
          </div>

          {/* Participantes pendientes de activación individual */}
          {pendingMembers.length > 0 && (
            <div className="claim-modal__section">
              <h4 className="claim-modal__section-title">
                <Clock size={16} aria-hidden="true" />
                Enlaces individuales por persona ({pendingMembers.length})
              </h4>

              <div className="claim-modal__list">
                {pendingMembers.map((m) => {
                  const isLinkCopied = copiedId === `link-${m.memberId}`;
                  const isMsgCopied = copiedId === `msg-${m.memberId}`;

                  return (
                    <div key={m.memberId} className="claim-card claim-card--pending">
                      <div className="claim-card__top">
                        <div className="claim-card__user-info">
                          <span className="claim-card__alias">{m.alias}</span>
                          <span className="claim-card__hits">{m.totalHits} aciertos acumulados</span>
                        </div>
                        <span className="claim-card__badge claim-card__badge--pending">
                          <Clock size={12} aria-hidden="true" /> Pendiente
                        </span>
                      </div>

                      <div className="claim-card__preview">
                        <span className="claim-card__preview-label">Mensaje para WhatsApp:</span>
                        <p className="claim-card__preview-text">
                          "{m.shareMessage || m.claimUrl}"
                        </p>
                      </div>

                      <div className="claim-card__actions">
                        <button
                          type="button"
                          className="btn btn--primary claim-card__btn-wa"
                          onClick={() => handleOpenWhatsApp(m.shareMessage)}
                          title="Abrir WhatsApp para enviar"
                        >
                          <MessageCircle size={16} aria-hidden="true" />
                          <span>WhatsApp</span>
                          <ExternalLink size={12} aria-hidden="true" />
                        </button>

                        <button
                          type="button"
                          className="btn btn--secondary claim-card__btn-action"
                          onClick={() => handleCopyMessage(m.memberId, m.shareMessage)}
                          title="Copiar mensaje con saludo y link"
                        >
                          {isMsgCopied ? <Check size={16} aria-hidden="true" /> : <Copy size={16} aria-hidden="true" />}
                          <span>{isMsgCopied ? '¡Copiado!' : 'Copiar Texto'}</span>
                        </button>

                        <button
                          type="button"
                          className="btn btn--secondary claim-card__btn-action"
                          onClick={() => handleCopyLink(m.memberId, m.claimUrl)}
                          title="Copiar únicamente el enlace"
                        >
                          {isLinkCopied ? <Check size={16} aria-hidden="true" /> : <Share2 size={16} aria-hidden="true" />}
                          <span>{isLinkCopied ? '¡Link Copiado!' : 'Link'}</span>
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* Participantes que ya activaron */}
          {claimedMembers.length > 0 && (
            <div className="claim-modal__section">
              <h4 className="claim-modal__section-title">
                <CheckCircle2 size={16} aria-hidden="true" />
                Cuentas ya activadas ({claimedMembers.length})
              </h4>

              <div className="claim-modal__list">
                {claimedMembers.map((m) => (
                  <div key={m.memberId} className="claim-card claim-card--claimed">
                    <div className="claim-card__top">
                      <div className="claim-card__user-info">
                        <span className="claim-card__alias">{m.alias}</span>
                        <span className="claim-card__email">{m.email}</span>
                      </div>
                      <div className="claim-card__right">
                        <span className="claim-card__hits">{m.totalHits} pts</span>
                        <span className="claim-card__badge claim-card__badge--claimed">
                          <Check size={12} aria-hidden="true" /> Activo
                        </span>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </GlisseModal>
  );
};
export default ClaimLinksModal;
