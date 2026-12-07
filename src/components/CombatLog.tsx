import React from 'react';
import { Sparkles } from 'lucide-react';
import type { MoveRecord } from '../engine/types';

interface Props {
  moves: MoveRecord[];
}

export const CombatLog: React.FC<Props> = ({ moves }) => {
  return (
    <div className="flex flex-col rounded-2xl border border-slate-800/90 bg-slate-900/60 backdrop-blur-xl p-4 h-[260px]">
      <div className="flex items-center justify-between border-b border-slate-800 pb-2">
        <span className="text-xs font-bold uppercase tracking-wider text-slate-400">
          Registro Táctico
        </span>
        <span className="text-[11px] font-mono text-slate-500">{moves.length} jugadas</span>
      </div>

      <div className="mt-2 flex-1 overflow-y-auto space-y-1.5 pr-1">
        {moves.length === 0 ? (
          <p className="text-xs text-slate-500 pt-2">
            Realiza tu primera jugada o activa una habilidad para iniciar el combate.
          </p>
        ) : (
          [...moves].reverse().map((m) => (
            <div
              key={m.id}
              className={`rounded-lg border px-2.5 py-1.5 text-xs ${
                m.color === 'w'
                  ? 'border-slate-800 bg-slate-950/70 text-slate-200'
                  : 'border-rose-950/50 bg-rose-950/20 text-rose-200'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="font-mono font-semibold">
                  {m.turnNumber}. {m.color === 'w' ? 'TÚ' : 'SF'} · {m.notation}
                </span>
                {m.isBrilliant && (
                  <span className="inline-flex items-center gap-0.5 rounded bg-amber-400/20 px-1.5 py-0.5 text-[10px] font-black text-amber-300">
                    <Sparkles className="h-2.5 w-2.5" /> !!
                  </span>
                )}
              </div>
              {m.details && (
                <div className="mt-0.5 text-[11px] text-slate-400">{m.details}</div>
              )}
            </div>
          ))
        )}
      </div>
    </div>
  );
};
