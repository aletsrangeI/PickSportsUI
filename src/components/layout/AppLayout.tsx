import React, { useEffect, useRef, useState } from 'react';
import { Outlet } from 'react-router-dom';
import { SidebarInset, SidebarProvider } from 'glisse';
import { Header } from './Header';
import { BottomNav } from './BottomNav';
import { DesktopSidebar } from './DesktopSidebar';
import { TopTelemetryBar } from './TopTelemetryBar';
import { PageTelemetryProvider, useCurrentPageTelemetry } from './PageTelemetryContext';
import { CreateQuinielaModal } from '../quiniela/CreateQuinielaModal';
import { JoinQuinielaModal } from '../quiniela/JoinQuinielaModal';
import { PushNotificationPrompt } from '../notifications/PushNotificationPrompt';
import { UpdateNotificationBanner } from '../common/UpdateNotificationBanner';
import { ForceUpdateModal } from '../common/ForceUpdateModal';
import type { GlisseModalHandle } from '../common/GlisseModal';
import { AchievementToastHost } from '../achievements/AchievementToastHost';
import { useAppVersionMonitor } from '../../hooks/useAppVersionMonitor';
import { useSelector, useDispatch } from 'react-redux';
import type { RootState } from '../../store';
import { updateUser } from '../../store/authSlice';
import { useGetMeQuery, useGetQuinielasQuery } from '../../services/api';
import { DataSourceCredit } from '../common/DataSourceCredit';

import './AppLayout.css';

const AppMainContainer: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const telemetry = useCurrentPageTelemetry();
  const mainClassName = telemetry?.hideRightRail === true ? 'app-main app-main--wide' : 'app-main';
  return <div className={mainClassName}>{children}</div>;
};

const AppLayoutShell: React.FC = () => {
  const createModalRef = useRef<GlisseModalHandle>(null);
  const joinModalRef = useRef<GlisseModalHandle>(null);
  const dispatch = useDispatch();
  const isAuthenticated = useSelector((state: RootState) => state.auth.isAuthenticated);
  const currentUser = useSelector((state: RootState) => state.auth.user);

  // Sincronizar silenciosamente el perfil del usuario activo (incluyendo avatarUrl)
  const { data: meResponse } = useGetMeQuery(undefined, { skip: !isAuthenticated });

  // Liga de la quiniela activa para el crédito del proveedor de datos
  const activeQuinielaId = useSelector((state: RootState) => state.quiniela.activeQuinielaId);
  const { data: quinielasResponse } = useGetQuinielasQuery(undefined, { skip: !isAuthenticated });
  const quinielas = quinielasResponse?.data ?? [];
  const activeQuiniela = quinielas.find((q) => q.id === activeQuinielaId) || quinielas[0];

  useEffect(() => {
    if (meResponse?.isSuccess && meResponse.data) {
      const serverUser = meResponse.data;
      if (
        !currentUser ||
        currentUser.avatarUrl !== serverUser.avatarUrl ||
        currentUser.displayName !== serverUser.displayName ||
        currentUser.role !== serverUser.role
      ) {
        dispatch(updateUser(serverUser));
      }
    }
  }, [meResponse, currentUser, dispatch]);

  const {
    localVersion,
    serverVersion,
    minSupportedVersion,
    isUpdateAvailable,
    isForceUpdateRequired,
    applyUpdate,
    dismissUpdate,
  } = useAppVersionMonitor();

  const handleOpenCreate = () => {
    createModalRef.current?.showModal();
  };

  const handleCloseCreate = () => {
    createModalRef.current?.close();
  };

  const handleOpenJoin = () => {
    joinModalRef.current?.showModal();
  };

  const handleCloseJoin = () => {
    joinModalRef.current?.close();
  };

  return (
    <>
      {/* Notificación no intrusiva de actualización disponible */}
      {isUpdateAvailable && !isForceUpdateRequired && (
        <UpdateNotificationBanner
          version={serverVersion}
          onUpdate={applyUpdate}
          onDismiss={dismissUpdate}
        />
      )}

      {/* Modal bloqueante si la versión actual es inferior a la requerida por el backend */}
      {isForceUpdateRequired && (
        <ForceUpdateModal
          localVersion={localVersion}
          minSupportedVersion={minSupportedVersion}
          onUpdate={applyUpdate}
        />
      )}

      {isAuthenticated && (
        <DesktopSidebar onCreateClick={handleOpenCreate} onJoinClick={handleOpenJoin} />
      )}

      {/* SidebarInset ya renderiza un <main>: el contenido de página va en un <div> para no anidar landmarks. */}
      <SidebarInset className="app-shell__inset">
        <Header onCreateClick={handleOpenCreate} onJoinClick={handleOpenJoin} />

        {isAuthenticated && <TopTelemetryBar />}
        {isAuthenticated && <PushNotificationPrompt />}
        {isAuthenticated && <AchievementToastHost />}

        <AppMainContainer>
          <Outlet context={{ openCreateModal: handleOpenCreate, openJoinModal: handleOpenJoin }} />
          {isAuthenticated && <DataSourceCredit leagueId={activeQuiniela?.leagueId} />}
        </AppMainContainer>
      </SidebarInset>

      {isAuthenticated && <BottomNav />}

      <CreateQuinielaModal ref={createModalRef} onClose={handleCloseCreate} />
      <JoinQuinielaModal ref={joinModalRef} onClose={handleCloseJoin} />
    </>
  );
};

export const AppLayout: React.FC = () => {
  // SPEC-034 §6.B: Tablet (768-1023px) inicia colapsado en rail de 72px; Desktop (>=1024px) expandido 248px.
  const [sidebarOpen, setSidebarOpen] = useState<boolean>(() =>
    typeof window !== 'undefined' ? window.innerWidth >= 1024 : true
  );

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const mq = window.matchMedia('(min-width: 1024px)');
    const onChange = (e: MediaQueryListEvent) => setSidebarOpen(e.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  return (
    <PageTelemetryProvider>
      <SidebarProvider
        breakpoint={768}
        open={sidebarOpen}
        onOpenChange={setSidebarOpen}
        className="app-layout"
      >
        <AppLayoutShell />
      </SidebarProvider>
    </PageTelemetryProvider>
  );
};
