import React, { useState } from 'react';
import { Award, Check, Loader2 } from 'lucide-react';
import type { AchievementDto } from '../../types';
import { GlisseModal } from '../common/GlisseModal';
import { TIER_LABEL } from './AchievementMedal';
import './TitlePicker.css';

interface TitlePickerProps {
  /** Trofeos desbloqueados de la temporada consultada (solo los que otorgan título). */
  unlocked: AchievementDto[];
  equippedTitleCode: string | null;
  equippedTitle: string | null;
  isBusy?: boolean;
  error?: string | null;
  onEquip: (code: string | null) => void;
}

export const TitlePicker: React.FC<TitlePickerProps> = ({
  unlocked,
  equippedTitleCode,
  equippedTitle,
  isBusy = false,
  error = null,
  onEquip,
}) => {
  const [isOpen, setIsOpen] = useState(false);

  const withTitle = unlocked.filter((a) => a.titleName);
  const equippedIsListed = withTitle.some((a) => a.code === equippedTitleCode);

  const handlePick = (code: string | null) => {
    onEquip(code);
    setIsOpen(false);
  };

  return (
    <section className="title-picker" aria-labelledby="title-picker-heading">
      <div className="title-picker__header">
        <div className="title-picker__heading-group">
          <h4 id="title-picker-heading" className="title-picker__heading">
            Título equipado
          </h4>
          {withTitle.length > 0 && (
            <span className="title-picker__count mono tabular-nums">
              {withTitle.length} {withTitle.length === 1 ? 'disponible' : 'disponibles'}
            </span>
          )}
        </div>

        <div className="title-picker__controls">
          {equippedTitleCode && (
            <button
              type="button"
              className="btn btn--ghost btn--sm"
              onClick={() => onEquip(null)}
              disabled={isBusy}
            >
              Quitar título
            </button>
          )}
          {withTitle.length > 0 && (
            <button
              type="button"
              className="btn btn--secondary btn--sm"
              onClick={() => setIsOpen(true)}
              disabled={isBusy}
            >
              {equippedTitle ? 'Cambiar título' : 'Elegir título'}
            </button>
          )}
        </div>
      </div>

      <p className="title-picker__current">
        {equippedTitle ? (
          <>
            <Award size={16} strokeWidth={1.75} aria-hidden="true" />
            <strong className="title-picker__current-name">{equippedTitle}</strong>
          </>
        ) : (
          <span className="title-picker__empty">
            Ninguno. Los trofeos de Oro y Platino otorgan títulos.
          </span>
        )}
        {isBusy && <Loader2 size={14} strokeWidth={1.75} className="title-picker__spin" aria-label="Guardando" />}
      </p>

      {withTitle.length === 0 && (
        <p className="title-picker__hint">
          Aún no tienes títulos en esta temporada. Cambia de temporada en la vitrina para equipar títulos previos.
        </p>
      )}

      {equippedTitleCode && !equippedIsListed && (
        <p className="title-picker__hint">El título equipado pertenece a otra temporada.</p>
      )}

      {error && (
        <p className="title-picker__error" role="alert">
          {error}
        </p>
      )}

      <GlisseModal
        open={isOpen}
        onOpenChange={setIsOpen}
        title="Elegir título"
        footer={
          <div className="glisse-modal__footer">
            {equippedTitleCode && (
              <button
                type="button"
                className="btn btn--ghost btn--sm"
                onClick={() => handlePick(null)}
                disabled={isBusy}
              >
                Quitar título
              </button>
            )}
            <button
              type="button"
              className="btn btn--secondary btn--sm"
              onClick={() => setIsOpen(false)}
            >
              Cerrar
            </button>
          </div>
        }
      >
        <p className="title-picker__modal-intro">
          Selecciona el título que se mostrará junto a tu nombre en tablas y duelos.
        </p>
        <ul className="title-picker__list" role="listbox" aria-label="Títulos desbloqueados">
          {withTitle.map((a) => {
            const isEquipped = a.code === equippedTitleCode;
            return (
              <li key={a.id} className="title-picker__item">
                <button
                  type="button"
                  className={`title-picker__option title-picker__option--${a.tier.toLowerCase()}${isEquipped ? ' title-picker__option--active' : ''}`}
                  aria-pressed={isEquipped}
                  disabled={isBusy}
                  onClick={() => handlePick(isEquipped ? null : a.code)}
                >
                  <div className="title-picker__option-info">
                    <span className="title-picker__option-tier mono">
                      {TIER_LABEL[a.tier]}
                    </span>
                    <span className="title-picker__option-name">{a.titleName}</span>
                    <span className="title-picker__option-source">
                      {a.family !== null ? `${a.name} · ${TIER_LABEL[a.tier]}` : a.name}
                    </span>
                  </div>
                  {isEquipped && (
                    <span className="title-picker__option-state mono">
                      <Check size={14} strokeWidth={1.75} aria-hidden="true" />
                      Equipado
                    </span>
                  )}
                </button>
              </li>
            );
          })}
        </ul>
      </GlisseModal>
    </section>
  );
};
