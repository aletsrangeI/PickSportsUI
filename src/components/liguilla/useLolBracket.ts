import { useState } from 'react';
import { useSubmitLiguillaPicksMutation } from '../../services/api';
import type { LiguillaNode, LiguillaOverview, LiguillaRound, LiguillaTeam } from '../../types';
import {
  deriveParticipants,
  isBracketComplete,
  prunePicks,
  winnerOfNode,
} from './lolBracketLogic';

type PicksByRound = Record<string, number[]>;

interface ApiErrorShape {
  data?: { message?: string };
  message?: string;
}

const extractErrorMessage = (err: unknown, fallback: string): string => {
  const e = err as ApiErrorShape | null;
  return e?.data?.message || e?.message || fallback;
};

const byOrder = (a: LiguillaRound, b: LiguillaRound) => a.order - b.order;

/**
 * Hook de la llave de League of Legends basada en grafo: estado de picks por cruce,
 * poda de dependientes en cascada, participantes derivados, completitud y envío.
 */
export function useLolBracket(quinielaId: number | undefined, overview: LiguillaOverview | undefined) {
  const [submitPicks, { isLoading: submitting }] = useSubmitLiguillaPicksMutation();
  const [localPicks, setLocalPicks] = useState<PicksByRound>({});
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const rounds = [...(overview?.rounds ?? [])].sort(byOrder);
  const nodes = overview?.nodes ?? [];
  const userBracket = overview?.userBracket;
  const isLocked = Boolean(userBracket);

  const teamMap: Record<number, LiguillaTeam> = {};
  for (const team of overview?.qualifiedTeams ?? []) {
    teamMap[team.teamId] = team;
  }
  for (const node of nodes) {
    if (node.teamA) teamMap[node.teamA.teamId] = node.teamA;
    if (node.teamB) teamMap[node.teamB.teamId] = node.teamB;
    if (node.winnerTeam) teamMap[node.winnerTeam.teamId] = node.winnerTeam;
  }

  const groupedNodes: Record<string, LiguillaNode[]> = {};
  for (const round of rounds) {
    groupedNodes[round.code] = nodes
      .filter((n) => n.round === round.code)
      .sort((a, b) => a.nodeNumber - b.nodeNumber);
  }

  const picksByRound: PicksByRound = isLocked
    ? (userBracket?.picksByRound ?? {})
    : prunePicks(nodes, rounds, localPicks);

  const participantsMap = deriveParticipants(nodes, rounds, picksByRound);

  const participantsOf = (nodeNumber: number): LiguillaTeam[] =>
    (participantsMap.get(nodeNumber) ?? [])
      .map((id) => teamMap[id])
      .filter((team): team is LiguillaTeam => Boolean(team));

  const pickOfNode = (nodeNumber: number): number | null => {
    const node = nodes.find((n) => n.nodeNumber === nodeNumber);
    if (!node) return null;
    return winnerOfNode(participantsMap.get(nodeNumber) ?? [], picksByRound[node.round] ?? []);
  };

  const selectWinner = (nodeNumber: number, teamId: number) => {
    if (isLocked) return;
    const node = nodes.find((n) => n.nodeNumber === nodeNumber);
    if (!node) return;

    const participants = participantsMap.get(nodeNumber) ?? [];
    if (!participants.includes(teamId)) return;

    const current = picksByRound[node.round] ?? [];
    const previousPick = winnerOfNode(participants, current);
    const withoutNodePick =
      previousPick !== null ? current.filter((id) => id !== previousPick) : current;
    const next = previousPick === teamId ? withoutNodePick : [...withoutNodePick, teamId];

    setLocalPicks(prunePicks(nodes, rounds, { ...picksByRound, [node.round]: next }));
  };

  const isComplete = isBracketComplete(nodes, rounds, picksByRound);

  const submit = async (): Promise<boolean> => {
    if (isLocked || !isComplete || !quinielaId) return false;
    setErrorMessage(null);
    try {
      const result = await submitPicks({ quinielaId, data: { picksByRound } }).unwrap();
      if (!result.isSuccess) {
        setErrorMessage(result.message || 'Error al confirmar el pronóstico');
        return false;
      }
      return true;
    } catch (err: unknown) {
      setErrorMessage(extractErrorMessage(err, 'Error al registrar el pronóstico.'));
      return false;
    }
  };

  return {
    rounds,
    teamMap,
    groupedNodes,
    picksByRound,
    isLocked,
    isComplete,
    submitting,
    errorMessage,
    participantsOf,
    pickOfNode,
    selectWinner,
    submit,
  };
}

export type LolBracketState = ReturnType<typeof useLolBracket>;
