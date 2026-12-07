import React, { useEffect, useRef, useState } from 'react';
import { Film, Play, Sparkles, X } from 'lucide-react';
import { FACTIONS } from '../../engine/factions';
import type { PieceType } from '../../engine/types';
import { FactionPieceSVG } from '../pieces/FactionPieceSVG';
import { OverpoweredSurgeIcon } from '../icons/CustomIcons';
import {
  FINISHER_REGISTRY,
  getFinisherSpec,
  runStageCameraMove,
  type FinisherSpec,
  type PlayableFaction,
} from './CheckmateFinishersMatrix';

interface FinisherGalleryModalProps {
  onClose: () => void;
  onTriggerTotemPhase2: () => void;
  onTriggerCheckmateCinematic?: (faction: PlayableFaction, piece: PieceType) => void;
}

const FACTIONS_ORDER: PlayableFaction[] = ['future', 'medieval', 'alien'];
const PIECES_ORDER: PieceType[] = ['p', 'n', 'b', 'r', 'q', 'k'];

export const FinisherGalleryModal: React.FC<FinisherGalleryModalProps> = ({
  onClose,
  onTriggerTotemPhase2,
  onTriggerCheckmateCinematic,
}) => {
  const [activeSpec, setActiveSpec] = useState<FinisherSpec | null>(null);
  const previewCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const previewWrapRef = useRef<HTMLDivElement | null>(null);

  const handlePreview = (faction: PlayableFaction, pt: PieceType) => {
    const spec = getFinisherSpec(faction, pt);
    setActiveSpec(spec);
    void spec.playAudio();
    runStageCameraMove(previewWrapRef.current, spec.cameraMove, spec.cameraShakePx);
  };

  useEffect(() => {
    if (!activeSpec) return;
    const canvas = previewCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const start = performance.now();
    let raf = 0;

    const draw = (now: number) => {
      const elapsed = now - start;
      const p = Math.min(1, elapsed / 1200);
      ctx.clearRect(0, 0, 800, 800);

      // Subtle 8x8 grid backdrop
      ctx.fillStyle = '#121417';
      ctx.fillRect(0, 0, 800, 800);
      for (let r = 0; r < 8; r++) {
        for (let c = 0; c < 8; c++) {
          ctx.fillStyle = (r + c) % 2 === 0 ? '#2b303a' : '#1b1f27';
          ctx.fillRect(c * 100, r * 100, 100, 100);
        }
      }

      activeSpec.renderCanvas(ctx, p, { x: 450, y: 150 }, { x: 250, y: 550 });

      if (p < 1) {
        raf = requestAnimationFrame(draw);
      }
    };
    raf = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(raf);
  }, [activeSpec]);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/85 p-4 backdrop-blur-md">
      <div role="dialog" aria-modal="true" aria-label="Galería de ejecuciones" className="hud-panel flex max-h-[85dvh] w-full max-w-5xl flex-col overflow-hidden rounded-2xl border border-white/15 shadow-2xl">
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 px-6 py-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-cyan-400/35 bg-cyan-500/15 text-cyan-300">
              <Film className="h-5 w-5" />
            </div>
            <div>
              <p className="text-[10px] font-bold uppercase tracking-[0.22em] text-cyan-300">
                MULTIVERSE GAMER FINISHERS
              </p>
              <h2 className="font-display text-xl font-black text-white">
                GALERÍA DE 18 REMATES Y FASE 2
              </h2>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            {onTriggerCheckmateCinematic && (
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onTriggerCheckmateCinematic(
                    activeSpec?.faction ?? 'future',
                    activeSpec?.pieceType ?? 'q'
                  );
                }}
                className="inline-flex items-center gap-2 rounded-xl border border-cyan-400/45 bg-cyan-500/20 px-4 py-2 text-xs font-black uppercase tracking-wider text-cyan-200 transition hover:bg-cyan-500/30 cursor-pointer"
              >
                <Play className="h-4 w-4" />
                Probar Cinemática Jaque Mate 3D
              </button>
            )}
            <button
              type="button"
              onClick={() => {
                onClose();
                onTriggerTotemPhase2();
              }}
              className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-amber-500 via-orange-500 to-rose-500 px-4 py-2 text-xs font-black uppercase tracking-wider text-slate-950 shadow-[0_0_20px_rgba(245,158,11,0.35)] hover:brightness-110 cursor-pointer"
            >
              <OverpoweredSurgeIcon className="h-4 w-4" />
              Probar Cinemática Tótem Fase 2
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Cerrar galería de ejecuciones"
              className="rounded-xl border border-white/10 bg-white/5 p-2 text-slate-300 hover:bg-white/10 hover:text-white cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Body */}
        <div className="grid flex-1 grid-cols-1 gap-5 overflow-y-auto p-6 lg:grid-cols-12">
          {/* Left: Live Preview Stage */}
          <div className="lg:col-span-5">
            <div
              ref={previewWrapRef}
              className="relative aspect-square w-full overflow-hidden rounded-2xl border border-white/15 bg-[#121417]"
            >
              <canvas
                ref={previewCanvasRef}
                width={800}
                height={800}
                className="h-full w-full"
              />
              {!activeSpec && (
                <div className="absolute inset-0 flex flex-col items-center justify-center p-6 text-center">
                  <Sparkles className="h-8 w-8 text-cyan-300 opacity-80" />
                  <p className="mt-3 text-xs font-bold uppercase tracking-wider text-slate-300">
                    Selecciona cualquiera de los 18 remates para previsualizar su cinemática, cámara GSAP y audio Tone.js
                  </p>
                </div>
              )}
              {activeSpec && (
                <div className="absolute bottom-3 left-3 right-3 rounded-xl border border-white/15 bg-slate-950/85 px-3.5 py-2.5 backdrop-blur-sm">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-black text-white">{activeSpec.title}</span>
                    <span className="rounded bg-amber-500/20 px-2 py-0.5 text-[10px] font-bold text-amber-300">
                      {activeSpec.reference}
                    </span>
                  </div>
                  <p className="mt-0.5 text-[11px] text-slate-400">{activeSpec.subtitle}</p>
                </div>
              )}
            </div>
          </div>

          {/* Right: 18 Finishers Catalog */}
          <div className="space-y-5 lg:col-span-7">
            {FACTIONS_ORDER.map((faction) => (
              <div key={faction} className="space-y-2">
                <h3 className="text-xs font-black uppercase tracking-[0.2em] text-slate-400">
                  {FACTIONS[faction].name} (6 Remates)
                </h3>
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                  {PIECES_ORDER.map((pt) => {
                    const spec = FINISHER_REGISTRY[faction][pt];
                    const selected = activeSpec?.id === spec.id;
                    return (
                      <button
                        key={spec.id}
                        type="button"
                        onClick={() => handlePreview(faction, pt)}
                        className={`flex items-center justify-between gap-2 rounded-xl border p-2.5 text-left transition cursor-pointer ${
                          selected
                            ? 'border-cyan-400 bg-cyan-500/15'
                            : 'border-white/10 bg-slate-900/70 hover:border-white/25'
                        }`}
                      >
                        <div className="flex min-w-0 items-center gap-2.5">
                          <div className="h-8 w-8 shrink-0">
                            <FactionPieceSVG type={pt} faction={faction} color="w" />
                          </div>
                          <div className="min-w-0">
                            <div className="truncate text-xs font-bold text-white">
                              {spec.title}
                            </div>
                            <div className="truncate text-[10px] font-semibold text-amber-300/90">
                              {spec.reference}
                            </div>
                          </div>
                        </div>
                        <Play className="h-3.5 w-3.5 shrink-0 text-cyan-300" />
                      </button>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
