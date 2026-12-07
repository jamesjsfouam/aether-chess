import React, { Component, Suspense, useEffect, useMemo, useState } from 'react';
import { useGLTF } from '@react-three/drei';
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import type { Color, FactionId, PieceType } from '../../engine/types';
import { addFactionRim } from './FactionShaders';
import { disposeObjectResources, sharedGeometry } from './disposeResources';
import { create3DPieceGroup } from './pieceGeometries';
import { getFactionPbrMaps } from './ProceduralPbrTextures';

const PIECE_NAME_MAP: Record<PieceType, string> = {
  p: 'pawn',
  n: 'knight',
  b: 'bishop',
  r: 'rook',
  q: 'queen',
  k: 'king',
};

const ROLE_TARGET_HEIGHT: Record<PieceType, number> = {
  p: 0.78,
  n: 0.92,
  b: 0.92,
  r: 0.96,
  q: 1.12,
  k: 1.22,
};

export function getModelGlbUrl(faction: FactionId, pieceType: PieceType): string {
  return `/assets/models/${faction}_${PIECE_NAME_MAP[pieceType]}.glb`;
}

const availabilityCache = new Map<string, Promise<boolean>>();

export function checkGlbAvailable(url: string): Promise<boolean> {
  if (typeof window === 'undefined') return Promise.resolve(false);
  const cached = availabilityCache.get(url);
  if (cached) return cached;

  const p = fetch(url, { method: 'HEAD' })
    .then((res) => {
      if (!res.ok) return false;
      const ct = res.headers.get('content-type') ?? '';
      if (ct.includes('text/html')) return false;
      return true;
    })
    .catch(() => false);

  availabilityCache.set(url, p);
  return p;
}

export function createDualPbrMaterial(
  faction: FactionId,
  color: Color,
  overpowered = false
): THREE.MeshPhysicalMaterial {
  const maps = getFactionPbrMaps(faction);

  // High-albedo luminous White vs Deep Obsidian-Carbon Black with subtle faction edge
  if (color === 'w') {
    if (faction === 'classic') {
      return new THREE.MeshPhysicalMaterial({
        color: new THREE.Color('#f8fafc'),
        metalness: 0.24,
        roughness: 0.28,
        clearcoat: 0.68,
        clearcoatRoughness: 0.16,
        bumpMap: maps?.bumpMap ?? null,
        bumpScale: 0.008,
        roughnessMap: maps?.roughnessMap ?? null,
        emissive: new THREE.Color('#000000'),
        emissiveIntensity: 0,
        envMapIntensity: 1.35,
      });
    }
    if (faction === 'medieval') {
      return new THREE.MeshPhysicalMaterial({
        color: new THREE.Color('#f5efe6'),
        metalness: 0.35,
        roughness: 0.28,
        clearcoat: 0.68,
        clearcoatRoughness: 0.16,
        bumpMap: maps?.bumpMap ?? null,
        bumpScale: 0.012,
        roughnessMap: maps?.roughnessMap ?? null,
        emissive: new THREE.Color('#451a03'),
        emissiveIntensity: overpowered ? 0.14 : 0.06,
        envMapIntensity: 1.35,
      });
    }
    if (faction === 'alien') {
      return new THREE.MeshPhysicalMaterial({
        color: new THREE.Color('#eefaf6'),
        metalness: 0.35,
        roughness: 0.26,
        clearcoat: 0.9,
        clearcoatRoughness: 0.12,
        iridescence: 0.45,
        iridescenceIOR: 1.35,
        bumpMap: maps?.bumpMap ?? null,
        bumpScale: 0.012,
        roughnessMap: maps?.roughnessMap ?? null,
        emissive: new THREE.Color('#064e3b'),
        emissiveIntensity: overpowered ? 0.18 : 0.1,
        envMapIntensity: 1.35,
      });
    }
    return new THREE.MeshPhysicalMaterial({
      color: new THREE.Color('#f1f5f9'),
      metalness: 0.35,
      roughness: 0.28,
      clearcoat: 0.68,
      clearcoatRoughness: 0.16,
      map: maps?.map ?? null,
      bumpMap: maps?.bumpMap ?? null,
      bumpScale: 0.01,
      roughnessMap: maps?.roughnessMap ?? null,
      emissive: new THREE.Color('#082f49'),
      emissiveIntensity: overpowered ? 0.14 : 0.08,
      envMapIntensity: 1.35,
    });
  }

  // Black Army: Deep Obsidian-Carbon Steel (#0b1120) with subtle faction emissive edge
  if (faction === 'classic') {
    return new THREE.MeshPhysicalMaterial({
      color: new THREE.Color('#0b1120'),
      metalness: 0.65,
      roughness: 0.22,
      clearcoat: 0.85,
      clearcoatRoughness: 0.12,
      bumpMap: maps?.bumpMap ?? null,
      bumpScale: 0.008,
      roughnessMap: maps?.roughnessMap ?? null,
      emissive: new THREE.Color('#1e293b'),
      emissiveIntensity: 0.2,
      envMapIntensity: 1.5,
    });
  }
  if (faction === 'medieval') {
    return new THREE.MeshPhysicalMaterial({
      color: new THREE.Color('#0b1120'),
      metalness: 0.65,
      roughness: 0.22,
      clearcoat: 0.85,
      clearcoatRoughness: 0.12,
      bumpMap: maps?.bumpMap ?? null,
      bumpScale: 0.014,
      roughnessMap: maps?.roughnessMap ?? null,
      emissive: new THREE.Color('#9a3412'),
      emissiveIntensity: overpowered ? 0.35 : 0.24,
      envMapIntensity: 1.5,
    });
  }
  if (faction === 'alien') {
    return new THREE.MeshPhysicalMaterial({
      color: new THREE.Color('#0b1120'),
      metalness: 0.65,
      roughness: 0.2,
      clearcoat: 1.0,
      clearcoatRoughness: 0.08,
      iridescence: 0.65,
      iridescenceIOR: 1.4,
      bumpMap: maps?.bumpMap ?? null,
      bumpScale: 0.014,
      roughnessMap: maps?.roughnessMap ?? null,
      emissive: new THREE.Color('#581c87'),
      emissiveIntensity: overpowered ? 0.38 : 0.25,
      envMapIntensity: 1.5,
    });
  }
  return new THREE.MeshPhysicalMaterial({
    color: new THREE.Color('#0b1120'),
    metalness: 0.65,
    roughness: 0.22,
    clearcoat: 0.85,
    clearcoatRoughness: 0.12,
    bumpMap: maps?.bumpMap ?? null,
    bumpScale: 0.012,
    roughnessMap: maps?.roughnessMap ?? null,
    emissive: new THREE.Color('#0e7490'),
    emissiveIntensity: overpowered ? 0.35 : 0.22,
    envMapIntensity: 1.5,
  });
}

