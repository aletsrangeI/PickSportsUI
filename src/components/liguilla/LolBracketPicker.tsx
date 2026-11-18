import React from 'react';
import { AlertCircle, Check, Crown, Lock, Shield, Trophy, Zap } from 'lucide-react';
import type { LiguillaNode, LiguillaTeam } from '../../types';
import type { LolBracketState } from './useLolBracket';
import './LolBracketPicker.css';

const FORMAT_SUBTITLES: Record<string, string> = {
  LOL_DOUBLE_ELIM: 'Doble eliminación',
  LOL_SINGLE_ELIM: 'Eliminación simple',
};

const triggerHaptic = () => {
  if (typeof window !== 'undefined' && 'vibrate' in navigator) {
    try {
      navigator.vibrate(15);
    } catch {
      // Ignorar si el navegador no permite vibración
    }
  }
};

interface TeamLogoProps {
  team: LiguillaTeam;
  className: string;
  imgClassName: string;
}

const TeamLogo: React.FC<TeamLogoProps> = ({ team, className, imgClassName }) => (
  <div className={className}>
    {team.logoUrl ? (
      <img
        src={team.logoUrl}
        alt={team.shortName || team.name}
        className={imgClassName}
        loading="lazy"
      />
    ) : (
      <Shield size={18} />
    )}
  </div>
);

interface NodeCardProps {
  node: LiguillaNode;
  participants: LiguillaTeam[];
  pickedTeamId: number | null;
  pickedTeam?: LiguillaTeam;
  isReadOnly: boolean;
  onSelect: (nodeNumber: number, teamId: number) => void;
}

const NodeCard: React.FC<NodeCardProps> = ({
  node,
  participants,
  pickedTeamId,
  pickedTeam,
  isReadOnly,
  onSelect,
}) => {
  const sideClass =
    node.side === 'upper'
      ? 'lol-bracket__node--upper'
      : node.side === 'lower'
        ? 'lol-bracket__node--lower'
        : '';
  const resolvedClass = node.isResolved ? 'lol-bracket__node--resolved' : '';
  const nodeTitle = node.label || `Cruce ${node.nodeNumber}`;

  const officialTeamA = node.teamA;
  const officialTeamB = node.teamB;
  const officialWinnerId = node.isResolved ? node.winnerTeam?.teamId : undefined;

  const participantIds = new Set(participants.map((t) => t.teamId));
  const showOfficialPair = Boolean(
    officialTeamA &&
      officialTeamB &&
      (!participantIds.has(officialTeamA.teamId) || !participantIds.has(officialTeamB.teamId))
  );

  return (
    <article className={`lol-bracket__node ${sideClass} ${resolvedClass}`.trim()}>
      <header className="lol-bracket__node-header">
        <div className="lol-bracket__node-title-row">
          <span className="lol-bracket__node-label">{nodeTitle}</span>
          {node.side && (
            <span className={`lol-bracket__side-badge lol-bracket__side-badge--${node.side}`}>
              {node.side === 'upper' ? 'Superior' : 'Inferior'}
            </span>
          )}
        </div>

        {node.isResolved && node.winnerTeam && (
          <div className="lol-bracket__official-result">
            <Trophy size={12} />
            <span>
              Ganador oficial: <strong>{node.winnerTeam.shortName || node.winnerTeam.name}</strong>
            </span>
          </div>
        )}
      </header>

      {showOfficialPair && officialTeamA && officialTeamB && (
        <div className="lol-bracket__official-matchup">
          <span className="lol-bracket__official-matchup-label">Cruce oficial:</span>
          <span className="lol-bracket__official-team">
            <TeamLogo
              team={officialTeamA}
              className="lol-bracket__mini-logo"
              imgClassName="lol-bracket__mini-logo-img"
            />
            {officialTeamA.shortName || officialTeamA.name}
          </span>
          <span className="lol-bracket__vs-inline">vs</span>
          <span className="lol-bracket__official-team">
            <TeamLogo
              team={officialTeamB}
              className="lol-bracket__mini-logo"
              imgClassName="lol-bracket__mini-logo-img"
            />
            {officialTeamB.shortName || officialTeamB.name}
          </span>
        </div>
      )}

      {participants.length === 0 ? (
        <p className="lol-bracket__waiting">Esperando resultados previos</p>
      ) : (
        <div className="lol-bracket__matchup">
          {participants.map((team, idx) => {
            const isSelected = pickedTeamId === team.teamId;
            const isOfficialWinner = officialWinnerId === team.teamId;
            const isOfficialLoser = Boolean(
              node.isResolved &&
                officialWinnerId !== undefined &&
                officialWinnerId !== team.teamId &&
                (officialTeamA?.teamId === team.teamId || officialTeamB?.teamId === team.teamId)
            );

            const btnClasses = [
              'lol-bracket__team-btn',
              isSelected ? 'lol-bracket__team-btn--selected' : '',
              isOfficialWinner ? 'lol-bracket__team-btn--official-winner' : '',
              isOfficialLoser ? 'lol-bracket__team-btn--official-loser' : '',
            ]
              .filter(Boolean)
              .join(' ');

            return (
              <React.Fragment key={team.teamId}>
                {idx === 1 && <span className="lol-bracket__vs">VS</span>}
                <button
                  type="button"
                  disabled={isReadOnly}
                  aria-pressed={isSelected}
                  className={btnClasses}
                  onClick={() => {
                    triggerHaptic();
                    onSelect(node.nodeNumber, team.teamId);
                  }}
                >
                  <TeamLogo
                    team={team}
                    className="lol-bracket__logo"
                    imgClassName="lol-bracket__logo-img"
                  />
                  <span className="lol-bracket__team-name">{team.shortName || team.name}</span>
                  {team.seed > 0 && (
                    <span className="lol-bracket__team-seed">#{team.seed}</span>
                  )}
                  {isSelected && (
                    <span className="lol-bracket__picked-badge">
                      <Check size={12} /> Elegido
                    </span>
                  )}
                  {isOfficialWinner && (
                    <span className="lol-bracket__winner-badge">
                      <Trophy size={12} /> Oficial
                    </span>
                  )}
                </button>
              </React.Fragment>
            );
          })}

          {participants.length === 1 && (
            <>
              <span className="lol-bracket__vs">VS</span>
              <div className="lol-bracket__waiting-slot">Esperando resultados previos</div>
            </>
          )}
        </div>
      )}

      {pickedTeam && (
        <footer className="lol-bracket__node-footer">
          <span className="lol-bracket__chosen-summary">
            Ganador elegido: <strong>{pickedTeam.shortName || pickedTeam.name}</strong>
          </span>
          {node.isResolved && node.winnerTeam && (
            <span
              className={`lol-bracket__hit-pill ${
                node.winnerTeam.teamId === pickedTeam.teamId
                  ? 'lol-bracket__hit-pill--hit'
                  : 'lol-bracket__hit-pill--miss'
              }`}
            >
              {node.winnerTeam.teamId === pickedTeam.teamId ? 'Acierto' : 'Fallado'}
            </span>
          )}
        </footer>
      )}
    </article>
  );
};

