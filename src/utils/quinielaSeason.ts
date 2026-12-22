import type { SeasonSummary } from '../types';

/**
 * SPEC-033 (R-13): temporada que muestra una pantalla por defecto.
 * Con quiniela activa manda `Quiniela.seasonId`; si es nulo o no está en la lista,
 * cae a la temporada vigente no finalizada de la liga, luego a la vigente y por último a la primera.
 */
export function resolveQuinielaSeason(
  seasons: SeasonSummary[],
  quinielaSeasonId: number | null | undefined
): SeasonSummary | undefined {
  if (quinielaSeasonId != null) {
    const linked = seasons.find((s) => s.id === quinielaSeasonId);
    if (linked) return linked;
  }
  return (
    seasons.find((s) => s.isCurrent && !s.isFinished) ??
    seasons.find((s) => s.isCurrent) ??
    seasons[0]
  );
}
