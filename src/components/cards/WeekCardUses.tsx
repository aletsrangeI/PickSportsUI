import type { FC } from 'react';
import { useGetCardPlayQuery } from '../../services/api';
import { CardUseItem } from './CardUseItem';
import './WeekCardUses.css';

interface WeekCardUsesProps {
  quinielaId: number;
  weekId: number;
}

/**
 * Cartas de la jornada de los demás miembros (pestaña de rivales del inicio).
 * No muestra nada si no hay usos visibles; el servidor ya oculta las cartas de partidos sin empezar.
 */
export const WeekCardUses: FC<WeekCardUsesProps> = ({ quinielaId, weekId }) => {
  const { data } = useGetCardPlayQuery({ quinielaId, weekId }, { skip: quinielaId === 0 || weekId === 0 });
  const uses = data?.isSuccess ? data.data.otherUses : [];

  if (uses.length === 0) return null;

  return (
    <section className="week-card-uses" aria-labelledby="week-card-uses-title">
      <h2 id="week-card-uses-title" className="week-card-uses__title">
        Cartas de la jornada
      </h2>
      <ul className="week-card-uses__list">
        {uses.map((use) => (
          <li key={use.id} className="week-card-uses__item">
            <CardUseItem use={use} />
          </li>
        ))}
      </ul>
    </section>
  );
};
