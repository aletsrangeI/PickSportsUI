import React, { useRef, useState } from 'react';
import { Trophy, Shield, Lock, Share2, Download, Loader2, Check } from 'lucide-react';
import type { LiguillaBracketDetail, LiguillaNode, LiguillaRound, LiguillaTeam } from '../../types';
import { roundTitleOf } from './GenericBracketRounds';
import { deriveParticipants } from './lolBracketLogic';
import { shareElementAsImage, downloadElementAsImage } from '../../utils/shareImageUtils';
import { DataSourceCredit } from '../common/DataSourceCredit';
import { GlisseModal } from '../common/GlisseModal';

interface PickemPassModalProps {
  bracket: LiguillaBracketDetail;
  teams: Record<number, LiguillaTeam>;
  /** Rondas del formato genérico (NHL/NFL/Champions); si se omite, se usa el bracket Liga MX. */
  rounds?: LiguillaRound[];
  /** Nodos de la llave de un formato de grafo (LoL): los finalistas salen de los participantes de la gran final. */
  nodes?: LiguillaNode[];
  quinielaName?: string;
  /** Liga de la quiniela; sirve para mostrar el crédito del proveedor de datos dentro del boleto. */
  leagueId?: number | null;
  onClose: () => void;
}

export const PickemPassModal: React.FC<PickemPassModalProps> = ({
  bracket,
  teams,
  rounds,
  nodes,
  quinielaName = 'Quiniela Liga MX',
  leagueId,
  onClose,
}) => {
  const passCardRef = useRef<HTMLDivElement>(null);
  const [isSharing, setIsSharing] = useState(false);
  const [isDownloading, setIsDownloading] = useState(false);
  const [feedbackMsg, setFeedbackMsg] = useState<string | null>(null);

  // Bracket genérico: campeón = último pick, finalistas = penúltima ronda, y la ronda anterior como tercer nivel.
  const sortedRounds = rounds ? [...rounds].sort((a, b) => a.order - b.order) : undefined;
  const picksOf = (roundIndex: number): (LiguillaTeam | undefined)[] => {
    const round = sortedRounds?.[roundIndex];
    return round ? (bracket.picksByRound?.[round.code] ?? []).map((id) => teams[id]) : [];
  };
  const lastIndex = (sortedRounds?.length ?? 0) - 1;

  const championTeam = sortedRounds ? picksOf(lastIndex)[0] : teams[bracket.championTeamId];
  // En llaves de grafo (doble eliminación) la penúltima ronda no trae a los dos finalistas: salen de los participantes de la gran final.
  const graphFinalists = (): (LiguillaTeam | undefined)[] | undefined => {
    if (!sortedRounds || !nodes || nodes.length === 0) return undefined;
    const finalNode = nodes.find((n) => n.round === sortedRounds[lastIndex].code);
    if (!finalNode) return undefined;
    const participants = deriveParticipants(nodes, sortedRounds, bracket.picksByRound ?? {}).get(finalNode.nodeNumber);
    return participants && participants.length > 0 ? participants.map((id) => teams[id]) : undefined;
  };
  const finalists: (LiguillaTeam | undefined)[] = sortedRounds
    ? (graphFinalists() ?? picksOf(lastIndex - 1))
    : [teams[bracket.sfWinner1TeamId], teams[bracket.sfWinner2TeamId]];
  const thirdTier: (LiguillaTeam | undefined)[] = sortedRounds
    ? picksOf(lastIndex - 2)
    : [
        teams[bracket.qfWinner1TeamId],
        teams[bracket.qfWinner2TeamId],
        teams[bracket.qfWinner3TeamId],
        teams[bracket.qfWinner4TeamId],
      ];
  const thirdTierTitle = sortedRounds && lastIndex >= 2 ? (sortedRounds[lastIndex - 2].label || roundTitleOf(sortedRounds[lastIndex - 2].code)).toUpperCase() : 'SEMIFINALISTAS';
  const passTitle = sortedRounds ? "PICK'EM PLAYOFFS · BRACKET PASS" : "PICK'EM LIGUILLA · BRACKET PASS";
  const pickemName = sortedRounds ? "Pick'em Playoffs" : "Pick'em Liguilla";

  const handleShare = async () => {
    if (!passCardRef.current || isSharing) return;
    setIsSharing(true);
    setFeedbackMsg(null);
    try {
      const result = await shareElementAsImage(passCardRef.current, {
        title: `Mi Boleto - ${pickemName}`,
        text: `¡Mira mi pronóstico oficial de ${pickemName} en PickSports. Participante: ${bracket.alias}`,
        filename: `boleto-liguilla-${bracket.alias}.png`,
        pixelRatio: 2,
      });

      if (result === 'downloaded') {
        setFeedbackMsg('¡Imagen descargada!');
        setTimeout(() => setFeedbackMsg(null), 3000);
      }
    } catch {
      setFeedbackMsg('Error al generar la imagen');
      setTimeout(() => setFeedbackMsg(null), 3000);
    } finally {
      setIsSharing(false);
    }
  };

  const handleDownload = async () => {
    if (!passCardRef.current || isDownloading) return;
    setIsDownloading(true);
    setFeedbackMsg(null);
    try {
      await downloadElementAsImage(
        passCardRef.current,
        `boleto-liguilla-${bracket.alias}.png`,
        { pixelRatio: 2 }
      );
      setFeedbackMsg('¡Imagen descargada con éxito!');
      setTimeout(() => setFeedbackMsg(null), 3000);
    } catch {
      setFeedbackMsg('Error al descargar la imagen');
      setTimeout(() => setFeedbackMsg(null), 3000);
    } finally {
      setIsDownloading(false);
    }
  };

  const footer = (
    <div className="pickem-modal-footer">
      <div className="pickem-modal-actions">
        <button
          type="button"
          className="btn btn--primary pickem-share-btn"
          onClick={handleShare}
          disabled={isSharing || isDownloading}
        >
          {isSharing ? (
            <>
              <Loader2 size={18} className="animate-spin" aria-hidden="true" />
              <span>Generando Imagen...</span>
            </>
          ) : (
            <>
              <Share2 size={18} aria-hidden="true" />
              <span>Compartir Imagen</span>
            </>
          )}
        </button>

        <button
          type="button"
          className="btn btn--secondary pickem-download-btn"
          onClick={handleDownload}
          disabled={isSharing || isDownloading}
          title="Descargar imagen en formato PNG"
        >
          {isDownloading ? (
            <Loader2 size={18} className="animate-spin" aria-hidden="true" />
          ) : (
            <Download size={18} aria-hidden="true" />
          )}
          <span>Descargar PNG</span>
        </button>
      </div>

      {feedbackMsg && (
        <div className="pickem-feedback-toast" role="status">
          <Check size={14} aria-hidden="true" />
          <span>{feedbackMsg}</span>
        </div>
      )}
    </div>
  );

  return (
    <GlisseModal
      open={true}
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
      title="Boleto Pick'em"
      footer={footer}
    >
      <div className="pickem-modal-content">
        {/* Boleto (nodo exportable PNG): superficie 100% opaca, sin backdrop-filter ni componentes glisse */}
        <div ref={passCardRef} className="pickem-pass export-opaque-surface">
          <div className="pickem-pass__header">
            <div className="pickem-pass__logo-group">
              <Trophy size={16} className="pickem-pass__sparkle" aria-hidden="true" />
              <span className="pickem-pass__badge-text">{passTitle}</span>
            </div>
            <span className="pickem-pass__secure-tag">
              <Lock size={12} aria-hidden="true" /> CONFIRMADO
            </span>
          </div>

          <div className="pickem-pass__user-section">
            <div className="pickem-pass__user-info">
              <span className="pickem-pass__user-label">PARTICIPANTE</span>
              <h3 className="pickem-pass__user-alias">{bracket.alias}</h3>
              <span className="pickem-pass__quiniela-sub">{quinielaName}</span>
            </div>
            <div className="pickem-pass__score-badge">
              <span className="pickem-pass__score-pts">{bracket.totalScore}</span>
              <span className="pickem-pass__score-label">PTS</span>
            </div>
          </div>

          <div className="pickem-pass__divider">
            <div className="pickem-pass__notch pickem-pass__notch--left" />
            <div className="pickem-pass__dashed-line" />
            <div className="pickem-pass__notch pickem-pass__notch--right" />
          </div>

          {/* Campeón Pronosticado con Escudo Oficial */}
          <div className="pickem-pass__champion-highlight">
            <div className="pickem-pass__trophy-icon-wrap">
              {championTeam?.logoUrl ? (
                <img
                  src={championTeam.logoUrl}
                  alt={championTeam.name}
                  style={{ width: '38px', height: '38px', objectFit: 'contain' }}
                />
              ) : (
                <Trophy size={28} className="pickem-pass__gold-trophy" />
              )}
            </div>
            <div>
              <span className="pickem-pass__champ-label">PRONÓSTICO A CAMPEÓN</span>
              <h4 className="pickem-pass__champ-name">{championTeam?.name ?? 'Por definir'}</h4>
            </div>
          </div>

          {/* Ruta al Campeonato */}
          <div className="pickem-pass__pathway">
            {/* Finalistas */}
            <div>
              <span className="pickem-pass__stage-title">FINALISTAS</span>
              <div className="pickem-pass__chips">
                {[finalists[0], finalists[1]].map((team, idx) => (
                  <React.Fragment key={idx}>
                    {idx === 1 && <span className="pickem-pass__chip-vs">vs</span>}
                    <span className="pickem-pass__chip" style={{ display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
                      {team?.logoUrl ? (
                        <img
                          src={team.logoUrl}
                          alt={team.name}
                          style={{ width: '18px', height: '18px', objectFit: 'contain' }}
                        />
                      ) : (
                        <Shield size={14} />
                      )}
                      <span>{team?.shortName || team?.name || 'TBD'}</span>
                    </span>
                  </React.Fragment>
                ))}
              </div>
            </div>

            {/* Semifinalistas (o la ronda previa a los finalistas en formatos genéricos) */}
            <div>
              <span className="pickem-pass__stage-title">{thirdTierTitle}</span>
              <div className="pickem-pass__qf-grid">
                {thirdTier.map((team, idx) => (
                  <span
                    key={idx}
                    className="pickem-pass__qf-chip"
                    style={{ display: 'flex', alignItems: 'center', gap: '0.35rem' }}
                  >
                    {team?.logoUrl ? (
                      <img
                        src={team.logoUrl}
                        alt={team.name}
                        style={{ width: '16px', height: '16px', objectFit: 'contain' }}
                      />
                    ) : (
                      <Shield size={12} />
                    )}
                    <span>{team?.shortName || team?.name || 'TBD'}</span>
                  </span>
                ))}
              </div>
            </div>
          </div>

          {/* Footer del Boleto */}
          <div className="pickem-pass__footer">
            <div className="pickem-pass__barcode-wrap">
              <span className="pickem-pass__code-text" style={{ fontSize: '0.75rem', fontWeight: 600 }}>
                BOLETO OFICIAL · PASS-{bracket.id.toString().padStart(6, '0')} · {bracket.submittedAtUtc ? new Date(bracket.submittedAtUtc).toLocaleDateString('es-MX') : 'ACTIVO'}
              </span>
            </div>
            <DataSourceCredit leagueId={leagueId} className="data-source-credit--pass" />
          </div>
        </div>
      </div>
    </GlisseModal>
  );
};
