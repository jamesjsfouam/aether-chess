import React, { useState } from 'react';
import {
  ChevronFirst,
  ChevronLast,
  ChevronLeft,
  ChevronRight,
  Cpu,
  Flag,
  Handshake,
  Layers,
  Settings,
  Swords,
  Volume2,
  VolumeX,
  Zap,
} from 'lucide-react';
import {
  ABILITIES,
  BOARD_THEMES,
  getAbilityForPiece,
  getPieceDisplayName,
} from '../engine/factions';
import type {
  BoardThemeId,
  Coord,
  DeckConfig,
  GameMode,
  MoveRecord,
  Piece,
  PieceType,
} from '../engine/types';
import { PieceInspector } from './PieceInspector';
import { BrilliantStarIcon, OverpoweredSurgeIcon } from './icons/CustomIcons';
import { MoveClassificationBadge } from './icons/MoveClassificationBadges';
import { FactionPieceSVG } from './pieces/FactionPieceSVG';

interface Props {
  moves: MoveRecord[];
  lastTacticalToast?: { text: string; color: string; id: string | number } | null;
  viewPlyIndex: number | null;
  totalPlies: number;
  onNavigatePly: (ply: number | null) => void;
  onResign: () => void;
  onOfferDraw: () => void;
  onFlipBoard: () => void;
  isGameOver: boolean;
  inspectedPiece: Piece | null;
  inspectedCoord: Coord | null;
  remainingUnitCount?: number;
  isTargetingAbility: boolean;
  hasValidTargets: boolean;
  isPlayerTurn: boolean;
  onActivateAbility: () => void;
  onCancelAbility: () => void;
  deck: DeckConfig;
  gameMode: GameMode;
  stockfishEloLabel: string;
  boardTheme: BoardThemeId;
  onChangeBoardTheme: (theme: BoardThemeId) => void;
  sfxVolume: number;
  musicVolume: number;
  sfxMuted: boolean;
  musicMuted: boolean;
  onSfxVolumeChange: (v: number) => void;
  onMusicVolumeChange: (v: number) => void;
  onToggleSfxMute: () => void;
  onToggleMusicMute: () => void;
  onChangeFaction: () => void;
}

type TabId = 'game' | 'abilities' | 'settings';

