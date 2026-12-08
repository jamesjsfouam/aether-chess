import { SceneryBackdrop, SceneryWebGLBoundary } from './SceneryBackdrop';
import { publicAsset, STUDIO_ENVIRONMENT } from '../config/assets';
import React, { Suspense, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { Canvas } from '@react-three/fiber';
import { Environment } from '@react-three/drei';
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import type { ArenaEnvironmentId, FactionId, PieceType } from '../engine/types';
import { ARENA_HDRI_MAP } from './three/ArenaEnvironmentBuilder';
import { DynamicPieceLoader } from './three/DynamicPieceLoader';

interface LobbyStage3DProps {
  faction: Exclude<FactionId, 'classic'>;
  mode?: 'lobby' | 'campaign';
  arena?: ArenaEnvironmentId;
  opponentFaction?: FactionId;
  chapter?: 1 | 2 | 3;
}

const lobbyGltfLoader = new GLTFLoader();
const lobbyGltfCache = new Map<string, Promise<THREE.Group | null>>();
function loadCachedGltf(url: string): Promise<THREE.Group | null> {
  if (typeof window === 'undefined') return Promise.resolve(null);
  let p = lobbyGltfCache.get(url);
  if (!p) {
    p = new Promise((resolve) => {
      lobbyGltfLoader.load(url, (gltf) => resolve(gltf.scene), undefined, () => resolve(null));
    });
    lobbyGltfCache.set(url, p);
  }
  return p;
}

const BACK_RANK: PieceType[] = ['r', 'n', 'b', 'q', 'k', 'b', 'n', 'r'];

const FACTION_LIGHT_COLORS: Record<Exclude<FactionId, 'classic'>, string> = {
  future: '#2B7FFF',
  medieval: '#C8963E',
  alien: '#1F8A70',
};

function StudioFloor() {
  return <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -1.66, 0]} receiveShadow>
    <planeGeometry args={[120, 120]} />
    <meshStandardMaterial color="#242426" roughness={0.93} transparent opacity={0.83} />
  </mesh>;
}

const PED_FOOTPRINT = new THREE.Shape([
  new THREE.Vector2(-4.45, -4.7), new THREE.Vector2(4.45, -4.7),
  new THREE.Vector2(4.7, -4.45), new THREE.Vector2(4.7, 4.45),
  new THREE.Vector2(4.45, 4.7), new THREE.Vector2(-4.45, 4.7),
  new THREE.Vector2(-4.7, 4.45), new THREE.Vector2(-4.7, -4.45),
]);

const Studio32PieceBoard: React.FC<{ faction: Exclude<FactionId, 'classic'>; opponentFaction?: FactionId }> = ({ faction, opponentFaction = faction }) => {
  const tilesRef = useRef<THREE.InstancedMesh | null>(null);

  useLayoutEffect(() => {
    const tiles = tilesRef.current;
    if (!tiles) return;
    const transform = new THREE.Matrix4();
    const light = new THREE.Color('#E6E1D6');
    const dark = new THREE.Color('#3E4248');
    for (let i = 0; i < 64; i++) {
      const row = Math.floor(i / 8);
      const col = i % 8;
      tiles.setMatrixAt(i, transform.makeTranslation(col - 3.5, 0, row - 3.5));
      tiles.setColorAt(i, (row + col) % 2 ? dark : light);
    }
    tiles.instanceMatrix.needsUpdate = true;
    if (tiles.instanceColor) tiles.instanceColor.needsUpdate = true;
  }, []);

  const pieces = useMemo(() => {
    const list: { key: string; type: PieceType; color: 'w' | 'b'; pos: [number, number, number] }[] = [];
    for (let col = 0; col < 8; col++) {
      const x = col - 3.5;
      list.push({ key: `b-${col}-0`, type: BACK_RANK[col], color: 'b', pos: [x, 0.05, -3.5] });
      list.push({ key: `b-${col}-1`, type: 'p', color: 'b', pos: [x, 0.05, -2.5] });
      list.push({ key: `w-${col}-6`, type: 'p', color: 'w', pos: [x, 0.05, 2.5] });
      list.push({ key: `w-${col}-7`, type: BACK_RANK[col], color: 'w', pos: [x, 0.05, 3.5] });
    }
    return list;
  }, []);

  return (
    <>
      <hemisphereLight args={['#F4F1EA', '#5e5a55', 1.35]} />
      <directionalLight position={[3, 9, 5]} intensity={2.1} color="#FFF7E8" castShadow
        shadow-mapSize={[1024, 1024]} shadow-camera-left={-7} shadow-camera-right={7}
        shadow-camera-top={7} shadow-camera-bottom={-7} shadow-normalBias={0.035} />
      <directionalLight position={[-6, 6, -3]} intensity={1.1} color="#CFD3DC" />
      <pointLight position={[4, 2, -4]} intensity={9} distance={11} color={FACTION_LIGHT_COLORS[faction]} />
      <StudioFloor />

      <group position={[1.55, -0.53, -1.15]} rotation={[0, -0.32, 0]} scale={0.75}>
        <mesh position={[0, -1.45, 0]} rotation={[-Math.PI / 2, 0, 0]} castShadow receiveShadow>
          <extrudeGeometry args={[PED_FOOTPRINT, { depth: 1.32, bevelSize: 0.08, bevelThickness: 0.06, bevelSegments: 2 }]} />
          <meshStandardMaterial color="#252528" roughness={0.83} metalness={0.06} />
        </mesh>
        <mesh position={[0, -0.095, 0]} rotation={[-Math.PI / 2, 0, 0]} scale={[0.91, 0.91, 1]}>
          <extrudeGeometry args={[PED_FOOTPRINT, { depth: 0.027, bevelEnabled: false }]} />
          <meshStandardMaterial color="#C8963E" roughness={0.45} metalness={0.64} />
        </mesh>

        <instancedMesh ref={tilesRef} args={[undefined, undefined, 64]} receiveShadow>
          <boxGeometry args={[0.996, 0.09, 0.996]} />
          <meshStandardMaterial metalness={0.08} roughness={0.62} />
        </instancedMesh>

        <Suspense fallback={null}>
          {pieces.map((p) => (
            <group key={p.key} position={p.pos}>
              <DynamicPieceLoader faction={p.color === 'b' ? opponentFaction : faction} pieceType={p.type} color={p.color} />
            </group>
          ))}
        </Suspense>
      </group>
    </>
  );
};

