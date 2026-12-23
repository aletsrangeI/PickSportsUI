import type { FC } from 'react';
import { UserAvatar } from '../common/UserAvatar';
import { pickLabel, pointsLabel } from '../../hooks/useCardPlay';
import type { CardUseDto } from '../../types';
import './CardUseItem.css';

interface CardUseItemProps {
  use: CardUseDto;
  /** Solo en la carta propia: permite cambiar el resultado reservado de «Comodín». */
  onChoosePick?: (pickAbbr: string) => void;
  /** Deshabilita los botones mientras se guarda la elección. */
  choosing?: boolean;
}

/** Carta usada en la jornada: quién la usó, sus partidos, el pick original, el de la carta y sus puntos. */
export const CardUseItem: FC<CardUseItemProps> = ({ use, onChoosePick, choosing = false }) => {
  const canChoose = use.canChoosePick && onChoosePick !== undefined;
  const firstItem = use.items[0];

  const pointsModifier =
    use.points === null
      ? ''
      : use.points > 0
        ? ' card-use-item__points--up'
        : use.points < 0
          ? ' card-use-item__points--down'
          : '';

  return (
    <article className="card-use-item">
      <header className="card-use-item__head">
        <UserAvatar src={use.avatarUrl} alt={use.alias} size="xs" />
        <div className="card-use-item__who">
          <span className="card-use-item__alias">{use.alias}</span>
          <span className="card-use-item__card">
            {use.cardName} · {use.effectName}
          </span>
        </div>
        <span className={`card-use-item__points${pointsModifier}`}>{pointsLabel(use.points)}</span>
      </header>

      {use.items.length > 0 && (
        <ul className="card-use-item__matches">
          {use.items.map((item) => (
            <li key={item.matchId} className="card-use-item__match">
              <span className="card-use-item__teams">
                {item.homeAbbr} vs {item.awayAbbr}
              </span>
              <span className="card-use-item__picks">
                {item.cardPick || canChoose ? (
                  <>
                    <span>
                      Original: <strong>{pickLabel(item.originalPick)}</strong>
                    </span>
                    <span>
                      Carta: <strong>{pickLabel(item.cardPick)}</strong>
                    </span>
                  </>
                ) : (
                  <span>
                    Pick: <strong>{pickLabel(item.originalPick)}</strong>
                  </span>
                )}
              </span>
            </li>
          ))}
        </ul>
      )}

      {canChoose && firstItem && (
        <div
          className="card-use-item__options"
          role="group"
          aria-label={`Elegir resultado de ${firstItem.homeAbbr} vs ${firstItem.awayAbbr}`}
        >
          {[firstItem.homeAbbr, 'EMPATE', firstItem.awayAbbr].map((option) => (
            <button
              key={option}
              type="button"
              className={`card-use-item__option${firstItem.cardPick === option ? ' card-use-item__option--active' : ''}`}
              aria-pressed={firstItem.cardPick === option}
              disabled={choosing}
              onClick={() => onChoosePick?.(option)}
            >
              {pickLabel(option)}
            </button>
          ))}
        </div>
      )}

      {use.info.length > 0 && (
        <ul className="card-use-item__info">
          {use.info.map((line, index) => (
            <li key={index}>{line}</li>
          ))}
        </ul>
      )}
    </article>
  );
};
