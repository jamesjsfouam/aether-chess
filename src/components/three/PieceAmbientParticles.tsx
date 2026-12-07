import React, { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import type { FactionId } from '../../engine/types';

interface PieceAmbientParticlesProps {
  faction: FactionId;
  count?: number;
  radius?: number;
}

export const PieceAmbientParticles: React.FC<PieceAmbientParticlesProps> = ({
  faction,
  count = 22,
  radius = 0.42,
}) => {
  const pointsRef = useRef<THREE.Points | null>(null);

  const { positions, color } = useMemo(() => {
    const arr = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      const ang = (i / count) * Math.PI * 2;
      const r = radius * (0.55 + Math.random() * 0.5);
      arr[i * 3] = Math.cos(ang) * r;
      arr[i * 3 + 1] = 0.08 + Math.random() * 0.95;
      arr[i * 3 + 2] = Math.sin(ang) * r;
    }
    const c =
      faction === 'future'
        ? '#00e5ff'
        : faction === 'medieval'
        ? '#fbbf24'
        : '#00ff88';
    return { positions: arr, color: c };
  }, [faction, count, radius]);

  useFrame((state, delta) => {
    const pts = pointsRef.current;
    if (!pts) return;
    pts.rotation.y += delta * (faction === 'alien' ? 0.65 : 0.35);
    const attr = pts.geometry.getAttribute('position') as THREE.BufferAttribute;
    const t = state.clock.elapsedTime;
    for (let i = 0; i < count; i++) {
      let y = attr.getY(i);
      if (faction === 'future' || faction === 'medieval') {
        y += delta * 0.22;
        if (y > 1.15) y = 0.06;
      } else {
        y += Math.sin(t * 2 + i) * 0.002;
      }
      attr.setY(i, y);
    }
    attr.needsUpdate = true;
  });

  return (
    <points ref={pointsRef}>
      <bufferGeometry>
        <bufferAttribute
          attach="attributes-position"
          args={[positions, 3]}
        />
      </bufferGeometry>
      <pointsMaterial
        color={color}
        size={0.032}
        transparent
        opacity={0.78}
        depthWrite={false}
        blending={THREE.AdditiveBlending}
      />
    </points>
  );
};
