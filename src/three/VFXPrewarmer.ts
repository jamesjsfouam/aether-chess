import * as THREE from 'three';

export interface PooledFragment {
  mesh: THREE.Mesh;
  velocity: THREE.Vector3;
  spin: THREE.Vector3;
  active: boolean;
}

export interface VFXPoolBundle {
  root: THREE.Group;
  rings: THREE.Mesh[];
  beams: THREE.Mesh[];
  domes: THREE.Mesh[];
  sprites: THREE.Sprite[];
  fragments: PooledFragment[];
  prewarmed: boolean;
  acquireRing: () => THREE.Mesh | null;
  releaseRing: (mesh: THREE.Mesh) => void;
  acquireBeam: () => THREE.Mesh | null;
  releaseBeam: (mesh: THREE.Mesh) => void;
  acquireDome: () => THREE.Mesh | null;
  releaseDome: (mesh: THREE.Mesh) => void;
  dispose: () => void;
}

const MAX_RINGS = 16;
const MAX_BEAMS = 8;
const MAX_DOMES = 6;
const MAX_SPRITES = 24;
const MAX_FRAGMENTS = 32;

const sharedPoolMap = new WeakMap<THREE.Scene, VFXPoolBundle>();

/**
 * Pre-instantiates reusable 3D VFX meshes, particles, and 32 King-destruction fragments
 * with `visible = false` and `frustumCulled = false`, then runs `renderer.compile(scene, camera)`
 * so WebGL/ANGLE never stalls mid-combat compiling shaders.
 */
