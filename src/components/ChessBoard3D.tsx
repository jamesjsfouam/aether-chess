import React, { useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { RGBELoader } from 'three/examples/jsm/loaders/RGBELoader.js';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import { BOARD_THEMES } from '../engine/factions';
import { animateCameraCutscene } from '../services/externalMedia';
import type {
  ArenaEnvironmentId,
  Board,
  BoardThemeId,
  BoardViewMode,
  CameraPresetId,
  Coord,
  GameState,
  LegalMove,
  Piece,
} from '../engine/types';
import { createDynamic3DPieceGroup } from './three/DynamicPieceLoader';
import { getUnitMotion, type MoveMotionStyle } from './fx/UnitMotionRegistry';
import {
  ARENA_HDRI_MAP,
  buildArenaEnvironment,
  updateArenaEnvironment,
  type ArenaEnvironmentContext,
} from './three/ArenaEnvironmentBuilder';
import { computeWeatherModifiers } from './three/DynamicArenaWeather';
import { syncPieceCombatOverlays } from './three/PieceCombatOverlays';
import { ShardExplosionSystem } from './fx/ShardExplosionSystem';
import { BoardCombatDecals } from './fx/BoardCombatDecals';
import { resetBulletTime, triggerBulletTimeImpact } from './fx/InGameExecutionDirector';
import {
  animatePieceMoveGsap,
  getFactionParticleColor,
  spawnAbility3DVfx,
} from './fx/PieceAnimationController';

interface Props {
  gameState: GameState;
  displayBoard: Board;
  boardTheme: BoardThemeId;
  viewMode: BoardViewMode;
  arenaEnv?: ArenaEnvironmentId;
  cameraPreset?: CameraPresetId;
  graphicsQuality?: 'ultra' | 'high' | 'medium' | 'power_saver';
  colorblindMode?: boolean;
  resetCameraSignal?: number;
  flipped?: boolean;
  isViewingHistory: boolean;
  selectedSquare: Coord | null;
  legalMoves: LegalMove[];
  abilityTargets: Coord[];
  brilliantEdit: { id: string; square: Coord } | null;
  hintMove?: { from: Coord; to: Coord } | null;
  onSquareClick: (coord: Coord) => void;
}

interface MovingAnim {
  pieceId: string;
  moveStyle: MoveMotionStyle;
  fromX: number;
  fromZ: number;
  toX: number;
  toZ: number;
  start: number;
  duration: number;
}

interface DebrisParticle {
  mesh: THREE.Mesh;
  vx: number;
  vy: number;
  vz: number;
  vrx: number;
  vry: number;
  life: number;
}

function boardToWorld(row: number, col: number): { x: number; z: number } {
  return { x: col - 3.5, z: row - 3.5 };
}

const BOARD_3D_PALETTES: Record<BoardThemeId, { light: string; dark: string }> = {
  tournament: { light: '#cbd5e1', dark: '#1e293b' },
  aether_dark: { light: '#cbd5e1', dark: '#151e2e' },
  ice: { light: '#dbeafe', dark: '#1e293b' },
  walnut: { light: '#e2d2b5', dark: '#291d16' },
};

export const ChessBoard3D: React.FC<Props> = ({
  gameState,
  displayBoard,
  boardTheme,
  viewMode,
  arenaEnv = 'orbital',
  cameraPreset = 1,
  graphicsQuality = 'high',
  colorblindMode = false,
  resetCameraSignal = 0,
  flipped = false,
  isViewingHistory,
  selectedSquare,
  legalMoves,
  abilityTargets,
  brilliantEdit,
  hintMove,
  onSquareClick,
}) => {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const onSquareClickRef = useRef(onSquareClick);
  onSquareClickRef.current = onSquareClick;

  const sceneRef = useRef<THREE.Scene | null>(null);
  const cameraRef = useRef<THREE.PerspectiveCamera | null>(null);
  const controlsRef = useRef<OrbitControls | null>(null);
  const piecesGroupRef = useRef<THREE.Group | null>(null);
  const markersGroupRef = useRef<THREE.Group | null>(null);
  const pieceMeshesRef = useRef<Map<string, THREE.Group>>(new Map());
  const squareMeshesRef = useRef<THREE.Mesh[]>([]);
  const frameMeshRef = useRef<THREE.Mesh | null>(null);
  const animsRef = useRef<MovingAnim[]>([]);
  const debrisRef = useRef<DebrisParticle[]>([]);
  const shockwavesRef = useRef<{ mesh: THREE.Mesh; life: number }[]>([]);
  const selectedIdRef = useRef<string | null>(null);
  const prevBoardRef = useRef<Board | null>(null);
  const envCtxRef = useRef<ArenaEnvironmentContext | null>(null);
  const lightsRef = useRef<{
    keyLight: THREE.DirectionalLight;
    rimLight: THREE.DirectionalLight;
    hemiLight: THREE.HemisphereLight;
  } | null>(null);
  const backRimLightRef = useRef<THREE.DirectionalLight | null>(null);
  const fillLightRef = useRef<THREE.DirectionalLight | null>(null);
  const shakeRef = useRef(0);
  const trailDotsRef = useRef<{ mesh: THREE.Mesh; life: number }[]>([]);
  const pieceMetaRef = useRef<Map<string, { faction: GameState['turn'] extends never ? never : any; color: 'w' | 'b'; type: Piece['type'] }>>(new Map());
  const pieceDataRef = useRef<Map<string, Piece>>(new Map());
  const shardSystemRef = useRef<ShardExplosionSystem | null>(null);
  const decalSystemRef = useRef<BoardCombatDecals | null>(null);
  const rendererRef = useRef<THREE.WebGLRenderer | null>(null);
  const hdriCacheRef = useRef<Map<string, THREE.Texture>>(new Map());
  const weatherMultRef = useRef(1);
  const qualityRef = useRef(graphicsQuality);
  qualityRef.current = graphicsQuality;
  const [brilliantImpactFlash, setBrilliantImpactFlash] = useState(false);

  const theme = BOARD_THEMES[boardTheme];
  const isMate = !isViewingHistory && gameState.status === 'checkmate' && Boolean(gameState.checkmateMeta);

  // Trigger brief high-contrast impact frame + GSAP camera cutscene on Brilliant !!
  useEffect(() => {
    if (!brilliantEdit) {
      setBrilliantImpactFlash(false);
      return;
    }
    const cam = cameraRef.current;
    if (cam && viewMode === '3d') {
      const { x, z } = boardToWorld(brilliantEdit.square.row, brilliantEdit.square.col);
      animateCameraCutscene(cam, { x: x * 0.45, y: 6.4, z: z * 0.45 + 4.4 }, 0.32, () => {
        window.setTimeout(() => {
          animateCameraCutscene(cam, { x: 0, y: 8.6, z: flipped ? -6.8 : 6.8 }, 0.55);
        }, 280);
      });
    }
    const t1 = window.setTimeout(() => setBrilliantImpactFlash(true), 250);
    const t2 = window.setTimeout(() => setBrilliantImpactFlash(false), 340);
    return () => {
      window.clearTimeout(t1);
      window.clearTimeout(t2);
    };
  }, [brilliantEdit, viewMode, flipped]);

  // Initialize Three.js WebGL scene once
  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const width = container.clientWidth || 640;
    const height = container.clientHeight || 640;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x090d16);
    sceneRef.current = scene;

    const camera = new THREE.PerspectiveCamera(42, width / height, 0.1, 100);
    camera.position.set(0, 9.0, 8.8);
    cameraRef.current = camera;

    const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    renderer.setSize(width, height);
    const maxDpr =
      qualityRef.current === 'ultra' ? 2 : qualityRef.current === 'high' ? 1.75 : qualityRef.current === 'medium' ? 1.25 : 1;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, maxDpr));
    renderer.shadowMap.enabled = qualityRef.current === 'ultra' || qualityRef.current === 'high';
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.1;
    rendererRef.current = renderer;
    (window as unknown as { __AETHER_GL_INFO__?: () => unknown }).__AETHER_GL_INFO__ = () => ({
      memory: renderer.info.memory,
      render: renderer.info.render,
    });
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    shardSystemRef.current = new ShardExplosionSystem();
    decalSystemRef.current = new BoardCombatDecals();

    const loadHdriForArena = (envId: ArenaEnvironmentId) => {
      const hdrPath = ARENA_HDRI_MAP[envId] ?? '/assets/hdri/studio_small_08_1k.hdr';
      const cachedHdr = hdriCacheRef.current.get(hdrPath);
      if (cachedHdr) {
        scene.environment = cachedHdr;
        scene.environmentIntensity = 0.85;
        return;
      }
      const pmrem = new THREE.PMREMGenerator(renderer);
      new RGBELoader().load(
        hdrPath,
        (hdr) => {
          const envTex = pmrem.fromEquirectangular(hdr).texture;
          hdriCacheRef.current.set(hdrPath, envTex);
          scene.environment = envTex;
          scene.environmentIntensity = 0.85;
          hdr.dispose();
          pmrem.dispose();
        },
        undefined,
        () => {
          pmrem.dispose();
        }
      );
    };
    loadHdriForArena(arenaEnv);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.08;
    controls.minDistance = 4.5;
    controls.maxDistance = 16;
    controls.maxPolarAngle = Math.PI / 2 - 0.08;
    controlsRef.current = controls;

    // Studio Lighting
    const hemiLight = new THREE.HemisphereLight(0xe2e8f0, 0x0f172a, 1.15);
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight(0xfff7ed, 2.4);
    keyLight.position.set(5, 11, 6);
    keyLight.castShadow = true;
    keyLight.shadow.mapSize.set(1024, 1024);
    keyLight.shadow.camera.near = 2;
    keyLight.shadow.camera.far = 25;
    keyLight.shadow.camera.left = -6;
    keyLight.shadow.camera.right = 6;
    keyLight.shadow.camera.top = 6;
    keyLight.shadow.camera.bottom = -6;
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0x38bdf8, 1.6);
    rimLight.position.set(-6, 5, -6);
    scene.add(rimLight);

    // Dedicated cold back Rim Light (#e0f2fe) + soft frontal Fill Light angled to avoid board glare
    const backRimLight = new THREE.DirectionalLight(0xe0f2fe, 1.4);
    backRimLight.position.set(-4.5, 5.2, -9.5);
    scene.add(backRimLight);
    backRimLightRef.current = backRimLight;

    const fillLight = new THREE.DirectionalLight(0xf8fafc, 0.85);
    fillLight.position.set(3.5, 4.5, 9.5);
    scene.add(fillLight);
    fillLightRef.current = fillLight;

    lightsRef.current = { keyLight, rimLight, hemiLight };
    envCtxRef.current = buildArenaEnvironment(scene, arenaEnv, lightsRef.current);

    // Selective Bloom Post-Processing
    let composer: EffectComposer | null = null;
    try {
      composer = new EffectComposer(renderer);
      composer.addPass(new RenderPass(scene, camera));
      const bloomPass = new UnrealBloomPass(
        new THREE.Vector2(width, height),
        0.42,
        0.38,
        1.25
      );
      composer.addPass(bloomPass);
      composer.addPass(new OutputPass());
    } catch {
      composer = null;
    }

    // Beveled Studio Frame with PBR bump texture
    const texLoader = new THREE.TextureLoader();
    const frameBump = texLoader.load('/assets/textures/frame_bump.jpg');
    frameBump.wrapS = THREE.RepeatWrapping;
    frameBump.wrapT = THREE.RepeatWrapping;
    frameBump.repeat.set(3, 3);

    const frameGeo = new THREE.BoxGeometry(8.9, 0.42, 8.9);
    const frameMat = new THREE.MeshPhysicalMaterial({
      color: 0x1e2636,
      bumpMap: frameBump,
      bumpScale: 0.015,
      roughness: 0.34,
      metalness: 0.45,
      clearcoat: 0.65,
    });
    const frameMesh = new THREE.Mesh(frameGeo, frameMat);
    frameMesh.position.y = -0.22;
    frameMesh.receiveShadow = true;
    scene.add(frameMesh);
    frameMeshRef.current = frameMesh;

    // 64 Squares with high-contrast satin stone (#cbd5e1) vs deep slate (#1e293b)
    const sqNormal = texLoader.load('/assets/textures/surface_normal.jpg');
    sqNormal.wrapS = THREE.RepeatWrapping;
    sqNormal.wrapT = THREE.RepeatWrapping;
    const sqGeo = new THREE.BoxGeometry(1, 0.08, 1);
    const sqMeshes: THREE.Mesh[] = [];
    const palette = BOARD_3D_PALETTES[boardTheme] ?? BOARD_3D_PALETTES.tournament;
    for (let r = 0; r < 8; r++) {
      for (let c = 0; c < 8; c++) {
        const isDark = (r + c) % 2 === 1;
        const mat = new THREE.MeshPhysicalMaterial({
          color: new THREE.Color(isDark ? palette.dark : palette.light),
          normalMap: sqNormal,
          normalScale: new THREE.Vector2(0.05, 0.05),
          roughness: isDark ? 0.58 : 0.65,
          metalness: 0.06,
          clearcoat: 0.08,
          clearcoatRoughness: 0.55,
          envMapIntensity: 0.45,
        });
        const sq = new THREE.Mesh(sqGeo, mat);
        const { x, z } = boardToWorld(r, c);
        sq.position.set(x, -0.04, z);
        sq.receiveShadow = true;
        sq.userData = { row: r, col: c };
        scene.add(sq);
        sqMeshes.push(sq);
      }
    }
    squareMeshesRef.current = sqMeshes;

    // Physical 3D Tournament Clock resting next to the board
    const clockGroup = new THREE.Group();
    const clockBody = new THREE.Mesh(
      new THREE.BoxGeometry(1.3, 0.42, 0.55),
      new THREE.MeshStandardMaterial({ color: 0x1e1d1a, roughness: 0.4, metalness: 0.3 })
    );
    clockBody.castShadow = true;
    clockGroup.add(clockBody);
    const dialMat = new THREE.MeshStandardMaterial({
      color: 0x81b64c,
      emissive: 0x364427,
      emissiveIntensity: 0.6,
    });
    const dial1 = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.22, 0.05), dialMat);
    dial1.position.set(-0.3, 0.02, 0.28);
    clockGroup.add(dial1);
    const dial2 = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.22, 0.05), dialMat);
    dial2.position.set(0.3, 0.02, 0.28);
    clockGroup.add(dial2);
    clockGroup.position.set(5.15, 0.02, 0);
    clockGroup.rotation.y = -Math.PI / 2;
    scene.add(clockGroup);

    const piecesGroup = new THREE.Group();
    scene.add(piecesGroup);
    piecesGroupRef.current = piecesGroup;

    const markersGroup = new THREE.Group();
    scene.add(markersGroup);
    markersGroupRef.current = markersGroup;

    // Raycaster for 3D clicking
    const raycaster = new THREE.Raycaster();
    const pointer = new THREE.Vector2();
    let downPos = { x: 0, y: 0 };

    const onPointerDown = (e: PointerEvent) => {
      downPos = { x: e.clientX, y: e.clientY };
    };

    const onPointerUp = (e: PointerEvent) => {
      const moved = Math.hypot(e.clientX - downPos.x, e.clientY - downPos.y);
      if (moved > 8) return; // Ignore orbit drag
      const rect = renderer.domElement.getBoundingClientRect();
      pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(pointer, camera);

      const hits = raycaster.intersectObjects([...sqMeshes, ...piecesGroup.children], true);
      for (const hit of hits) {
        let obj: THREE.Object3D | null = hit.object;
        while (obj) {
          if (typeof obj.userData?.row === 'number' && typeof obj.userData?.col === 'number') {
            onSquareClickRef.current({ row: obj.userData.row, col: obj.userData.col });
            return;
          }
          obj = obj.parent;
        }
      }
    };

    renderer.domElement.addEventListener('pointerdown', onPointerDown);
    renderer.domElement.addEventListener('pointerup', onPointerUp);

    const onResize = () => {
      if (!container) return;
      const w = container.clientWidth || 640;
      const h = container.clientHeight || 640;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
      composer?.setSize(w, h);
    };
    window.addEventListener('resize', onResize);
    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(onResize) : null;
    ro?.observe(container);

    let raf = 0;
    const animate = (now: number) => {
      // Unique 3D Unit Movement Choreography
      const activeAnims: MovingAnim[] = [];
      for (const a of animsRef.current) {
        const mesh = pieceMeshesRef.current.get(a.pieceId);
        if (!mesh) continue;
        const t = Math.min(1, (now - a.start) / a.duration);
        const ease = 1 - Math.pow(1 - t, 3);
        const x = a.fromX + (a.toX - a.fromX) * ease;
        const z = a.fromZ + (a.toZ - a.fromZ) * ease;

        if (a.moveStyle === 'warp_portal' || a.moveStyle === 'dark_phase') {
          if (t < 0.45) {
            const s = Math.max(0.02, 1 - t / 0.45);
            mesh.position.set(a.fromX, 0, a.fromZ);
            mesh.scale.set(s, s, s);
          } else {
            const s = Math.min(1, (t - 0.45) / 0.55);
            mesh.position.set(a.toX, 0, a.toZ);
            mesh.scale.set(s, s, s);
          }
        } else if (a.moveStyle === 'phase_submerge') {
          if (t < 0.45) {
            mesh.position.set(a.fromX, -(t / 0.45) * 0.65, a.fromZ);
          } else {
            const up = (t - 0.45) / 0.55;
            mesh.position.set(a.toX, -0.65 * (1 - up), a.toZ);
          }
        } else if (a.moveStyle === 'cavalry_arc') {
          const arcY = Math.sin(t * Math.PI) * 1.45;
          mesh.position.set(x, arcY, z);
          mesh.rotation.x = Math.sin(t * Math.PI) * 0.35;
        } else if (
          a.moveStyle === 'gravity_float' ||
          a.moveStyle === 'psychic_levitate' ||
          a.moveStyle === 'hive_orbit'
        ) {
          mesh.position.set(x, Math.sin(t * Math.PI) * 0.42, z);
        } else if (a.moveStyle === 'valkyrie_spin') {
          mesh.position.set(x, Math.sin(t * Math.PI) * 0.55, z);
          mesh.rotation.y = t * Math.PI * 2;
        } else if (a.moveStyle === 'seismic_fortress' || a.moveStyle === 'thruster_heavy') {
          mesh.position.set(x, 0.06 * Math.sin(t * Math.PI), z);
        } else {
          mesh.position.set(x, Math.sin(t * Math.PI) * 0.5, z);
        }

        if (t < 1) {
          activeAnims.push(a);
        } else {
          mesh.position.set(a.toX, 0, a.toZ);
          mesh.scale.set(1, 1, 1);
          mesh.rotation.x = 0;
        }
      }
      animsRef.current = activeAnims;

      // Capture debris gravity physics
      const aliveDebris: DebrisParticle[] = [];
      for (const d of debrisRef.current) {
        d.mesh.position.x += d.vx;
        d.mesh.position.y += d.vy;
        d.mesh.position.z += d.vz;
        d.vy -= 0.014;
        if (d.mesh.position.y < 0.05) {
          d.mesh.position.y = 0.05;
          d.vy *= -0.35;
        }
        d.mesh.rotation.x += d.vrx;
        d.mesh.rotation.y += d.vry;
        d.life -= 0.018;
        if (d.life > 0) {
          (d.mesh.material as THREE.MeshStandardMaterial).opacity = d.life;
          aliveDebris.push(d);
        } else {
          scene.remove(d.mesh);
        }
      }
      debrisRef.current = aliveDebris;

      // Selected piece smooth levitation & reactive combat overlays
      const selId = selectedIdRef.current;
      const elapsedSec = now * 0.001;
      for (const [id, mesh] of pieceMeshesRef.current.entries()) {
        if (id === selId) {
          mesh.position.y = 0.24 + Math.sin(now * 0.005) * 0.06;
          mesh.rotation.y += 0.018;
        } else if (mesh.rotation.z === 0 && !animsRef.current.some((a) => a.pieceId === id)) {
          mesh.rotation.y *= 0.85;
        }
        const pData = pieceDataRef.current.get(id);
        if (pData) {
          syncPieceCombatOverlays(mesh, pData, elapsedSec);
        }
      }

      shardSystemRef.current?.update(scene);
      decalSystemRef.current?.update(scene, now);

      // 3D shockwave rings on board plane
      const aliveWaves: { mesh: THREE.Mesh; life: number }[] = [];
      for (const w of shockwavesRef.current) {
        w.life -= 0.032;
        const s = 1 + (1 - w.life) * 2.4;
        w.mesh.scale.set(s, s, 1);
        (w.mesh.material as THREE.MeshBasicMaterial).opacity = Math.max(0, w.life);
        if (w.life > 0) {
          aliveWaves.push(w);
        } else {
          scene.remove(w.mesh);
        }
      }
      shockwavesRef.current = aliveWaves;

      // Trail dots fade-out
      const aliveDots: { mesh: THREE.Mesh; life: number }[] = [];
      for (const dot of trailDotsRef.current) {
        dot.life -= 0.045;
        dot.mesh.scale.setScalar(Math.max(0.05, dot.life));
        (dot.mesh.material as THREE.MeshBasicMaterial).opacity = Math.max(0, dot.life * 0.75);
        if (dot.life > 0) {
          aliveDots.push(dot);
        } else {
          scene.remove(dot.mesh);
          dot.mesh.geometry.dispose();
          (dot.mesh.material as THREE.Material).dispose();
        }
      }
      trailDotsRef.current = aliveDots;

      updateArenaEnvironment(envCtxRef.current, now * 0.001, weatherMultRef.current);

      controls.update();
      if (shakeRef.current > 0.002) {
        camera.position.x += (Math.random() - 0.5) * shakeRef.current;
        camera.position.y += (Math.random() - 0.5) * shakeRef.current;
        shakeRef.current *= 0.84;
      }

      const useBloom = qualityRef.current === 'ultra' || qualityRef.current === 'high';
      if (composer && useBloom) {
        try {
          composer.render();
        } catch {
          renderer.render(scene, camera);
        }
      } else {
        renderer.render(scene, camera);
      }
      raf = requestAnimationFrame(animate);
    };
    raf = requestAnimationFrame(animate);

    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', onResize);
      ro?.disconnect();
      renderer.domElement.removeEventListener('pointerdown', onPointerDown);
      renderer.domElement.removeEventListener('pointerup', onPointerUp);
      resetBulletTime();
      shardSystemRef.current?.dispose(scene);
      decalSystemRef.current?.dispose(scene);
      shardSystemRef.current = null;
      decalSystemRef.current = null;
      for (const tex of hdriCacheRef.current.values()) {
        tex.dispose();
      }
      hdriCacheRef.current.clear();
      frameBump.dispose();
      sqNormal.dispose();
      controls.dispose();
      composer?.dispose();
      renderer.dispose();
      rendererRef.current = null;
      pieceMeshesRef.current.clear();
      pieceMetaRef.current.clear();
      pieceDataRef.current.clear();
      animsRef.current = [];
      prevBoardRef.current = null;
      piecesGroupRef.current = null;
      markersGroupRef.current = null;
      envCtxRef.current = null;
      lightsRef.current = null;
      backRimLightRef.current = null;
      fillLightRef.current = null;
      sceneRef.current = null;
    };
  }, []);

  // Switch 3D arena environment + cached HDRI in real time
  useEffect(() => {
    const scene = sceneRef.current;
    const lights = lightsRef.current;
    const renderer = rendererRef.current;
    if (!scene || !lights) return;
    if (envCtxRef.current?.envId !== arenaEnv) {
      envCtxRef.current = buildArenaEnvironment(scene, arenaEnv, lights, envCtxRef.current);
    }
    const hdrPath = ARENA_HDRI_MAP[arenaEnv] ?? '/assets/hdri/studio_small_08_1k.hdr';
    scene.environmentIntensity = arenaEnv === 'quantum' ? 0.25 : 0.85;
    const cachedHdr = hdriCacheRef.current.get(hdrPath);
    if (cachedHdr) {
      scene.environment = cachedHdr;
    } else if (renderer) {
      const pmrem = new THREE.PMREMGenerator(renderer);
      new RGBELoader().load(
        hdrPath,
        (hdr) => {
          const envTex = pmrem.fromEquirectangular(hdr).texture;
          hdriCacheRef.current.set(hdrPath, envTex);
          if (envCtxRef.current?.envId === arenaEnv) {
            scene.environment = envTex;
            scene.environmentIntensity = arenaEnv === 'quantum' ? 0.25 : 0.85;
          }
          hdr.dispose();
          pmrem.dispose();
        },
        undefined,
        () => pmrem.dispose()
      );
    }
  }, [arenaEnv]);

  // Dynamic Weather Intensity by Turn Phase & Check
  useEffect(() => {
    const w = computeWeatherModifiers(
      gameState.moveHistory.length,
      gameState.status === 'check'
    );
    weatherMultRef.current = w.particleSpeedMult;
  }, [gameState.moveHistory.length, gameState.status]);

  // Update renderer quality profile dynamically
  useEffect(() => {
    const renderer = rendererRef.current;
    if (!renderer) return;
    const maxDpr =
      graphicsQuality === 'ultra' ? 2 : graphicsQuality === 'high' ? 1.75 : graphicsQuality === 'medium' ? 1.25 : 1;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, maxDpr));
    renderer.shadowMap.enabled = graphicsQuality === 'ultra' || graphicsQuality === 'high';
  }, [graphicsQuality]);

  // Camera Presets 1-5 with smooth GSAP transitions
  useEffect(() => {
    const cam = cameraRef.current;
    const controls = controlsRef.current;
    if (!cam || !controls || viewMode !== '3d') return;
    const s = flipped ? -1 : 1;
    const targets: Record<CameraPresetId, { x: number; y: number; z: number }> = {
      1: { x: 0, y: 9.0, z: s * 8.8 },
      2: { x: 0, y: 4.3, z: s * 10.2 },
      3: { x: 0, y: 13.4, z: s * 0.9 },
      4: { x: 7.2, y: 7.5, z: s * 7.2 },
      5: { x: -3.4, y: 5.5, z: s * 7.8 },
    };
    const pos = targets[cameraPreset] ?? targets[1];
    animateCameraCutscene(cam, pos, 0.65);
    controls.target.set(0, 0, 0);
    controls.update();
  }, [cameraPreset, flipped, viewMode]);

  // Reset camera smoothly when requested from 3D HUD
  useEffect(() => {
    if (!resetCameraSignal) return;
    const cam = cameraRef.current;
    const controls = controlsRef.current;
    if (!cam || !controls) return;
    animateCameraCutscene(cam, { x: 0, y: 8.6, z: flipped ? -8.2 : 8.2 }, 0.55);
    controls.target.set(0, 0, 0);
    controls.update();
  }, [resetCameraSignal, flipped]);

  // Trigger 3D volumetric ability VFX when an ability fires
  useEffect(() => {
    const scene = sceneRef.current;
    const ev = gameState.lastEvent;
    if (!scene || !ev?.to || ev.type === 'capture') return;
    const { x, z } = boardToWorld(ev.to.row, ev.to.col);
    const piece = displayBoard[ev.to.row]?.[ev.to.col];
    spawnAbility3DVfx(scene, x, z, piece?.faction ?? ev.faction ?? 'future', ev.type);
  }, [gameState.lastEvent, displayBoard]);

  // Update board square theme colors with high-contrast 3D studio palette
  useEffect(() => {
    const palette = BOARD_3D_PALETTES[boardTheme] ?? BOARD_3D_PALETTES.tournament;
    squareMeshesRef.current.forEach((sq) => {
      const { row, col } = sq.userData as Coord;
      const isDark = (row + col) % 2 === 1;
      const mat = sq.material as THREE.MeshStandardMaterial;
      mat.color.set(isDark ? palette.dark : palette.light);
    });
  }, [boardTheme, theme]);

  // Keep Rim & Fill lights oriented relative to camera flip
  useEffect(() => {
    if (backRimLightRef.current) {
      backRimLightRef.current.position.set(-4.5, 5.2, flipped ? 9.5 : -9.5);
    }
    if (fillLightRef.current) {
      fillLightRef.current.position.set(3.5, 4.5, flipped ? -9.5 : 9.5);
    }
  }, [flipped]);

  // Camera view mode + Check crimson frame glow + Cutscene travelling
  useEffect(() => {
    const camera = cameraRef.current;
    const controls = controlsRef.current;
    const frame = frameMeshRef.current;
    if (!camera || !controls) return;

    controls.enabled = viewMode === 'free3d';

    if (frame) {
      const mat = frame.material as THREE.MeshStandardMaterial;
      mat.emissive.setHex(gameState.status === 'check' ? 0x991b1b : 0x000000);
      mat.emissiveIntensity = gameState.status === 'check' ? 0.85 : 0;
    }

    if (brilliantEdit) {
      const { x, z } = boardToWorld(brilliantEdit.square.row, brilliantEdit.square.col);
      camera.position.set(x + 2.1, 4.2, z + (flipped ? -3.4 : 3.4));
      controls.target.set(x, 0.3, z);
      controls.update();
      return;
    }

    if (isMate && gameState.checkmateMeta) {
      const kSq = gameState.checkmateMeta.defeatedKingSquare;
      const { x, z } = boardToWorld(kSq.row, kSq.col);
      camera.position.set(x + 2.4, 3.8, z + (flipped ? -3.6 : 3.6));
      controls.target.set(x, 0.2, z);
      controls.update();
      return;
    }

    if (viewMode === '3d') {
      camera.position.set(0, 9.0, flipped ? -8.8 : 8.8);
      controls.target.set(0, 0, 0);
      controls.update();
    }
  }, [viewMode, flipped, brilliantEdit, isMate, gameState.status, gameState.checkmateMeta]);

  // Sync 3D pieces + trigger parabolic move arcs, capture debris & toppled King on mate
  useEffect(() => {
    const group = piecesGroupRef.current;
    const scene = sceneRef.current;
    if (!group || !scene) return;

    const prevMap = new Map<string, Coord>();
    if (prevBoardRef.current) {
      for (let r = 0; r < 8; r++) {
        for (let c = 0; c < 8; c++) {
          const p = prevBoardRef.current[r][c];
          if (p) prevMap.set(p.id, { row: r, col: c });
        }
      }
    }

    const activeIds = new Set<string>();

    for (let r = 0; r < 8; r++) {
      for (let c = 0; c < 8; c++) {
        const p = displayBoard[r][c];
        if (!p) continue;
        activeIds.add(p.id);
        const { x, z } = boardToWorld(r, c);

        let mesh = pieceMeshesRef.current.get(p.id);
        const prevMeta = pieceMetaRef.current.get(p.id);
        if (
          mesh &&
          prevMeta &&
          (prevMeta.faction !== p.faction ||
            prevMeta.type !== p.type ||
            prevMeta.color !== p.color)
        ) {
          group.remove(mesh);
          pieceMeshesRef.current.delete(p.id);
          mesh = undefined;
        }
        pieceMetaRef.current.set(p.id, { faction: p.faction, color: p.color, type: p.type });
        pieceDataRef.current.set(p.id, p);
        if (!mesh) {
          mesh = createDynamic3DPieceGroup(p.type, p.faction, p.color, gameState.gameMode === 'overpowered');
          mesh.position.set(x, 0, z);
          group.add(mesh);
          pieceMeshesRef.current.set(p.id, mesh);
        } else {
          if (mesh.parent !== group) group.add(mesh);
          const prevCoord = prevMap.get(p.id);
          if (prevCoord && (prevCoord.row !== r || prevCoord.col !== c)) {
            const fromW = boardToWorld(prevCoord.row, prevCoord.col);
            const moveStyle: MoveMotionStyle =
              p.faction === 'classic'
                ? p.type === 'n'
                  ? 'cavalry_arc'
                  : 'crown_march'
                : getUnitMotion(p.faction, p.type).moveStyle;
            animatePieceMoveGsap({
              mesh,
              pieceType: p.type,
              moveStyle,
              fromX: fromW.x,
              fromZ: fromW.z,
              toX: x,
              toZ: z,
              onCameraShake: (intensity) => {
                shakeRef.current = Math.max(shakeRef.current, intensity);
              },
              onTrailDot: (tx, ty, tz) => {
                if (p.faction === 'classic') return;
                const dot = new THREE.Mesh(
                  new THREE.SphereGeometry(0.075, 8, 8),
                  new THREE.MeshBasicMaterial({
                    color: getFactionParticleColor(p.faction, p.color),
                    transparent: true,
                    opacity: 0.75,
                    blending: THREE.AdditiveBlending,
                  })
                );
                dot.position.set(tx, ty, tz);
                scene.add(dot);
                trailDotsRef.current.push({ mesh: dot, life: 1 });
              },
              onLand: (lx, lz, heavy) => {
                if (!heavy) return;
                const wave = new THREE.Mesh(
                  new THREE.RingGeometry(0.14, 0.24, 24),
                  new THREE.MeshBasicMaterial({
                    color: getFactionParticleColor(p.faction, p.color),
                    side: THREE.DoubleSide,
                    transparent: true,
                    opacity: 0.75,
                    blending: THREE.AdditiveBlending,
                  })
                );
                wave.rotation.x = -Math.PI / 2;
                wave.position.set(lx, 0.025, lz);
                scene.add(wave);
                shockwavesRef.current.push({ mesh: wave, life: 0.85 });
              },
            });
          } else {
            mesh.position.set(x, 0, z);
          }
        }
        mesh.userData = { row: r, col: c };

        // Topple defeated King on Checkmate
        if (isMate && p.type === 'k' && p.color === gameState.turn) {
          mesh.rotation.z = Math.PI / 2;
          mesh.position.y = 0.25;
        } else {
          mesh.rotation.z = 0;
        }
      }
    }

    // Remove captured pieces & spawn ShardExplosionSystem + BoardCombatDecals + Bullet-Time on Queen capture
    for (const [id, mesh] of pieceMeshesRef.current.entries()) {
      if (!activeIds.has(id)) {
        const pos = mesh.position.clone();
        const meta = pieceMetaRef.current.get(id);
        const pColor = meta ? getFactionParticleColor(meta.faction, meta.color) : 0xf97316;
        shardSystemRef.current?.spawnExplosion(scene, pos.x, pos.z, pColor, pieceMeshesRef.current);
        decalSystemRef.current?.spawnDecal(scene, pos.x, pos.z, pColor);
        if (meta?.type === 'q') {
          triggerBulletTimeImpact(1100);
        }
        group.remove(mesh);
        pieceMeshesRef.current.delete(id);
        pieceMetaRef.current.delete(id);
        pieceDataRef.current.delete(id);

        // 3D shockwave ring on board plane
        const wave = new THREE.Mesh(
          new THREE.RingGeometry(0.18, 0.28, 28),
          new THREE.MeshBasicMaterial({
            color: pColor,
            side: THREE.DoubleSide,
            transparent: true,
            opacity: 0.9,
            blending: THREE.AdditiveBlending,
          })
        );
        wave.rotation.x = -Math.PI / 2;
        wave.position.set(pos.x, 0.03, pos.z);
        scene.add(wave);
        shockwavesRef.current.push({ mesh: wave, life: 1 });
      }
    }

    selectedIdRef.current = selectedSquare
      ? displayBoard[selectedSquare.row]?.[selectedSquare.col]?.id ?? null
      : null;

    prevBoardRef.current = displayBoard.map((row) => row.map((p) => (p ? { ...p } : null)));
  }, [displayBoard, gameState.gameMode, gameState.turn, isMate]);

  // Selection, Legal Move discs, Hint & Ability target markers
  const markerData = useMemo(
    () => ({ selectedSquare, legalMoves, abilityTargets, hintMove }),
    [selectedSquare, legalMoves, abilityTargets, hintMove]
  );

  useEffect(() => {
    const mGroup = markersGroupRef.current;
    if (!mGroup) return;
    while (mGroup.children.length > 0) mGroup.remove(mGroup.children[0]);

    const addDisc = (r: number, c: number, radius: number, color: number, opacity = 0.7) => {
      const { x, z } = boardToWorld(r, c);
      const mesh = new THREE.Mesh(
        new THREE.CylinderGeometry(radius, radius, 0.02, 20),
        new THREE.MeshBasicMaterial({ color, transparent: true, opacity })
      );
      mesh.position.set(x, 0.02, z);
      mesh.userData = { row: r, col: c };
      mGroup.add(mesh);
    };

    if (markerData.selectedSquare) {
      addDisc(markerData.selectedSquare.row, markerData.selectedSquare.col, 0.46, 0xfacc15, 0.35);
      const { x, z } = boardToWorld(markerData.selectedSquare.row, markerData.selectedSquare.col);
      const torus = new THREE.Mesh(
        new THREE.TorusGeometry(0.42, 0.03, 10, 28),
        new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.85 })
      );
      torus.rotation.x = Math.PI / 2;
      torus.position.set(x, 0.04, z);
      mGroup.add(torus);
    }
    for (const lm of markerData.legalMoves) {
      if (colorblindMode) {
        const { x, z } = boardToWorld(lm.to.row, lm.to.col);
        const diamond = new THREE.Mesh(
          new THREE.BoxGeometry(0.24, 0.025, 0.24),
          new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.72 })
        );
        diamond.rotation.y = Math.PI / 4;
        diamond.position.set(x, 0.025, z);
        diamond.userData = { row: lm.to.row, col: lm.to.col };
        mGroup.add(diamond);
      } else {
        addDisc(lm.to.row, lm.to.col, 0.18, 0x000000, 0.32);
      }
    }
    for (const at of markerData.abilityTargets) {
      addDisc(at.row, at.col, 0.44, 0x22d3ee, 0.48);
    }
    if (markerData.hintMove) {
      addDisc(markerData.hintMove.from.row, markerData.hintMove.from.col, 0.44, 0x81b64c, 0.45);
      addDisc(markerData.hintMove.to.row, markerData.hintMove.to.col, 0.44, 0x81b64c, 0.55);
    }
  }, [markerData]);

  return (
    <div className="relative h-full w-full overflow-hidden bg-[#040814]">
      <div ref={mountRef} className="h-full w-full cursor-pointer" />

      {/* 3D Brilliant Impact Frame + Seal */}
      {brilliantImpactFlash && (
        <div className="pointer-events-none absolute inset-0 z-30 bg-white/75 mix-blend-difference" />
      )}
      {brilliantEdit && (
        <div className="pointer-events-none absolute top-4 right-4 z-40 flex h-12 w-12 items-center justify-center rounded-full border-2 border-white bg-[#1baca6] text-base font-black text-white shadow-xl">
          !!
        </div>
      )}
    </div>
  );
};
