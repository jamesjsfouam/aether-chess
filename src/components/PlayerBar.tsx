import React from 'react';
import { Cpu, User } from 'lucide-react';
import { PIECE_MATERIAL_VALUES } from '../engine/factions';
import type { Color, FactionId, PieceType, RelicId } from '../engine/types';
import { RELICS } from '../engine/campaign';
import { FactionPieceSVG } from './pieces/FactionPieceSVG';
import { RelicIcon } from './icons/CustomIcons';

interface Props {
  side: Color;
  name: string;
  subtitle: string;
  isActive: boolean;
  clockMs: number | null;
  capturedPieces: PieceType[];
  opponentCapturedPieces: PieceType[];
  capturedFaction: FactionId;
  activeRelics?: RelicId[];
}

function formatClock(ms: number): string {
  const clamped = Math.max(0, ms);
  if (clamped < 10_000) {
    const secs = Math.floor(clamped / 1000);
    const tenths = Math.floor((clamped % 1000) / 100);
    return `0:0${secs}.${tenths}`;
  }
  const totalSecs = Math.ceil(clamped / 1000);
  const mins = Math.floor(totalSecs / 60);
  const secs = totalSecs % 60;
  return `${mins}:${secs.toString().padStart(2, '0')}`;
}

export const PlayerBar: React.FC<Props> = ({
  side,
  name,
  subtitle,
  isActive,
  clockMs,
  capturedPieces,
  opponentCapturedPieces,
  capturedFaction,
  activeRelics,
}) => {
  const myCapturedPts = capturedPieces.reduce(
    (sum, pt) => sum + PIECE_MATERIAL_VALUES[pt],
    0
  );
  const oppCapturedPts = opponentCapturedPieces.reduce(
    (sum, pt) => sum + PIECE_MATERIAL_VALUES[pt],
    0
  );
  const materialDiff = myCapturedPts - oppCapturedPts;

  const isLowTime = clockMs !== null && clockMs < 10_000;

  return (
    <div
      className={`liquid-glass flex w-full items-center justify-between gap-3 rounded-xl px-3.5 py-2 transition ${
        isActive
          ? side === 'w'
            ? 'border-emerald-400/50'
            : 'border-rose-400/50'
          : 'border-white/10'
      }`}
    >
      <div className="flex items-center gap-2.5 min-w-0">
        <div
          className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border ${
            side === 'b'
              ? 'border-rose-500/35 bg-rose-500/15 text-rose-300'
              : 'border-emerald-400/35 bg-emerald-500/15 text-emerald-300'
          }`}
        >
          {side === 'b' ? <Cpu className="h-5 w-5" /> : <User className="h-5 w-5" />}
        </div>

        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <span className="truncate text-sm font-bold text-white">{name}</span>
            <span className="hidden sm:inline text-[11px] text-slate-400 font-medium">
              {subtitle}
            </span>
          </div>

          <div className="mt-0.5 flex items-center gap-1 min-h-[18px]">
            {capturedPieces.slice(0, 12).map((pt, idx) => (
              <div key={`${pt}-${idx}`} className="h-4 w-4 opacity-90">
                <FactionPieceSVG
                  type={pt}
                  faction={capturedFaction}
                  color={side === 'w' ? 'b' : 'w'}
                />
              </div>
            ))}
            {materialDiff > 0 && (
              <span className="ml-1 text-[11px] font-bold tabular-nums text-sky-300">
                +{materialDiff}
              </span>
            )}
          </div>
        </div>
      </div>

      {/* Official Digital Clock */}
      {clockMs !== null ? (
        <div
          className={`min-w-[86px] rounded-lg px-3 py-1.5 text-right font-mono text-lg font-extrabold tabular-nums transition-colors ${
            isLowTime && isActive
              ? 'bg-rose-600 text-white animate-pulse'
              : isActive
              ? 'bg-white text-slate-950 shadow-sm'
              : 'border border-white/10 bg-black/45 text-slate-300'
          }`}
        >
          {formatClock(clockMs)}
        </div>
      ) : (
        <div className="rounded-lg border border-white/10 bg-black/45 px-3 py-1.5 font-mono text-xs font-semibold text-slate-400">
          ∞
        </div>
      )}
      {activeRelics && activeRelics.length > 0 && (
        <div className="hidden xl:flex items-center gap-1.5 pl-1">
          {activeRelics.map((rid) => {
            const relic = RELICS[rid];
            return (
              <div
                key={rid}
                title={`${relic.name}: ${relic.effectText}`}
                className="flex h-7 w-7 items-center justify-center rounded-md border border-cyan-400/35 bg-cyan-500/10 text-cyan-300 transition hover:border-amber-400/60 hover:text-amber-300"
              >
                <RelicIcon relicId={rid} className="h-4 w-4" />
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
