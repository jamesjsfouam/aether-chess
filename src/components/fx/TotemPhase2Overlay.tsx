import React, { useEffect, useRef, useState } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { Sparkles } from '@react-three/drei';
import { motion } from 'framer-motion';
import gsap from 'gsap';
import confetti from 'canvas-confetti';
import * as Tone from 'tone';
import * as THREE from 'three';

interface TotemPhase2OverlayProps {
  bossTitle?: string;
  onComplete: () => void;
}

const SpinningTotem3D: React.FC = () => {
  const groupRef = useRef<THREE.Group | null>(null);

  useFrame((state, delta) => {
    if (groupRef.current) {
      groupRef.current.rotation.y += delta * 3.8;
      groupRef.current.rotation.z = Math.sin(state.clock.elapsedTime * 4) * 0.14;
      groupRef.current.position.y = Math.sin(state.clock.elapsedTime * 3) * 0.12;
    }
  });

  return (
    <group ref={groupRef} scale={1.15}>
      {/* Golden-cybernetic Totem torso */}
      <mesh position={[0, 0, 0]}>
        <boxGeometry args={[0.72, 1.05, 0.34]} />
        <meshStandardMaterial
          color="#fbbf24"
          metalness={0.85}
          roughness={0.2}
          emissive="#b45309"
          emissiveIntensity={0.45}
        />
      </mesh>
      {/* Totem head */}
      <mesh position={[0, 0.72, 0]}>
        <boxGeometry args={[0.58, 0.52, 0.38]} />
        <meshStandardMaterial
          color="#fde047"
          metalness={0.8}
          roughness={0.22}
          emissive="#d97706"
          emissiveIntensity={0.5}
        />
      </mesh>
      {/* Emerald Totem eyes */}
      <mesh position={[-0.14, 0.75, 0.2]}>
        <boxGeometry args={[0.12, 0.12, 0.04]} />
        <meshStandardMaterial
          color="#10b981"
          emissive="#34d399"
          emissiveIntensity={2.2}
        />
      </mesh>
      <mesh position={[0.14, 0.75, 0.2]}>
        <boxGeometry args={[0.12, 0.12, 0.04]} />
        <meshStandardMaterial
          color="#10b981"
          emissive="#34d399"
          emissiveIntensity={2.2}
        />
      </mesh>
      {/* Outstretched Totem wings */}
      <mesh position={[-0.64, 0.15, 0]} rotation={[0, 0, 0.22]}>
        <boxGeometry args={[0.56, 0.26, 0.22]} />
        <meshStandardMaterial color="#f59e0b" metalness={0.85} roughness={0.24} />
      </mesh>
      <mesh position={[0.64, 0.15, 0]} rotation={[0, 0, -0.22]}>
        <boxGeometry args={[0.56, 0.26, 0.22]} />
        <meshStandardMaterial color="#f59e0b" metalness={0.85} roughness={0.24} />
      </mesh>
      {/* Orbiting cyan/crimson overload ring */}
      <mesh rotation={[Math.PI / 2.4, 0.3, 0]}>
        <torusGeometry args={[1.15, 0.045, 12, 48]} />
        <meshStandardMaterial
          color="#38bdf8"
          emissive="#ef4444"
          emissiveIntensity={1.6}
        />
      </mesh>
    </group>
  );
};

async function playTotemActivationAudio() {
  if (typeof window === 'undefined') return;
  try {
    if (Tone.getContext().state !== 'running') {
      await Tone.start();
    }
    const now = Tone.now();
    const chime = new Tone.PolySynth(Tone.Synth, {
      oscillator: { type: 'triangle' },
    }).toDestination();
    chime.volume.value = -11;
    // Iconic ascending crystalline totem chord
    ['E5', 'G#5', 'B5', 'E6', 'G#6'].forEach((note, idx) => {
      chime.triggerAttackRelease(note, '8n', now + idx * 0.08);
    });
    const bass = new Tone.MembraneSynth().toDestination();
    bass.volume.value = -8;
    bass.triggerAttackRelease('E1', '2n', now + 0.45);
    window.setTimeout(() => {
      try {
        chime.dispose();
        bass.dispose();
      } catch {
        // Ignore
      }
    }, 2400);
  } catch {
    // Ignore audio context restrictions
  }
}

