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
    <div
      data-testid="promotion-modal"
      className="fixed inset-0 z-50 flex items-center justify-center overflow-hidden bg-black/82 backdrop-blur-md p-4"
    >
      {/* Converging Luminous Transmutation Rings & Chains + 4 Orbiting Silhouettes */}
      <motion.div
        aria-hidden="true"
        initial={{ scale: 2.1, opacity: 0 }}
        animate={{ scale: 1, opacity: 0.6, rotate: 180 }}
        transition={{ duration: 0.75, ease: 'easeOut' }}
        className="pointer-events-none absolute h-[30rem] w-[30rem] rounded-full border border-dashed border-sky-400/45 shadow-[0_0_80px_rgba(56,189,248,0.22)]"
      />
      <motion.div
        aria-hidden="true"
        initial={{ scale: 0.4, opacity: 0.8 }}
        animate={{ scale: 1.25, opacity: 0.35, rotate: -120 }}
        transition={{ duration: 0.9, ease: 'easeOut' }}
        className="pointer-events-none absolute h-[22rem] w-[22rem] rounded-full border border-amber-400/35"
      />
      <motion.div
        aria-hidden="true"
        animate={{ rotate: 360 }}
        transition={{ duration: 8, repeat: Infinity, ease: 'linear' }}
        className="pointer-events-none absolute h-[34rem] w-[34rem]"
      >
        {(['q', 'r', 'b', 'n'] as PieceType[]).map((pt, idx) => {
          const pos =
            idx === 0
              ? 'top-0 left-1/2 -translate-x-1/2'
              : idx === 1
              ? 'right-0 top-1/2 -translate-y-1/2'
              : idx === 2
              ? 'bottom-0 left-1/2 -translate-x-1/2'
              : 'left-0 top-1/2 -translate-y-1/2';
          return (
            <div key={pt} className={`absolute ${pos} h-10 w-10 opacity-45`}>
              <FactionPieceSVG type={pt} faction={faction} color="w" className="h-full w-full" />
            </div>
          );
        })}
      </motion.div>

      <motion.div
        initial={{ scale: 0.86, opacity: 0, y: 16 }}
        animate={{ scale: 1, opacity: 1, y: 0 }}
        transition={{ type: 'spring', stiffness: 360, damping: 24 }}
        className="liquid-glass relative z-10 w-full max-w-md rounded-3xl border border-white/20 bg-[#0b1019]/90 p-5 shadow-2xl"
      >
        <div className="flex items-center justify-between border-b border-white/10 pb-3">
          <div>
            <div className="text-[10px] font-black uppercase tracking-[0.24em] text-sky-300">
              TRANSMUTACIÓN EN OCTAVA FILA
            </div>
            <h3 className="font-display text-base font-black uppercase tracking-wider text-white">
              Coronación de Pieza
            </h3>
          </div>
          <button
            onClick={onCancel}
            className="rounded-lg border border-white/10 bg-white/5 p-1.5 text-slate-300 hover:bg-white/15 hover:text-white cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="mt-4 grid grid-cols-2 gap-3">
          {options.map((pt, idx) => {
            const abilityId = getAbilityForPiece(faction, pt, gameMode);
            const ability = abilityId ? ABILITIES[abilityId] : null;
            return (
              <motion.button
                key={pt}
                initial={{ opacity: 0, scale: 0.8, y: 10 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                transition={{ delay: idx * 0.06, duration: 0.25 }}
                onClick={() => onSelect(pt)}
                className="group flex flex-col items-center rounded-2xl border border-white/15 bg-black/40 p-3.5 text-center transition duration-150 hover:-translate-y-1 hover:border-[#81b64c] hover:bg-[#2e3824]/45 cursor-pointer"
              >
                <div className="h-14 w-14 transition-transform duration-150 group-hover:scale-110">
                  <FactionPieceSVG
                    type={pt}
                    faction={faction}
                    overpowered={gameMode === 'overpowered'}
                  />
                </div>
                <span className="mt-2 text-xs font-extrabold text-white">
                  {getPieceDisplayName(gameMode, faction, pt)}
                </span>
                <span className="mt-0.5 text-[10px] font-semibold text-[#a3d160]">
                  {ability ? `${ability.name} (${ability.shortTag})` : 'Estándar'}
                </span>
              </motion.button>
            );
          })}
        </div>
      </motion.div>
    </div>
  );
};
