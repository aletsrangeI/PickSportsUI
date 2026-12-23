import React from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuBadge,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarSeparator,
  SidebarTrigger,
  SegmentedControl,
  useSidebar,
} from 'glisse';
import {
  Activity,
  Award,
  Calendar,
  CalendarDays,
  CalendarRange,
  FileSpreadsheet,
  LogOut,
  Moon,
  Newspaper,
  Share2,
  Sun,
  Swords,
  Trophy,
} from 'lucide-react';
import type { RootState } from '../../store';
import { logout } from '../../store/authSlice';
import { api, useGetLiguillaOverviewQuery, useGetQuinielasQuery } from '../../services/api';
import { useTheme, type ThemeMode } from '../../hooks/useTheme';
import { QuinielaSelector } from '../quiniela/QuinielaSelector';
import { UserAvatar } from '../common/UserAvatar';
import { useUnreadBulletin } from './useUnreadBulletin';
import './DesktopSidebar.css';

interface DesktopSidebarProps {
  onCreateClick: () => void;
  onJoinClick: () => void;
}

const isPathActive = (pathname: string, to: string, end = false): boolean =>
  end ? pathname === to : pathname === to || pathname.startsWith(`${to}/`);

export const DesktopSidebar: React.FC<DesktopSidebarProps> = ({ onCreateClick, onJoinClick }) => {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const { state } = useSidebar();
  const { theme, setTheme, toggleTheme } = useTheme();
  const hasUnreadBulletin = useUnreadBulletin();

  const { user, isAuthenticated } = useSelector((s: RootState) => s.auth);
  const activeQuinielaId = useSelector((s: RootState) => s.quiniela.activeQuinielaId);
  const { data: quinielasResponse } = useGetQuinielasQuery(undefined, { skip: !isAuthenticated });
  const quinielas = quinielasResponse?.data || [];
  const activeQuiniela = quinielas.find((q) => q.id === activeQuinielaId) || quinielas[0];
  const resolvedQuinielaId = activeQuiniela?.id;

  const isOwnerOrAdmin =
    user?.role?.toUpperCase() === 'ADMIN' ||
    user?.role?.toUpperCase() === 'OWNER' ||
    activeQuiniela?.userRole === 'OWNER' ||
    activeQuiniela?.userRole === 'ADMIN' ||
    quinielas.some((q) => q.userRole === 'OWNER' || q.userRole === 'ADMIN');
  const isGlobalAdmin = user?.role?.toUpperCase() === 'ADMIN';

  const { data: liguillaResponse } = useGetLiguillaOverviewQuery(resolvedQuinielaId!, {
    skip: !resolvedQuinielaId || activeQuiniela?.quinielaType === 'CustomEvents',
  });
  const liguillaOverview = liguillaResponse?.data;
  const showLiguilla =
    isOwnerOrAdmin || (!!liguillaOverview?.isAvailable && liguillaOverview.status !== 'HIDDEN');

  const isCollapsed = state === 'collapsed';
  const profileLabel = user?.displayName || user?.username || 'Perfil';
  const userInitial = profileLabel.charAt(0).toUpperCase();

  const handleLogout = () => {
    dispatch(logout());
    dispatch(api.util.resetApiState());
    navigate('/login');
  };

  return (
    <Sidebar collapsible="icon" className="desktop-sidebar" aria-label="Navegación principal">
      <SidebarHeader className="desktop-sidebar__header">
        <div className={`desktop-sidebar__brand-row${isCollapsed ? ' desktop-sidebar__brand-row--collapsed' : ''}`}>
          {!isCollapsed && (
            <Link to="/" className="desktop-sidebar__wordmark" aria-label="PickSports, ir a Picks">
              PICKSPORTS
              <span className="desktop-sidebar__wordmark-slash">//</span>
            </Link>
          )}
          <SidebarTrigger aria-label="Contraer o expandir menú" />
        </div>
        {!isCollapsed && (
          <QuinielaSelector onCreateClick={onCreateClick} onJoinClick={onJoinClick} />
        )}
      </SidebarHeader>

      <SidebarContent>
        <SidebarGroup>
          <SidebarGroupContent>
            <SidebarMenu>
              <SidebarMenuItem>
                <SidebarMenuButton
                  isActive={isPathActive(pathname, '/', true)}
                  tooltip="Picks"
                  render={<Link to="/" />}
                >
                  <Calendar size={18} strokeWidth={1.75} />
                  <span>Picks</span>
                </SidebarMenuButton>
              </SidebarMenuItem>
              <SidebarMenuItem>
                <SidebarMenuButton
                  isActive={isPathActive(pathname, '/standings')}
                  tooltip="Posiciones"
                  render={<Link to="/standings" />}
                >
                  <Trophy size={18} strokeWidth={1.75} />
                  <span>Posiciones</span>
                </SidebarMenuButton>
              </SidebarMenuItem>
              <SidebarMenuItem>
                <SidebarMenuButton
                  isActive={isPathActive(pathname, '/bulletin')}
                  tooltip="Boletín"
                  render={<Link to="/bulletin" />}
                >
                  <Newspaper size={18} strokeWidth={1.75} />
                  <span>Boletín</span>
                </SidebarMenuButton>
                {hasUnreadBulletin && (
                  <SidebarMenuBadge aria-label="Nueva edición del Boletín">1</SidebarMenuBadge>
                )}
              </SidebarMenuItem>
              <SidebarMenuItem>
                <SidebarMenuButton
                  isActive={isPathActive(pathname, '/settings')}
                  tooltip="Perfil"
                  render={<Link to="/settings" />}
                >
                  <UserAvatar
                    src={user?.avatarUrl}
                    alt={profileLabel}
                    size="xs"
                    fallbackText={userInitial}
                  />
                  <span>{profileLabel}</span>
                </SidebarMenuButton>
              </SidebarMenuItem>
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>

        <SidebarSeparator />

        <SidebarGroup>
          <SidebarGroupLabel className="desktop-sidebar__group-label">// TORNEO</SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>
              <SidebarMenuItem>
                <SidebarMenuButton
                  isActive={isPathActive(pathname, '/fixtures')}
                  tooltip="Partidos"
                  render={<Link to="/fixtures" />}
                >
                  <CalendarDays size={18} strokeWidth={1.75} />
                  <span>Partidos</span>
                </SidebarMenuButton>
              </SidebarMenuItem>
              {showLiguilla && (
                <SidebarMenuItem>
                  <SidebarMenuButton
                    isActive={isPathActive(pathname, '/liguilla')}
                    tooltip="Liguilla / Pick'em"
                    render={<Link to="/liguilla" />}
                  >
                    <Swords size={18} strokeWidth={1.75} />
                    <span>Liguilla / Pick'em</span>
                  </SidebarMenuButton>
                </SidebarMenuItem>
              )}
              <SidebarMenuItem>
                <SidebarMenuButton
                  isActive={isPathActive(pathname, '/awards')}
                  tooltip="Premios"
                  render={<Link to="/awards" />}
                >
                  <Award size={18} strokeWidth={1.75} />
                  <span>Premios</span>
                </SidebarMenuButton>
              </SidebarMenuItem>
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>

        {isOwnerOrAdmin && (
          <>
            <SidebarSeparator />
            <SidebarGroup>
              <SidebarGroupLabel className="desktop-sidebar__group-label">
                // COMISIONADO
              </SidebarGroupLabel>
              <SidebarGroupContent>
                <SidebarMenu>
                  <SidebarMenuItem>
                    <SidebarMenuButton
                      isActive={isPathActive(pathname, '/share')}
                      tooltip="Compartir"
                      render={<Link to="/share" />}
                    >
                      <Share2 size={18} strokeWidth={1.75} />
                      <span>Compartir</span>
                    </SidebarMenuButton>
                  </SidebarMenuItem>
                  {isGlobalAdmin && (
                    <SidebarMenuItem>
                      <SidebarMenuButton
                        isActive={isPathActive(pathname, '/admin/temporadas')}
                        tooltip="Temporadas"
                        render={<Link to="/admin/temporadas" />}
                      >
                        <CalendarRange size={18} strokeWidth={1.75} />
                        <span>Temporadas</span>
                      </SidebarMenuButton>
                    </SidebarMenuItem>
                  )}
                  {isGlobalAdmin && (
                    <SidebarMenuItem>
                      <SidebarMenuButton
                        isActive={isPathActive(pathname, '/admin/proveedores')}
                        tooltip="Proveedores"
                        render={<Link to="/admin/proveedores" />}
                      >
                        <Activity size={18} strokeWidth={1.75} />
                        <span>Proveedores</span>
                      </SidebarMenuButton>
                    </SidebarMenuItem>
                  )}
                  {isGlobalAdmin && (
                    <SidebarMenuItem>
                      <SidebarMenuButton
                        isActive={isPathActive(pathname, '/admin/migracion')}
                        tooltip="Migración"
                        render={<Link to="/admin/migracion" />}
                      >
                        <FileSpreadsheet size={18} strokeWidth={1.75} />
                        <span>Migración</span>
                      </SidebarMenuButton>
                    </SidebarMenuItem>
                  )}
                </SidebarMenu>
              </SidebarGroupContent>
            </SidebarGroup>
          </>
        )}
      </SidebarContent>

      <SidebarFooter className="desktop-sidebar__footer">
        {isCollapsed ? (
          <button
            type="button"
            className="desktop-sidebar__theme-toggle"
            onClick={toggleTheme}
            aria-label={theme === 'dark' ? 'Cambiar a modo claro' : 'Cambiar a modo oscuro'}
          >
            {theme === 'dark' ? <Moon size={16} /> : <Sun size={16} />}
          </button>
        ) : (
          <SegmentedControl
            size="sm"
            aria-label="Tema de la aplicación"
            items={[
              { value: 'dark', label: <Moon size={14} aria-label="Modo oscuro" /> },
              { value: 'light', label: <Sun size={14} aria-label="Modo claro" /> },
            ]}
            value={theme}
            onValueChange={(v) => setTheme(v as ThemeMode)}
          />
        )}

        <button
          type="button"
          className="desktop-sidebar__logout"
          onClick={handleLogout}
          aria-label="Cerrar sesión"
          title="Cerrar sesión"
        >
          <LogOut size={16} />
          {!isCollapsed && <span>Cerrar sesión</span>}
        </button>
      </SidebarFooter>
    </Sidebar>
  );
};
