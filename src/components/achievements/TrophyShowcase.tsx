import React from 'react';
import { Select } from 'glisse';
import { Crosshair, Trophy } from 'lucide-react';
import type { AchievementShowcaseDto, AchievementTier } from '../../types';
import { AchievementMedal, TIER_LABEL, TIER_ORDER } from './AchievementMedal';
import './TrophyShowcase.css';

// Umbrales de Nivel de Cazador (SPEC-013 §3.1), solo para dibujar la barra de progreso.
const LEVEL_FLOORS = [0, 50, 150, 300, 600, 1000];

function levelProgress(gamerscore: number, nextLevelAt: number | null): number {
  if (nextLevelAt === null) return 100;
  const floor = [...LEVEL_FLOORS].reverse().find((f) => f <= gamerscore) ?? 0;
  const span = nextLevelAt - floor;
  if (span <= 0) return 100;
  return Math.max(0, Math.min(100, Math.round(((gamerscore - floor) / span) * 100)));
}

interface TrophyShowcaseProps {
  showcase: AchievementShowcaseDto;
  isFetching?: boolean;
  onSeasonChange: (seasonId: number) => void;
}

export const TrophyShowcase: React.FC<TrophyShowcaseProps> = ({
  showcase,
  isFetching = false,
  onSeasonChange,
}) => {
  const progress = levelProgress(showcase.gamerscore, showcase.nextLevelAt);
  const remaining = showcase.nextLevelAt !== null ? showcase.nextLevelAt - showcase.gamerscore : 0;
  const totalCount = showcase.unlocked.length + showcase.locked.length;

  const seasonOptions =
    showcase.seasonId !== null && !showcase.availableSeasons.some((s) => s.seasonId === showcase.seasonId)
      ? [
          {
            seasonId: showcase.seasonId,
            seasonName: showcase.seasonName ?? 'Temporada actual',
            gamerscore: showcase.gamerscore,
          },
          ...showcase.availableSeasons,
        ]
      : showcase.availableSeasons;

  const selectItems = seasonOptions.map((s) => ({
    value: String(s.seasonId),
    label: `${s.seasonName} (${s.gamerscore} G)`,
  }));

  const byTier = (tier: AchievementTier) => ({
    unlocked: showcase.unlocked.filter((a) => a.tier === tier),
    locked: showcase.locked.filter((a) => a.tier === tier),
  });

  return (
    <div className={`trophy-showcase${isFetching ? ' trophy-showcase--loading' : ''}`}>
      <header className="trophy-showcase__banner arena-banner">
        <Trophy
          size={76}
          strokeWidth={1.5}
          className="arena-banner__watermark"
          aria-hidden="true"
        />
        <div className="trophy-showcase__level">
          <span className="trophy-showcase__eyebrow mono">
            <Crosshair size={12} strokeWidth={1.75} aria-hidden="true" />
            Nivel de Cazador
          </span>
          <strong className="trophy-showcase__level-name">{showcase.level}</strong>
        </div>

        <div className="trophy-showcase__score mono tabular-nums">
          <span className="trophy-showcase__score-value">{showcase.gamerscore}</span>
          <span className="trophy-showcase__score-unit">G</span>
        </div>
      </header>

      <div className="trophy-showcase__meta-strip">
        <div className="trophy-showcase__progress-block">
          <div className="trophy-showcase__progress-head">
            <span className="trophy-showcase__progress-label mono">
              {showcase.nextLevelAt !== null
                ? `${remaining} G para el siguiente nivel`
                : 'Nivel máximo alcanzado'}
            </span>
            <span className="trophy-showcase__count mono tabular-nums">
              {showcase.unlocked.length}/{totalCount} trofeos
              {showcase.seasonName ? ` // ${showcase.seasonName}` : ''}
            </span>
          </div>
          <div
            className="trophy-showcase__progress"
            role="progressbar"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={progress}
            aria-label="Progreso al siguiente nivel"
          >
            <span className="trophy-showcase__progress-bar" style={{ width: `${progress}%` }} />
          </div>
        </div>

        {selectItems.length > 0 && (
          <div className="trophy-showcase__season">
            <span className="form-group__label">Temporada</span>
            <Select
              aria-label="Temporada de trofeos"
              size="md"
              items={selectItems}
              value={showcase.seasonId !== null ? String(showcase.seasonId) : undefined}
              onValueChange={(value) => {
                const parsed = Number(value);
                if (Number.isFinite(parsed) && parsed > 0) {
                  onSeasonChange(parsed);
                }
              }}
            />
          </div>
        )}
      </div>

      {TIER_ORDER.map((tier) => {
        const { unlocked, locked } = byTier(tier);
        if (unlocked.length === 0 && locked.length === 0) return null;
        return (
          <section
            key={tier}
            className="trophy-showcase__tier"
            aria-label={`Trofeos de ${TIER_LABEL[tier]}`}
          >
            <h4 className={`trophy-showcase__tier-title trophy-showcase__tier-title--${tier.toLowerCase()}`}>
              <span>{TIER_LABEL[tier]}</span>
              <span className="trophy-showcase__tier-count mono tabular-nums">
                {unlocked.length}/{unlocked.length + locked.length}
              </span>
            </h4>
            <ul className="trophy-showcase__list">
              {unlocked.map((a) => (
                <li key={a.id} className={`trophy-row trophy-row--${tier.toLowerCase()}`}>
                  <AchievementMedal tier={tier} size="md" />
                  <div className="trophy-row__body">
                    <strong className="trophy-row__name">{a.name}</strong>
                    <span className="trophy-row__desc">{a.description}</span>
                    {a.titleName && (
                      <span className="trophy-row__title mono">Título: {a.titleName}</span>
                    )}
                  </div>
                  <span className="trophy-row__score mono tabular-nums">+{a.gamerscore} G</span>
                </li>
              ))}
              {locked.map((a) => (
                <li key={a.code} className="trophy-row trophy-row--locked">
                  <AchievementMedal tier={tier} size="md" locked />
                  <div className="trophy-row__body">
                    <strong className="trophy-row__name">{a.name}</strong>
                    <span className="trophy-row__desc">{a.description}</span>
                  </div>
                  <span className="trophy-row__score mono tabular-nums">{a.gamerscore} G</span>
                </li>
              ))}
            </ul>
          </section>
        );
      })}
    </div>
  );
};
