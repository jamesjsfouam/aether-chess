import React from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import type { FactionId } from '../../engine/types';
import { RivalCommanderPortrait } from './RivalCommanderPortrait';

export interface CampaignCommsMessage {
  id: string;
  commanderName: string;
  faction: FactionId;
  text: string;
  emotion: 'neutral' | 'alert' | 'critical';
}

interface Props {
  message: CampaignCommsMessage | null;
}

const EMOTION_BORDERS: Record<CampaignCommsMessage['emotion'], string> = {
  neutral: 'border-sky-400/40',
  alert: 'border-amber-400/55',
  critical: 'border-rose-500/65',
};

export const CampaignCommsToast: React.FC<Props> = ({ message }) => {
  return (
    <AnimatePresence>
      {message && (
        <motion.aside
          key={message.id}
          data-testid="campaign-comms-toast"
          initial={{ x: 40, opacity: 0 }}
          animate={{ x: 0, opacity: 1 }}
          exit={{ x: 40, opacity: 0 }}
          transition={{ duration: 0.28, ease: 'easeOut' }}
          className={`pointer-events-none fixed top-24 right-4 z-30 flex w-[min(90vw,23rem)] items-start gap-3 rounded-2xl border bg-[#0b1019]/88 p-3.5 shadow-2xl backdrop-blur-[24px] ${
            EMOTION_BORDERS[message.emotion]
          }`}
        >
          <RivalCommanderPortrait faction={message.faction} emotion={message.emotion} />
          <div className="min-w-0 flex-1">
            <div className="text-[10px] font-black uppercase tracking-[0.2em] text-slate-400">
              {message.commanderName}
            </div>
            <motion.p
              initial={{ opacity: 0.3 }}
              animate={{ opacity: 1 }}
              transition={{ duration: 0.45 }}
              className="mt-1 text-xs leading-relaxed text-slate-100"
            >
              "{message.text}"
            </motion.p>
          </div>
        </motion.aside>
      )}
    </AnimatePresence>
  );
};