/**
 * Normalizes any external .glb scene so its bounding-box base rests cleanly at y = 0,
 * centered on (0, 0), scaled proportionally to its chess role, preserving emissive details
 * and adding a subtle White vs Black pedestal ring for instant board readability.
 */
export function normalizeGlbScene(
  sourceScene: THREE.Object3D,
  faction: FactionId,
  pieceType: PieceType,
  color: Color,
  overpowered = false
): THREE.Group {
  const wrapper = new THREE.Group();
  const root = sourceScene.clone(true);
  const bodyMat = createDualPbrMaterial(faction, color, overpowered);

  const blackRim = { classic: '#94a3b8', future: '#38bdf8', medieval: '#f59e0b', alien: '#a855f7' };
  if (color === 'b') addFactionRim(bodyMat, blackRim[faction]);

  root.traverse((obj) => {
    if ((obj as THREE.Mesh).isMesh) {
      const m = obj as THREE.Mesh;
      m.castShadow = true;
      m.receiveShadow = true;
      if (m.geometry) {
        sharedGeometry.add(m.geometry);
        if (!m.geometry.hasAttribute('normal')) m.geometry.computeVertexNormals();
      }
      if (faction === 'classic') {
        m.material = bodyMat;
      } else {
        const existing = m.material as THREE.MeshStandardMaterial | undefined;
        const isEmissiveDetail =
          existing &&
          existing.emissive &&
          (existing.emissive.r > 0.05 ||
            existing.emissive.g > 0.05 ||
            existing.emissive.b > 0.05);
        const isGoldTrim =
          existing &&
          existing.color &&
          existing.metalness > 0.9 &&
          existing.color.r > 0.7 &&
          existing.color.g > 0.4;

        if (isEmissiveDetail && existing) {
          const detail = existing.clone();
          detail.toneMapped = true;
          detail.emissiveIntensity = Math.min(1.25, Math.max(existing.emissiveIntensity, 0.9));
          m.material = detail;
        } else {
          m.material = isGoldTrim ? existing.clone() : bodyMat;
        }
      }
    }
  });

  const initialBox = new THREE.Box3().setFromObject(root);
  const size = new THREE.Vector3();
  initialBox.getSize(size);
  const maxY = Math.max(0.001, size.y);
  const scaleFactor = ROLE_TARGET_HEIGHT[pieceType] / maxY;
  root.scale.setScalar(scaleFactor);
  if (pieceType === 'n' && color === 'w') {
    root.rotation.y = Math.PI;
  }

  root.updateMatrixWorld(true);
  const scaledBox = new THREE.Box3().setFromObject(root);
  const center = new THREE.Vector3();
  scaledBox.getCenter(center);

  root.position.set(-center.x, -scaledBox.min.y, -center.z);
  wrapper.add(root);

  // Crisp diegetic pedestal ring at y = 0.02 for instant (<0.2s) White vs. Black readability
  const collarColor = color === 'w' ? '#f8fafc' : '#16202e';
  const collar = new THREE.Mesh(
    new THREE.TorusGeometry(0.32, 0.022, 12, 36),
    new THREE.MeshStandardMaterial({
      color: collarColor,
      emissive: color === 'w' ? '#dbeafe' : blackRim[faction],
      emissiveIntensity: color === 'w' ? 0.42 : 0.25,
      roughness: 0.22,
      metalness: color === 'w' ? 0.2 : 0.3,
    })
  );
  collar.name = '__pedestalRing';
  collar.rotation.x = Math.PI / 2;
  collar.position.y = 0.02;
  wrapper.add(collar);

  return wrapper;
}

