import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { useSelector } from 'react-redux';
import type { RootState } from '../../store';
import {
  useGetQuinielasQuery,
  useGetSeasonsQuery,
  useGetWeeksBySeasonQuery,
} from '../../services/api';
import { resolveQuinielaSeason } from '../../utils/quinielaSeason';

/**
 * Indica si la última jornada calificada (SCORED) de la quiniela activa aún no se ha visto
 * en el Boletín. Compartido por `DesktopSidebar` y `BottomNav`.
 * Al entrar a `/bulletin` se marca como leída en `localStorage`.
 */
export function useUnreadBulletin(): boolean {
  const location = useLocation();
  const isAuthenticated = useSelector((state: RootState) => state.auth.isAuthenticated);
  const activeQuinielaId = useSelector((state: RootState) => state.quiniela.activeQuinielaId);

  const { data: quinielasResponse } = useGetQuinielasQuery(undefined, { skip: !isAuthenticated });
  const quinielas = quinielasResponse?.data || [];
  const activeQuiniela = quinielas.find((q) => q.id === activeQuinielaId) || quinielas[0];
  const leagueId = activeQuiniela?.leagueId;

  const { data: seasonsData } = useGetSeasonsQuery(leagueId, { skip: !leagueId });
  // SPEC-033 (R-13): la temporada de la quiniela activa, no la vigente de la liga
  const seasons = (seasonsData?.data ?? []).filter((s) => s.leagueId === leagueId);
  const currentSeason = resolveQuinielaSeason(seasons, activeQuiniela?.seasonId);

  const { data: weeksData } = useGetWeeksBySeasonQuery(currentSeason?.id!, {
    skip: !currentSeason?.id,
  });
  const weeks = weeksData?.data ?? [];

  const scoredWeeks = weeks.filter((w) => w.status?.toUpperCase() === 'SCORED');
  const latestScoredWeek =
    scoredWeeks.length > 0
      ? scoredWeeks.reduce(
          (latest, current) => (current.weekNumber > latest.weekNumber ? current : latest),
          scoredWeeks[0]
        )
      : null;

  const quinielaKey = activeQuinielaId || activeQuiniela?.id;
  const storageKey = quinielaKey ? `picksports_last_seen_bulletin_${quinielaKey}` : null;
  const latestWeekId = latestScoredWeek ? String(latestScoredWeek.id) : null;
  const isOnBulletin = location.pathname === '/bulletin';

  useEffect(() => {
    if (isOnBulletin && storageKey && latestWeekId) {
      localStorage.setItem(storageKey, latestWeekId);
    }
  }, [isOnBulletin, storageKey, latestWeekId]);

  if (!storageKey || !latestWeekId || isOnBulletin) return false;
  return localStorage.getItem(storageKey) !== latestWeekId;
}
