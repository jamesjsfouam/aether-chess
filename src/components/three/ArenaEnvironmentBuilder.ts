import { publicAsset, studioLight } from '../../config/assets';
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { disposeObjectResources } from './disposeResources';
import type { ArenaEnvironmentId } from '../../engine/types';

export const ARENA_HDRI_MAP: Record<ArenaEnvironmentId, string> = {
  orbital: studioLight('ferndale_studio_04_4k.exr', 'studio_small_08_1k.hdr'),
  obsidian: studioLight('monkstown_castle_4k.exr', 'dikhololo_night_1k.hdr'),
  hive: studioLight('pav_studio_03_4k.exr', 'moonless_golf_1k.hdr'),
  quantum: studioLight('photo_studio_loft_hall_4k.exr', 'royal_esplanade_1k.hdr'),
  forge: studioLight('ferndale_studio_12_4k.exr', 'venice_sunset_1k.hdr'),
};

const arenaGlbCache = new Map<string, Promise<THREE.Group | null>>();
const arenaGlbLoader = new GLTFLoader();
const arenaTexLoader = new THREE.TextureLoader();

function loadNormalizedArenaProp(url: string, targetHeight: number): Promise<THREE.Group | null> {
  if (typeof window === 'undefined') return Promise.resolve(null);
  const key = `${url}:${targetHeight}`;
  const cached = arenaGlbCache.get(key);
  if (cached) return cached;

  const promise = new Promise<THREE.Group | null>((resolve) => {
    arenaGlbLoader.load(
      url,
      (gltf) => {
        const root = gltf.scene;
        const box = new THREE.Box3().setFromObject(root);
        const size = new THREE.Vector3();
        const center = new THREE.Vector3();
        box.getSize(size);
        box.getCenter(center);
        const scale = size.y > 0.001 ? targetHeight / size.y : 1;
        root.scale.setScalar(scale);
        root.position.set(-center.x * scale, -box.min.y * scale, -center.z * scale);
        const wrapper = new THREE.Group();
        wrapper.add(root);
        resolve(wrapper);
      },
      undefined,
      () => resolve(null)
    );
  });

  arenaGlbCache.set(key, promise);
  return promise;
}

function attachArenaProp(
  parentGroup: THREE.Group,
  url: string,
  targetHeight: number,
  placements: { x: number; y: number; z: number; rotY?: number }[]
): void {
  void loadNormalizedArenaProp(url, targetHeight).then((template) => {
    if (!template || !parentGroup.parent) return;
    for (const p of placements) {
      const clone = template.clone();
      clone.position.set(p.x, p.y, p.z);
      if (p.rotY !== undefined) clone.rotation.y = p.rotY;
      clone.userData.sharedTemplate = true;
      parentGroup.add(clone);
    }
  });
}

export interface ArenaEnvironmentContext {
  envId: ArenaEnvironmentId;
  group: THREE.Group;
  rings: THREE.Mesh[];
  spores: THREE.Points | null;
  braziers: { light: THREE.PointLight; flame: THREE.Mesh; baseIntensity: number }[];
  abyssLights: THREE.PointLight[];
  keyLight: THREE.DirectionalLight;
  rimLight: THREE.DirectionalLight;
  hemiLight: THREE.HemisphereLight;
}

export function disposeArenaEnvironment(context: ArenaEnvironmentContext) {
  context.group.removeFromParent();
  for (const child of [...context.group.children]) {
    if (child.userData.sharedTemplate) child.removeFromParent();
  }
  disposeObjectResources(context.group, true);
}

