import React from 'react';
import type {
  AchievementDto,
  AchievementTier,
  FamilyProgressDto,
  LockedAchievementDto,
} from '../../types';
import { AchievementMedal, TIER_LABEL } from './AchievementMedal';
import './FamilyCard.css';

/** Orden ascendente de niveles de una familia (SPEC-025 §2.1). */
const TIERS_ASCENDING: AchievementTier[] = ['BRONZE', 'SILVER', 'GOLD', 'PLATINUM'];

interface MedalLevel {
  tier: AchievementTier;
  won: boolean;
  description: string;
}

interface FamilyCardProps {
  family: FamilyProgressDto;
  /** Niveles ganados de esta familia (ya filtrados por family.key). */
  unlocked: AchievementDto[];
  /** Niveles pendientes de esta familia (ya filtrados por family.key). */
  locked: LockedAchievementDto[];
}

/** Tarjeta de una familia de trofeos: medallas, progreso hacia el siguiente nivel y título. */
export const FamilyCard: React.FC<FamilyCardProps> = ({ family, unlocked, locked }) => {
  const levels: MedalLevel[] = [];
  for (const tier of TIERS_ASCENDING) {
    const won = unlocked.find((a) => a.tier === tier);
    if (won) {
      levels.push({ tier, won: true, description: won.description });
      continue;
    }
    const pending = locked.find((a) => a.tier === tier);
    if (pending) {
      levels.push({ tier, won: false, description: pending.description });
    }
  }

  const target = family.nextTarget;
  const isComplete = target === null;
  const ratio = target === null || target <= 0 ? 1 : Math.min(1, Math.max(0, family.current / target));
  const percent = Math.round(ratio * 100);

  const nextLevel = family.nextTier
    ? locked.find((a) => a.tier === family.nextTier)
    : undefined;

  const titleOwner = [...unlocked]
    .sort((a, b) => TIERS_ASCENDING.indexOf(b.tier) - TIERS_ASCENDING.indexOf(a.tier))
    .find((a) => a.titleName);

  return (
    <article className={`family-card${isComplete ? ' family-card--complete' : ''}`}>
      <header className="family-card__header">
        <h4 className="family-card__name">{family.name}</h4>
        <p className="family-card__metric">{family.metric}</p>
      </header>

      <ul className="family-card__medals" aria-label={`Niveles de ${family.name}`}>
        {levels.map((level) => (
          <li
            key={level.tier}
            className={`family-card__medal family-card__medal--${level.won ? 'won' : 'locked'}`}
          >
            <span aria-hidden="true">
              <AchievementMedal tier={level.tier} size="md" locked={!level.won} />
            </span>
            <span className="family-card__sr-only">
              {`${TIER_LABEL[level.tier]}: ${level.won ? 'ganado' : 'bloqueado'}. ${level.description}`}
            </span>
          </li>
        ))}
      </ul>

      <div className="family-card__progress">
        <div className="family-card__progress-head">
          {isComplete ? (
            <span className="family-card__progress-text">Familia completa</span>
          ) : (
            <span className="family-card__progress-text mono tabular-nums">
              {`${family.current} de ${family.nextTarget} ${family.unit}`}
            </span>
          )}
          {!isComplete && family.nextTier && (
            <span className="family-card__next mono">Siguiente: {TIER_LABEL[family.nextTier]}</span>
          )}
        </div>

        <div
          className="family-card__bar"
          role="progressbar"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={percent}
          aria-label={`Progreso de ${family.name}`}
        >
          <span className="family-card__bar-fill" style={{ transform: `scaleX(${ratio})` }} />
        </div>

        {nextLevel && <p className="family-card__next-desc">{nextLevel.description}</p>}
      </div>

      {titleOwner?.titleName && (
        <p className="family-card__title mono">Título: {titleOwner.titleName}</p>
      )}
    </article>
  );
};
