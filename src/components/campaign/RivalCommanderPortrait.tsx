import React from 'react';
import type { FactionId } from '../../engine/types';

interface Props {
  faction: FactionId;
  emotion?: 'neutral' | 'alert' | 'critical';
  className?: string;
}

export const RivalCommanderPortrait: React.FC<Props> = ({
  faction,
  emotion = 'neutral',
  className = 'h-11 w-11',
}) => {
  const pulseColor =
    emotion === 'critical'
      ? '#f43f5e'
      : faction === 'future'
      ? '#38bdf8'
      : faction === 'medieval'
      ? '#f59e0b'
      : faction === 'alien'
      ? '#10b981'
      : '#94a3b8';

  if (faction === 'future') {
    return (
      <div
        className={`relative flex items-center justify-center overflow-hidden rounded-xl border border-sky-400/40 bg-slate-950/90 ${className}`}
      >
        <svg viewBox="0 0 24 24" className="h-6 w-6" fill="none" stroke={pulseColor} strokeWidth="1.75">
          <rect x="4" y="4" width="16" height="16" rx="3" />
          <path d="M8 14v-4" className="animate-pulse" />
          <path d="M12 17V7" className="animate-pulse" />
          <path d="M16 15V9" className="animate-pulse" />
        </svg>
      </div>
    );
  }

  if (faction === 'medieval') {
    return (
      <div
        className={`relative flex items-center justify-center overflow-hidden rounded-xl border border-amber-400/45 bg-slate-950/90 ${className}`}
      >
        <svg viewBox="0 0 24 24" className="h-6 w-6" fill="none" stroke={pulseColor} strokeWidth="1.75">
          <path d="M12 3l7 3v5c0 4.5-3 8.2-7 10-4-1.8-7-5.5-7-10V6l7-3z" />
          <path d="M12 8v7" className="animate-pulse" />
          <path d="M9.5 11.5h5" className="animate-pulse" />
        </svg>
      </div>
    );
  }

  if (faction === 'alien') {
    return (
      <div
        className={`relative flex items-center justify-center overflow-hidden rounded-xl border border-emerald-400/45 bg-slate-950/90 ${className}`}
      >
        <svg viewBox="0 0 24 24" className="h-6 w-6" fill="none" stroke={pulseColor} strokeWidth="1.75">
          <circle cx="12" cy="12" r="3" />
          <circle cx="12" cy="12" r="7" strokeDasharray="4 3" className="animate-pulse" />
          <path d="M12 2v3M12 19v3M2 12h3M19 12h3" />
        </svg>
      </div>
    );
  }

  return (
    <div
      className={`relative flex items-center justify-center overflow-hidden rounded-xl border border-slate-400/35 bg-slate-950/90 ${className}`}
    >
      <svg viewBox="0 0 24 24" className="h-6 w-6" fill="none" stroke={pulseColor} strokeWidth="1.75">
        <circle cx="12" cy="12" r="7" />
        <path d="M12 5v14M5 12h14" />
      </svg>
    </div>
  );
};