export const TotemPhase2Overlay: React.FC<TotemPhase2OverlayProps> = ({
  bossTitle = 'EL ARQUITECTO SUPREMO — FASE II: SOBRECARGA',
  onComplete,
}) => {
  const [act, setAct] = useState<'fakeout' | 'totem' | 'shockwave'>('fakeout');
  const onCompleteRef = useRef(onComplete);
  onCompleteRef.current = onComplete;

  useEffect(() => {
    const stage = document.getElementById('aether-board-stage');

    // Act 1 (0.0s - 0.8s): Fakeout zoom toward enemy King
    if (stage) {
      gsap.to(stage, {
        scale: 1.09,
        duration: 0.75,
        ease: 'power2.inOut',
      });
    }

    // Act 2 (0.8s - 2.2s): Totem of Undying activation + 360 spin + green/gold particles
    const tTotem = window.setTimeout(() => {
      setAct('totem');
      void playTotemActivationAudio();
      try {
        confetti({
          particleCount: 90,
          spread: 95,
          origin: { y: 0.5 },
          colors: ['#10b981', '#fbbf24', '#fde047', '#34d399'],
          disableForReducedMotion: true,
        });
      } catch {
        // Ignore
      }
      if (stage) {
        gsap.to(stage, {
          rotation: 360,
          scale: 1.02,
          duration: 1.25,
          ease: 'power3.inOut',
          onComplete: () => {
            gsap.set(stage, { rotation: 0 });
          },
        });
      }
    }, 800);

    // Act 3 (2.2s - 3.2s): Shockwave + Boss Phase II Health Bar
    const tShock = window.setTimeout(() => {
      setAct('shockwave');
      if (stage) {
        gsap.fromTo(
          stage,
          { x: -12, y: 8, scale: 1.04 },
          { x: 0, y: 0, scale: 1, duration: 0.55, ease: 'elastic.out(1.2, 0.3)' }
        );
      }
    }, 2200);

    const tDone = window.setTimeout(() => {
      if (stage) gsap.set(stage, { rotation: 0, scale: 1, x: 0, y: 0 });
      onCompleteRef.current();
    }, 3350);

    return () => {
      window.clearTimeout(tTotem);
      window.clearTimeout(tShock);
      window.clearTimeout(tDone);
      if (stage) gsap.set(stage, { rotation: 0, scale: 1, x: 0, y: 0 });
    };
  }, []);

  return (
    <div className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-slate-950/75 backdrop-blur-sm">
      {/* Dark Souls Boss Phase II Health Bar */}
      <motion.div
        initial={{ opacity: 0, y: -24 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: act === 'fakeout' ? 0.9 : 0, duration: 0.4 }}
        className="absolute top-6 w-full max-w-2xl px-4"
      >
        <div className="rounded-xl border border-rose-500/45 bg-slate-950/90 px-5 py-3 shadow-[0_0_35px_rgba(244,63,94,0.35)]">
          <div className="flex items-center justify-between text-[11px] font-black uppercase tracking-[0.2em] text-rose-300">
            <span>{bossTitle}</span>
            <span className="text-amber-300">TOTEM ACTIVADO</span>
          </div>
          <div className="mt-2 h-3 w-full overflow-hidden rounded-full border border-rose-500/40 bg-slate-900">
            <motion.div
              initial={{ width: '5%' }}
              animate={{ width: act === 'fakeout' ? '5%' : '100%' }}
              transition={{ duration: 1.1, ease: 'easeOut' }}
              className="h-full bg-gradient-to-r from-rose-600 via-red-500 to-amber-400"
            />
          </div>
        </div>
      </motion.div>

      {/* Center 3D Totem of Undying Stage */}
      {act !== 'fakeout' && (
        <motion.div
          initial={{ scale: 0.35, opacity: 0 }}
          animate={{ scale: act === 'shockwave' ? 1.25 : 1, opacity: 1 }}
          transition={{ duration: 0.45, ease: 'backOut' }}
          className="h-72 w-72 sm:h-80 sm:w-80"
        >
          <Canvas camera={{ position: [0, 0.2, 4.2], fov: 42 }} gl={{ alpha: true }}>
            <ambientLight intensity={0.75} />
            <directionalLight position={[4, 5, 4]} intensity={2.2} color="#fde047" />
            <pointLight position={[-3, -2, 3]} intensity={6} color="#10b981" />
            <SpinningTotem3D />
            <Sparkles count={60} scale={4.2} size={3} speed={0.8} color="#34d399" />
          </Canvas>
        </motion.div>
      )}

      {/* Phase Subtitle */}
      <motion.div
        key={act}
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        className="mt-2 rounded-full border border-amber-400/40 bg-slate-950/90 px-6 py-2 text-center"
      >
        <p className="font-display text-sm font-black uppercase tracking-[0.22em] text-amber-300 sm:text-base">
          {act === 'fakeout'
            ? 'JAQUE MATE DETECTADO...'
            : act === 'totem'
            ? 'TOTEM DE LA INMORTALIDAD ACTIVADO'
            : 'ONDA DE CHOQUE 3x3 · FASE II INICIADA'}
        </p>
      </motion.div>
    </div>
  );
};
