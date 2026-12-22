import { useState, useEffect, useCallback } from 'react';
import { useSelector } from 'react-redux';
import type { RootState } from '../store';
import {
  useGetQuinielasQuery,
  useGetSeasonsQuery,
  useGetWeeksBySeasonQuery,
  useGetBulletinQuery,
  useUpdateBulletinAnnouncementMutation,
  useRegenerateBulletinChronicleMutation,
  useUpdateBulletinChronicleMutation,
} from '../services/api';
import { resolveQuinielaSeason } from '../utils/quinielaSeason';

/** Temporada/jornada elegidas a mano, válidas solo para la quiniela en la que se eligieron (SPEC-033). */
interface ManualPick {
  quinielaId: number;
  seasonId?: number;
  weekId?: number | null;
}

export const useBulletin = () => {
  const [manualPick, setManualPick] = useState<ManualPick | null>(null);
  const [isEditingAnnouncement, setIsEditingAnnouncement] = useState(false);
  const [announcementDraft, setAnnouncementDraft] = useState('');
  const [isEditingChronicle, setIsEditingChronicle] = useState(false);
  const [headlineDraft, setHeadlineDraft] = useState('');
  const [chronicleDraft, setChronicleDraft] = useState('');

  const activeQuinielaId = useSelector((state: RootState) => state.quiniela.activeQuinielaId);
  const currentUser = useSelector((state: RootState) => state.auth.user);

  const { data: quinielasResponse } = useGetQuinielasQuery();
  const quinielas = quinielasResponse?.data || [];
  const activeQuiniela = quinielas.find((q) => q.id === activeQuinielaId) || quinielas[0];
  const quinielaId = activeQuiniela?.id || 0;

  const isOwnerOrAdmin =
    currentUser?.role?.toUpperCase() === 'ADMIN' ||
    activeQuiniela?.userRole === 'OWNER' ||
    activeQuiniela?.userRole === 'ADMIN';

  const { data: seasonsData } = useGetSeasonsQuery(activeQuiniela?.leagueId, {
    skip: !activeQuiniela?.leagueId,
  });
  // SPEC-033 (R-13): temporadas de la liga de la quiniela activa; la elegida a mano solo vale en su quiniela
  const seasons = (seasonsData?.data ?? []).filter((s) => s.leagueId === activeQuiniela?.leagueId);
  const pick = manualPick?.quinielaId === quinielaId ? manualPick : null;
  const defaultSeason = resolveQuinielaSeason(seasons, activeQuiniela?.seasonId);
  const selectedSeasonId = pick?.seasonId ?? defaultSeason?.id ?? null;
  const selectedWeekId = pick?.weekId ?? null;

  const { data: weeksData } = useGetWeeksBySeasonQuery(selectedSeasonId!, {
    skip: !selectedSeasonId,
  });
  const weeks = (weeksData?.data ?? []).filter((week) => week.status?.toUpperCase() === 'SCORED');

  // Por defecto el boletín resuelve del lado del servidor la última jornada SCORED;
  // el selector solo fuerza un weekId cuando el usuario navega el histórico.
  useEffect(() => {
    if (weeks.length > 0 && selectedWeekId !== null && !weeks.some((w) => w.id === selectedWeekId)) {
      setManualPick((prev) => (prev ? { ...prev, weekId: null } : prev));
    }
  }, [weeks, selectedWeekId]);

  const {
    data: bulletinResponse,
    isLoading: isLoadingBulletin,
    isFetching,
    isError: isBulletinError,
    refetch: refetchBulletin,
  } = useGetBulletinQuery({ quinielaId, weekId: selectedWeekId ?? undefined }, { skip: !quinielaId });

  const bulletin = bulletinResponse?.data;

  useEffect(() => {
    if (bulletin && !isEditingAnnouncement) {
      setAnnouncementDraft(bulletin.adminAnnouncement ?? '');
    }
  }, [bulletin, isEditingAnnouncement]);

  useEffect(() => {
    if (bulletin && !isEditingChronicle) {
      setHeadlineDraft(bulletin.headline ?? '');
      setChronicleDraft(bulletin.chronicle ?? '');
    }
  }, [bulletin, isEditingChronicle]);

  const [updateAnnouncement, { isLoading: isSavingAnnouncement }] =
    useUpdateBulletinAnnouncementMutation();

  const [regenerateChronicle, { isLoading: isRegeneratingChronicle }] =
    useRegenerateBulletinChronicleMutation();

  const [updateChronicle, { isLoading: isSavingChronicle }] =
    useUpdateBulletinChronicleMutation();

  const handleSaveAnnouncement = useCallback(async () => {
    if (!quinielaId || !bulletin) return;
    const trimmed = announcementDraft.trim();
    try {
      await updateAnnouncement({
        quinielaId,
        weekId: bulletin.weekId,
        announcement: trimmed.length > 0 ? trimmed : null,
      }).unwrap();
      setIsEditingAnnouncement(false);
    } catch (err) {
      console.error('Error al guardar el anuncio:', err);
    }
  }, [quinielaId, bulletin, announcementDraft, updateAnnouncement]);

  const handleRegenerateChronicle = useCallback(async () => {
    if (!quinielaId || !bulletin) return;
    try {
      await regenerateChronicle({
        quinielaId,
        weekId: bulletin.weekId,
      }).unwrap();
    } catch (err) {
      console.error('Error al regenerar la crónica:', err);
    }
  }, [quinielaId, bulletin, regenerateChronicle]);

  const handleSaveChronicle = useCallback(async () => {
    if (!quinielaId || !bulletin) return;
    try {
      await updateChronicle({
        quinielaId,
        weekId: bulletin.weekId,
        headline: headlineDraft.trim() || null,
        chronicle: chronicleDraft.trim() || null,
      }).unwrap();
      setIsEditingChronicle(false);
    } catch (err) {
      console.error('Error al guardar la crónica:', err);
    }
  }, [quinielaId, bulletin, headlineDraft, chronicleDraft, updateChronicle]);

  const handleSelectWeek = useCallback((weekId: number | null) => {
    setManualPick((prev) => ({
      quinielaId,
      seasonId: prev?.quinielaId === quinielaId ? prev.seasonId : undefined,
      weekId,
    }));
    setIsEditingAnnouncement(false);
    setIsEditingChronicle(false);
  }, [quinielaId]);

  return {
    quinielaId,
    activeQuiniela,
    seasons,
    weeks,
    selectedSeasonId,
    selectedWeekId,
    bulletin,
    isLoadingBulletin: isLoadingBulletin || isFetching,
    isBulletinError: isBulletinError && !bulletin,
    refetchBulletin,
    isOwnerOrAdmin,
    isEditingAnnouncement,
    announcementDraft,
    isSavingAnnouncement,
    isEditingChronicle,
    headlineDraft,
    chronicleDraft,
    isRegeneratingChronicle,
    isSavingChronicle,
    setSelectedSeasonId: (seasonId: number) => {
      setManualPick({ quinielaId, seasonId, weekId: null });
    },
    handleSelectWeek,
    setIsEditingAnnouncement,
    setAnnouncementDraft,
    handleSaveAnnouncement,
    setIsEditingChronicle,
    setHeadlineDraft,
    setChronicleDraft,
    handleRegenerateChronicle,
    handleSaveChronicle,
  };
};
