import { useState } from 'react';
import { useSelector } from 'react-redux';
import type { RootState } from '../store';
import {
  useGetNotificationPreferencesQuery,
  useUpdateNotificationPreferencesMutation,
  useSetQuinielaNotificationLevelMutation,
} from '../services/api';
import type {
  NotificationMode,
  NotificationPreferencesDto,
  NotificationPreset,
  QuinielaNotificationLevel,
  QuinielaNotificationSettingDto,
  UpdateNotificationPreferencesRequest,
} from '../types';

/** Campos del DTO que representan el modo de cada categoría. */
export type NotificationModeField =
  | 'modeDeadline'
  | 'modeWeekOpen'
  | 'modeStandings'
  | 'modeRoundup'
  | 'modeResult'
  | 'modeSocial';

/** Llaves de categoría usadas por la UI (ordenadas como en el spec §3.1). */
export type NotificationCategoryKey = 'deadline' | 'weekOpen' | 'standings' | 'roundup' | 'result' | 'social';

export const NOTIFICATION_CATEGORY_KEYS: NotificationCategoryKey[] = [
  'deadline',
  'weekOpen',
  'standings',
  'roundup',
  'result',
  'social',
];

/** Borrador local editable: el DTO sin la lista de quinielas (los niveles se guardan por endpoint propio). */
export type NotificationPreferencesDraft = Omit<NotificationPreferencesDto, 'quinielas'>;

type SelectablePreset = Exclude<NotificationPreset, 'CUSTOM'>;

/** Modos que aplica cada preset (spec §3.2). */
const PRESET_MODES: Record<SelectablePreset, Record<NotificationModeField, NotificationMode>> = {
  ALL: {
    modeDeadline: 'IMMEDIATE',
    modeWeekOpen: 'IMMEDIATE',
    modeStandings: 'IMMEDIATE',
    modeRoundup: 'IMMEDIATE',
    modeResult: 'IMMEDIATE',
    modeSocial: 'IMMEDIATE',
  },
  BALANCED: {
    modeDeadline: 'IMMEDIATE',
    modeWeekOpen: 'IMMEDIATE',
    modeStandings: 'IMMEDIATE',
    modeRoundup: 'IMMEDIATE',
    modeResult: 'DIGEST',
    modeSocial: 'DIGEST',
  },
  ESSENTIAL: {
    modeDeadline: 'IMMEDIATE',
    modeWeekOpen: 'IMMEDIATE',
    modeStandings: 'INBOX_ONLY',
    modeRoundup: 'INBOX_ONLY',
    modeResult: 'INBOX_ONLY',
    modeSocial: 'INBOX_ONLY',
  },
  SILENT: {
    modeDeadline: 'INBOX_ONLY',
    modeWeekOpen: 'INBOX_ONLY',
    modeStandings: 'INBOX_ONLY',
    modeRoundup: 'INBOX_ONLY',
    modeResult: 'INBOX_ONLY',
    modeSocial: 'INBOX_ONLY',
  },
};

const MODE_FIELD_BY_CATEGORY: Record<NotificationCategoryKey, NotificationModeField> = {
  deadline: 'modeDeadline',
  weekOpen: 'modeWeekOpen',
  standings: 'modeStandings',
  roundup: 'modeRoundup',
  result: 'modeResult',
  social: 'modeSocial',
};

/** Copia el borrador con el modo de una categoría sobrescrito; el preset pasa a CUSTOM (spec §3.2). */
const withCategoryMode = (
  draft: NotificationPreferencesDraft,
  category: NotificationCategoryKey,
  mode: NotificationMode
): NotificationPreferencesDraft => {
  switch (MODE_FIELD_BY_CATEGORY[category]) {
    case 'modeDeadline':
      return { ...draft, modeDeadline: mode, preset: 'CUSTOM' };
    case 'modeWeekOpen':
      return { ...draft, modeWeekOpen: mode, preset: 'CUSTOM' };
    case 'modeStandings':
      return { ...draft, modeStandings: mode, preset: 'CUSTOM' };
    case 'modeRoundup':
      return { ...draft, modeRoundup: mode, preset: 'CUSTOM' };
    case 'modeResult':
      return { ...draft, modeResult: mode, preset: 'CUSTOM' };
    case 'modeSocial':
      return { ...draft, modeSocial: mode, preset: 'CUSTOM' };
  }
};

const MAX_MINUTE_OF_DAY = 23 * 60 + 59;

const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));

const toDraft = (prefs: NotificationPreferencesDto): NotificationPreferencesDraft => ({
  preset: prefs.preset,
  modeDeadline: prefs.modeDeadline,
  modeWeekOpen: prefs.modeWeekOpen,
  modeStandings: prefs.modeStandings,
  modeRoundup: prefs.modeRoundup,
  modeResult: prefs.modeResult,
  modeSocial: prefs.modeSocial,
  quietHoursEnabled: prefs.quietHoursEnabled,
  quietStartMinute: prefs.quietStartMinute,
  quietEndMinute: prefs.quietEndMinute,
  dailyCap: prefs.dailyCap,
  digestHourMinute: prefs.digestHourMinute,
});

