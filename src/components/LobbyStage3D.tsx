import React, { Component, useEffect, useLayoutEffect, useRef } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { Environment, Float, Sparkles } from '@react-three/drei';
import { Bloom, EffectComposer, Vignette } from '@react-three/postprocessing';
import { useReducedMotion } from 'framer-motion';
import gsap from 'gsap';
import * as THREE from 'three';
import type { FactionId } from '../engine/types';
import { DynamicPieceLoader, preloadMatchGlbScenes } from './three/DynamicPieceLoader';
import { PieceAmbientParticles } from './three/PieceAmbientParticles';

interface LobbyStage3DProps {
  faction: Exclude<FactionId, 'classic'>;
}

const FACTION_LIGHT_COLORS: Record<Exclude<FactionId, 'classic'>, string> = {
  future: '#38bdf8',
  medieval: '#fbbf24',
  alien: '#34d399',
};

const FACTION_SPARK_COLORS: Record<Exclude<FactionId, 'classic'>, string> = {
  future: '#22d3ee',
  medieval: '#f59e0b',
  alien: '#a855f7',
};

class WebGLBoundary extends Component<
  { children: React.ReactNode },
  { hasError: boolean }
> {
  state = { hasError: false };
  static getDerivedStateFromError() {
    return { hasError: true };
  }
  render() {
    if (this.state.hasError) return null;
    return this.props.children;
  }
}

const KingPedestal: React.FC<{
  faction: Exclude<FactionId, 'classic'>;
  position: [number, number, number];
  highlighted: boolean;
}> = ({ faction, position, highlighted }) => {
  const groupRef = useRef<THREE.Group | null>(null);

  useEffect(() => {
    const targetScale = highlighted ? 1.38 : 1.05;
    if (groupRef.current) {
      gsap.to(groupRef.current.scale, {
        x: targetScale,
        y: targetScale,
        z: targetScale,
        duration: 0.65,
        ease: 'power3.out',
      });
    }
  }, [highlighted]);

  useFrame((_, delta) => {
    if (groupRef.current) {
      groupRef.current.rotation.y += delta * (highlighted ? 0.55 : 0.25);
    }
  });

  return (
    <Float speed={1.5} rotationIntensity={0.08} floatIntensity={0.28}>
      <group position={position} ref={groupRef}>
        <DynamicPieceLoader
          faction={faction}
          pieceType="k"
          color="w"
          overpowered={highlighted}
        />
        {highlighted && <PieceAmbientParticles faction={faction} count={24} radius={0.5} />}
      </group>
    </Float>
  );
};

const MonumentalBoard: React.FC<{ faction: Exclude<FactionId, 'classic'>; effects: boolean }> = ({
  faction, effects,
}) => {
  const boardRef = useRef<THREE.Group | null>(null);
  const keyLightRef = useRef<THREE.PointLight | null>(null);
  const rimLightRef = useRef<THREE.DirectionalLight | null>(null);

  useEffect(() => {
    const targetHex = new THREE.Color(FACTION_LIGHT_COLORS[faction]);
    if (keyLightRef.current) {
      gsap.to(keyLightRef.current.color, {
        r: targetHex.r,
        g: targetHex.g,
        b: targetHex.b,
        duration: 0.8,
        ease: 'power2.out',
      });
    }
    if (rimLightRef.current) {
      gsap.to(rimLightRef.current.color, {
        r: targetHex.r,
        g: targetHex.g,
        b: targetHex.b,
        duration: 0.8,
        ease: 'power2.out',
      });
    }
  }, [faction]);

  useFrame((state) => {
    if (boardRef.current) {
      boardRef.current.rotation.y =
        Math.sin(state.clock.elapsedTime * 0.14) * 0.12 - 0.18;
    }
  });

  const tilesRef = useRef<THREE.InstancedMesh | null>(null);
  useLayoutEffect(() => {
    const tiles = tilesRef.current;
    if (!tiles) return;
    const transform = new THREE.Matrix4();
    const light = new THREE.Color('#2b3342');
    const dark = new THREE.Color('#18202c');
    for (let i = 0; i < 64; i++) {
      const row = Math.floor(i / 8);
      const col = i % 8;
      tiles.setMatrixAt(i, transform.makeTranslation(col - 3.5, 0, row - 3.5));
      tiles.setColorAt(i, (row + col) % 2 ? dark : light);
    }
    tiles.instanceMatrix.needsUpdate = true;
    if (tiles.instanceColor) tiles.instanceColor.needsUpdate = true;
  }, []);

  return (
    <>
      <ambientLight intensity={0.35} />
      <directionalLight
        ref={rimLightRef}
        position={[5, 8, -4]}
        intensity={2.1}
        color={FACTION_LIGHT_COLORS[faction]}
      />
      <pointLight
        ref={keyLightRef}
        position={[0, 4.2, 3.2]}
        intensity={12}
        distance={18}
        color={FACTION_LIGHT_COLORS[faction]}
      />

      <group ref={boardRef} position={[0, -1.65, -2.2]} rotation={[0.16, -0.18, 0]}>
        {/* Architectural marble/obsidian frame */}
        <mesh position={[0, -0.18, 0]} receiveShadow>
          <boxGeometry args={[8.8, 0.28, 8.8]} />
          <meshStandardMaterial color="#0b0e14" metalness={0.65} roughness={0.35} />
        </mesh>

        <instancedMesh ref={tilesRef} args={[undefined, undefined, 64]} receiveShadow>
          <boxGeometry args={[0.98, 0.08, 0.98]} />
          <meshStandardMaterial metalness={0.35} roughness={0.42} />
        </instancedMesh>

        {/* Three Faction Kings illuminated in studio lighting */}
        <KingPedestal
          faction="future"
          position={[-2.4, 0.08, -0.4]}
          highlighted={faction === 'future'}
        />
        <KingPedestal
          faction="medieval"
          position={[0, 0.08, -0.8]}
          highlighted={faction === 'medieval'}
        />
        <KingPedestal
          faction="alien"
          position={[2.4, 0.08, -0.4]}
          highlighted={faction === 'alien'}
        />
      </group>

      {effects && <Sparkles
        count={65}
        scale={[12, 6, 8]}
        size={2.2}
        speed={0.35}
        opacity={0.55}
        color={FACTION_SPARK_COLORS[faction]}
      />}

      <Environment files="/assets/hdri/photo_studio_loft_hall_4k.exr" environmentIntensity={0.68} />
      {effects && <EffectComposer>
        <Bloom
          intensity={0.36}
          luminanceThreshold={1.18}
          luminanceSmoothing={0.25}
          mipmapBlur
        />
        <Vignette eskil={false} offset={0.25} darkness={0.62} />
      </EffectComposer>}
    </>
  );
};

export const LobbyStage3D: React.FC<LobbyStage3DProps> = ({ faction }) => {
  const reducedMotion = useReducedMotion();
  useEffect(() => {
    void preloadMatchGlbScenes(['future', 'medieval', 'alien']);
  }, []);
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-0 opacity-80"
    >
      <WebGLBoundary>
        <Canvas
          dpr={[1, 1.5]}
          frameloop={reducedMotion ? 'demand' : 'always'}
          camera={{ position: [0, 1.8, 7.2], fov: 42 }}
          gl={{ antialias: true, alpha: true, powerPreference: 'high-performance' }}
        >
          <MonumentalBoard faction={faction} effects={!reducedMotion} />
        </Canvas>
      </WebGLBoundary>
    </div>
  );
};
