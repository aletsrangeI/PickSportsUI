import React from 'react';
import {
  Award,
  Clock,
  Crosshair,
  Flame,
  Frown,
  Handshake,
  Landmark,
  Medal,
  Skull,
  Swords,
  Target,
  Trophy,
  UserRoundSearch,
  Zap,
  type LucideIcon,
} from 'lucide-react';
import { UserAvatar } from '../../components/common/UserAvatar';
import type { WrappedSlideDto } from '../../types';
import './SlideRenderer.css';

const STORY_ICONS: Record<string, LucideIcon> = {
  'S-01': Trophy,
  'S-02': Zap,
  'S-03': Crosshair,
  'S-04': Skull,
  'S-05': Medal,
  'S-06': Frown,
  'S-08': Clock,
  'S-09': Handshake,
  'S-10': Swords,
  'S-11': UserRoundSearch,
  'S-12': Flame,
  'S-13': Landmark,
  'S-14': Target,
  'S-15': Award,
};

const FALLBACK_GRADIENTS = [
  'linear-gradient(160deg, var(--bg-canvas) 0%, color-mix(in srgb, var(--accent-turf) 38%, var(--bg-canvas)) 100%)',
  'linear-gradient(160deg, var(--bg-canvas) 0%, color-mix(in srgb, var(--arena-gold) 32%, var(--bg-canvas)) 100%)',
  'linear-gradient(160deg, var(--bg-canvas) 0%, color-mix(in srgb, var(--status-loss) 36%, var(--bg-canvas)) 100%)',
  'linear-gradient(160deg, var(--bg-canvas) 0%, var(--bg-surface-elevated) 100%)',
];

/** Acepta un gradiente CSS completo, un color hex o usa fallbacks neutros basados en tokens. */
export function resolveSlideBackground(raw: string | null | undefined, seed: number): string {
  const value = (raw ?? '').trim();
  if (/gradient\(/i.test(value)) return value;
  if (/^#[0-9a-f]{3,8}$/i.test(value)) {
    return `linear-gradient(160deg, var(--bg-canvas) 0%, color-mix(in srgb, ${value} 42%, var(--bg-canvas)) 100%)`;
  }
  return FALLBACK_GRADIENTS[Math.abs(seed) % FALLBACK_GRADIENTS.length];
}

interface SlideRendererProps {
  slide: WrappedSlideDto;
  position: number;
}

export const SlideRenderer: React.FC<SlideRendererProps> = ({ slide, position }) => {
  const Icon = STORY_ICONS[slide.storyId] ?? Award;
  const background = resolveSlideBackground(slide.backgroundGradient, position);
  const hasMention = Boolean(slide.mentionedUserName);

  return (
    <section
      className={`wrapped-slide wrapped-slide--${slide.slideType.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`}
      style={{ background }}
      aria-label={slide.headline}
    >
      <Icon
        size={220}
        strokeWidth={1}
        className="wrapped-slide__watermark"
        aria-hidden="true"
      />

      <div className="wrapped-slide__content">
        <div className="wrapped-slide__kicker-row" style={{ '--i': 0 } as React.CSSProperties}>
          <Icon size={18} strokeWidth={1.75} className="wrapped-slide__icon" aria-hidden="true" />
          <span className="wrapped-slide__eyebrow mono">
            {slide.subtitle || `CAPÍTULO ${String(position + 1).padStart(2, '0')}`}
          </span>
        </div>

        <h2 className="wrapped-slide__headline" style={{ '--i': 1 } as React.CSSProperties}>
          {slide.headline}
        </h2>

        {slide.matchTitle && (
          <div className="wrapped-slide__match" style={{ '--i': 2 } as React.CSSProperties}>
            <span className="wrapped-slide__match-title">{slide.matchTitle}</span>
            {slide.scoreDisplay && (
              <span className="wrapped-slide__score mono tabular-nums">{slide.scoreDisplay}</span>
            )}
          </div>
        )}

        {!slide.matchTitle && slide.scoreDisplay && (
          <p
            className="wrapped-slide__score wrapped-slide__score--solo mono tabular-nums"
            style={{ '--i': 2 } as React.CSSProperties}
          >
            {slide.scoreDisplay}
          </p>
        )}

        {slide.highlightMetric && (
          <p className="wrapped-slide__metric mono tabular-nums" style={{ '--i': 3 } as React.CSSProperties}>
            {slide.highlightMetric}
          </p>
        )}

        {slide.bodyText && (
          <p className="wrapped-slide__body" style={{ '--i': 4 } as React.CSSProperties}>
            {slide.bodyText}
          </p>
        )}

        {hasMention && (
          <div className="wrapped-slide__mention" style={{ '--i': 5 } as React.CSSProperties}>
            <UserAvatar
              src={slide.mentionedUserAvatarUrl}
              alt={slide.mentionedUserName ?? ''}
              size="lg"
            />
            <span className="wrapped-slide__mention-name">{slide.mentionedUserName}</span>
          </div>
        )}
      </div>
    </section>
  );
};