const isSameDraft = (a: NotificationPreferencesDraft, b: NotificationPreferencesDraft) =>
  a.preset === b.preset &&
  a.modeDeadline === b.modeDeadline &&
  a.modeWeekOpen === b.modeWeekOpen &&
  a.modeStandings === b.modeStandings &&
  a.modeRoundup === b.modeRoundup &&
  a.modeResult === b.modeResult &&
  a.modeSocial === b.modeSocial &&
  a.quietHoursEnabled === b.quietHoursEnabled &&
  a.quietStartMinute === b.quietStartMinute &&
  a.quietEndMinute === b.quietEndMinute &&
  a.dailyCap === b.dailyCap &&
  a.digestHourMinute === b.digestHourMinute;

const extractErrorMessage = (err: unknown, fallback: string): string => {
  const e = err as { data?: { message?: string }; message?: string } | undefined;
  return e?.data?.message || e?.message || fallback;
};

export interface UseNotificationPreferencesReturn {
  isLoading: boolean;
  isError: boolean;
  errorMessage: string | null;
  /** Valores efectivos: borrador local si hay ediciones, si no el estado del servidor. */
  draft: NotificationPreferencesDraft | null;
  isDirty: boolean;
  isSaving: boolean;
  saveError: string | null;
  saveSuccess: boolean;
  /** Aplica un preset (Todo / Equilibrado / Solo lo esencial / Silencio) sobre el borrador. */
  selectPreset: (preset: SelectablePreset) => void;
  categoryModes: Record<NotificationCategoryKey, NotificationMode>;
  /** Cambia el modo de una categoría; el preset pasa a "Personalizado" (CUSTOM). */
  setCategoryMode: (category: NotificationCategoryKey, mode: NotificationMode) => void;
  setQuietHoursEnabled: (enabled: boolean) => void;
  setQuietStartMinute: (minute: number) => void;
  setQuietEndMinute: (minute: number) => void;
  setDailyCap: (cap: number) => void;
  setDigestHourMinute: (minute: number) => void;
  save: () => Promise<boolean>;
  discardChanges: () => void;
  quinielas: QuinielaNotificationSettingDto[];
  /** Cambia el nivel de una quiniela (endpoint dedicado; se aplica de inmediato). */
  setQuinielaLevel: (quinielaId: number, level: QuinielaNotificationLevel) => Promise<boolean>;
  savingQuinielaId: number | null;
  quinielaError: string | null;
  /** Solo si el servidor responde false explícitamente (undefined = aún no cargado o campo ausente). */
  policyActive: boolean | undefined;
}

