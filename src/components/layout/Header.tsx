import React from 'react';
import { useSelector } from 'react-redux';
import { Link } from 'react-router-dom';
import { Glass } from 'glisse';
import type { RootState } from '../../store';
import { QuinielaSelector } from '../quiniela/QuinielaSelector';
import { NotificationBell } from '../notifications/NotificationBell';
import './Header.css';

interface HeaderProps {
  onCreateClick: () => void;
  onJoinClick: () => void;
}

const Wordmark: React.FC = () => (
  <Link to="/" className="header__wordmark" aria-label="PickSports, ir a Picks">
    PICKSPORTS<span className="header__wordmark-slash">//</span>
  </Link>
);

/**
 * Autenticado: MobileTopPill flotante (< 768px). En >= 768px lo reemplazan
 * `DesktopSidebar` + `TopTelemetryBar`, por lo que se oculta por CSS.
 * Sin sesión: barra simple con wordmark y enlaces de acceso.
 */
export const Header: React.FC<HeaderProps> = ({ onCreateClick, onJoinClick }) => {
  const isAuthenticated = useSelector((state: RootState) => state.auth.isAuthenticated);

  if (!isAuthenticated) {
    return (
      <header className="header header--guest">
        <Wordmark />
        <div className="header__auth-links">
          <Link to="/login" className="btn btn--outline btn--sm">
            Iniciar Sesión
          </Link>
          <Link to="/register" className="btn btn--primary btn--sm">
            Registrarse
          </Link>
        </div>
      </header>
    );
  }

  return (
    <header className="header header--mobile-pill">
      <Glass variant="regular" className="mobile-top-pill">
        <Wordmark />
        <div className="mobile-top-pill__selector">
          <QuinielaSelector compact onCreateClick={onCreateClick} onJoinClick={onJoinClick} />
        </div>
        <NotificationBell />
      </Glass>
    </header>
  );
};