const rawLoader = new GLTFLoader();
const rawSceneCache = new Map<string, Promise<THREE.Object3D | null>>();

export function fetchValidatedGlbScene(url: string): Promise<THREE.Object3D | null> {
  if (typeof window === 'undefined') return Promise.resolve(null);
  const cached = rawSceneCache.get(url);
  if (cached) return cached;

  const p = fetch(url)
    .then(async (res) => {
      if (!res.ok) return null;
      const ct = res.headers.get('content-type') ?? '';
      if (ct.includes('text/html')) return null;
      const buf = await res.arrayBuffer();
      if (buf.byteLength < 12) return null;
      // Validate binary glTF magic header ('glTF' = 0x46546C67)
      const magic = new DataView(buf).getUint32(0, true);
      if (magic !== 0x46546c67) return null;
      return await new Promise<THREE.Object3D | null>((resolve) => {
        rawLoader.parse(
          buf,
          '',
          (gltf) => resolve(gltf.scene),
          () => resolve(null)
        );
      });
    })
    .catch(() => null);

  rawSceneCache.set(url, p);
  return p;
}

export async function preloadMatchGlbScenes(
  factions: FactionId[],
  onProgress?: (loaded: number, total: number) => void
): Promise<THREE.Object3D[]> {
  const uniqueFactions = Array.from(new Set(factions));
  const pieceTypes: PieceType[] = ['p', 'n', 'b', 'r', 'q', 'k'];
  const urls: string[] = [];
  for (const f of uniqueFactions) {
    for (const pt of pieceTypes) {
      urls.push(getModelGlbUrl(f, pt));
    }
  }
  let done = 0;
  const total = urls.length;
  onProgress?.(0, total);
  const scenes = await Promise.all(
    urls.map(async (url) => {
      const sc = await fetchValidatedGlbScene(url);
      done += 1;
      onProgress?.(done, total);
      return sc;
    })
  );
  return scenes.filter((s): s is THREE.Object3D => Boolean(s));
}

export function createDynamic3DPieceGroup(
  type: PieceType,
  faction: FactionId,
  color: Color,
  overpowered = false
): THREE.Group {
  const container = new THREE.Group();
  const procedural = create3DPieceGroup(type, faction, color, overpowered);
  container.add(procedural);

  const url = getModelGlbUrl(faction, type);
  void fetchValidatedGlbScene(url).then((scene) => {
    if (!scene || container.userData.disposed) return;
    const normalized = normalizeGlbScene(scene, faction, type, color, overpowered);
    container.remove(procedural);
    disposeObjectResources(procedural);
    container.add(normalized);
  });

  return container;
}

export function disposeDynamicPieceGroup(group: THREE.Group) {
  if (group.userData.disposed) return;
  group.userData.disposed = true;
  group.removeFromParent();
  disposeObjectResources(group);
}

class GlbBoundary extends Component<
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

const GlbModelInner: React.FC<{
  url: string;
  faction: FactionId;
  pieceType: PieceType;
  color: Color;
  overpowered: boolean;
}> = ({ url, faction, pieceType, color, overpowered }) => {
  const gltf = useGLTF(url);
  const normalized = useMemo(
    () => normalizeGlbScene(gltf.scene, faction, pieceType, color, overpowered),
    [gltf.scene, faction, pieceType, color, overpowered]
  );
  useEffect(() => () => disposeObjectResources(normalized), [normalized]);
  return <primitive object={normalized} />;
};

export interface DynamicPieceLoaderProps {
  faction: FactionId;
  pieceType: PieceType;
  color: Color;
  overpowered?: boolean;
  fallback?: React.ReactNode;
}

export const DynamicPieceLoader: React.FC<DynamicPieceLoaderProps> = ({
  faction,
  pieceType,
  color,
  overpowered = false,
  fallback,
}) => {
  const url = getModelGlbUrl(faction, pieceType);
  const [exists, setExists] = useState(false);

  useEffect(() => {
    let active = true;
    void checkGlbAvailable(url).then((ok) => {
      if (active) setExists(ok);
    });
    return () => {
      active = false;
    };
  }, [url]);

  const proceduralFallback = useMemo(
    () =>
      fallback ?? (
        <primitive object={create3DPieceGroup(pieceType, faction, color, overpowered)} />
      ),
    [fallback, pieceType, faction, color, overpowered]
  );

  if (!exists) {
    return <>{proceduralFallback}</>;
  }

  return (
    <GlbBoundary fallback={proceduralFallback}>
      <Suspense fallback={proceduralFallback}>
        <GlbModelInner
          url={url}
          faction={faction}
          pieceType={pieceType}
          color={color}
          overpowered={overpowered}
        />
      </Suspense>
    </GlbBoundary>
  );
};
