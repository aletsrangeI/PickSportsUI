import React from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useSelector } from 'react-redux';
import { TabBar } from 'glisse';
import { Calendar, Trophy, Newspaper, User } from 'lucide-react';
import type { RootState } from '../../store';
import { UserAvatar } from '../common/UserAvatar';
import { useUnreadBulletin } from './useUnreadBulletin';
import './BottomNav.css';

export const BottomNav: React.FC = () => {
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const user = useSelector((state: RootState) => state.auth.user);
  const hasUnreadBulletin = useUnreadBulletin();
  const userInitial = (user?.displayName || user?.username || 'U').charAt(0).toUpperCase();

  const activeTab =
    pathname === '/'
      ? '/'
      : pathname.startsWith('/standings')
        ? '/standings'
        : pathname.startsWith('/bulletin')
          ? '/bulletin'
          : pathname.startsWith('/settings')
            ? '/settings'
            : null;

  const items = [
    {
      value: '/',
      label: 'Picks',
      icon: <Calendar size={20} strokeWidth={1.75} />,
    },
    {
      value: '/standings',
      label: 'Posiciones',
      icon: <Trophy size={20} strokeWidth={1.75} />,
    },
    {
      value: '/bulletin',
      label: 'Boletín',
      icon: (
        <span className="bottom-nav__icon-wrap">
          <Newspaper size={20} strokeWidth={1.75} />
          {hasUnreadBulletin && <span className="bottom-nav__unread-dot" aria-label="Nueva edición" />}
        </span>
      ),
    },
    {
      value: '/settings',
      label: 'Perfil',
      icon: user ? (
        <UserAvatar
          src={user.avatarUrl}
          alt={user.displayName || user.username || 'Perfil'}
          size="xs"
          fallbackText={userInitial}
        />
      ) : (
        <User size={20} strokeWidth={1.75} />
      ),
    },
  ];

  return (
    <nav className="bottom-nav" aria-label="Navegación principal">
      <TabBar
        className="bottom-nav__tabs"
        items={items}
        value={activeTab}
        onValueChange={(path) => navigate(path)}
      />
    </nav>
  );
};
