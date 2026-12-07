import React from 'react';
import { motion } from 'framer-motion';
import type { FactionId } from '../../engine/types';
import { FACTIONS } from '../../engine/factions';
import { AlienEmblemIcon, FutureEmblemIcon, MedievalEmblemIcon } from '../icons/CustomIcons';
import { RivalCommanderPortrait } from './RivalCommanderPortrait';

interface Props {
  playerFaction: Exclude<FactionId, 'classic'>;
  rivalFaction: FactionId;
  episodeTitle: string;
  commanderName: string;
  openingLine: string;
}

function Emblem({ faction }: { faction: FactionId }) {
  if (faction === 'future') return <FutureEmblemIcon className="h-6 w-6 text-sky-300" />;
  if (faction === 'medieval') return <MedievalEmblemIcon className="h-6 w-6 text-amber-300" />;
  if (faction === 'alien') return <AlienEmblemIcon className="h-6 w-6 text-emerald-300" />;
  return <FutureEmblemIcon className="h-6 w-6 text-slate-300" />;
}

export const CampaignClashBanner: React.FC<Props> = ({
  playerFaction,
  rivalFaction,
  episodeTitle,
  commanderName,
  openingLine,
}) => {
  return (
    <motion.div
      data-testid="campaign-clash-banner"
      initial={{ y: -24, opacity: 0 }}
      animate={{ y: 0, opacity: 1 }}
      exit={{ y: -18, opacity: 0 }}
      transition={{ duration: 0.35, ease: 'easeOut' }}
      className="pointer-events-none fixed top-16 left-1/2 z-30 w-[min(94vw,46rem)] -translate-x-1/2 rounded-2xl border border-white/15 bg-[#0b1019]/85 px-5 py-3.5 shadow-2xl backdrop-blur-[24px]"
    >
      <div className="flex items-center justify-between gap-4">
        <div className="flex items-center gap-2.5">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-white/15 bg-white/5">
            <Emblem faction={playerFaction} />
          </div>
          <div>
            <div className="text-[10px] font-black uppercase tracking-[0.2em] text-sky-300">
              {FACTIONS[playerFaction].name}
            </div>
            <div className="font-display text-sm font-black text-white">{episodeTitle}</div>
          </div>
        </div>

        <div className="flex items-center gap-3 text-right">
          <div>
            <div className="text-[10px] font-black uppercase tracking-[0.2em] text-rose-300">
              {commanderName}
            </div>
            <div className="max-w-xs text-xs italic text-slate-200">"{openingLine}"</div>
          </div>
          <RivalCommanderPortrait faction={rivalFaction} emotion="alert" />
        </div>
      </div>
    </motion.div>
  );
};
