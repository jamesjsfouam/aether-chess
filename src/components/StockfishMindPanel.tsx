import { publicAsset } from '../config/assets';
import React, { useState } from 'react';
import { ChevronDown, ChevronUp, Eye } from 'lucide-react';
import type { GameState, PieceType } from '../engine/types';
import type { AetherTacticalKind, AetherTelemetry } from '../engine/aetherController';
import type { TurnPhase } from '../engine/turnStateMachine';
import {
  ActiveShieldIcon,
  CheckReticleIcon,
  HuntTargetIcon,
  MindLinkIcon,
} from './icons/CustomIcons';

interface Props {
  gameState: GameState;
  evalCp: number;
  mateIn: number | null;
  tacticalThought?: { text: string; kind: AetherTacticalKind } | null;
  turnPhase?: TurnPhase;
  telemetry?: AetherTelemetry | null;
}

function cpToWhitePercent(cp: number, mateIn: number | null): number {
  if (mateIn !== null) return mateIn > 0 ? 98 : 2;
  // Sigmoid-like mapping to 2..98%
  const clamped = Math.max(-1200, Math.min(1200, cp));
  return Math.round(50 + 48 * Math.tanh(clamped / 450));
}

function computeFactionPowerBonusCp(state: GameState): number {
  let bonus = state.gameMode === 'overpowered' ? 280 : 120;

  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      const p = state.board[r][c];
      if (!p) continue;
      if (p.color === 'w') {
        if (p.shieldCharges && p.shieldCharges > 0) bonus += p.shieldCharges * 85;
        if (p.blessedTurns && p.blessedTurns > 0) bonus += 110;
        if (p.cooldown === 0 && (p.usesRemaining === undefined || p.usesRemaining > 0)) {
          bonus += state.gameMode === 'overpowered' ? 95 : 45;
        }
      } else if (p.frozenTurns && p.frozenTurns > 0) {
        bonus += 140;
      }
    }
  }

  bonus += state.sporeEggs.length * 110;
  bonus += state.pendingLasers.length * 160;
  bonus += state.hazards.length * 75;
  return bonus;
}

