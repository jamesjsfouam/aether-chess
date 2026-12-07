import React, { useEffect, useMemo, useRef, useState } from 'react';
import { soundEngine } from '../../audio/soundEngine';
import { TacticalCrossIcon } from '../icons/CustomIcons';
import { getCheckingAttackers, getCheckmateEscapeBlocks } from '../../engine/chessRules';
import {
  getFinisherSpec,
  triggerCheckmateFinisherFX,
} from './CheckmateFinishersMatrix';
import { getUnitMotion, type UnitMotionSpec } from './UnitMotionRegistry';
import type {
  Board,
  BoardHazard,
  CheckmateMeta,
  Color,
  Coord,
  FactionId,
  GameStatus,
  PieceType,
  VFXEvent,
} from '../../engine/types';

interface Props {
  board: Board;
  status: GameStatus;
  turn: Color;
  hazards: BoardHazard[];
  flipped: boolean;
  brilliantEdit: { id: string; square: Coord } | null;
  checkmateMeta?: CheckmateMeta | null;
  lastMove?: { from: Coord; to: Coord } | null;
  lastEvent?: VFXEvent | null;
  isViewingHistory: boolean;
}

interface CParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  color: string;
  alpha: number;
  decay: number;
  shape: 'circle' | 'square';
  gravity: number;
}

function toVisualCenter(coord: Coord, flipped: boolean, size = 800): { x: number; y: number } {
  const vx = flipped ? 7 - coord.col : coord.col;
  const vy = flipped ? 7 - coord.row : coord.row;
  return {
    x: ((vx + 0.5) / 8) * size,
    y: ((vy + 0.5) / 8) * size,
  };
}

function toVisualTopLeft(coord: Coord, flipped: boolean): { col: number; row: number } {
  return {
    col: flipped ? 7 - coord.col : coord.col,
    row: flipped ? 7 - coord.row : coord.row,
  };
}

