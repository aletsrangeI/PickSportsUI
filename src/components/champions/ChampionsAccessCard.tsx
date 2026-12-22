import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Crown } from 'lucide-react';
import { useChampionsHall } from '../../hooks/useChampionsHall';
import './ChampionsAccessCard.css';

interface ChampionsAccessCardProps {
  to?: string;
}

/** Tarjeta de acceso destacada al Salón de Campeones desde Premios. */
export const ChampionsAccessCard: React.FC<ChampionsAccessCardProps> = ({
  to = '/standings?tab=champions',
}) => {
  const { hasChampions, isLoading, isError } = useChampionsHall();

  if (isLoading || isError || !hasChampions) return null;

  return (
    <Link to={to} className="champions-access arena-banner" aria-label="Ir al Salón de Campeones">
      <span className="champions-access__content">
        <span className="champions-access__title">Salón de Campeones</span>
        <span className="champions-access__text">
          Mira los podios y las cartas de los campeones de cada temporada.
        </span>
      </span>
      <ArrowRight size={18} className="champions-access__arrow" aria-hidden="true" />
      <Crown
        size={68}
        strokeWidth={1.5}
        className="arena-banner__watermark"
        aria-hidden="true"
      />
    </Link>
  );
};