export const useNotificationPreferences = (): UseNotificationPreferencesReturn => {
  const isAuthenticated = useSelector((state: RootState) => state.auth.isAuthenticated);

  const {
    data: response,
    isLoading,
    isError,
    error,
  } = useGetNotificationPreferencesQuery(undefined, { skip: !isAuthenticated });
  const preferences = response?.data ?? null;

  // Borrador local: null = sin ediciones pendientes (se usa el estado del servidor tal cual).
  const [draft, setDraft] = useState<NotificationPreferencesDraft | null>(null);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [saveSuccess, setSaveSuccess] = useState(false);
  const [savingQuinielaId, setSavingQuinielaId] = useState<number | null>(null);
  const [quinielaError, setQuinielaError] = useState<string | null>(null);
  // Nivel optimista en vuelo: refleja al instante la elección mientras llega el refetch.
  const [pendingLevel, setPendingLevel] = useState<{
    quinielaId: number;
    level: QuinielaNotificationLevel;
  } | null>(null);

  const serverDraft = preferences ? toDraft(preferences) : null;
  const current = draft ?? serverDraft;
  const isDirty = !!draft && !!serverDraft && !isSameDraft(draft, serverDraft);

  const clearFeedback = () => {
    setSaveError(null);
    setSaveSuccess(false);
  };

  const selectPreset = (preset: SelectablePreset) => {
    if (!current) return;
    clearFeedback();
    setDraft({ ...current, preset, ...PRESET_MODES[preset] });
  };

  const setCategoryMode = (category: NotificationCategoryKey, mode: NotificationMode) => {
    if (!current) return;
    clearFeedback();
    setDraft(withCategoryMode(current, category, mode));
  };

  const setQuietHoursEnabled = (enabled: boolean) => {
    if (!current) return;
    clearFeedback();
    setDraft({ ...current, quietHoursEnabled: enabled });
  };

  const setQuietStartMinute = (minute: number) => {
    if (!current) return;
    clearFeedback();
    setDraft({ ...current, quietStartMinute: clamp(Math.round(minute), 0, MAX_MINUTE_OF_DAY) });
  };

  const setQuietEndMinute = (minute: number) => {
    if (!current) return;
    clearFeedback();
    setDraft({ ...current, quietEndMinute: clamp(Math.round(minute), 0, MAX_MINUTE_OF_DAY) });
  };

  const setDailyCap = (cap: number) => {
    if (!current) return;
    clearFeedback();
    setDraft({ ...current, dailyCap: clamp(Math.round(cap), 1, 50) });
  };

  const setDigestHourMinute = (minute: number) => {
    if (!current) return;
    clearFeedback();
    setDraft({ ...current, digestHourMinute: clamp(Math.round(minute), 0, MAX_MINUTE_OF_DAY) });
  };

  const [updatePreferences, { isLoading: isSaving }] = useUpdateNotificationPreferencesMutation();

  const save = async (): Promise<boolean> => {
    if (!current) return false;
    setSaveError(null);
    setSaveSuccess(false);
    try {
      const body: UpdateNotificationPreferencesRequest = {
        preset: current.preset,
        modeDeadline: current.modeDeadline,
        modeWeekOpen: current.modeWeekOpen,
        modeStandings: current.modeStandings,
        modeRoundup: current.modeRoundup,
        modeResult: current.modeResult,
        modeSocial: current.modeSocial,
        quietHoursEnabled: current.quietHoursEnabled,
        quietStartMinute: current.quietStartMinute,
        quietEndMinute: current.quietEndMinute,
        dailyCap: current.dailyCap,
        digestHourMinute: current.digestHourMinute,
      };
      const res = await updatePreferences(body).unwrap();
      if (res.isSuccess && res.data) {
        // Adopta el estado normalizado del servidor (aplicó el preset si no era CUSTOM).
        setDraft(toDraft(res.data));
        setSaveSuccess(true);
        setTimeout(() => setSaveSuccess(false), 5000);
        return true;
      }
      setSaveError(res.message || 'No se pudieron guardar las preferencias.');
      return false;
    } catch (err) {
      setSaveError(extractErrorMessage(err, 'Error de conexión al guardar las preferencias.'));
      return false;
    }
  };

  const discardChanges = () => {
    setDraft(null);
    clearFeedback();
  };

  const [setQuinielaLevelMutation] = useSetQuinielaNotificationLevelMutation();

  const setQuinielaLevel = async (
    quinielaId: number,
    level: QuinielaNotificationLevel
  ): Promise<boolean> => {
    if (savingQuinielaId !== null) return false;
    setQuinielaError(null);
    setPendingLevel({ quinielaId, level });
    setSavingQuinielaId(quinielaId);
    try {
      const res = await setQuinielaLevelMutation({ quinielaId, level }).unwrap();
      if (res.isSuccess) {
        // El nivel optimista se conserva hasta que el refetch (invalidación) confirma en pantalla.
        setSavingQuinielaId(null);
        return true;
      }
      setPendingLevel(null);
      setSavingQuinielaId(null);
      setQuinielaError(res.message || 'No se pudo actualizar el nivel de la quiniela.');
      return false;
    } catch (err) {
      setPendingLevel(null);
      setSavingQuinielaId(null);
      setQuinielaError(
        extractErrorMessage(err, 'Error de conexión al actualizar el nivel de la quiniela.')
      );
      return false;
    }
  };

  const categoryModes: Record<NotificationCategoryKey, NotificationMode> = {
    deadline: current?.modeDeadline ?? 'IMMEDIATE',
    weekOpen: current?.modeWeekOpen ?? 'IMMEDIATE',
    standings: current?.modeStandings ?? 'IMMEDIATE',
    roundup: current?.modeRoundup ?? 'IMMEDIATE',
    result: current?.modeResult ?? 'DIGEST',
    social: current?.modeSocial ?? 'DIGEST',
  };

  const quinielas: QuinielaNotificationSettingDto[] = (preferences?.quinielas ?? []).map((q) =>
    pendingLevel && pendingLevel.quinielaId === q.quinielaId ? { ...q, level: pendingLevel.level } : q
  );

  const errorMessage = isError
    ? extractErrorMessage(error, 'No se pudieron cargar tus preferencias de notificaciones.')
    : null;

  return {
    isLoading,
    isError,
    errorMessage,
    draft: current,
    isDirty,
    isSaving,
    saveError,
    saveSuccess,
    selectPreset,
    categoryModes,
    setCategoryMode,
    setQuietHoursEnabled,
    setQuietStartMinute,
    setQuietEndMinute,
    setDailyCap,
    setDigestHourMinute,
    save,
    discardChanges,
    quinielas,
    setQuinielaLevel,
    savingQuinielaId,
    quinielaError,
    policyActive: preferences?.policyActive,
  };
};
