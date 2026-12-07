import React, { useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { AlertTriangle, Flame, Shield, Snowflake, Square } from 'lucide-react';
import { ABILITIES, BOARD_THEMES } from '../engine/factions';
import type {
  Board,
  BoardThemeId,
  Coord,
  GameState,
  LegalMove,
  PendingLaser,
  Piece,
} from '../engine/types';
import { BoardVFXCanvas } from './fx/BoardVFXCanvas';
import { CinematicEffectsLayer } from './fx/CinematicEffectsLayer';
import { BiohazardCoreIcon, BrilliantStarIcon, OverpoweredSurgeIcon } from './icons/CustomIcons';
import { MoveClassificationBadge } from './icons/MoveClassificationBadges';
import { FactionPieceSVG } from './pieces/FactionPieceSVG';

interface Props {
  gameState: GameState;
  displayBoard: Board;
  boardTheme: BoardThemeId;
  flipped?: boolean;
  showCoordinates?: boolean;
  showComicPops?: boolean;
  enableScreenShake?: boolean;
  animationSpeed?: 'normal' | 'fast';
  pieceStyle2D?: 'faction_svg' | 'staunton_svg';
  colorblindMode?: boolean;
  isViewingHistory: boolean;
  selectedSquare: Coord | null;
  legalMoves: LegalMove[];
  abilityTargets: Coord[];
  mindControlPawn: Coord | null;
  mindControlDests: Coord[];
  brilliantSquare: Coord | null;
  brilliantEdit: { id: string; square: Coord } | null;
  abilityBadgeSq: { square: Coord; kind: 'ability' | 'overpowered' } | null;
  comicPop: { id: string; square: Coord; text: string; color: string } | null;
  shakeTrigger: number;
  premove?: { from: Coord; to: Coord } | null;
  premoveSource?: Coord | null;
  pinFeedback: { squares: Coord[]; id: number } | null;
  onSquareClick: (coord: Coord) => void;
  onPieceDrop: (from: Coord, to: Coord) => void;
}

const FILES = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'];
const RANKS = ['8', '7', '6', '5', '4', '3', '2', '1'];

function getThreatenedSquares(board: Board, lasers: PendingLaser[]): Set<string> {
  const threatened = new Set<string>();
  for (const laser of lasers) {
    for (const sq of laser.lineSquares) {
      const occ = board[sq.row]?.[sq.col];
      if (occ) {
        if (occ.color === 'b' && occ.type !== 'k') {
          threatened.add(`${sq.row},${sq.col}`);
        }
        break;
      }
    }
  }
  return threatened;
}

interface DragState {
  from: Coord;
  piece: Piece;
  startX: number;
  startY: number;
  x: number;
  y: number;
  active: boolean;
  hoverSquare: Coord | null;
}

interface AnalysisArrow {
  from: Coord;
  to: Coord;
}

export const ChessBoard: React.FC<Props> = ({
  gameState,
  displayBoard,
  boardTheme,
  flipped = false,
  showCoordinates = true,
  showComicPops = true,
  enableScreenShake = true,
  animationSpeed = 'normal',
  pieceStyle2D = 'faction_svg',
  colorblindMode = false,
  isViewingHistory,
  selectedSquare,
  legalMoves,
  abilityTargets,
  mindControlPawn,
  mindControlDests,
  brilliantSquare,
  brilliantEdit,
  abilityBadgeSq,
  comicPop,
  shakeTrigger,
  premove,
  premoveSource,
  pinFeedback,
  onSquareClick,
  onPieceDrop,
}) => {
  const { status, turn, lastMove, lastEvent, sporeEggs, hazards, pendingLasers, gameMode, checkmateMeta } = gameState;
  const isOp = gameMode === 'overpowered';
  const theme = BOARD_THEMES[boardTheme];
  const gridRef = useRef<HTMLDivElement | null>(null);
  const suppressClickRef = useRef(false);

  const [drag, setDrag] = useState<DragState | null>(null);
  const [rightDragFrom, setRightDragFrom] = useState<Coord | null>(null);
  const [arrows, setArrows] = useState<AnalysisArrow[]>([]);

  const isSame = (a: Coord | null, r: number, c: number) =>
    a !== null && a.row === r && a.col === c;

  const coordFromPointer = (clientX: number, clientY: number): Coord | null => {
    const el = gridRef.current;
    if (!el) return null;
    const rect = el.getBoundingClientRect();
    const vCol = Math.floor(((clientX - rect.left) / rect.width) * 8);
    const vRow = Math.floor(((clientY - rect.top) / rect.height) * 8);
    if (vRow < 0 || vRow > 7 || vCol < 0 || vCol > 7) return null;
    return {
      row: flipped ? 7 - vRow : vRow,
      col: flipped ? 7 - vCol : vCol,
    };
  };

  const handlePointerDown = (e: React.PointerEvent, coord: Coord, piece: Piece | null) => {
    if (e.button === 2) {
      e.preventDefault();
      setRightDragFrom(coord);
      return;
    }
    if (e.button !== 0) return;

    // Clear analysis arrows on left click
    if (arrows.length > 0) setArrows([]);

    if (
      !isViewingHistory &&
      piece &&
      piece.color === 'w' &&
      abilityTargets.length === 0 &&
      mindControlDests.length === 0
    ) {
      if (!selectedSquare || selectedSquare.row !== coord.row || selectedSquare.col !== coord.col) {
        onSquareClick(coord);
      }
      setDrag({
        from: coord,
        piece,
        startX: e.clientX,
        startY: e.clientY,
        x: e.clientX,
        y: e.clientY,
        active: false,
        hoverSquare: coord,
      });
    }
  };

  const handlePointerMove = (e: React.PointerEvent) => {
    if (!drag) return;
    const dist = Math.hypot(e.clientX - drag.startX, e.clientY - drag.startY);
    const active = drag.active || dist > 5;
    const hoverSquare = coordFromPointer(e.clientX, e.clientY);
    setDrag({
      ...drag,
      x: e.clientX,
      y: e.clientY,
      active,
      hoverSquare,
    });
  };

  const handlePointerUp = (e: React.PointerEvent) => {
    if (e.button === 2 && rightDragFrom) {
      const to = coordFromPointer(e.clientX, e.clientY);
      if (to && (to.row !== rightDragFrom.row || to.col !== rightDragFrom.col)) {
        setArrows((prev) => {
          const exists = prev.some(
            (a) =>
              a.from.row === rightDragFrom.row &&
              a.from.col === rightDragFrom.col &&
              a.to.row === to.row &&
              a.to.col === to.col
          );
          if (exists) {
            return prev.filter(
              (a) =>
                !(
                  a.from.row === rightDragFrom.row &&
                  a.from.col === rightDragFrom.col &&
                  a.to.row === to.row &&
                  a.to.col === to.col
                )
            );
          }
          return [...prev, { from: rightDragFrom, to }];
        });
      }
      setRightDragFrom(null);
      return;
    }

    if (!drag) return;
    if (drag.active) {
      suppressClickRef.current = true;
      const target = coordFromPointer(e.clientX, e.clientY);
      if (target && (target.row !== drag.from.row || target.col !== drag.from.col)) {
        onPieceDrop(drag.from, target);
      }
    }
    setDrag(null);
  };

  const laserLineSet = new Set<string>();
  if (!isViewingHistory) {
    for (const laser of pendingLasers) {
      for (const sq of laser.lineSquares) {
        laserLineSet.add(`${sq.row},${sq.col}`);
      }
    }
  }
  const threatenedByLaser = !isViewingHistory
    ? getThreatenedSquares(displayBoard, pendingLasers)
    : new Set<string>();

  const cellSizePx = gridRef.current ? gridRef.current.clientWidth / 8 : 70;
  const isMateCinematic = !isViewingHistory && status === 'checkmate' && Boolean(checkmateMeta);
  const focusSquare = brilliantEdit?.square ?? (isMateCinematic ? checkmateMeta?.defeatedKingSquare : lastMove?.to ?? null);
  const zoomOrigin = focusSquare
    ? `${(((flipped ? 7 - focusSquare.col : focusSquare.col) + 0.5) / 8) * 100}% ${
        (((flipped ? 7 - focusSquare.row : focusSquare.row) + 0.5) / 8) * 100
      }%`
    : '50% 50%';

  return (
    <motion.div
      key={brilliantEdit ? brilliantEdit.id : isMateCinematic ? 'mate_cam' : `${shakeTrigger}-${lastMove?.to.row ?? 'x'}-${lastMove?.to.col ?? 'x'}`}
      style={{ transformOrigin: zoomOrigin }}
      animate={
        brilliantEdit
          ? {
              scale: [1, 1.15, 1.15, 1.14, 1],
              rotate: [0, -1.4, 1.1, -0.4, 0],
              x: enableScreenShake ? [0, 0, -8, 8, -6, 6, -3, 3, -1, 0] : 0,
              y: enableScreenShake ? [0, 0, 5, -5, 3, -3, 2, -2, 0, 0] : 0,
            }
          : isMateCinematic
          ? {
              scale: [1, 1.16, 1.16, 1],
              rotate: [0, 1.2, -0.8, 0],
              x: enableScreenShake ? [0, 0, -8, 8, -5, 5, -2, 0] : 0,
              y: enableScreenShake ? [0, 0, 4, -4, 2, -2, 0, 0] : 0,
            }
          : enableScreenShake && shakeTrigger > 0
          ? {
              scale: [1, 1.10, 1],
              rotate: [0, -1.2, 0],
              x: [0, -6, 6, -3, 3, 0],
              y: [0, 3, -3, 2, -2, 0],
            }
          : status === 'check' && !isViewingHistory
          ? { scale: [1, 1.09, 1], rotate: [0, 1.1, 0] }
          : { scale: 1, rotate: 0, x: 0, y: 0 }
      }
      transition={
        brilliantEdit
          ? { duration: 1.3, times: [0, 0.19, 0.25, 0.69, 1], ease: 'easeInOut' }
          : isMateCinematic
          ? { duration: 2.05, times: [0, 0.2, 0.86, 1], ease: 'easeInOut' }
          : { duration: 0.28 }
      }
      onContextMenu={(e) => e.preventDefault()}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerCancel={() => setDrag(null)}
      onPointerLeave={() => {
        if (drag && !drag.active) setDrag(null);
      }}
      className={`relative aspect-square w-full select-none rounded-2xl border border-white/15 bg-gradient-to-b from-[#172030] to-[#0b1019] p-2 sm:p-2.5 shadow-[0_24px_60px_rgba(0,0,0,0.72),inset_0_1px_0_rgba(255,255,255,0.14)] touch-none ${
        isOp ? 'ring-2 ring-amber-400/75' : ''
      }`}
    >
      <div className="relative h-full w-full overflow-hidden rounded-lg ring-1 ring-black/70">
      {/* Check Vignette */}
      {!isViewingHistory && status === 'check' && (
        <div
          className={`pointer-events-none absolute inset-0 z-20 transition-opacity duration-300 ${
            turn === 'w'
              ? 'shadow-[inset_0_0_55px_rgba(239,68,68,0.65)]'
              : 'shadow-[inset_0_0_55px_rgba(34,211,238,0.55)]'
          }`}
        />
      )}

      {/* Brilliant "Chess Edit" Spotlight Vignette & Radial !! Cut-In */}
      {brilliantEdit && (
        <>
          <div
            className="pointer-events-none absolute inset-0 z-20"
            style={{
              background: `radial-gradient(circle at ${zoomOrigin}, transparent 12%, rgba(0, 0, 0, 0.56) 45%)`,
            }}
          />
          <motion.div
            initial={{ scale: 0.4, opacity: 0.95 }}
            animate={{ scale: 2.2, opacity: 0 }}
            transition={{ duration: 0.65, ease: 'easeOut' }}
            style={{ left: zoomOrigin, top: zoomOrigin }}
            className="pointer-events-none absolute z-20 h-20 w-20 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-cyan-300 shadow-[0_0_28px_#22d3ee]"
          />
        </>
      )}

      {/* Subtle Matte Board Sheen */}
      <div
        className="pointer-events-none absolute inset-0 z-10 opacity-[0.04]"
        style={{
          backgroundImage:
            'linear-gradient(135deg, rgba(255,255,255,0.6) 0%, transparent 50%, rgba(0,0,0,0.6) 100%)',
        }}
      />

      <div ref={gridRef} className="relative grid h-full w-full grid-cols-8 grid-rows-8">
        {Array.from({ length: 8 }, (_, vr) =>
          Array.from({ length: 8 }, (_, vc) => {
            const r = flipped ? 7 - vr : vr;
            const c = flipped ? 7 - vc : vc;
            const piece = displayBoard[r][c];
            const isDark = (r + c) % 2 === 1;
            const baseBg = isDark ? theme.dark : theme.light;
            const coordColor = isDark ? theme.light : theme.dark;

            const selected =
              !isViewingHistory &&
              (isSame(selectedSquare, r, c) || isSame(mindControlPawn, r, c));
            const isLastMoveSq =
              !isViewingHistory &&
              (isSame(lastMove?.from ?? null, r, c) || isSame(lastMove?.to ?? null, r, c));
            const legalMove = !isViewingHistory
              ? legalMoves.find((m) => m.to.row === r && m.to.col === c)
              : undefined;
            const isAbilityTarget =
              !isViewingHistory && abilityTargets.some((t) => t.row === r && t.col === c);
            const isMindDest =
              !isViewingHistory && mindControlDests.some((t) => t.row === r && t.col === c);
            const isKingInCheckSq =
              !isViewingHistory &&
              status === 'check' &&
              piece?.type === 'k' &&
              piece.color === turn;
            const egg = !isViewingHistory
              ? sporeEggs.find((e) => e.row === r && e.col === c)
              : undefined;
            const hazard = !isViewingHistory
              ? hazards.find((h) => h.row === r && h.col === c)
              : undefined;
            const isBrilliant = !isViewingHistory && isSame(brilliantSquare, r, c);
            const inLaserLine = laserLineSet.has(`${r},${c}`);
            const isLaserThreatened = threatenedByLaser.has(`${r},${c}`);
            const isBeingDragged = drag?.active && isSame(drag.from, r, c);
            const isDragHovered =
              drag?.active && isSame(drag.hoverSquare, r, c) && Boolean(legalMove);

            return (
              <div
                key={`${r}-${c}`}
                onPointerDown={(e) => handlePointerDown(e, { row: r, col: c }, piece)}
                onClick={() => {
                  if (suppressClickRef.current) {
                    suppressClickRef.current = false;
                    return;
                  }
                  onSquareClick({ row: r, col: c });
                }}
                data-square={`${FILES[c]}${RANKS[r]}`}
                style={{ backgroundColor: baseBg }}
                className="relative flex items-center justify-center cursor-pointer"
              >
                {(isSame(premove?.from ?? premoveSource ?? null, r, c) || isSame(premove?.to ?? null, r, c)) && (
                  <div className="pointer-events-none absolute inset-0 ring-2 ring-inset ring-sky-300 bg-sky-400/20" />
                )}

                {(selected || isLastMoveSq) && (
                  <div
                    className="pointer-events-none absolute inset-0"
                    style={{
                      backgroundColor: selected
                        ? 'rgba(56, 189, 248, 0.38)'
                        : theme.highlight,
                      boxShadow: selected
                        ? 'inset 0 0 0 2px rgba(56, 189, 248, 0.75)'
                        : undefined,
                    }}
                  />
                )}

                {pinFeedback?.squares.some((square) => isSame(square, r, c)) && (
                  <motion.div
                    className="pointer-events-none absolute inset-0 z-20 ring-2 ring-inset ring-[#ef4444]"
                    key={pinFeedback.id}
                    initial={{ opacity: 0.8 }}
                    animate={{ opacity: 0 }}
                    transition={{ duration: 0.6 }}
                  />
                )}

                {isDragHovered && (
                  <div className="pointer-events-none absolute inset-0 ring-4 ring-inset ring-white/55" />
                )}

                {isKingInCheckSq && (
                  <div
                    className="pointer-events-none absolute inset-0"
                    style={{
                      background:
                        'radial-gradient(circle, rgba(239,68,68,0.85) 0%, rgba(239,68,68,0) 75%)',
                    }}
                  />
                )}

                {inLaserLine && (
                  <div className="pointer-events-none absolute inset-0 z-10 bg-gradient-to-br from-rose-500/35 via-cyan-400/25 to-rose-500/35 ring-1 ring-inset ring-rose-400/70 animate-pulse" />
                )}

                {showCoordinates && vc === 0 && (
                  <span
                    style={{ color: coordColor }}
                    className="pointer-events-none absolute top-0.5 left-1 z-10 text-[10px] font-bold leading-none select-none"
                  >
                    {RANKS[r]}
                  </span>
                )}
                {showCoordinates && vr === 7 && (
                  <span
                    style={{ color: coordColor }}
                    className="pointer-events-none absolute bottom-0.5 left-1 z-10 text-[10px] font-bold leading-none select-none"
                  >
                    {FILES[c]}
                  </span>
                )}

                {hazard && (
                  <div
                    title={
                      hazard.kind === 'energy_wall'
                        ? `Muro de Energía (${hazard.turnsRemaining}t)`
                        : hazard.kind === 'fire'
                        ? `Llamas (${hazard.turnsRemaining}t)`
                        : `Charco Ácido (${hazard.turnsRemaining}t)`
                    }
                    className={`pointer-events-none absolute inset-1 z-10 flex items-center justify-center rounded-md ${
                      hazard.kind === 'energy_wall'
                        ? 'border-2 border-cyan-400 bg-cyan-500/35 text-cyan-200'
                        : hazard.kind === 'fire'
                        ? 'border-2 border-orange-500 bg-orange-600/40 text-amber-200 animate-pulse'
                        : 'rounded-full border border-lime-400 bg-lime-500/35 text-lime-200'
                    }`}
                  >
                    {hazard.kind === 'energy_wall' ? (
                      <Square className="h-5 w-5" />
                    ) : hazard.kind === 'fire' ? (
                      <Flame className="h-5 w-5" />
                    ) : (
                      <BiohazardCoreIcon className="h-3.5 w-3.5" />
                    )}
                  </div>
                )}

                {egg && !piece && (
                  <div
                    title={`Huevo de Esporas: eclosiona en ${egg.turnsRemaining} turno(s)`}
                    className="relative z-10 flex h-7 w-7 items-center justify-center rounded-full border-2 border-emerald-400 bg-purple-900/85 shadow-md animate-pulse"
                  >
                    <span className="text-[10px] font-extrabold text-emerald-300">
                      {egg.turnsRemaining}
                    </span>
                  </div>
                )}

                {legalMove && !isAbilityTarget && !isMindDest && (
                  <div className="pointer-events-none absolute inset-0 z-20 flex items-center justify-center">
                    {piece ? (
                      <div
                        className={`h-[86%] w-[86%] border-[4px] border-rose-500/75 shadow-[0_0_12px_rgba(244,63,94,0.35)] ${
                          colorblindMode ? 'rounded-md rotate-45 scale-90' : 'rounded-full'
                        }`}
                      />
                    ) : legalMove.isChronoStep ? (
                      <div className="h-[30%] w-[30%] rounded-full bg-cyan-400/75 ring-2 ring-white/70" />
                    ) : (
                      <div
                        className={`h-[26%] w-[26%] bg-slate-950/32 shadow-inner ${
                          colorblindMode ? 'rotate-45 rounded-xs border border-sky-400 bg-sky-400/50' : 'rounded-full'
                        }`}
                      />
                    )}
                  </div>
                )}

                {(isAbilityTarget || isMindDest) && (
                  <div className="pointer-events-none absolute inset-1 z-20 rounded-md border-2 border-cyan-300 bg-cyan-400/25 shadow-[inset_0_0_10px_rgba(34,211,238,0.5)] animate-pulse" />
                )}

                {piece && (
                  <motion.div
                    layoutId={isViewingHistory ? undefined : piece.id}
                    animate={
                      isKingInCheckSq
                        ? { x: [0, -2, 2, -1.5, 1.5, 0] }
                        : { x: 0 }
                    }
                    transition={
                      isKingInCheckSq
                        ? { repeat: Infinity, duration: 0.42, ease: 'easeInOut' }
                        : {
                            type: 'tween',
                            duration: animationSpeed === 'fast' ? 0.16 : 0.38,
                            ease: [0.22, 1, 0.36, 1],
                          }
                    }
                    className={`relative z-10 h-[88%] w-[88%] ${
                      isBeingDragged ? 'opacity-25' : ''
                    }`}
                  >
                    <FactionPieceSVG
                      type={piece.type}
                      faction={piece.faction}
                      color={piece.color}
                      pieceStyle={pieceStyle2D}
                      readyGlow={
                        piece.color === 'w' &&
                        Boolean(piece.abilityId) &&
                        piece.cooldown === 0
                      }
                      overpowered={isOp}
                    />

                    {piece.frozenTurns !== undefined && piece.frozenTurns > 0 && (
                      <div className="pointer-events-none absolute inset-0 flex items-center justify-center rounded-full bg-cyan-400/35 ring-2 ring-cyan-300">
                        <Snowflake className="h-4 w-4 text-white drop-shadow" />
                      </div>
                    )}

                    {piece.shieldCharges !== undefined && piece.shieldCharges > 0 && (
                      <>
                        <div className="pointer-events-none absolute -inset-0.5 rounded-full border-2 border-cyan-400/80 bg-cyan-400/15 shadow-[0_0_10px_rgba(6,182,212,0.5)]" />
                        <div className="absolute -bottom-0.5 -left-0.5 rounded-full bg-cyan-500 px-1 text-[8px] font-black text-slate-950 shadow flex items-center gap-0.5">
                          <Shield className="h-2.5 w-2.5" />
                          {piece.shieldCharges}
                        </div>
                      </>
                    )}

                    {piece.blessedTurns !== undefined && piece.blessedTurns > 0 && (
                      <div className="pointer-events-none absolute -inset-0.5 rounded-full border-2 border-cyan-300/90 bg-cyan-400/15 shadow-[0_0_12px_rgba(34,211,238,0.85)]" />
                    )}

                  </motion.div>
                )}

                {/* Minimalist Cooldown Badge or Ready Faction Pip (no "¡LISTO!" stickers) */}
                {piece &&
                  !isViewingHistory &&
                  piece.color === 'w' &&
                  piece.abilityId &&
                  ABILITIES[piece.abilityId]?.kind === 'active' &&
                  (piece.usesRemaining === undefined || piece.usesRemaining > 0) && (
                    piece.cooldown > 0 ? (
                      <div className="pointer-events-none absolute bottom-1 right-1 z-20 flex h-4 w-4 items-center justify-center rounded-full border border-amber-400/80 bg-[#090d16]/90 font-mono text-[9px] font-bold tabular-nums text-amber-300 shadow">
                        {piece.cooldown}
                      </div>
                    ) : (
                      <div
                        className={`pointer-events-none absolute bottom-1 right-1 z-20 h-2 w-2 rounded-full ring-1 ring-[#090d16] shadow ${
                          piece.faction === 'future'
                            ? 'bg-sky-400'
                            : piece.faction === 'medieval'
                            ? 'bg-amber-400'
                            : 'bg-emerald-400'
                        }`}
                      />
                    )
                  )}

                {/* Crisp elastic comic pop-up on target square */}
                {showComicPops && comicPop && isSame(comicPop.square, r, c) && (
                  <motion.div
                    key={comicPop.id}
                    initial={{ scale: 0.4, y: 8, opacity: 0 }}
                    animate={{ scale: [0.4, 1.15, 1], y: [8, -14, -22], opacity: [0, 1, 1, 0] }}
                    transition={{ duration: 1.1, ease: 'easeOut' }}
                    style={{ color: comicPop.color }}
                    className="tactical-comic-pop pointer-events-none absolute -top-3 z-40 whitespace-nowrap text-xs sm:text-sm"
                  >
                    {comicPop.text}
                  </motion.div>
                )}

                {isLaserThreatened && (
                  <div
                    title="Objetivo del Láser Orbital"
                    className="pointer-events-none absolute top-0.5 right-0.5 z-30 flex items-center justify-center rounded-full bg-rose-600 p-0.5 text-white shadow-lg animate-bounce"
                  >
                    <AlertTriangle className="h-3 w-3" />
                  </div>
                )}

                {isLastMoveSq &&
                  gameState.lastMove &&
                  isSame(gameState.lastMove.to, r, c) &&
                  (() => {
                    const lastRec = gameState.moveHistory[gameState.moveHistory.length - 1];
                    if (!lastRec?.classification || isBrilliant) return null;
                    return (
                      <div className="pointer-events-none absolute -top-1.5 -right-1.5 z-30 drop-shadow-md">
                        <MoveClassificationBadge
                          kind={lastRec.classification}
                          className="h-6 w-6"
                        />
                      </div>
                    );
                  })()}

                {isBrilliant && (
                  <>
                    <div className="pointer-events-none absolute inset-0 z-20 border-2 border-[#1baca6]" />
                    <motion.div
                      initial={{ scale: 0 }}
                      animate={{ scale: [0, 1.15, 1] }}
                      transition={{ duration: 0.28 }}
                      title="Jugada Brillante (!!)"
                      className="pointer-events-none absolute -top-1 -right-1 z-30 flex h-6 w-6 items-center justify-center rounded-full border-2 border-[#262421] bg-[#1baca6] text-[11px] font-black leading-none text-white shadow-md"
                    >
                      !!
                    </motion.div>
                  </>
                )}

                {abilityBadgeSq &&
                  isSame(abilityBadgeSq.square, r, c) &&
                  !isBrilliant && (
                    <motion.div
                      initial={{ scale: 0 }}
                      animate={{ scale: 1 }}
                      transition={{ duration: 0.2 }}
                      title={
                        abilityBadgeSq.kind === 'overpowered'
                          ? 'Habilidad Overpowered'
                          : 'Habilidad Activada'
                      }
                      className={`pointer-events-none absolute -top-1 -right-1 z-30 flex h-6 w-6 items-center justify-center rounded-full border-2 border-[#262421] text-[11px] font-black leading-none text-white shadow-md ${
                        abilityBadgeSq.kind === 'overpowered'
                          ? 'bg-[#d9483b]'
                          : 'bg-[#e58f2a]'
                      }`}
                    >
                      {abilityBadgeSq.kind === 'overpowered' ? (
                        <OverpoweredSurgeIcon className="h-3.5 w-3.5" />
                      ) : (
                        <BrilliantStarIcon className="h-3.5 w-3.5" />
                      )}
                    </motion.div>
                  )}
              </div>
            );
          })
        )}

        {/* Right-Click Analysis Arrows + Telegraphed Laser SVG */}
        {(arrows.length > 0 || (!isViewingHistory && pendingLasers.length > 0)) && (
          <svg
            viewBox="0 0 800 800"
            className="pointer-events-none absolute inset-0 z-20 h-full w-full"
          >
            <defs>
              <marker
                id="arrowHeadOrange"
                markerWidth="4"
                markerHeight="4"
                refX="2.2"
                refY="2"
                orient="auto"
              >
                <path d="M0,0 L4,2 L0,4 Z" fill="rgba(56, 189, 248, 0.9)" />
              </marker>
            </defs>

            {arrows.map((a, i) => (
              <line
                key={`arr-${i}`}
                x1={((flipped ? 7 - a.from.col : a.from.col) + 0.5) * 100}
                y1={((flipped ? 7 - a.from.row : a.from.row) + 0.5) * 100}
                x2={((flipped ? 7 - a.to.col : a.to.col) + 0.5) * 100}
                y2={((flipped ? 7 - a.to.row : a.to.row) + 0.5) * 100}
                stroke="rgba(56, 189, 248, 0.85)"
                strokeWidth="14"
                strokeLinecap="round"
                markerEnd="url(#arrowHeadOrange)"
              />
            ))}

            {!isViewingHistory &&
              pendingLasers.map((laser) => {
                const lastSq = laser.lineSquares[laser.lineSquares.length - 1];
                if (!lastSq) return null;
                const x1 = ((flipped ? 7 - laser.from.col : laser.from.col) + 0.5) * 100;
                const y1 = ((flipped ? 7 - laser.from.row : laser.from.row) + 0.5) * 100;
                const x2 = ((flipped ? 7 - lastSq.col : lastSq.col) + 0.5) * 100;
                const y2 = ((flipped ? 7 - lastSq.row : lastSq.row) + 0.5) * 100;
                return (
                  <g key={laser.id}>
                    <line
                      x1={x1}
                      y1={y1}
                      x2={x2}
                      y2={y2}
                      stroke="#f43f5e"
                      strokeWidth="12"
                      strokeOpacity="0.45"
                      strokeDasharray="18 10"
                    />
                    <line
                      x1={x1}
                      y1={y1}
                      x2={x2}
                      y2={y2}
                      stroke="#22d3ee"
                      strokeWidth="4"
                      strokeOpacity="0.85"
                    />
                  </g>
                );
              })}
          </svg>
        )}

        <BoardVFXCanvas event={isViewingHistory ? null : lastEvent} />
        <CinematicEffectsLayer
          board={displayBoard}
          status={status}
          turn={turn}
          hazards={hazards}
          flipped={flipped}
          brilliantEdit={brilliantEdit}
          checkmateMeta={checkmateMeta}
          lastMove={gameState.lastMove}
          lastEvent={isViewingHistory ? null : lastEvent}
          isViewingHistory={isViewingHistory}
        />
      </div>
      </div>

      {/* 60 FPS Floating Dragged Piece */}
      {drag?.active && (
        <div
          style={{
            position: 'fixed',
            left: drag.x - cellSizePx / 2,
            top: drag.y - cellSizePx / 2,
            width: cellSizePx,
            height: cellSizePx,
            transform: 'scale(1.12)',
            filter: 'drop-shadow(0 12px 18px rgba(0,0,0,0.55))',
          }}
          className="pointer-events-none z-50"
        >
          <FactionPieceSVG
            type={drag.piece.type}
            faction={drag.piece.faction}
            color={drag.piece.color}
            pieceStyle={pieceStyle2D}
          />
        </div>
      )}
    </motion.div>
  );
};
