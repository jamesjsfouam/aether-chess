import React, { useEffect, useRef } from 'react';
import type { Coord, FactionId, VFXEvent } from '../../engine/types';

interface Props {
  event: VFXEvent | null;
}

interface Particle {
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

interface Beam {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  color: string;
  alpha: number;
  width: number;
}

interface Ring {
  x: number;
  y: number;
  r: number;
  maxR: number;
  color: string;
  alpha: number;
}

const FACTION_COLORS: Record<FactionId, string[]> = {
  future: ['#22d3ee', '#67e8f9', '#fbbf24'],
  medieval: ['#f97316', '#fbbf24', '#fef08a'],
  alien: ['#a855f7', '#84cc16', '#d8b4fe'],
  classic: ['#f43f5e', '#fb7185', '#cbd5e1'],
};

export const BoardVFXCanvas: React.FC<Props> = ({ event }) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const particlesRef = useRef<Particle[]>([]);
  const beamsRef = useRef<Beam[]>([]);
  const ringsRef = useRef<Ring[]>([]);
  const rafRef = useRef<number | null>(null);

  useEffect(() => {
    if (!event) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const w = canvas.width;
    const h = canvas.height;
    const cellW = w / 8;
    const cellH = h / 8;

    const centerOf = (c: Coord) => ({
      x: (c.col + 0.5) * cellW,
      y: (c.row + 0.5) * cellH,
    });

    const palette = FACTION_COLORS[event.faction] ?? FACTION_COLORS.future;

    const spawnBurst = (coord: Coord, count: number, shape: 'circle' | 'square', gravity = 0.08) => {
      const { x, y } = centerOf(coord);
      for (let i = 0; i < count; i++) {
        const angle = Math.random() * Math.PI * 2;
        const speed = 1.5 + Math.random() * 5.2;
        particlesRef.current.push({
          x,
          y,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed,
          size: 3 + Math.random() * 5,
          color: palette[i % palette.length],
          alpha: 1,
          decay: 0.02 + Math.random() * 0.02,
          shape,
          gravity,
        });
      }
    };

    if (event.type === 'capture' && event.to) {
      const shape = event.faction === 'future' ? 'square' : 'circle';
      const grav = event.faction === 'medieval' ? 0.18 : 0.04;
      spawnBurst(event.to, 26, shape, grav);
      const { x, y } = centerOf(event.to);
      ringsRef.current.push({ x, y, r: 8, maxR: cellW * 0.9, color: palette[0], alpha: 0.9 });
    } else if (event.type === 'orbital_laser' && event.from && event.to) {
      const a = centerOf(event.from);
      const b = centerOf(event.to);
      beamsRef.current.push({
        x1: a.x,
        y1: a.y,
        x2: b.x,
        y2: b.y,
        color: '#22d3ee',
        alpha: 1,
        width: 10,
      });
      spawnBurst(event.to, 32, 'square', 0.02);
    } else if (event.type === 'warp_jump' && event.from && event.to) {
      const a = centerOf(event.from);
      const b = centerOf(event.to);
      ringsRef.current.push({ x: a.x, y: a.y, r: 6, maxR: cellW * 0.85, color: '#22d3ee', alpha: 0.9 });
      ringsRef.current.push({ x: b.x, y: b.y, r: 6, maxR: cellW * 0.95, color: '#fbbf24', alpha: 0.95 });
      spawnBurst(event.to, 18, 'square', 0);
    } else if (event.type === 'singularity_pulse' && event.to) {
      const c = centerOf(event.to);
      ringsRef.current.push({ x: c.x, y: c.y, r: 10, maxR: cellW * 1.8, color: '#22d3ee', alpha: 1 });
      spawnBurst(event.to, 24, 'square', 0);
    } else if (event.type === 'shield_bounce' && event.to) {
      const c = centerOf(event.to);
      ringsRef.current.push({ x: c.x, y: c.y, r: 10, maxR: cellW * 1.25, color: '#fbbf24', alpha: 1 });
      ringsRef.current.push({ x: c.x, y: c.y, r: 4, maxR: cellW * 0.85, color: '#38bdf8', alpha: 0.9 });
      spawnBurst(event.to, 26, 'square', 0.18);
    } else if ((event.type === 'mind_control' || event.type === 'parasite_mutation') && event.to) {
      if (event.from) {
        const a = centerOf(event.from);
        const b = centerOf(event.to);
        beamsRef.current.push({
          x1: a.x,
          y1: a.y,
          x2: b.x,
          y2: b.y,
          color: '#c084fc',
          alpha: 1,
          width: 7,
        });
      }
      const c = centerOf(event.to);
      ringsRef.current.push({ x: c.x, y: c.y, r: 8, maxR: cellW * 1.2, color: '#a855f7', alpha: 1 });
      spawnBurst(event.to, 24, 'circle', -0.03);
    } else if ((event.type === 'spore_egg_plant' || event.type === 'spore_egg_hatch') && event.to) {
      const c = centerOf(event.to);
      ringsRef.current.push({ x: c.x, y: c.y, r: 6, maxR: cellW * 1.15, color: '#84cc16', alpha: 0.95 });
      spawnBurst(event.to, 22, 'circle', -0.04);
    } else if (event.type === 'brilliant' && event.to) {
      const c = centerOf(event.to);
      ringsRef.current.push({ x: c.x, y: c.y, r: 8, maxR: cellW * 1.55, color: '#00f0ff', alpha: 1 });
      ringsRef.current.push({ x: c.x, y: c.y, r: 4, maxR: cellW * 1.15, color: '#fbbf24', alpha: 0.95 });
      for (let i = 0; i < 32; i++) {
        const angle = Math.random() * Math.PI * 2;
        const speed = 1.4 + Math.random() * 4.8;
        particlesRef.current.push({
          x: c.x,
          y: c.y,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed,
          size: 3 + Math.random() * 4.5,
          color: i % 2 === 0 ? '#00f0ff' : '#fbbf24',
          alpha: 1,
          decay: 0.018 + Math.random() * 0.015,
          shape: 'circle',
          gravity: -0.02,
        });
      }
    } else if (event.type === 'spore_egg_major_hatch' && event.to) {
      const c = centerOf(event.to);
      ringsRef.current.push({ x: c.x, y: c.y, r: 8, maxR: cellW * 1.65, color: '#c084fc', alpha: 1 });
      ringsRef.current.push({ x: c.x, y: c.y, r: 4, maxR: cellW * 1.25, color: '#10b981', alpha: 0.95 });
      spawnBurst(event.to, 38, 'circle', 0.02);
    } else if (event.type === 'check' && event.to) {
      const c = centerOf(event.to);
      ringsRef.current.push({ x: c.x, y: c.y, r: 12, maxR: cellW * 1.5, color: '#f43f5e', alpha: 1 });
    } else if (event.to) {
      spawnBurst(event.to, 20, 'circle', 0.05);
    }
  }, [event]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const loop = () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);

