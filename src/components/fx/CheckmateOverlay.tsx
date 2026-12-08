import { TOWER_FLOOR_COUNT } from '../../engine/campaign';
import React, { useEffect, useRef } from 'react';
import { motion } from 'framer-motion';
import { Clock, Film, RotateCcw, Sparkles, Swords, Trophy, ShieldAlert } from 'lucide-react';
import { soundEngine } from '../../audio/soundEngine';
import { triggerVictoryConfetti } from '../../services/externalMedia';
import { getFinisherSpec } from './CheckmateFinishersMatrix';
import type {
  CheckmateMeta,
  Color,
  FactionId,
  GameStats,
  GameStatus,
  PieceType,
} from '../../engine/types';
import { FactionPieceSVG } from '../pieces/FactionPieceSVG';

interface CampaignOverlayContext {
  floor: number;
  runMode?: 'campaign' | 'infinite';
  floorsClearedCount: number;
  relicsCount: number;
  totalBrilliants: number;
  totalKills: number;
  onContinueCampaign?: () => void;
  onNewCampaignRun?: () => void;
}

export interface StoryOverlayContext {
  missionId: number;
  chapterLevel: number;
  chapterTitle: string;
  epilogueText: string;
  nextUnlockedUnitName?: string;
  nextUnlockedRole?: PieceType;
  nextMissionAvailable: boolean;
  onNextMission?: () => void;
  onOpenStoryMap: () => void;
}

interface Props {
  status: GameStatus;
  winner: Color | null;
  faction: Exclude<FactionId, 'classic'>;
  stats: GameStats;
  turnCount: number;
  checkmateMeta?: CheckmateMeta | null;
  overpowered?: boolean;
  campaignContext?: CampaignOverlayContext | null;
  storyContext?: StoryOverlayContext | null;
  onRematch: () => void;
  onChangeFaction: () => void;
  onPlayHighlights?: () => void;
  onReplayCinematic?: () => void;
  onAnalyze?: () => void;
}