export function buildArenaEnvironment(
  scene: THREE.Scene,
  envId: ArenaEnvironmentId,
  lights: {
    keyLight: THREE.DirectionalLight;
    rimLight: THREE.DirectionalLight;
    hemiLight: THREE.HemisphereLight;
  },
  prevCtx?: ArenaEnvironmentContext | null
): ArenaEnvironmentContext {
  if (prevCtx) disposeArenaEnvironment(prevCtx);

  const group = new THREE.Group();
  group.name = `arena_env_${envId}`;
  const rings: THREE.Mesh[] = [];
  const braziers: ArenaEnvironmentContext['braziers'] = [];
  const abyssLights: THREE.PointLight[] = [];
  let spores: THREE.Points | null = null;

  if (envId === 'orbital') {
    scene.background = new THREE.Color('#040814');
    scene.fog = new THREE.FogExp2('#050b18', 0.008);

    lights.hemiLight.color.set('#e2e8f0');
    lights.hemiLight.groundColor.set('#0f172a');
    lights.hemiLight.intensity = 0.82;
    lights.keyLight.color.set('#f8fafc');
    lights.keyLight.intensity = 1.48;
    lights.rimLight.color.set('#38bdf8');
    lights.rimLight.intensity = 1.25;

    // Floating titanium & dark glass platform beneath the board
    const stoneTex = arenaTexLoader.load(publicAsset('/assets/textures/stone_diffuse.jpg'));
    stoneTex.wrapS = THREE.RepeatWrapping;
    stoneTex.wrapT = THREE.RepeatWrapping;
    stoneTex.repeat.set(3, 3);
    const dais = new THREE.Mesh(
      new THREE.CylinderGeometry(5.85, 6.25, 0.34, 8),
      new THREE.MeshPhysicalMaterial({
        color: '#0d1422',
        map: stoneTex,
        metalness: 0.85,
        roughness: 0.22,
        clearcoat: 0.7,
        clearcoatRoughness: 0.15,
      })
    );
    dais.position.y = -0.36;
    dais.rotation.y = Math.PI / 8;
    dais.receiveShadow = true;
    group.add(dais);

    // Modular SciFi MegaKit perimeter pylons (clean architectural columns, zero floating skulls)
    attachArenaProp(group, publicAsset('/assets/arenas/orbital/orbital_beacon.glb'), 3.4, [
      { x: -5.8, y: -0.2, z: -5.4, rotY: Math.PI / 4 },
      { x: 5.8, y: -0.2, z: -5.4, rotY: -Math.PI / 4 },
    ]);

    const rimGlow = new THREE.Mesh(
      new THREE.TorusGeometry(5.98, 0.045, 12, 8),
      new THREE.MeshStandardMaterial({
        color: '#38bdf8',
        emissive: '#38bdf8',
        emissiveIntensity: 1.9,
        toneMapped: false,
      })
    );
    rimGlow.rotation.x = Math.PI / 2;
    rimGlow.rotation.z = Math.PI / 8;
    rimGlow.position.y = -0.2;
    group.add(rimGlow);

    // Distant rotating orbital rings
    const ring1 = new THREE.Mesh(
      new THREE.TorusGeometry(11.5, 0.06, 12, 96),
      new THREE.MeshStandardMaterial({
        color: '#1e3a5f',
        emissive: '#38bdf8',
        emissiveIntensity: 1.35,
        metalness: 0.9,
        roughness: 0.2,
        toneMapped: false,
      })
    );
    ring1.rotation.set(Math.PI / 2.2, 0.25, 0);
    ring1.position.y = -1.2;
    group.add(ring1);
    rings.push(ring1);

    const ring2 = new THREE.Mesh(
      new THREE.TorusGeometry(14.8, 0.045, 10, 96),
      new THREE.MeshStandardMaterial({
        color: '#1e293b',
        emissive: '#0ea5e9',
        emissiveIntensity: 1.1,
        metalness: 0.85,
        roughness: 0.25,
        toneMapped: false,
      })
    );
    ring2.rotation.set(Math.PI / 1.85, -0.32, 0.2);
    ring2.position.y = -1.6;
    group.add(ring2);
    rings.push(ring2);

    // Modular SciFi MegaKit perimeter columns
    attachArenaProp(group, publicAsset('/assets/arenas/quantum/data_core.glb'), 4.6, [
      { x: -7.2, y: -0.25, z: -7.2, rotY: Math.PI / 4 },
      { x: 7.2, y: -0.25, z: -7.2, rotY: -Math.PI / 4 },
      { x: -7.2, y: -0.25, z: 7.2, rotY: (3 * Math.PI) / 4 },
      { x: 7.2, y: -0.25, z: 7.2, rotY: -(3 * Math.PI) / 4 },
    ]);

    // Deep space starfield
    const count = 420;
    const pos = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      const r = 14 + Math.random() * 24;
      const theta = Math.random() * Math.PI * 2;
      const y = (Math.random() - 0.35) * 20;
      pos[i * 3] = Math.cos(theta) * r;
      pos[i * 3 + 1] = y;
      pos[i * 3 + 2] = Math.sin(theta) * r;
    }
    const starGeo = new THREE.BufferGeometry();
    starGeo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    spores = new THREE.Points(
      starGeo,
      new THREE.PointsMaterial({
        color: '#bae6fd',
        size: 0.11,
        transparent: true,
        opacity: 0.72,
      })
    );
    group.add(spores);
  } else if (envId === 'obsidian') {
    scene.background = new THREE.Color('#0c0908');
    scene.fog = new THREE.FogExp2('#0c0908', 0.01);

    lights.hemiLight.color.set('#fde68a');
    lights.hemiLight.groundColor.set('#1c1917');
    lights.hemiLight.intensity = 0.78;
    lights.keyLight.color.set('#fff7ed');
    lights.keyLight.intensity = 1.42;
    lights.rimLight.color.set('#f59e0b');
    lights.rimLight.intensity = 1.5;

    // Wet basalt stone dais with downloaded lava-vein PBR texture
    const lavaTex = arenaTexLoader.load(publicAsset('/assets/textures/obsidian_lava.jpg'));
    lavaTex.wrapS = THREE.RepeatWrapping;
    lavaTex.wrapT = THREE.RepeatWrapping;
    lavaTex.repeat.set(2, 2);
    const stoneFloor = new THREE.Mesh(
      new THREE.CylinderGeometry(6.8, 7.3, 0.42, 8),
      new THREE.MeshStandardMaterial({
        color: '#2a1f1a',
        map: lavaTex,
        metalness: 0.32,
        roughness: 0.28,
      })
    );
    stoneFloor.position.y = -0.4;
    stoneFloor.rotation.y = Math.PI / 8;
    stoneFloor.receiveShadow = true;
    group.add(stoneFloor);

    // Medieval Village MegaKit perimeter stone corners & balconies
    attachArenaProp(group, publicAsset('/assets/arenas/sanctuary/obsidian_pedestal.glb'), 4.4, [
      { x: -7.4, y: -0.2, z: -7.4, rotY: 0 },
      { x: 7.4, y: -0.2, z: -7.4, rotY: -Math.PI / 2 },
      { x: -7.4, y: -0.2, z: 7.4, rotY: Math.PI / 2 },
      { x: 7.4, y: -0.2, z: 7.4, rotY: Math.PI },
    ]);

    // Imported real gothic lanterns at the outer corners
    attachArenaProp(group, publicAsset('/assets/arenas/sanctuary/sanctuary_lantern.glb'), 1.5, [
      { x: -5.8, y: -0.2, z: -5.8, rotY: Math.PI / 4 },
      { x: 5.8, y: -0.2, z: -5.8, rotY: -Math.PI / 4 },
    ]);

    // 4 Corner Braziers with warm amber flames
    const corners = [
      [-5.3, -5.3],
      [5.3, -5.3],
      [-5.3, 5.3],
      [5.3, 5.3],
    ];
    for (const [cx, cz] of corners) {
      const stand = new THREE.Mesh(
        new THREE.CylinderGeometry(0.32, 0.44, 0.9, 6),
        new THREE.MeshStandardMaterial({
          color: '#292524',
          metalness: 0.75,
          roughness: 0.42,
        })
      );
      stand.position.set(cx, 0.05, cz);
      group.add(stand);

      const flame = new THREE.Mesh(
        new THREE.ConeGeometry(0.22, 0.52, 6),
        new THREE.MeshStandardMaterial({
          color: '#fbbf24',
          emissive: '#f59e0b',
          emissiveIntensity: 2.6,
          toneMapped: false,
        })
      );
      flame.position.set(cx, 0.7, cz);
      group.add(flame);

      const light = new THREE.PointLight('#f59e0b', 3.4, 11, 1.8);
      light.position.set(cx, 1.05, cz);
      group.add(light);
      braziers.push({ light, flame, baseIntensity: 3.4 });
    }

    // 8 Gothic basalt monoliths in outer ring
    for (let i = 0; i < 8; i++) {
      const angle = (i / 8) * Math.PI * 2 + Math.PI / 8;
      const dist = 10.6;
      const pillar = new THREE.Mesh(
        new THREE.BoxGeometry(0.95, 7.5, 0.95),
        new THREE.MeshStandardMaterial({
          color: '#1c1917',
          metalness: 0.2,
          roughness: 0.65,
        })
      );
      pillar.position.set(Math.cos(angle) * dist, 2.2, Math.sin(angle) * dist);
      pillar.rotation.y = -angle;
      group.add(pillar);
    }

    // Rising ember sparks
    const emberCount = 160;
    const pos = new Float32Array(emberCount * 3);
    for (let i = 0; i < emberCount; i++) {
      pos[i * 3] = (Math.random() - 0.5) * 14;
      pos[i * 3 + 1] = Math.random() * 6;
      pos[i * 3 + 2] = (Math.random() - 0.5) * 14;
    }
    const emberGeo = new THREE.BufferGeometry();
    emberGeo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    spores = new THREE.Points(
      emberGeo,
      new THREE.PointsMaterial({
        color: '#fb923c',
        size: 0.09,
        transparent: true,
        opacity: 0.85,
      })
    );
    group.add(spores);
  } else if (envId === 'hive') {
    // 'hive' - Nido Biomecanico
    scene.background = new THREE.Color('#040a09');
    scene.fog = new THREE.FogExp2('#040a09', 0.009);

    lights.hemiLight.color.set('#6ee7b7');
    lights.hemiLight.groundColor.set('#2e1065');
    lights.hemiLight.intensity = 0.82;
    lights.keyLight.color.set('#ecfdf5');
    lights.keyLight.intensity = 1.38;
    lights.rimLight.color.set('#a855f7');
    lights.rimLight.intensity = 1.45;

    // Chitinous organic platform
    const hivePad = new THREE.Mesh(
      new THREE.CylinderGeometry(6.1, 5.4, 0.46, 12),
      new THREE.MeshPhysicalMaterial({
        color: '#07120e',
        metalness: 0.25,
        roughness: 0.16,
        clearcoat: 1.0,
        clearcoatRoughness: 0.1,
      })
    );
    hivePad.position.y = -0.42;
    hivePad.receiveShadow = true;
    group.add(hivePad);

    // Imported real amber/crystal bio-structures around the hive
    attachArenaProp(group, publicAsset('/assets/arenas/hive/amber_crystal.glb'), 1.45, [
      { x: -5.7, y: -0.2, z: -4.8, rotY: 0.4 },
      { x: 5.7, y: -0.2, z: -4.8, rotY: -0.4 },
    ]);

    // Chitinous rib arches surrounding the board
    for (let i = 0; i < 6; i++) {
      const angle = (i / 6) * Math.PI * 2;
      const rib = new THREE.Mesh(
        new THREE.TorusGeometry(2.6, 0.16, 8, 24, Math.PI * 0.72),
        new THREE.MeshPhysicalMaterial({
          color: '#0d1b16',
          emissive: i % 2 === 0 ? '#10b981' : '#a855f7',
          emissiveIntensity: 0.45,
          roughness: 0.25,
          clearcoat: 0.8,
        })
      );
      rib.position.set(Math.cos(angle) * 7.8, -0.5, Math.sin(angle) * 7.8);
      rib.rotation.y = -angle + Math.PI / 2;
      group.add(rib);
    }

    const emeraldPulse = new THREE.PointLight('#10b981', 4.5, 18, 1.5);
    emeraldPulse.position.set(-4.5, -1.6, 4.5);
    group.add(emeraldPulse);
    abyssLights.push(emeraldPulse);

    const violetPulse = new THREE.PointLight('#a855f7', 4.5, 18, 1.5);
    violetPulse.position.set(4.5, -1.6, -4.5);
    group.add(violetPulse);
    abyssLights.push(violetPulse);

    // Bioluminescent spores
    const sporeCount = 260;
    const pos = new Float32Array(sporeCount * 3);
    for (let i = 0; i < sporeCount; i++) {
      const r = 4.5 + Math.random() * 10;
      const a = Math.random() * Math.PI * 2;
      pos[i * 3] = Math.cos(a) * r;
      pos[i * 3 + 1] = -1.5 + Math.random() * 7;
      pos[i * 3 + 2] = Math.sin(a) * r;
    }
    const sporeGeo = new THREE.BufferGeometry();
    sporeGeo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    spores = new THREE.Points(
      sporeGeo,
      new THREE.PointsMaterial({
        color: '#34d399',
        size: 0.12,
        transparent: true,
        opacity: 0.85,
      })
    );
    group.add(spores);
  } else if (envId === 'quantum') {
    // 'quantum' - Archivo Cuantico (Camara de Datos)
    scene.background = new THREE.Color('#030612');
    scene.fog = new THREE.FogExp2('#040817', 0.008);

    lights.hemiLight.color.set('#a5b4fc');
    lights.hemiLight.groundColor.set('#090d16');
    lights.hemiLight.intensity = 0.85;
    lights.keyLight.color.set('#e0f2fe');
    lights.keyLight.intensity = 1.45;
    lights.rimLight.color.set('#818cf8');
    lights.rimLight.intensity = 1.65;

    const normalTex = arenaTexLoader.load(publicAsset('/assets/textures/surface_normal.jpg'));
    normalTex.wrapS = THREE.RepeatWrapping;
    normalTex.wrapT = THREE.RepeatWrapping;
    normalTex.repeat.set(2, 2);

    const dataPad = new THREE.Mesh(
      new THREE.CylinderGeometry(6.0, 6.4, 0.36, 8),
      new THREE.MeshPhysicalMaterial({
        color: '#0b1224',
        normalMap: normalTex,
        normalScale: new THREE.Vector2(0.18, 0.18),
        metalness: 0.78,
        roughness: 0.24,
        clearcoat: 0.85,
      })
    );
    dataPad.position.y = -0.38;
    dataPad.rotation.y = Math.PI / 8;
    dataPad.receiveShadow = true;
    group.add(dataPad);

    attachArenaProp(group, publicAsset('/assets/arenas/quantum/ion_drive.glb'), 1.45, [
      { x: -5.8, y: -0.2, z: -5.0, rotY: Math.PI / 5 },
      { x: 5.8, y: -0.2, z: -5.0, rotY: -Math.PI / 5 },
    ]);
    attachArenaProp(group, publicAsset('/assets/arenas/quantum/data_core.glb'), 1.05, [
      { x: -6.0, y: -0.2, z: 4.6, rotY: Math.PI / 3 },
      { x: 6.0, y: -0.2, z: 4.6, rotY: -Math.PI / 3 },
    ]);

    // 6 Floating Data Monoliths + vertical laser scan beams
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2 + Math.PI / 6;
      const dist = 9.8;
      const mono = new THREE.Mesh(
        new THREE.BoxGeometry(0.65, 5.4, 0.65),
        new THREE.MeshStandardMaterial({
          color: '#0f172a',
          emissive: i % 2 === 0 ? '#38bdf8' : '#818cf8',
          emissiveIntensity: 0.5,
          metalness: 0.85,
          roughness: 0.22,
        })
      );
      mono.position.set(Math.cos(a) * dist, 1.4, Math.sin(a) * dist);
      mono.rotation.y = -a;
      group.add(mono);

      const scanBeam = new THREE.Mesh(
        new THREE.CylinderGeometry(0.03, 0.03, 9.0, 8),
        new THREE.MeshBasicMaterial({
          color: i % 2 === 0 ? '#38bdf8' : '#818cf8',
          transparent: true,
          opacity: 0.45,
          blending: THREE.AdditiveBlending,
        })
      );
      scanBeam.position.set(Math.cos(a) * dist, 2.0, Math.sin(a) * dist);
      group.add(scanBeam);
    }

    const dataRing = new THREE.Mesh(
      new THREE.TorusGeometry(12.2, 0.05, 10, 84),
      new THREE.MeshStandardMaterial({
        color: '#312e81',
        emissive: '#818cf8',
        emissiveIntensity: 1.4,
        toneMapped: false,
      })
    );
    dataRing.rotation.set(Math.PI / 2.1, -0.2, 0);
    dataRing.position.y = -1.2;
    group.add(dataRing);
    rings.push(dataRing);

    const count = 320;
    const pos = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      pos[i * 3] = (Math.random() - 0.5) * 20;
      pos[i * 3 + 1] = -1.5 + Math.random() * 9;
      pos[i * 3 + 2] = (Math.random() - 0.5) * 20;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    spores = new THREE.Points(
      geo,
      new THREE.PointsMaterial({ color: '#818cf8', size: 0.1, transparent: true, opacity: 0.78 })
    );
    group.add(spores);
  } else {
    // 'forge' - Forja Estelar (Nucleo Solar)
    scene.background = new THREE.Color('#0e0604');
    scene.fog = new THREE.FogExp2('#120704', 0.009);

    lights.hemiLight.color.set('#fde68a');
    lights.hemiLight.groundColor.set('#291309');
    lights.hemiLight.intensity = 0.88;
    lights.keyLight.color.set('#fffbeb');
    lights.keyLight.intensity = 1.5;
    lights.rimLight.color.set('#f59e0b');
    lights.rimLight.intensity = 1.75;

    const bumpTex = arenaTexLoader.load(publicAsset('/assets/textures/frame_bump.jpg'));
    bumpTex.wrapS = THREE.RepeatWrapping;
    bumpTex.wrapT = THREE.RepeatWrapping;
    bumpTex.repeat.set(3, 3);

    const anvilPad = new THREE.Mesh(
      new THREE.CylinderGeometry(6.15, 6.75, 0.42, 8),
      new THREE.MeshPhysicalMaterial({
        color: '#1f130d',
        bumpMap: bumpTex,
        bumpScale: 0.025,
        metalness: 0.72,
        roughness: 0.34,
        clearcoat: 0.45,
      })
    );
    anvilPad.position.y = -0.4;
    anvilPad.rotation.y = Math.PI / 8;
    anvilPad.receiveShadow = true;
    group.add(anvilPad);

    attachArenaProp(group, publicAsset('/assets/arenas/forge/solar_core.glb'), 1.35, [
      { x: -5.6, y: -0.18, z: -5.2, rotY: Math.PI / 4 },
      { x: 5.6, y: -0.18, z: -5.2, rotY: -Math.PI / 4 },
    ]);
    attachArenaProp(group, publicAsset('/assets/arenas/forge/forge_vessel.glb'), 1.25, [
      { x: -5.9, y: -0.18, z: 4.8, rotY: 0.5 },
      { x: 5.9, y: -0.18, z: 4.8, rotY: -0.5 },
    ]);

    const plasmaRing = new THREE.Mesh(
      new THREE.TorusGeometry(11.0, 0.08, 12, 96),
      new THREE.MeshStandardMaterial({
        color: '#f59e0b',
        emissive: '#fb923c',
        emissiveIntensity: 1.9,
        toneMapped: false,
      })
    );
    plasmaRing.rotation.set(Math.PI / 2.25, 0.18, 0);
    plasmaRing.position.y = -1.4;
    group.add(plasmaRing);
    rings.push(plasmaRing);

    const solarPulse = new THREE.PointLight('#f59e0b', 4.6, 20, 1.5);
    solarPulse.position.set(0, -1.8, 0);
    group.add(solarPulse);
    abyssLights.push(solarPulse);

    const sparkCount = 240;
    const pos = new Float32Array(sparkCount * 3);
    for (let i = 0; i < sparkCount; i++) {
      pos[i * 3] = (Math.random() - 0.5) * 16;
      pos[i * 3 + 1] = -1.0 + Math.random() * 8;
      pos[i * 3 + 2] = (Math.random() - 0.5) * 16;
    }
    const sparkGeo = new THREE.BufferGeometry();
    sparkGeo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    spores = new THREE.Points(
      sparkGeo,
      new THREE.PointsMaterial({ color: '#fbbf24', size: 0.11, transparent: true, opacity: 0.88 })
    );
    group.add(spores);
  }

  scene.add(group);

  return {
    envId,
    group,
    rings,
    spores,
    braziers,
    abyssLights,
    ...lights,
  };
}

