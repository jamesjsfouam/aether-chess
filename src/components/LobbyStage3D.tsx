import React, { Component, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { Environment } from '@react-three/drei';
import { Bloom, EffectComposer, Vignette } from '@react-three/postprocessing';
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

const lobbyTexLoader = new THREE.TextureLoader();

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

const Studio32PieceBoard: React.FC<{ faction: Exclude<FactionId, 'classic'> }> = ({ faction }) => {
  const boardRef = useRef<THREE.Group | null>(null);
  const tilesRef = useRef<THREE.InstancedMesh | null>(null);

  const stoneTex = useMemo(() => {
    if (typeof window === 'undefined') return null;
    const t = lobbyTexLoader.load('/assets/textures/board/slate_floor_diff_4k.jpg');
    t.wrapS = THREE.RepeatWrapping;
    t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(2, 2);
    return t;
  }, []);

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
      <ambientLight intensity={0.45} />
      <directionalLight position={[6, 10, 5]} intensity={1.85} color="#F4F1EA" />
      <directionalLight position={[-6, 7, -5]} intensity={1.15} color={FACTION_LIGHT_COLORS[faction]} />

      <group ref={boardRef} position={[1.1, -1.05, -1.6]} rotation={[0.14, -0.34, 0]} scale={[0.72, 0.72, 0.72]}>
        {/* Volcanic stone mineral pedestal */}
        <mesh position={[0, -0.34, 0]} receiveShadow>
          <boxGeometry args={[9.4, 0.56, 9.4]} />
          <meshStandardMaterial
            color="#181b21"
            map={stoneTex}
            metalness={0.22}
            roughness={0.58}
          />
        </mesh>

        <instancedMesh ref={tilesRef} args={[undefined, undefined, 64]} receiveShadow>
          <boxGeometry args={[0.985, 0.09, 0.985]} />
          <meshStandardMaterial metalness={0.12} roughness={0.42} />
        </instancedMesh>

        {pieces.map((p) => (
          <group key={p.key} position={p.pos}>
            <DynamicPieceLoader faction={faction} pieceType={p.type} color={p.color} />
          </group>
        ))}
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

      <group ref={terrainRef} position={[1.2, -1.2, -1.4]} rotation={[0.18, -0.12, 0]}>
        <mesh geometry={terrainGeo} receiveShadow>
          <meshStandardMaterial
            color={chapter === 2 ? '#231f1b' : chapter === 3 ? '#131d1a' : '#161b24'}
            roughness={0.78}
            metalness={0.18}
          />
        </mesh>
        <mesh geometry={terrainGeo} position={[0, 0.015, 0]}>
          <meshBasicMaterial color={accent} wireframe transparent opacity={0.14} />
        </mesh>
        {propsGroup && <primitive object={propsGroup} />}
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
          camera={{ position: [0, 2.2, 7.6], fov: 42 }}
          gl={{ antialias: true, alpha: true, powerPreference: 'high-performance' }}
          onCreated={({ gl }) => {
            gl.toneMappingExposure = 0.88;
          }}
        >
          {mode === 'lobby' ? (
            <Studio32PieceBoard faction={faction} />
          ) : (
            <CampaignTerrain3D faction={faction} chapter={chapter} />
          )}
          <Environment files="/assets/hdri/photo_studio_loft_hall_4k.exr" environmentIntensity={0.62} />
          {!reducedMotion && (
            <EffectComposer>
              <Bloom intensity={0.25} luminanceThreshold={1.45} luminanceSmoothing={0.25} mipmapBlur />
              <Vignette eskil={false} offset={0.28} darkness={0.58} />
            </EffectComposer>
          )}
        </Canvas>
      </WebGLBoundary>
    </div>
  );
};
