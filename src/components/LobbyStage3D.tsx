import React, { Component, Suspense, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { Environment } from '@react-three/drei';
import { useReducedMotion } from 'framer-motion';
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import type { FactionId, PieceType } from '../engine/types';
import { DynamicPieceLoader, preloadMatchGlbScenes } from './three/DynamicPieceLoader';

interface LobbyStage3DProps {
  faction: Exclude<FactionId, 'classic'>;
  mode?: 'lobby' | 'campaign';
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

class WebGLBoundary extends Component<{ children: React.ReactNode }, { hasError: boolean }> {
  state = { hasError: false };
  static getDerivedStateFromError() {
    return { hasError: true };
  }
  render() {
    if (this.state.hasError) return null;
    return this.props.children;
  }
}

const BACK_RANK: PieceType[] = ['r', 'n', 'b', 'q', 'k', 'b', 'n', 'r'];

const FACTION_LIGHT_COLORS: Record<Exclude<FactionId, 'classic'>, string> = {
  future: '#2B7FFF',
  medieval: '#C8963E',
  alien: '#1F8A70',
};

const StudioFloorAndHall: React.FC<{ faction: Exclude<FactionId, 'classic'> }> = ({ faction }) => {
  const accent = FACTION_LIGHT_COLORS[faction];

  return (
    <group>
      {/* Lit slate studio floor directly under the pedestal (no async texture blocking!) */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -1.35, 0]} receiveShadow>
        <planeGeometry args={[120, 120]} />
        <meshStandardMaterial color="#262D3A" roughness={0.55} metalness={0.22} />
      </mesh>

      {/* Studio floor concentric inlay rings around the pedestal */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[1.35, -1.33, -1.2]}>
        <ringGeometry args={[4.1, 4.22, 64]} />
        <meshBasicMaterial color="#C8963E" transparent opacity={0.55} />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[1.35, -1.33, -1.2]}>
        <ringGeometry args={[5.2, 5.26, 64]} />
        <meshBasicMaterial color={accent} transparent opacity={0.35} />
      </mesh>

      {/* Architectural studio columns & arch framing directly behind the board in camera view */}
      {[-3.6, -0.4, 3.8, 6.8].map((x, idx) => (
        <group key={x} position={[x, 0.7, -5.2 - (idx % 2) * 0.9]}>
          <mesh receiveShadow castShadow>
            <boxGeometry args={[0.78, 5.4, 0.78]} />
            <meshStandardMaterial color="#232936" metalness={0.45} roughness={0.45} />
          </mesh>
          <mesh position={[0, 0, 0.41]}>
            <boxGeometry args={[0.07, 4.8, 0.04]} />
            <meshBasicMaterial color={idx % 2 === 0 ? '#C8963E' : accent} />
          </mesh>
        </group>
      ))}

      {/* Back studio wall catching warm & faction key lights */}
      <mesh position={[1.4, 1.4, -7.8]} receiveShadow>
        <planeGeometry args={[32, 12]} />
        <meshStandardMaterial color="#1E2430" roughness={0.68} metalness={0.2} />
      </mesh>
      <pointLight position={[1.4, 2.2, -3.8]} intensity={18} distance={20} color="#F4F1EA" />
      <pointLight position={[-3.2, 1.6, -3.5]} intensity={12} distance={16} color="#C8963E" />
      <pointLight position={[5.6, 1.6, -3.5]} intensity={12} distance={16} color={accent} />
    </group>
  );
};

