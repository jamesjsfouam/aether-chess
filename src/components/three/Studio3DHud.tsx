import React from 'react';
import {
  ArrowUpDown,
  Atom,
  BookOpen,
  Box,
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
  Piece,
} from '../../engine/types';
import { ABILITIES, FACTIONS, PIECE_LABELS, getAbilityForPiece } from '../../engine/factions';
import { FactionPieceSVG } from '../pieces/FactionPieceSVG';
import { CheckReticleIcon } from '../icons/CustomIcons';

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
  accent: string;
  icon: React.ReactNode;
}[] = [
  {
    id: 'orbital',
    label: 'Ciudadela Orbital',
    accent: 'text-sky-300 border-sky-400/50 bg-sky-500/15',
    icon: <Atom className="h-3.5 w-3.5" />,
  },
  {
    id: 'obsidian',
    label: 'Obsidiana',
    accent: 'text-amber-300 border-amber-400/50 bg-amber-500/15',
    icon: <Flame className="h-3.5 w-3.5" />,
  },
  {
    id: 'hive',
    label: 'Nido Alien',
    accent: 'text-emerald-300 border-emerald-400/50 bg-emerald-500/15',
    icon: <Shield className="h-3.5 w-3.5" />,
  },
  {
    id: 'quantum',
    label: 'Archivo Cuántico',
    accent: 'text-indigo-300 border-indigo-400/50 bg-indigo-500/15',
    icon: <Database className="h-3.5 w-3.5" />,
  },
  {
    id: 'forge',
    label: 'Forja Estelar',
    accent: 'text-orange-300 border-orange-400/50 bg-orange-500/15',
    icon: <Sun className="h-3.5 w-3.5" />,
  },
];

