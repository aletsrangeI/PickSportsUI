import React from 'react';
import { useUpdateQuinielaCupMutation } from '../../services/api';
import type { ChampionCardDto } from '../../types';
import { CupEditor } from '../duels/CupEditor';

interface QuinielaCupEditorProps {
  card: ChampionCardDto;
  quinielaId: number;
  seasonId: number;
}

/** Copa y castigo del campeón de la quiniela; reutiliza la UI de CupEditor. */
export const QuinielaCupEditor: React.FC<QuinielaCupEditorProps> = ({
  card,
  quinielaId,
  seasonId,
}) => {
  const [updateCup] = useUpdateQuinielaCupMutation();

  return (
    <CupEditor
      idKey={`quiniela-${quinielaId}-${seasonId}`}
      initialCupName={card.cupName}
      initialPunishmentText={card.punishmentText}
      heading="Tu copa de la quiniela"
      placeholder="Copa de la Quiniela"
      onSave={async (cupName, punishmentText) => {
        await updateCup({
          quinielaId,
          seasonId,
          cupName: cupName || null,
          punishmentText: punishmentText || null,
        }).unwrap();
      }}
    />
  );
};