function terrainHeight(x: number, z: number, chapter: number): number {
  if (chapter === 1) {
    const basin = Math.hypot(x * 0.72, (z + 1.3) * 1.32);
    return -0.43 * Math.exp(-(basin ** 2) / 5) + 0.43 * Math.exp(-((basin - 3.1) ** 2) * 2) + Math.sin(x * 1.4 - z) * 0.08;
  }
  if (chapter === 2) {
    const ridge = x * 0.58 + z * 0.84;
    return 0.65 * Math.exp(-(ridge ** 2) * 0.7) + 0.18 * Math.cos(x * 1.7) - 0.16 * Math.sin(z * 2.9);
  }
  const cells = Math.cos(x * 0.89 + z * 0.71) * Math.sin(z * 1.09 - x * 0.61);
  return 0.36 * cells + 0.18 * Math.sin(Math.hypot(x - 1, z) * 3.4);

}

function contourMap(terrain: THREE.PlaneGeometry) {
  const points: number[] = [];
  const vertices = terrain.getAttribute('position');
  const indices = terrain.getIndex();
  if (!indices) return new THREE.BufferGeometry();
  for (const level of [-0.65, -0.45, -0.25, -0.05, 0.15, 0.35, 0.55, 0.75]) {
    for (let i = 0; i < indices.count; i += 3) {
      const corners = [indices.getX(i), indices.getX(i + 1), indices.getX(i + 2)];
      const crossings: number[] = [];
      for (let edge = 0; edge < 3; edge++) {
        const a = corners[edge];
        const b = corners[(edge + 1) % 3];
        const ya = vertices.getY(a);
        const yb = vertices.getY(b);
        if ((ya >= level) === (yb >= level)) continue;
        const t = (level - ya) / (yb - ya);
        crossings.push(THREE.MathUtils.lerp(vertices.getX(a), vertices.getX(b), t), level + 0.012,
          THREE.MathUtils.lerp(vertices.getZ(a), vertices.getZ(b), t));
      }
      if (crossings.length === 6) points.push(...crossings);
    }
  }
  return new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(points, 3));
}

