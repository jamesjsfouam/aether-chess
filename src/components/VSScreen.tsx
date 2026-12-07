import React, { useEffect, useRef } from 'react';
import { motion } from 'framer-motion';
import * as THREE from 'three';
import { soundEngine } from '../audio/soundEngine';
import { BOSS_TIERS, DIFFICULTIES, FACTIONS } from '../engine/factions';
import type { BossLevel, DifficultyId, FactionId, GameMode } from '../engine/types';
import { OverpoweredSurgeIcon } from './icons/CustomIcons';
import { createDynamic3DPieceGroup, disposeDynamicPieceGroup } from './three/DynamicPieceLoader';

interface Props {
  faction: Exclude<FactionId, 'classic'>;
  opponentFaction?: FactionId;
  isMixed: boolean;
  gameMode: GameMode;
  commander?: string;
  difficulty: DifficultyId;
  bossLevel: BossLevel;
  onComplete: () => void;
}

export const VSScreen: React.FC<Props> = ({
  faction,
  opponentFaction = 'classic',
  isMixed,
  gameMode,
  commander,
  difficulty,
  bossLevel,
  onComplete,
}) => {
  const stageRef = useRef<HTMLDivElement | null>(null);
  const onCompleteRef = useRef(onComplete);
  onCompleteRef.current = onComplete;

  useEffect(() => {
    soundEngine.playStamp();
    const timer = window.setTimeout(() => onCompleteRef.current(), 1500);
    return () => window.clearTimeout(timer);
  }, []);

  // Real-time 3D dual-King face-off
  useEffect(() => {
    const container = stageRef.current;
    if (!container) return;

    let raf = 0;
    let renderer: THREE.WebGLRenderer | null = null;
    const kings: THREE.Group[] = [];
    try {
      const w = container.clientWidth || 680;
      const h = container.clientHeight || 220;

      const scene = new THREE.Scene();
      const camera = new THREE.PerspectiveCamera(38, w / h, 0.1, 50);
      camera.position.set(0, 1.8, 4.8);
      camera.lookAt(0, 0.65, 0);

      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
      renderer.setSize(w, h);
      renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
      container.innerHTML = '';
      container.appendChild(renderer.domElement);

      scene.add(new THREE.AmbientLight(0xffffff, 0.65));

      const leftLight = new THREE.DirectionalLight(0x38bdf8, 1.9);
      leftLight.position.set(-4, 4, 3);
      scene.add(leftLight);

      const rightLight = new THREE.DirectionalLight(0xf43f5e, 1.9);
      rightLight.position.set(4, 4, -2);
      scene.add(rightLight);

      const playerKing = createDynamic3DPieceGroup('k', faction, 'w', gameMode === 'overpowered');
      playerKing.position.set(-1.35, 0, 0);
      playerKing.rotation.y = Math.PI / 5;
      scene.add(playerKing);
      kings.push(playerKing);

      const rivalKing = createDynamic3DPieceGroup('k', opponentFaction, 'b', gameMode === 'overpowered');
      rivalKing.position.set(1.35, 0, 0);
      rivalKing.rotation.y = -Math.PI / 5;
      scene.add(rivalKing);
      kings.push(rivalKing);

      const animate = () => {
        playerKing.rotation.y += 0.015;
        rivalKing.rotation.y -= 0.015;
        renderer?.render(scene, camera);
        raf = requestAnimationFrame(animate);
      };
      raf = requestAnimationFrame(animate);
    } catch {
      // Fallback gracefully if WebGL context is unavailable
    }

    return () => {
      if (raf) cancelAnimationFrame(raf);
      kings.forEach(disposeDynamicPieceGroup);
      renderer?.dispose();
      renderer?.forceContextLoss();
      renderer?.domElement.remove();
    };
  }, [faction, opponentFaction, gameMode]);

  const fMeta = FACTIONS[faction];
  const oppTitle =
    commander ?? (gameMode === 'overpowered'
      ? `AETHER ENGINE · ${BOSS_TIERS[bossLevel].shortLabel}`
      : `AETHER ENGINE · ${DIFFICULTIES[difficulty].label}`);

  const oppSub =
    gameMode === 'overpowered'
      ? BOSS_TIERS[bossLevel].eloLabel
      : DIFFICULTIES[difficulty].eloLabel;

  return (
    <div
      onClick={() => onCompleteRef.current()}
      className="fixed inset-0 z-50 flex flex-col items-center justify-center overflow-hidden bg-[#070b12] text-[#dad8d6] cursor-pointer"
    >
      <div
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            'linear-gradient(125deg, rgba(16,22,34,0.96) 0%, rgba(16,22,34,0.96) 49.5%, rgba(28,16,22,0.96) 50.5%, rgba(10,12,16,0.98) 100%)',
        }}
      />

      {/* 3D Dual-King Stage */}
      <div ref={stageRef} className="relative z-10 h-[210px] w-full max-w-2xl" />

      <div className="relative z-10 mt-2 flex w-full max-w-4xl flex-col md:flex-row items-center justify-between gap-5 px-6">
        <motion.div
          initial={{ x: -70, opacity: 0 }}
          animate={{ x: 0, opacity: 1 }}
          transition={{ duration: 0.35, ease: 'easeOut' }}
          className="hud-panel flex-1 rounded-md p-5 text-center w-full"
        >
          <div className="text-[11px] font-bold uppercase tracking-[0.2em] text-[#a3d160]">
            TU EJÉRCITO
          </div>
          <div className="font-display mt-1 text-xl font-black text-white">
            {isMixed ? 'Mazo Mixto' : fMeta.name}
          </div>
          <div className="mt-1 inline-flex items-center gap-1 text-xs text-[#989590]">
            {gameMode === 'overpowered' ? (
              <>
                <OverpoweredSurgeIcon className="h-3.5 w-3.5 text-amber-400" />
                <span>Modo Overpowered</span>
              </>
            ) : (
              <span>Modo Táctico</span>
            )}
          </div>
        </motion.div>

        <motion.div
          initial={{ scale: 2.0, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ type: 'spring', stiffness: 420, damping: 20 }}
          className="flex shrink-0 flex-col items-center"
        >
          <span className="font-display text-3xl font-black tracking-widest text-white">VS</span>
        </motion.div>

        <motion.div
          initial={{ x: 70, opacity: 0 }}
          animate={{ x: 0, opacity: 1 }}
          transition={{ duration: 0.35, ease: 'easeOut' }}
          className="hud-panel flex-1 rounded-md p-5 text-center w-full"
        >
          <div className="text-[11px] font-bold uppercase tracking-[0.2em] text-rose-400">
            RIVAL
          </div>
          <div className="font-display mt-1 text-xl font-black text-white">{oppTitle}</div>
          <div className="mt-1 text-xs font-mono tabular-nums text-[#989590]">{oppSub}</div>
        </motion.div>
      </div>
    </div>
  );
};
