import { publicAsset } from '../../config/assets';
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
  const path = publicAsset(`/assets/models/${faction}_${PIECE_NAME_MAP[pieceType]}.glb`);
  return faction === 'classic' ? path : `${path}?sculpt=2`;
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

  const body = {
    classic: ['#f4f1e6', '#27282d', 0.16, 0.33],
    future: ['#e3edf0', '#27343b', 0.36, 0.31],
    medieval: ['#efdfc5', '#3e3531', 0.16, 0.46],
    alien: ['#dbe4d2', '#273b36', 0.22, 0.36],
  } as const;
  const [light, dark, metalness, roughness] = body[faction];
  return new THREE.MeshPhysicalMaterial({
    color: color === 'w' ? light : dark,
    metalness,
    roughness,
    clearcoat: faction === 'alien' ? 0.56 : 0.24,
    clearcoatRoughness: 0.29,
    iridescence: faction === 'alien' ? 0.32 : 0,
    iridescenceIOR: 1.38,
    bumpMap: maps?.bumpMap ?? null,
    bumpScale: faction === 'medieval' ? 0.008 : 0.004,
    emissive: color === 'b' ? dark : '#000000',
    emissiveIntensity: color === 'b' ? (overpowered ? 0.27 : 0.14) : 0,
    envMapIntensity: 0.94,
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
      const original = m.material as THREE.MeshStandardMaterial;
      if (faction !== 'classic' && (original.name === `${faction}_trim` || original.name === `${faction}_inset`)) {
        m.material = original.clone();
      } else {
        m.material = bodyMat;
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
