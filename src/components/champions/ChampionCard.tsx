import React from 'react';
import { Crown, Trophy } from 'lucide-react';
import type { ChampionCardDto } from '../../types';
import { UserAvatar } from '../common/UserAvatar';
import '../duels/TotyCard.css';
import './ChampionCard.css';

interface ChampionCardProps {
  card: ChampionCardDto;
  variant: 'duel' | 'quiniela';
  quinielaName?: string;
  seasonName?: string;
}

const formatBestWeek = (hits: number, weekNumber?: number | null): string => {
  if (hits <= 0) return '—';
  return weekNumber ? `${hits} aciertos · J${weekNumber}` : `${hits} aciertos`;
};

/** Carta de campeón basada en la carta TOTY (Arena Gold sólido, sin overlays de brillo). */
export const ChampionCard: React.FC<ChampionCardProps> = ({
  card,
  variant,
  quinielaName,
  seasonName,
}) => {
  const isDuel = variant === 'duel';
  const title = isDuel ? 'Campeón de Duelos' : 'Campeón de la Quiniela';
  const recordParts = card.record ? card.record.split('-') : [];
  const hasRecord = recordParts.length === 3;

  return (
    <article
      className={`toty-card champion-card champion-card--${variant}`}
      aria-label={`${title}: ${card.alias}`}
    >
      <div className="toty-card__inner">
        <header className="toty-card__top">
          <div className="toty-card__rating">
            <span className="toty-card__points">{card.points}</span>
            <span className="toty-card__points-label">PTS</span>
          </div>
          <div className="toty-card__badge">
            {isDuel ? <Crown size={18} aria-hidden="true" /> : <Trophy size={18} aria-hidden="true" />}
            <span>{isDuel ? 'DUELOS' : 'QUINIELA'}</span>
          </div>
        </header>

        <div className="toty-card__portrait">
          <UserAvatar src={card.avatarUrl} alt={card.alias} size="xl" />
        </div>

        <h3 className="toty-card__name">{card.alias}</h3>
        <p className="toty-card__title">{title}</p>
        {card.displayName && card.displayName !== card.alias && (
          <p className="champion-card__display-name">{card.displayName}</p>
        )}
        {/* SPEC-032: en quiniela, los puntos incluyen cartas; se explica la diferencia con los aciertos. */}
        {!isDuel && card.points !== card.totalHits && (
          <p className="champion-card__cards">
            {card.points - card.totalHits > 0 ? '+' : ''}
            {card.points - card.totalHits} de cartas · {card.totalHits} aciertos
          </p>
        )}

        {isDuel && hasRecord ? (
          <dl className="toty-card__record">
            <div className="toty-card__stat">
              <dt>G</dt>
              <dd>{recordParts[0]}</dd>
            </div>
            <div className="toty-card__stat">
              <dt>E</dt>
              <dd>{recordParts[1]}</dd>
            </div>
            <div className="toty-card__stat">
              <dt>P</dt>
              <dd>{recordParts[2]}</dd>
            </div>
          </dl>
        ) : (
          <dl className="toty-card__record">
            <div className="toty-card__stat">
              <dt>Aciertos</dt>
              <dd>{card.totalHits}</dd>
            </div>
            <div className="toty-card__stat">
              <dt>Sorpresas</dt>
              <dd>{card.totalUpsets}</dd>
            </div>
            <div className="toty-card__stat">
              <dt>MVP</dt>
              <dd>{card.weeklyWins}</dd>
            </div>
          </dl>
        )}

        {isDuel ? (
          <dl className="toty-card__extras">
            <div className="toty-card__extra">
              <dt>Aciertos</dt>
              <dd>{card.totalHits}</dd>
            </div>
            <div className="toty-card__extra">
              <dt>Sorpresas</dt>
              <dd>{card.totalUpsets}</dd>
            </div>
            <div className="toty-card__extra">
              <dt>Racha</dt>
              <dd>{card.bestStreak}</dd>
            </div>
            <div className="toty-card__extra">
              <dt>Ventaja</dt>
              <dd>{card.leadOverSecond}</dd>
            </div>
            {card.bestWeekHits > 0 && (
              <div className="toty-card__extra toty-card__extra--wide">
                <dt>Mejor fecha</dt>
                <dd>{formatBestWeek(card.bestWeekHits, card.bestWeekNumber)}</dd>
              </div>
            )}
          </dl>
        ) : (
          <dl className="toty-card__extras">
            <div className="toty-card__extra">
              <dt>Racha</dt>
              <dd>{card.bestStreak}</dd>
            </div>
            <div className="toty-card__extra">
              <dt>Ventaja</dt>
              <dd>{card.leadOverSecond}</dd>
            </div>
            <div className="toty-card__extra toty-card__extra--wide">
              <dt>Mejor jornada</dt>
              <dd>{formatBestWeek(card.bestWeekHits, card.bestWeekNumber)}</dd>
            </div>
          </dl>
        )}

        <footer className="toty-card__footer">
          {quinielaName && <span className="toty-card__quiniela">{quinielaName}</span>}
          {seasonName && <span className="toty-card__season">{seasonName}</span>}
          {card.cupName && (
            <span className="toty-card__cup">
              <Trophy size={12} aria-hidden="true" />
              <span>{card.cupName}</span>
            </span>
          )}
        </footer>
      </div>
    </article>
  );
};