      // Update & draw rings
      ringsRef.current = ringsRef.current.filter((r) => {
        r.r += (r.maxR - r.r) * 0.16;
        r.alpha -= 0.035;
        if (r.alpha <= 0) return false;
        ctx.save();
        ctx.globalAlpha = r.alpha;
        ctx.strokeStyle = r.color;
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(r.x, r.y, r.r, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
        return true;
      });

      // Update & draw beams
      beamsRef.current = beamsRef.current.filter((b) => {
        b.alpha -= 0.045;
        b.width *= 0.94;
        if (b.alpha <= 0) return false;
        ctx.save();
        ctx.globalAlpha = b.alpha;
        ctx.strokeStyle = b.color;
        ctx.lineWidth = b.width;
        ctx.shadowColor = b.color;
        ctx.shadowBlur = 18;
        ctx.beginPath();
        ctx.moveTo(b.x1, b.y1);
        ctx.lineTo(b.x2, b.y2);
        ctx.stroke();
        ctx.restore();
        return true;
      });

      // Update & draw particles
      particlesRef.current = particlesRef.current.filter((p) => {
        p.x += p.vx;
        p.y += p.vy;
        p.vy += p.gravity;
        p.alpha -= p.decay;
        if (p.alpha <= 0) return false;
        ctx.save();
        ctx.globalAlpha = p.alpha;
        ctx.fillStyle = p.color;
        if (p.shape === 'square') {
          ctx.fillRect(p.x - p.size / 2, p.y - p.size / 2, p.size, p.size);
        } else {
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.size / 2, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
        return true;
      });

      rafRef.current = requestAnimationFrame(loop);
    };

    rafRef.current = requestAnimationFrame(loop);
    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      width={640}
      height={640}
      className="pointer-events-none absolute inset-0 z-30 h-full w-full"
    />
  );
};
