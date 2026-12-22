import React from 'react';
import { useIsPandaScoreLeague } from '../../hooks/useIsPandaScoreLeague';
import './DataSourceCredit.css';

interface DataSourceCreditProps {
  /** Liga cuyo proveedor de datos se atribuye. Si no hay liga, no se muestra nada. */
  leagueId?: number | null;
  /** Clase extra para ajustar la posición según el contexto (p. ej. dentro de un boleto exportado). */
  className?: string;
}

/**
 * Crédito obligatorio del proveedor de datos (términos de PandaScore, art. 6.4).
 * Solo se muestra cuando la liga es de PandaScore.
 */
export const DataSourceCredit: React.FC<DataSourceCreditProps> = ({ leagueId, className }) => {
  const isPandaScore = useIsPandaScoreLeague(leagueId);

  if (leagueId == null || !isPandaScore) return null;

  const classes = ['data-source-credit', className].filter(Boolean).join(' ');
  return <p className={classes}>Source: PandaScore</p>;
};