const Studio32PieceBoard: React.FC<{ faction: Exclude<FactionId, 'classic'> }> = ({ faction }) => {
  const boardRef = useRef<THREE.Group | null>(null);
  const tilesRef = useRef<THREE.InstancedMesh | null>(null);

  useLayoutEffect(() => {
    const tiles = tilesRef.current;
    if (!tiles) return;
    const transform = new THREE.Matrix4();
    const light = new THREE.Color('#E6E1D6');
    const dark = new THREE.Color('#4A5568');
    for (let i = 0; i < 64; i++) {
      const row = Math.floor(i / 8);
      const col = i % 8;
      tiles.setMatrixAt(i, transform.makeTranslation(col - 3.5, 0, row - 3.5));
      tiles.setColorAt(i, (row + col) % 2 ? dark : light);
    }
    tiles.instanceMatrix.needsUpdate = true;
    if (tiles.instanceColor) tiles.instanceColor.needsUpdate = true;
  }, []);

  useFrame((state) => {
    if (boardRef.current) {
      boardRef.current.rotation.y = Math.sin(state.clock.elapsedTime * 0.14) * 0.08 - 0.34;
    }
  });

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
      <ambientLight intensity={0.6} />
      <directionalLight position={[6, 10, 5]} intensity={2.0} color="#F4F1EA" />
      <directionalLight position={[-6, 7, -5]} intensity={1.35} color={FACTION_LIGHT_COLORS[faction]} />

      <StudioFloorAndHall faction={faction} />

      <group ref={boardRef} position={[1.35, -0.85, -1.2]} rotation={[0.24, -0.34, 0]} scale={[0.74, 0.74, 0.74]}>
        {/* Stepped volcanic stone mineral pedestal with gilded bevel border */}
        <mesh position={[0, -0.34, 0]} receiveShadow>
          <boxGeometry args={[9.4, 0.56, 9.4]} />
          <meshStandardMaterial
            color="#181b21"
            metalness={0.28}
            roughness={0.52}
          />
        </mesh>
        <mesh position={[0, -0.78, 0]} receiveShadow>
          <boxGeometry args={[10.4, 0.42, 10.4]} />
          <meshStandardMaterial
            color="#121417"
            metalness={0.22}
            roughness={0.68}
          />
        </mesh>
        <mesh position={[0, -0.055, 0]}>
          <boxGeometry args={[9.48, 0.03, 9.48]} />
          <meshStandardMaterial
            color="#C8963E"
            metalness={0.85}
            roughness={0.28}
          />
        </mesh>

        <instancedMesh ref={tilesRef} args={[undefined, undefined, 64]} receiveShadow>
          <boxGeometry args={[0.985, 0.09, 0.985]} />
          <meshStandardMaterial metalness={0.12} roughness={0.42} />
        </instancedMesh>

        <Suspense fallback={null}>
          {pieces.map((p) => (
            <group key={p.key} position={p.pos}>
              <DynamicPieceLoader faction={faction} pieceType={p.type} color={p.color} />
            </group>
          ))}
        </Suspense>
      </group>
    </>
  );
};

