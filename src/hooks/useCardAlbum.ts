import { useMemo, useState } from 'react';
import { useSelector } from 'react-redux';
import type { RootState } from '../store';
import { useGetCardAlbumQuery, useGetQuinielasQuery } from '../services/api';
import type { CardDto, CardPackDto, Quiniela } from '../types';

export type CardFilter = 'all' | 'missing' | 'duplicates' | 'rare';

/** Quiniela activa; si no hay una activa, la primera (mismo criterio que Premios). */
export function useActiveQuiniela() {
  const activeQuinielaId = useSelector((state: RootState) => state.quiniela.activeQuinielaId);
  const { data, isLoading, isError, refetch } = useGetQuinielasQuery();
  const quinielas = data?.data ?? [];
  const quiniela: Quiniela | undefined =
    quinielas.find((q) => q.id === activeQuinielaId) ?? quinielas[0];

  return { quiniela, quinielasLoaded: data !== undefined, isLoading, isError, refetch };
}

/** Cumple el filtro del álbum. Las comunes y las raras se ordenan por número en la lista. */
export function matchesCardFilter(card: CardDto, filter: CardFilter): boolean {
  switch (filter) {
    case 'missing':
      return card.copies === 0;
    case 'duplicates':
      return card.copies > 1;
    case 'rare':
      return card.rarity !== 'COMMON';
    default:
      return true;
  }
}

/** Álbum de la quiniela activa, sobres sin abrir y lista filtrada (SPEC-032). */
export function useCardAlbum() {
  const { quiniela, quinielasLoaded, isLoading: isQuinielasLoading } = useActiveQuiniela();
  const quinielaId = quiniela?.id ?? 0;
  const [filter, setFilter] = useState<CardFilter>('all');

  const {
    data: albumResponse,
    isLoading: isAlbumLoading,
    isError: isAlbumError,
    isFetching,
    refetch,
  } = useGetCardAlbumQuery(quinielaId, { skip: quinielaId === 0 });

  const album = albumResponse?.data ?? null;

  // El servidor ya ordena los sobres sin abrir primero; aquí solo los separamos.
  const unopenedPacks: CardPackDto[] = useMemo(
    () => (album?.packs ?? []).filter((p) => p.openedAt == null),
    [album]
  );

  const cards: CardDto[] = album?.cards ?? [];

  const filteredCommons = useMemo(
    () => cards.filter((c) => c.rarity === 'COMMON' && matchesCardFilter(c, filter)),
    [cards, filter]
  );
  const filteredRares = useMemo(
    () => cards.filter((c) => c.rarity !== 'COMMON' && matchesCardFilter(c, filter)),
    [cards, filter]
  );

  return {
    quiniela,
    quinielaId,
    album,
    /** Carga inicial de quinielas o del álbum. */
    isLoading: isQuinielasLoading || (quinielaId !== 0 && isAlbumLoading),
    isFetching,
    isError: isAlbumError,
    /** Terminó de cargar las quinielas y no hay ninguna. */
    hasNoQuiniela: quinielasLoaded && quinielaId === 0,
    refetch,
    filter,
    setFilter,
    unopenedPacks,
    filteredCommons,
    filteredRares,
    filteredCount: filteredCommons.length + filteredRares.length,
  };
}
