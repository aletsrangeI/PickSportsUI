import { useState } from 'react';
import type { FC } from 'react';
import { AlertCircle, Play } from 'lucide-react';
import { useCardPlay } from '../../hooks/useCardPlay';
import type { CardPhase } from '../../types';
import { CardUseItem } from './CardUseItem';
import { PlayCardModal } from './PlayCardModal';
import './CardPlayPanel.css';

interface CardPlayPanelProps {
  quinielaId: number;
}

const PHASE_LABEL: Record<CardPhase, string> = {
  BEFORE: 'Abierta',
  DURING: 'En curso',
  CLOSED: 'Cerrada',
};

/** Panel «Jugar una carta» del álbum: jornada vigente, distancia al líder y la carta en uso (SPEC-032 entrega 2). */
export const CardPlayPanel: FC<CardPlayPanelProps> = ({ quinielaId }) => {
  const { state, isLoading, isError, refetch, playCard, chooseReservedPick, isChoosing } =
    useCardPlay(quinielaId);
  const [modalOpen, setModalOpen] = useState(false);
  const [modalKey, setModalKey] = useState(0);
  const [pickError, setPickError] = useState<string | null>(null);

  const handleChoose = async (useId: number, pickAbbr: string) => {
    setPickError(null);
    try {
      await chooseReservedPick(useId, pickAbbr);
    } catch (err) {
      setPickError(err instanceof Error ? err.message : 'No se pudo guardar la elección.');
    }
  };

  const openModal = () => {
    setModalKey((k) => k + 1);
    setModalOpen(true);
  };

  const heading = (
    <h2 id="card-play-title" className="card-play-panel__heading">
      Jugar una carta
    </h2>
  );

  if (isLoading) {
    return (
      <section className="card-play-panel" aria-labelledby="card-play-title">
        {heading}
        <p className="card-play-panel__status" role="status">
          Cargando jugada...
        </p>
      </section>
    );
  }

  if (isError || !state) {
    return (
      <section className="card-play-panel" aria-labelledby="card-play-title">
        {heading}
        <div className="card-play-panel__state" role="alert">
          <p>No pudimos cargar la jugada.</p>
          <button type="button" className="card-play-panel__action card-play-panel__action--ghost" onClick={() => void refetch()}>
            Reintentar
          </button>
        </div>
      </section>
    );
  }

  const myUse = state.myUse;
  const gapText =
    state.gap === null
      ? null
      : state.gap === 0
        ? 'Vas en el liderato.'
        : `Estás a ${state.gap} ${state.gap === 1 ? 'punto' : 'puntos'} del líder.`;

  return (
    <section className="card-play-panel" aria-labelledby="card-play-title">
      <header className="card-play-panel__head">
        {heading}
        <span className={`card-play-panel__phase card-play-panel__phase--${state.phase.toLowerCase()}`}>
          {PHASE_LABEL[state.phase]}
        </span>
      </header>

      <p className="card-play-panel__week">{state.weekName}</p>
      {gapText && <p className="card-play-panel__gap">{gapText}</p>}

      {myUse && (
        <div className="card-play-panel__use">
          <h3 className="card-play-panel__subtitle">Tu carta en uso</h3>
          <CardUseItem
            use={myUse}
            choosing={isChoosing}
            onChoosePick={
              myUse.canChoosePick
                ? (pickAbbr) => {
                    void handleChoose(myUse.id, pickAbbr);
                  }
                : undefined
            }
          />
        </div>
      )}

      {pickError && (
        <p className="card-play-panel__error" role="alert">
          {pickError}
        </p>
      )}

      {!myUse && state.canPlay && state.effects.length > 0 && (
        <button type="button" className="card-play-panel__action" onClick={openModal}>
          <Play size={16} aria-hidden="true" />
          <span>Elegir carta</span>
        </button>
      )}

      {!myUse && !state.canPlay && state.reason && (
        <p className="card-play-panel__reason" role="status">
          <AlertCircle size={16} aria-hidden="true" />
          <span>{state.reason}</span>
        </p>
      )}

      {!myUse && (
        <PlayCardModal
          key={modalKey}
          open={modalOpen}
          onOpenChange={setModalOpen}
          state={state}
          onPlay={playCard}
        />
      )}
    </section>
  );
};
