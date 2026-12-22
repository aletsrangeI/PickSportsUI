import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { UserPlus, AlertCircle, CheckCircle2, LogIn, ArrowRight } from 'lucide-react';
import { useAuthForm } from '../../hooks/useAuthForm';
import './ActivatePage.css';

export const RegisterPage: React.FC = () => {
  const navigate = useNavigate();
  const {
    email,
    setEmail,
    password,
    setPassword,
    username,
    setUsername,
    displayName,
    setDisplayName,
    errorMessage,
    isSuccessRegistered,
    registeredUser,
    isLoading,
    handleRegister,
  } = useAuthForm();

  const [countdown, setCountdown] = useState(3);

  useEffect(() => {
    if (!isSuccessRegistered) return;

    const timer = setInterval(() => {
      setCountdown((prev) => {
        if (prev <= 1) {
          clearInterval(timer);
          navigate('/login', {
            state: {
              registered: true,
              email: registeredUser?.email,
              message: '¡Cuenta creada con éxito! Ingresa tu contraseña para comenzar.',
            },
          });
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(timer);
  }, [isSuccessRegistered, navigate, registeredUser]);

  return (
    <div className="auth-page">
      <div className="auth-card auth-card--wide broadcast-card">
        {isSuccessRegistered ? (
          /* Estado de éxito con feedback visual claro */
          <div className="auth-card__success">
            <div className="auth-wordmark">
              PICKSPORTS <span className="auth-wordmark__sep">//</span>
            </div>

            <h1 className="auth-card__title">¡Cuenta Creada Exitosamente!</h1>

            <p className="auth-card__subtitle">
              Bienvenido a PickSports, <strong>{registeredUser?.displayName || registeredUser?.username}</strong>.
            </p>

            <div className="alert alert--success" role="status">
              <CheckCircle2 size={18} className="auth-alert__icon" aria-hidden="true" />
              <div>
                Tu usuario <strong>@{registeredUser?.username}</strong> ha sido registrado con el correo <strong>{registeredUser?.email}</strong>.
              </div>
            </div>

            <p className="auth-card__hint">
              Redirigiendo automáticamente al inicio de sesión en <strong className="auth-card__countdown">{countdown}</strong> segundos...
            </p>

            <Link
              to="/login"
              state={{
                registered: true,
                email: registeredUser?.email,
                message: '¡Cuenta creada con éxito! Ingresa tu contraseña para comenzar.',
              }}
              className="btn btn--primary auth-card__submit"
            >
              <LogIn size={18} aria-hidden="true" />
              <span>Ir a Iniciar Sesión Ahora</span>
              <ArrowRight size={16} aria-hidden="true" />
            </Link>
          </div>
        ) : (
          /* Formulario de Registro */
          <>
            <div className="auth-card__header">
              <div className="auth-wordmark">
                PICKSPORTS <span className="auth-wordmark__sep">//</span>
              </div>
              <h1 className="auth-card__title">Crea tu Cuenta</h1>
              <p className="auth-card__subtitle">
                Únete a PickSports para competir en quinielas con tus amigos
              </p>
            </div>

            {errorMessage && (
              <div className="alert alert--error" role="alert">
                <AlertCircle size={18} className="auth-alert__icon" aria-hidden="true" />
                <span>{errorMessage}</span>
              </div>
            )}

            <form onSubmit={handleRegister}>
              <div className="form-group">
                <label className="form-group__label" htmlFor="reg-email">
                  Correo Electrónico *
                </label>
                <input
                  id="reg-email"
                  type="email"
                  className="form-group__input"
                  placeholder="alex@amigos.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                />
              </div>

              <div className="form-group">
                <label className="form-group__label" htmlFor="reg-username">
                  Nombre de Usuario *
                </label>
                <input
                  id="reg-username"
                  type="text"
                  className="form-group__input"
                  placeholder="alex"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  required
                  minLength={3}
                  maxLength={50}
                />
              </div>

              <div className="form-group">
                <label className="form-group__label" htmlFor="reg-displayname">
                  Nombre Visible / Alias (Opcional)
                </label>
                <input
                  id="reg-displayname"
                  type="text"
                  className="form-group__input"
                  placeholder="Alex González"
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  maxLength={50}
                />
              </div>

              <div className="form-group">
                <label className="form-group__label" htmlFor="reg-password">
                  Contraseña *
                </label>
                <input
                  id="reg-password"
                  type="password"
                  className="form-group__input"
                  placeholder="Mínimo 6 caracteres"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                  minLength={6}
                />
              </div>

              <button type="submit" className="btn btn--primary auth-card__submit" disabled={isLoading}>
                <UserPlus size={18} aria-hidden="true" />
                <span>{isLoading ? 'Creando cuenta...' : 'Registrarse'}</span>
              </button>
            </form>

            <div className="auth-card__footer">
              ¿Ya tienes cuenta?{' '}
              <Link to="/login" className="auth-card__footer-link">
                Inicia sesión aquí
              </Link>
            </div>
          </>
        )}
      </div>
    </div>
  );
};