interface LolBracketPickerProps {
  formatCode?: string | null;
  bracket: LolBracketState;
  onSubmit?: () => void;
}

export const LolBracketPicker: React.FC<LolBracketPickerProps> = ({
  formatCode,
  bracket,
  onSubmit,
}) => {
  const {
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
  } = bracket;

  const formatSubtitle = formatCode ? (FORMAT_SUBTITLES[formatCode] ?? '') : '';
  const lastIndex = rounds.length - 1;

  return (
    <div className="lol-bracket">
      {formatSubtitle && <p className="lol-bracket__format">{formatSubtitle}</p>}

      {rounds.map((round, index) => {
        const roundNodes = groupedNodes[round.code] ?? [];
        const selectedCount = (picksByRound[round.code] ?? []).length;
        const isFinal = round.code === 'D0' || (index === lastIndex && rounds.length > 1);
        const roundTitle = round.label || round.code;

        return (
          <section
            key={round.code}
            className={`lol-bracket__round ${isFinal ? 'lol-bracket__round--final' : ''}`}
          >
            <header className="lol-bracket__round-header">
              <span className="lol-bracket__badge">
                {isFinal ? <Crown size={14} /> : <Zap size={14} />} Ronda {round.order} · {round.code}
              </span>
              <h3 className="lol-bracket__title">{roundTitle}</h3>
              <p className="lol-bracket__subtitle">
                Elige {round.winnersToPick}{' '}
                {round.winnersToPick === 1 ? 'ganador' : 'ganadores'}
                {' · '}
                <span className="lol-bracket__counter">
                  {selectedCount}/{round.winnersToPick}
                </span>
                {' · '}+{round.pointsPerHit} pts por acierto
              </p>
            </header>

            <div className="lol-bracket__nodes">
              {roundNodes.map((node) => {
                const participants = participantsOf(node.nodeNumber);
                const pickedTeamId = pickOfNode(node.nodeNumber);
                const pickedTeam = pickedTeamId !== null ? teamMap[pickedTeamId] : undefined;

                return (
                  <NodeCard
                    key={node.id}
                    node={node}
                    participants={participants}
                    pickedTeamId={pickedTeamId}
                    pickedTeam={pickedTeam}
                    isReadOnly={isLocked}
                    onSelect={selectWinner}
                  />
                );
              })}
            </div>
          </section>
        );
      })}

      {errorMessage && (
        <div className="lol-bracket__error" role="alert">
          <AlertCircle size={16} />
          <span>{errorMessage}</span>
        </div>
      )}

      {!isLocked && onSubmit && (
        <div className="lol-bracket__submit-bar">
          <button
            type="button"
            disabled={!isComplete || submitting}
            onClick={onSubmit}
            className="lol-bracket__submit-btn"
          >
            <Lock size={18} />
            {submitting ? 'Confirmando...' : 'Confirmar pronóstico'}
          </button>
        </div>
      )}
    </div>
  );
};
