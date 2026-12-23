import React, { useState, useRef } from 'react';
import { useSelector, useDispatch } from 'react-redux';
import { useNavigate, Link } from 'react-router-dom';
import {
  User,
  ShieldCheck,
  FileSpreadsheet,
  CalendarDays,
  Activity,
  LogOut,
  ChevronRight,
  Wrench,
  Moon,
  Sun,
  Palette,
  Trophy,
  Share2,
  Camera,
  Upload,
  Trash2,
  Loader2,
  CheckCircle2,
  AlertCircle,
  Bell,
  Send,
  RefreshCw,
} from 'lucide-react';
import { SegmentedControl } from 'glisse';
import type { RootState } from '../../store';
import { logout, updateUser } from '../../store/authSlice';
import {
  useGetQuinielasQuery,
  useUploadAvatarMutation,
  useRemoveAvatarMutation,
  useSendTestNotificationMutation,
  useTriggerRemindersMutation,
} from '../../services/api';
import { ClaimLinksModal } from '../../components/admin/ClaimLinksModal';
import { PushNotificationPrompt } from '../../components/notifications/PushNotificationPrompt';
import { NotificationPreferencesSection } from './NotificationPreferencesSection';
import { UserAvatar } from '../../components/common/UserAvatar';
import { GlisseModal } from '../../components/common/GlisseModal';
import { useTheme, type ThemeMode } from '../../hooks/useTheme';
import { useIsPandaScoreLeague } from '../../hooks/useIsPandaScoreLeague';
import { TrophyShowcase } from '../../components/achievements/TrophyShowcase';
import { TitlePicker } from '../../components/achievements/TitlePicker';
import { useTrophyShowcase } from '../../components/achievements/useTrophyShowcase';
import { GamificationToggle } from '../../components/quiniela/GamificationToggle';
import { CardsToggle } from '../../components/cards/CardsToggle';
import './SettingsPage.css';

const processImageToSquareBlob = (file: File, size = 512, quality = 0.88): Promise<Blob> => {
  return new Promise((resolve) => {
    const reader = new FileReader();
    reader.onload = (e) => {
      const img = new Image();
      img.onload = () => {
        try {
          const canvas = document.createElement('canvas');
          canvas.width = size;
          canvas.height = size;
          const ctx = canvas.getContext('2d');
          if (!ctx) {
            resolve(file);
            return;
          }

          // Recorte centrado 1:1 (cuadrado)
          const minDim = Math.min(img.width, img.height);
          const sx = (img.width - minDim) / 2;
          const sy = (img.height - minDim) / 2;

          ctx.drawImage(img, sx, sy, minDim, minDim, 0, 0, size, size);

          canvas.toBlob(
            (blob) => {
              if (blob) {
                resolve(blob);
              } else {
                resolve(file);
              }
            },
            'image/jpeg',
            quality
          );
        } catch {
          resolve(file);
        }
      };
      img.onerror = () => resolve(file);
      img.src = e.target?.result as string;
    };
    reader.onerror = () => resolve(file);
    reader.readAsDataURL(file);
  });
};

