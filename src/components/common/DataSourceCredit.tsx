import React from 'react';
import { useSelector } from 'react-redux';
import type { RootState } from '../../store';
import { useGetLeaguesQuery } from '../../services/api';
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
  const isAuthenticated = useSelector((state: RootState) => state.auth.isAuthenticated);
  const { data: leaguesResponse } = useGetLeaguesQuery(undefined, {
    skip: !isAuthenticated || leagueId == null,
  });

  if (leagueId == null) return null;

  const league = leaguesResponse?.data?.find((l) => l.id === leagueId);
  if (league?.provider !== 'PANDASCORE') return null;

  const classes = ['data-source-credit', className].filter(Boolean).join(' ');
  return <p className={classes}>Source: PandaScore</p>;
};
