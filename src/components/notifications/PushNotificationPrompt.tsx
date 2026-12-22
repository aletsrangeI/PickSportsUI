import React, { useState } from 'react';
import { Glass } from 'glisse';
import { Bell, Check, Send } from 'lucide-react';
import { usePushNotifications } from '../../hooks/usePushNotifications';
import './PushNotificationPrompt.css';

interface PushNotificationPromptProps {
  /** Si true, se muestra en modo widget integrado (e.g. en Settings o Perfil) */
  inline?: boolean;
}

export const PushNotificationPrompt: React.FC<PushNotificationPromptProps> = ({ inline = false }) => {
  const {
    isSupported,
    permission,
    isSubscribed,
    isLoading,
    error,
    subscribe,
    unsubscribe,
    sendTestNotification,
  } = usePushNotifications();

  const [dismissed, setDismissed] = useState<boolean>(() => {
    return localStorage.getItem('picksports_push_dismissed') === 'true';
  });
  const [testSent, setTestSent] = useState(false);

  if (!isSupported) return null;

  // Si no es modo inline y ya está suscrito o el usuario lo descartó, no mostramos el banner flotante
  if (!inline && (isSubscribed || dismissed || permission === 'denied')) {
    return null;
  }

  const handleDismiss = () => {
    localStorage.setItem('picksports_push_dismissed', 'true');
    setDismissed(true);
  };

  const handleSubscribe = async () => {
    const success = await subscribe();
    if (success) {
      localStorage.removeItem('picksports_push_dismissed');
      setDismissed(false);
    }
  };

  const handleSendTest = async () => {
    setTestSent(false);
    const success = await sendTestNotification();
    if (success) {
      setTestSent(true);
      setTimeout(() => setTestSent(false), 4000);
    }
  };

  // Modo Inline (e.g. configuraciones)
  if (inline) {
    return (
      <div className="push-prompt-inline broadcast-card">
        <div className="push-prompt-inline__header">
          <Bell size={20} className="push-prompt-inline__icon" aria-hidden="true" />
          <div>
            <h3 className="push-prompt-inline__title">Notificaciones Web Push</h3>
            <p className="push-prompt-inline__subtitle">
              Recibe avisos inmediatos en tu dispositivo cuando termine cada partido y se califiquen tus picks.
            </p>
          </div>
        </div>

        {error && <div className="alert alert--error" role="alert">{error}</div>}

        <div className="push-prompt-inline__actions">
          {isSubscribed ? (
            <>
              <span className="badge badge--primary">
                <Check size={12} aria-hidden="true" />
                Notificaciones activadas
              </span>
              <button
                type="button"
                className="btn btn--secondary btn--sm"
                onClick={handleSendTest}
                disabled={isLoading}
              >
                {testSent ? (
                  <>
                    <Check size={14} aria-hidden="true" />
                    ¡Notificación enviada!
                  </>
                ) : (
                  <>
                    <Send size={14} aria-hidden="true" />
                    Probar notificación
                  </>
                )}
              </button>
              <button
                type="button"
                className="btn btn--ghost btn--sm push-prompt-inline__disable"
                onClick={unsubscribe}
                disabled={isLoading}
              >
                Desactivar
              </button>
            </>
          ) : (
            <button
              type="button"
              className="btn btn--primary"
              onClick={handleSubscribe}
              disabled={isLoading || permission === 'denied'}
            >
              {isLoading ? 'Activando...' : 'Activar Notificaciones'}
            </button>
          )}
        </div>
      </div>
    );
  }

  // Modo Banner (superior)
  return (
    <aside className="push-prompt-banner" aria-label="Notificaciones Push">
      <Glass variant="regular" className="push-prompt-banner__glass">
        <div className="push-prompt-banner__content">
          <Bell size={20} className="push-prompt-banner__icon" aria-hidden="true" />
          <div className="push-prompt-banner__text">
            <strong className="push-prompt-banner__title">¡No te pierdas los marcadores en vivo!</strong>
            <span className="push-prompt-banner__desc">
              Activa las notificaciones Web Push y recibe al instante en tu iPhone, Android o PC si acertaste o fallaste tu pick con el marcador oficial.
            </span>
            {error && <span className="push-prompt-banner__error">{error}</span>}
          </div>
        </div>

        <div className="push-prompt-banner__actions">
          <button
            type="button"
            className="btn btn--primary push-prompt-banner__activate"
            onClick={handleSubscribe}
            disabled={isLoading}
          >
            {isLoading ? 'Activando...' : 'Activar en 1 clic'}
          </button>
          <button type="button" className="btn btn--ghost" onClick={handleDismiss}>
            Más tarde
          </button>
        </div>
      </Glass>
    </aside>
  );
};
