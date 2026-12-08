import { STUDIO_ENVIRONMENT } from '../config/assets';
import React, { useEffect, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import * as THREE from 'three';
import type { ArenaEnvironmentId, FactionId } from '../engine/types';
import { FACTIONS } from '../engine/factions';
import { ARENA_HDRI_MAP } from './three/ArenaEnvironmentBuilder';
import { preloadMatchGlbScenes } from './three/DynamicPieceLoader';
import { AlienEmblemIcon, FutureEmblemIcon, MedievalEmblemIcon } from './icons/CustomIcons';

interface Props {
  playerFaction: Exclude<FactionId, 'classic'>;
  opponentFaction: FactionId;
  arenaEnv: ArenaEnvironmentId;
  onReady: () => void;
}

const ARENA_LABELS: Record<ArenaEnvironmentId, string> = {
  orbital: 'Ciudadela Orbital',
  obsidian: 'Santuario de Obsidiana',
  hive: 'Nido Biomecánico',
  quantum: 'Archivo Cuántico',
  forge: 'Forja Estelar',
};

export const MatchLoadingScreen: React.FC<Props> = ({
  playerFaction,
  opponentFaction,
  arenaEnv,
  onReady,
}) => {
  const [progress, setProgress] = useState(0);
  const [phaseLabel, setPhaseLabel] = useState('Cargando modelos PBR 3D...');
  const onReadyRef = useRef(onReady);
  onReadyRef.current = onReady;
  const doneRef = useRef(false);

  useEffect(() => {
    let active = true;
    const updateProgress = (next: number) => {
      if (!active) return;
      setProgress((prev) => Math.max(prev, Math.min(100, next)));
    };
    const finish = () => {
      if (!active || doneRef.current) return;
      doneRef.current = true;
      updateProgress(100);
      setPhaseLabel('Arena compilada · Entrando al tablero');
      window.setTimeout(() => {
        if (active) onReadyRef.current();
      }, 220);
    };

    const safetyTimer = window.setTimeout(finish, 6500);

    (async () => {
      try {
        const factionsToLoad: FactionId[] =
          opponentFaction === playerFaction
            ? [playerFaction]
            : [playerFaction, opponentFaction];

        const loadedScenes = await preloadMatchGlbScenes(factionsToLoad, (loaded, total) => {
          if (!active) return;
          const pct = Math.min(72, Math.round((loaded / Math.max(1, total)) * 68) + 8);
          updateProgress(pct);
        });

        if (!active) return;
        setPhaseLabel('Cargando mapa HDRI y compilando shaders...');
        updateProgress(82);

        const hdrUrl = ARENA_HDRI_MAP[arenaEnv] ?? STUDIO_ENVIRONMENT;
        await fetch(hdrUrl).then((response) => response.arrayBuffer()).catch(() => null);
        if (!active) return;
        updateProgress(92);

        // Pre-compile WebGL shaders for loaded piece geometries to eliminate first-frame stutter
        try {
          const canvas = document.createElement('canvas');
          const glRenderer = new THREE.WebGLRenderer({ canvas, antialias: false });
          const tempScene = new THREE.Scene();
          const tempCam = new THREE.PerspectiveCamera(42, 1, 0.1, 50);
          tempCam.position.set(0, 5, 5);
          tempScene.add(new THREE.DirectionalLight(0xffffff, 1.5));
          for (const sc of loadedScenes.slice(0, 4)) {
            tempScene.add(sc.clone());
          }
          try {
            await glRenderer.compileAsync(tempScene, tempCam);
          } finally {
            glRenderer.dispose();
            glRenderer.forceContextLoss();
          }
        } catch {
          // Headless/context limit fallback
        }
      } finally {
        finish();
      }
    })();

    return () => {
      active = false;
      window.clearTimeout(safetyTimer);
    };
  }, [playerFaction, opponentFaction, arenaEnv]);

  const accent =
    playerFaction === 'future'
      ? '#38bdf8'
      : playerFaction === 'medieval'
      ? '#f59e0b'
      : '#10b981';

  return (
    <motion.div
      data-testid="match-loading-screen"
      initial={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.4, ease: 'easeOut' }}
      className="fixed inset-0 z-[70] flex flex-col items-center justify-center bg-[#121417]/97 px-6 text-[#F4F1EA] backdrop-blur-2xl"
      style={{
        backgroundImage:
          `radial-gradient(circle at 50% 42%, ${accent}1f 0%, transparent 56%), ` +
          'linear-gradient(rgba(42,47,58,0.22) 1px, transparent 1px), ' +
          'linear-gradient(90deg, rgba(42,47,58,0.22) 1px, transparent 1px)',
        backgroundSize: '100% 100%, 36px 36px, 36px 36px',
      }}
    >
      <div className="w-full max-w-md rounded-[2px] border border-[#2A2F3A] bg-[#1A1D23]/95 p-6 shadow-2xl">
        <div className="flex items-center gap-3.5">
          <div
            className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl border border-white/15 bg-white/5"
            style={{ color: accent }}
          >
            {playerFaction === 'future' ? (
              <FutureEmblemIcon className="h-7 w-7" />
            ) : playerFaction === 'medieval' ? (
              <MedievalEmblemIcon className="h-7 w-7" />
            ) : (
              <AlienEmblemIcon className="h-7 w-7" />
            )}
          </div>
          <div className="min-w-0 flex-1">
            <div className="text-[10px] font-black uppercase tracking-[0.22em] text-slate-400">
              {FACTIONS[playerFaction].name}
            </div>
            <h2 className="font-display truncate text-lg font-black text-white">
              {ARENA_LABELS[arenaEnv]}
            </h2>
          </div>
          <div
            className="font-mono text-2xl font-black tabular-nums"
            style={{ color: accent }}
          >
            {progress}%
          </div>
        </div>

        <div className="mt-5 h-[2px] w-full overflow-hidden rounded-[2px] bg-slate-900/90">
          <div
            className="h-full transition-all duration-150"
            style={{
              width: `${progress}%`,
              background: accent,
            }}
          />
        </div>

        <div className="mt-3 flex items-center justify-between text-[11px] font-medium text-slate-400">
          <span>{phaseLabel}</span>
        </div>
      </div>
    </motion.div>
  );
};
