import React from 'react';
import { Glass } from 'glisse';
import { ArrowUpCircle, RefreshCw, X } from 'lucide-react';
import './UpdateNotificationBanner.css';

interface UpdateNotificationBannerProps {
  version: string | null;
  onUpdate: () => void;
  onDismiss: () => void;
}

export const UpdateNotificationBanner: React.FC<UpdateNotificationBannerProps> = ({
  version,
  onUpdate,
  onDismiss,
}) => {
  return (
    <aside className="update-banner" aria-label="Notificación de actualización de la aplicación">
      <Glass variant="regular" className="update-banner__pill">
        <ArrowUpCircle size={18} className="update-banner__icon" aria-hidden="true" />
        <div className="update-banner__content">
          <span className="update-banner__title">Nueva versión disponible</span>
          {version && <span className="update-banner__version">v{version}</span>}
        </div>
        <div className="update-banner__actions">
          <button
            type="button"
            className="btn btn--primary btn--sm update-banner__update"
            onClick={onUpdate}
            aria-label="Actualizar ahora"
          >
            <RefreshCw size={14} aria-hidden="true" />
            <span className="update-banner__update-label">Actualizar</span>
          </button>
          <button
            type="button"
            className="btn btn--ghost btn--icon update-banner__dismiss"
            onClick={onDismiss}
            aria-label="Cerrar notificación de actualización"
          >
            <X size={16} />
          </button>
        </div>
      </Glass>
    </aside>
  );
};
