import { useEffect, useRef } from 'react';
import type { FC } from 'react';
import type { CardDto, CardRarityCode } from '../../types';
import { RARITY_META } from './rarity';
import { cardFontsReady, drawCollectibleCard, loadCardImage } from './cardArt';
import { useCardImage } from './useCardImage';
import { useCardTilt } from './useCardTilt';
import './holo/holo.css';
import './CollectibleCard.css';

/** Nombre de rareza que holo.css usa en data-rarity. */
const HOLO_RARITY: Record<CardRarityCode, string> = {
  COMMON: 'common',
  FULL_ART: 'rare ultra',
  SPECIAL_ILLUSTRATION: 'rare rainbow alt',
  MEGA: 'rare holo vmax',
  GOLD: 'rare secret',
};

/** Carta grande con foil. El dibujo va en un canvas; el brillo lo pone holo.css. */
export const CollectibleCard: FC<{ card: CardDto; interactive?: boolean; className?: string }> = ({
  card,
  interactive = true,
  className,
}) => {
  const rootRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const imageUrl = useCardImage(card.number, card.hasImage, 'full');

  useCardTilt(rootRef, interactive);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    let cancelled = false;

    const paint = async () => {
      const [, image] = await Promise.all([cardFontsReady(), imageUrl ? loadCardImage(imageUrl) : null]);
      if (!cancelled) drawCollectibleCard(canvas, card, image);
    };
    void paint();

    return () => {
      cancelled = true;
    };
  }, [card, imageUrl]);

  const rarityLabel = RARITY_META[card.rarity].label;
  const label = `${card.name}, ${rarityLabel}. Efecto: ${card.effectText}`;
  const classes = ['holo-card', 'collectible-card', interactive ? 'interactive' : '', className ?? '']
    .filter(Boolean)
    .join(' ');

  return (
    <div
      ref={rootRef}
      className={classes}
      data-rarity={HOLO_RARITY[card.rarity]}
      data-supertype="pokémon"
      data-subtypes={card.rarity === 'MEGA' ? 'vmax' : 'basic'}
      data-number={String(card.number).padStart(3, '0')}
    >
      <div className="card__translater">
        <div className="card__rotator">
          <div className="card__front">
            <canvas ref={canvasRef} width={660} height={919} role="img" aria-label={label} />
            <div className="card__shine" />
            <div className="card__glare" />
          </div>
        </div>
      </div>
    </div>
  );
};