export const Studio3DHud: React.FC<Props> = ({
  viewMode,
  onChangeViewMode,
  arenaEnv,
  onChangeArenaEnv,
  cameraPreset,
  onChangeCameraPreset,
  onOpenAnalysis,
  canAnalyze = false,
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
}) => {
  const abilityId = inspectedPiece ? getAbilityForPiece(inspectedPiece.faction, inspectedPiece.type) : null;
  const ability = abilityId ? ABILITIES[abilityId] : null;
  const canUseAbility = Boolean(
    inspectedPiece &&
      ability &&
      inspectedPiece.color === 'w' &&
      isPlayerTurn &&
      hasValidTargets
  );

  return (
    <div className="pointer-events-none fixed inset-0 z-20 flex flex-col justify-between p-3 sm:p-4">
      {/* Top Row: Left Controls + Right Opponent & Utilities */}
      <div className="flex flex-wrap items-start justify-between gap-2">
        {/* Top-Left: View Switcher + 3D Environment Selector + Fullscreen */}
        <div className="pointer-events-auto flex flex-wrap items-center gap-1.5 rounded-xl border border-white/12 bg-[#14171f]/80 px-2.5 py-1.5 backdrop-blur-md shadow-2xl">
          <button
            onClick={() => onChangeViewMode('3d')}
            className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-[11px] font-bold transition cursor-pointer ${
              viewMode === '3d'
                ? 'bg-[#81b64c] text-white shadow-sm'
                : 'text-slate-300 hover:bg-white/10'
            }`}
          >
            <Box className="h-3.5 w-3.5" /> 3D Estudio
          </button>
          <button
            onClick={() => onChangeViewMode('free3d')}
            className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-[11px] font-bold transition cursor-pointer ${
              viewMode === 'free3d'
                ? 'bg-[#81b64c] text-white shadow-sm'
                : 'text-slate-300 hover:bg-white/10'
            }`}
          >
            <Compass className="h-3.5 w-3.5" /> Libre
          </button>
          <button
            onClick={() => onChangeViewMode('2d')}
            className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-[11px] font-bold text-slate-300 hover:bg-white/10 transition cursor-pointer"
          >
            <Grid2X2 className="h-3.5 w-3.5" /> 2D Táctico
          </button>

          <div className="mx-1 h-4 w-px bg-white/15" />

          {/* ArenaEnvironmentSelector */}
          <div className="flex items-center gap-1" role="group" aria-label="Escenario 3D">
            {ARENA_OPTIONS.map((opt) => {
              const active = arenaEnv === opt.id;
              return (
                <button
                  key={opt.id}
                  onClick={() => onChangeArenaEnv(opt.id)}
                  title={`Escenario: ${opt.label}`}
                  className={`inline-flex items-center gap-1 rounded-lg border px-2 py-1 text-[11px] font-bold transition cursor-pointer ${
                    active
                      ? opt.accent
                      : 'border-transparent text-slate-400 hover:bg-white/10 hover:text-slate-200'
                  }`}
                >
                  {opt.icon}
                  <span className="hidden md:inline">{opt.label}</span>
                </button>
              );
            })}
          </div>

          <div className="mx-0.5 h-4 w-px bg-white/15" />

          <button
            onClick={onToggleFullscreen}
            title={isFullscreen ? 'Salir de Pantalla Completa' : 'Pantalla Completa (F11)'}
            className="rounded-lg p-1.5 text-slate-300 hover:bg-white/10 hover:text-white transition cursor-pointer"
          >
            {isFullscreen ? (
              <Minimize2 className="h-3.5 w-3.5 text-sky-300" />
            ) : (
              <Maximize2 className="h-3.5 w-3.5" />
            )}
          </button>
        </div>

        {/* Top-Right: Opponent Compact Plate + Quick Utility */}
        <div className="pointer-events-auto flex flex-col items-end gap-1.5">
          <div
            className={`flex items-center gap-3 rounded-xl border px-3 py-1.5 backdrop-blur-md shadow-2xl transition ${
              opponentActive
                ? 'border-rose-400/60 bg-[#1a161b]/85'
                : 'border-white/12 bg-[#14171f]/80'
            }`}
          >
            <div className="flex h-7 w-7 items-center justify-center rounded-lg border border-white/10 bg-white/5 text-rose-300">
              <Cpu className="h-4 w-4" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-1.5 text-xs font-bold text-white">
                <span className="truncate max-w-[170px]">{opponentName}</span>
                {isThinking && (
                  <span className="h-1.5 w-1.5 rounded-full bg-amber-400 animate-ping" />
                )}
              </div>
              <div className="text-[10px] font-medium text-slate-400">
                {opponentFaction !== 'classic' ? FACTIONS[opponentFaction].name : 'Clásico'} ·{' '}
                {opponentSubtitle}
              </div>
            </div>
            <div className="rounded-lg bg-black/45 px-2.5 py-1 font-mono text-sm font-bold tabular-nums text-white border border-white/10">
              {formatClock(opponentClockMs)}
            </div>
          </div>

          {/* Compact Utility Strip */}
          <div className="flex items-center gap-1 rounded-xl border border-white/12 bg-[#14171f]/75 px-2 py-1 backdrop-blur-md">
            <button
              onClick={onToggleMusic}
              title={musicMuted ? 'Activar Música' : 'Silenciar Música'}
              className={`rounded-lg p-1.5 transition cursor-pointer ${
                musicMuted ? 'text-slate-500 hover:bg-white/10' : 'text-[#a3d160] hover:bg-white/10'
              }`}
            >
              <Music className="h-3.5 w-3.5" />
            </button>
            <button
              onClick={onToggleSfx}
              title={sfxMuted ? 'Activar Sonido' : 'Silenciar Sonido'}
              className="rounded-lg p-1.5 text-slate-300 hover:bg-white/10 transition cursor-pointer"
            >
              {sfxMuted ? (
                <VolumeX className="h-3.5 w-3.5 text-rose-400" />
              ) : (
                <Volume2 className="h-3.5 w-3.5 text-[#a3d160]" />
              )}
            </button>
            <button
              onClick={onOpenRules}
              title="Reglas"
              className="rounded-lg p-1.5 text-slate-300 hover:bg-white/10 transition cursor-pointer"
            >
              <BookOpen className="h-3.5 w-3.5" />
            </button>
            <button
              onClick={onOpenSettings}
              title="Ajustes"
              className="rounded-lg p-1.5 text-slate-300 hover:bg-white/10 transition cursor-pointer"
            >
              <Settings className="h-3.5 w-3.5" />
            </button>
            <button
              onClick={onNewGame}
              title="Nueva Partida"
              className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-[11px] font-bold text-slate-200 hover:bg-white/10 transition cursor-pointer"
            >
              <RotateCcw className="h-3 w-3" /> Nueva
            </button>
            <button
              onClick={onOpenSetup}
              title="Facciones"
              className="rounded-lg bg-white/10 px-2 py-1 text-[11px] font-bold text-white hover:bg-white/20 transition cursor-pointer"
            >
              Facciones
            </button>
          </div>
        </div>
      </div>

      {/* Center Status Alerts (Check / Boss Phase 2 / Bonus Move) */}
      <div className="pointer-events-none flex flex-col items-center gap-2">
        {showBossPhase2Banner && (
          <div className="rounded-lg border border-rose-500/80 bg-[#141519]/90 px-4 py-2 text-center backdrop-blur-md shadow-2xl">
            <div className="inline-flex items-center gap-2 text-xs font-black uppercase tracking-widest text-rose-400">
              <CheckReticleIcon className="h-4 w-4" /> BOSS PHASE 2 ACTIVATED
            </div>
          </div>
        )}
        {isInCheck && (
          <div className="inline-flex items-center gap-1.5 rounded-full border border-rose-500/70 bg-rose-950/85 px-4 py-1 text-xs font-black uppercase tracking-widest text-rose-200 backdrop-blur-md animate-pulse">
            <CheckReticleIcon className="h-3.5 w-3.5" /> ¡JAQUE!
          </div>
        )}
        {pendingBonusLabel && (
          <div className="pointer-events-auto flex items-center gap-3 rounded-xl border border-amber-400/60 bg-amber-950/85 px-3.5 py-1.5 text-xs text-amber-200 backdrop-blur-md shadow-xl">
            <span className="font-bold">{pendingBonusLabel}</span>
            <button
              onClick={onSkipBonusMove}
              className="rounded-lg bg-amber-400 px-2.5 py-1 text-[11px] font-extrabold text-slate-950 hover:bg-amber-300 cursor-pointer"
            >
              Terminar Turno
            </button>
          </div>
        )}
      </div>

      {/* Bottom Row: Bottom-Left Player Plate + Bottom-Center Minimal Dock */}
      <div className="relative flex flex-wrap items-end justify-between gap-3">
        {/* Bottom-Left: Player Compact Plate */}
        <div
          className={`pointer-events-auto flex items-center gap-3 rounded-xl border px-3 py-1.5 backdrop-blur-md shadow-2xl transition ${
            playerActive
              ? 'border-[#81b64c]/70 bg-[#161c17]/85'
              : 'border-white/12 bg-[#14171f]/80'
          }`}
        >
          <div className="flex h-7 w-7 items-center justify-center rounded-lg border border-white/10 bg-white/5">
            <FactionPieceSVG type="k" color="w" faction={playerFaction} className="h-5 w-5" />
          </div>
          <div className="min-w-0">
            <div className="text-xs font-bold text-white truncate max-w-[165px]">
              {playerName}
            </div>
            <div className="text-[10px] font-medium text-slate-400">{playerSubtitle}</div>
          </div>
          <div className="rounded-lg bg-white/95 px-2.5 py-1 font-mono text-sm font-black tabular-nums text-slate-950">
            {formatClock(playerClockMs)}
          </div>
        </div>

        {/* Bottom-Center Floating Dock: Selected Ability + Quick Camera/Match Controls */}
        <div className="pointer-events-auto mx-auto flex flex-wrap items-center gap-2 rounded-2xl border border-white/12 bg-[#14171f]/82 px-3 py-2 backdrop-blur-md shadow-2xl">
          {inspectedPiece && ability ? (
            <div className="flex items-center gap-2.5 pr-2 border-r border-white/12">
              <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-white/12 bg-white/5">
                <FactionPieceSVG
                  type={inspectedPiece.type}
                  color={inspectedPiece.color}
                  faction={inspectedPiece.faction}
                  className="h-6 w-6"
                />
              </div>
              <div className="max-w-[240px]">
                <div className="flex items-center gap-1.5 text-[11px] font-extrabold text-white">
                  <span>{PIECE_LABELS[inspectedPiece.type]}</span>
                  <span className="text-sky-300">· {ability.name}</span>
                </div>
                <p className="truncate text-[10px] text-slate-400">{ability.description}</p>
              </div>
              {isTargetingAbility ? (
                <button
                  onClick={onCancelAbility}
                  className="rounded-lg bg-rose-500/80 px-2.5 py-1 text-[11px] font-bold text-white hover:bg-rose-500 cursor-pointer"
                >
                  Cancelar
                </button>
              ) : (
                canUseAbility && (
                  <button
                    onClick={onActivateAbility}
                    className="inline-flex items-center gap-1 rounded-lg bg-sky-500 px-2.5 py-1 text-[11px] font-extrabold text-slate-950 hover:bg-sky-400 cursor-pointer"
                  >
                    <Zap className="h-3 w-3" /> Activar
                  </button>
                )
              )}
            </div>
          ) : (
            <div className="pr-2 border-r border-white/12 text-[11px] font-medium text-slate-400">
              Selecciona una pieza para ver su habilidad
            </div>
          )}

          <div className="flex items-center gap-0.5 border-r border-white/12 pr-2" title="Cámaras Preestablecidas (1-5)">
            {([1, 2, 3, 4, 5] as CameraPresetId[]).map((preset) => (
              <button
                key={preset}
                onClick={() => onChangeCameraPreset(preset)}
                className={`h-6 w-6 rounded-md font-mono text-[11px] font-bold tabular-nums transition cursor-pointer ${
                  cameraPreset === preset
                    ? 'bg-sky-500 text-slate-950'
                    : 'bg-white/5 text-slate-300 hover:bg-white/15'
                }`}
              >
                {preset}
              </button>
            ))}
          </div>

          <button
            onClick={onResetCamera}
            title="Centrar Cámara"
            className="inline-flex items-center gap-1 rounded-lg border border-white/10 bg-white/5 px-2.5 py-1 text-[11px] font-bold text-slate-200 hover:bg-white/15 cursor-pointer"
          >
            <Compass className="h-3.5 w-3.5 text-sky-300" /> Centrar
          </button>
          <button
            onClick={onFlipBoard}
            title="Voltear Tablero"
            className="inline-flex items-center gap-1 rounded-lg border border-white/10 bg-white/5 px-2.5 py-1 text-[11px] font-bold text-slate-200 hover:bg-white/15 cursor-pointer"
          >
            <ArrowUpDown className="h-3.5 w-3.5" /> Voltear
          </button>
          <button
            onClick={onRequestHint}
            disabled={isThinking || isGameOver || !isPlayerTurn}
            title="Pista"
            className="inline-flex items-center gap-1 rounded-lg border border-white/10 bg-white/5 px-2.5 py-1 text-[11px] font-bold text-amber-300 hover:bg-white/15 disabled:opacity-40 cursor-pointer"
          >
            <Lightbulb className="h-3.5 w-3.5" /> Pista
          </button>
          {canAnalyze && onOpenAnalysis && (
            <button
              onClick={onOpenAnalysis}
              title="Análisis Gran Maestro"
              className="inline-flex items-center gap-1 rounded-lg border border-sky-400/35 bg-sky-500/15 px-2.5 py-1 text-[11px] font-bold text-sky-300 hover:bg-sky-500/25 cursor-pointer"
            >
              <LineChart className="h-3.5 w-3.5" /> Análisis
            </button>
          )}
          <button
            onClick={onResign}
            disabled={isGameOver}
            title="Rendirse"
            className="inline-flex items-center gap-1 rounded-lg border border-rose-500/30 bg-rose-500/15 px-2.5 py-1 text-[11px] font-bold text-rose-300 hover:bg-rose-500/25 disabled:opacity-40 cursor-pointer"
          >
            <Flag className="h-3.5 w-3.5" /> Rendirse
          </button>
        </div>

        {/* Spacer to balance bottom-left plate on wide viewports */}
        <div className="hidden lg:block w-[180px]" />
      </div>
    </div>
  );
};
