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
  Handshake,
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
import { ABILITIES, PIECE_LABELS } from '../../engine/factions';
import { FactionPieceSVG } from '../pieces/FactionPieceSVG';
import { ACEmblemIcon, CheckReticleIcon } from '../icons/CustomIcons';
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
  onOfferDraw?: () => void;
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
  evalCp?: number;
}

const FACTION_TAG: Record<FactionId, string> = {
  classic: 'CLÁSICO',
  future: '01 · HORIZONTE',
  medieval: '02 · VALDRIS',
  alien: '03 · XYLAR',
};

function formatClock(ms: number | null): string {
  if (ms === null || !Number.isFinite(ms)) return '∞';
  if (ms <= 0) return '0:00';
  const totalSec = Math.max(0, Math.ceil(ms / 1000));
  const m = Math.floor(totalSec / 60);
  const s = totalSec % 60;
  return `${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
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
  onOfferDraw,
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
  evalCp = 20,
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
  const evalPawns = (evalCp / 100).toFixed(1);
  const evalLabel = evalCp >= 0 ? `+${evalPawns}` : evalPawns;
  const whitePct = Math.max(8, Math.min(92, 50 + (evalCp / 600) * 42));

  const cycleCameraPreset = () => {
    const next = ((cameraPreset % 5) + 1) as CameraPresetId;
    onChangeCameraPreset(next);
  };

  return (
    <div className="pointer-events-none fixed inset-0 z-20 flex flex-col">
      {/* Minimalist Top Bar (52px — Figma A-C / v1.1) */}
      <header className="pointer-events-auto flex h-[52px] shrink-0 items-center justify-between border-b border-[#2A2F3A] bg-[#121417]/96 px-4">
        <div className="flex items-center gap-3">
          <button
            onClick={onOpenSetup}
            className="inline-flex min-h-[36px] items-center gap-1.5 rounded-[2px] border border-[#2A2F3A] bg-[#1A1D23] px-3 text-xs font-medium text-[#F4F1EA] hover:border-[#94A3B8] cursor-pointer"
          >
            Salir
          </button>
          <span className="font-mono text-xs uppercase tracking-wider text-[#94A3B8]">
            Facciones · {playerSubtitle}
          </span>
        </div>

        <div className="flex items-center gap-2 rounded-[2px] border border-[#2A2F3A] bg-[#1A1D23] px-2.5 py-1">
          <ACEmblemIcon className="h-4 w-4 text-[#F4F1EA]" />
          <span className="font-mono text-xs tabular-nums text-[#F4F1EA]">ALBA_ROOK / 1816</span>
        </div>
      </header>

      <div className="relative flex min-h-0 flex-1">
        {/* Left Editorial Column (260px on xl — Match ID, Factions Clash & Eval) */}
        <aside className="pointer-events-auto hidden h-full w-[260px] shrink-0 flex-col justify-between border-r border-[#2A2F3A] bg-[#121417]/94 p-4 xl:flex">
          <div className="space-y-4">
            <div>
              <div className="font-mono text-[10px] uppercase tracking-widest text-[#94A3B8]">
                PARTIDA #AC-18482
              </div>
              <div className="mt-1 font-display text-sm font-bold text-[#F4F1EA]">
                {moves.length === 0 ? 'Apertura · Posición inicial' : `Turno ${Math.ceil(moves.length / 2)} · En juego`}
              </div>
            </div>

            <div className="space-y-2 border-t border-[#2A2F3A] pt-3">
              <div className="rounded-[2px] border border-[#2A2F3A] bg-[#1A1D23] p-2.5">
                <div className="font-mono text-[10px] text-[#94A3B8]">BLANCAS</div>
                <div className="mt-0.5 text-xs font-medium text-[#F4F1EA]">{FACTION_TAG[playerFaction]}</div>
              </div>
              <div className="rounded-[2px] border border-[#2A2F3A] bg-[#1A1D23] p-2.5">
                <div className="font-mono text-[10px] text-[#94A3B8]">NEGRAS</div>
                <div className="mt-0.5 text-xs font-medium text-[#F4F1EA]">{FACTION_TAG[opponentFaction]}</div>
              </div>
            </div>
          </div>

          <div className="rounded-[2px] border border-[#2A2F3A] bg-[#1A1D23] p-3">
            <div className="font-mono text-[10px] uppercase tracking-wider text-[#94A3B8]">
              Evaluación Motor
            </div>
            <div className="mt-1 font-mono text-xl font-medium tabular-nums text-[#F4F1EA]">
              {evalLabel}
            </div>
            <div className="mt-0.5 text-[11px] text-[#94A3B8]">
              {Math.abs(evalCp) < 40 ? 'Posición equilibrada' : evalCp > 0 ? 'Ventaja de blancas' : 'Ventaja de negras'}
            </div>
          </div>
        </aside>

        {/* Left/Center Zone: Thin Eval Bar + 100% Clear 3D Board + Discrete Top-Left Pill */}
        <div className="relative flex flex-1 p-3 sm:p-4">
        {/* Thin Vertical Evaluation Bar on Left Edge */}
        <div className="pointer-events-none mr-2.5 hidden h-[calc(100%-24px)] w-6 flex-col items-center justify-between self-center rounded-[2px] border border-[#2A2F3A] bg-[#121417]/92 py-1.5 sm:flex">
          <div className="relative h-full w-2 overflow-hidden rounded-[1px] bg-[#1A1D23]">
            <div
              className="absolute bottom-0 left-0 right-0 bg-[#F4F1EA] transition-all duration-300"
              style={{ height: `${whitePct}%` }}
            />
          </div>
          <span className="mt-1 font-mono text-[9px] font-medium tabular-nums text-[#F4F1EA]">
            {evalLabel}
          </span>
        </div>

        <div className="relative flex-1">
          {/* Discrete Top-Left View & Camera Pill */}
          <div className="pointer-events-auto inline-flex flex-wrap items-center gap-1 rounded-[2px] border border-[#2A2F3A] bg-[#121417]/92 px-2 py-1 backdrop-blur-md">
            <button
              onClick={() => onChangeViewMode('3d')}
              className={`inline-flex items-center gap-1 rounded-[2px] px-2 py-1 text-[11px] font-medium transition cursor-pointer ${
                viewMode === '3d'
                  ? 'bg-[#F4F1EA] text-[#121417]'
                  : 'text-[#94A3B8] hover:bg-[#1A1D23] hover:text-[#F4F1EA]'
              }`}
            >
              <Box className="h-3.5 w-3.5" /> 3D Estudio
            </button>
            <button
              onClick={() => onChangeViewMode('free3d')}
              className={`inline-flex items-center gap-1 rounded-[2px] px-2 py-1 text-[11px] font-medium transition cursor-pointer ${
                viewMode === 'free3d'
                  ? 'bg-[#F4F1EA] text-[#121417]'
                  : 'text-[#94A3B8] hover:bg-[#1A1D23] hover:text-[#F4F1EA]'
              }`}
            >
              <Compass className="h-3.5 w-3.5" /> Libre
            </button>
            <button
              onClick={() => onChangeViewMode('2d')}
              className="inline-flex items-center gap-1 rounded-[2px] px-2 py-1 text-[11px] font-medium text-[#94A3B8] hover:bg-[#1A1D23] hover:text-[#F4F1EA] transition cursor-pointer"
            >
              <Grid2X2 className="h-3.5 w-3.5" /> 2D Táctico
            </button>

            <div className="mx-1 h-4 w-px bg-[#2A2F3A]" />

            <div className="flex items-center gap-0.5" title="Cámaras (1-5)">
              {([1, 2, 3, 4, 5] as CameraPresetId[]).map((preset) => (
                <button
                  key={preset}
                  onClick={() => onChangeCameraPreset(preset)}
                  className={`h-6 w-6 rounded-[2px] font-mono text-[11px] tabular-nums transition cursor-pointer ${
                    viewMode !== '2d' && cameraPreset === preset
                      ? 'bg-[#2B7FFF] text-white'
                      : 'text-[#94A3B8] hover:bg-[#1A1D23] hover:text-[#F4F1EA]'
                  }`}
                >
                  {preset}
                </button>
              ))}
            </div>

            <button
              onClick={onResetCamera}
              title="Centrar Cámara"
              className="rounded-[2px] p-1.5 text-[#94A3B8] hover:bg-[#1A1D23] hover:text-[#F4F1EA] transition cursor-pointer"
            >
              <Compass className="h-3.5 w-3.5" />
            </button>
            <button
              onClick={onToggleFullscreen}
              title={isFullscreen ? 'Salir de Pantalla Completa' : 'Pantalla Completa'}
              className="rounded-[2px] p-1.5 text-[#94A3B8] hover:bg-[#1A1D23] hover:text-[#F4F1EA] transition cursor-pointer"
            >
              {isFullscreen ? <Minimize2 className="h-3.5 w-3.5" /> : <Maximize2 className="h-3.5 w-3.5" />}
            </button>
          </div>

          {/* Minimal Center Alerts only when active */}
          <div className="pointer-events-none absolute inset-x-0 top-14 flex flex-col items-center gap-2">
            {showBossPhase2Banner && (
              <div className="rounded-[2px] border border-[#9E2A2B] bg-[#121417]/95 px-4 py-1.5 text-center backdrop-blur-md">
                <div className="inline-flex items-center gap-2 font-mono text-xs font-medium uppercase tracking-widest text-[#ef4444]">
                  <CheckReticleIcon className="h-4 w-4" /> FASE 2 ACTIVADA
                </div>
              </div>
            )}
            {isInCheck && (
              <div className="inline-flex items-center gap-1.5 rounded-[2px] border border-[#9E2A2B] bg-[#121417]/92 px-3.5 py-1 font-mono text-[11px] font-medium uppercase tracking-widest text-[#ef4444]">
                <CheckReticleIcon className="h-3.5 w-3.5" /> JAQUE
              </div>
            )}
            {pendingBonusLabel && (
              <div className="pointer-events-auto flex items-center gap-3 rounded-[2px] border border-[#C8963E] bg-[#121417]/95 px-3.5 py-1.5 text-xs text-[#F4F1EA]">
                <span className="font-medium">{pendingBonusLabel}</span>
                <button
                  onClick={onSkipBonusMove}
                  className="rounded-[2px] bg-[#C8963E] px-2.5 py-1 text-[11px] font-medium text-[#121417] cursor-pointer"
                >
                  Terminar Turno
                </button>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Fixed Right Rail (360px Desktop — Figma Brand Manual A-C / v1.1) */}
      <aside className="pointer-events-auto hidden h-full w-[360px] shrink-0 flex-col border-l border-[#2A2F3A] bg-[#121417] text-[#F4F1EA] lg:flex">
        {/* 1. Top Rival Card (#1A1D23) */}
        <div className="border-b border-[#2A2F3A] bg-[#1A1D23] px-4 py-3">
          <div className="flex items-center justify-between gap-2.5">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[2px] border border-[#2A2F3A] bg-[#121417] text-[#94A3B8]">
                <Cpu className="h-4 w-4" strokeWidth={1.75} />
              </div>
              <div className="min-w-0">
                <div className="flex items-center gap-1.5 text-sm font-medium text-[#F4F1EA]">
                  <span className="truncate">{opponentName}</span>
                  {isThinking && <span className="h-1.5 w-1.5 rounded-full bg-[#2B7FFF] animate-ping" />}
                </div>
                <div className="font-mono text-[11px] text-[#94A3B8]">
                  {FACTION_TAG[opponentFaction]} · {opponentSubtitle}
                </div>
              </div>
            </div>
            <div
              className={`rounded-[2px] border px-2.5 py-1 font-mono text-[22px] leading-[28px] tabular-nums ${
                opponentActive
                  ? 'border-[#F4F1EA] bg-[#121417] text-[#F4F1EA]'
                  : 'border-[#2A2F3A] bg-[#121417] text-[#94A3B8]'
              }`}
            >
              {formatClock(opponentClockMs)}
            </div>
          </div>
          {capturedByBlack.length > 0 && (
            <div className="mt-2 flex flex-wrap items-center gap-1">
              {capturedByBlack.slice(0, 12).map((pt, idx) => (
                <FactionPieceSVG key={idx} type={pt} color="w" faction={playerFaction} className="h-3.5 w-3.5 opacity-80" />
              ))}
            </div>
          )}
        </div>

        {/* 2. Scrollable 2-Column Algebraic Move History */}
        <div className="flex min-h-0 flex-1 flex-col border-b border-[#2A2F3A]">
          <div className="flex items-center justify-between border-b border-[#2A2F3A] px-4 py-2 font-mono text-[10px] uppercase tracking-wider text-[#94A3B8]">
            <span>Historial Algebraico</span>
            {onNavigatePly && totalPlies > 0 && (
              <div className="flex items-center gap-1">
                <button
                  onClick={() => onNavigatePly(0)}
                  className="rounded-[2px] p-1 hover:bg-[#1A1D23] text-[#94A3B8] hover:text-[#F4F1EA] cursor-pointer"
                  title="Inicio"
                >
                  <ChevronFirst className="h-3.5 w-3.5" />
                </button>
                <button
                  onClick={() => onNavigatePly(Math.max(0, activePly - 1))}
                  className="rounded-[2px] p-1 hover:bg-[#1A1D23] text-[#94A3B8] hover:text-[#F4F1EA] cursor-pointer"
                  title="Anterior"
                >
                  <ChevronLeft className="h-3.5 w-3.5" />
                </button>
                <button
                  onClick={() => onNavigatePly(activePly + 1 >= totalPlies ? null : activePly + 1)}
                  className="rounded-[2px] p-1 hover:bg-[#1A1D23] text-[#94A3B8] hover:text-[#F4F1EA] cursor-pointer"
                  title="Siguiente"
                >
                  <ChevronRight className="h-3.5 w-3.5" />
                </button>
                <button
                  onClick={() => onNavigatePly(null)}
                  className="rounded-[2px] p-1 hover:bg-[#1A1D23] text-[#94A3B8] hover:text-[#F4F1EA] cursor-pointer"
                  title="Actual"
                >
                  <ChevronLast className="h-3.5 w-3.5" />
                </button>
              </div>
            )}
          </div>

          <div className="flex-1 overflow-y-auto px-2 py-1.5 font-mono text-xs tabular-nums">
            {movePairs.length === 0 ? (
              <div className="px-2 py-6 text-center font-sans text-[11px] text-[#94A3B8]">
                Realiza tu primer movimiento para iniciar la partida.
              </div>
            ) : (
              <div className="space-y-0.5">
                {movePairs.map((row) => (
                  <div
                    key={row.moveNumber}
                    className="grid grid-cols-[36px_1fr_1fr] items-center rounded-[2px] px-2 py-1 odd:bg-[#1A1D23]/60"
                  >
                    <span className="text-[11px] text-[#94A3B8]">{row.moveNumber}.</span>
                    <button
                      onClick={() => onNavigatePly?.(row.wPly === totalPlies ? null : row.wPly)}
                      className={`flex items-center gap-1 rounded-[2px] px-1.5 py-0.5 text-left transition cursor-pointer ${
                        activePly === row.wPly ? 'bg-[#2B7FFF]/25 text-[#F4F1EA]' : 'text-[#F4F1EA] hover:bg-white/5'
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
                        className={`flex items-center gap-1 rounded-[2px] px-1.5 py-0.5 text-left transition cursor-pointer ${
                          activePly === row.bPly ? 'bg-[#2B7FFF]/25 text-[#F4F1EA]' : 'text-[#94A3B8] hover:bg-white/5'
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
        <div className="border-b border-[#2A2F3A] bg-[#1A1D23]/70 px-4 py-3">
          {inspectedPiece && ability ? (
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[2px] border border-[#2A2F3A] bg-[#121417]">
                <FactionPieceSVG
                  type={inspectedPiece.type}
                  color={inspectedPiece.color}
                  faction={inspectedPiece.faction}
                  className="h-7 w-7"
                />
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex items-center justify-between gap-2">
                  <span className="truncate text-xs font-medium text-[#F4F1EA]">
                    {PIECE_LABELS[inspectedPiece.type]} · {ability.name}
                  </span>
                  {inspectedPiece.cooldown > 0 && (
                    <span className="rounded-[2px] border border-[#2A2F3A] bg-[#121417] px-1.5 py-0.5 font-mono text-[10px] tabular-nums text-[#94A3B8]">
                      CD {inspectedPiece.cooldown}
                    </span>
                  )}
                </div>
                <p className="mt-0.5 line-clamp-2 text-[11px] leading-snug text-[#94A3B8]">
                  {ability.description}
                </p>
              </div>
              {isTargetingAbility ? (
                <button
                  onClick={onCancelAbility}
                  className="min-h-[36px] shrink-0 rounded-[2px] border border-[#2A2F3A] bg-[#121417] px-2.5 py-1 text-[11px] font-medium text-[#F4F1EA] hover:border-[#94A3B8] cursor-pointer"
                >
                  Cancelar
                </button>
              ) : (
                canUseAbility && (
                  <button
                    onClick={onActivateAbility}
                    className="inline-flex min-h-[36px] shrink-0 items-center gap-1 rounded-[2px] bg-[#C8963E] px-3 py-1 text-[11px] font-medium text-[#121417] hover:bg-[#d6a348] cursor-pointer"
                  >
                    <Zap className="h-3.5 w-3.5" /> Activar
                  </button>
                )
              )}
            </div>
          ) : (
            <div className="text-[11px] text-[#94A3B8]">
              Selecciona una pieza del tablero para inspeccionar su habilidad.
            </div>
          )}
        </div>

        {/* 4. Monochrome 2x2 Grid Controls + Utilities (Figma Brand Manual) */}
        <div className="space-y-2 border-b border-[#2A2F3A] bg-[#121417] p-3">
          <div className="grid grid-cols-2 gap-1.5">
            <button
              onClick={onResign}
              disabled={isGameOver}
              className="flex min-h-[44px] items-center justify-center gap-2 rounded-[2px] border border-[#2A2F3A] bg-[#121417] px-3 text-xs font-medium text-[#F4F1EA] transition hover:border-[#94A3B8] hover:bg-[#1A1D23] disabled:opacity-40 cursor-pointer"
            >
              <Flag className="h-4 w-4 text-[#94A3B8]" strokeWidth={1.75} /> Rendirse
            </button>
            <button
              onClick={onOfferDraw ?? onNewGame}
              disabled={isGameOver}
              className="flex min-h-[44px] items-center justify-center gap-2 rounded-[2px] border border-[#2A2F3A] bg-[#121417] px-3 text-xs font-medium text-[#F4F1EA] transition hover:border-[#94A3B8] hover:bg-[#1A1D23] disabled:opacity-40 cursor-pointer"
            >
              <Handshake className="h-4 w-4 text-[#94A3B8]" strokeWidth={1.75} /> Tablas
            </button>
            <button
              onClick={() => onChangeViewMode(viewMode === '2d' ? '3d' : '2d')}
              className="flex min-h-[44px] items-center justify-center gap-2 rounded-[2px] border border-[#2A2F3A] bg-[#121417] px-3 text-xs font-medium text-[#F4F1EA] transition hover:border-[#94A3B8] hover:bg-[#1A1D23] cursor-pointer"
            >
              <Grid2X2 className="h-4 w-4 text-[#94A3B8]" strokeWidth={1.75} /> Vista 2D / 3D
            </button>
            <button
              onClick={cycleCameraPreset}
              className="flex min-h-[44px] items-center justify-center gap-2 rounded-[2px] border border-[#2A2F3A] bg-[#121417] px-3 text-xs font-medium text-[#F4F1EA] transition hover:border-[#94A3B8] hover:bg-[#1A1D23] cursor-pointer"
            >
              <Compass className="h-4 w-4 text-[#94A3B8]" strokeWidth={1.75} /> Cámara ({cameraPreset})
            </button>
          </div>

          {/* Arena Switcher + Utility Icons */}
          <div className="flex items-center justify-between gap-1">
            {ARENA_OPTIONS.map((opt) => (
              <button
                key={opt.id}
                onClick={() => onChangeArenaEnv(opt.id)}
                title={`Escenario: ${opt.label}`}
                className={`flex flex-1 items-center justify-center gap-1 rounded-[2px] border py-1 text-[10px] font-medium transition cursor-pointer ${
                  arenaEnv === opt.id
                    ? 'border-[#94A3B8] bg-[#1A1D23] text-[#F4F1EA]'
                    : 'border-transparent text-[#94A3B8] hover:bg-[#1A1D23] hover:text-[#F4F1EA]'
                }`}
              >
                {opt.icon}
              </button>
            ))}
          </div>

          <div className="flex items-center justify-between gap-1">
            <button onClick={onFlipBoard} title="Voltear Tablero" className="rounded-[2px] border border-[#2A2F3A] bg-[#1A1D23] p-1.5 text-[#94A3B8] hover:text-[#F4F1EA] cursor-pointer">
              <ArrowUpDown className="h-3.5 w-3.5" />
            </button>
            <button onClick={onRequestHint} disabled={isThinking || isGameOver || !isPlayerTurn} title="Pista" className="rounded-[2px] border border-[#2A2F3A] bg-[#1A1D23] p-1.5 text-[#94A3B8] hover:text-[#F4F1EA] disabled:opacity-35 cursor-pointer">
              <Lightbulb className="h-3.5 w-3.5" />
            </button>
            {canAnalyze && onOpenAnalysis && (
              <button onClick={onOpenAnalysis} title="Análisis" className="rounded-[2px] border border-[#2A2F3A] bg-[#1A1D23] p-1.5 text-[#94A3B8] hover:text-[#F4F1EA] cursor-pointer">
                <LineChart className="h-3.5 w-3.5" />
              </button>
            )}
            <button onClick={onToggleMusic} title={musicMuted ? 'Activar Música' : 'Silenciar Música'} className="rounded-[2px] border border-[#2A2F3A] bg-[#1A1D23] p-1.5 text-[#94A3B8] hover:text-[#F4F1EA] cursor-pointer">
              <Music className={`h-3.5 w-3.5 ${musicMuted ? 'opacity-40' : ''}`} />
            </button>
            <button onClick={onToggleSfx} title={sfxMuted ? 'Activar SFX' : 'Silenciar SFX'} className="rounded-[2px] border border-[#2A2F3A] bg-[#1A1D23] p-1.5 text-[#94A3B8] hover:text-[#F4F1EA] cursor-pointer">
              {sfxMuted ? <VolumeX className="h-3.5 w-3.5 opacity-40" /> : <Volume2 className="h-3.5 w-3.5" />}
            </button>
            <button onClick={onOpenRules} title="Reglas" className="rounded-[2px] border border-[#2A2F3A] bg-[#1A1D23] p-1.5 text-[#94A3B8] hover:text-[#F4F1EA] cursor-pointer">
              <BookOpen className="h-3.5 w-3.5" />
            </button>
            <button onClick={onOpenSettings} title="Ajustes" className="rounded-[2px] border border-[#2A2F3A] bg-[#1A1D23] p-1.5 text-[#94A3B8] hover:text-[#F4F1EA] cursor-pointer">
              <Settings className="h-3.5 w-3.5" />
            </button>
            <button onClick={onNewGame} title="Nueva Partida" className="rounded-[2px] border border-[#2A2F3A] bg-[#1A1D23] p-1.5 text-[#94A3B8] hover:text-[#F4F1EA] cursor-pointer">
              <RotateCcw className="h-3.5 w-3.5" />
            </button>
            <button onClick={onOpenSetup} title="Menú" className="rounded-[2px] border border-[#2A2F3A] bg-[#1A1D23] px-2.5 py-1 text-[11px] font-medium text-[#F4F1EA] hover:border-[#94A3B8] cursor-pointer">
              Menú
            </button>
          </div>
        </div>

        {/* 5. Bottom Active Player Card (Marfil Piedra #F4F1EA when active) */}
        <div
          className={`px-4 py-3 transition-colors ${
            playerActive
              ? 'bg-[#F4F1EA] text-[#121417]'
              : 'bg-[#1A1D23] text-[#F4F1EA]'
          }`}
        >
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[2px] bg-[#121417] text-[#F4F1EA]">
              <ACEmblemIcon className="h-6 w-6" />
            </div>
            <div className="min-w-0 flex-1">
              <div className="truncate text-sm font-medium">{playerName}</div>
              <div className={`font-mono text-[11px] ${playerActive ? 'text-[#4A5568]' : 'text-[#94A3B8]'}`}>
                {FACTION_TAG[playerFaction]} · {playerSubtitle}
              </div>
            </div>
          </div>

          <div className="mt-2 flex items-center justify-between gap-2">
            <div className="font-mono text-[28px] leading-[36px] tabular-nums">
              {formatClock(playerClockMs)}
            </div>
            <div className="flex items-center gap-1">
              {capturedByWhite.slice(0, 6).map((pt, idx) => (
                <FactionPieceSVG key={idx} type={pt} color="b" faction={opponentFaction} className="h-4 w-4 opacity-85" />
              ))}
              {capturedByWhite.length > 0 && (
                <span className={`font-mono text-xs tabular-nums ${playerActive ? 'text-[#4A5568]' : 'text-[#94A3B8]'}`}>
                  ×{capturedByWhite.length}
                </span>
              )}
            </div>
          </div>

          <div className={`mt-1 font-mono text-[11px] uppercase tracking-wider ${playerActive ? 'text-[#121417]' : 'text-[#94A3B8]'}`}>
            {playerActive ? 'TU TURNO · BLANCAS' : 'ESPERANDO RIVAL · NEGRAS'}
          </div>
        </div>
      </aside>
      </div>
    </div>
  );
};
