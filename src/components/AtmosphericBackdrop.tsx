import React, { useEffect, useRef } from 'react';
import type { FactionId } from '../engine/types';

interface Props {
  faction: Exclude<FactionId, 'classic'>;
}

const FACTION_BACKDROPS: Record<
  Exclude<FactionId, 'classic'>,
  { bg: string; glow: string; particle: string; secondary: string }
> = {
  future: {
    bg: 'linear-gradient(160deg, #060b14 0%, #0d1b2a 55%, #07101c 100%)',
    glow: 'radial-gradient(circle at 50% 35%, rgba(56, 189, 248, 0.14) 0%, transparent 62%)',
    particle: '#38bdf8',
    secondary: '#22d3ee',
  },
  medieval: {
    bg: 'linear-gradient(160deg, #120d0a 0%, #241710 55%, #110b08 100%)',
    glow: 'radial-gradient(circle at 50% 35%, rgba(245, 158, 11, 0.14) 0%, transparent 62%)',
    particle: '#f59e0b',
    secondary: '#fb923c',
  },
  alien: {
    bg: 'linear-gradient(160deg, #0a0712 0%, #131c18 55%, #090d11 100%)',
    glow: 'radial-gradient(circle at 50% 35%, rgba(16, 185, 129, 0.14) 0%, transparent 62%)',
    particle: '#10b981',
    secondary: '#a855f7',
  },
};

export const AtmosphericBackdrop: React.FC<Props> = ({ faction }) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const mouseRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 });
  const palette = FACTION_BACKDROPS[faction];

  useEffect(() => {
    const onMove = (e: PointerEvent) => {
      mouseRef.current = {
        x: (e.clientX / window.innerWidth - 0.5) * 2,
        y: (e.clientY / window.innerHeight - 0.5) * 2,
      };
    };
    window.addEventListener('pointermove', onMove, { passive: true });
    return () => window.removeEventListener('pointermove', onMove);
  }, []);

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

    const particles = Array.from({ length: 46 }, (_, i) => ({
      x: Math.random() * canvas.width,
      y: Math.random() * canvas.height,
      z: 0.25 + Math.random() * 0.75,
      size: 1.2 + Math.random() * 2.4,
      vy: faction === 'medieval' ? -(0.18 + Math.random() * 0.42) : (Math.random() - 0.5) * 0.25,
      vx: (Math.random() - 0.5) * 0.22,
      alpha: 0.16 + Math.random() * 0.36,
      alt: i % 3 === 0,
    }));

    const structures = Array.from({ length: 4 }, (_, i) => ({
      cx: (0.18 + i * 0.22) * canvas.width,
      cy: (0.25 + (i % 2) * 0.45) * canvas.height,
      r: 42 + i * 16,
      rot: i * 0.8,
      z: 0.3 + i * 0.18,
    }));

    let raf = 0;
    const draw = () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      const mx = mouseRef.current.x * 18;
      const my = mouseRef.current.y * 14;

      // Subtle volumetric light beams
      ctx.save();
      const grad = ctx.createLinearGradient(0, 0, canvas.width, canvas.height);
      grad.addColorStop(0, 'rgba(255,255,255,0.015)');
      grad.addColorStop(0.5, 'rgba(255,255,255,0.03)');
      grad.addColorStop(1, 'transparent');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.moveTo(canvas.width * 0.2 + mx * 0.4, 0);
      ctx.lineTo(canvas.width * 0.45 + mx * 0.4, 0);
      ctx.lineTo(canvas.width * 0.75 + mx, canvas.height);
      ctx.lineTo(canvas.width * 0.38 + mx, canvas.height);
      ctx.closePath();
      ctx.fill();
      ctx.restore();

      // Suspended architectural wireframe polygons with cursor parallax
      for (const s of structures) {
        s.rot += 0.0012;
        ctx.save();
        ctx.translate(s.cx + mx * s.z, s.cy + my * s.z);
        ctx.rotate(s.rot);
        ctx.strokeStyle = palette.particle;
        ctx.globalAlpha = 0.07;
        ctx.lineWidth = 1;
        ctx.beginPath();
        for (let k = 0; k < 6; k++) {
          const ang = (k * Math.PI * 2) / 6;
          const px = Math.cos(ang) * s.r;
          const py = Math.sin(ang) * s.r;
          if (k === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.closePath();
        ctx.stroke();
        ctx.restore();
      }

      // Depth-sorted luminous dust / embers / spores
      for (const pt of particles) {
        pt.x += pt.vx;
        pt.y += pt.vy;
        if (pt.y < -10) pt.y = canvas.height + 10;
        if (pt.y > canvas.height + 10) pt.y = -10;
        if (pt.x < -10) pt.x = canvas.width + 10;
        if (pt.x > canvas.width + 10) pt.x = -10;

        ctx.save();
        ctx.globalAlpha = pt.alpha;
        ctx.fillStyle = pt.alt ? palette.secondary : palette.particle;
        ctx.beginPath();
        ctx.arc(pt.x + mx * pt.z, pt.y + my * pt.z, pt.size, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      raf = requestAnimationFrame(draw);
    };
    raf = requestAnimationFrame(draw);

    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', resize);
    };
  }, [faction, palette.particle, palette.secondary]);

  return (
    <div
      className="pointer-events-none fixed inset-0 z-0 transition-all duration-700"
      style={{ background: palette.bg }}
    >
      <div className="absolute inset-0 transition-all duration-700" style={{ background: palette.glow }} />
      {faction === 'future' && (
        <div
          className="absolute inset-0 opacity-[0.06]"
          style={{
            backgroundImage:
              'linear-gradient(to right, #38bdf8 1px, transparent 1px), linear-gradient(to bottom, #38bdf8 1px, transparent 1px)',
            backgroundSize: '48px 48px',
          }}
        />
      )}
      <canvas ref={canvasRef} className="absolute inset-0 h-full w-full" />
    </div>
  );
};
