import React from 'react';
import {
  AlertCircle,
  BellRing,
  CalendarCheck,
  CheckCircle2,
  Clapperboard,
  Info,
  Loader2,
  Moon,
  RotateCcw,
  Save,
  Trophy,
  Users,
  Zap,
  AlarmClock,
  type LucideIcon,
} from 'lucide-react';
import {
  useNotificationPreferences,
  type NotificationCategoryKey,
} from '../../hooks/useNotificationPreferences';
import type {
  NotificationMode,
  NotificationPreset,
  QuinielaNotificationLevel,
} from '../../types';
import './NotificationPreferencesSection.css';

interface CategoryRow {
  key: NotificationCategoryKey;
  label: string;
  icon: LucideIcon;
}

const CATEGORY_ROWS: CategoryRow[] = [
  { key: 'deadline', label: 'Avisos de cierre y picks pendientes', icon: AlarmClock },
  { key: 'weekOpen', label: 'Jornada abierta', icon: CalendarCheck },
  { key: 'standings', label: 'Tabla y galardones', icon: Trophy },
  { key: 'roundup', label: 'Cartelera del día', icon: Clapperboard },
  { key: 'result', label: 'Resultados de partidos', icon: Zap },
  { key: 'social', label: 'Social', icon: Users },
];

const PRESET_OPTIONS: Array<{
  value: Exclude<NotificationPreset, 'CUSTOM'>;
  label: string;
  description: string;
}> = [
  {
    value: 'ALL',
    label: 'Todo',
    description: 'Cada evento llega al instante como push individual.',
  },
  {
    value: 'BALANCED',
    label: 'Equilibrado',
    description: 'Lo importante al instante; resultados y social llegan en un solo resumen.',
  },
  {
    value: 'ESSENTIAL',
    label: 'Solo lo esencial',
    description: 'Solo cierres y aperturas de jornada; el resto vive en la bandeja.',
  },
  {
    value: 'SILENT',
    label: 'Silencio',
    description: 'Cero pushes: todo queda en tu bandeja para cuando tú quieras.',
  },
];

const MODE_OPTIONS: Array<{ value: NotificationMode; label: string }> = [
  { value: 'IMMEDIATE', label: 'Inmediata' },
  { value: 'DIGEST', label: 'En resumen' },
  { value: 'INBOX_ONLY', label: 'Solo bandeja' },
];

const LEVEL_OPTIONS: Array<{ value: QuinielaNotificationLevel; label: string }> = [
  { value: 'ALL', label: 'Todo' },
  { value: 'ESSENTIAL', label: 'Esencial' },
  { value: 'MUTED', label: 'Silenciada' },
];