export const CinematicEffectsLayer: React.FC<Props> = ({
  board,
  status,
  turn,
  hazards,
  flipped,
  brilliantEdit,
  checkmateMeta,
  lastMove = null,
  lastEvent = null,
  isViewingHistory,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const particlesRef = useRef<CParticle[]>([]);
  const unitMotionRef = useRef<{
    spec: UnitMotionSpec;
    from: Coord;
    to: Coord;
    start: number;
    isAbility: boolean;
    isCapture: boolean;
  } | null>(null);
  const lastMoveKeyRef = useRef<string>('');
  const lastEventIdRef = useRef<string>('');
  const [brilliantPhase, setBrilliantPhase] = useState<'none' | 'anticipation' | 'impact_frame' | 'shockwave' | 'return'>('none');
  const [revealedBlocks, setRevealedBlocks] = useState<number>(0);
  const [matePhase, setMatePhase] = useState<'none' | 'phase_a' | 'phase_b'>('none');
  const mateStartRef = useRef<number>(0);
  const brilliantStartRef = useRef<number>(0);

  // 1. Brilliant (!!) 1300ms choreography state machine
  useEffect(() => {
    if (!brilliantEdit) {
      setBrilliantPhase('none');
      return;
    }
    brilliantStartRef.current = performance.now();
    setBrilliantPhase('anticipation');

    const tImpact = window.setTimeout(() => setBrilliantPhase('impact_frame'), 250);
    const tShock = window.setTimeout(() => {
      setBrilliantPhase('shockwave');
      const { x, y } = toVisualCenter(brilliantEdit.square, flipped, 800);
      for (let i = 0; i < 36; i++) {
        const ang = Math.random() * Math.PI * 2;
        const spd = 1.6 + Math.random() * 5.2;
        particlesRef.current.push({
          x,
          y,
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd - 1.2,
          size: 3 + Math.random() * 4.5,
          color: i % 3 === 0 ? '#ffffff' : i % 2 === 0 ? '#00f0ff' : '#fbbf24',
          alpha: 1,
          decay: 0.018 + Math.random() * 0.012,
          shape: 'circle',
          gravity: -0.04,
        });
      }
    }, 330);
    const tReturn = window.setTimeout(() => setBrilliantPhase('return'), 900);
    const tEnd = window.setTimeout(() => setBrilliantPhase('none'), 1300);

    return () => {
      window.clearTimeout(tImpact);
      window.clearTimeout(tShock);
      window.clearTimeout(tReturn);
      window.clearTimeout(tEnd);
    };
  }, [brilliantEdit, flipped]);

  // 2. Check (+) attackers
  const checkingAttackers = useMemo(() => {
    if (isViewingHistory || status !== 'check') return [];
    return getCheckingAttackers(board, turn, hazards);
  }, [board, status, turn, hazards, isViewingHistory]);

  // 3. Checkmate (#) Escape blocks + 2-Phase timeline
  const escapeBlocks = useMemo(() => {
    if (isViewingHistory || status !== 'checkmate') return [];
    return getCheckmateEscapeBlocks(board, turn, hazards);
  }, [board, status, turn, hazards, isViewingHistory]);

  useEffect(() => {
    if (isViewingHistory || status !== 'checkmate') {
      setMatePhase('none');
      setRevealedBlocks(0);
      return;
    }

    mateStartRef.current = performance.now();
    setMatePhase('phase_a');
    setRevealedBlocks(0);

    const timers: number[] = [];
    const totalBlocks = escapeBlocks.length;
    const stepMs = totalBlocks > 0 ? Math.min(180, Math.floor(760 / totalBlocks)) : 0;

    for (let i = 0; i < totalBlocks; i++) {
      const t = window.setTimeout(() => {
        setRevealedBlocks(i + 1);
        soundEngine.playEscapeBlockTick(i);
      }, 90 + i * stepMs);
      timers.push(t);
    }

    const tPhaseB = window.setTimeout(() => {
      setMatePhase('phase_b');
      const deliveringPiece: PieceType = checkmateMeta?.deliveringPiece ?? 'q';
      const faction: FactionId = checkmateMeta?.faction ?? 'future';
      soundEngine.playFinisherImpact(deliveringPiece, faction);
      triggerCheckmateFinisherFX(
        faction,
        deliveringPiece,
        document.getElementById('aether-board-stage')
      );

      const kingSq = checkmateMeta?.defeatedKingSquare ?? { row: 0, col: 4 };
      const { x, y } = toVisualCenter(kingSq, flipped, 800);
      const pCount = faction === 'future' ? 48 : 42;
      for (let i = 0; i < pCount; i++) {
        const ang = Math.random() * Math.PI * 2;
        const spd = 2.2 + Math.random() * 7.5;
        particlesRef.current.push({
          x,
          y,
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd,
          size: 3.5 + Math.random() * 5.5,
          color:
            faction === 'future'
              ? i % 2 === 0
                ? '#00f0ff'
                : '#fbbf24'
              : faction === 'medieval'
              ? i % 2 === 0
                ? '#f97316'
                : '#fef08a'
              : i % 2 === 0
              ? '#c084fc'
              : '#34d399',
          alpha: 1,
          decay: 0.015 + Math.random() * 0.012,
          shape: faction === 'future' ? 'square' : 'circle',
          gravity: faction === 'medieval' ? 0.14 : 0.03,
        });
      }
    }, 900);
    timers.push(tPhaseB);

    return () => {
      timers.forEach((id) => window.clearTimeout(id));
    };
  }, [status, isViewingHistory, escapeBlocks.length, checkmateMeta, flipped]);

  // 3B. Trigger Unique Unit Move / Ability Choreography
  useEffect(() => {
    if (isViewingHistory || !lastMove) return;
    const key = `${lastMove.from.row},${lastMove.from.col}->${lastMove.to.row},${lastMove.to.col}`;
    if (key === lastMoveKeyRef.current) return;
    lastMoveKeyRef.current = key;
    const movedPiece = board[lastMove.to.row]?.[lastMove.to.col];
    if (!movedPiece) return;
    const spec = getUnitMotion(movedPiece.faction, movedPiece.type);
    const isCapture = lastEvent?.type === 'capture';
    unitMotionRef.current = {
      spec,
      from: lastMove.from,
      to: lastMove.to,
      start: performance.now(),
      isAbility: false,
      isCapture,
    };
    void spec.playUnitAudio(isCapture ? 'capture' : 'move');
  }, [lastMove, lastEvent, board, isViewingHistory]);

  useEffect(() => {
    if (isViewingHistory || !lastEvent || lastEvent.id === lastEventIdRef.current) return;
    lastEventIdRef.current = lastEvent.id;
    const isAbilityEv =
      lastEvent.type !== 'capture' &&
      lastEvent.type !== 'check' &&
      lastEvent.type !== 'checkmate';
    if (!isAbilityEv || !lastEvent.to) return;
    const targetPiece = board[lastEvent.to.row]?.[lastEvent.to.col];
    const fromSq = lastEvent.from ?? lastEvent.to;
    const pt: PieceType = targetPiece?.type ?? 'q';
    const spec = getUnitMotion(lastEvent.faction, pt);
    unitMotionRef.current = {
      spec,
      from: fromSq,
      to: lastEvent.to,
      start: performance.now(),
      isAbility: true,
      isCapture: false,
    };
    void spec.playUnitAudio('ability');
  }, [lastEvent, board, isViewingHistory]);

  // 4. Unified 60 FPS Canvas 2D render loop (Brilliant shockwaves, Check arcs/radar, Mate Phase B finisher)
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let raf = 0;
    const render = (now: number) => {
      ctx.clearRect(0, 0, 800, 800);

      // A. Brilliant double electric turquoise shockwave (330ms - 950ms)
      if (brilliantEdit && (brilliantPhase === 'shockwave' || brilliantPhase === 'return')) {
        const elapsed = now - brilliantStartRef.current - 330;
        if (elapsed >= 0 && elapsed <= 650) {
          const p = elapsed / 650;
          const { x, y } = toVisualCenter(brilliantEdit.square, flipped, 800);
          ctx.save();
          ctx.strokeStyle = '#00f0ff';
          ctx.lineWidth = 6 * (1 - p);
          ctx.globalAlpha = 1 - p;
          ctx.beginPath();
          ctx.arc(x, y, 16 + p * 145, 0, Math.PI * 2);
          ctx.stroke();

          if (p > 0.12) {
            const p2 = (p - 0.12) / 0.88;
            ctx.strokeStyle = '#67e8f9';
            ctx.lineWidth = 4 * (1 - p2);
            ctx.globalAlpha = 0.85 * (1 - p2);
            ctx.beginPath();
            ctx.arc(x, y, 10 + p2 * 105, 0, Math.PI * 2);
            ctx.stroke();
          }
          ctx.restore();
        }
      }

      // B. Check (+) pulsing attack lines / knight parabolic arc + crimson radar rings
      if (checkingAttackers.length > 0) {
        const pulse = 0.55 + 0.45 * Math.sin(now * 0.01);
        const kingSq = checkingAttackers[0].kingSquare;
        const kCenter = toVisualCenter(kingSq, flipped, 800);

        // Expanding crimson radar ring
        const radarP = (now % 1100) / 1100;
        ctx.save();
        ctx.strokeStyle = '#ef4444';
        ctx.lineWidth = 4 * (1 - radarP);
        ctx.globalAlpha = 0.85 * (1 - radarP);
        ctx.beginPath();
        ctx.arc(kCenter.x, kCenter.y, 18 + radarP * 68, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();

        for (const atk of checkingAttackers) {
          const aCenter = toVisualCenter(atk.from, flipped, 800);
          ctx.save();
          ctx.strokeStyle = '#ef4444';
          ctx.lineWidth = 6;
          ctx.globalAlpha = 0.45 * pulse;
          ctx.lineCap = 'round';

          if (atk.pieceType === 'n') {
            // Luminous parabolic arc for Knight check
            const mx = (aCenter.x + kCenter.x) / 2;
            const my = (aCenter.y + kCenter.y) / 2 - 58;
            ctx.beginPath();
            ctx.moveTo(aCenter.x, aCenter.y);
            ctx.quadraticCurveTo(mx, my, kCenter.x, kCenter.y);
            ctx.stroke();

            ctx.strokeStyle = '#fca5a5';
            ctx.lineWidth = 2.5;
            ctx.globalAlpha = 0.9 * pulse;
            ctx.beginPath();
            ctx.moveTo(aCenter.x, aCenter.y);
            ctx.quadraticCurveTo(mx, my, kCenter.x, kCenter.y);
            ctx.stroke();
          } else {
            ctx.beginPath();
            ctx.moveTo(aCenter.x, aCenter.y);
            ctx.lineTo(kCenter.x, kCenter.y);
            ctx.stroke();

            ctx.strokeStyle = '#fca5a5';
            ctx.lineWidth = 2.5;
            ctx.globalAlpha = 0.9 * pulse;
            ctx.setLineDash([14, 10]);
            ctx.lineDashOffset = -(now * 0.06);
            ctx.beginPath();
            ctx.moveTo(aCenter.x, aCenter.y);
            ctx.lineTo(kCenter.x, kCenter.y);
            ctx.stroke();
          }
          ctx.restore();
        }
      }

      // C. Checkmate Phase B finisher choreography on board (900ms - 2050ms)
      if (matePhase === 'phase_b' && checkmateMeta) {
        const elapsed = now - mateStartRef.current - 900;
        const p = Math.max(0, Math.min(1, elapsed / 1100));
        const kingPos = toVisualCenter(checkmateMeta.defeatedKingSquare, flipped, 800);
        const atkPos = toVisualCenter(checkmateMeta.deliveringSquare, flipped, 800);
        const spec = getFinisherSpec(
          checkmateMeta.faction,
          checkmateMeta.deliveringPiece
        );
        ctx.save();
        spec.renderCanvas(ctx, p, kingPos, atkPos);
        ctx.restore();
      }

      // C2. Active Unique Unit Move / Ability Choreography
      const activeMotion = unitMotionRef.current;
      if (activeMotion) {
        const elapsed = now - activeMotion.start;
        const p = Math.min(1, elapsed / activeMotion.spec.durationMs);
        const fPt = toVisualCenter(activeMotion.from, flipped, 800);
        const tPt = toVisualCenter(activeMotion.to, flipped, 800);
        if (activeMotion.isAbility) {
          activeMotion.spec.renderAbilityCanvas(ctx, p, fPt, tPt);
        } else {
          activeMotion.spec.renderMoveCanvas(ctx, p, fPt, tPt, activeMotion.isCapture);
        }
        if (p >= 1) {
          unitMotionRef.current = null;
        }
      }

      // D. Update & render active particles
      const alive: CParticle[] = [];
      for (const pt of particlesRef.current) {
        pt.x += pt.vx;
        pt.y += pt.vy;
        pt.vy += pt.gravity;
        pt.alpha -= pt.decay;
        if (pt.alpha > 0.02) {
          alive.push(pt);
          ctx.save();
          ctx.globalAlpha = pt.alpha;
          ctx.fillStyle = pt.color;
          if (pt.shape === 'square') {
            ctx.fillRect(pt.x - pt.size / 2, pt.y - pt.size / 2, pt.size, pt.size);
          } else {
            ctx.beginPath();
            ctx.arc(pt.x, pt.y, pt.size, 0, Math.PI * 2);
            ctx.fill();
          }
          ctx.restore();
        }
      }
      particlesRef.current = alive;

      raf = requestAnimationFrame(render);
    };

    raf = requestAnimationFrame(render);
    return () => cancelAnimationFrame(raf);
  }, [brilliantEdit, brilliantPhase, checkingAttackers, matePhase, checkmateMeta, flipped]);

  const brilliantSpotlightOrigin = brilliantEdit
    ? `${((toVisualTopLeft(brilliantEdit.square, flipped).col + 0.5) / 8) * 100}% ${
        ((toVisualTopLeft(brilliantEdit.square, flipped).row + 0.5) / 8) * 100
      }%`
    : '50% 50%';

  const impactFrameSq =
    brilliantEdit && brilliantPhase === 'impact_frame'
      ? toVisualTopLeft(brilliantEdit.square, flipped)
      : null;

  return (
    <div className="pointer-events-none absolute inset-0 z-30 overflow-hidden rounded-md">
      {/* Brilliant Spotlight Radial Vignette (rgba(0,0,0,0.55)) */}
      {brilliantEdit && brilliantPhase !== 'none' && (
        <div
          className="absolute inset-0 transition-opacity duration-200"
          style={{
            opacity: brilliantPhase === 'return' ? 0 : 1,
            background: `radial-gradient(circle at ${brilliantSpotlightOrigin}, transparent 14%, rgba(0, 0, 0, 0.55) 45%)`,
          }}
        />
      )}

      {/* Brilliant 80ms Impact Frame Flash */}
      {impactFrameSq && (
        <div
          style={{
            left: `${impactFrameSq.col * 12.5}%`,
            top: `${impactFrameSq.row * 12.5}%`,
            width: '12.5%',
            height: '12.5%',
          }}
          className="absolute bg-[#e0ffff]/75 shadow-[0_0_24px_#00f0ff]"
        />
      )}

      {/* Checkmate Phase A: Sequential 1-2-3 Escape Square Blocks + Attacker Arrows */}
      {matePhase !== 'none' && escapeBlocks.slice(0, revealedBlocks).map((blk, idx) => {
        const pos = toVisualTopLeft(blk.square, flipped);
        return (
          <div
            key={`esc-${blk.square.row}-${blk.square.col}`}
            style={{
              left: `${pos.col * 12.5}%`,
              top: `${pos.row * 12.5}%`,
              width: '12.5%',
              height: '12.5%',
            }}
            className="absolute flex items-center justify-center bg-rose-600/45 border border-rose-400/80"
          >
            <TacticalCrossIcon className="h-6 w-6 text-rose-100 drop-shadow-[0_2px_4px_rgba(0,0,0,0.9)]" />
            <span className="absolute top-0.5 left-1 text-[10px] font-black tabular-nums text-white bg-black/70 rounded px-1">
              {idx + 1}
            </span>
          </div>
        );
      })}

      {/* SVG Arrows from pieces covering each revealed escape square */}
      {matePhase !== 'none' && revealedBlocks > 0 && (
        <svg viewBox="0 0 800 800" className="absolute inset-0 h-full w-full">
          <defs>
            <marker id="mateBlockArrow" markerWidth="4" markerHeight="4" refX="2.5" refY="2" orient="auto">
              <path d="M0,0 L4,2 L0,4 Z" fill="rgba(248, 113, 113, 0.9)" />
            </marker>
          </defs>
          {escapeBlocks.slice(0, revealedBlocks).map((blk) => {
            const dest = toVisualCenter(blk.square, flipped, 800);
            return blk.blockers.map((bCoord, bi) => {
              const src = toVisualCenter(bCoord, flipped, 800);
              return (
                <line
                  key={`ba-${blk.square.row}-${blk.square.col}-${bi}`}
                  x1={src.x}
                  y1={src.y}
                  x2={dest.x}
                  y2={dest.y}
                  stroke="rgba(248, 113, 113, 0.78)"
                  strokeWidth="7"
                  strokeDasharray="12 8"
                  strokeLinecap="round"
                  markerEnd="url(#mateBlockArrow)"
                />
              );
            });
          })}
        </svg>
      )}

      {/* 60 FPS Canvas 2D FX */}
      <canvas ref={canvasRef} width={800} height={800} className="absolute inset-0 h-full w-full" />
    </div>
  );
};
