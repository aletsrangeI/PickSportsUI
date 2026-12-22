import { useSelector } from 'react-redux';
import type { RootState } from '../store';
import { useGetLeaguesQuery } from '../services/api';

/**
 * Indica si la liga indicada tiene como proveedor de datos a PandaScore (esports).
 * Sin liga o sin sesión no hace consultas y devuelve false.
 */
export const useIsPandaScoreLeague = (leagueId?: number | null): boolean => {
  const isAuthenticated = useSelector((state: RootState) => state.auth.isAuthenticated);
  const { data: leaguesResponse } = useGetLeaguesQuery(undefined, {
    skip: !isAuthenticated || leagueId == null,
  });

  if (leagueId == null) return false;

  const league = leaguesResponse?.data?.find((l) => l.id === leagueId);
  return league?.provider === 'PANDASCORE';
};
