import { useEffect, useRef, useState } from 'react';
import type { FC } from 'react';
import type { CardDto, CardRarityCode } from '../../types';
import { RARITY_META } from './rarity';
import { useCardImage } from './useCardImage';
import './CardThumb.css';

/** Modificador CSS de cada rareza (color del borde y brillo). */
const RARITY_MODIFIER: Record<CardRarityCode, string> = {
  COMMON: 'common',
  FULL_ART: 'full-art',
  SPECIAL_ILLUSTRATION: 'special',
  MEGA: 'mega',
  GOLD: 'gold',
};

function initialsOf(name: string): string {
  const letters = name
    .split(/\s+/)
    .filter((part) => /\p{L}/u.test(part))
    .slice(0, 2)
    .map((part) => part.charAt(0))
    .join('');
  return letters.toUpperCase() || '?';
}

/** Miniatura de la rejilla: ligera, sin lienzo ni foil. La foto se pide al acercarse. */
export const CardThumb: FC<{ card: CardDto; onSelect?: (card: CardDto) => void }> = ({ card, onSelect }) => {
  const buttonRef = useRef<HTMLButtonElement>(null);
  const [inView, setInView] = useState(false);

  useEffect(() => {
    const element = buttonRef.current;
    if (!element) return;
    if (typeof IntersectionObserver === 'undefined') {
      setInView(true);
      return;
    }
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setInView(true);
          observer.disconnect();
        }
      },
      { rootMargin: '200px' },
    );
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  // Una carta no conseguida no pide ni muestra foto (plan §4.4): se queda en gris con su número y nombre.
  const missing = card.copies === 0;
  const imageUrl = useCardImage(card.number, card.hasImage && inView && !missing, 'thumb');

  const meta = RARITY_META[card.rarity];
  const rare = card.rarity !== 'COMMON';
  const holders = card.rarerHolders ?? [];
  const firstHolder = holders[0];
  const extraHolders = holders.length - 1;
  const numberText = String(card.number).padStart(3, '0');

  const labelParts = [`${numberText} ${card.name}`, meta.label];
  labelParts.push(missing ? 'no conseguida' : `${card.copies} ${card.copies === 1 ? 'copia' : 'copias'}`);
  if (card.usedCopies > 0) {
    labelParts.push(`${card.usedCopies} ${card.usedCopies === 1 ? 'usada' : 'usadas'}`);
  }
  if (firstHolder) {
    const more = extraHolders > 0 ? ` y ${extraHolders} más` : '';
    labelParts.push(`${firstHolder.alias} tiene ${RARITY_META[firstHolder.rarity].label}${more}`);
  }

  const classes = [
    'card-thumb',
    `card-thumb--${RARITY_MODIFIER[card.rarity]}`,
    missing ? 'card-thumb--missing' : '',
    rare ? 'card-thumb--rare' : '',
  ]
    .filter(Boolean)
    .join(' ');

  return (
    <button
      ref={buttonRef}
      type="button"
      className={classes}
      aria-label={labelParts.join(', ')}
      onClick={() => onSelect?.(card)}
    >
      <span className="card-thumb__frame">
        {imageUrl ? (
          <img className="card-thumb__img" src={imageUrl} alt="" decoding="async" />
        ) : (
          !missing && (
            <span className="card-thumb__placeholder" aria-hidden="true">
              {initialsOf(card.name)}
            </span>
          )
        )}
        <span className="card-thumb__number" aria-hidden="true">
          {numberText}
        </span>
        {firstHolder && (
          <span className="card-thumb__holder" aria-hidden="true">
            {firstHolder.alias} {RARITY_META[firstHolder.rarity].symbol}
            {extraHolders > 0 && <span className="card-thumb__holder-more"> +{extraHolders}</span>}
          </span>
        )}
      </span>
      <span className="card-thumb__name">{card.name}</span>
      <span className="card-thumb__meta" aria-hidden="true">
        <span className="card-thumb__symbol">{meta.symbol}</span>
        {card.copies > 1 && <span className="card-thumb__copies">×{card.copies}</span>}
        {card.usedCopies > 0 && <span className="card-thumb__used">{card.usedCopies} usada{card.usedCopies === 1 ? '' : 's'}</span>}
      </span>
    </button>
  );
};
