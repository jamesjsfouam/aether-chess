import React, { useMemo } from 'react';
import {
  ArrowUpDown,
  Atom,
  BookOpen,
  Box,
  ChevronFirst,
  ChevronLast,
  ChevronLeft,
  ChevronRight,
  Compass,
  Cpu,
  Database,
  Flag,
  Flame,
  Grid2X2,
  Lightbulb,
  LineChart,
  Maximize2,
  Minimize2,
  Music,
  RotateCcw,
  Settings,
  Shield,
  Sun,
  Volume2,
  VolumeX,
  Zap,
} from 'lucide-react';
import type {
  ArenaEnvironmentId,
  BoardViewMode,
  CameraPresetId,
  FactionId,
  MoveRecord,
  Piece,
  PieceType,
} from '../../engine/types';
import { ABILITIES, FACTIONS, PIECE_LABELS } from '../../engine/factions';
import { FactionPieceSVG } from '../pieces/FactionPieceSVG';
import { CheckReticleIcon } from '../icons/CustomIcons';
import { MoveClassificationBadge } from '../icons/MoveClassificationBadges';

interface Props {
  viewMode: BoardViewMode;
  onChangeViewMode: (mode: BoardViewMode) => void;
  arenaEnv: ArenaEnvironmentId;
  onChangeArenaEnv: (env: ArenaEnvironmentId) => void;
  cameraPreset: CameraPresetId;
  onChangeCameraPreset: (preset: CameraPresetId) => void;
  onOpenAnalysis?: () => void;
  canAnalyze?: boolean;
  isFullscreen: boolean;
  onToggleFullscreen: () => void;
  onResetCamera: () => void;
  onFlipBoard: () => void;
  onRequestHint: () => void;
  onResign: () => void;
  onNewGame: () => void;
  onOpenSetup: () => void;
  onOpenRules: () => void;
  onOpenSettings: () => void;
  onToggleSfx: () => void;
  onToggleMusic: () => void;
  sfxMuted: boolean;
  musicMuted: boolean;
  opponentName: string;
  opponentSubtitle: string;
  opponentClockMs: number | null;
  opponentActive: boolean;
  playerName: string;
  playerSubtitle: string;
  playerClockMs: number | null;
  playerActive: boolean;
  playerFaction: FactionId;
  opponentFaction: FactionId;
  inspectedPiece: Piece | null;
  isTargetingAbility: boolean;
  hasValidTargets: boolean;
  isPlayerTurn: boolean;
  isThinking: boolean;
  isGameOver: boolean;
  isInCheck: boolean;
  pendingBonusLabel: string | null;
  onSkipBonusMove: () => void;
  onActivateAbility: () => void;
  onCancelAbility: () => void;
  showBossPhase2Banner: boolean;
  moves?: MoveRecord[];
  viewPlyIndex?: number | null;
  totalPlies?: number;
  onNavigatePly?: (ply: number | null) => void;
  capturedByWhite?: PieceType[];
  capturedByBlack?: PieceType[];
}

function formatClock(ms: number | null): string {
  if (ms === null || !Number.isFinite(ms)) return '∞';
  if (ms <= 0) return '0:00';
  const totalSec = Math.max(0, Math.ceil(ms / 1000));
  const m = Math.floor(totalSec / 60);
  const s = totalSec % 60;
  return `${m}:${s.toString().padStart(2, '0')}`;
}

const ARENA_OPTIONS: {
  id: ArenaEnvironmentId;
  label: string;
  icon: React.ReactNode;
}[] = [
  { id: 'orbital', label: 'Orbital', icon: <Atom className="h-3.5 w-3.5" /> },
  { id: 'obsidian', label: 'Obsidiana', icon: <Flame className="h-3.5 w-3.5" /> },
  { id: 'hive', label: 'Colmena', icon: <Shield className="h-3.5 w-3.5" /> },
  { id: 'quantum', label: 'Archivo', icon: <Database className="h-3.5 w-3.5" /> },
  { id: 'forge', label: 'Forja', icon: <Sun className="h-3.5 w-3.5" /> },
];

