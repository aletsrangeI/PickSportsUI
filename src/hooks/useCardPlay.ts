import { useRef } from 'react';
import {
  useChooseReservedPickMutation,
  useGetCardPlayQuery,
  usePlayCardMutation,
} from '../services/api';
import type { UseCardRequest } from '../types';

const DEFAULT_ERROR = 'No se pudo completar la acción.';

/** Texto de un pick: «EMPATE» se muestra como «Empate»; el resto, la abreviatura. */
export function pickLabel(pickAbbr: string | null | undefined): string {
  if (!pickAbbr) return '—';
  return pickAbbr === 'EMPATE' ? 'Empate' : pickAbbr;
}

/** Puntos de una carta: null = «Por calificar»; si no, con signo. */
export function pointsLabel(points: number | null): string {
  if (points === null) return 'Por calificar';
  const unit = Math.abs(points) === 1 ? 'pt' : 'pts';
  return `${points > 0 ? '+' : ''}${points} ${unit}`;
}

/** Mensaje que muestra la interfaz: el del servidor (HTTP o isSuccess=false) o uno genérico. */
export function cardErrorMessage(err: unknown): string {
  const e = err as { data?: { message?: string }; message?: string } | null;
  return e?.data?.message || e?.message || DEFAULT_ERROR;
}

/**
 * Estado de jugar cartas de una quiniela (SPEC-032 entrega 2).
 * Sin weekId, el servidor elige la jornada vigente. Las acciones lanzan Error con el mensaje
 * del servidor para que el componente que las llama lo muestre.
 */
export function useCardPlay(quinielaId: number, weekId?: number) {
  const query = useGetCardPlayQuery(
    { quinielaId, weekId },
    { skip: quinielaId === 0 },
  );
  const [playCardMutation, playState] = usePlayCardMutation();
  const [chooseMutation, chooseState] = useChooseReservedPickMutation();

  // La referencia bloquea un segundo envío antes de que el render marque isLoading.
  const playingRef = useRef(false);
  const choosingRef = useRef(false);

  const state = query.data?.isSuccess ? query.data.data : null;

  const playCard = async (body: UseCardRequest): Promise<void> => {
    if (playingRef.current) return;
    playingRef.current = true;
    try {
      const res = await playCardMutation({ quinielaId, body }).unwrap();
      if (!res.isSuccess) throw new Error(res.message || DEFAULT_ERROR);
    } catch (err) {
      throw new Error(cardErrorMessage(err));
    } finally {
      playingRef.current = false;
    }
  };

  const chooseReservedPick = async (useId: number, pickAbbr: string): Promise<void> => {
    if (choosingRef.current) return;
    choosingRef.current = true;
    try {
      const res = await chooseMutation({ quinielaId, useId, pickAbbr }).unwrap();
      if (!res.isSuccess) throw new Error(res.message || DEFAULT_ERROR);
    } catch (err) {
      throw new Error(cardErrorMessage(err));
    } finally {
      choosingRef.current = false;
    }
  };

  return {
    state,
    isLoading: query.isLoading,
    isError: query.isError,
    refetch: query.refetch,
    playCard,
    isPlaying: playState.isLoading,
    chooseReservedPick,
    isChoosing: chooseState.isLoading,
  };
}
