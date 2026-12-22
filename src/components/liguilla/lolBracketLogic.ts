import type { LiguillaNode, LiguillaRound } from '../../types';

const LOL_FORMAT_CODES = new Set(['LOL_DOUBLE_ELIM', 'LOL_SINGLE_ELIM']);

/** Indica si el código de formato corresponde a una llave de League of Legends basada en grafo. */
export const isLolFormat = (formatCode?: string | null): boolean =>
  Boolean(formatCode && LOL_FORMAT_CODES.has(formatCode));

/** Devuelve el pick de la ronda que pertenece a los participantes del nodo, o null si no hay ninguno. */
export const winnerOfNode = (participants: number[], picksOfRound: number[]): number | null => {
  const found = picksOfRound.find((id) => participants.includes(id));
  return found ?? null;
};

const addUnique = (target: number[], teamId: number | undefined): void => {
  if (teamId !== undefined && !target.includes(teamId)) {
    target.push(teamId);
  }
};

/**
 * Deriva los teamId posibles por nodeNumber procesando las rondas en orden ascendente.
 * Espejo puro de la lógica de grafo del servidor.
 */
export const deriveParticipants = (
  nodes: LiguillaNode[],
  rounds: LiguillaRound[],
  picksByRound: Record<string, number[]>
): Map<number, number[]> => {
  const result = new Map<number, number[]>();
  const nodeByNumber = new Map<number, LiguillaNode>();
  const nodesByRound = new Map<string, LiguillaNode[]>();

  for (const node of nodes) {
    nodeByNumber.set(node.nodeNumber, node);
    const list = nodesByRound.get(node.round) ?? [];
    list.push(node);
    nodesByRound.set(node.round, list);
  }

  for (const list of nodesByRound.values()) {
    list.sort((a, b) => a.nodeNumber - b.nodeNumber);
  }

  const sortedRounds = [...rounds].sort((a, b) => a.order - b.order);

  for (const round of sortedRounds) {
    const roundNodes = nodesByRound.get(round.code) ?? [];

    for (const node of roundNodes) {
      const incoming = node.incoming ?? [];
      const participants: number[] = [];

      if (incoming.length === 0) {
        addUnique(participants, node.teamA?.teamId);
        addUnique(participants, node.teamB?.teamId);
        result.set(node.nodeNumber, participants);
        continue;
      }

      // Equipos que ocupan ranura por resolución oficial de alguna arista entrante.
      const resolvedEdgeTeams = new Set<number>();
      for (const edge of incoming) {
        const source = nodeByNumber.get(edge.fromNodeNumber);
        if (!source || !source.isResolved || !source.winnerTeam) continue;
        resolvedEdgeTeams.add(source.winnerTeam.teamId);
        if (source.teamA && source.teamA.teamId !== source.winnerTeam.teamId) {
          resolvedEdgeTeams.add(source.teamA.teamId);
        }
        if (source.teamB && source.teamB.teamId !== source.winnerTeam.teamId) {
          resolvedEdgeTeams.add(source.teamB.teamId);
        }
      }

      // Slots sin arista: equipos oficiales del nodo que no provienen de una arista resuelta.
      for (const officialTeam of [node.teamA, node.teamB]) {
        if (officialTeam && !resolvedEdgeTeams.has(officialTeam.teamId)) {
          addUnique(participants, officialTeam.teamId);
        }
      }

      // Participantes proyectados desde las aristas entrantes según los picks del usuario.
      for (const edge of incoming) {
        const source = nodeByNumber.get(edge.fromNodeNumber);
        if (!source) continue;

        const sourceParticipants = result.get(source.nodeNumber) ?? [];
        const sourcePicks = picksByRound[source.round] ?? [];
        const sourceWinner = winnerOfNode(sourceParticipants, sourcePicks);
        if (sourceWinner === null) continue;

        if (edge.kind === 'winner') {
          addUnique(participants, sourceWinner);
        } else if (edge.kind === 'loser') {
          const sourceLoser = sourceParticipants.find((id) => id !== sourceWinner);
          addUnique(participants, sourceLoser);
        }
      }

      result.set(node.nodeNumber, participants);
    }
  }

  return result;
};

/**
 * Limpia en orden ascendente de ronda las elecciones que dejaron de ser
 * participantes válidos de algún nodo de su ronda (poda dependientes aguas abajo).
 */
export const prunePicks = (
  nodes: LiguillaNode[],
  rounds: LiguillaRound[],
  picksByRound: Record<string, number[]>
): Record<string, number[]> => {
  const sortedRounds = [...rounds].sort((a, b) => a.order - b.order);
  const pruned: Record<string, number[]> = {};

  for (const round of sortedRounds) {
    const participantsMap = deriveParticipants(nodes, sortedRounds, pruned);
    const roundNodes = nodes
      .filter((n) => n.round === round.code)
      .sort((a, b) => a.nodeNumber - b.nodeNumber);

    const allowed = new Set<number>();
    for (const node of roundNodes) {
      for (const teamId of participantsMap.get(node.nodeNumber) ?? []) {
        allowed.add(teamId);
      }
    }

    const rawPicks = picksByRound[round.code] ?? [];
    const seenNodes = new Set<number>();
    const kept: number[] = [];

    for (const teamId of rawPicks) {
      if (!allowed.has(teamId) || kept.includes(teamId)) continue;
      const ownerNode = roundNodes.find((n) =>
        (participantsMap.get(n.nodeNumber) ?? []).includes(teamId)
      );
      if (ownerNode && !seenNodes.has(ownerNode.nodeNumber)) {
        seenNodes.add(ownerNode.nodeNumber);
        kept.push(teamId);
      }
    }

    pruned[round.code] = kept;
  }

  return pruned;
};

/** Verifica que cada nodo de todas las rondas tenga exactamente un pick válido. */
export const isBracketComplete = (
  nodes: LiguillaNode[],
  rounds: LiguillaRound[],
  picksByRound: Record<string, number[]>
): boolean => {
  if (rounds.length === 0 || nodes.length === 0) return false;

  const participantsMap = deriveParticipants(nodes, rounds, picksByRound);

  return rounds.every((round) => {
    const roundNodes = nodes.filter((n) => n.round === round.code);
    if (roundNodes.length === 0) return false;

    const picksOfRound = picksByRound[round.code] ?? [];
    if (picksOfRound.length !== roundNodes.length) return false;
    if (new Set(picksOfRound).size !== roundNodes.length) return false;

    return roundNodes.every(
      (node) => winnerOfNode(participantsMap.get(node.nodeNumber) ?? [], picksOfRound) !== null
    );
  });
};
