import React, { useEffect, useRef } from 'react';
import { motion, useIsPresent } from 'framer-motion';
import type { FactionId } from '../../engine/types';
import { FACTIONS } from '../../engine/factions';
import { AlienEmblemIcon, FutureEmblemIcon, MedievalEmblemIcon } from '../icons/CustomIcons';

interface Props {
  chapterNumber: number;
  faction: Exclude<FactionId, 'classic'>;
  title: string;
  motto: string;
  onComplete: () => void;
}

const ACCENTS: Record<Exclude<FactionId, 'classic'>, string> = {
  future: '#38bdf8',
  medieval: '#f59e0b',
  alien: '#10b981',
};

export const ChapterIntroSequence: React.FC<Props> = ({
  chapterNumber,
  faction,
  title,
  motto,
  onComplete,
}) => {
  const onCompleteRef = useRef(onComplete);
  onCompleteRef.current = onComplete;
  const doneRef = useRef(false);
  const isPresent = useIsPresent();

  const finish = () => {
    if (doneRef.current) return;
    doneRef.current = true;
    onCompleteRef.current();
  };

  useEffect(() => {
    doneRef.current = false;
    const timer = window.setTimeout(finish, 1800);
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        finish();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener('keydown', onKey);
    };
  }, [chapterNumber, faction]);

  const accent = ACCENTS[faction];
  const roman = chapterNumber === 1 ? 'I' : chapterNumber === 2 ? 'II' : 'III';

  return (
    <motion.div
      data-testid="chapter-intro-sequence"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.28 }}
      style={{ pointerEvents: isPresent ? 'auto' : 'none' }}
      className="fixed inset-0 z-50 flex items-center justify-center overflow-hidden bg-[#121417]/80 backdrop-blur-sm"
    >
      {/* Chromatic Faction Sweep */}
      <motion.div
        initial={{ x: '-110%', opacity: 0.25 }}
        animate={{ x: '110%', opacity: 0.8 }}
        transition={{ duration: 1.35, ease: [0.22, 1, 0.36, 1] }}
        style={{
          background: `linear-gradient(90deg, transparent 0%, ${accent}33 50%, transparent 100%)`,
        }}
        className="pointer-events-none absolute inset-y-0 w-1/2"
      />

      {/* Animated Vector Frame Lines */}
      <svg
        viewBox="0 0 600 220"
        className="pointer-events-none absolute h-[240px] w-[min(92vw,620px)]"
        fill="none"
      >
        <motion.path
          d="M24 18 H576 V202 H24 Z"
          stroke={accent}
          strokeOpacity="0.45"
          strokeWidth="1.5"
          initial={{ pathLength: 0 }}
          animate={{ pathLength: 1 }}
          transition={{ duration: 0.9, ease: 'easeOut' }}
        />
      </svg>

      {/* Staggered Typographic Reveal */}
      <div className="relative z-10 flex flex-col items-center px-6 text-center">
        <motion.div
          initial={{ scale: 0.7, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ duration: 0.35 }}
          className="mb-3 flex h-12 w-12 items-center justify-center rounded-2xl border border-white/15 bg-white/5"
          style={{ color: accent }}
        >
          {faction === 'future' ? (
            <FutureEmblemIcon className="h-7 w-7" />
          ) : faction === 'medieval' ? (
            <MedievalEmblemIcon className="h-7 w-7" />
          ) : (
            <AlienEmblemIcon className="h-7 w-7" />
          )}
        </motion.div>

        <motion.div
          initial={{ y: 12, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ duration: 0.35, delay: 0.14 }}
          className="text-xs font-black uppercase tracking-[0.28em]"
          style={{ color: accent }}
        >
          CAPÍTULO {roman} · {FACTIONS[faction].name}
        </motion.div>

        <motion.h2
          initial={{ y: 16, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ duration: 0.4, delay: 0.28 }}
          className="font-display mt-1.5 text-3xl font-black tracking-tight text-white sm:text-4xl"
        >
          {title}
        </motion.h2>

        <motion.p
          initial={{ y: 12, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ duration: 0.38, delay: 0.45 }}
          className="mt-2 max-w-md text-sm font-medium text-slate-300"
        >
          {motto}
        </motion.p>

        <button type="button" onClick={finish}
          className="mt-5 min-h-11 rounded-[2px] border border-[#2A2F3A] bg-[#1A1D23] px-4 text-xs text-[#F4F1EA]">
          Omitir introducción
        </button>
      </div>
    </motion.div>
  );
};
