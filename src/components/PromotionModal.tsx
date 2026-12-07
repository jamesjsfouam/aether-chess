import React from 'react';
import { motion } from 'framer-motion';
import { X } from 'lucide-react';
import {
  ABILITIES,
  getAbilityForPiece,
  getPieceDisplayName,
} from '../engine/factions';
import type { FactionId, GameMode, PieceType } from '../engine/types';
import { FactionPieceSVG } from './pieces/FactionPieceSVG';

interface Props {
  faction: Exclude<FactionId, 'classic'>;
  gameMode: GameMode;
  availableTypes: PieceType[];
  onSelect: (pieceType: PieceType) => void;
  onCancel: () => void;
}

const PROMO_ORDER: PieceType[] = ['q', 'r', 'b', 'n'];

export const PromotionModal: React.FC<Props> = ({
  faction,
  gameMode,
  availableTypes,
  onSelect,
  onCancel,
}) => {
  const options = PROMO_ORDER.filter((pt) => availableTypes.includes(pt));

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 backdrop-blur-xs p-4">
      <motion.div
        initial={{ scale: 0.9, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        className="w-full max-w-sm rounded-2xl border border-[#3d3b36] bg-[#262522] p-5 shadow-2xl"
      >
        <div className="flex items-center justify-between border-b border-[#383632] pb-3">
          <div>
            <h3 className="text-sm font-extrabold uppercase tracking-wider text-white">
              Coronación de Pieza
            </h3>
            <p className="text-[11px] text-[#989590]">
              Elige la evolución táctica en última fila
            </p>
          </div>
          <button
            onClick={onCancel}
            className="rounded-md p-1 text-[#989590] hover:bg-[#33312d] hover:text-white cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="mt-4 grid grid-cols-2 gap-2.5">
          {options.map((pt) => {
            const abilityId = getAbilityForPiece(faction, pt, gameMode);
            const ability = abilityId ? ABILITIES[abilityId] : null;
            return (
              <button
                key={pt}
                onClick={() => onSelect(pt)}
                className="flex flex-col items-center rounded-xl border border-[#3a3834] bg-[#1e1d1a] p-3 text-center transition hover:border-[#81b64c] hover:bg-[#2e3824]/50 cursor-pointer"
              >
                <div className="h-12 w-12">
                  <FactionPieceSVG
                    type={pt}
                    faction={faction}
                    overpowered={gameMode === 'overpowered'}
                  />
                </div>
                <span className="mt-2 text-xs font-bold text-white">
                  {getPieceDisplayName(gameMode, faction, pt)}
                </span>
                <span className="mt-0.5 text-[10px] text-[#a3d160]">
                  {ability ? `${ability.name} (${ability.shortTag})` : 'Estándar'}
                </span>
              </button>
            );
          })}
        </div>
      </motion.div>
    </div>
  );
};
