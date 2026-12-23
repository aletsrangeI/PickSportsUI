import React, { useState } from 'react';
import { AlertCircle, Users } from 'lucide-react';
import { GlisseModal } from '../../components/common/GlisseModal';
import { UserAvatar } from '../../components/common/UserAvatar';
import { usePageTelemetry } from '../../components/layout/PageTelemetryContext';
import { CardThumb } from '../../components/cards/CardThumb';
import { CollectibleCard } from '../../components/cards/CollectibleCard';
import { CardsToggle } from '../../components/cards/CardsToggle';
import { PackOpening } from '../../components/cards/PackOpening';
import { CardPlayPanel } from '../../components/cards/CardPlayPanel';
import { RARITY_META } from '../../components/cards/rarity';
import { useCardAlbum, type CardFilter } from '../../hooks/useCardAlbum';
import type { CardDto, CardPackDto } from '../../types';
import './CardsPage.css';

const FILTERS: { value: CardFilter; label: string }[] = [
  { value: 'all', label: 'Todas' },
  { value: 'missing', label: 'Me faltan' },
  { value: 'duplicates', label: 'Repetidas' },
  { value: 'rare', label: 'Raras' },
];

/** Efectos que todavía no se pueden usar (SPEC-032 entrega 2, §15). */
const UNAVAILABLE_EFFECTS = ['cambio', 'medio'];

interface CardDetailProps {
  card: CardDto;
}

/** Contenido del detalle: con copias muestra la carta grande; sin copias, solo texto. */
const CardDetail: React.FC<CardDetailProps> = ({ card }) => {
  const owned = card.copies > 0;
  const rarity = RARITY_META[card.rarity];

  return (
    <div className="cards-page__detail">
      {owned && (
        <div className="cards-page__detail-art">
          <CollectibleCard card={card} className="cards-page__detail-card" interactive />
        </div>
      )}

      <p className="cards-page__detail-rarity">
        <span aria-hidden="true">{rarity.symbol}</span> {rarity.label}
      </p>
      <p className="cards-page__detail-effect">
        <strong>{card.effectName}</strong>
        <span>{card.effectText}</span>
      </p>

      {owned ? (
        <>
          <p className="cards-page__detail-copies">
            {card.copies === 1 ? 'Tienes 1 copia.' : `Tienes ${card.copies} copias.`}
            {card.usedCopies > 0 && (card.usedCopies === 1 ? ' 1 usada.' : ` ${card.usedCopies} usadas.`)}
          </p>
          {card.imageCredit && (
            <p className="cards-page__detail-credit">Foto: {card.imageCredit}</p>
          )}
        </>
      ) : (
        <p className="cards-page__detail-copies">Te falta esta carta.</p>
      )}

      {card.rarerHolders.length > 0 && (
        <section className="cards-page__holders" aria-labelledby="cards-holders-title">
          <h3 id="cards-holders-title" className="cards-page__holders-title">
            Versión más rara en manos de
          </h3>
          <ul className="cards-page__holders-list">
            {card.rarerHolders.map((h) => (
              <li key={`${h.alias}-${h.rarity}`} className="cards-page__holder">
                <UserAvatar src={h.avatarUrl} alt={h.alias} size="xs" />
                <span className="cards-page__holder-alias">{h.alias}</span>
                <span className="cards-page__holder-rarity">{RARITY_META[h.rarity].label}</span>
              </li>
            ))}
          </ul>
        </section>
      )}


      {UNAVAILABLE_EFFECTS.includes(card.effectKey) && (
        <p className="cards-page__notice">Próximamente.</p>
      )}
    </div>
  );
};

