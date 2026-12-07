import React from 'react';
import { Shield, Sparkles, Zap, X } from 'lucide-react';
import { ABILITIES, FACTIONS, FACTION_LORE_BIBLE, getPieceDisplayName } from '../engine/factions';
import type { Coord, GameMode, Piece } from '../engine/types';
import { FactionPieceSVG } from './pieces/FactionPieceSVG';

interface Props {
  piece: Piece | null;
  coord: Coord | null;
  gameMode: GameMode;
  remainingCount?: number;
  isTargetingAbility: boolean;
  hasValidTargets: boolean;
  isPlayerTurn: boolean;
  onActivateAbility: () => void;
  onCancelAbility: () => void;
}

export const PieceInspector: React.FC<Props> = ({
  piece,
  coord,
  gameMode,
  remainingCount,
  isTargetingAbility,
  hasValidTargets,
  isPlayerTurn,
  onActivateAbility,
  onCancelAbility,
}) => {
  if (!piece || !coord) {
    return (
      <div className="rounded-xl border border-white/10 bg-white/5 p-3.5 text-center">
        <div className="text-xs font-bold uppercase tracking-wider text-slate-300">
          Inspector Táctico
        </div>
        <p className="mt-1.5 text-xs text-slate-400">
          Haz clic en cualquier pieza aliada en el tablero para inspeccionar su facción, estado y activar su habilidad.
        </p>
      </div>
    );
  }

  const factionMeta = piece.faction !== 'classic' ? FACTIONS[piece.faction] : null;
  const loreEntry =
    piece.faction !== 'classic' ? FACTION_LORE_BIBLE[piece.faction].units[piece.type] : null;
  const ability = piece.abilityId ? ABILITIES[piece.abilityId] : null;
  const pieceTitle = getPieceDisplayName(gameMode, piece.faction, piece.type);

  const canUseActive =
    isPlayerTurn &&
    piece.color === 'w' &&
    ability?.kind === 'active' &&
    piece.cooldown === 0 &&
    (piece.usesRemaining === undefined || piece.usesRemaining > 0) &&
    hasValidTargets;

  return (
    <div className="rounded-xl border border-white/10 bg-white/5 p-3.5">
      <div className="flex items-center gap-3">
        <div className="h-12 w-12 shrink-0 rounded-xl border border-white/15 bg-black/35 p-1">
          <FactionPieceSVG
            type={piece.type}
            faction={piece.faction}
            color={piece.color}
            overpowered={gameMode === 'overpowered'}
          />
        </div>
        <div className="min-w-0 flex-1">
          <div className="truncate text-sm font-extrabold text-white">{pieceTitle}</div>
          <div className="mt-1 flex flex-wrap items-center gap-1.5">
            {factionMeta ? (
              <span
                className={`rounded border px-1.5 py-0.5 text-[10px] font-bold uppercase ${factionMeta.badgeClass}`}
              >
                {factionMeta.name}
              </span>
            ) : (
              <span className="rounded border border-rose-500/40 bg-rose-500/15 px-1.5 py-0.5 text-[10px] font-bold uppercase text-rose-300">
                Stockfish Imperio
              </span>
            )}
            {remainingCount !== undefined && piece.color === 'w' && (
              <span className="rounded bg-slate-800 px-1.5 py-0.5 text-[10px] font-bold text-slate-300">
                Quedan: {remainingCount}
              </span>
            )}
          </div>
        </div>
      </div>

      {/* Status Badges */}
      <div className="mt-3 flex flex-wrap gap-1.5">
        {piece.shieldCharges !== undefined && piece.shieldCharges > 0 && (
          <span className="inline-flex items-center gap-1 rounded-md border border-amber-400/40 bg-amber-500/15 px-2 py-0.5 text-[11px] font-semibold text-amber-300">
            <Shield className="h-3 w-3" /> Escudo Activo
          </span>
        )}
        {piece.blessedTurns !== undefined && piece.blessedTurns > 0 && (
          <span className="inline-flex items-center gap-1 rounded-md border border-yellow-300/50 bg-yellow-400/15 px-2 py-0.5 text-[11px] font-semibold text-yellow-200">
            <Sparkles className="h-3 w-3" /> Bendecida (Inmune)
          </span>
        )}
        {piece.shapeshiftActive && (
          <span className="inline-flex items-center gap-1 rounded-md border border-lime-400/50 bg-lime-500/15 px-2 py-0.5 text-[11px] font-semibold text-lime-300">
            Modo Alfil Activo
          </span>
        )}
      </div>

      {/* Lore Bible Unit Dossier */}
      {loreEntry && (
        <div className="mt-2.5 rounded-xl border border-white/10 bg-black/25 px-3 py-2">
          <div className="text-[10px] font-bold uppercase tracking-wider text-sky-300/90">
            {loreEntry.title} · {loreEntry.codename}
          </div>
          <p className="mt-1 text-[11px] leading-relaxed text-slate-300">{loreEntry.lore}</p>
        </div>
      )}

      {/* Ability Box */}
      {ability ? (
        <div className="mt-3 rounded-xl border border-white/10 bg-black/30 p-3">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-bold text-white">{ability.name}</span>
            <span className="rounded-md border border-white/10 bg-white/5 px-1.5 py-0.5 text-[10px] font-mono font-bold tabular-nums text-sky-300">
              {piece.cooldown > 0
                ? `CD: ${piece.cooldown}`
                : piece.usesRemaining !== undefined
                ? `USOS: ${piece.usesRemaining}`
                : ability.shortTag}
            </span>
          </div>
          <p className="mt-1.5 text-xs leading-relaxed text-slate-400">{ability.description}</p>

          {ability.kind === 'active' && piece.color === 'w' && (
            <div className="mt-3">
              {isTargetingAbility ? (
                <button
                  onClick={onCancelAbility}
                  className="flex w-full items-center justify-center gap-1.5 rounded-md border border-rose-500/50 bg-rose-500/20 px-3 py-2 text-xs font-bold text-rose-200 transition hover:bg-rose-500/30 cursor-pointer"
                >
                  <X className="h-3.5 w-3.5" /> Cancelar Selección
                </button>
              ) : (
                <button
                  onClick={onActivateAbility}
                  disabled={!canUseActive}
                  className={`flex w-full items-center justify-center gap-1.5 rounded-md px-3 py-2 text-xs font-extrabold uppercase tracking-wider transition ${
                    canUseActive
                      ? 'bg-[#81b64c] border-b-[3px] border-[#45753c] text-[#111b0d] hover:bg-[#a3d160] cursor-pointer'
                      : 'bg-[#363430] text-[#75726c] cursor-not-allowed'
                  }`}
                >
                  <Zap className="h-3.5 w-3.5" />
                  {piece.cooldown > 0
                    ? `En Enfriamiento (${piece.cooldown})`
                    : piece.usesRemaining === 0
                    ? 'Sin Cargas Restantes'
                    : !hasValidTargets
                    ? 'Sin Objetivos Válidos'
                    : ability.id === 'shapeshift'
                    ? 'Activar Modo Alfil'
                    : 'Activar Habilidad'}
                </button>
              )}
            </div>
          )}
        </div>
      ) : (
        <div className="mt-3 rounded-xl border border-white/10 bg-black/30 p-3 text-xs text-slate-400">
          {piece.color === 'w'
            ? 'Unidad táctica estándar. No posee habilidad especial.'
            : 'Pieza controlada por AetherEngine IA.'}
        </div>
      )}
    </div>
  );
};