export const StockfishMindPanel: React.FC<Props> = React.memo(({
  gameState,
  evalCp,
  mateIn,
  tacticalThought,
  turnPhase,
  telemetry,
}) => {
  // Stockfish perspective (Black)
  const sfCp = mateIn !== null ? (mateIn < 0 ? 1500 : -1500) : -evalCp;
  const sfDisplay =
    mateIn !== null
      ? `${mateIn < 0 ? '+' : '-'}M${Math.abs(mateIn)}`
      : `${sfCp >= 0 ? '+' : ''}${(sfCp / 100).toFixed(1)}`;

  const sfWinning = sfCp > 60;
  const sfLosing = sfCp < -60;
  const sfSubtitle = sfWinning
    ? 'cree que va ganando'
    : sfLosing
    ? 'sabe que va perdiendo'
    : 've la partida igualada';

  const whiteStandardPct = cpToWhitePercent(evalCp, mateIn);
  const sfConfPct = 100 - whiteStandardPct;

  const powerBonus = computeFactionPowerBonusCp(gameState);
  const trueWhitePct = cpToWhitePercent(evalCp + powerBonus, mateIn);

  const [showFenMiniBoard, setShowFenMiniBoard] = useState(false);

  const renderLostList = (pieces: PieceType[], isWhiteLost: boolean) => (
    <div className="flex flex-wrap items-center gap-1 min-h-[24px]">
      {pieces.length === 0 ? (
        <span className="text-[10px] text-slate-500">Ninguna</span>
      ) : (
        pieces.map((pt, idx) => (
          <div
            key={`${pt}-${idx}`}
            className="flex h-6 w-6 items-center justify-center rounded-md border border-white/10 bg-black/30 p-0.5"
          >
            <img
              src={`/assets/pieces/${isWhiteLost ? 'w' : 'b'}${pt.toUpperCase()}.svg`}
              alt={pt}
              className="h-full w-full opacity-85"
            />
          </div>
        ))
      )}
    </div>
  );

  return (
    <aside className="flex w-full lg:w-[270px] shrink-0 flex-col gap-3">
      {/* AetherEngine IA Thinks Card */}
      <div className="liquid-glass rounded-2xl p-3.5 text-slate-200">
        <div className="flex items-center justify-between text-[10px] font-bold uppercase tracking-[0.16em] text-slate-400">
          <span>LA MENTE DE LA IA</span>
          {telemetry && (
            <span className="font-mono tabular-nums text-[#a3d160]">
              D{telemetry.depth} · {telemetry.nps.toLocaleString()} NPS
            </span>
          )}
        </div>
        <div
          className={`mt-1 font-mono text-3xl font-black tracking-tight tabular-nums ${
            sfWinning ? 'text-[#a3d160]' : sfLosing ? 'text-rose-400' : 'text-white'
          }`}
        >
          {sfDisplay}
        </div>
        <div className="flex items-center justify-between text-xs font-medium text-slate-400">
          <span>{sfSubtitle}</span>
          {telemetry?.pvUci && (
            <span className="font-mono text-[10px] tabular-nums text-slate-300">
              PV: {telemetry.pvUci}
            </span>
          )}
        </div>

        {/* Native Alpha-Beta Tactical Brain Indicator */}
        {(tacticalThought || turnPhase === 'AI_THINKING') && (
          <div className="mt-2.5 rounded-xl border border-white/10 bg-black/30 px-2.5 py-1.5 text-[11px] font-semibold text-slate-200">
            {turnPhase === 'AI_THINKING' ? (
              <span className="text-[#a3d160]">Calculando árbol Alpha-Beta + habilidades...</span>
            ) : tacticalThought ? (
              <span
                className={`inline-flex items-center gap-1.5 ${
                  tacticalThought.kind === 'evasion'
                    ? 'text-amber-300'
                    : tacticalThought.kind === 'shield'
                    ? 'text-cyan-300'
                    : tacticalThought.kind === 'hunt'
                    ? 'text-rose-300'
                    : 'text-purple-300'
                }`}
              >
                {tacticalThought.kind === 'evasion' ? (
                  <CheckReticleIcon className="h-3.5 w-3.5 shrink-0" />
                ) : tacticalThought.kind === 'shield' ? (
                  <ActiveShieldIcon className="h-3.5 w-3.5 shrink-0" />
                ) : tacticalThought.kind === 'hunt' ? (
                  <HuntTargetIcon className="h-3.5 w-3.5 shrink-0" />
                ) : (
                  <MindLinkIcon className="h-3.5 w-3.5 shrink-0" />
                )}
                <span>{tacticalThought.text}</span>
              </span>
            ) : null}
          </div>
        )}

        {/* Two Comparative Bars */}
        <div className="mt-3.5 space-y-2.5">
          <div>
            <div className="mb-1 flex items-center justify-between text-[10px] font-bold uppercase tracking-wider">
              <span className="text-slate-300">LO QUE CREE STOCKFISH</span>
              <span className="font-mono tabular-nums text-rose-400">{sfConfPct}%</span>
            </div>
            <div className="h-2 w-full overflow-hidden rounded-full bg-black/45">
              <div
                className={`h-full transition-all duration-500 ${
                  sfWinning ? 'bg-[#81b64c]' : 'bg-rose-500'
                }`}
                style={{ width: `${sfConfPct}%` }}
              />
            </div>
          </div>

          <div>
            <div className="mb-1 flex items-center justify-between text-[10px] font-bold uppercase tracking-wider">
              <span className="text-amber-300">LO QUE DE VERDAD PASA</span>
              <span className="font-mono tabular-nums text-amber-300">{trueWhitePct}%</span>
            </div>
            <div className="h-2 w-full overflow-hidden rounded-full bg-black/45">
              <div
                className="h-full bg-amber-500 transition-all duration-500"
                style={{ width: `${trueWhitePct}%` }}
              />
            </div>
          </div>
        </div>
      </div>

      {/* Collapsible FEN Pure Vision (no duplicate green chessboard!) */}
      <div className="liquid-glass rounded-2xl p-3 text-slate-200">
        <button
          type="button"
          onClick={() => setShowFenMiniBoard((v) => !v)}
          className="flex w-full items-center justify-between gap-2 text-left cursor-pointer"
        >
          <span className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-slate-300">
            <Eye className="h-3.5 w-3.5 text-sky-400" /> Visor FEN Puro (IA)
          </span>
          <span className="inline-flex items-center gap-1 rounded-md border border-white/10 bg-black/35 px-1.5 py-0.5 text-[9px] font-mono text-slate-400">
            {showFenMiniBoard ? 'Ocultar' : 'Mostrar'}
            {showFenMiniBoard ? <ChevronUp className="h-3 w-3" /> : <ChevronDown className="h-3 w-3" />}
          </span>
        </button>

        {showFenMiniBoard && (
          <div className="mt-2.5 grid aspect-square w-full grid-cols-8 grid-rows-8 overflow-hidden rounded-lg border border-white/15">
            {gameState.board.map((row, r) =>
              row.map((p, c) => {
                const isDark = (r + c) % 2 === 1;
                return (
                  <div
                    key={`mini-${r}-${c}`}
                    style={{ backgroundColor: isDark ? '#1e293b' : '#475569' }}
                    className="flex items-center justify-center"
                  >
                    {p && (
                      <img
                        src={publicAsset(`/assets/pieces/${p.color}${p.type.toUpperCase()}.svg`)}
                        alt={p.type}
                        className="h-[84%] w-[84%] select-none pointer-events-none"
                      />
                    )}
                  </div>
                );
              })
            )}
          </div>
        )}
      </div>

      {/* Lost Pieces Counter */}
      <div className="liquid-glass rounded-2xl p-3.5 space-y-2.5 text-slate-200">
        <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
          Piezas Eliminadas
        </div>
        <div>
          <div className="text-[10px] font-semibold text-[#a3d160] mb-1">
            Capturadas por tu Ejército
          </div>
          {renderLostList(gameState.capturedByWhite, false)}
        </div>
        <div className="border-t border-white/10 pt-2">
          <div className="text-[10px] font-semibold text-rose-400 mb-1">
            Capturadas por la IA
          </div>
          {renderLostList(gameState.capturedByBlack, true)}
        </div>
      </div>
    </aside>
  );
});
