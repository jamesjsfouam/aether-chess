import { SceneryBackdrop } from './SceneryBackdrop';
import { publicAsset, STUDIO_ENVIRONMENT } from '../config/assets';
import { memo, useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { HDRLoader } from 'three/examples/jsm/loaders/HDRLoader.js';
import { EXRLoader } from 'three/examples/jsm/loaders/EXRLoader.js';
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
  FactionId,
  GameState,
  LegalMove,
  Piece,
} from '../engine/types';
import { disposeObjectResources } from './three/disposeResources';
import { createDynamic3DPieceGroup, disposeDynamicPieceGroup } from './three/DynamicPieceLoader';
import {
  ARENA_HDRI_MAP,
  buildArenaEnvironment,
  disposeArenaEnvironment,
  updateArenaEnvironment,
  type ArenaEnvironmentContext,
} from './three/ArenaEnvironmentBuilder';
import { computeWeatherModifiers } from './three/DynamicArenaWeather';
import { syncPieceCombatOverlays } from './three/PieceCombatOverlays';
import { BoardCombatDecals } from './fx/BoardCombatDecals';
import { getFinisherSpec } from './fx/CheckmateFinishersMatrix';
import { resetBulletTime, triggerBulletTimeImpact } from './fx/InGameExecutionDirector';
import { PieceAnimationController } from './fx/PieceAnimationController';
import { getOrCreateVFXPool } from '../three/VFXPrewarmer';
import { ShardExplosionSystem } from './fx/ShardExplosionSystem';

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
  campaignFlyInSignal?: number;
  onWebGLUnavailable?: () => void;
  checkmateCinematicActive?: boolean;
  previewCheckmateMeta?: GameState['checkmateMeta'] | null;
  onCheckmateCinematicComplete?: () => void;
  flipped?: boolean;
  enableScreenShake?: boolean;
  isViewingHistory: boolean;
  selectedSquare: Coord | null;
  legalMoves: LegalMove[];
  abilityTargets: Coord[];
  brilliantEdit: { id: string; square: Coord } | null;
  hintMove?: { from: Coord; to: Coord } | null;
  pinFeedback: { squares: Coord[]; id: number } | null;
  onSquareClick: (coord: Coord) => void;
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

