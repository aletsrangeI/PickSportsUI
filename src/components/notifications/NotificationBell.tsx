import React, { useState } from 'react';
import { Bell } from 'lucide-react';
import { useNotificationInbox } from '../../hooks/useNotificationInbox';
import type { NotificationInboxItemDto } from '../../types';
import { NotificationInboxPanel } from './NotificationInboxPanel';
import './NotificationInbox.css';

export const NotificationBell: React.FC = () => {
  const [isOpen, setIsOpen] = useState(false);
  const inbox = useNotificationInbox();

  const handleOpen = () => {
    // Refresca la bandeja al abrirla para no mostrar datos de hace 60 s.
    inbox.refetch();
    setIsOpen(true);
  };

  const handleOpenItem = (item: NotificationInboxItemDto) => {
    inbox.openItem(item);
    setIsOpen(false);
  };

  const unreadLabel = inbox.unreadCount > 99 ? '99+' : String(inbox.unreadCount);

  return (
    <>
      <button
        type="button"
        className="notification-bell"
        onClick={handleOpen}
        aria-label={
          inbox.unreadCount > 0
            ? `Bandeja de notificaciones, ${unreadLabel} sin leer`
            : 'Bandeja de notificaciones'
        }
        title="Bandeja de notificaciones"
      >
        <Bell size={18} />
        {inbox.unreadCount > 0 && (
          <span className="notification-bell__badge" aria-hidden="true">
            {unreadLabel}
          </span>
        )}
      </button>

      <NotificationInboxPanel
        open={isOpen}
        onOpenChange={setIsOpen}
        groups={inbox.groups}
        unreadCount={inbox.unreadCount}
        isLoading={inbox.isLoading}
        isFetching={inbox.isFetching}
        isMarkingAll={inbox.isMarkingAll}
        errorMessage={inbox.errorMessage}
        actionError={inbox.actionError}
        onMarkAllRead={inbox.markAllRead}
        onOpenItem={handleOpenItem}
      />
    </>
  );
};
