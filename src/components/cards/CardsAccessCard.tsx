import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Layers } from 'lucide-react';
import { useGetCardAlbumQuery, useGetCardPlayQuery } from '../../services/api';
import { useActiveQuiniela } from '../../hooks/useCardAlbum';
import './CardsAccessCard.css';

/** Tarjeta-enlace al álbum de cartas. Solo aparece si la quiniela activa tiene cartas (SPEC-032). */
export const CardsAccessCard: React.FC = () => {
  const { quiniela } = useActiveQuiniela();
  const enabled = quiniela?.cardsEnabled === true;
  const { data } = useGetCardAlbumQuery(quiniela?.id ?? 0, { skip: !enabled });
  const album = data?.data;
  // Solo se consulta si la quiniela tiene cartas activadas.
  const { data: playData } = useGetCardPlayQuery({ quinielaId: quiniela?.id ?? 0 }, { skip: !enabled });
  const play = playData?.isSuccess ? playData.data : null;
  const canPlayNow = play !== null && play.canPlay && play.myUse === null;

  if (!enabled || !album) return null;

  const unopened = album.packs.filter((p) => p.openedAt == null).length;

  return (
    <Link to="/cards" className="cards-access arena-banner" aria-label="Ir al álbum de cartas">
      <span className="cards-access__content">
        <span className="cards-access__title">Álbum de cartas</span>
        <span className="cards-access__text">Llevas {album.baseOwned} de {album.baseTotal}</span>
        {unopened > 0 && (
          <span className="cards-access__packs">
            Tienes {unopened} {unopened === 1 ? 'sobre' : 'sobres'} por abrir
          </span>
        )}
        {canPlayNow && <span className="cards-access__packs">Puedes jugar una carta</span>}
      </span>
      <ArrowRight size={18} className="cards-access__arrow" aria-hidden="true" />
      <Layers size={68} strokeWidth={1.5} className="arena-banner__watermark" aria-hidden="true" />
    </Link>
  );
};
