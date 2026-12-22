import React from 'react';
import { Lock, Medal, Trophy } from 'lucide-react';
import type { AchievementTier } from '../../types';
import './AchievementMedal.css';

export const TIER_LABEL: Record<AchievementTier, string> = {
  BRONZE: 'Bronce',
  SILVER: 'Plata',
  GOLD: 'Oro',
  PLATINUM: 'Platino',
};

export const TIER_ORDER: AchievementTier[] = ['PLATINUM', 'GOLD', 'SILVER', 'BRONZE'];

interface AchievementMedalProps {
  tier: AchievementTier;
  size?: 'sm' | 'md' | 'lg';
  locked?: boolean;
}

/** Medalla Arena sobria por nivel de trofeo (Bronce, Plata, Oro, Platino). */
export const AchievementMedal: React.FC<AchievementMedalProps> = ({
  tier,
  size = 'md',
  locked = false,
}) => {
  const iconSize = size === 'lg' ? 28 : size === 'md' ? 22 : 16;
  const lockSize = size === 'lg' ? 22 : size === 'md' ? 18 : 13;

  return (
    <span
      className={`achievement-medal achievement-medal--${tier.toLowerCase()} achievement-medal--${size}${locked ? ' achievement-medal--locked' : ''}`}
      role="img"
      aria-label={`Trofeo ${TIER_LABEL[tier]}${locked ? ' bloqueado' : ''}`}
    >
      {locked ? (
        <Lock size={lockSize} strokeWidth={1.75} aria-hidden="true" />
      ) : tier === 'PLATINUM' ? (
        <Trophy size={iconSize} strokeWidth={1.75} aria-hidden="true" />
      ) : (
        <Medal size={iconSize} strokeWidth={1.75} aria-hidden="true" />
      )}
    </span>
  );
};
