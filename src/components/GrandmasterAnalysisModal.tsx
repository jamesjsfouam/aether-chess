import React, { useMemo } from 'react';
import { Award, LineChart, RotateCcw, Sparkles, X } from 'lucide-react';
import type { MoveRecord } from '../engine/types';

interface Props {
  isOpen: boolean;
  moves: MoveRecord[];
  onClose: () => void;
  onJumpToPly: (ply: number) => void;
  onRetryFromPly: (ply: number) => void;
}

export const GrandmasterAnalysisModal: React.FC<Props> = ({
  isOpen,
  moves,
  onClose,
  onJumpToPly,
  onRetryFromPly,
}) => {
  const analysis = useMemo(() => {
    const whiteMoves = moves.filter((m) => m.color === 'w');
    const blackMoves = moves.filter((m) => m.color === 'b');

    const avgAcc = (list: MoveRecord[]) => {
      if (list.length === 0) return 100;
      let total = 0;
      for (const m of list) {
        if (m.classification === 'brilliant' || m.classification === 'great' || m.classification === 'best') {
          total += 98;
        } else if (m.classification === 'inaccuracy') {
          total += 76;
        } else if (m.classification === 'mistake') {
          total += 54;
        } else if (m.classification === 'blunder') {
          total += 25;
        } else {
          total += 88;
        }
      }
      return Math.round(total / list.length);
    };

    const countKind = (list: MoveRecord[], kind: string) =>
      list.filter((m) => m.classification === kind || (kind === 'brilliant' && m.isBrilliant)).length;

    const evalSeries = moves.map((m, idx) => {
      const cp = typeof m.evalCp === 'number' ? m.evalCp : 0;
      return { ply: idx + 1, cp: Math.max(-900, Math.min(900, cp)), move: m };
    });

    const keyMoments = evalSeries
      .filter(
        (pt) =>
          pt.move.isBrilliant ||
          pt.move.classification === 'brilliant' ||
          pt.move.classification === 'mistake' ||
          pt.move.classification === 'blunder' ||
          Boolean(pt.move.abilityBadge)
      )
      .slice(0, 8);

    return {
      whiteAcc: avgAcc(whiteMoves),
      blackAcc: avgAcc(blackMoves),
      brilliants: countKind(whiteMoves, 'brilliant'),
      mistakes: countKind(whiteMoves, 'mistake'),
      blunders: countKind(whiteMoves, 'blunder'),
      evalSeries,
      keyMoments,
    };
  }, [moves]);

  if (!isOpen) return null;

  const svgWidth = 640;
  const svgHeight = 140;
  const midY = svgHeight / 2;
  const pts = analysis.evalSeries;
  const polyPoints =
    pts.length > 0
      ? pts
          .map((p, idx) => {
            const x = pts.length === 1 ? svgWidth / 2 : (idx / (pts.length - 1)) * svgWidth;
            const y = midY - (p.cp / 900) * (midY - 12);
            return `${x.toFixed(1)},${y.toFixed(1)}`;
          })
          .join(' ')
      : `0,${midY} ${svgWidth},${midY}`;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-md">
      <div className="liquid-glass flex max-h-[90vh] w-full max-w-4xl flex-col overflow-hidden rounded-2xl text-slate-200">
        <div className="flex items-center justify-between border-b border-white/10 px-5 py-3.5">
          <div className="flex items-center gap-2.5">
            <LineChart className="h-5 w-5 text-sky-400" />
            <div>
              <h2 className="font-display text-base font-bold text-white">
                Análisis Post-Partida · Nivel Gran Maestro
              </h2>
              <p className="text-xs text-slate-400 font-mono">
                {moves.length} medias jugadas analizadas
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-white/10 hover:text-white cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="space-y-4 p-5 overflow-y-auto">
          {/* Accuracy Summary */}
          <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5">
            <div className="rounded-xl border border-emerald-400/35 bg-emerald-500/10 p-3 text-center">
              <div className="text-[10px] font-bold uppercase text-emerald-300">Precisión Blancas</div>
              <div className="mt-1 font-mono text-2xl font-black tabular-nums text-white">
                {analysis.whiteAcc}%
              </div>
            </div>
            <div className="rounded-xl border border-white/10 bg-white/5 p-3 text-center">
              <div className="text-[10px] font-bold uppercase text-slate-400">Precisión IA</div>
              <div className="mt-1 font-mono text-2xl font-black tabular-nums text-slate-200">
                {analysis.blackAcc}%
              </div>
            </div>
            <div className="rounded-xl border border-cyan-400/35 bg-cyan-500/10 p-3 text-center">
              <div className="text-[10px] font-bold uppercase text-cyan-300">Brillantes (!!)</div>
              <div className="mt-1 font-mono text-2xl font-black tabular-nums text-cyan-200">
                {analysis.brilliants}
              </div>
            </div>
            <div className="rounded-xl border border-amber-400/35 bg-amber-500/10 p-3 text-center">
              <div className="text-[10px] font-bold uppercase text-amber-300">Errores (?)</div>
              <div className="mt-1 font-mono text-2xl font-black tabular-nums text-amber-200">
                {analysis.mistakes}
              </div>
            </div>
            <div className="rounded-xl border border-rose-400/35 bg-rose-500/10 p-3 text-center">
              <div className="text-[10px] font-bold uppercase text-rose-300">Graves (??)</div>
              <div className="mt-1 font-mono text-2xl font-black tabular-nums text-rose-200">
                {analysis.blunders}
              </div>
            </div>
          </div>

          {/* Interactive Advantage Curve */}
          <div className="rounded-xl border border-white/10 bg-black/35 p-3.5">
            <div className="mb-2 flex items-center justify-between text-xs">
              <span className="font-bold text-slate-300">Curva de Ventaja (Centipeones)</span>
              <span className="text-[11px] text-slate-400">Haz clic en un nodo para inspeccionar</span>
            </div>
            <svg viewBox={`0 0 ${svgWidth} ${svgHeight}`} className="h-36 w-full overflow-visible">
              <line x1="0" y1={midY} x2={svgWidth} y2={midY} stroke="rgba(255,255,255,0.18)" strokeDasharray="4 4" />
              <polyline
                fill="none"
                stroke="#38bdf8"
                strokeWidth="2.5"
                points={polyPoints}
              />
              {pts.map((p, idx) => {
                const x = pts.length === 1 ? svgWidth / 2 : (idx / (pts.length - 1)) * svgWidth;
                const y = midY - (p.cp / 900) * (midY - 12);
                const dotColor =
                  p.move.isBrilliant || p.move.classification === 'brilliant'
                    ? '#22d3ee'
                    : p.move.classification === 'blunder'
                    ? '#f43f5e'
                    : p.move.classification === 'mistake'
                    ? '#f59e0b'
                    : '#e2e8f0';
                return (
                  <circle
                    key={p.ply}
                    cx={x}
                    cy={y}
                    r={4.2}
                    fill={dotColor}
                    className="cursor-pointer transition hover:r-6"
                    onClick={() => {
                      onJumpToPly(p.ply);
                      onClose();
                    }}
                  />
                );
              })}
            </svg>
          </div>

          {/* Key Tactical Motifs & Retry */}
          <div>
            <div className="mb-2 flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-slate-300">
              <Sparkles className="h-3.5 w-3.5 text-amber-300" /> Motivos Tácticos y Puntos Críticos
            </div>
            {analysis.keyMoments.length === 0 ? (
              <div className="rounded-xl border border-white/10 bg-white/5 p-4 text-center text-xs text-slate-400">
                Partida equilibrada sin errores graves ni jugadas críticas registradas aún.
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {analysis.keyMoments.map((km) => {
                  const motif = km.move.isBrilliant
                    ? 'Sacrificio / Jugada Brillante'
                    : km.move.abilityBadge
                    ? 'Uso Táctico de Habilidad'
                    : km.move.classification === 'blunder'
                    ? 'Punto de Inflexión (Grave)'
                    : 'Imprecisión Táctica';
                  return (
                    <div
                      key={km.ply}
                      className="flex items-center justify-between gap-2 rounded-xl border border-white/10 bg-white/5 px-3 py-2"
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5 text-xs font-bold text-white">
                          <Award className="h-3.5 w-3.5 text-sky-400 shrink-0" />
                          <span className="font-mono tabular-nums">
                            #{Math.ceil(km.ply / 2)} {km.move.notation}
                          </span>
                        </div>
                        <div className="text-[10px] text-slate-400 truncate">{motif}</div>
                      </div>
                      <button
                        onClick={() => {
                          onRetryFromPly(Math.max(0, km.ply - 1));
                          onClose();
                        }}
                        className="inline-flex shrink-0 items-center gap-1 rounded-lg bg-sky-500/20 border border-sky-400/40 px-2.5 py-1 text-[10px] font-bold text-sky-300 hover:bg-sky-500/35 cursor-pointer"
                      >
                        <RotateCcw className="h-3 w-3" /> Practicar aquí
                      </button>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
