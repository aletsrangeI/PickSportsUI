import React, { useEffect } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { LogIn, AlertCircle, CheckCircle2, Trophy, ArrowRight } from 'lucide-react';
import { useAuthForm } from '../../hooks/useAuthForm';
import './ActivatePage.css';

export const LoginPage: React.FC = () => {
  const location = useLocation();
  const registeredEmail = (location.state as any)?.email || '';
  const registrationSuccess = (location.state as any)?.message;

  const {
    email,
    setEmail,
    password,
    setPassword,
    errorMessage,
    unclaimedAccount,
    isLoading,
    handleLogin,
  } = useAuthForm(registeredEmail);

  useEffect(() => {
    if (registeredEmail && !email) {
      setEmail(registeredEmail);
    }
  }, [registeredEmail, email, setEmail]);

  return (
    <div className="auth-page">
      <div className="auth-card broadcast-card">
        <div className="auth-card__header">
          <div className="auth-wordmark">
            PICKSPORTS <span className="auth-wordmark__sep">//</span>
          </div>
          <h1 className="auth-card__title">Iniciar Sesión</h1>
          <p className="auth-card__subtitle">
            Ingresa a tu cuenta para gestionar tus quinielas y pronósticos
          </p>
        </div>

        {/* Banner para participantes de la quiniela */}
        <div className="auth-callout">
          <span className="auth-callout__text">¿Participas en la quiniela?</span>
          <Link to="/activar" className="auth-callout__link">
            Activar cuenta <ArrowRight size={14} aria-hidden="true" />
          </Link>
        </div>

        {registrationSuccess && (
          <div className="alert alert--success" role="status">
            <CheckCircle2 size={18} className="auth-alert__icon" aria-hidden="true" />
            <span>{registrationSuccess}</span>
          </div>
        )}

        {unclaimedAccount ? (
          <div className="auth-claim" role="status">
            <div className="auth-claim__title">
              <Trophy size={18} aria-hidden="true" />
              <span>¡Cuenta de {unclaimedAccount.alias} encontrada!</span>
            </div>
            <p className="auth-claim__text">
              Tus aciertos de las jornadas anteriores ya están listos. Solo necesitas activar tu cuenta para definir tu contraseña personal y tu correo.
            </p>
            <Link
              to={`/activar?token=${unclaimedAccount.token}`}
              className="btn btn--primary auth-claim__action"
            >
              <span>Activar mi cuenta ({unclaimedAccount.alias})</span>
            </Link>
          </div>
        ) : errorMessage ? (
          <div className="alert alert--error" role="alert">
            <AlertCircle size={18} className="auth-alert__icon" aria-hidden="true" />
            <span>{errorMessage}</span>
          </div>
        ) : null}

        <form onSubmit={handleLogin}>
          <div className="form-group">
            <label className="form-group__label" htmlFor="login-email">
              Correo Electrónico o Usuario
            </label>
            <input
              id="login-email"
              type="text"
              className="form-group__input"
              placeholder="tu@email.com o usuario"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
          </div>

          <div className="form-group">
            <label className="form-group__label" htmlFor="login-password">
              Contraseña
            </label>
            <input
              id="login-password"
              type="password"
              className="form-group__input"
              placeholder="••••••••"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />
          </div>

          <button type="submit" className="btn btn--primary auth-card__submit" disabled={isLoading}>
            <LogIn size={18} aria-hidden="true" />
            <span>{isLoading ? 'Iniciando sesión...' : 'Entrar a PickSports'}</span>
          </button>
        </form>

        <div className="auth-card__footer">
          ¿No tienes una cuenta?{' '}
          <Link to="/register" className="auth-card__footer-link">
            Regístrate aquí
          </Link>
        </div>
      </div>
    </div>
  );
};
