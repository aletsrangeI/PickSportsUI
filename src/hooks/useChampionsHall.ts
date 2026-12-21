import { useGetChampionsHallQuery } from '../services/api';

/** Datos del Salón de Campeones (temporadas cerradas de las quinielas del usuario). */
export function useChampionsHall() {
  const query = useGetChampionsHallQuery();
  const seasons = query.data?.data?.seasons ?? [];

  const hasChampions = seasons.some(
    (season) => season.duelChampion !== null || season.quinielaChampion !== null
  );

  const hasChampionsForQuiniela = (quinielaId: number) =>
    seasons.some(
      (season) =>
        season.quinielaId === quinielaId &&
        (season.duelChampion !== null || season.quinielaChampion !== null)
    );

  return {
    seasons,
    isLoading: query.isLoading,
    isError: query.isError,
    isFetching: query.isFetching,
    hasChampions,
    hasChampionsForQuiniela,
  };
}