export const ChessBoard3D = memo(function ChessBoard3D({
  gameState,
  displayBoard,
  boardTheme,
  viewMode,
  arenaEnv = 'orbital',
  cameraPreset = 1,
  graphicsQuality = 'high',
  colorblindMode = false,
  resetCameraSignal = 0,
  campaignFlyInSignal = 0,
  onWebGLUnavailable,
  checkmateCinematicActive = false,
  previewCheckmateMeta = null,
  onCheckmateCinematicComplete,
  flipped = false,
  enableScreenShake = true,
  isViewingHistory,
  selectedSquare,
  legalMoves,
  abilityTargets,
  brilliantEdit,
  hintMove,
  pinFeedback,
  onSquareClick,
}: Props) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const webGLUnavailable = useRef(onWebGLUnavailable);
  webGLUnavailable.current = onWebGLUnavailable;
  const onSquareClickRef = useRef(onSquareClick);
  onSquareClickRef.current = onSquareClick;

  const sceneRef = useRef<THREE.Scene | null>(null);
  const cameraRef = useRef<THREE.PerspectiveCamera | null>(null);
  const controlsRef = useRef<OrbitControls | null>(null);
  const piecesGroupRef = useRef<THREE.Group | null>(null);
  const markersGroupRef = useRef<THREE.Group | null>(null);
  const pieceMeshesRef = useRef<Map<string, THREE.Group>>(new Map());
  const squaresRef = useRef<THREE.InstancedMesh | null>(null);
  const frameMeshRef = useRef<THREE.Mesh | null>(null);
  const animations = useRef<PieceAnimationController | null>(null);
  const previousActionRef = useRef<string | undefined>(undefined);
  const previousEventRef = useRef<string | undefined>(undefined);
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
  const shakeEnabled = useRef(enableScreenShake);
  shakeEnabled.current = enableScreenShake;
  const pieceMetaRef = useRef<Map<string, { faction: FactionId; color: 'w' | 'b'; type: Piece['type'] }>>(new Map());
  const pieceDataRef = useRef<Map<string, Piece>>(new Map());
  const decalSystemRef = useRef<BoardCombatDecals | null>(null);
  const rendererRef = useRef<THREE.WebGLRenderer | null>(null);
  const hdriCacheRef = useRef<Map<string, THREE.WebGLRenderTarget>>(new Map());
  const weatherMultRef = useRef(1);
  const qualityRef = useRef(graphicsQuality);
  qualityRef.current = graphicsQuality;
  const [brilliantImpactFlash, setBrilliantImpactFlash] = useState(false);

  const theme = BOARD_THEMES[boardTheme];
  const activeCheckmateMeta = previewCheckmateMeta ?? gameState.checkmateMeta;
  const isMate =
    !isViewingHistory &&
    ((gameState.status === 'checkmate' && Boolean(gameState.checkmateMeta)) ||
      Boolean(previewCheckmateMeta && checkmateCinematicActive));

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
    sceneRef.current = scene;

    const camera = new THREE.PerspectiveCamera(42, width / height, 0.1, 100);
    camera.position.set(0, 9.0, 8.8);
    cameraRef.current = camera;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        alpha: true,
        antialias: qualityRef.current !== 'power_saver',
        powerPreference: 'high-performance',
      });
    } catch {
      webGLUnavailable.current?.();
      return;
    }
    renderer.setClearColor(0x121417, 0);
    renderer.setSize(width, height);
    const maxDpr =
      qualityRef.current === 'ultra' ? 2 : qualityRef.current === 'high' ? 1.75 : qualityRef.current === 'medium' ? 1.25 : 1;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, maxDpr));
    renderer.shadowMap.enabled = qualityRef.current === 'ultra' || qualityRef.current === 'high';
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 0.88;
    rendererRef.current = renderer;
    (window as unknown as { __AETHER_GL_INFO__?: () => unknown }).__AETHER_GL_INFO__ = () => ({
      memory: renderer.info.memory,
      render: renderer.info.render,
    });
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const pool = getOrCreateVFXPool(scene, renderer, camera);
    animations.current = new PieceAnimationController(
      scene,
      (intensity) => {
        if (shakeEnabled.current) shakeRef.current = Math.max(shakeRef.current, intensity);
      },
      (zoomOutFactor) => {
        if (!controlsRef.current) return;
        const targetDist = 11.4 * (1 + zoomOutFactor);
        const dir = camera.position.clone().sub(controlsRef.current.target).normalize();
        camera.position.copy(controlsRef.current.target).addScaledVector(dir, targetDist);
      }
    );
    void pool;
    decalSystemRef.current = new BoardCombatDecals();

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
        0.26,
        0.35,
        1.45
      );
      composer.addPass(bloomPass);
      composer.addPass(new OutputPass());
    } catch {
      composer = null;
    }

    // Beveled Studio Frame with PBR bump texture
    const texLoader = new THREE.TextureLoader();
    const frameBump = texLoader.load(publicAsset('/assets/textures/frame_bump.jpg'));
    frameBump.wrapS = THREE.RepeatWrapping;
    frameBump.wrapT = THREE.RepeatWrapping;
    frameBump.repeat.set(3, 3);

    const frameGeo = new THREE.BoxGeometry(8.9, 0.42, 8.9);
    const frameMat = new THREE.MeshPhysicalMaterial({
      color: 0x28292c,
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
    const sqNormal = texLoader.load(publicAsset('/assets/textures/surface_normal.jpg'));
    sqNormal.wrapS = THREE.RepeatWrapping;
    sqNormal.wrapT = THREE.RepeatWrapping;
    const sqGeo = new THREE.BoxGeometry(1, 0.08, 1);
    const tileMaterial = new THREE.MeshPhysicalMaterial({
      normalMap: sqNormal,
      normalScale: new THREE.Vector2(0.05, 0.05),
      roughness: 0.61,
      metalness: 0.06,
      clearcoat: 0.08,
      clearcoatRoughness: 0.55,
      envMapIntensity: 0.45,
    });
    const tiles = new THREE.InstancedMesh(sqGeo, tileMaterial, 64);
    const transform = new THREE.Matrix4();
    for (let i = 0; i < tiles.count; i++) {
      const { x, z } = boardToWorld(Math.floor(i / 8), i % 8);
      tiles.setMatrixAt(i, transform.makeTranslation(x, -0.04, z));
    }
    tiles.receiveShadow = true;
    scene.add(tiles);
    squaresRef.current = tiles;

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
    clockGroup.position.set(5.15, -0.12, 0);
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

      const hits = raycaster.intersectObjects([tiles, ...piecesGroup.children], true);
      for (const hit of hits) {
        if (hit.object === tiles && hit.instanceId !== undefined) {
          onSquareClickRef.current({ row: Math.floor(hit.instanceId / 8), col: hit.instanceId % 8 });
          return;
        }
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
    let lastOverlayUpdate = -Infinity;
    const animate = (now: number) => {
      const refreshOverlays = now - lastOverlayUpdate >= 33;
      if (refreshOverlays) lastOverlayUpdate = now;
      // Selected piece smooth levitation & reactive combat overlays
      const selId = selectedIdRef.current;
      const elapsedSec = now * 0.001;
      for (const [id, mesh] of pieceMeshesRef.current.entries()) {
        if (!animations.current?.isMoving(mesh) && mesh.rotation.z !== Math.PI / 2) {
          mesh.position.y = id === selId ? 0.24 + Math.sin(now * 0.005) * 0.06 : 0;
        }
        const pData = pieceDataRef.current.get(id);
        if (pData && refreshOverlays) {
          syncPieceCombatOverlays(mesh, pData, elapsedSec);
        }
      }

      decalSystemRef.current?.update(scene, now);

      updateArenaEnvironment(envCtxRef.current, now * 0.001, weatherMultRef.current);

      controls.update();
      const shakeX = (Math.random() - 0.5) * shakeRef.current;
      const shakeY = (Math.random() - 0.5) * shakeRef.current;
      camera.position.x += shakeX;
      camera.position.y += shakeY;
      shakeRef.current = shakeRef.current > 0.002 ? shakeRef.current * 0.84 : 0;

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
      camera.position.x -= shakeX;
      camera.position.y -= shakeY;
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
      animations.current?.clear();
      animations.current = null;
      decalSystemRef.current?.dispose(scene);
      decalSystemRef.current = null;
      for (const target of hdriCacheRef.current.values()) target.dispose();
      if (envCtxRef.current) disposeArenaEnvironment(envCtxRef.current);
      for (const piece of pieceMeshesRef.current.values()) disposeDynamicPieceGroup(piece);
      markersGroupRef.current?.removeFromParent();
      tiles.dispose();
      squaresRef.current = null;
      disposeObjectResources(scene);
      keyLight.shadow.dispose();
      hdriCacheRef.current.clear();
      frameBump.dispose();
      sqNormal.dispose();
      controls.dispose();
      composer?.passes.forEach((pass) => pass.dispose());
      composer?.dispose();
      renderer.dispose();
      renderer.forceContextLoss();
      renderer.domElement.remove();
      delete (window as unknown as { __AETHER_GL_INFO__?: () => unknown }).__AETHER_GL_INFO__;
      rendererRef.current = null;
      pieceMeshesRef.current.clear();
      pieceMetaRef.current.clear();
      pieceDataRef.current.clear();
      previousActionRef.current = undefined;
      previousEventRef.current = undefined;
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
    const hdrPath = ARENA_HDRI_MAP[arenaEnv] ?? STUDIO_ENVIRONMENT;
    scene.environmentIntensity = arenaEnv === 'quantum' ? 0.45 : 0.78;
    const cachedHdr = hdriCacheRef.current.get(hdrPath);
    if (cachedHdr) {
      scene.environment = cachedHdr.texture;
      return;
    }
    if (!renderer) return;
    let cancelled = false;
    const pmrem = new THREE.PMREMGenerator(renderer);
    const onLoadEnv = (tex: THREE.DataTexture) => {
      if (!cancelled) {
        const target = pmrem.fromEquirectangular(tex);
        hdriCacheRef.current.set(hdrPath, target);
        scene.environment = target.texture;
      }
      tex.dispose();
      pmrem.dispose();
    };
    if (hdrPath.endsWith('.exr')) {
      new EXRLoader().load(hdrPath, onLoadEnv, undefined, () => pmrem.dispose());
    } else {
      new HDRLoader().load(hdrPath, onLoadEnv, undefined, () => pmrem.dispose());
    }
    return () => {
      cancelled = true;
      pmrem.dispose();
    };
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

  // 2.2s Pre-Match Campaign Orbital Fly-In over newly unlocked pieces
  useEffect(() => {
    if (!campaignFlyInSignal) return;
    const cam = cameraRef.current;
    const controls = controlsRef.current;
    if (!cam || !controls) return;
    const s = flipped ? -1 : 1;
    cam.position.set(-4.2, 2.5, s * 4.8);
    controls.target.set(0, 0.35, s * 2.1);
    controls.update();
    animateCameraCutscene(cam, { x: 2.8, y: 4.4, z: s * 5.8 }, 1.05, () => {
      animateCameraCutscene(cam, { x: 0, y: 9.0, z: s * 8.8 }, 1.1);
      controls.target.set(0, 0, 0);
      controls.update();
    });
  }, [campaignFlyInSignal, flipped]);

  const actionEvent = gameState.actionEvent ?? gameState.lastEvent;
  useEffect(() => {
    const effects = animations.current;
    if (!effects || !actionEvent?.to || previousEventRef.current === actionEvent.id) return;
    previousEventRef.current = actionEvent.id;
    if (isViewingHistory) return;
    const from = actionEvent.from && boardToWorld(actionEvent.from.row, actionEvent.from.col);
    const to = boardToWorld(actionEvent.to.row, actionEvent.to.col);
    const affected = actionEvent.affected?.map(({ row, col }) => boardToWorld(row, col)) ?? [];
    effects.ability(actionEvent.type, actionEvent.faction, from, to, affected);
  }, [actionEvent, isViewingHistory]);

  useEffect(() => {
    for (const { row, col } of pinFeedback?.squares ?? []) {
      animations.current?.pinFlash(boardToWorld(row, col));
    }
  }, [pinFeedback]);

  // Update board square theme colors with high-contrast 3D studio palette
  useEffect(() => {
    const palette = BOARD_3D_PALETTES[boardTheme] ?? BOARD_3D_PALETTES.tournament;
    const tiles = squaresRef.current;
    if (!tiles) return;
    const tint = new THREE.Color();
    for (let i = 0; i < tiles.count; i++) {
      const dark = (Math.floor(i / 8) + i % 8) % 2 === 1;
      tiles.setColorAt(i, tint.set(dark ? palette.dark : palette.light));
    }
    if (tiles.instanceColor) tiles.instanceColor.needsUpdate = true;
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

    if (isMate && activeCheckmateMeta) {
      const kSq = activeCheckmateMeta.defeatedKingSquare;
      const { x, z } = boardToWorld(kSq.row, kSq.col);
      if (checkmateCinematicActive) {
        const meta = activeCheckmateMeta;
        const effectiveFaction = meta.faction === 'classic' ? 'future' : meta.faction;
        try {
          void getFinisherSpec(effectiveFaction, meta.deliveringPiece).playAudio();
        } catch {
          // Ignore audio blocks
        }
        const s = flipped ? -1 : 1;
        camera.position.set(x + 2.6, 2.5, z + s * 3.8);
        controls.target.set(x, 0.45, z);
        controls.update();
        animateCameraCutscene(camera, { x: x - 2.1, y: 2.35, z: z + s * 3.1 }, 1.35, () => {
          animateCameraCutscene(camera, { x: x + 1.8, y: 3.1, z: z + s * 3.4 }, 1.8);
        });
        return;
      }
      camera.position.set(x + 2.4, 3.8, z + (flipped ? -3.6 : 3.6));
      controls.target.set(x, 0.2, z);
      controls.update();
      return;
    }

    if (gameState.status === 'check' && viewMode === '3d') {
      for (let r = 0; r < 8; r++) {
        for (let c = 0; c < 8; c++) {
          const p = displayBoard[r][c];
          if (p && p.type === 'k' && p.color === gameState.turn) {
            const { x, z } = boardToWorld(r, c);
            const s = flipped ? -1 : 1;
            animateCameraCutscene(camera, { x: x * 0.35, y: 7.4, z: s * 7.2 + z * 0.25 }, 0.24, () => {
              animateCameraCutscene(camera, { x: 0, y: 9.0, z: s * 8.8 }, 0.45);
            });
            break;
          }
        }
      }
    }

    if (viewMode === '3d') {
      camera.position.set(0, 9.0, flipped ? -8.8 : 8.8);
      controls.target.set(0, 0, 0);
      controls.update();
    }
  }, [viewMode, flipped, brilliantEdit, isMate, checkmateCinematicActive, gameState.status, activeCheckmateMeta, gameState.turn, displayBoard]);

  // 18 Unique On-Board 3D Checkmate Executions (Role x Faction) directly over the real board
  useEffect(() => {
    if (!checkmateCinematicActive || !activeCheckmateMeta) return;
    const scene = sceneRef.current;
    const meta = activeCheckmateMeta;
    const { x: kx, z: kz } = boardToWorld(meta.defeatedKingSquare.row, meta.defeatedKingSquare.col);
    const { x: ax, z: az } = boardToWorld(meta.deliveringSquare.row, meta.deliveringSquare.col);

    const factionColor =
      meta.faction === 'future'
        ? 0x38bdf8
        : meta.faction === 'medieval'
        ? 0xf59e0b
        : meta.faction === 'alien'
        ? 0x10b981
        : 0xf43f5e;

    const attackerPiece = displayBoard[meta.deliveringSquare.row]?.[meta.deliveringSquare.col];
    const attackerMesh = attackerPiece ? pieceMeshesRef.current.get(attackerPiece.id) : undefined;
    const defeatedKingPiece = displayBoard[meta.defeatedKingSquare.row]?.[meta.defeatedKingSquare.col];
    const defeatedKingMesh = defeatedKingPiece
      ? pieceMeshesRef.current.get(defeatedKingPiece.id)
      : undefined;
    const shards = new ShardExplosionSystem();

    // Board-level attack vector (from attacker crest to defeated king — zero generic sky beam)
    const dx = kx - ax;
    const dz = kz - az;
    const dist = Math.max(0.25, Math.hypot(dx, dz));
    const slashGeo = new THREE.CylinderGeometry(0.045, 0.075, dist, 12);
    const slashMat = new THREE.MeshBasicMaterial({
      color: factionColor,
      transparent: true,
      opacity: 0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const slashBeam = new THREE.Mesh(slashGeo, slashMat);
    slashBeam.position.set((ax + kx) * 0.5, 0.68, (az + kz) * 0.5);
    slashBeam.quaternion.setFromUnitVectors(
      new THREE.Vector3(0, 1, 0),
      new THREE.Vector3(dx, 0, dz).normalize()
    );
    scene?.add(slashBeam);

    const ringGeo = new THREE.TorusGeometry(0.45, 0.045, 12, 32);
    const ringMat = new THREE.MeshBasicMaterial({
      color: factionColor,
      transparent: true,
      opacity: 0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const ring = new THREE.Mesh(ringGeo, ringMat);
    ring.rotation.x = Math.PI / 2;
    ring.position.set(kx, 0.06, kz);
    scene?.add(ring);

    // Optional Singularity / Sovereign sphere at impact (Queen / Future)
    const orbGeo = new THREE.SphereGeometry(0.26, 16, 12);
    const orbMat = new THREE.MeshBasicMaterial({
      color: meta.faction === 'future' ? 0x050811 : factionColor,
      transparent: true,
      opacity: 0,
    });
    const orb = new THREE.Mesh(orbGeo, orbMat);
    orb.position.set(kx, 0.52, kz);
    scene?.add(orb);

    let shardRaf = 0;
    const tickShards = () => {
      if (scene) shards.update(scene);
      shardRaf = requestAnimationFrame(tickShards);
    };

    const tStrike = window.setTimeout(() => {
      if (attackerMesh) {
        if (meta.deliveringPiece === 'n') {
          attackerMesh.position.set((ax + kx) * 0.5, 2.4, (az + kz) * 0.5);
          window.setTimeout(() => {
            if (attackerMesh) attackerMesh.position.set(ax, 0, az);
          }, 420);
        } else if (meta.deliveringPiece === 'b') {
          slashMat.opacity = 0.96;
          attackerMesh.rotation.y += Math.PI;
        } else if (meta.deliveringPiece === 'r') {
          attackerMesh.position.set((ax + kx) * 0.65, 0.04, (az + kz) * 0.65);
          shakeRef.current = Math.max(shakeRef.current, 0.28);
          window.setTimeout(() => {
            if (attackerMesh) attackerMesh.position.set(ax, 0, az);
          }, 420);
        } else if (meta.deliveringPiece === 'q') {
          attackerMesh.position.set(ax, 0.95, az);
          attackerMesh.rotation.y += Math.PI * 1.5;
          slashMat.opacity = 0.9;
          orbMat.opacity = 0.95;
          window.setTimeout(() => {
            if (attackerMesh) attackerMesh.position.set(ax, 0, az);
          }, 520);
        } else if (meta.deliveringPiece === 'p') {
          attackerMesh.position.set((ax + kx) * 0.6, 0.35, (az + kz) * 0.6);
          window.setTimeout(() => {
            if (attackerMesh) attackerMesh.position.set(ax, 0, az);
          }, 360);
        } else {
          attackerMesh.position.set(ax, 0.35, az);
          window.setTimeout(() => {
            if (attackerMesh) attackerMesh.position.set(ax, 0, az);
          }, 360);
        }
      }
      ringMat.opacity = 0.92;
      ring.scale.set(2.4, 2.4, 1);
    }, 380);

    // Custom Faction King Destruction Particles (Voxels / Stone Shards / Bio Bubbles)
    const burstCount = 28;
    const burstGeo =
      meta.faction === 'future'
        ? new THREE.BoxGeometry(0.11, 0.11, 0.11)
        : meta.faction === 'alien'
        ? new THREE.SphereGeometry(0.09, 10, 8)
        : new THREE.OctahedronGeometry(0.12, 0);
    const burstMat = new THREE.MeshBasicMaterial({
      color: meta.faction === 'future' ? 0x2b7fff : meta.faction === 'alien' ? 0x1f8a70 : 0xc8963e,
      transparent: true,
      opacity: 0,
    });
    const burstGroup = new THREE.Group();
    const burstPieces = Array.from({ length: burstCount }, (_, idx) => {
      const m = new THREE.Mesh(burstGeo, burstMat);
      const ang = (idx / burstCount) * Math.PI * 2;
      const spd = 0.6 + (idx % 5) * 0.35;
      m.userData = { vx: Math.cos(ang) * spd, vy: 1.2 + (idx % 4) * 0.55, vz: Math.sin(ang) * spd };
      m.position.set(kx, 0.45, kz);
      burstGroup.add(m);
      return m;
    });
    scene?.add(burstGroup);
    let burstStart = 0;
    let burstRaf = 0;
    const tickBurst = (now: number) => {
      if (!burstStart) burstStart = now;
      const t = Math.min(1, (now - burstStart) / 1400);
      burstMat.opacity = 0.95 * (1 - t);
      for (const m of burstPieces) {
        const { vx, vy, vz } = m.userData as { vx: number; vy: number; vz: number };
        if (meta.faction === 'future') {
          m.position.set(kx + vx * t * 0.9, 0.45 + vy * t * 1.6, kz + vz * t * 0.9);
        } else if (meta.faction === 'alien') {
          m.position.set(kx + vx * t * 1.1, 0.35 + Math.sin(t * 6 + vx) * 0.3 + vy * t * 0.6, kz + vz * t * 1.1);
        } else {
          m.position.set(kx + vx * t * 1.6, Math.max(0.08, 0.45 + vy * t - 2.6 * t * t), kz + vz * t * 1.6);
        }
        m.rotation.x += 0.08;
        m.rotation.y += 0.1;
        m.scale.setScalar(Math.max(0.05, 1 - t * 0.85));
      }
      if (t < 1) burstRaf = requestAnimationFrame(tickBurst);
    };

    const tImpact = window.setTimeout(() => {
      triggerBulletTimeImpact(1400);
      shakeRef.current = Math.max(shakeRef.current, 0.35);
      if (scene) {
        shards.spawnExplosion(scene, kx, kz, factionColor, pieceMeshesRef.current);
        decalSystemRef.current?.spawnDecal(scene, kx, kz, factionColor);
        shardRaf = requestAnimationFrame(tickShards);
        burstRaf = requestAnimationFrame(tickBurst);
      }
      if (defeatedKingMesh) {
        if (meta.faction === 'future' || meta.faction === 'alien') {
          defeatedKingMesh.visible = false;
        } else {
          defeatedKingMesh.rotation.z = Math.PI / 2;
          defeatedKingMesh.position.y = 0.24;
          defeatedKingMesh.scale.setScalar(0.85);
        }
      }
      ring.scale.set(4.5, 4.5, 1);
      slashMat.opacity = 0.15;
      orbMat.opacity = 0;
    }, 1250);

    const tDone = window.setTimeout(() => {
      if (defeatedKingMesh) {
        defeatedKingMesh.visible = true;
        defeatedKingMesh.scale.setScalar(1);
        defeatedKingMesh.rotation.z = 0;
      }
      onCheckmateCinematicComplete?.();
    }, 3500);

    return () => {
      window.clearTimeout(tStrike);
      window.clearTimeout(tImpact);
      window.clearTimeout(tDone);
      if (shardRaf) cancelAnimationFrame(shardRaf);
      if (burstRaf) cancelAnimationFrame(burstRaf);
      if (scene) shards.dispose(scene);
      if (defeatedKingMesh) {
        defeatedKingMesh.visible = true;
        defeatedKingMesh.scale.setScalar(1);
        defeatedKingMesh.rotation.z = 0;
      }
      scene?.remove(burstGroup);
      burstGeo.dispose();
      burstMat.dispose();
      scene?.remove(slashBeam);
      scene?.remove(ring);
      scene?.remove(orb);
      slashGeo.dispose();
      slashMat.dispose();
      ringGeo.dispose();
      ringMat.dispose();
      orbGeo.dispose();
      orbMat.dispose();
    };
  }, [checkmateCinematicActive, activeCheckmateMeta, displayBoard, onCheckmateCinematicComplete]);

  // Boss Phase 2 Critical Arena Lighting
  useEffect(() => {
    if (gameState.bossPhase !== 2) return;
    const lights = lightsRef.current;
    if (lights) {
      lights.rimLight.color.set('#ef4444');
      lights.rimLight.intensity = 2.2;
      lights.keyLight.color.set('#fde68a');
    }
  }, [gameState.bossPhase]);

  // Sync 3D pieces + trigger parabolic move arcs, capture debris & toppled King on mate
  useEffect(() => {
    const group = piecesGroupRef.current;
    const scene = sceneRef.current;
    const controller = animations.current;
    if (!group || !scene || !controller) return;

    const action = gameState.moveHistory.at(-1);
    const animateAction = !isViewingHistory && Boolean(action && action.id !== previousActionRef.current);
    previousActionRef.current = action?.id;
    if (isViewingHistory) controller.clear();
    const oldBoard = prevBoardRef.current;
    const source = action?.from;
    const attacker = source && oldBoard?.[source.row][source.col];
    const capture = action?.kind === 'capture' || (action?.kind === 'promotion' &&
      Boolean(action.to && oldBoard?.[action.to.row][action.to.col]));
    const direction = source && action?.to
      ? Math.atan2(action.to.row - source.row, action.to.col - source.col)
      : undefined;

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
        if (mesh && prevMeta && (prevMeta.faction !== p.faction || prevMeta.type !== p.type || prevMeta.color !== p.color)) {
          controller.stop(mesh);
          disposeDynamicPieceGroup(mesh);
          mesh = undefined;
        }
        pieceMetaRef.current.set(p.id, { faction: p.faction, color: p.color, type: p.type });
        pieceDataRef.current.set(p.id, p);
        if (!mesh) {
          mesh = createDynamic3DPieceGroup(p.type, p.faction, p.color, gameState.gameMode === 'overpowered');
          mesh.position.set(x, 0, z);
          group.add(mesh);
          pieceMeshesRef.current.set(p.id, mesh);
        }
        const previous = prevMap.get(p.id);
        if (animateAction && previous && (previous.row !== r || previous.col !== c)) {
          controller.move({
            mesh,
            type: attacker?.id === p.id ? attacker.type : p.type,
            faction: p.faction,
            from: boardToWorld(previous.row, previous.col),
            to: { x, z },
            capture: Boolean(capture && attacker?.id === p.id),
            castle: action?.kind === 'castle',
            warp: actionEvent?.type === 'warp_jump' && actionEvent.from?.row === previous.row &&
              actionEvent.from.col === previous.col && p.type === 'n' && p.faction === 'future',
          });
          if (action?.kind === 'promotion' && action.to?.row === r && action.to?.col === c) {
            controller.ability('blessing', p.faction, { x, z }, { x, z }, [{ x, z }]);
            const pColor = p.faction === 'future' ? 0x38bdf8 : p.faction === 'medieval' ? 0xf59e0b : p.faction === 'alien' ? 0x10b981 : 0xfbbf24;
            const ringG = new THREE.TorusGeometry(0.46, 0.035, 10, 28);
            const ringM = new THREE.MeshBasicMaterial({ color: pColor, transparent: true, opacity: 0.9, blending: THREE.AdditiveBlending, depthWrite: false });
            const pRing = new THREE.Mesh(ringG, ringM);
            pRing.rotation.x = Math.PI / 2;
            pRing.position.set(x, 0.18, z);
            scene.add(pRing);
            const ring2M = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.75, blending: THREE.AdditiveBlending, depthWrite: false });
            const pRing2 = new THREE.Mesh(ringG, ring2M);
            pRing2.rotation.x = Math.PI / 2;
            pRing2.position.set(x, 0.55, z);
            scene.add(pRing2);
            const startTs = performance.now();
            const tickPromo = (now: number) => {
              const t = Math.min(1, (now - startTs) / 900);
              pRing.position.y = 0.18 + t * 1.4;
              pRing.rotation.z = t * Math.PI * 3;
              pRing.scale.setScalar(1 + t * 0.65);
              ringM.opacity = 0.9 * (1 - t);
              pRing2.position.y = 0.55 + t * 1.1;
              pRing2.rotation.z = -t * Math.PI * 4;
              pRing2.scale.setScalar(1.3 - t * 0.7);
              ring2M.opacity = 0.75 * (1 - t);
              if (t < 1) {
                requestAnimationFrame(tickPromo);
              } else {
                scene.remove(pRing);
                scene.remove(pRing2);
                ringG.dispose();
                ringM.dispose();
                ring2M.dispose();
              }
            };
            requestAnimationFrame(tickPromo);
          }
        } else if (!controller.isMoving(mesh)) {
          mesh.position.set(x, 0, z);
        }
        mesh.userData = { row: r, col: c };

        // Topple defeated King on Checkmate
        if (isMate && p.type === 'k' && p.color === gameState.turn) {
          controller.stop(mesh);
          mesh.rotation.z = Math.PI / 2;
          mesh.position.set(x, 0.25, z);
        } else if (!controller.isMoving(mesh)) {
          mesh.rotation.z = 0;
        }
      }
    }

    for (const [id, mesh] of pieceMeshesRef.current) {
      if (activeIds.has(id)) continue;
      const previous = prevMap.get(id);
      const meta = pieceMetaRef.current.get(id);
      controller.stop(mesh);
      if (animateAction && previous && meta && action && meta.color !== action.color) {
        const at = boardToWorld(previous.row, previous.col);
        const faction = attacker?.faction ?? actionEvent?.faction ?? action.faction;
        controller.capture(mesh, at, faction, direction, capture && attacker ? attacker.type : undefined);
        if (faction === 'medieval' || faction === 'alien') {
          decalSystemRef.current?.spawnDecal(scene, at.x, at.z, faction === 'alien' ? 0x10b981 : 0xf59e0b);
          if (faction === 'medieval') for (const [otherId, target] of pieceMeshesRef.current) {
            if (!activeIds.has(otherId)) continue;
            const dx = target.position.x - at.x;
            const dz = target.position.z - at.z;
            const distance = Math.hypot(dx, dz);
            if (distance > 0.3 && distance < 1.45) controller.knockback(target, direction ?? Math.atan2(dz, dx), 0.10);
          }
        }
        if (meta.type === 'q') triggerBulletTimeImpact(1100);
      } else {
        disposeDynamicPieceGroup(mesh);
      }
      pieceMeshesRef.current.delete(id);
      pieceMetaRef.current.delete(id);
      pieceDataRef.current.delete(id);
    }

    prevBoardRef.current = displayBoard.map((row) => row.map((p) => (p ? { ...p } : null)));
  }, [displayBoard, gameState.gameMode, gameState.turn, gameState.moveHistory, isMate, isViewingHistory, actionEvent]);

  useEffect(() => {
    selectedIdRef.current = selectedSquare ? displayBoard[selectedSquare.row][selectedSquare.col]?.id ?? null : null;
  }, [displayBoard, selectedSquare]);

  // Selection, Legal Move discs, Hint & Ability target markers
  const markerData = useMemo(
    () => ({ selectedSquare, legalMoves, abilityTargets, hintMove }),
    [selectedSquare, legalMoves, abilityTargets, hintMove]
  );

  useEffect(() => {
    const mGroup = markersGroupRef.current;
    if (!mGroup) return;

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
    return () => {
      for (const child of [...mGroup.children]) {
        if (child instanceof THREE.Mesh) {
          child.geometry.dispose();
          (child.material as THREE.Material).dispose();
        }
        mGroup.remove(child);
      }
    };
  }, [markerData, colorblindMode]);

  return (
    <div className="relative h-full w-full overflow-hidden bg-[#121417]">
      <SceneryBackdrop scene={arenaEnv} />
      <div ref={mountRef} className="relative h-full w-full cursor-pointer" />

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
});
