import { publicAsset } from '../../config/assets';
import React, { useCallback, useEffect, useRef, useState } from 'react';
import type { Color, FactionId, PieceType } from '../../engine/types';
import { CheckmateCinemaStage3D } from '../3d/CheckmateCinemaStage3D';
import { getFinisherSpec } from './CheckmateFinishersMatrix';

export interface CheckmateExecutionPlayerProps {
  faction: FactionId;
  pieceType: PieceType;
  defenderFaction?: FactionId;
  attackerColor?: Color;
  fullscreen?: boolean;
  hudOnly?: boolean;
  allowSkip?: boolean;
  muted?: boolean;
  onComplete?: () => void;
  className?: string;
}

const PIECE_NAME_MAP: Record<PieceType, string> = {
  p: 'pawn',
  n: 'knight',
  b: 'bishop',
  r: 'rook',
  q: 'queen',
  k: 'king',
};

const mp4Cache = new Map<string, boolean>();
const CINEMA_ACCENTS: Record<FactionId, string> = {
  future: '#38bdf8',
  medieval: '#f59e0b',
  alien: '#10b981',
  classic: '#e2e8f0',
};

export const CheckmateExecutionPlayer: React.FC<CheckmateExecutionPlayerProps> = ({
  faction,
  pieceType,
  defenderFaction = 'classic',
  attackerColor = 'w',
  fullscreen = false,
  hudOnly = false,
  allowSkip = !fullscreen,
  muted = false,
  onComplete,
  className = 'w-full aspect-video',
}) => {
  const effectiveFaction: Exclude<FactionId, 'classic'> =
    faction === 'classic' ? 'future' : faction;
  const pieceName = PIECE_NAME_MAP[pieceType];
  const keyframeUrl = publicAsset(`/assets/cinematics/keyframes/${effectiveFaction}_${pieceName}_start.png`);
  const videoUrl = publicAsset(`/assets/cinematics/${effectiveFaction}_${pieceName}.mp4`);
  const spec = getFinisherSpec(effectiveFaction, pieceType);

  const [hasMp4, setHasMp4] = useState<boolean>(() => mp4Cache.get(videoUrl) ?? false);
  const [videoReady, setVideoReady] = useState(false);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const completedRef = useRef(false);
  const onCompleteRef = useRef(onComplete);
  onCompleteRef.current = onComplete;

  const triggerComplete = useCallback(() => {
    if (completedRef.current) return;
    completedRef.current = true;
    onCompleteRef.current?.();
  }, []);

  useEffect(() => {
    completedRef.current = false;
  }, [faction, pieceType]);

  useEffect(() => {
    if (!allowSkip || (!fullscreen && !onComplete)) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        triggerComplete();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [allowSkip, fullscreen, onComplete, triggerComplete]);

  useEffect(() => {
    if (mp4Cache.has(videoUrl)) {
      setHasMp4(mp4Cache.get(videoUrl)!);
      return;
    }
    let active = true;
    const controller = new AbortController();
    const timeoutId = window.setTimeout(() => controller.abort(), 350);

    fetch(videoUrl, { method: 'HEAD', signal: controller.signal })
      .then((res) => {
        const ct = res.headers.get('content-type') ?? '';
        const ok = res.ok && ct.startsWith('video/') && !ct.includes('text/html');
        mp4Cache.set(videoUrl, ok);
        if (active) setHasMp4(ok);
      })
      .catch(() => {
        mp4Cache.set(videoUrl, false);
        if (active) setHasMp4(false);
      })
      .finally(() => window.clearTimeout(timeoutId));

    return () => {
      active = false;
      window.clearTimeout(timeoutId);
      controller.abort();
    };
  }, [videoUrl]);

  useEffect(() => {
    const vid = videoRef.current;
    if (!hasMp4 || !vid) return;
    const playAttempt = vid.play();
    if (playAttempt && typeof playAttempt.catch === 'function') {
      playAttempt.catch(() => {
        vid.muted = true;
        void vid.play().catch(() => {
          setHasMp4(false);
        });
      });
    }
  }, [hasMp4]);

  const containerClass = hudOnly
    ? 'pointer-events-none fixed inset-0 z-[9999] h-screen w-screen overflow-hidden'
    : fullscreen
    ? 'fixed inset-0 z-[9999] h-screen w-screen overflow-hidden bg-[#050811]'
    : `relative overflow-hidden rounded-xl border border-white/15 bg-[#070a11] shadow-2xl ${className}`;

  return (
    <div
      data-testid="checkmate-execution-player"
      className={containerClass}
    >
      {/* Instant Starting Keyframe when playing MP4 (zero black frame) */}
      {!hudOnly && hasMp4 && (
        <img
          src={keyframeUrl}
          alt={spec.title}
          className={`absolute inset-0 h-full w-full object-cover transition-opacity duration-300 ${
            videoReady ? 'opacity-0' : 'opacity-100'
          }`}
        />
      )}

      {/* Veo 3 Video when placed in public/assets/cinematics/, else dedicated 3.5s real-time 3D sequence */}
      {!hudOnly && (hasMp4 ? (
        <video
          ref={videoRef}
          src={videoUrl}
          autoPlay
          playsInline
          muted={muted}
          onCanPlay={() => setVideoReady(true)}
          onEnded={triggerComplete}
          onError={() => setHasMp4(false)}
          className="relative z-10 h-full w-full object-cover"
        />
      ) : (
        <div className="relative z-10 h-full w-full">
          <CheckmateCinemaStage3D
            attackerFaction={faction}
            attackerPiece={pieceType}
            defenderFaction={defenderFaction}
            attackerColor={attackerColor}
            durationMs={3500}
            onComplete={triggerComplete}
            className="h-full w-full"
          />
        </div>
      ))}

      {fullscreen && (
        <div className="pointer-events-none absolute inset-0 z-[15] overflow-hidden" aria-hidden="true">
          <div
            className="absolute inset-0"
            style={{
              background: `radial-gradient(ellipse at 50% 48%, transparent 34%, rgba(3, 5, 10, 0.48) 100%), linear-gradient(90deg, ${CINEMA_ACCENTS[faction]}13, transparent 24%, transparent 76%, ${CINEMA_ACCENTS[faction]}13)`,
            }}
          />
          <div
            className="cinema-matte-top absolute inset-x-0 top-0 h-[clamp(30px,6.5vh,68px)] border-b bg-[#05070b]/95 shadow-[0_8px_32px_rgba(0,0,0,0.38)]"
            style={{ borderColor: `${CINEMA_ACCENTS[faction]}45` }}
          />
          <div
            className="cinema-matte-bottom absolute inset-x-0 bottom-0 h-[clamp(30px,6.5vh,68px)] border-t bg-[#05070b]/95 shadow-[0_-8px_32px_rgba(0,0,0,0.38)]"
            style={{ borderColor: `${CINEMA_ACCENTS[faction]}45` }}
          />
          <div
            className="absolute inset-x-[9%] top-[6.5vh] h-px opacity-45"
            style={{ background: `linear-gradient(90deg, transparent, ${CINEMA_ACCENTS[faction]}, transparent)` }}
          />
          <div className="cinema-impact-flash absolute inset-0 bg-white mix-blend-screen" />
        </div>
      )}

      {/* Cinematic Top-Left Callout */}
      <div className="pointer-events-none absolute top-5 left-5 z-20 rounded-xl border border-white/12 bg-slate-950/75 px-4 py-2.5 backdrop-blur-md">
        <div className="text-[10px] font-black uppercase tracking-[0.24em] text-amber-300">
          JAQUE MATE · EJECUCIÓN 3D
        </div>
        <div className="mt-0.5 text-sm font-black uppercase tracking-wider text-white">
          {spec.title}
        </div>
        <div className="text-[11px] font-medium text-slate-300">{spec.subtitle}</div>
      </div>

      {/* Discreet Bottom-Right Skip Control */}
      {allowSkip && (fullscreen || onComplete) && (
        <button
          type="button"
          data-testid="skip-checkmate-cinematic"
          onClick={triggerComplete}
          className="pointer-events-auto absolute bottom-5 right-5 z-30 rounded-xl border border-white/20 bg-slate-950/80 px-4 py-2 text-xs font-bold tracking-wide text-slate-200 backdrop-blur-md transition hover:border-white/40 hover:bg-slate-900 hover:text-white cursor-pointer"
        >
          Saltar cinemática [ESC]
        </button>
      )}
    </div>
  );
};