const CampaignTerrain3D: React.FC<{ faction: Exclude<FactionId, 'classic'>; chapter: 1 | 2 | 3 }> = ({
  faction,
  chapter,
}) => {
  const terrainRef = useRef<THREE.Group | null>(null);
  const [propsGroup, setPropsGroup] = useState<THREE.Group | null>(null);

  const terrainGeo = useMemo(() => {
    const geo = new THREE.PlaneGeometry(18, 12, 48, 32);
    geo.rotateX(-Math.PI / 2);
    const pos = geo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const z = pos.getZ(i);
      const ridge =
        Math.sin(x * 0.48 + chapter) * 0.45 +
        Math.cos(z * 0.55 - chapter * 0.6) * 0.38 +
        Math.sin((x + z) * 0.8) * 0.16;
      pos.setY(i, ridge);
    }
    geo.computeVertexNormals();
    return geo;
  }, [chapter]);

  useEffect(() => {
    return () => terrainGeo.dispose();
  }, [terrainGeo]);

  useEffect(() => {
    let active = true;
    const urls =
      chapter === 1
        ? [
            '/assets/models/arenas/horizonte/Column_Astra.gltf',
            '/assets/models/arenas/horizonte/Column_Hollow.gltf',
            '/assets/models/arenas/horizonte/Column_MetalSupport.gltf',
          ]
        : chapter === 2
        ? [
            '/assets/models/arenas/valdris/Corner_ExteriorWide_Brick.gltf',
            '/assets/models/arenas/valdris/Balcony_Cross_Corner.gltf',
            '/assets/models/arenas/valdris/Corner_Exterior_Brick.gltf',
          ]
        : [
            '/assets/models/arenas/horizonte/Alien_Cyclop.gltf',
            '/assets/models/arenas/horizonte/Alien_Oculichrysalis.gltf',
            '/assets/models/arenas/horizonte/Alien_Scolitex.gltf',
          ];

    Promise.all(urls.map(loadCachedGltf)).then((scenes) => {
      if (!active) return;
      const g = new THREE.Group();
      const placements: [number, number, number, number][] = [
        [-4.8, 0.1, -2.4, 0.4],
        [4.5, 0.15, -2.6, -0.5],
        [0.4, 0.25, -3.5, 0.15],
      ];
      scenes.forEach((sc, idx) => {
        if (!sc) return;
        const clone = sc.clone();
        const box = new THREE.Box3().setFromObject(clone);
        const sz = new THREE.Vector3();
        box.getSize(sz);
        const s = sz.y > 0.01 ? 2.8 / sz.y : 1;
        clone.scale.setScalar(s);
        const [x, y, z, ry] = placements[idx];
        clone.position.set(x, y, z);
        clone.rotation.y = ry;
        g.add(clone);
      });
      setPropsGroup(g);
    });
    return () => {
      active = false;
    };
  }, [chapter]);

  useFrame((state) => {
    if (terrainRef.current) {
      terrainRef.current.rotation.y = Math.sin(state.clock.elapsedTime * 0.1) * 0.05 - 0.12;
    }
  });

  const accent = FACTION_LIGHT_COLORS[faction];

  return (
    <>
      <ambientLight intensity={0.42} />
      <directionalLight position={[6, 9, 4]} intensity={1.7} color="#F4F1EA" />
      <pointLight position={[0, 4, 2]} intensity={8} distance={20} color={accent} />

      <group ref={terrainRef} position={[1.2, -1.5, -2.2]} rotation={[0.2, -0.12, 0]}>
        <mesh geometry={terrainGeo} receiveShadow>
          <meshStandardMaterial
            color={chapter === 2 ? '#231f1b' : chapter === 3 ? '#131d1a' : '#161b24'}
            roughness={0.78}
            metalness={0.18}
          />
        </mesh>
        <mesh geometry={terrainGeo} position={[0, 0.015, 0]}>
          <meshBasicMaterial color={accent} wireframe transparent opacity={0.09} />
        </mesh>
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
}) => {
  const reducedMotion = useReducedMotion();
  useEffect(() => {
    void preloadMatchGlbScenes(['future', 'medieval', 'alien']);
  }, []);

  return (
    <div aria-hidden="true" className="pointer-events-none fixed inset-0 z-0">
      <WebGLBoundary>
        <Canvas
          dpr={[1, 1.5]}
          frameloop={reducedMotion ? 'demand' : 'always'}
          camera={{ position: [0, 3.6, 8.6], fov: 42 }}
          gl={{ antialias: true, alpha: true, powerPreference: 'high-performance' }}
          onCreated={({ gl }) => {
            gl.toneMappingExposure = 0.88;
          }}
        >
          <color attach="background" args={['#181D26']} />
          <fogExp2 attach="fog" args={['#181D26', 0.022]} />
          {mode === 'lobby' ? (
            <Studio32PieceBoard faction={faction} />
          ) : (
            <CampaignTerrain3D faction={faction} chapter={chapter} />
          )}
          <Suspense fallback={null}>
            <Environment
              files="/assets/hdri/photo_studio_loft_hall_4k.exr"
              background
              backgroundBlurriness={0.14}
              backgroundIntensity={0.85}
              environmentIntensity={0.88}
            />
          </Suspense>
        </Canvas>
      </WebGLBoundary>
    </div>
  );
};
