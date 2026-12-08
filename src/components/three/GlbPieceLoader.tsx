import { publicAsset } from '../../config/assets';
import React, { Component, Suspense, useMemo } from 'react';
import { useGLTF } from '@react-three/drei';
import * as THREE from 'three';
import type { Color, FactionId, PieceType } from '../../engine/types';

export interface GlbPieceProps {
  faction: FactionId;
  pieceType: PieceType;
  color: Color;
  overpowered?: boolean;
  fallback: React.ReactNode;
}

const PIECE_NAME_MAP: Record<PieceType, string> = {
  p: 'pawn',
  n: 'knight',
  b: 'bishop',
  r: 'rook',
  q: 'queen',
  k: 'king',
};

/**
 * Expected path convention for external Meshy.ai / Tripo3D / Sketchfab .glb assets:
 *   public/assets/models/<piece>_<faction>.glb
 * Example:
 *   public/assets/models/knight_future.glb
 */
export function getExpectedGlbPath(faction: FactionId, pieceType: PieceType): string {
  const f = faction === 'classic' ? 'classic' : faction;
  return publicAsset(`/assets/models/${PIECE_NAME_MAP[pieceType]}_${f}.glb`);
}

export function createPhysicalFactionMaterial(
  faction: FactionId,
  color: Color,
  overpowered = false
): THREE.MeshPhysicalMaterial {
  if (color === 'b') {
    const emissive =
      faction === 'future'
        ? '#e11d48'
        : faction === 'medieval'
        ? '#b45309'
        : faction === 'alien'
        ? '#7c3aed'
        : '#7f1d1d';
    return new THREE.MeshPhysicalMaterial({
      color: new THREE.Color('#141821'),
      metalness: 0.62,
      roughness: 0.28,
      clearcoat: 0.75,
      clearcoatRoughness: 0.18,
      emissive: new THREE.Color(emissive),
      emissiveIntensity: overpowered ? 0.55 : 0.22,
      envMapIntensity: 1.35,
    });
  }

  const baseColor =
    faction === 'medieval'
      ? '#f3ead8'
      : faction === 'alien'
      ? '#e6f4ef'
      : '#f1f5f9';
  const emissive =
    faction === 'future'
      ? '#06b6d4'
      : faction === 'medieval'
      ? '#d97706'
      : faction === 'alien'
      ? '#10b981'
      : '#475569';

  return new THREE.MeshPhysicalMaterial({
    color: new THREE.Color(baseColor),
    metalness: faction === 'future' ? 0.7 : 0.25,
    roughness: 0.24,
    clearcoat: 0.85,
    clearcoatRoughness: 0.15,
    emissive: new THREE.Color(emissive),
    emissiveIntensity: overpowered ? 0.5 : 0.16,
    envMapIntensity: 1.4,
  });
}

class GlbErrorBoundary extends Component<
  { fallback: React.ReactNode; children: React.ReactNode },
  { hasError: boolean }
> {
  state = { hasError: false };
  static getDerivedStateFromError() {
    return { hasError: true };
  }
  render() {
    if (this.state.hasError) return this.props.fallback;
    return this.props.children;
  }
}

const GlbMeshInner: React.FC<{
  url: string;
  faction: FactionId;
  color: Color;
  overpowered?: boolean;
}> = ({ url, faction, color, overpowered }) => {
  const gltf = useGLTF(url);
  const cloned = useMemo(() => {
    const root = gltf.scene.clone(true);
    const mat = createPhysicalFactionMaterial(faction, color, overpowered);
    root.traverse((obj) => {
      if ((obj as THREE.Mesh).isMesh) {
        const m = obj as THREE.Mesh;
        m.castShadow = true;
        m.receiveShadow = true;
        m.material = mat;
      }
    });
    return root;
  }, [gltf.scene, faction, color, overpowered]);

  return <primitive object={cloned} />;
};

/**
 * Dynamic .glb loader with automatic fallback to procedural geometry
 * when external Meshy/Tripo3D .glb files are not yet placed in public/assets/models/.
 */
export const GlbPieceLoader: React.FC<GlbPieceProps> = ({
  faction,
  pieceType,
  color,
  overpowered = false,
  fallback,
}) => {
  const url = getExpectedGlbPath(faction, pieceType);
  return (
    <GlbErrorBoundary fallback={fallback}>
      <Suspense fallback={fallback}>
        <GlbMeshInner
          url={url}
          faction={faction}
          color={color}
          overpowered={overpowered}
        />
      </Suspense>
    </GlbErrorBoundary>
  );
};