export const RightSidebar: React.FC<Props> = ({
  moves,
  lastTacticalToast,
  viewPlyIndex,
  totalPlies,
  onNavigatePly,
  onResign,
  onOfferDraw,
  onFlipBoard,
  isGameOver,
  inspectedPiece,
  inspectedCoord,
  remainingUnitCount,
  isTargetingAbility,
  hasValidTargets,
  isPlayerTurn,
  onActivateAbility,
  onCancelAbility,
  deck,
  gameMode,
  stockfishEloLabel,
  boardTheme,
  onChangeBoardTheme,
  sfxVolume,
  musicVolume,
  sfxMuted,
  musicMuted,
  onSfxVolumeChange,
  onMusicVolumeChange,
  onToggleSfxMute,
  onToggleMusicMute,
  onChangeFaction,
}) => {
  const [activeTab, setActiveTab] = useState<TabId>('game');
  const [confirmResign, setConfirmResign] = useState(false);
  const currentPly = viewPlyIndex ?? totalPlies;

  return (
    <div className="liquid-glass flex h-full w-full flex-col overflow-hidden rounded-2xl text-slate-200">
      {/* Stockfish 19 Top Card */}
      <div className="flex items-center justify-between border-b border-white/10 bg-black/25 px-3.5 py-2.5">
        <div className="flex items-center gap-2.5">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg border border-rose-500/40 bg-rose-500/15 text-rose-400">
            <Cpu className="h-4 w-4" />
          </div>
          <div>
            <div className="text-xs font-extrabold text-white">Stockfish 19</div>
            <div className="text-[10px] font-mono tabular-nums text-rose-300">
              {stockfishEloLabel}
            </div>
          </div>
        </div>
        <span
          className={`rounded-md px-2 py-0.5 text-[10px] font-black uppercase ${
            gameMode === 'overpowered'
              ? 'bg-amber-500/20 text-amber-300 border border-amber-400/50'
              : 'bg-emerald-500/15 text-emerald-300 border border-emerald-400/40'
          }`}
        >
          {gameMode === 'overpowered' ? 'OVERPOWERED' : 'TÁCTICO'}
        </span>
      </div>

      {/* Tabs Header */}
      <div className="grid grid-cols-3 border-b border-white/10 bg-black/20">
        {[
          { id: 'game' as TabId, label: 'Partida', icon: Swords },
          { id: 'abilities' as TabId, label: 'Arsenal', icon: Zap },
          { id: 'settings' as TabId, label: 'Ajustes', icon: Settings },
        ].map((t) => {
          const Icon = t.icon;
          const active = activeTab === t.id;
          return (
            <button
              key={t.id}
              onClick={() => setActiveTab(t.id)}
              className={`flex items-center justify-center gap-1.5 py-2.5 text-xs font-bold transition cursor-pointer border-b-2 ${
                active
                  ? 'border-sky-400 bg-white/5 text-white'
                  : 'border-transparent text-slate-400 hover:text-white'
              }`}
            >
              <Icon className="h-3.5 w-3.5" />
              {t.label}
            </button>
          );
        })}
      </div>

      {/* Tab Body */}
      <div className="flex-1 overflow-y-auto p-3 space-y-3">
        {activeTab === 'game' && (
          <div className="flex h-full flex-col justify-between gap-3">
            {/* Selected Unit Card (always accessible!) */}
            <PieceInspector
              piece={inspectedPiece}
              coord={inspectedCoord}
              gameMode={gameMode}
              remainingCount={remainingUnitCount}
              isTargetingAbility={isTargetingAbility}
              hasValidTargets={hasValidTargets}
              isPlayerTurn={isPlayerTurn}
              onActivateAbility={onActivateAbility}
              onCancelAbility={onCancelAbility}
            />

            {/* Discrete Tactical Event Toast */}
            {lastTacticalToast && (
              <div
                key={lastTacticalToast.id}
                className="flex items-center gap-2 rounded-md border border-[#3c3a37] bg-[#1e1d1a] px-2.5 py-1.5 text-xs font-bold text-[#dad8d6]"
              >
                <span
                  className="h-2 w-2 shrink-0 rounded-full"
                  style={{ backgroundColor: lastTacticalToast.color }}
                />
                <span className="truncate">{lastTacticalToast.text}</span>
              </div>
            )}

            {/* Live 2-Column PGN Move History */}
            <div className="flex-1 overflow-y-auto rounded-xl border border-white/10 bg-black/30 min-h-[175px] max-h-[250px]">
              {moves.length === 0 ? (
                <div className="flex h-full items-center justify-center p-4 text-center text-xs text-slate-400">
                  Mueve una pieza o activa un poder para comenzar el combate.
                </div>
              ) : (
                <div className="divide-y divide-white/5 text-xs">
                  {Array.from({ length: Math.ceil(moves.length / 2) }, (_, pairIdx) => {
                    const whiteMove = moves[pairIdx * 2];
                    const blackMove = moves[pairIdx * 2 + 1];
                    const whitePly = pairIdx * 2 + 1;
                    const blackPly = pairIdx * 2 + 2;
                    return (
                      <div
                        key={`pair-${pairIdx}`}
                        className={`grid grid-cols-[36px_1fr_1fr] items-center ${
                          pairIdx % 2 === 0 ? 'bg-black/20' : 'bg-white/[0.03]'
                        }`}
                      >
                        <span className="px-2 py-1.5 font-mono text-[11px] font-semibold tabular-nums text-slate-500">
                          {pairIdx + 1}.
                        </span>

                        {whiteMove ? (
                          <button
                            onClick={() =>
                              onNavigatePly(whitePly === totalPlies ? null : whitePly)
                            }
                            className={`flex items-center justify-between gap-1 px-2 py-1.5 text-left font-mono font-bold transition cursor-pointer ${
                              currentPly === whitePly
                                ? 'bg-[#45753c]/45 text-white'
                                : 'text-[#dad8d6] hover:bg-[#363430]'
                            }`}
                          >
                            <span className="truncate">{whiteMove.notation}</span>
                            {whiteMove.classification ? (
                              <MoveClassificationBadge
                                kind={whiteMove.classification}
                                className="h-4 w-4 shrink-0"
                              />
                            ) : whiteMove.isBrilliant ? (
                              <span className="rounded bg-[#1baca6] px-1 text-[9px] font-black text-white">
                                !!
                              </span>
                            ) : whiteMove.abilityBadge ? (
                              whiteMove.abilityBadge === 'overpowered' ? (
                                <OverpoweredSurgeIcon className="h-3 w-3 text-amber-400" />
                              ) : (
                                <BrilliantStarIcon className="h-3 w-3 text-cyan-400" />
                              )
                            ) : null}
                          </button>
                        ) : (
                          <span />
                        )}

                        {blackMove ? (
                          <button
                            onClick={() =>
                              onNavigatePly(blackPly === totalPlies ? null : blackPly)
                            }
                            className={`flex items-center justify-between gap-1 px-2 py-1.5 text-left font-mono font-bold transition cursor-pointer ${
                              currentPly === blackPly
                                ? 'bg-[#45753c]/45 text-white'
                                : 'text-[#b5b2ac] hover:bg-[#363430]'
                            }`}
                          >
                            <span className="truncate">{blackMove.notation}</span>
                            {blackMove.classification ? (
                              <MoveClassificationBadge
                                kind={blackMove.classification}
                                className="h-4 w-4 shrink-0"
                              />
                            ) : blackMove.isBrilliant ? (
                              <span className="rounded bg-[#1baca6] px-1 text-[9px] font-black text-white">
                                !!
                              </span>
                            ) : blackMove.abilityBadge ? (
                              blackMove.abilityBadge === 'overpowered' ? (
                                <OverpoweredSurgeIcon className="h-3 w-3 text-amber-400" />
                              ) : (
                                <BrilliantStarIcon className="h-3 w-3 text-cyan-400" />
                              )
                            ) : null}
                          </button>
                        ) : (
                          <span className="px-2 py-1.5 text-[11px] text-[#5c5954]">…</span>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* History Navigation + Match Actions */}
            <div className="space-y-2">
              <div className="grid grid-cols-4 gap-1.5">
                <button
                  onClick={() => onNavigatePly(0)}
                  disabled={totalPlies === 0 || currentPly === 0}
                  className="flex items-center justify-center rounded-md bg-[#232730] py-1.5 text-slate-300 hover:bg-[#2d323d] disabled:opacity-35 cursor-pointer"
                  title="Inicio"
                >
                  <ChevronFirst className="h-4 w-4" />
                </button>
                <button
                  onClick={() => onNavigatePly(Math.max(0, currentPly - 1))}
                  disabled={totalPlies === 0 || currentPly === 0}
                  className="flex items-center justify-center rounded-md bg-[#232730] py-1.5 text-slate-300 hover:bg-[#2d323d] disabled:opacity-35 cursor-pointer"
                  title="Anterior"
                >
                  <ChevronLeft className="h-4 w-4" />
                </button>
                <button
                  onClick={() =>
                    onNavigatePly(currentPly + 1 >= totalPlies ? null : currentPly + 1)
                  }
                  disabled={viewPlyIndex === null || currentPly >= totalPlies}
                  className="flex items-center justify-center rounded-md bg-[#232730] py-1.5 text-slate-300 hover:bg-[#2d323d] disabled:opacity-35 cursor-pointer"
                  title="Siguiente"
                >
                  <ChevronRight className="h-4 w-4" />
                </button>
                <button
                  onClick={() => onNavigatePly(null)}
                  disabled={viewPlyIndex === null}
                  className="flex items-center justify-center rounded-md bg-[#232730] py-1.5 text-slate-300 hover:bg-[#2d323d] disabled:opacity-35 cursor-pointer"
                  title="Posición Actual"
                >
                  <ChevronLast className="h-4 w-4" />
                </button>
              </div>

              <div className="grid grid-cols-3 gap-1.5">
                <button
                  onClick={onFlipBoard}
                  className="flex items-center justify-center gap-1 rounded-md bg-[#232730] py-2 text-xs font-bold text-slate-300 hover:bg-[#2d323d] cursor-pointer"
                  title="Voltear Tablero"
                >
                  ⇅ Voltear
                </button>
                <button
                  onClick={onOfferDraw}
                  disabled={isGameOver}
                  className="flex items-center justify-center gap-1 rounded-md bg-[#232730] py-2 text-xs font-bold text-slate-300 hover:bg-[#2d323d] disabled:opacity-40 cursor-pointer"
                >
                  <Handshake className="h-3.5 w-3.5" /> Tablas
                </button>
                <button
                  onClick={() => {
                    if (!confirmResign) {
                      setConfirmResign(true);
                      window.setTimeout(() => setConfirmResign(false), 3000);
                    } else {
                      setConfirmResign(false);
                      onResign();
                    }
                  }}
                  disabled={isGameOver}
                  className={`flex items-center justify-center gap-1 rounded-md py-2 text-xs font-bold disabled:opacity-40 cursor-pointer transition ${
                    confirmResign
                      ? 'bg-rose-600 text-white'
                      : 'bg-[#232730] text-rose-400 hover:bg-[#2d323d]'
                  }`}
                >
                  <Flag className="h-3.5 w-3.5" /> {confirmResign ? '¿Confirmar?' : 'Rendirse'}
                </button>
              </div>
            </div>
          </div>
        )}

        {activeTab === 'abilities' && (
          <div className="space-y-2">
            {(['p', 'n', 'b', 'r', 'q', 'k'] as PieceType[]).map((pt) => {
              const f = deck.slots[pt];
              const abId = getAbilityForPiece(f, pt, gameMode);
              if (!abId) return null;
              const ab = ABILITIES[abId];
              return (
                <div
                  key={pt}
                  className="flex items-start gap-2.5 rounded-lg border border-[#272b33] bg-[#14171c] p-2.5"
                >
                  <div className="h-8 w-8 shrink-0">
                    <FactionPieceSVG
                      type={pt}
                      faction={f}
                      overpowered={gameMode === 'overpowered'}
                    />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-1">
                      <span className="text-xs font-bold text-white truncate">
                        {getPieceDisplayName(gameMode, f, pt)}
                      </span>
                      <span className="rounded bg-[#232730] px-1.5 py-0.5 text-[9px] font-mono text-slate-300">
                        {ab.shortTag}
                      </span>
                    </div>
                    <div className="text-[11px] text-slate-400 leading-snug mt-0.5">
                      <strong className="text-slate-200">{ab.name}:</strong> {ab.description}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {activeTab === 'settings' && (
          <div className="space-y-4">
            <div className="rounded-lg border border-[#272b33] bg-[#14171c] p-3">
              <div className="mb-2.5 text-xs font-bold uppercase tracking-wider text-slate-300">
                Tema del Tablero
              </div>
              <div className="grid grid-cols-3 gap-2">
                {(Object.keys(BOARD_THEMES) as BoardThemeId[]).map((tId) => {
                  const t = BOARD_THEMES[tId];
                  const active = boardTheme === tId;
                  return (
                    <button
                      key={tId}
                      onClick={() => onChangeBoardTheme(tId)}
                      className={`flex flex-col items-center gap-1.5 rounded-md border p-2 transition cursor-pointer ${
                        active
                          ? 'border-[#81b64c] bg-[#24301b]'
                          : 'border-[#272b33] bg-[#191c21] hover:border-slate-600'
                      }`}
                    >
                      <div className="grid h-7 w-7 grid-cols-2 grid-rows-2 overflow-hidden rounded-sm border border-black/30">
                        <div style={{ backgroundColor: t.light }} />
                        <div style={{ backgroundColor: t.dark }} />
                        <div style={{ backgroundColor: t.dark }} />
                        <div style={{ backgroundColor: t.light }} />
                      </div>
                      <span className="text-[10px] font-semibold text-slate-200">
                        {tId === 'tournament' ? 'Torneo' : tId === 'walnut' ? 'Walnut' : 'Ice'}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="rounded-lg border border-[#272b33] bg-[#14171c] p-3 space-y-3">
              <div className="text-xs font-bold uppercase tracking-wider text-slate-300">
                Audio y Música
              </div>
              <div>
                <div className="flex items-center justify-between text-xs mb-1">
                  <span className="text-slate-300">Efectos (SFX)</span>
                  <button
                    onClick={onToggleSfxMute}
                    className="text-slate-300 hover:text-white cursor-pointer"
                  >
                    {sfxMuted ? (
                      <VolumeX className="h-4 w-4 text-rose-400" />
                    ) : (
                      <Volume2 className="h-4 w-4" />
                    )}
                  </button>
                </div>
                <input
                  type="range"
                  min={0}
                  max={1}
                  step={0.05}
                  value={sfxMuted ? 0 : sfxVolume}
                  onChange={(e) => onSfxVolumeChange(parseFloat(e.target.value))}
                  className="w-full accent-[#81b64c] cursor-pointer"
                />
              </div>

              <div>
                <div className="flex items-center justify-between text-xs mb-1">
                  <span className="text-slate-300">Música Ambiental</span>
                  <button
                    onClick={onToggleMusicMute}
                    className="text-slate-300 hover:text-white cursor-pointer"
                  >
                    {musicMuted ? (
                      <VolumeX className="h-4 w-4 text-rose-400" />
                    ) : (
                      <Volume2 className="h-4 w-4" />
                    )}
                  </button>
                </div>
                <input
                  type="range"
                  min={0}
                  max={1}
                  step={0.05}
                  value={musicMuted ? 0 : musicVolume}
                  onChange={(e) => onMusicVolumeChange(parseFloat(e.target.value))}
                  className="w-full accent-[#81b64c] cursor-pointer"
                />
              </div>
            </div>

            <button
              onClick={onChangeFaction}
              className="flex w-full items-center justify-center gap-2 rounded-md border border-[#272b33] bg-[#232730] py-2.5 text-xs font-bold text-slate-200 hover:bg-[#2d323d] cursor-pointer"
            >
              <Layers className="h-4 w-4" /> Cambiar Facción / Modo
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
