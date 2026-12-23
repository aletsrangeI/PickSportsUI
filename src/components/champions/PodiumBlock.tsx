import React from 'react';
import { Crown, Medal, Swords, Trophy } from 'lucide-react';
import type { PodiumEntryDto } from '../../types';
import { UserAvatar } from '../common/UserAvatar';
import './PodiumBlock.css';

interface PodiumBlockProps {
  title: string;
  variant: 'duel' | 'quiniela';
  entries: PodiumEntryDto[];
}

const placeModifier = (place: number): string => {
  if (place === 1) return 'first';
  if (place === 2) return 'second';
  if (place === 3) return 'third';
  return 'other';
};

/** Podio top 3 de una competencia; respeta empates enviados por la API. */
export const PodiumBlock: React.FC<PodiumBlockProps> = ({ title, variant, entries }) => {
  if (entries.length === 0) return null;

  const ordered = [...entries].sort((a, b) => a.place - b.place);

  return (
    <section className={`podium-block podium-block--${variant}`} aria-label={title}>
      <header className="podium-block__header arena-banner">
        <h4 className="podium-block__title">{title}</h4>
        {variant === 'duel' ? (
          <Swords
            size={68}
            strokeWidth={1.5}
            className="arena-banner__watermark"
            aria-hidden="true"
          />
        ) : (
          <Trophy
            size={68}
            strokeWidth={1.5}
            className="arena-banner__watermark"
            aria-hidden="true"
          />
        )}
      </header>

      <ol className="podium-block__list">
        {ordered.map((entry) => {
          const modifier = placeModifier(entry.place);
          return (
            <li
              key={`${entry.place}-${entry.memberId}`}
              className={`podium-block__entry podium-block__entry--${modifier}`}
            >
              <span className={`podium-block__rank podium-block__rank--${modifier}`}>
                {entry.place === 1 ? (
                  <Crown size={16} aria-label="1.er lugar" />
                ) : entry.place === 2 || entry.place === 3 ? (
                  <Medal size={16} aria-label={`${entry.place}.° lugar`} />
                ) : (
                  <span>{entry.place}°</span>
                )}
              </span>

              <UserAvatar src={entry.avatarUrl} alt={entry.alias} size="sm" />

              <span className="podium-block__member">
                <span className="podium-block__alias">{entry.alias}</span>
                {entry.displayName && entry.displayName !== entry.alias && (
                  <span className="podium-block__display-name">{entry.displayName}</span>
                )}
              </span>

              <span className="podium-block__stats">
                {/* SPEC-032: en quiniela, los puntos solo aparecen si cambian los aciertos (cartas). */}
                {variant === 'quiniela' && entry.points === entry.hits ? (
                  <span className="podium-block__points">{entry.hits} aciertos</span>
                ) : (
                  <>
                    <span className="podium-block__points">{entry.points} pts</span>
                    <span className="podium-block__hits">{entry.hits} aciertos</span>
                  </>
                )}
              </span>
            </li>
          );
        })}
      </ol>
    </section>
  );
};