export function updateArenaEnvironment(
  ctx: ArenaEnvironmentContext | null,
  elapsedSec: number,
  weatherMult = 1
): void {
  if (!ctx) return;

  if (ctx.envId === 'orbital') {
    if (ctx.rings[0]) ctx.rings[0].rotation.z = elapsedSec * 0.12 * weatherMult;
    if (ctx.rings[1]) ctx.rings[1].rotation.z = -elapsedSec * 0.08 * weatherMult;
    if (ctx.spores) ctx.spores.rotation.y = elapsedSec * 0.025 * weatherMult;
  } else if (ctx.envId === 'obsidian') {
    for (let i = 0; i < ctx.braziers.length; i++) {
      const b = ctx.braziers[i];
      const flicker =
        0.85 + Math.sin(elapsedSec * 9.5 + i * 1.9) * 0.15 + Math.cos(elapsedSec * 16.0 + i) * 0.08;
      b.light.intensity = b.baseIntensity * flicker * weatherMult;
      b.flame.scale.set(1, 0.88 + flicker * 0.24, 1);
    }
    if (ctx.spores) {
      const pos = ctx.spores.geometry.getAttribute('position') as THREE.BufferAttribute;
      for (let i = 0; i < pos.count; i++) {
        let y = pos.getY(i) + 0.014 * weatherMult;
        if (y > 6.5) y = 0.05;
        pos.setY(i, y);
      }
      pos.needsUpdate = true;
    }
  } else if (ctx.envId === 'hive') {
    if (ctx.spores) {
      ctx.spores.rotation.y = elapsedSec * 0.04 * weatherMult;
      const pos = ctx.spores.geometry.getAttribute('position') as THREE.BufferAttribute;
      for (let i = 0; i < pos.count; i++) {
        let y = pos.getY(i) + 0.008 * weatherMult;
        if (y > 5.5) y = -1.5;
        pos.setY(i, y);
      }
      pos.needsUpdate = true;
    }
    if (ctx.abyssLights[0]) {
      ctx.abyssLights[0].intensity = (3.8 + Math.sin(elapsedSec * 1.8) * 1.4) * weatherMult;
    }
    if (ctx.abyssLights[1]) {
      ctx.abyssLights[1].intensity = (3.8 + Math.cos(elapsedSec * 1.8) * 1.4) * weatherMult;
    }
  } else if (ctx.envId === 'quantum') {
    if (ctx.rings[0]) ctx.rings[0].rotation.z = elapsedSec * 0.14 * weatherMult;
    if (ctx.spores) ctx.spores.rotation.y = -elapsedSec * 0.03 * weatherMult;
  } else if (ctx.envId === 'forge') {
    if (ctx.rings[0]) ctx.rings[0].rotation.z = elapsedSec * 0.1 * weatherMult;
    if (ctx.abyssLights[0]) {
      ctx.abyssLights[0].intensity = (4.2 + Math.sin(elapsedSec * 2.4) * 1.2) * weatherMult;
    }
    if (ctx.spores) {
      const pos = ctx.spores.geometry.getAttribute('position') as THREE.BufferAttribute;
      for (let i = 0; i < pos.count; i++) {
        let y = pos.getY(i) + 0.016 * weatherMult;
        if (y > 7.0) y = -1.0;
        pos.setY(i, y);
      }
      pos.needsUpdate = true;
    }
  }
}