export const SettingsPage: React.FC = () => {
  const [isClaimModalOpen, setIsClaimModalOpen] = useState(false);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [avatarError, setAvatarError] = useState<string | null>(null);
  const [avatarSuccess, setAvatarSuccess] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const [isAvatarModalOpen, setIsAvatarModalOpen] = useState(false);
  const { theme, setTheme } = useTheme();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { user } = useSelector((state: RootState) => state.auth);
  const activeQuinielaId = useSelector((state: RootState) => state.quiniela.activeQuinielaId);
  const { data: quinielasResponse } = useGetQuinielasQuery();
  const activeQuiniela = quinielasResponse?.data?.find(q => q.id === activeQuinielaId);
  // Ligas PandaScore (LoL): tarjetas de partidos sin Liga MX ni ESPN
  const isPandaScore = useIsPandaScoreLeague(activeQuiniela?.leagueId);

  const [uploadAvatar, { isLoading: isUploading }] = useUploadAvatarMutation();
  const [removeAvatar, { isLoading: isDeleting }] = useRemoveAvatarMutation();
  const [sendTestNotification, { isLoading: isSendingPush }] = useSendTestNotificationMutation();
  const [triggerReminders, { isLoading: isTriggeringReminders }] = useTriggerRemindersMutation();
  const [pushActionSuccess, setPushActionSuccess] = useState<string | null>(null);
  const [pushActionError, setPushActionError] = useState<string | null>(null);

  const isProcessing = isUploading || isDeleting || isSubmitting;
  const trophies = useTrophyShowcase();

  const handleSendQuinielaBroadcast = async () => {
    const targetId = activeQuinielaId || activeQuiniela?.id || allQuinielas[0]?.id;
    if (!targetId) {
      setPushActionError('No se encontró una quiniela activa seleccionada.');
      return;
    }
    setPushActionSuccess(null);
    setPushActionError(null);
    try {
      const res = await sendTestNotification({ quinielaId: targetId }).unwrap();
      if (res.isSuccess) {
        setPushActionSuccess(res.message || '¡Notificación push enviada a todos los miembros de la quiniela!');
        setTimeout(() => setPushActionSuccess(null), 6000);
      } else {
        setPushActionError(res.message || 'No se pudo enviar la notificación.');
      }
    } catch (err: any) {
      setPushActionError(err?.data?.message || err?.message || 'Error al enviar notificación push.');
    }
  };

  const handleTriggerRemindersCycle = async () => {
    setPushActionSuccess(null);
    setPushActionError(null);
    try {
      const res = await triggerReminders().unwrap();
      if (res.isSuccess) {
        setPushActionSuccess(res.message || `Ciclo ejecutado exitosamente (${res.sentCount} notificaciones).`);
        setTimeout(() => setPushActionSuccess(null), 6000);
      }
    } catch (err: any) {
      setPushActionError(err?.data?.message || err?.message || 'Error al ejecutar ciclo de recordatorios.');
    }
  };

  const allQuinielas = quinielasResponse?.data || [];
  const isOwner =
    activeQuiniela?.userRole === 'OWNER' ||
    user?.role?.toUpperCase() === 'OWNER' ||
    allQuinielas.some(q => q.userRole === 'OWNER');
  const isAdmin = user?.role?.toUpperCase() === 'ADMIN';
  const isOwnerOrAdmin =
    isAdmin ||
    isOwner ||
    activeQuiniela?.userRole === 'ADMIN' ||
    allQuinielas.some(q => q.userRole === 'ADMIN');

  const handleLogout = () => {
    dispatch(logout());
    navigate('/login');
  };

  const userInitial = (user?.displayName || user?.username || 'U').charAt(0).toUpperCase();

  const handleOpenAvatarModal = () => {
    setSelectedFile(null);
    setPreviewUrl(null);
    setAvatarError(null);
    setAvatarSuccess(null);
    setIsSubmitting(false);
    setIsAvatarModalOpen(true);
  };

  const handleCloseAvatarModal = () => {
    if (previewUrl && previewUrl.startsWith('blob:')) {
      URL.revokeObjectURL(previewUrl);
    }
    setSelectedFile(null);
    setPreviewUrl(null);
    setAvatarError(null);
    setAvatarSuccess(null);
    setIsSubmitting(false);
    setIsAvatarModalOpen(false);
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setAvatarError(null);
    setAvatarSuccess(null);

    const file = e.target.files?.[0];
    if (!file) return;

    const isHeic =
      file.name.toLowerCase().endsWith('.heic') ||
      file.name.toLowerCase().endsWith('.heif') ||
      file.type === 'image/heic' ||
      file.type === 'image/heif';

    if (isHeic) {
      setAvatarError(
        'El formato HEIC no es compatible directamente en navegadores web. Si estás en tu iPhone, selecciona la imagen desde tu "Fototeca" (se convertirá a JPG automáticamente) o cámbiala a JPG/PNG.'
      );
      return;
    }

    const allowedTypes = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'];
    if (!allowedTypes.includes(file.type)) {
      setAvatarError('Formato de imagen no permitido. Se aceptan: JPG, PNG, WEBP o GIF.');
      return;
    }

    const maxSizeBytes = 10 * 1024 * 1024;
    if (file.size > maxSizeBytes) {
      setAvatarError('El tamaño del archivo excede el límite máximo de 10 MB.');
      return;
    }

    if (previewUrl && previewUrl.startsWith('blob:')) {
      URL.revokeObjectURL(previewUrl);
    }

    setSelectedFile(file);
    setPreviewUrl(URL.createObjectURL(file));
  };

  const handleSaveAvatar = async () => {
    if (!selectedFile || isProcessing) return;

    setAvatarError(null);
    setAvatarSuccess(null);
    setIsSubmitting(true);

    try {
      // Optimizar y recortar a cuadrado 512x512 en el cliente (evita lentitud y problemas de red)
      const squareBlob = await processImageToSquareBlob(selectedFile, 512, 0.88);

      const formData = new FormData();
      const safeName = (selectedFile.name.replace(/\.[^/.]+$/, '') || 'avatar') + '.jpg';
      formData.append('file', squareBlob, safeName);

      const res = await uploadAvatar(formData).unwrap();
      if (res.isSuccess && res.data) {
        dispatch(updateUser(res.data));
        setAvatarSuccess('¡Foto de perfil actualizada exitosamente!');
        setTimeout(() => {
          handleCloseAvatarModal();
        }, 1200);
      } else {
        setAvatarError(res.message || 'No se pudo actualizar la foto de perfil.');
      }
    } catch (err: any) {
      console.error('Error al subir avatar:', err);
      const msg =
        err?.data?.message ||
        (typeof err?.data === 'string' && !err?.data.includes('<html') ? err.data : null) ||
        err?.message ||
        'Error al conectar con el servidor para guardar la foto.';
      setAvatarError(msg);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDeleteAvatar = async () => {
    if (isProcessing) return;

    setAvatarError(null);
    setAvatarSuccess(null);
    setIsSubmitting(true);

    try {
      const res = await removeAvatar().unwrap();
      if (res.isSuccess && res.data) {
        dispatch(updateUser(res.data));
        setAvatarSuccess('Foto de perfil eliminada.');
        setTimeout(() => {
          handleCloseAvatarModal();
        }, 1200);
      } else {
        setAvatarError(res.message || 'No se pudo eliminar la foto de perfil.');
      }
    } catch (err: any) {
      console.error('Error al eliminar foto:', err);
      setAvatarError(err?.data?.message || err?.message || 'Error al eliminar la foto.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="settings-page">
      <div className="settings-page__header">
        <h1 className="settings-page__title">Ajustes & Cuenta</h1>
        <p className="settings-page__subtitle">
          Administración de tu perfil, quinielas y herramientas del sistema
        </p>
      </div>

      {/* Tarjeta de Perfil de Usuario */}
      <div className="settings-card settings-card--profile">
        <div className="settings-profile">
          <div className="settings-profile__avatar-container">
            <div className="settings-profile__avatar">
              <UserAvatar
                src={user?.avatarUrl}
                alt={user?.displayName || user?.username || 'Usuario'}
                size="lg"
                className="settings-profile__user-avatar"
                fallbackText={userInitial}
              />
            </div>

            <button
              type="button"
              className="settings-profile__avatar-btn"
              onClick={handleOpenAvatarModal}
              title="Cambiar foto de perfil"
              aria-label="Cambiar foto de perfil"
            >
              <Camera size={14} aria-hidden="true" />
            </button>
          </div>

          <div className="settings-profile__info">
            <div className="settings-profile__name-row">
              <h2 className="settings-profile__name">
                {user?.displayName || user?.username}
              </h2>
              {isAdmin && (
                <span className="badge badge--admin">
                  <ShieldCheck size={13} aria-hidden="true" />
                  ADMIN
                </span>
              )}
              {!isAdmin && isOwner && (
                <span className="badge badge--admin">
                  <ShieldCheck size={13} aria-hidden="true" />
                  OWNER
                </span>
              )}
            </div>
            {trophies.showcase?.equippedTitle && (
              <p className="settings-profile__username">{trophies.showcase.equippedTitle}</p>
            )}
            <p className="settings-profile__username">@{user?.username}</p>
            <p className="settings-profile__email">{user?.email}</p>

            <button
              type="button"
              className="settings-profile__photo-action-btn"
              onClick={handleOpenAvatarModal}
            >
              <Camera size={13} aria-hidden="true" />
              <span>{user?.avatarUrl ? 'Cambiar foto de perfil' : 'Subir foto de perfil'}</span>
            </button>
          </div>
        </div>

        {activeQuiniela && (
          <div className="settings-quiniela-info">
            <Trophy size={16} className="text-accent" aria-hidden="true" />
            <span>Quiniela activa: <strong>{activeQuiniela.name}</strong></span>
          </div>
        )}
      </div>

      {/* Apariencia / Tema */}
      <div className="settings-section">
        <div className="settings-section__header">
          <div className="settings-section__title-row">
            <Palette size={18} className="text-primary" aria-hidden="true" />
            <h3 className="settings-section__title">Apariencia / Tema</h3>
          </div>
        </div>
        <div className="settings-card settings-theme">
          <p className="settings-theme__desc">
            Elige entre el tema oscuro Stadium Dark o el tema claro. Se recuerda en este dispositivo.
          </p>
          <SegmentedControl
            aria-label="Tema de la aplicación"
            value={theme}
            onValueChange={(v) => setTheme(v as ThemeMode)}
            items={[
              {
                value: 'dark',
                label: (
                  <span className="settings-theme__option">
                    <Moon size={14} aria-hidden="true" />
                    <span>Oscuro</span>
                  </span>
                ),
              },
              {
                value: 'light',
                label: (
                  <span className="settings-theme__option">
                    <Sun size={14} aria-hidden="true" />
                    <span>Claro</span>
                  </span>
                ),
              },
            ]}
          />
        </div>
      </div>

      {/* Acceso a Partidos y Calendario (Para participantes regulares) */}
      {!isOwnerOrAdmin && (
        <div className="settings-section">
          <div className="settings-section__header">
            <div className="settings-section__title-row">
              <CalendarDays size={18} className="text-primary" aria-hidden="true" />
              <h3 className="settings-section__title">Calendario y Partidos</h3>
            </div>
          </div>
          <div className="settings-grid">
            <Link to="/fixtures" className="settings-tool-card">
              <CalendarDays size={18} className="settings-tool-card__glyph" aria-hidden="true" />
              <div className="settings-tool-card__content">
                <h4 className="settings-tool-card__title">{isPandaScore ? 'Partidos y calendario' : 'Partidos & Resultados de Jornada'}</h4>
                <p className="settings-tool-card__desc">
                  {isPandaScore
                    ? 'Revisa el calendario, horarios, canales de transmisión y resultados en vivo.'
                    : 'Revisa el calendario oficial de Liga MX, horarios, canales de transmisión y marcadores en vivo.'}
                </p>
              </div>
              <ChevronRight size={20} className="settings-tool-card__arrow" aria-hidden="true" />
            </Link>
          </div>
        </div>
      )}

      {/* Sección para Administradores y Owners */}
      {isOwnerOrAdmin && (
        <div className="settings-section">
          <div className="settings-section__header">
            <div className="settings-section__title-row">
              <Wrench size={18} className="text-primary" aria-hidden="true" />
              <h3 className="settings-section__title">Herramientas de Quiniela & Administración</h3>
            </div>
            <span className="settings-section__badge">Owner / Admin</span>
          </div>

          <div className="settings-grid">
            {/* Tarjeta de Migración XLSX (solo administrador del sistema) */}
            {isAdmin && (
              <Link to="/admin/migracion" className="settings-tool-card settings-tool-card--featured">
                <FileSpreadsheet size={18} className="settings-tool-card__glyph" aria-hidden="true" />
                <div className="settings-tool-card__content">
                  <div className="settings-tool-card__heading">
                    <h4 className="settings-tool-card__title">Migración XLSX (SPEC-007)</h4>
                    <span className="badge badge--success">Recomendado</span>
                  </div>
                  <p className="settings-tool-card__desc">
                    Sube el archivo Excel de la quiniela activa para importar los 9 participantes, 90 partidos, picks históricos y calcular la tabla de posiciones oficial.
                  </p>
                </div>
                <ChevronRight size={20} className="settings-tool-card__arrow" aria-hidden="true" />
              </Link>
            )}

            {/* SPEC-033: Temporadas (solo administrador del sistema) */}
            {isAdmin && (
              <Link to="/admin/temporadas" className="settings-tool-card">
                <CalendarDays size={18} className="settings-tool-card__glyph" aria-hidden="true" />
                <div className="settings-tool-card__content">
                  <h4 className="settings-tool-card__title">Temporadas</h4>
                  <p className="settings-tool-card__desc">
                    Crea la siguiente temporada, márcala como vigente y finaliza la anterior.
                  </p>
                </div>
                <ChevronRight size={20} className="settings-tool-card__arrow" aria-hidden="true" />
              </Link>
            )}

            {/* SPEC-035: Proveedores de datos (solo administrador del sistema) */}
            {isAdmin && (
              <Link to="/admin/proveedores" className="settings-tool-card">
                <Activity size={18} className="settings-tool-card__glyph" aria-hidden="true" />
                <div className="settings-tool-card__content">
                  <h4 className="settings-tool-card__title">Proveedores de datos</h4>
                  <p className="settings-tool-card__desc">Revisa el estado de ESPN y PandaScore.</p>
                </div>
                <ChevronRight size={20} className="settings-tool-card__arrow" aria-hidden="true" />
              </Link>
            )}

            {/* Tarjeta de Gestión de Partidos / ESPN */}
            <Link to="/fixtures" className="settings-tool-card">
              <CalendarDays size={18} className="settings-tool-card__glyph" aria-hidden="true" />
              <div className="settings-tool-card__content">
                <h4 className="settings-tool-card__title">{isPandaScore ? 'Partidos y calendario' : 'Partidos & Sincronización ESPN'}</h4>
                <p className="settings-tool-card__desc">
                  {isPandaScore
                    ? 'Revisa el calendario, marcadores en vivo y resultados actualizados automáticamente.'
                    : 'Revisa el calendario oficial de Liga MX, marcadores en vivo y resultados actualizados por jornada.'}
                </p>
              </div>
              <ChevronRight size={20} className="settings-tool-card__arrow" aria-hidden="true" />
            </Link>

            {/* Tarjeta de Activación de Participantes Migrados */}
            <div
              className="settings-tool-card settings-tool-card--action"
              role="button"
              tabIndex={0}
              onClick={() => setIsClaimModalOpen(true)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  setIsClaimModalOpen(true);
                }
              }}
            >
              <Share2 size={18} className="settings-tool-card__glyph" aria-hidden="true" />
              <div className="settings-tool-card__content">
                <div className="settings-tool-card__heading">
                  <h4 className="settings-tool-card__title">Activar Cuentas de Amigos</h4>
                  <span className="badge badge--success">WhatsApp</span>
                </div>
                <p className="settings-tool-card__desc">
                  Comparte a cada participante su enlace personalizado para activar su cuenta y ligar sus puntos acumulados.
                </p>
              </div>
              <ChevronRight size={20} className="settings-tool-card__arrow" aria-hidden="true" />
            </div>

            {/* Tarjeta de Gestión de Notificaciones Push (Owner / Admin) */}
            <div className="settings-tool-card settings-tool-card--featured settings-tool-card--static">
              <Bell size={18} className="settings-tool-card__glyph" aria-hidden="true" />
              <div className="settings-tool-card__content settings-tool-card__content--full">
                <div className="settings-tool-card__heading">
                  <h4 className="settings-tool-card__title">Notificaciones Push & Recordatorios</h4>
                  <span className="badge badge--admin">Owner</span>
                </div>
                <p className="settings-tool-card__desc">
                  {isAdmin
                    ? 'Envía la notificación de bienvenida a los miembros de tu quiniela o ejecuta la comprobación de recordatorios de jornada para todas las quinielas.'
                    : 'Envía la notificación de bienvenida a los miembros de tu quiniela.'}
                </p>

                {pushActionSuccess && (
                  <div className="avatar-modal__alert avatar-modal__alert--success" role="status">
                    <CheckCircle2 size={15} aria-hidden="true" />
                    <span>{pushActionSuccess}</span>
                  </div>
                )}
                {pushActionError && (
                  <div className="avatar-modal__alert avatar-modal__alert--error" role="alert">
                    <AlertCircle size={15} aria-hidden="true" />
                    <span>{pushActionError}</span>
                  </div>
                )}

                <div className="settings-tool-card__actions">
                  <button
                    type="button"
                    className="btn btn--primary btn--sm"
                    onClick={handleSendQuinielaBroadcast}
                    disabled={isSendingPush || isTriggeringReminders}
                  >
                    {isSendingPush ? <Loader2 size={14} className="spin" aria-hidden="true" /> : <Send size={14} aria-hidden="true" />}
                    <span>{isSendingPush ? 'Enviando...' : 'Mandar Notificación a la Quiniela'}</span>
                  </button>

                  {isAdmin && (
                    <button
                      type="button"
                      className="btn btn--secondary btn--sm"
                      onClick={handleTriggerRemindersCycle}
                      disabled={isSendingPush || isTriggeringReminders}
                    >
                      {isTriggeringReminders ? <Loader2 size={14} className="spin" aria-hidden="true" /> : <RefreshCw size={14} aria-hidden="true" />}
                      <span>{isTriggeringReminders ? 'Ejecutando...' : 'Detonar Recordatorios Ahora'}</span>
                    </button>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* SPEC-013: Trofeos, Gamerscore y títulos */}
      <div className="settings-section">
        <div className="settings-section__header">
          <div className="settings-section__title-row">
            <Trophy size={18} className="text-primary" aria-hidden="true" />
            <h3 className="settings-section__title">Trofeos</h3>
          </div>
        </div>

        {activeQuiniela && <GamificationToggle quiniela={activeQuiniela} />}
        {activeQuiniela && <CardsToggle quiniela={activeQuiniela} />}

        <div className="settings-card">
          {trophies.isLoading ? (
            <p className="trophy-showcase-state">
              <Loader2 size={16} className="spin" aria-hidden="true" /> Cargando trofeos...
            </p>
          ) : trophies.showcase ? (
            <>
              <TrophyShowcase
                showcase={trophies.showcase}
                isFetching={trophies.isFetching}
                onSeasonChange={trophies.setSeasonId}
              />
              <TitlePicker
                unlocked={trophies.showcase.unlocked}
                equippedTitleCode={trophies.showcase.equippedTitleCode}
                equippedTitle={trophies.showcase.equippedTitle}
                isBusy={trophies.isEquipping}
                error={trophies.equipError}
                onEquip={trophies.equip}
              />
            </>
          ) : (
            <p className="trophy-showcase-state">
              {trophies.isError
                ? trophies.errorMessage || 'No se pudieron cargar tus trofeos.'
                : 'Aún no hay trofeos. Se activan cuando una quiniela con gamificación califica su primera jornada.'}
            </p>
          )}
        </div>
      </div>

      {/* SPEC-030: Preferencias de notificaciones anti-fatiga (presets, categorías, descanso, silencio por quiniela) */}
      <NotificationPreferencesSection />

      {/* Sección de Estado de Notificaciones en este Dispositivo */}
      <div className="settings-section">
        <div className="settings-section__header">
          <div className="settings-section__title-row">
            <Bell size={18} className="text-primary" aria-hidden="true" />
            <h3 className="settings-section__title">Notificaciones en este Dispositivo</h3>
          </div>
        </div>
        <PushNotificationPrompt inline={true} />
      </div>

      {/* Acciones de Cuenta */}
      <div className="settings-section">
        <h3 className="settings-section__title">Sesión</h3>
        <div className="settings-card">
          <button
            type="button"
            className="btn btn--outline btn--danger-outline btn--full settings-logout-btn"
            onClick={handleLogout}
          >
            <LogOut size={18} aria-hidden="true" />
            <span>Cerrar Sesión</span>
          </button>
        </div>
      </div>

      <ClaimLinksModal
        quinielaId={activeQuinielaId || activeQuiniela?.id || 0}
        quinielaName={activeQuiniela?.name}
        isOpen={isClaimModalOpen}
        onClose={() => setIsClaimModalOpen(false)}
      />

      {/* Modal de Subida y Gestión de Avatar */}
      <GlisseModal
        open={isAvatarModalOpen}
        onOpenChange={(open) => {
          if (!open) handleCloseAvatarModal();
        }}
        title="Foto de Perfil"
        dismissible={!isProcessing}
        footer={
          <div className="avatar-modal__footer">
            {selectedFile ? (
              <>
                <button
                  type="button"
                  className="btn btn--primary btn--full"
                  onClick={handleSaveAvatar}
                  disabled={isProcessing}
                >
                  {isProcessing ? (
                    <>
                      <Loader2 size={16} className="spin" aria-hidden="true" />
                      <span>Guardando foto...</span>
                    </>
                  ) : (
                    <>
                      <CheckCircle2 size={16} aria-hidden="true" />
                      <span>Guardar como foto de perfil</span>
                    </>
                  )}
                </button>
                <button
                  type="button"
                  className="btn btn--secondary btn--full"
                  onClick={handleCloseAvatarModal}
                  disabled={isProcessing}
                >
                  Cancelar
                </button>
              </>
            ) : (
              <>
                {user?.avatarUrl && (
                  <button
                    type="button"
                    className="btn btn--secondary btn--danger-outline btn--full"
                    onClick={handleDeleteAvatar}
                    disabled={isProcessing}
                  >
                    {isProcessing ? (
                      <>
                        <Loader2 size={16} className="spin" aria-hidden="true" />
                        <span>Eliminando...</span>
                      </>
                    ) : (
                      <>
                        <Trash2 size={16} aria-hidden="true" />
                        <span>Eliminar foto actual</span>
                      </>
                    )}
                  </button>
                )}
                <button
                  type="button"
                  className="btn btn--secondary btn--full"
                  onClick={handleCloseAvatarModal}
                  disabled={isProcessing}
                >
                  Cerrar
                </button>
              </>
            )}
          </div>
        }
      >
        <div className="avatar-modal__body">
          {/* Input de archivo oculto */}
          <input
            type="file"
            ref={fileInputRef}
            onChange={handleFileChange}
            accept="image/jpeg,image/png,image/webp,image/gif"
            hidden
          />

          {/* Mensajes de Alerta */}
          {avatarError && (
            <div className="avatar-modal__alert avatar-modal__alert--error" role="alert">
              <AlertCircle size={16} aria-hidden="true" />
              <span>{avatarError}</span>
            </div>
          )}
          {avatarSuccess && (
            <div className="avatar-modal__alert avatar-modal__alert--success" role="status">
              <CheckCircle2 size={16} aria-hidden="true" />
              <span>{avatarSuccess}</span>
            </div>
          )}

          {/* Vista Previa Circular */}
          <div className="avatar-modal__preview-wrapper">
            <div className="avatar-modal__preview">
              <UserAvatar
                src={previewUrl || user?.avatarUrl}
                alt={user?.displayName || user?.username || 'Usuario'}
                size="xl"
                fallbackText={userInitial}
              />
            </div>
          </div>

          {selectedFile ? (
            <div className="avatar-modal__file-info">
              <p className="avatar-modal__file-name">{selectedFile.name}</p>
              <p className="avatar-modal__file-size">
                {(selectedFile.size / (1024 * 1024)).toFixed(2)} MB
              </p>
              <button
                type="button"
                className="btn btn--secondary btn--xs"
                onClick={() => fileInputRef.current?.click()}
                disabled={isProcessing}
              >
                Elegir otra imagen
              </button>
            </div>
          ) : (
            <div className="avatar-modal__guidelines">
              <p>Formatos permitidos: <strong>JPG, PNG, WEBP o GIF</strong></p>
              <p>Tamaño máximo recomendado: <strong>5 MB</strong></p>
              <button
                type="button"
                className="btn btn--primary avatar-modal__choose-btn"
                onClick={() => fileInputRef.current?.click()}
                disabled={isProcessing}
              >
                <Upload size={16} aria-hidden="true" />
                <span>Seleccionar imagen</span>
              </button>
            </div>
          )}
        </div>
      </GlisseModal>
    </div>
  );
};