export const CheckmateOverlay: React.FC<Props> = ({
  status,
  winner,
  faction,
  stats,
  turnCount,
  checkmateMeta,
  overpowered = false,
  campaignContext = null,
  storyContext = null,
  onRematch,
  onChangeFaction,
  onPlayHighlights,
  onReplayCinematic,
  onAnalyze,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  const deliveringPiece: PieceType = checkmateMeta?.deliveringPiece ?? 'q';
  const skinFaction = checkmateMeta?.faction && checkmateMeta.faction !== 'classic'
    ? checkmateMeta.faction
    : faction;
  const isOp = checkmateMeta?.overpowered ?? overpowered;

  useEffect(() => {
    if (status === 'checkmate') {
      soundEngine.playStamp();
      if (winner === 'w') {
        triggerVictoryConfetti(skinFaction);
      }
    }
  }, [status, winner, skinFaction]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const resize = () => {
      canvas.width = window.innerWidth;
      canvas.height = window.innerHeight;
    };
    resize();
    window.addEventListener('resize', resize);

    const primary =
      winner === 'w'
        ? skinFaction === 'future'
          ? '#00f0ff'
          : skinFaction === 'medieval'
          ? '#f97316'
          : '#a855f7'
        : '#f43f5e';
    const secondary =
      skinFaction === 'future'
        ? '#fbbf24'
        : skinFaction === 'medieval'
        ? '#fef08a'
        : '#10b981';

    const count = isOp ? 130 : 68;
    const sparks = Array.from({ length: count }, (_, idx) => ({
      x: Math.random() * canvas.width,
      y: Math.random() * canvas.height,
      vx: (Math.random() - 0.5) * (isOp ? 3.2 : 1.6),
      vy: 0.7 + Math.random() * (isOp ? 3.5 : 2.1),
      size: 2 + Math.random() * (isOp ? 5 : 3.5),
      color: idx % 3 === 0 ? secondary : primary,
      alpha: 0.35 + Math.random() * 0.65,
      square: skinFaction === 'future',
    }));

    let frame = 0;
    let raf = 0;
    const draw = () => {
      frame += 1;
      ctx.clearRect(0, 0, canvas.width, canvas.height);

      const cx = canvas.width / 2;
      const cy = canvas.height / 2;

      // Faction-specific background spectacle
      if (skinFaction === 'future') {
        // Digital glitch scanlines
        ctx.save();
        ctx.fillStyle = 'rgba(0, 240, 255, 0.04)';
        for (let y = (frame * 2) % 24; y < canvas.height; y += 24) {
          ctx.fillRect(0, y, canvas.width, 2);
        }
        ctx.restore();
      } else if (skinFaction === 'medieval') {
        // Incandescent ground cracks
        ctx.save();
        ctx.strokeStyle = 'rgba(249, 115, 22, 0.25)';
        ctx.lineWidth = 2;
        for (let i = 0; i < 6; i++) {
          const ang = (i * Math.PI) / 3 + 0.3;
          ctx.beginPath();
          ctx.moveTo(cx, cy);
          ctx.lineTo(cx + Math.cos(ang) * 420, cy + Math.sin(ang) * 320);
          ctx.stroke();
        }
        ctx.restore();
      } else {
        // Alien dimensional rift
        ctx.save();
        const grad = ctx.createRadialGradient(cx, cy, 20, cx, cy, 380);
        grad.addColorStop(0, 'rgba(168, 85, 247, 0.25)');
        grad.addColorStop(0.5, 'rgba(16, 185, 129, 0.12)');
        grad.addColorStop(1, 'transparent');
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        ctx.restore();
      }

      // Piece-specific finisher line/flash in first 60 frames
      if (frame < 75) {
        ctx.save();
        const progress = frame / 75;
        ctx.globalAlpha = 1 - progress;
        if (deliveringPiece === 'b') {
          // Razor-sharp diagonal slash
          ctx.strokeStyle = primary;
          ctx.lineWidth = isOp ? 14 : 8;
          ctx.shadowColor = primary;
          ctx.shadowBlur = 24;
          ctx.beginPath();
          ctx.moveTo(0, canvas.height);
          ctx.lineTo(canvas.width, 0);
          ctx.stroke();
        } else if (deliveringPiece === 'r') {
          // Seismic vertical/horizontal cannon
          ctx.strokeStyle = primary;
          ctx.lineWidth = isOp ? 24 : 14;
          ctx.shadowColor = primary;
          ctx.shadowBlur = 28;
          ctx.beginPath();
          ctx.moveTo(cx, 0);
          ctx.lineTo(cx, canvas.height);
          ctx.stroke();
        } else if (deliveringPiece === 'p') {
          // David vs Goliath golden flash
          ctx.fillStyle = `rgba(251, 191, 36, ${0.38 * (1 - progress)})`;
          ctx.fillRect(0, 0, canvas.width, canvas.height);
        } else {
          // Radial blast / crater shockwave
          ctx.strokeStyle = primary;
          ctx.lineWidth = 4;
          ctx.beginPath();
          ctx.arc(cx, cy, progress * 420, 0, Math.PI * 2);
          ctx.stroke();
        }
        ctx.restore();
      }

      for (const s of sparks) {
        s.x += s.vx;
        s.y += s.vy;
        if (s.y > canvas.height) {
          s.y = -10;
          s.x = Math.random() * canvas.width;
        }
        ctx.save();
        ctx.globalAlpha = s.alpha;
        ctx.fillStyle = s.color;
        if (s.square) {
          ctx.fillRect(s.x - s.size / 2, s.y - s.size / 2, s.size, s.size);
        } else {
          ctx.beginPath();
          ctx.arc(s.x, s.y, s.size, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }
      raf = requestAnimationFrame(draw);
    };
    raf = requestAnimationFrame(draw);

    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', resize);
    };
  }, [skinFaction, winner, deliveringPiece, isOp]);

  const playerWon = winner === 'w';
  const isDraw = status === 'stalemate' || status === 'draw';
  const isTimeout = status === 'timeout';

  const avgAccuracy =
    stats.totalPlayerMoves > 0
      ? Math.round(stats.accuracySum / stats.totalPlayerMoves)
      : 100;

  const badgeText = isTimeout
    ? 'TIEMPO AGOTADO'
    : isDraw
    ? 'TABLAS'
    : skinFaction === 'future'
    ? 'CHECKMATE // TARGET ELIMINATED'
    : skinFaction === 'medieval'
    ? playerWon
      ? 'VICTORIA REAL'
      : 'CAÍDA DEL REINO'
    : 'ASIMILACIÓN COMPLETADA';

  const headline = status === 'resigned' ? 'Derrota por abandono' : isTimeout
    ? playerWon
      ? '¡Victoria por Tiempo!'
      : 'Derrota por Bandera'
    : isDraw
    ? status === 'draw'
      ? 'Tablas'
      : 'Tablas por Ahogado'
    : playerWon
    ? '¡Victoria de Facción!'
    : 'El Imperio Clásico Prevalece';

  // Piece-specific choreographed finisher animation
  const pieceAnim =
    deliveringPiece === 'n'
      ? { y: [0, -55, 0], scale: [1, 1.8, 1], rotate: [0, 360] }
      : deliveringPiece === 'q'
      ? { scale: [0.6, 1.45, 1], rotate: [0, 720] }
      : deliveringPiece === 'p'
      ? { scale: [0.7, 1.5, 1.1], y: [25, 0] }
      : { scale: [0.8, 1.25, 1] };

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={
        isOp
          ? { opacity: 1, x: [0, -8, 8, -5, 5, 0], y: [0, 4, -4, 2, 0] }
          : { opacity: 1 }
      }
      transition={{ duration: 0.55 }}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4"
    >
      <canvas ref={canvasRef} className="pointer-events-none fixed inset-0" />

      <motion.div
        initial={{ scale: 0.88, y: 24, opacity: 0 }}
        animate={{ scale: 1, y: 0, opacity: 1 }}
        transition={{ duration: 0.45, ease: 'easeOut' }}
        className={`relative z-10 w-full max-w-md rounded-md border p-6 shadow-2xl ${
          isOp
            ? 'border-[#b45309] bg-[#262421]'
            : 'border-[#3c3a37] bg-[#262421]'
        }`}
      >
        {/* Slammed Ink Stamp */}
        {!isDraw && (
          <motion.div
            initial={{ scale: 2.4, opacity: 0, rotate: -22 }}
            animate={{ scale: 1, opacity: 0.95, rotate: -12 }}
            transition={{ type: 'spring', stiffness: 450, damping: 22 }}
            className={`pointer-events-none absolute -top-4 -right-3 z-30 rounded-lg border-4 px-3 py-1 text-sm font-black uppercase tracking-widest shadow-xl ${
              playerWon
                ? 'border-emerald-400 bg-emerald-950/90 text-emerald-300'
                : 'border-rose-500 bg-rose-950/90 text-rose-300'
            }`}
          >
            {playerWon ? '¡VICTORIA!' : 'DERROTA'}
          </motion.div>
        )}
        <div className="flex flex-col items-center text-center">
          {/* Choreographed Finisher Piece */}
          {status === 'checkmate' && checkmateMeta ? (
            <motion.div
              animate={pieceAnim}
              transition={{ duration: deliveringPiece === 'p' ? 1.1 : 0.75, ease: 'easeOut' }}
              className="mb-3 h-16 w-16"
            >
              <FactionPieceSVG
                type={deliveringPiece}
                faction={checkmateMeta.faction}
                overpowered={isOp}
              />
            </motion.div>
          ) : (
            <div
              className={`mb-3 flex h-14 w-14 items-center justify-center rounded-xl border ${
                playerWon
                  ? 'border-[#81b64c]/60 bg-[#364427] text-[#a3d160]'
                  : isDraw
                  ? 'border-[#524f49] bg-[#33312d] text-[#c3c0ba]'
                  : 'border-rose-500/50 bg-rose-500/15 text-rose-400'
              }`}
            >
              {isTimeout ? (
                <Clock className="h-7 w-7" />
              ) : playerWon ? (
                <Trophy className="h-7 w-7" />
              ) : isDraw ? (
                <Swords className="h-7 w-7" />
              ) : (
                <ShieldAlert className="h-7 w-7" />
              )}
            </div>
          )}

          <p
            className={`text-[11px] font-bold uppercase tracking-[0.22em] ${
              skinFaction === 'future'
                ? 'text-cyan-300'
                : skinFaction === 'medieval'
                ? 'text-amber-300'
                : 'text-purple-300'
            }`}
          >
            {badgeText}
          </p>

          {status === 'checkmate' ? (
            <motion.div
              initial={{ scale: 0.75, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={{ type: 'spring', stiffness: 360, damping: 20 }}
              className="relative mt-1.5 flex items-center justify-center px-8 py-2"
            >
              <svg
                viewBox="0 0 260 56"
                className="pointer-events-none absolute inset-0 h-full w-full"
                preserveAspectRatio="none"
              >
                <path
                  d="M12,12 C60,4 195,6 248,14 L254,40 C190,50 65,48 6,42 Z"
                  fill="#0f0e0d"
                  stroke="#3c3a37"
                  strokeWidth="2"
                />
              </svg>
              <span className="relative z-10 text-3xl font-black tracking-tight text-white">
                Check Mate
              </span>
            </motion.div>
          ) : (
            <h2 className="mt-1 text-2xl font-black tracking-tight text-white">{headline}</h2>
          )}

          <div className="mt-2 inline-flex items-center gap-2 rounded-full border border-[#3c3a37] bg-[#1e1d1a] px-3 py-0.5 text-xs font-extrabold tabular-nums">
            <span className={playerWon ? 'text-[#a3d160]' : isDraw ? 'text-[#dad8d6]' : 'text-rose-400'}>
              {playerWon ? '+18 ELO' : isDraw ? '+0 ELO' : '-12 ELO'}
            </span>
            <span className="text-[#5c5954]">·</span>
            <span className="text-[#989590]">{headline}</span>
          </div>
          {status === 'checkmate' && (
            <div className="mt-2 flex flex-col items-center gap-2">
              <div className="text-[11px] font-bold uppercase tracking-[0.16em] text-amber-300">
                {getFinisherSpec(skinFaction, deliveringPiece).title} ·{' '}
                <span className="text-slate-400">
                  {getFinisherSpec(skinFaction, deliveringPiece).subtitle}
                </span>
              </div>
              {onReplayCinematic && (
                <button
                  type="button"
                  onClick={onReplayCinematic}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-amber-400/40 bg-amber-500/15 px-3 py-1.5 text-[11px] font-bold uppercase tracking-wider text-amber-200 transition hover:bg-amber-500/25 cursor-pointer"
                >
                  <Film className="h-3.5 w-3.5" /> Repetir Cinemática de Jaque Mate
                </button>
              )}
            </div>
          )}
        </div>

        <div className="mt-5 grid grid-cols-2 gap-2.5 sm:grid-cols-4">
          <div className="rounded-md border border-[#3c3a37] bg-[#1e1d1a] p-2.5 text-center">
            <div className="text-[11px] text-[#989590]">Precisión</div>
            <div className="mt-0.5 text-lg font-bold tabular-nums text-[#a3d160]">{avgAccuracy}%</div>
          </div>
          <div className="rounded-md border border-[#3c3a37] bg-[#1e1d1a] p-2.5 text-center">
            <div className="flex items-center justify-center gap-1 text-[11px] text-[#989590]">
              <Sparkles className="h-3 w-3 text-[#1baca6]" /> Brillantes
            </div>
            <div className="mt-0.5 text-lg font-bold tabular-nums text-[#1baca6]">
              {stats.brilliantMoves}
            </div>
          </div>
          <div className="rounded-md border border-[#3c3a37] bg-[#1e1d1a] p-2.5 text-center">
            <div className="text-[11px] text-[#989590]">Poderes / Bajas</div>
            <div className="mt-0.5 text-lg font-bold tabular-nums text-amber-300">
              {stats.abilitiesUsed} / {stats.abilityKills}
            </div>
          </div>
          <div className="rounded-md border border-[#3c3a37] bg-[#1e1d1a] p-2.5 text-center">
            <div className="text-[11px] text-[#989590]">Turnos</div>
            <div className="mt-0.5 text-lg font-bold tabular-nums text-[#dad8d6]">{turnCount}</div>
          </div>
        </div>

        {campaignContext && !playerWon && (
          <div className="mt-4 rounded-xl border border-rose-500/30 bg-rose-950/30 p-3.5 text-center">
            <p className="text-[11px] font-black uppercase tracking-[0.18em] text-rose-300">
              INCURSIÓN TERMINADA EN PISO {campaignContext.floor} / {TOWER_FLOOR_COUNT}
            </p>
            <div className="mt-2 grid grid-cols-4 gap-2 text-xs">
              <div>
                <div className="text-[10px] text-slate-400">Pisos</div>
                <div className="font-bold text-white">{campaignContext.floorsClearedCount}</div>
              </div>
              <div>
                <div className="text-[10px] text-slate-400">Reliquias</div>
                <div className="font-bold text-cyan-300">{campaignContext.relicsCount}</div>
              </div>
              <div>
                <div className="text-[10px] text-slate-400">Brillantes</div>
                <div className="font-bold text-emerald-300">{campaignContext.totalBrilliants}</div>
              </div>
              <div>
                <div className="text-[10px] text-slate-400">Bajas</div>
                <div className="font-bold text-amber-300">{campaignContext.totalKills}</div>
              </div>
            </div>
          </div>
        )}

        {campaignContext && playerWon && campaignContext.runMode !== 'infinite' && campaignContext.floor === TOWER_FLOOR_COUNT && (
          <div className="mt-4 rounded-xl border border-amber-400/40 bg-amber-500/15 p-3.5 text-center">
            <p className="text-xs font-black uppercase tracking-[0.2em] text-amber-300">
              CAMPAÑA COMPLETADA: HAS CONQUISTADO LA TORRE
            </p>
            <p className="mt-1 text-xs text-slate-200">
              Pisos: {campaignContext.floorsClearedCount}/{TOWER_FLOOR_COUNT} · Reliquias: {campaignContext.relicsCount} · Brillantes: {campaignContext.totalBrilliants} · Bajas: {campaignContext.totalKills}
            </p>
          </div>
        )}

        {storyContext && (
          <div className="mt-4 rounded-xl border border-sky-400/30 bg-sky-950/30 p-3.5 text-left">
            <div className="flex items-center justify-between gap-2 text-[10px] font-black uppercase tracking-[0.18em] text-sky-300">
              <span>{storyContext.chapterTitle} · Episodio {storyContext.chapterLevel}/6</span>
              <span className="tabular-nums">
                {playerWon ? storyContext.chapterLevel : Math.max(0, storyContext.chapterLevel - 1)} / 6
              </span>
            </div>
            <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-slate-900">
              <motion.div
                initial={{ width: 0 }}
                animate={{
                  width: `${
                    ((playerWon ? storyContext.chapterLevel : Math.max(0, storyContext.chapterLevel - 1)) /
                      6) *
                    100
                  }%`,
                }}
                transition={{ duration: 0.7, ease: 'easeOut' }}
                className="h-full bg-gradient-to-r from-sky-400 to-emerald-400"
              />
            </div>
            <p className="mt-2 text-xs italic leading-relaxed text-slate-200">
              "{storyContext.epilogueText}"
            </p>
            {playerWon && storyContext.nextUnlockedRole && storyContext.nextUnlockedUnitName && (
              <div className="mt-2.5 flex items-center gap-2.5 rounded-lg border border-white/10 bg-black/35 px-2.5 py-2">
                <div className="h-8 w-8 shrink-0">
                  <FactionPieceSVG type={storyContext.nextUnlockedRole} faction={faction} color="w" />
                </div>
                <div className="text-[11px] text-slate-300">
                  <div className="text-[9px] font-black uppercase tracking-wider text-emerald-300">
                    Próximo Desbloqueo
                  </div>
                  <div className="font-bold text-white">{storyContext.nextUnlockedUnitName}</div>
                </div>
              </div>
            )}
          </div>
        )}

        <div className="mt-5 flex flex-col gap-2">
          {storyContext && (
            <div className="flex flex-col gap-2 sm:flex-row">
              {playerWon && storyContext.nextMissionAvailable && storyContext.onNextMission && (
                <button
                  onClick={storyContext.onNextMission}
                  className="flex flex-1 items-center justify-center gap-2 rounded-md bg-[#81b64c] border-b-[3px] border-[#45753c] px-4 py-2.5 text-sm font-extrabold text-white transition hover:bg-[#a3d160] cursor-pointer"
                >
                  Siguiente Misión
                </button>
              )}
              <button
                onClick={storyContext.onOpenStoryMap}
                className="flex flex-1 items-center justify-center gap-2 rounded-md border border-sky-400/40 bg-sky-500/15 px-4 py-2.5 text-sm font-bold text-sky-200 transition hover:bg-sky-500/25 cursor-pointer"
              >
                Mapa de Campaña
              </button>
            </div>
          )}
          {onPlayHighlights && (
            <button
              onClick={onPlayHighlights}
              className="flex w-full items-center justify-center gap-2 rounded-md border border-[#3c3a37] bg-[#1e1d1a] px-4 py-2 text-xs font-extrabold uppercase tracking-wider text-[#dad8d6] transition hover:bg-[#363430] cursor-pointer"
            >
              <Film className="h-4 w-4 text-[#a3d160]" /> Ver Highlights (Brillantes y Mate)
            </button>
          )}
          <div className="flex flex-col gap-2 sm:flex-row">
            {campaignContext ? (
              playerWon && (campaignContext.runMode === 'infinite' || campaignContext.floor < TOWER_FLOOR_COUNT) && campaignContext.onContinueCampaign ? (
                <button
                  onClick={campaignContext.onContinueCampaign}
                  className="flex flex-1 items-center justify-center gap-2 rounded-md bg-amber-500 border-b-[3px] border-amber-700 px-4 py-2.5 text-sm font-black uppercase tracking-wider text-slate-950 transition hover:bg-amber-400 cursor-pointer"
                >
                  {campaignContext.runMode === 'infinite' && campaignContext.floor === TOWER_FLOOR_COUNT ? 'Elegir Perk y Seguir en Infinito' : 'Elegir Reliquia y Continuar'}
                </button>
              ) : (
                <button
                  onClick={campaignContext.onNewCampaignRun ?? onChangeFaction}
                  className="flex flex-1 items-center justify-center gap-2 rounded-md bg-amber-500 border-b-[3px] border-amber-700 px-4 py-2.5 text-sm font-black uppercase tracking-wider text-slate-950 transition hover:bg-amber-400 cursor-pointer"
                >
                  <RotateCcw className="h-4 w-4" /> Iniciar Nueva Incursión
                </button>
              )
            ) : (
              <button
                onClick={onRematch}
                className="flex flex-1 items-center justify-center gap-2 rounded-md bg-[#81b64c] border-b-[3px] border-[#45753c] px-4 py-2.5 text-sm font-extrabold text-[#111b0d] transition hover:bg-[#a3d160] cursor-pointer"
              >
                <RotateCcw className="h-4 w-4" /> Revancha
              </button>
            )}
            {onAnalyze && (
              <button
                onClick={onAnalyze}
                className="flex flex-1 items-center justify-center gap-2 rounded-md border border-[#3c3a37] bg-[#1e1d1a] px-4 py-2.5 text-sm font-bold text-[#a3d160] transition hover:bg-[#363430] cursor-pointer"
              >
                Análisis
              </button>
            )}
            <button
              onClick={onChangeFaction}
              className="flex flex-1 items-center justify-center gap-2 rounded-md border border-[#3c3a37] bg-[#363430] px-4 py-2.5 text-sm font-bold text-[#dad8d6] transition hover:bg-[#43413c] cursor-pointer"
            >
              {campaignContext ? 'Lobby' : 'Nueva Partida'}
            </button>
          </div>
        </div>
      </motion.div>
    </motion.div>
  );
};
