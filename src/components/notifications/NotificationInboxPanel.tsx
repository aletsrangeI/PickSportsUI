import React from 'react';
import {
  AlarmClock,
  AlertCircle,
  CalendarCheck,
  CheckCheck,
  Clapperboard,
  Inbox,
  Loader2,
  Megaphone,
  Trophy,
  Users,
  Zap,
  type LucideIcon,
} from 'lucide-react';
import type { NotificationInboxDayGroup } from '../../hooks/useNotificationInbox';
import type { NotificationInboxItemDto } from '../../types';
import { parseUtcDate } from '../../utils/dateUtils';
import { GlisseModal } from '../common/GlisseModal';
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
  open: boolean;
  onOpenChange: (open: boolean) => void;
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
  open,
  onOpenChange,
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
  const hasContent = groups.length > 0;

  const title = (
    <span className="notification-inbox__heading">
      Notificaciones
      {isFetching && !isLoading && (
        <Loader2 size={14} className="notification-inbox__spinner" aria-hidden="true" />
      )}
      {unreadCount > 0 && (
        <span className="notification-inbox__count-badge">{unreadCount > 99 ? '99+' : unreadCount}</span>
      )}
    </span>
  );

  return (
    <GlisseModal open={open} onOpenChange={onOpenChange} title={title} className="notification-inbox">
      <div className="notification-inbox__body">
        <div className="notification-inbox__toolbar">
          <button
            type="button"
            className="btn btn--ghost notification-inbox__mark-all"
            onClick={onMarkAllRead}
            disabled={isMarkingAll || unreadCount === 0}
          >
            {isMarkingAll ? (
              <Loader2 size={14} className="notification-inbox__spinner" aria-hidden="true" />
            ) : (
              <CheckCheck size={14} />
            )}
            <span>Marcar todo como leído</span>
          </button>
        </div>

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
            <Loader2 size={18} className="notification-inbox__spinner" aria-hidden="true" />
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
                        <CategoryIcon
                          size={18}
                          className={`notification-inbox__item-icon notification-inbox__item-icon--${meta.modifier}`}
                          aria-hidden="true"
                        />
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
    </GlisseModal>
  );
};