export const Studio3DHud: React.FC<Props> = ({
  viewMode,
  onChangeViewMode,
  arenaEnv,
  onChangeArenaEnv,
  cameraPreset,
  onChangeCameraPreset,
  onOpenAnalysis,
  canAnalyze,
  isFullscreen,
  onToggleFullscreen,
  onResetCamera,
  onFlipBoard,
  onRequestHint,
  onResign,
  onNewGame,
  onOpenSetup,
  onOpenRules,
  onOpenSettings,
  onToggleSfx,
  onToggleMusic,
  sfxMuted,
  musicMuted,
  opponentName,
  opponentSubtitle,
  opponentClockMs,
  opponentActive,
  playerName,
  playerSubtitle,
  playerClockMs,
  playerActive,
  playerFaction,
  opponentFaction,
  inspectedPiece,
  isTargetingAbility,
  hasValidTargets,
  isPlayerTurn,
  isThinking,
  isGameOver,
  isInCheck,
  pendingBonusLabel,
  onSkipBonusMove,
  onActivateAbility,
  onCancelAbility,
  showBossPhase2Banner,
  moves = [],
  viewPlyIndex = null,
  totalPlies = 0,
  onNavigatePly,
  capturedByWhite = [],
  capturedByBlack = [],
}) => {
  const abilityId = inspectedPiece?.abilityId;
  const ability = abilityId ? ABILITIES[abilityId] : null;
  const canUseAbility = Boolean(
    inspectedPiece &&
      ability &&
      inspectedPiece.color === 'w' &&
      isPlayerTurn &&
      hasValidTargets
  );

  const movePairs = useMemo(() => {
    const pairs: { moveNumber: number; white?: MoveRecord; black?: MoveRecord; wPly: number; bPly: number }[] = [];
    for (let i = 0; i < moves.length; i += 2) {
      pairs.push({
        moveNumber: Math.floor(i / 2) + 1,
        white: moves[i],
        black: moves[i + 1],
        wPly: i + 1,
        bPly: i + 2,
      });
    }
    return pairs;
  }, [moves]);

  const activePly = viewPlyIndex ?? totalPlies;

  return (
    <div className="pointer-events-none fixed inset-0 z-20 flex">
      {/* Left/Center Zone: 100% Clear 3D Board + Discrete Top-Left View/Camera Pill */}
      <div className="relative flex-1 p-3 sm:p-4">
        {/* Discrete Top-Left View & Camera Pill */}
        <div className="pointer-events-auto inline-flex flex-wrap items-center gap-1 rounded-xl border border-white/[0.08] bg-[#121417]/88 px-2 py-1 backdrop-blur-md shadow-lg">
          <button
            onClick={() => onChangeViewMode('3d')}
            className={`inline-flex items-center gap-1 rounded-lg px-2 py-1 text-[11px] font-bold transition cursor-pointer ${
              viewMode === '3d'
                ? 'bg-[#81b64c] text-[#111b0d]'
                : 'text-slate-300 hover:bg-white/10'
            }`}
          >
            <Box className="h-3.5 w-3.5" /> 3D Estudio
          </button>
          <button
            onClick={() => onChangeViewMode('free3d')}
            className={`inline-flex items-center gap-1 rounded-lg px-2 py-1 text-[11px] font-bold transition cursor-pointer ${
              viewMode === 'free3d'
                ? 'bg-[#81b64c] text-[#111b0d]'
                : 'text-slate-300 hover:bg-white/10'
            }`}
          >
            <Compass className="h-3.5 w-3.5" /> Libre
          </button>
          <button
            onClick={() => onChangeViewMode('2d')}
            className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-[11px] font-bold text-slate-300 hover:bg-white/10 transition cursor-pointer"
          >
            <Grid2X2 className="h-3.5 w-3.5" /> 2D Táctico
          </button>

          <div className="mx-1 h-4 w-px bg-white/10" />

          <div className="flex items-center gap-0.5" title="Cámaras (1-5)">
            {([1, 2, 3, 4, 5] as CameraPresetId[]).map((preset) => (
              <button
                key={preset}
                onClick={() => onChangeCameraPreset(preset)}
                className={`h-6 w-6 rounded-md font-mono text-[11px] font-bold tabular-nums transition cursor-pointer ${
                  cameraPreset === preset
                    ? 'bg-[#2B7FFF] text-white'
                    : 'text-slate-400 hover:bg-white/10 hover:text-slate-200'
                }`}
              >
                {preset}
              </button>
            ))}
          </div>

          <button
            onClick={onResetCamera}
            title="Centrar Cámara"
            className="rounded-lg p-1.5 text-slate-300 hover:bg-white/10 hover:text-white transition cursor-pointer"
          >
            <Compass className="h-3.5 w-3.5" />
          </button>
          <button
            onClick={onToggleFullscreen}
            title={isFullscreen ? 'Salir de Pantalla Completa' : 'Pantalla Completa'}
            className="rounded-lg p-1.5 text-slate-300 hover:bg-white/10 hover:text-white transition cursor-pointer"
          >
            {isFullscreen ? <Minimize2 className="h-3.5 w-3.5" /> : <Maximize2 className="h-3.5 w-3.5" />}
          </button>
        </div>

        {/* Minimal Center Alerts only when active */}
        <div className="pointer-events-none absolute inset-x-0 top-14 flex flex-col items-center gap-2">
          {showBossPhase2Banner && (
            <div className="rounded-lg border border-rose-500/70 bg-[#121417]/92 px-4 py-1.5 text-center backdrop-blur-md shadow-xl">
              <div className="inline-flex items-center gap-2 text-xs font-black uppercase tracking-widest text-rose-400">
                <CheckReticleIcon className="h-4 w-4" /> FASE 2 ACTIVADA
              </div>
            </div>
          )}
          {isInCheck && (
            <div className="inline-flex items-center gap-1.5 rounded-full border border-rose-500/70 bg-rose-950/85 px-3.5 py-1 text-[11px] font-black uppercase tracking-widest text-rose-200">
              <CheckReticleIcon className="h-3.5 w-3.5" /> JAQUE
            </div>
          )}
          {pendingBonusLabel && (
            <div className="pointer-events-auto flex items-center gap-3 rounded-xl border border-[#C8963E]/60 bg-[#121417]/92 px-3.5 py-1.5 text-xs text-[#f3d18d] shadow-xl">
              <span className="font-bold">{pendingBonusLabel}</span>
              <button
                onClick={onSkipBonusMove}
                className="rounded-lg bg-[#C8963E] px-2.5 py-1 text-[11px] font-extrabold text-[#121417] cursor-pointer"
              >
                Terminar Turno
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Fixed Right Panel (400px Desktop — Chess.com Pro Layout) */}
      <aside className="pointer-events-auto hidden h-full w-[400px] shrink-0 flex-col border-l border-white/[0.08] bg-[#121417] text-[#F2EFE9] lg:flex">
        {/* 1. Top Opponent Card */}
        <div className="flex items-center justify-between gap-3 border-b border-white/[0.08] bg-[#1A1D23]/60 px-4 py-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-white/[0.08] bg-[#121417] text-slate-300">
              <Cpu className="h-4 w-4" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-1.5 text-xs font-extrabold text-[#F2EFE9]">
                <span className="truncate">{opponentName}</span>
                {isThinking && <span className="h-1.5 w-1.5 rounded-full bg-[#2B7FFF] animate-ping" />}
              </div>
              <div className="text-[11px] text-slate-400">
                {opponentFaction !== 'classic' ? FACTIONS[opponentFaction].name : 'Clásico'} · {opponentSubtitle}
              </div>
              {capturedByBlack.length > 0 && (
                <div className="mt-0.5 flex flex-wrap gap-0.5">
                  {capturedByBlack.slice(0, 12).map((pt, idx) => (
                    <FactionPieceSVG key={idx} type={pt} color="w" faction={playerFaction} className="h-3.5 w-3.5 opacity-80" />
                  ))}
                </div>
              )}
            </div>
          </div>
          <div
            className={`rounded-lg border px-3 py-1.5 font-mono text-sm font-black tabular-nums ${
              opponentActive
                ? 'border-white/25 bg-[#121417] text-white'
                : 'border-white/[0.08] bg-[#121417]/60 text-slate-400'
            }`}
          >
            {formatClock(opponentClockMs)}
          </div>
        </div>

        {/* 2. Scrollable 2-Column Algebraic Move History */}
        <div className="flex min-h-0 flex-1 flex-col border-b border-white/[0.08]">
          <div className="flex items-center justify-between border-b border-white/[0.06] px-4 py-2 text-[10px] font-bold uppercase tracking-wider text-slate-400">
            <span>Historial de Jugadas</span>
            {onNavigatePly && totalPlies > 0 && (
              <div className="flex items-center gap-1">
                <button
                  onClick={() => onNavigatePly(0)}
                  className="rounded p-1 hover:bg-white/10 text-slate-300 cursor-pointer"
                  title="Inicio"
                >
                  <ChevronFirst className="h-3.5 w-3.5" />
                </button>
                <button
                  onClick={() => onNavigatePly(Math.max(0, activePly - 1))}
                  className="rounded p-1 hover:bg-white/10 text-slate-300 cursor-pointer"
                  title="Anterior"
                >
                  <ChevronLeft className="h-3.5 w-3.5" />
                </button>
                <button
                  onClick={() => onNavigatePly(activePly + 1 >= totalPlies ? null : activePly + 1)}
                  className="rounded p-1 hover:bg-white/10 text-slate-300 cursor-pointer"
                  title="Siguiente"
                >
                  <ChevronRight className="h-3.5 w-3.5" />
                </button>
                <button
                  onClick={() => onNavigatePly(null)}
                  className="rounded p-1 hover:bg-white/10 text-slate-300 cursor-pointer"
                  title="Actual"
                >
                  <ChevronLast className="h-3.5 w-3.5" />
                </button>
              </div>
            )}
          </div>

          <div className="flex-1 overflow-y-auto px-2 py-1.5 font-mono text-xs tabular-nums">
            {movePairs.length === 0 ? (
              <div className="px-2 py-6 text-center text-[11px] font-sans text-slate-500">
                Realiza tu primer movimiento para iniciar la partida.
              </div>
            ) : (
              <div className="space-y-0.5">
                {movePairs.map((row) => (
                  <div
                    key={row.moveNumber}
                    className="grid grid-cols-[36px_1fr_1fr] items-center rounded px-2 py-1 odd:bg-[#1A1D23]/45"
                  >
                    <span className="text-[11px] text-slate-500">{row.moveNumber}.</span>
                    <button
                      onClick={() => onNavigatePly?.(row.wPly === totalPlies ? null : row.wPly)}
                      className={`flex items-center gap-1 rounded px-1.5 py-0.5 text-left transition cursor-pointer ${
                        activePly === row.wPly ? 'bg-[#2B7FFF]/25 text-white' : 'text-slate-200 hover:bg-white/5'
                      }`}
                    >
                      <span>{row.white?.notation ?? ''}</span>
                      {row.white?.classification && (
                        <MoveClassificationBadge kind={row.white.classification} className="h-3.5 w-3.5" />
                      )}
                    </button>
                    {row.black ? (
                      <button
                        onClick={() => onNavigatePly?.(row.bPly === totalPlies ? null : row.bPly)}
                        className={`flex items-center gap-1 rounded px-1.5 py-0.5 text-left transition cursor-pointer ${
                          activePly === row.bPly ? 'bg-[#2B7FFF]/25 text-white' : 'text-slate-300 hover:bg-white/5'
                        }`}
                      >
                        <span>{row.black.notation}</span>
                        {row.black.classification && (
                          <MoveClassificationBadge kind={row.black.classification} className="h-3.5 w-3.5" />
                        )}
                      </button>
                    ) : (
                      <span />
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* 3. Selected Unit & Ability Module */}
        <div className="border-b border-white/[0.08] bg-[#1A1D23]/50 px-4 py-3">
          {inspectedPiece && ability ? (
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-white/[0.08] bg-[#121417]">
                <FactionPieceSVG
                  type={inspectedPiece.type}
                  color={inspectedPiece.color}
                  faction={inspectedPiece.faction}
                  className="h-7 w-7"
                />
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex items-center justify-between gap-2">
                  <span className="truncate text-xs font-extrabold text-[#F2EFE9]">
                    {PIECE_LABELS[inspectedPiece.type]} · {ability.name}
                  </span>
                  {inspectedPiece.cooldown > 0 && (
                    <span className="rounded bg-[#121417] px-1.5 py-0.5 font-mono text-[10px] font-bold tabular-nums text-slate-300">
                      CD {inspectedPiece.cooldown}
                    </span>
                  )}
                </div>
                <p className="mt-0.5 line-clamp-2 text-[11px] leading-snug text-slate-400">
                  {ability.description}
                </p>
              </div>
              {isTargetingAbility ? (
                <button
                  onClick={onCancelAbility}
                  className="shrink-0 rounded-lg border border-white/15 bg-[#121417] px-2.5 py-1.5 text-[11px] font-bold text-slate-200 hover:bg-white/10 cursor-pointer"
                >
                  Cancelar
                </button>
              ) : (
                canUseAbility && (
                  <button
                    onClick={onActivateAbility}
                    className="inline-flex shrink-0 items-center gap-1 rounded-lg bg-[#2B7FFF] px-3 py-1.5 text-[11px] font-extrabold text-white hover:bg-[#3d8bff] cursor-pointer"
                  >
                    <Zap className="h-3.5 w-3.5" /> Activar
                  </button>
                )
              )}
            </div>
          ) : (
            <div className="text-[11px] text-slate-400">
              Selecciona una pieza del tablero para inspeccionar su habilidad.
            </div>
          )}
        </div>

        {/* 4. Monochrome Match Action Bar (No Garish Colors) */}
        <div className="space-y-2 border-b border-white/[0.08] bg-[#121417] px-4 py-2.5">
          {/* Arena Switcher */}
          <div className="flex items-center justify-between gap-1">
            {ARENA_OPTIONS.map((opt) => (
              <button
                key={opt.id}
                onClick={() => onChangeArenaEnv(opt.id)}
                title={`Escenario: ${opt.label}`}
                className={`flex flex-1 items-center justify-center gap-1 rounded-lg border py-1 text-[10px] font-bold transition cursor-pointer ${
                  arenaEnv === opt.id
                    ? 'border-white/25 bg-[#1A1D23] text-white'
                    : 'border-transparent text-slate-400 hover:bg-white/5 hover:text-slate-200'
                }`}
              >
                {opt.icon}
                <span className="hidden xl:inline">{opt.label}</span>
              </button>
            ))}
          </div>

          {/* Monochrome Action Buttons */}
          <div className="flex items-center justify-between gap-1">
            <button
              onClick={onFlipBoard}
              title="Voltear Tablero"
              className="rounded-lg border border-white/[0.08] bg-[#1A1D23] p-2 text-slate-300 hover:bg-white/10 hover:text-white cursor-pointer"
            >
              <ArrowUpDown className="h-3.5 w-3.5" />
            </button>
            <button
              onClick={onRequestHint}
              disabled={isThinking || isGameOver || !isPlayerTurn}
              title="Pista"
              className="rounded-lg border border-white/[0.08] bg-[#1A1D23] p-2 text-slate-300 hover:bg-white/10 hover:text-white disabled:opacity-35 cursor-pointer"
            >
              <Lightbulb className="h-3.5 w-3.5" />
            </button>
            {canAnalyze && onOpenAnalysis && (
              <button
                onClick={onOpenAnalysis}
                title="Análisis"
                className="rounded-lg border border-white/[0.08] bg-[#1A1D23] p-2 text-slate-300 hover:bg-white/10 hover:text-white cursor-pointer"
              >
                <LineChart className="h-3.5 w-3.5" />
              </button>
            )}
            <button
              onClick={onToggleMusic}
              title={musicMuted ? 'Activar Música' : 'Silenciar Música'}
              className="rounded-lg border border-white/[0.08] bg-[#1A1D23] p-2 text-slate-300 hover:bg-white/10 hover:text-white cursor-pointer"
            >
              <Music className={`h-3.5 w-3.5 ${musicMuted ? 'opacity-40' : ''}`} />
            </button>
            <button
              onClick={onToggleSfx}
              title={sfxMuted ? 'Activar SFX' : 'Silenciar SFX'}
              className="rounded-lg border border-white/[0.08] bg-[#1A1D23] p-2 text-slate-300 hover:bg-white/10 hover:text-white cursor-pointer"
            >
              {sfxMuted ? <VolumeX className="h-3.5 w-3.5 opacity-40" /> : <Volume2 className="h-3.5 w-3.5" />}
            </button>
            <button
              onClick={onOpenRules}
              title="Reglas"
              className="rounded-lg border border-white/[0.08] bg-[#1A1D23] p-2 text-slate-300 hover:bg-white/10 hover:text-white cursor-pointer"
            >
              <BookOpen className="h-3.5 w-3.5" />
            </button>
            <button
              onClick={onOpenSettings}
              title="Ajustes"
              className="rounded-lg border border-white/[0.08] bg-[#1A1D23] p-2 text-slate-300 hover:bg-white/10 hover:text-white cursor-pointer"
            >
              <Settings className="h-3.5 w-3.5" />
            </button>
            <button
              onClick={onNewGame}
              title="Nueva Partida"
              className="rounded-lg border border-white/[0.08] bg-[#1A1D23] p-2 text-slate-300 hover:bg-white/10 hover:text-white cursor-pointer"
            >
              <RotateCcw className="h-3.5 w-3.5" />
            </button>
            <button
              onClick={onOpenSetup}
              title="Facciones"
              className="rounded-lg border border-white/[0.08] bg-[#1A1D23] px-2.5 py-1.5 text-[11px] font-bold text-slate-200 hover:bg-white/10 cursor-pointer"
            >
              Menú
            </button>
            <button
              onClick={onResign}
              disabled={isGameOver}
              title="Rendirse"
              className="rounded-lg border border-white/[0.08] bg-[#1A1D23] p-2 text-slate-300 hover:bg-white/10 hover:text-white disabled:opacity-35 cursor-pointer"
            >
              <Flag className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>

        {/* 5. Bottom Player Card */}
        <div className="flex items-center justify-between gap-3 bg-[#1A1D23]/60 px-4 py-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-white/[0.08] bg-[#121417]">
              <FactionPieceSVG type="k" color="w" faction={playerFaction} className="h-6 w-6" />
            </div>
            <div className="min-w-0">
              <div className="truncate text-xs font-extrabold text-[#F2EFE9]">{playerName}</div>
              <div className="text-[11px] text-slate-400">{playerSubtitle}</div>
              {capturedByWhite.length > 0 && (
                <div className="mt-0.5 flex flex-wrap gap-0.5">
                  {capturedByWhite.slice(0, 12).map((pt, idx) => (
                    <FactionPieceSVG key={idx} type={pt} color="b" faction={opponentFaction} className="h-3.5 w-3.5 opacity-80" />
                  ))}
                </div>
              )}
            </div>
          </div>
          <div
            className={`rounded-lg px-3 py-1.5 font-mono text-sm font-black tabular-nums ${
              playerActive
                ? 'bg-[#F2EFE9] text-[#121417]'
                : 'border border-white/[0.08] bg-[#121417]/60 text-slate-400'
            }`}
          >
            {formatClock(playerClockMs)}
          </div>
        </div>
      </aside>
    </div>
  );
};
