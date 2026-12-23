import type { CardRarityCode } from '../../types';

export interface RarityMeta {
  label: string;
  symbol: string;
  order: number;
}

/** SPEC-032: nombre, símbolo y orden de cada rareza. */
export const RARITY_META: Record<CardRarityCode, RarityMeta> = {
  COMMON: { label: 'Común', symbol: '◆', order: 0 },
  FULL_ART: { label: 'Arte completo', symbol: '★★', order: 1 },
  SPECIAL_ILLUSTRATION: { label: 'Ilustración especial', symbol: '★★ SIR', order: 2 },
  MEGA: { label: 'Mega ataque', symbol: '★★★', order: 3 },
  GOLD: { label: 'Dorada', symbol: '✦', order: 4 },
};
