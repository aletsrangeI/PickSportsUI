import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { useSelector } from 'react-redux';
import type { RootState } from './store';
import { AppLayout } from './components/layout/AppLayout';
import { LoginPage } from './pages/Auth/LoginPage';
import { RegisterPage } from './pages/Auth/RegisterPage';
import { DashboardPage } from './pages/Dashboard/DashboardPage';
import { FixturesPage } from './pages/Fixtures/FixturesPage';
import { StandingsPage } from './pages/Standings/StandingsPage';
import { AwardsPage } from './pages/Awards/AwardsPage';
import { CardsPage } from './pages/Cards/CardsPage';
import { WhatsAppPage } from './pages/WhatsApp/WhatsAppPage';
import { BulletinPage } from './pages/Bulletin/BulletinPage';
import { WrappedPage } from './pages/Wrapped/WrappedPage';
import { MigrationPage } from './pages/Admin/MigrationPage';
import { SeasonsAdminPage } from './pages/Admin/SeasonsAdminPage';
import { ProvidersAdminPage } from './pages/Admin/ProvidersAdminPage';
import { SettingsPage } from './pages/Settings/SettingsPage';
import { ActivatePage } from './pages/Auth/ActivatePage';
import { LiguillaPage } from './components/liguilla/LiguillaPage';
import { LiguillaRouteGuard } from './components/liguilla/LiguillaRouteGuard';
import { ServiceWorkerNavigationListener } from './components/common/ServiceWorkerNavigationListener';

import { useGetQuinielasQuery } from './services/api';

const ProtectedRoute: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const isAuthenticated = useSelector((state: RootState) => state.auth.isAuthenticated);
  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }
  return <>{children}</>;
};

const OwnerOrAdminRoute: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user, isAuthenticated } = useSelector((state: RootState) => state.auth);
  const activeQuinielaId = useSelector((state: RootState) => state.quiniela.activeQuinielaId);
  const { data: quinielasResponse, isLoading: isQuinielasLoading, isError: isQuinielasError } =
    useGetQuinielasQuery(undefined, { skip: !isAuthenticated });
  const quinielas = quinielasResponse?.data || [];
  const activeQuiniela = quinielas.find((q) => q.id === activeQuinielaId);

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }

  // Carga inicial de quinielas: no redirigir mientras llegan los datos (ni en recargas de /share o /admin/migracion)
  const isGlobalAdmin =
    user?.role?.toUpperCase() === 'ADMIN' || user?.role?.toUpperCase() === 'OWNER';
  const isInitialQuinielasLoad =
    !isGlobalAdmin && (isQuinielasLoading || (!quinielasResponse && !isQuinielasError));
  if (isInitialQuinielasLoad) {
    return (
      <div style={{ padding: 'var(--space-2xl) 0', textAlign: 'center' }}>
        <p style={{ color: 'var(--text-secondary)' }}>Cargando información de quinielas...</p>
      </div>
    );
  }

  const isOwnerOrAdmin =
    user?.role?.toUpperCase() === 'ADMIN' ||
    user?.role?.toUpperCase() === 'OWNER' ||
    activeQuiniela?.userRole === 'OWNER' ||
    activeQuiniela?.userRole === 'ADMIN' ||
    quinielas.some((q) => q.userRole === 'OWNER' || q.userRole === 'ADMIN');

  if (!isOwnerOrAdmin) {
    return <Navigate to="/" replace />;
  }

  return <>{children}</>;
};

const PublicOnlyRoute: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const isAuthenticated = useSelector((state: RootState) => state.auth.isAuthenticated);
  if (isAuthenticated) {
    return <Navigate to="/" replace />;
  }
  return <>{children}</>;
};

export const App: React.FC = () => {
  return (
    <BrowserRouter>
      <ServiceWorkerNavigationListener />
      <Routes>
        {/* Rutas Públicas */}
        <Route
          path="/login"
          element={
            <PublicOnlyRoute>
              <LoginPage />
            </PublicOnlyRoute>
          }
        />
        <Route
          path="/register"
          element={
            <PublicOnlyRoute>
              <RegisterPage />
            </PublicOnlyRoute>
          }
        />
        <Route path="/activar" element={<ActivatePage />} />
        <Route path="/claim" element={<ActivatePage />} />

        {/* Layout Principal Autenticado */}
        <Route
          path="/"
          element={
            <ProtectedRoute>
              <AppLayout />
            </ProtectedRoute>
          }
        >
          <Route index element={<DashboardPage />} />
          <Route path="standings" element={<StandingsPage />} />
          <Route path="awards" element={<AwardsPage />} />
          <Route path="cards" element={<CardsPage />} />
          <Route path="bulletin" element={<BulletinPage />} />
          <Route
            path="liguilla"
            element={
              <LiguillaRouteGuard>
                <LiguillaPage />
              </LiguillaRouteGuard>
            }
          />
          <Route
            path="share"
            element={
              <OwnerOrAdminRoute>
                <WhatsAppPage />
              </OwnerOrAdminRoute>
            }
          />
          <Route path="settings" element={<SettingsPage />} />
          <Route path="fixtures" element={<FixturesPage />} />
          {/* SPEC-035: la propia página redirige a /settings si el usuario no es ADMIN */}
          <Route path="admin/migracion" element={<MigrationPage />} />
          {/* SPEC-033: la propia página redirige a /settings si el usuario no es ADMIN */}
          <Route path="admin/temporadas" element={<SeasonsAdminPage />} />
          {/* SPEC-035: la propia página redirige a /settings si el usuario no es ADMIN */}
          <Route path="admin/proveedores" element={<ProvidersAdminPage />} />
        </Route>

        {/* SPEC-014 Wrapped: pantalla completa, sin AppLayout (sin BottomNav) */}
        <Route
          path="/wrapped/:quinielaId/:seasonId"
          element={
            <ProtectedRoute>
              <WrappedPage />
            </ProtectedRoute>
          }
        />

        {/* Fallback */}
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  );
};

export default App;
