import React, { useState, useEffect } from 'react';
import { useSearchParams, useNavigate, Link } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import {
  Flame,
  Trophy,
  CheckCircle2,
  AlertCircle,
  ArrowRight,
  ShieldCheck,
  Zap,
  UserCheck,
  ChevronDown,
} from 'lucide-react';
import type { RootState } from '../../store';
import {
  useGetClaimInfoQuery,
  useClaimAccountMutation,
  useGetUnclaimedMembersQuery,
  useLinkCurrentUserMutation,
} from '../../services/api';
import { setCredentials } from '../../store/authSlice';
import { setActiveQuinielaId } from '../../store/quinielaSlice';
import './ActivatePage.css';

export const ActivatePage: React.FC = () => {
  const [searchParams] = useSearchParams();
  const urlToken = searchParams.get('token') || '';
  const navigate = useNavigate();
  const dispatch = useDispatch();

  const { user: currentUser, isAuthenticated } = useSelector((state: RootState) => state.auth);

  // Token seleccionado (sea por URL o por Dropdown)
  const [selectedToken, setSelectedToken] = useState<string>(urlToken);

  // Consulta de participantes pendientes de la quiniela (para link genérico)
  const {
    data: unclaimedResponse,
    isLoading: loadingUnclaimed,
    isError: errorUnclaimed,
  } = useGetUnclaimedMembersQuery(undefined, {
    skip: Boolean(urlToken),
  });

  const unclaimedData = unclaimedResponse?.data;
  const unclaimedMembers = unclaimedData?.members || [];

  // Consulta de datos del participante cuando hay un token seleccionado
  const activeToken = selectedToken || urlToken;
  const {
    data: claimResponse,
    isLoading: loadingClaimInfo,
    isError: errorClaimInfo,
    error: claimErrorObj,
  } = useGetClaimInfoQuery(activeToken, {
    skip: !activeToken,
  });

  const [claimAccount, { isLoading: isSubmittingNew }] = useClaimAccountMutation();
  const [linkCurrentUser, { isLoading: isLinkingCurrent }] = useLinkCurrentUserMutation();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [submitError, setSubmitError] = useState<string | null>(null);

  const claimInfo = claimResponse?.data;

  // Actualizar displayName al seleccionar un participante
  useEffect(() => {
    if (claimInfo?.alias) {
      setDisplayName(claimInfo.alias);
    }
  }, [claimInfo]);

  // Si cambia la URL con token
  useEffect(() => {
    if (urlToken && urlToken !== selectedToken) {
      setSelectedToken(urlToken);
    }
  }, [urlToken]);

  // Vinculación para usuario que ya tiene cuenta y está logueado
  const handleLinkCurrent = async () => {
    if (!selectedToken) {
      setSubmitError('Por favor selecciona tu nombre en la quiniela.');
      return;
    }
    setSubmitError(null);

    try {
      const response = await linkCurrentUser({ token: selectedToken }).unwrap();
      if (response.isSuccess && response.data) {
        dispatch(setCredentials(response.data));
        const targetQId = claimInfo?.quinielaId || unclaimedData?.quinielaId || 4;
        dispatch(setActiveQuinielaId(targetQId));
        navigate('/', { replace: true });
      } else {
        setSubmitError(response.message || 'Error al vincular el historial.');
      }
    } catch (err: any) {
      setSubmitError(err?.data?.message || 'Error al vincular con tu usuario actual.');
    }
  };

  // Creación y activación de cuenta nueva
  const handleSubmitNew = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitError(null);

    if (!selectedToken) {
      setSubmitError('Por favor selecciona tu nombre en la quiniela.');
      return;
    }

    if (password.length < 6) {
      setSubmitError('La contraseña debe tener al menos 6 caracteres.');
      return;
    }

    if (password !== confirmPassword) {
      setSubmitError('Las contraseñas no coinciden.');
      return;
    }

    try {
      const response = await claimAccount({
        token: selectedToken,
        email,
        password,
        displayName: displayName || undefined,
      }).unwrap();

      if (response.isSuccess && response.data) {
        dispatch(setCredentials(response.data));
        const targetQId = claimInfo?.quinielaId || unclaimedData?.quinielaId || 4;
        dispatch(setActiveQuinielaId(targetQId));
        navigate('/', { replace: true });
      } else {
        setSubmitError(response.message || 'Error al activar la cuenta.');
      }
    } catch (err: any) {
      setSubmitError(
        err?.data?.message || 'Error al procesar la activación. Verifica tus datos o intenta más tarde.'
      );
    }
  };

  const isInitialLoading = !urlToken ? loadingUnclaimed : loadingClaimInfo;

  if (isInitialLoading) {
    return (
      <div className="activate-page-wrapper">
        <div className="broadcast-card activate-card activate-card--loading" role="status">
          <div className="activate-spinner" />
          <h3 className="activate-card__loading-title">Cargando participantes...</h3>
          <p className="activate-card__loading-text">
            Obteniendo la lista de la quiniela activa.
          </p>
        </div>
      </div>
    );
  }

  // Si no venía token en URL y todos los participantes ya activaron
  if (!urlToken && unclaimedMembers.length === 0 && !loadingUnclaimed) {
    return (
      <div className="activate-page-wrapper">
        <div className="broadcast-card activate-card">
          <div className="activate-header">
            <CheckCircle2 size={28} className="activate-header__status-icon" aria-hidden="true" />
            <h2>¡Todos los Participantes Están Activos!</h2>
            <p className="activate-subtitle">
              Todos los participantes de {unclaimedData?.quinielaName || 'la quiniela'} ya activaron
              su cuenta. Si ya tienes acceso, inicia sesión para ingresar tus pronósticos.
            </p>
          </div>
          <Link to="/login" className="btn btn--primary activate-submit-btn">
            Ir a Iniciar Sesión <ArrowRight size={16} aria-hidden="true" />
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="activate-page-wrapper">
      <div className="broadcast-card activate-card">
        {/* Header con Branding */}
        <div className="activate-header">
          <div className="auth-wordmark">
            PICKSPORTS <span className="auth-wordmark__sep">//</span>
          </div>
          <span className="telemetry-tag telemetry-tag--open">
            {unclaimedData?.quinielaName || claimInfo?.quinielaName || 'PickSports Quiniela'}
          </span>

          <h1 className="activate-title">
            {claimInfo ? `¡Hola, ${claimInfo.alias}!` : 'Activa tu Cuenta'}
          </h1>
          <p className="activate-subtitle">
            {claimInfo
              ? 'Tus aciertos y estadísticas ya están listos. Asocia tu acceso para continuar jugando.'
              : 'Selecciona tu nombre en la lista de abajo para ligar tus puntos acumulados a tu cuenta.'}
          </p>
        </div>

        {/* Dropdown Genérico de Selección (Visible cuando no viene token fijo en URL) */}
        {!urlToken && (
          <div className="form-group">
            <label className="form-group__label" htmlFor="unclaimed-select">
              ¿Quién eres en la quiniela?
            </label>
            <div className="activate-select-wrapper">
              <select
                id="unclaimed-select"
                className="form-group__input activate-select"
                value={selectedToken}
                onChange={(e) => {
                  setSelectedToken(e.target.value);
                  setSubmitError(null);
                }}
              >
                <option value="">-- Elige tu nombre de la lista --</option>
                {unclaimedMembers.map((m) => (
                  <option key={m.claimToken} value={m.claimToken}>
                    {m.alias} ({m.totalHits} aciertos acumulados)
                  </option>
                ))}
              </select>
              <ChevronDown size={18} className="activate-select-arrow" aria-hidden="true" />
            </div>
            <span className="form-group__hint">
              Solo aparecen los participantes que aún no han activado su cuenta.
            </span>
          </div>
        )}

        {/* Resumen del Perfil Seleccionado */}
        {claimInfo && (
          <div className="activate-stats-card">
            <div className="activate-stats-header">
              <div className="activate-stats-title">
                <Trophy size={18} className="activate-stats-title__icon" aria-hidden="true" />
                <span>{claimInfo.alias}</span>
              </div>
              <span className="activate-badge-verified">
                <ShieldCheck size={14} aria-hidden="true" /> Historial Precargado
              </span>
            </div>

            <div className="activate-stats-grid">
              <div className="activate-stat-item">
                <span className="activate-stat-val activate-stat-val--turf">{claimInfo.totalHits}</span>
                <span className="activate-stat-lbl">Aciertos</span>
              </div>
              <div className="activate-stat-item">
                <span className="activate-stat-val activate-stat-val--info">
                  <Zap size={16} aria-hidden="true" />
                  {claimInfo.totalUpsets}
                </span>
                <span className="activate-stat-lbl">Sorpresas</span>
              </div>
              <div className="activate-stat-item">
                <span className="activate-stat-val activate-stat-val--gold">
                  <Flame size={16} aria-hidden="true" />
                  {claimInfo.currentStreak}
                </span>
                <span className="activate-stat-lbl">Racha Actual</span>
              </div>
            </div>
          </div>
        )}

        {/* Errores */}
        {submitError && (
          <div className="alert alert--error" role="alert">
            <AlertCircle size={18} className="auth-alert__icon" aria-hidden="true" />
            <span>{submitError}</span>
          </div>
        )}

        {/* CASO A: El usuario ya tiene sesión iniciada en PickSports */}
        {isAuthenticated && currentUser ? (
          <div className="activate-logged-in-box">
            <div className="activate-logged-in-user">
              <UserCheck size={20} className="activate-logged-in-user__icon" aria-hidden="true" />
              <div>
                <strong>Conectado como:</strong> {currentUser.displayName || currentUser.username} ({currentUser.email})
              </div>
            </div>

            <p className="activate-logged-in-box__text">
              Al pulsar el botón se asignará todo el historial de <strong>{claimInfo?.alias || 'este participante'}</strong> a tu cuenta actual.
            </p>

            <button
              type="button"
              className="btn btn--primary activate-submit-btn"
              onClick={handleLinkCurrent}
              disabled={isLinkingCurrent || !selectedToken}
            >
              <span>
                {isLinkingCurrent
                  ? 'Vinculando...'
                  : `Vincular a mi cuenta (${claimInfo?.alias || 'Seleccionado'})`}
              </span>
            </button>
          </div>
        ) : (
          /* CASO B: Usuario no autenticado (Crea su cuenta y contraseña) */
          selectedToken && (
            <form onSubmit={handleSubmitNew} className="activate-form">
              <div className="form-group">
                <label className="form-group__label" htmlFor="activate-email">
                  Correo Electrónico Personal
                </label>
                <input
                  id="activate-email"
                  type="email"
                  className="form-group__input"
                  placeholder="tu@correo.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                  autoFocus
                />
                <span className="form-group__hint">
                  Usarás este correo para ingresar a la plataforma cada jornada.
                </span>
              </div>

              <div className="form-group">
                <label className="form-group__label" htmlFor="activate-name">
                  Nombre o Apodo Visible
                </label>
                <input
                  id="activate-name"
                  type="text"
                  className="form-group__input"
                  placeholder="Cómo te verán en la tabla"
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  required
                />
              </div>

              <div className="form-group">
                <label className="form-group__label" htmlFor="activate-pwd">
                  Crea tu Contraseña
                </label>
                <input
                  id="activate-pwd"
                  type="password"
                  className="form-group__input"
                  placeholder="Mínimo 6 caracteres"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                  minLength={6}
                />
              </div>

              <div className="form-group">
                <label className="form-group__label" htmlFor="activate-confirm-pwd">
                  Confirma tu Contraseña
                </label>
                <input
                  id="activate-confirm-pwd"
                  type="password"
                  className="form-group__input"
                  placeholder="Repite tu contraseña"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  required
                  minLength={6}
                />
              </div>

              <button
                type="submit"
                className="btn btn--primary activate-submit-btn"
                disabled={isSubmittingNew}
              >
                <span>{isSubmittingNew ? 'Activando tu cuenta...' : 'Activar Mi Cuenta y Entrar'}</span>
              </button>
            </form>
          )
        )}

        <div className="activate-footer">
          ¿Ya tenías cuenta en PickSports?{' '}
          <Link to="/login" className="activate-footer__link">
            Inicia sesión
          </Link>
        </div>
      </div>
    </div>
  );
};
export default ActivatePage;