export function getOrCreateVFXPool(
  scene: THREE.Scene,
  renderer?: THREE.WebGLRenderer,
  camera?: THREE.Camera
): VFXPoolBundle {
  const existing = sharedPoolMap.get(scene);
  if (existing) {
    if (!existing.prewarmed && renderer && camera) {
      prewarmSceneShaders(existing, scene, renderer, camera);
    }
    return existing;
  }

  const root = new THREE.Group();
  root.name = 'vfx_prewarmed_pool';
  root.frustumCulled = false;

  const ringGeo = new THREE.RingGeometry(0.32, 0.56, 32);
  const beamGeo = new THREE.CylinderGeometry(0.055, 0.055, 1, 12, 1, true);
  beamGeo.rotateX(Math.PI / 2);
  const domeGeo = new THREE.IcosahedronGeometry(0.68, 1);
  const fragGeo = new THREE.BoxGeometry(0.11, 0.11, 0.11);

  const rings: THREE.Mesh[] = [];
  const freeRings: THREE.Mesh[] = [];
  for (let i = 0; i < MAX_RINGS; i++) {
    const mat = new THREE.MeshBasicMaterial({
      color: 0x2b7fff,
      transparent: true,
      opacity: 0.85,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide,
      toneMapped: false,
    });
    const m = new THREE.Mesh(ringGeo, mat);
    m.visible = false;
    m.frustumCulled = false;
    m.rotation.x = -Math.PI / 2;
    root.add(m);
    rings.push(m);
    freeRings.push(m);
  }

  const beams: THREE.Mesh[] = [];
  const freeBeams: THREE.Mesh[] = [];
  for (let i = 0; i < MAX_BEAMS; i++) {
    const mat = new THREE.MeshBasicMaterial({
      color: 0x2b7fff,
      transparent: true,
      opacity: 0.92,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide,
      toneMapped: false,
    });
    const m = new THREE.Mesh(beamGeo, mat);
    m.visible = false;
    m.frustumCulled = false;
    root.add(m);
    beams.push(m);
    freeBeams.push(m);
  }

  const domes: THREE.Mesh[] = [];
  const freeDomes: THREE.Mesh[] = [];
  for (let i = 0; i < MAX_DOMES; i++) {
    const mat = new THREE.MeshBasicMaterial({
      color: 0x2b7fff,
      transparent: true,
      opacity: 0.22,
      wireframe: true,
      depthWrite: false,
      toneMapped: false,
    });
    const m = new THREE.Mesh(domeGeo, mat);
    m.visible = false;
    m.frustumCulled = false;
    root.add(m);
    domes.push(m);
    freeDomes.push(m);
  }

  const sprites: THREE.Sprite[] = [];
  for (let i = 0; i < MAX_SPRITES; i++) {
    const mat = new THREE.SpriteMaterial({
      color: 0xc8963e,
      transparent: true,
      opacity: 0.85,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const s = new THREE.Sprite(mat);
    s.visible = false;
    s.frustumCulled = false;
    root.add(s);
    sprites.push(s);
  }

  const fragments: PooledFragment[] = [];
  for (let i = 0; i < MAX_FRAGMENTS; i++) {
    const mat = new THREE.MeshStandardMaterial({
      color: 0x2b7fff,
      emissive: 0x2b7fff,
      emissiveIntensity: 0.55,
      metalness: 0.65,
      roughness: 0.35,
    });
    const m = new THREE.Mesh(fragGeo, mat);
    m.visible = false;
    m.frustumCulled = false;
    root.add(m);
    fragments.push({
      mesh: m,
      velocity: new THREE.Vector3(),
      spin: new THREE.Vector3(),
      active: false,
    });
  }

  scene.add(root);

  const bundle: VFXPoolBundle = {
    root,
    rings,
    beams,
    domes,
    sprites,
    fragments,
    prewarmed: false,
    acquireRing: () => freeRings.pop() ?? null,
    releaseRing: (mesh) => {
      mesh.visible = false;
      mesh.scale.setScalar(1);
      if (!freeRings.includes(mesh)) freeRings.push(mesh);
    },
    acquireBeam: () => freeBeams.pop() ?? null,
    releaseBeam: (mesh) => {
      mesh.visible = false;
      mesh.scale.set(1, 1, 1);
      if (!freeBeams.includes(mesh)) freeBeams.push(mesh);
    },
    acquireDome: () => freeDomes.pop() ?? null,
    releaseDome: (mesh) => {
      mesh.visible = false;
      mesh.scale.setScalar(1);
      if (!freeDomes.includes(mesh)) freeDomes.push(mesh);
    },
    dispose: () => {
      ringGeo.dispose();
      beamGeo.dispose();
      domeGeo.dispose();
      fragGeo.dispose();
      for (const m of [...rings, ...beams, ...domes]) {
        (m.material as THREE.Material).dispose();
      }
      for (const s of sprites) s.material.dispose();
      for (const f of fragments) (f.mesh.material as THREE.Material).dispose();
      root.removeFromParent();
      sharedPoolMap.delete(scene);
    },
  };

  sharedPoolMap.set(scene, bundle);

  if (renderer && camera) {
    prewarmSceneShaders(bundle, scene, renderer, camera);
  }

  return bundle;
}

function prewarmSceneShaders(
  bundle: VFXPoolBundle,
  scene: THREE.Scene,
  renderer: THREE.WebGLRenderer,
  camera: THREE.Camera
): void {
  try {
    const prevStates = [
      bundle.rings[0],
      bundle.beams[0],
      bundle.domes[0],
      bundle.sprites[0],
      bundle.fragments[0]?.mesh,
    ].map((obj) => {
      if (!obj) return false;
      const prev = obj.visible;
      obj.visible = true;
      return prev;
    });

    renderer.compile(scene, camera);

    [
      bundle.rings[0],
      bundle.beams[0],
      bundle.domes[0],
      bundle.sprites[0],
      bundle.fragments[0]?.mesh,
    ].forEach((obj, i) => {
      if (obj) obj.visible = prevStates[i];
    });
    bundle.prewarmed = true;
  } catch {
    bundle.prewarmed = true;
  }
}

export function clampFrameDelta(delta: number): number {
  return Math.min(delta, 0.05);
}