/** Álbum de cartas coleccionables (SPEC-032, ruta /cards). */
export const CardsPage: React.FC = () => {
  const {
    quiniela,
    quinielaId,
    album,
    isLoading,
    isError,
    hasNoQuiniela,
    refetch,
    filter,
    setFilter,
    unopenedPacks,
    filteredCommons,
    filteredRares,
    filteredCount,
  } = useCardAlbum();

  const [selected, setSelected] = useState<CardDto | null>(null);
  const [openingPack, setOpeningPack] = useState<CardPackDto | null>(null);

  usePageTelemetry({
    title: 'Álbum',
    subtitle: quiniela?.name,
    statusBadge: { label: 'COLECCIÓN', tone: 'arena' },
    hideRightRail: true,
    mode: 'arena',
  });

  if (hasNoQuiniela) {
    return (
      <div className="cards-page__state">
        <AlertCircle size={40} aria-hidden="true" />
        <h2>No tienes ninguna quiniela seleccionada</h2>
        <p>Crea o únete a una quiniela para coleccionar cartas.</p>
      </div>
    );
  }

  if (isLoading) {
    return (
      <div className="cards-page__state" role="status">
        <p>Cargando álbum...</p>
      </div>
    );
  }

  if (isError || !album) {
    return (
      <div className="cards-page__state" role="alert">
        <p>No pudimos cargar el álbum.</p>
        <button type="button" className="cards-page__action" onClick={() => void refetch()}>
          Reintentar
        </button>
      </div>
    );
  }

  if (!album.isEligible) {
    return (
      <div className="cards-page__state">
        <p>Las cartas solo están disponibles en quinielas de Liga MX con temporada.</p>
      </div>
    );
  }

  if (!album.cardsEnabled) {
    return (
      <div className="cards-page__state">
        {album.canManage && quiniela ? (
          <CardsToggle quiniela={quiniela} />
        ) : (
          <p>El organizador todavía no activa las cartas en esta quiniela.</p>
        )}
      </div>
    );
  }

  const closeOpening = () => {
    setOpeningPack(null);
    void refetch();
  };

  const basePct = album.baseTotal > 0 ? Math.round((album.baseOwned / album.baseTotal) * 100) : 0;

  return (
    <div className="cards-page">
      <section className="cards-page__progress" aria-labelledby="cards-progress-title">
        <h2 id="cards-progress-title" className="cards-page__heading">Tu colección</h2>
        <div className="cards-page__progress-counts">
          <span className="cards-page__progress-main">
            {album.baseOwned} de {album.baseTotal}
          </span>
          <span className="cards-page__progress-rare">
            {album.rareOwned} de {album.rareTotal} raras
          </span>
        </div>
        <div
          className="cards-page__bar"
          role="progressbar"
          aria-label="Avance de las cartas comunes"
          aria-valuemin={0}
          aria-valuemax={album.baseTotal}
          aria-valuenow={album.baseOwned}
        >
          <span className="cards-page__bar-fill" style={{ width: `${basePct}%` }} />
        </div>
        <p className="cards-page__how">
          Llena a mano todos los partidos antes del primero de la jornada. Si se autollena alguno, esa jornada no da sobre.
        </p>
      </section>

      <CardPlayPanel quinielaId={quinielaId} />

      {unopenedPacks.length > 0 && (
        <section className="cards-page__packs" aria-labelledby="cards-packs-title">
          <h2 id="cards-packs-title" className="cards-page__heading">Sobres por abrir</h2>
          <ul className="cards-page__pack-list">
            {unopenedPacks.map((pack) => (
              <li key={pack.id} className="cards-page__pack">
                <span className="cards-page__pack-name">{pack.weekName}</span>
                <button
                  type="button"
                  className="cards-page__action"
                  onClick={() => setOpeningPack(pack)}
                >
                  Abrir sobre
                </button>
              </li>
            ))}
          </ul>
        </section>
      )}

      <div className="cards-page__filters" role="group" aria-label="Filtrar cartas">
        {FILTERS.map((f) => (
          <button
            key={f.value}
            type="button"
            className={`cards-page__filter${filter === f.value ? ' cards-page__filter--active' : ''}`}
            aria-pressed={filter === f.value}
            onClick={() => setFilter(f.value)}
          >
            {f.label}
          </button>
        ))}
      </div>

      {filteredCount === 0 ? (
        <p className="cards-page__empty">No hay cartas con este filtro.</p>
      ) : (
        <>
          {filteredCommons.length > 0 && (
            <ul className="cards-page__grid" aria-label="Cartas comunes">
              {filteredCommons.map((card) => (
                <li key={card.number} className="cards-page__grid-item">
                  <CardThumb card={card} onSelect={setSelected} />
                </li>
              ))}
            </ul>
          )}

          {filteredRares.length > 0 && (
            <section className="cards-page__rares" aria-labelledby="cards-rares-title">
              <h2 id="cards-rares-title" className="cards-page__heading">Versiones raras</h2>
              <ul className="cards-page__grid" aria-label="Versiones raras">
                {filteredRares.map((card) => (
                  <li key={card.number} className="cards-page__grid-item">
                    <CardThumb card={card} onSelect={setSelected} />
                  </li>
                ))}
              </ul>
            </section>
          )}
        </>
      )}

      {album.collectors.length > 0 && (
        <section className="cards-page__collectors" aria-labelledby="cards-collectors-title">
          <h2 id="cards-collectors-title" className="cards-page__heading">
            <Users size={16} aria-hidden="true" /> Coleccionistas
          </h2>
          <ul className="cards-page__collector-list">
            {album.collectors.map((c) => (
              <li key={c.memberId} className="cards-page__collector">
                <UserAvatar src={c.avatarUrl} alt={c.alias} size="sm" />
                <span className="cards-page__collector-alias">
                  {c.alias}
                  {c.isCurrentUser && <span className="cards-page__collector-you"> (tú)</span>}
                </span>
                <span className="cards-page__collector-counts">
                  {c.baseOwned} comunes · {c.rareOwned} raras
                </span>
              </li>
            ))}
          </ul>
        </section>
      )}

      <footer className="cards-page__credit">
        <p>
          Efectos holográficos de{' '}
          <a href="https://github.com/simeydotme/pokemon-cards-css" target="_blank" rel="noopener noreferrer">
            pokemon-cards-css
          </a>
          , de Simon Goellner (GPL-3.0).
        </p>
      </footer>

      <GlisseModal
        open={selected !== null}
        onOpenChange={(open) => {
          if (!open) setSelected(null);
        }}
        title={selected?.name ?? ''}
      >
        {selected && <CardDetail card={selected} />}
      </GlisseModal>

      {openingPack && (
        <PackOpening quinielaId={quinielaId} pack={openingPack} onClose={closeOpening} />
      )}
    </div>
  );
};
