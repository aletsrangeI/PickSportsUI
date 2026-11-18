import React, { useId, useRef } from 'react';
import {
  AlarmClock,
  AlertCircle,
  Bell,
  CalendarCheck,
  CheckCheck,
  Clapperboard,
  Inbox,
  Loader2,
  Megaphone,
  Trophy,
  Users,
  X,
  Zap,
  type LucideIcon,
} from 'lucide-react';
import type { NotificationInboxDayGroup } from '../../hooks/useNotificationInbox';
import type { NotificationInboxItemDto } from '../../types';
import { parseUtcDate } from '../../utils/dateUtils';
import './NotificationInbox.css';

interface CategoryIconMeta {
  icon: LucideIcon;
  modifier: string;
}

const CATEGORY_ICONS: Record<string, CategoryIconMeta> = {
  DEADLINE: { icon: AlarmClock, modifier: 'deadline' },
  WEEK_OPEN: { icon: CalendarCheck, modifier: 'week_open' },
  STANDINGS: { icon: Trophy, modifier: 'standings' },
  ROUNDUP: { icon: Clapperboard, modifier: 'roundup' },
  RESULT: { icon: Zap, modifier: 'result' },
  SOCIAL: { icon: Users, modifier: 'social' },
};

const DEFAULT_CATEGORY_ICON: CategoryIconMeta = { icon: Megaphone, modifier: 'default' };

const formatInboxTime = (createdUtc: string): string => {
  const created = parseUtcDate(createdUtc);
  return created ? created.toLocaleTimeString('es-MX', { hour: '2-digit', minute: '2-digit' }) : '';
};

export interface NotificationInboxPanelProps {
  ref?: React.Ref<HTMLDialogElement>;
  groups: NotificationInboxDayGroup[];
  unreadCount: number;
  isLoading: boolean;
  isFetching: boolean;
  isMarkingAll: boolean;
  errorMessage: string | null;
  actionError: string | null;
  onMarkAllRead: () => void;
  onOpenItem: (item: NotificationInboxItemDto) => void;
}

export const NotificationInboxPanel: React.FC<NotificationInboxPanelProps> = ({
  ref,
  groups,
  unreadCount,
  isLoading,
  isFetching,
  isMarkingAll,
  errorMessage,
  actionError,
  onMarkAllRead,
  onOpenItem,
}) => {
  const innerRef = useRef<HTMLDialogElement>(null);
  const titleId = useId();

  // React 19: la prop ref llega directa, sin forwardRef.
  const setRefs = (node: HTMLDialogElement | null) => {
    innerRef.current = node;
    if (typeof ref === 'function') ref(node);
    else if (ref) (ref as React.RefObject<HTMLDialogElement | null>).current = node;
  };

  const handleClose = () => innerRef.current?.close();

  const hasContent = groups.length > 0;

  return (
    <dialog
      ref={setRefs}
      className="modal notification-inbox"
      aria-labelledby={titleId}
      onClick={(e) => {
        // Clic en el backdrop (target == dialog) cierra el panel.
        if (e.target === innerRef.current) handleClose();
      }}
    >
      <div className="modal__handle" />
      <div className="modal__header notification-inbox__header">
        <div className="notification-inbox__heading">
          <Bell size={18} className="text-primary" />
          <h2 className="modal__title" id={titleId}>
            Notificaciones
          </h2>
          {isFetching && !isLoading && (
            <Loader2 size={14} className="spin notification-inbox__refresh-icon" aria-hidden="true" />
          )}
          {unreadCount > 0 && (
            <span className="notification-inbox__count-badge">
              {unreadCount > 99 ? '99+' : unreadCount}
            </span>
          )}
        </div>
        <div className="notification-inbox__header-actions">
          <button
            type="button"
            className="notification-inbox__mark-all"
            onClick={onMarkAllRead}
            disabled={isMarkingAll || unreadCount === 0}
          >
            {isMarkingAll ? (
              <Loader2 size={14} className="spin" aria-hidden="true" />
            ) : (
              <CheckCheck size={14} />
            )}
            <span>Marcar todo como leído</span>
          </button>
          <button
            type="button"
            className="modal__close"
            onClick={handleClose}
            aria-label="Cerrar bandeja"
            title="Cerrar"
          >
            <X size={20} />
          </button>
        </div>
      </div>

      <div className="modal__body notification-inbox__body">
        {errorMessage && (
          <div className="alert alert--error" role="alert">
            <AlertCircle size={18} />
            <span>{errorMessage}</span>
          </div>
        )}
        {actionError && (
          <div className="alert alert--error" role="alert">
            <AlertCircle size={18} />
            <span>{actionError}</span>
          </div>
        )}

        {isLoading ? (
          <p className="notification-inbox__state">
            <Loader2 size={18} className="spin" aria-hidden="true" />
            <span>Cargando notificaciones...</span>
          </p>
        ) : !hasContent ? (
          <div className="notification-inbox__empty">
            <Inbox size={32} aria-hidden="true" />
            <p className="notification-inbox__empty-title">No tienes notificaciones</p>
            <p className="notification-inbox__empty-subtitle">
              Aquí aparece todo lo de tus quinielas, aunque esté silenciado.
            </p>
          </div>
        ) : (
          groups.map((group) => (
            <section key={group.key} className="notification-inbox__day">
              <h3 className="notification-inbox__day-label">{group.label}</h3>
              <ul className="notification-inbox__list">
                {group.items.map((item) => {
                  const meta = CATEGORY_ICONS[item.category] ?? DEFAULT_CATEGORY_ICON;
                  const CategoryIcon = meta.icon;
                  return (
                    <li key={item.id}>
                      <button
                        type="button"
                        className={`notification-inbox__item ${
                          item.isRead ? '' : 'notification-inbox__item--unread'
                        }`}
                        onClick={() => onOpenItem(item)}
                        title={item.url ? 'Abrir' : undefined}
                      >
                        <span
                          className={`notification-inbox__item-icon notification-inbox__item-icon--${meta.modifier}`}
                          aria-hidden="true"
                        >
                          <CategoryIcon size={16} />
                        </span>
                        <span className="notification-inbox__item-content">
                          <span className="notification-inbox__item-title">{item.title}</span>
                          <span className="notification-inbox__item-message">{item.message}</span>
                          <span className="notification-inbox__item-time">
                            {formatInboxTime(item.createdUtc)}
                          </span>
                        </span>
                        {!item.isRead && (
                          <span className="notification-inbox__item-dot" aria-label="No leída" />
                        )}
                      </button>
                    </li>
                  );
                })}
              </ul>
            </section>
          ))
        )}
      </div>
    </dialog>
  );
};
