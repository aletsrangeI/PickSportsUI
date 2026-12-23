import React, { useState } from 'react';
import { Switch } from 'glisse';
import { Layers, Loader2 } from 'lucide-react';
import type { Quiniela } from '../../types';
import { useGetCardAlbumQuery, useSetCardsEnabledMutation } from '../../services/api';
import './CardsToggle.css';

interface CardsToggleProps {
  quiniela: Quiniela;
}

/**
 * Interruptor de cartas coleccionables (SPEC-032). Solo se muestra si el álbum del servidor
 * responde isEligible y canManage. No consulta el álbum en quinielas no deportivas ni sin temporada.
 */
export const CardsToggle: React.FC<CardsToggleProps> = ({ quiniela }) => {
  const [setCardsEnabled, { isLoading }] = useSetCardsEnabledMutation();
  const [error, setError] = useState<string | null>(null);

  const mayConsultAlbum =
    quiniela.quinielaType !== 'CustomEvents' && quiniela.seasonId != null && quiniela.isActive && !quiniela.isArchived;
  const { data: albumResponse } = useGetCardAlbumQuery(quiniela.id, { skip: !mayConsultAlbum });
  const album = albumResponse?.isSuccess ? albumResponse.data : null;
  if (!album?.isEligible || !album.canManage) {
    return null;
  }

  const enabled = quiniela.cardsEnabled === true;

  const handleToggle = async (next: boolean) => {
    setError(null);
    try {
      const res = await setCardsEnabled({ quinielaId: quiniela.id, enabled: next }).unwrap();
      if (!res.isSuccess) setError(res.message || 'No se pudieron cambiar las cartas.');
    } catch (err) {
      const e = err as { data?: { message?: string } };
      setError(e?.data?.message || 'No se pudieron cambiar las cartas.');
    }
  };

  return (
    <div className="cards-toggle">
      <div className="cards-toggle__text">
        <span id="cards-toggle-label" className="cards-toggle__title">
          <Layers size={16} aria-hidden="true" />
          Cartas coleccionables de {quiniela.name}
        </span>
        <span id="cards-toggle-desc" className="cards-toggle__desc">
          Un sobre por llenar a mano toda la jornada. Se entregan también los de las jornadas ya jugadas.
        </span>
        {error && <span className="cards-toggle__error" role="alert">{error}</span>}
      </div>
      <div className="cards-toggle__control">
        {isLoading && <Loader2 size={14} className="cards-toggle__spinner" aria-hidden="true" />}
        <Switch
          checked={enabled}
          onCheckedChange={handleToggle}
          disabled={isLoading}
          aria-labelledby="cards-toggle-label"
          aria-describedby="cards-toggle-desc"
        />
      </div>
    </div>
  );
};