const minuteOfDayToTimeString = (minute: number): string => {
  const m = ((minute % 1440) + 1440) % 1440;
  const h = Math.floor(m / 60);
  return `${String(h).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
};

const timeStringToMinuteOfDay = (value: string): number | null => {
  const match = /^(\d{1,2}):(\d{2})$/.exec(value);
  if (!match) return null;
  const h = Number(match[1]);
  const m = Number(match[2]);
  if (h > 23 || m > 59) return null;
  return h * 60 + m;
};

export const NotificationPreferencesSection: React.FC = () => {
  const prefs = useNotificationPreferences();

  const handleQuietStartChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const minute = timeStringToMinuteOfDay(e.target.value);
    if (minute !== null) prefs.setQuietStartMinute(minute);
  };

  const handleQuietEndChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const minute = timeStringToMinuteOfDay(e.target.value);
    if (minute !== null) prefs.setQuietEndMinute(minute);
  };

  const handleDigestHourChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const minute = timeStringToMinuteOfDay(e.target.value);
    if (minute !== null) prefs.setDigestHourMinute(minute);
  };

  const handleDailyCapChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const parsed = Number.parseInt(e.target.value, 10);
    if (!Number.isNaN(parsed)) prefs.setDailyCap(parsed);
  };

  return (
    <div className="settings-section">
      <div className="settings-section__header">
        <div className="settings-section__title-row">
          <BellRing size={18} className="text-primary" aria-hidden="true" />
          <h3 className="settings-section__title">Notificaciones</h3>
        </div>
      </div>

      <div className="notification-preferences">
        {prefs.isError && (
          <div className="alert alert--error" role="alert">
            <AlertCircle size={18} aria-hidden="true" />
            <span>{prefs.errorMessage || 'No se pudieron cargar tus preferencias.'}</span>
          </div>
        )}

        {prefs.policyActive === false && (
          <p className="notification-preferences__policy-notice" role="note">
            <Info size={14} aria-hidden="true" />
            <span>Puedes dejar listas tus preferencias. Empezarán a aplicarse cuando activemos el nuevo sistema de avisos.</span>
          </p>
        )}

        {prefs.isLoading && !prefs.draft && (
          <p className="notification-preferences__state">
            <Loader2 size={16} className="spin" aria-hidden="true" /> Cargando preferencias...
          </p>
        )}

        {prefs.draft && (
          <>
            {/* Presets */}
            <div className="notification-preferences__group">
              <h4 className="notification-preferences__group-title">Cuánto quieres que suene</h4>
              <div className="notification-preferences__presets">
                {PRESET_OPTIONS.map((option) => (
                  <button
                    key={option.value}
                    type="button"
                    className={`notification-preferences__preset ${
                      prefs.draft?.preset === option.value
                        ? 'notification-preferences__preset--active'
                        : ''
                    }`}
                    onClick={() => prefs.selectPreset(option.value)}
                    aria-pressed={prefs.draft?.preset === option.value}
                  >
                    <span className="notification-preferences__preset-name">{option.label}</span>
                    <span className="notification-preferences__preset-desc">{option.description}</span>
                  </button>
                ))}
                {prefs.draft.preset === 'CUSTOM' && (
                  <div
                    className="notification-preferences__preset notification-preferences__preset--active notification-preferences__preset--custom"
                    aria-label="Preset Personalizado"
                  >
                    <span className="notification-preferences__preset-name">Personalizado</span>
                    <span className="notification-preferences__preset-desc">
                      Ajustaste alguna categoría a mano; tus elecciones mandan.
                    </span>
                  </div>
                )}
              </div>
            </div>

            {/* Categorías */}
            <div className="notification-preferences__group">
              <h4 className="notification-preferences__group-title">Categorías</h4>
              <ul className="notification-preferences__categories">
                {CATEGORY_ROWS.map((row) => {
                  const Icon = row.icon;
                  const mode = prefs.categoryModes[row.key];
                  return (
                    <li key={row.key} className="notification-preferences__category">
                      <div className="notification-preferences__category-head">
                        <Icon size={16} className="notification-preferences__category-icon" aria-hidden="true" />
                        <span className="notification-preferences__category-name">{row.label}</span>
                      </div>
                      <div
                        className="notification-preferences__mode-options"
                        role="group"
                        aria-label={`Modo de ${row.label}`}
                      >
                        {MODE_OPTIONS.map((option) => (
                          <button
                            key={option.value}
                            type="button"
                            className={`notification-preferences__mode-btn ${
                              mode === option.value
                                ? 'notification-preferences__mode-btn--active'
                                : ''
                            }`}
                            onClick={() => prefs.setCategoryMode(row.key, option.value)}
                            aria-pressed={mode === option.value}
                          >
                            {option.label}
                          </button>
                        ))}
                      </div>
                    </li>
                  );
                })}
              </ul>
            </div>

            {/* Descanso, tope y resumen */}
            <div className="notification-preferences__group">
              <h4 className="notification-preferences__group-title">Descanso y tope</h4>

              <div className="notification-preferences__setting">
                <div className="notification-preferences__setting-head">
                  <Moon size={16} className="notification-preferences__setting-icon" aria-hidden="true" />
                  <div className="notification-preferences__setting-copy">
                    <span className="notification-preferences__setting-name">Horario de descanso</span>
                    <span className="notification-preferences__setting-desc">
                      Los pushes informativos se guardan y salen al terminar; los críticos siempre llegan.
                    </span>
                  </div>
                  <label className="notification-preferences__switch">
                    <input
                      type="checkbox"
                      className="notification-preferences__switch-input"
                      checked={prefs.draft.quietHoursEnabled}
                      onChange={(e) => prefs.setQuietHoursEnabled(e.target.checked)}
                      aria-label="Activar horario de descanso"
                    />
                    <span className="notification-preferences__switch-track" aria-hidden="true" />
                  </label>
                </div>
                {prefs.draft.quietHoursEnabled && (
                  <div className="notification-preferences__time-row">
                    <label className="notification-preferences__time-field">
                      <span>De</span>
                      <input
                        type="time"
                        className="form-group__input notification-preferences__time-input"
                        value={minuteOfDayToTimeString(prefs.draft.quietStartMinute)}
                        onChange={handleQuietStartChange}
                      />
                    </label>
                    <label className="notification-preferences__time-field">
                      <span>a</span>
                      <input
                        type="time"
                        className="form-group__input notification-preferences__time-input"
                        value={minuteOfDayToTimeString(prefs.draft.quietEndMinute)}
                        onChange={handleQuietEndChange}
                      />
                    </label>
                    <span className="notification-preferences__time-hint">(hora de México)</span>
                  </div>
                )}
              </div>

              <div className="notification-preferences__setting-grid">
                <div className="notification-preferences__setting">
                  <div className="notification-preferences__setting-head">
                    <div className="notification-preferences__setting-copy">
                      <span className="notification-preferences__setting-name">Tope diario</span>
                      <span className="notification-preferences__setting-desc">
                        Máximo de pushes no críticos por día (1 a 50).
                      </span>
                    </div>
                    <input
                      type="number"
                      className="form-group__input notification-preferences__number-input"
                      min={1}
                      max={50}
                      step={1}
                      value={prefs.draft.dailyCap}
                      onChange={handleDailyCapChange}
                      aria-label="Tope diario de pushes"
                    />
                  </div>
                </div>

                <div className="notification-preferences__setting">
                  <div className="notification-preferences__setting-head">
                    <div className="notification-preferences__setting-copy">
                      <span className="notification-preferences__setting-name">Hora del resumen</span>
                      <span className="notification-preferences__setting-desc">
                        Cuándo llega el resumen diario si hay pendientes.
                      </span>
                    </div>
                    <input
                      type="time"
                      className="form-group__input notification-preferences__time-input"
                      value={minuteOfDayToTimeString(prefs.draft.digestHourMinute)}
                      onChange={handleDigestHourChange}
                      aria-label="Hora del resumen diario"
                    />
                  </div>
                </div>
              </div>
            </div>

            {/* Nivel por quiniela */}
            <div className="notification-preferences__group">
              <h4 className="notification-preferences__group-title">Tus quinielas</h4>
              {prefs.quinielas.length === 0 ? (
                <p className="notification-preferences__state">No estás en ninguna quiniela aún.</p>
              ) : (
                <ul className="notification-preferences__quinielas">
                  {prefs.quinielas.map((quiniela) => (
                    <li key={quiniela.quinielaId} className="notification-preferences__quiniela">
                      <span className="notification-preferences__quiniela-name">
                        {quiniela.quinielaName}
                      </span>
                      <div
                        className="notification-preferences__mode-options"
                        role="group"
                        aria-label={`Nivel de notificaciones de ${quiniela.quinielaName}`}
                      >
                        {LEVEL_OPTIONS.map((option) => (
                          <button
                            key={option.value}
                            type="button"
                            className={`notification-preferences__mode-btn ${
                              quiniela.level === option.value
                                ? 'notification-preferences__mode-btn--active'
                                : ''
                            } ${option.value === 'MUTED' && quiniela.level === 'MUTED'
                              ? 'notification-preferences__mode-btn--muted'
                              : ''
                            }`}
                            onClick={() => void prefs.setQuinielaLevel(quiniela.quinielaId, option.value)}
                            disabled={prefs.savingQuinielaId !== null}
                            aria-pressed={quiniela.level === option.value}
                          >
                            {option.label}
                          </button>
                        ))}
                      </div>
                      {quiniela.level === 'MUTED' && (
                        <p className="notification-preferences__quiniela-notice">
                          <AlertCircle size={13} aria-hidden="true" />
                          <span>Si no llenas tus picks, se autollenan al azar.</span>
                        </p>
                      )}
                    </li>
                  ))}
                </ul>
              )}
              {prefs.quinielaError && (
                <p className="notification-preferences__feedback notification-preferences__feedback--error">
                  <AlertCircle size={14} aria-hidden="true" />
                  <span>{prefs.quinielaError}</span>
                </p>
              )}
            </div>

            {/* Guardar */}
            <div className="notification-preferences__footer">
              <div className="notification-preferences__feedback-col">
                {prefs.saveSuccess && (
                  <p className="notification-preferences__feedback notification-preferences__feedback--success">
                    <CheckCircle2 size={14} aria-hidden="true" />
                    <span>Preferencias guardadas.</span>
                  </p>
                )}
                {prefs.saveError && (
                  <p className="notification-preferences__feedback notification-preferences__feedback--error">
                    <AlertCircle size={14} aria-hidden="true" />
                    <span>{prefs.saveError}</span>
                  </p>
                )}
              </div>
              <div className="notification-preferences__footer-actions">
                {prefs.isDirty && (
                  <button
                    type="button"
                    className="btn btn--secondary btn--sm"
                    onClick={prefs.discardChanges}
                    disabled={prefs.isSaving}
                  >
                    <RotateCcw size={14} aria-hidden="true" />
                    <span>Descartar</span>
                  </button>
                )}
                <button
                  type="button"
                  className="btn btn--primary btn--sm"
                  onClick={() => void prefs.save()}
                  disabled={!prefs.isDirty || prefs.isSaving}
                >
                  {prefs.isSaving ? (
                    <Loader2 size={14} className="spin" aria-hidden="true" />
                  ) : (
                    <Save size={14} aria-hidden="true" />
                  )}
                  <span>{prefs.isSaving ? 'Guardando...' : 'Guardar cambios'}</span>
                </button>
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  );
};
