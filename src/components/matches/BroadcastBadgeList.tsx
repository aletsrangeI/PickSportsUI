import React from 'react';
import { Tv } from 'lucide-react';
import './BroadcastBadgeList.css';

interface BroadcastBadgeListProps {
  broadcasters?: string[];
  /** Muestra el ícono de TV al inicio de la fila */
  showIcon?: boolean;
}

/** SPEC-015: catálogo de canales conocidos (sugerencias del editor admin). */
export const KNOWN_BROADCASTERS = [
  'Canal 5',
  'Las Estrellas',
  'TUDN',
  'ViX Premium',
  'Azteca 7',
  'Azteca Deportes',
  'ESPN',
  'Disney+',
  'FOX',
  'FOX+',
  'FOX One',
  'Claro Sports',
  'Amazon Prime Video',
] as const;

const PENDING = 'Por confirmar';

/** Etiqueta corta para que los badges no saturen la tarjeta en móvil. */
const getShortLabel = (name: string): string => {
  if (name === 'Amazon Prime Video') return 'Prime Video';
  return name;
};

export const BroadcastBadgeList: React.FC<BroadcastBadgeListProps> = ({ broadcasters, showIcon = true }) => {
  if (!broadcasters || broadcasters.length === 0) return null;

  return (
    <div className="broadcast-list" aria-label={`Dónde ver: ${broadcasters.join(', ')}`}>
      {showIcon && <Tv size={12} className="broadcast-list__icon" aria-hidden="true" />}
      {broadcasters.map((name) => (
        <span
          key={name}
          className={`broadcast-badge${name === PENDING ? ' broadcast-badge--pending' : ''}`}
          title={name}
        >
          {getShortLabel(name)}
        </span>
      ))}
    </div>
  );
};
