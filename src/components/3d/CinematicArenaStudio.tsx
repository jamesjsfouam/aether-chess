import { publicAsset } from '../../config/assets';
import React, { useMemo } from 'react';
import { Canvas } from '@react-three/fiber';
import { Environment } from '@react-three/drei';
import { Bloom, EffectComposer } from '@react-three/postprocessing';
import * as THREE from 'three';
import type { FactionId, PieceType } from '../../engine/types';
import { DynamicPieceLoader } from '../three/DynamicPieceLoader';
import { PieceAmbientParticles } from '../three/PieceAmbientParticles';

export interface CinematicArenaStudioProps {
  attackerFaction: Exclude<FactionId, 'classic'>;
  attackerPiece: PieceType;
  defenderFaction?: FactionId;
  className?: string;
}

const ArenaBoardScene: React.FC<{
  attackerFaction: Exclude<FactionId, 'classic'>;
  attackerPiece: PieceType;
  defenderFaction: FactionId;
}> = ({ attackerFaction, attackerPiece, defenderFaction }) => {
  const squares = useMemo(() => {
    const list: { x: number; z: number; dark: boolean }[] = [];
    for (let r = 0; r < 8; r++) {
      for (let c = 0; c < 8; c++) {
        list.push({ x: c - 3.5, z: r - 3.5, dark: (r + c) % 2 === 1 });
      }
    }
    return list;
  }, []);

  return (
    <>
      <color attach="background" args={['#070a11']} />
      <fogExp2 attach="fog" args={['#070a11', 0.085]} />

      {/* Fixed 3-Point Studio Lighting */}
      <directionalLight position={[0, 7, 1.5]} intensity={1.5} color="#f8fafc" castShadow />
      <directionalLight position={[-2.5, 3.2, -5.5]} intensity={1.2} color="#38bdf8" />
      <ambientLight intensity={0.28} />

      <Environment files={publicAsset('/assets/hdri/studio_small_08_1k.hdr')} environmentIntensity={0.85} />

      {/* Master Obsidian & Anodized Metal Chessboard */}
      <group position={[0, 0, 0]}>
        {/* Cyan-tinted beveled outer frame */}
        <mesh position={[0, -0.14, 0]} receiveShadow>
          <boxGeometry args={[8.56, 0.24, 8.56]} />
          <meshStandardMaterial
            color="#1e3a5f"
            metalness={0.85}
            roughness={0.28}
            emissive="#0c4a6e"
            emissiveIntensity={0.35}
          />
        </mesh>

        {squares.map((sq, idx) => (
          <mesh key={idx} position={[sq.x, -0.02, sq.z]} receiveShadow>
            <boxGeometry args={[0.985, 0.04, 0.985]} />
            <meshStandardMaterial
              color={sq.dark ? '#090d16' : '#182030'}
              metalness={0.55}
              roughness={0.34}
            />
          </mesh>
        ))}

        {/* Hero Attacker Piece (left/center foreground, y = 0) */}
        <group
          position={[-0.75, 0, 1.25]}
          rotation={[0, attackerPiece === 'n' ? 0.55 : 0.22, 0]}
        >
          <DynamicPieceLoader
            faction={attackerFaction}
            pieceType={attackerPiece}
            color="w"
            overpowered
          />
          <PieceAmbientParticles faction={attackerFaction} count={20} radius={0.44} />
        </group>

        {/* Enemy King (back-right target square, y = 0) */}
        <group position={[1.35, 0, -1.35]} rotation={[0, -0.35, 0]}>
          <DynamicPieceLoader
            faction={defenderFaction === 'classic' ? 'medieval' : defenderFaction}
            pieceType="k"
            color="b"
          />
        </group>
      </group>
      <EffectComposer>
        <Bloom mipmapBlur luminanceThreshold={1.05} intensity={0.55} />
      </EffectComposer>
    </>
  );
};

export const CinematicArenaStudio: React.FC<CinematicArenaStudioProps> = ({
  attackerFaction,
  attackerPiece,
  defenderFaction = 'medieval',
  className = 'h-full w-full',
}) => {
  return (
    <div className={className}>
      <Canvas
        shadows
        dpr={[1, 2]}
        camera={{ position: [-2.15, 1.05, 3.65], fov: 36 }}
        gl={{
          antialias: true,
          toneMapping: THREE.ACESFilmicToneMapping,
          toneMappingExposure: 1.08,
        }}
        onCreated={({ camera }) => {
          camera.lookAt(0.35, 0.45, -0.25);
        }}
      >
        <ArenaBoardScene
          attackerFaction={attackerFaction}
          attackerPiece={attackerPiece}
          defenderFaction={defenderFaction}
        />
      </Canvas>
    </div>
  );
};