const CampaignTerrain3D: React.FC<{ faction: Exclude<FactionId, 'classic'>; chapter: 1 | 2 | 3 }> = ({
  faction,
  chapter,
}) => {
  const [propsGroup, setPropsGroup] = useState<THREE.Group | null>(null);

  const terrainGeo = useMemo(() => {
    const geo = new THREE.PlaneGeometry(14, 9, 32, 24);
    geo.rotateX(-Math.PI / 2);
    const pos = geo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const z = pos.getZ(i);
      pos.setY(i, terrainHeight(x, z, chapter));
    }
    geo.computeVertexNormals();
    return geo;
  }, [chapter]);

  const contours = useMemo(() => contourMap(terrainGeo), [terrainGeo]);
  useEffect(() => () => { terrainGeo.dispose(); contours.dispose(); }, [terrainGeo, contours]);

  useEffect(() => {
    let active = true;
    const sites = chapter === 1
      ? ['orbital/orbital_beacon.glb', 'quantum/ion_drive.glb']
      : chapter === 2
        ? ['sanctuary/obsidian_pedestal.glb', 'sanctuary/sanctuary_lantern.glb']
        : ['hive/amber_crystal.glb', 'hive/amber_crystal.glb', 'hive/amber_crystal.glb'];
    const urls = sites.map((name) => publicAsset('assets/arenas/' + name));
    Promise.all(urls.map(loadCachedGltf)).then((scenes) => {
      if (!active) return;
      const g = new THREE.Group();
      const placements: [number, number, number][] = [
        [-4.8, -2.0, 0.4],
        [4.5, -2.6, -0.5],
        [0.4, -3.1, 0.15],
      ];
      scenes.forEach((sc, idx) => {
        if (!sc) return;
        const clone = sc.clone();
        const box = new THREE.Box3().setFromObject(clone);
        const sz = box.getSize(new THREE.Vector3());
        const center = box.getCenter(new THREE.Vector3());
        const s = (chapter === 3 ? 1.8 - idx * 0.28 : 2.2 - idx * 0.28) / Math.max(sz.x, sz.y, sz.z, 0.01);
        clone.scale.setScalar(s);
        const [x, z, ry] = placements[idx];
        clone.position.set(-center.x * s, -box.min.y * s, -center.z * s);
        const anchor = new THREE.Group();
        anchor.position.set(x, terrainHeight(x, z, chapter) - 0.11, z);
        anchor.rotation.y = ry;
        anchor.add(clone);
        g.add(anchor);
      });
      setPropsGroup(g);
    });
    return () => {
      active = false;
    };
  }, [chapter]);

  const accent = FACTION_LIGHT_COLORS[faction];

  return (
    <>
      <ambientLight intensity={0.42} />
      <directionalLight position={[6, 9, 4]} intensity={1.7} color="#F4F1EA" />
      <pointLight position={[0, 4, 2]} intensity={8} distance={20} color={accent} />

      <group position={[1.65, -1.3, -2.6]} rotation={[0.16, -0.17, 0]}>
        <mesh position={[0, -1.1, 0]}>
          <boxGeometry args={[14.06, 0.3, 9.06]} />
          <meshStandardMaterial color="#292a2c" roughness={0.95} />
        </mesh>
        <mesh geometry={terrainGeo} receiveShadow>
          <meshStandardMaterial
            color={chapter === 2 ? '#55483b' : chapter === 3 ? '#344741' : '#3c4854'}
            roughness={0.78}
            metalness={0.06}
            flatShading
          />
        </mesh>
        <lineSegments geometry={contours}>
          <lineBasicMaterial color={accent} transparent opacity={0.34} />
        </lineSegments>
        <Suspense fallback={null}>
          {propsGroup && <primitive object={propsGroup} />}
        </Suspense>
      </group>
    </>
  );
};

export const LobbyStage3D: React.FC<LobbyStage3DProps> = ({
  faction,
  mode = 'lobby',
  chapter = 1,
  arena,
  opponentFaction,
}) => {

  return (
    <div aria-hidden="true" className="pointer-events-none fixed inset-0 z-0">
      <SceneryBackdrop scene={mode === 'campaign' ? (chapter === 1 ? 'orbital' : chapter === 2 ? 'obsidian' : 'hive') : arena ?? 'studio'} />
      <SceneryWebGLBoundary>
        <Canvas
          dpr={1}
          frameloop="demand"
          shadows
          camera={{ position: [0, 5.8, 11.5], fov: 39 }}
          gl={{ antialias: true, alpha: true, powerPreference: 'high-performance' }}
          onCreated={({ gl, camera }) => {
            camera.lookAt(0.47, -0.28, -0.95);
            gl.toneMapping = THREE.ACESFilmicToneMapping;
            gl.toneMappingExposure = 0.88;
            gl.setClearColor('#121417', 0);
          }}
        >
          <fogExp2 attach="fog" args={['#121417', 0.042]} />
          {mode === 'lobby' ? (
            <Studio32PieceBoard faction={faction} opponentFaction={opponentFaction} />
          ) : (
            <CampaignTerrain3D faction={faction} chapter={chapter} />
          )}
          <Suspense fallback={null}>
            <Environment
              files={arena ? ARENA_HDRI_MAP[arena] : STUDIO_ENVIRONMENT}
              environmentIntensity={0.78}
            />
          </Suspense>
        </Canvas>
      </SceneryWebGLBoundary>
    </div>
  );
};
