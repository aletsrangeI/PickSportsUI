import { useState } from 'react';
import { useSelector } from 'react-redux';
import { useNavigate } from 'react-router-dom';
import type { RootState } from '../store';
import {
  useGetNotificationInboxQuery,
  useMarkAllNotificationsReadMutation,
  useMarkNotificationReadMutation,
} from '../services/api';
import type { NotificationInboxItemDto } from '../types';
import { parseUtcDate } from '../utils/dateUtils';

/** Intervalo de sondeo de no leídas (60 s) mientras hay sesión activa. */
const UNREAD_POLLING_INTERVAL_MS = 60_000;

/** Página de bandeja que se solicita por defecto. */
const INBOX_PAGE_SIZE = 30;

export interface NotificationInboxDayGroup {
  key: string;
  label: string;
  items: NotificationInboxItemDto[];
}

/** Agrupa los ítems por día calendario local: Hoy / Ayer / fecha larga. */
const groupInboxByDay = (items: NotificationInboxItemDto[]): NotificationInboxDayGroup[] => {
  const now = new Date();
  const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const startOfYesterday = new Date(startOfToday);
  startOfYesterday.setDate(startOfYesterday.getDate() - 1);

  const groups: NotificationInboxDayGroup[] = [];
  const byKey = new Map<string, NotificationInboxDayGroup>();

  for (const item of items) {
    const created = parseUtcDate(item.createdUtc) ?? new Date();
    const time = created.getTime();
    let key: string;
    let label: string;
    if (time >= startOfToday.getTime()) {
      key = 'today';
      label = 'Hoy';
    } else if (time >= startOfYesterday.getTime()) {
      key = 'yesterday';
      label = 'Ayer';
    } else {
      key = `${created.getFullYear()}-${created.getMonth()}-${created.getDate()}`;
      label = created.toLocaleDateString('es-MX', { weekday: 'long', day: 'numeric', month: 'long' });
    }

    let group = byKey.get(key);
    if (!group) {
      group = { key, label, items: [] };
      byKey.set(key, group);
      groups.push(group);
    }
    group.items.push(item);
  }

  return groups;
};

const extractErrorMessage = (err: unknown, fallback: string): string => {
  const e = err as { data?: { message?: string }; message?: string } | undefined;
  return e?.data?.message || e?.message || fallback;
};

export interface UseNotificationInboxReturn {
  items: NotificationInboxItemDto[];
  groups: NotificationInboxDayGroup[];
  unreadCount: number;
  isLoading: boolean;
  isFetching: boolean;
  isError: boolean;
  errorMessage: string | null;
  actionError: string | null;
  isMarkingAll: boolean;
  refetch: () => void;
  /** Marca todas las notificaciones como leídas. */
  markAllRead: () => void;
  /** Marca el ítem como leído (si no lo está) y navega a su url. */
  openItem: (item: NotificationInboxItemDto) => void;
}

export const useNotificationInbox = (): UseNotificationInboxReturn => {
  const isAuthenticated = useSelector((state: RootState) => state.auth.isAuthenticated);
  const navigate = useNavigate();

  const {
    data: response,
    isLoading,
    isFetching,
    isError,
    refetch,
  } = useGetNotificationInboxQuery({ take: INBOX_PAGE_SIZE }, {
    // Solo con sesión activa; el badge de no leídas se refresca cada 60 s.
    skip: !isAuthenticated,
    pollingInterval: UNREAD_POLLING_INTERVAL_MS,
    refetchOnFocus: true,
    refetchOnReconnect: true,
  });

  const inbox = response?.data ?? null;
  const items = inbox?.items ?? [];
  const groups = groupInboxByDay(items);
  const unreadCount = inbox?.unreadCount ?? 0;

  const [markAllReadMutation, { isLoading: isMarkingAll }] = useMarkAllNotificationsReadMutation();
  const [markReadMutation] = useMarkNotificationReadMutation();
  const [actionError, setActionError] = useState<string | null>(null);

  const markAllRead = () => {
    setActionError(null);
    void markAllReadMutation()
      .unwrap()
      .catch((err) => {
        setActionError(extractErrorMessage(err, 'No se pudieron marcar las notificaciones como leídas.'));
      });
  };

  const openItem = (item: NotificationInboxItemDto) => {
    if (!item.isRead) {
      // Fire-and-forget: la bandeja se refresca sola vía invalidación del tag NotificationInbox.
      void markReadMutation(item.id).unwrap().catch(() => undefined);
    }
    const url = item.url;
    if (url && url.startsWith('/')) {
      navigate(url);
    }
  };

  return {
    items,
    groups,
    unreadCount,
    isLoading,
    isFetching,
    isError,
    errorMessage: isError ? 'No se pudo cargar la bandeja de notificaciones.' : null,
    actionError,
    isMarkingAll,
    refetch: () => void refetch(),
    markAllRead,
    openItem,
  };
};
