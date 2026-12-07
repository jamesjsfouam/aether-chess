import gsap from 'gsap';
import * as THREE from 'three';
import { disposeDynamicPieceGroup } from '../three/DynamicPieceLoader';
import type { FactionId, PieceType, VFXEventType } from '../../engine/types';

interface BoardPoint {
  x: number;
  z: number;
}

interface PieceMove {
  mesh: THREE.Group;
  type: PieceType;
  faction: FactionId;
  from: BoardPoint;
  to: BoardPoint;
  capture: boolean;
  castle: boolean;
  warp: boolean;
}

const COLORS: Record<FactionId, number> = {
  classic: 0xe2e8f0,
  future: 0x2b7fff,
  medieval: 0xc8963e,
  alien: 0x1f8a70,
};
const VIOLET = 0x6d4c9f;

const vfxTexLoader = new THREE.TextureLoader();
const vfxTexCache = new Map<string, THREE.Texture>();
function getKenneyTexture(name: string): THREE.Texture | null {
  if (typeof window === 'undefined') return null;
  let tex = vfxTexCache.get(name);
  if (!tex) {
    tex = vfxTexLoader.load(`/assets/textures/vfx/${name}`);
    vfxTexCache.set(name, tex);
  }
  return tex;
}

const PROFILES = {
  p: { duration: 0.35, ease: 'power3.out', lift: 0.10 },
  n: { duration: 0.52, ease: 'none', lift: 2.4 },
  b: { duration: 0.43, ease: 'power4.inOut', lift: 0.25 },
  r: { duration: 0.49, ease: 'power3.in', lift: 0.035 },
  q: { duration: 0.34, ease: 'expo.inOut', lift: 0.52 },
  k: { duration: 0.56, ease: 'sine.inOut', lift: 0.16 },
} satisfies Record<PieceType, { duration: number; ease: string; lift: number }>;

function glow(color: number, opacity: number) {
  return new THREE.MeshBasicMaterial({
    color, opacity, transparent: true, depthWrite: false, toneMapped: false,
    blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
  });
}

export class PieceAnimationController {
  private readonly movement = new Map<THREE.Group, gsap.core.Tween>();
  private readonly effects = new Map<THREE.Object3D, () => void>();
  private readonly impacts = new Map<THREE.Group, gsap.core.Tween>();

  private readonly scene: THREE.Scene;
  private readonly cameraShake: (intensity: number) => void;

  constructor(scene: THREE.Scene, cameraShake: (intensity: number) => void) {
    this.scene = scene;
    this.cameraShake = cameraShake;
  }

  isMoving(mesh: THREE.Group) {
    return this.movement.has(mesh) || this.impacts.has(mesh);
  }

  stop(mesh: THREE.Group) {
    this.movement.get(mesh)?.kill();
    this.movement.delete(mesh);
    this.impacts.get(mesh)?.kill();
    this.impacts.delete(mesh);
    mesh.rotation.set(0, 0, 0);
    mesh.scale.setScalar(1);
  }

  clear() {
    for (const mesh of this.movement.keys()) this.stop(mesh);
    for (const mesh of this.impacts.keys()) this.stop(mesh);
    for (const dispose of this.effects.values()) dispose();
  }

  private effect(
    object: THREE.Object3D,
    duration: number,
    draw: (t: number) => void,
    release: () => void,
    delay = 0,
  ) {
    const progress = { t: 0 };
    const tween = gsap.to(progress, {
      t: 1, duration, delay, ease: 'none',
      onStart: () => { this.scene.add(object); draw(0); },
      onUpdate: () => draw(progress.t),
      onComplete: () => dispose(),
    });
    const dispose = () => {
      tween.kill();
      object.removeFromParent();
      release();
      this.effects.delete(object);
    };
    this.effects.set(object, dispose);
  }

  private surface(
    mesh: THREE.Mesh<THREE.BufferGeometry, THREE.MeshBasicMaterial>,
    duration: number,
    draw: (t: number) => void,
    delay = 0,
  ) {
    this.effect(mesh, duration, draw, () => {
      mesh.geometry.dispose();
      mesh.material.dispose();
    }, delay);
  }

  private shockwaveRing(at: BoardPoint, color: number, radius: number, delay = 0) {
    const ring = new THREE.Mesh(new THREE.RingGeometry(0.84, 1, 48), glow(color, 0.65));
    ring.rotation.x = -Math.PI / 2;
    ring.position.set(at.x, 0.026, at.z);
    this.surface(ring, 0.47, (t) => {
      ring.scale.setScalar(0.20 + radius * (1 - (1 - t) ** 2));
      ring.material.opacity = 0.65 * (1 - t) ** 2;
    }, delay);
  }

  private motionTrail(path: (t: number) => THREE.Vector3, color: number, ribbon: boolean, duration: number) {
    const segments = 40;
    const points = Array.from({ length: segments + 1 }, (_, i) => path(i / segments));
    const curve = new THREE.CatmullRomCurve3(points);
    const geometry = new THREE.TubeGeometry(curve, segments, ribbon ? 0.13 : 0.035, 6, false);
    const trail = new THREE.Mesh(geometry, glow(color, 0.54));
    const lengths = curve.getLengths(segments);
    const total = lengths[segments];
    const indexAt = (time: number) => {
      const sample = THREE.MathUtils.clamp(time / duration, 0, 1) * segments;
      const index = Math.floor(sample);
      const length = THREE.MathUtils.lerp(lengths[index], lengths[Math.min(index + 1, segments)], sample - index);
      return Math.floor(segments * length / Math.max(total, 0.001));
    };
    const stride = 6 * 6;
    this.surface(trail, duration + 0.25, (t) => {
      const elapsed = t * (duration + 0.25);
      const head = indexAt(elapsed);
      const tail = indexAt(elapsed - 0.19);
      geometry.setDrawRange(tail * stride, Math.max(0, head - tail) * stride);
      trail.material.opacity = 0.54 * Math.min(1, (1 - t) * 5);
    });
  }

  private afterimage(source: THREE.Group, color: number, duration: number) {
    source.updateWorldMatrix(true, true);
    const ghost = new THREE.Group();
    const material = glow(color, 0.25);
    source.traverseVisible((object) => {
      if (!(object instanceof THREE.Mesh)) return;
      const silhouette = new THREE.Mesh(object.geometry, material);
      object.matrixWorld.decompose(silhouette.position, silhouette.quaternion, silhouette.scale);
      ghost.add(silhouette);
    });
    this.effect(ghost, duration, (t) => {
      material.opacity = 0.25 * (1 - t) ** 2;
    }, () => material.dispose());
  }

  move({ mesh, type, faction, from, to, capture, castle, warp }: PieceMove) {
    this.stop(mesh);
    const profile = PROFILES[type];
    const duration = castle ? PROFILES.k.duration : warp ? 0.48 : profile.duration;
    const ease = gsap.parseEase(castle ? 'sine.inOut'
      : faction === 'medieval' && (type === 'p' || type === 'r') ? 'power3.inOut'
      : profile.ease);
    const dx = to.x - from.x;
    const dz = to.z - from.z;
    const distance = Math.hypot(dx, dz) || 1;
    const color = COLORS[faction];
    const phaseShift = faction === 'future' && (Math.max(Math.abs(dx), Math.abs(dz)) >= 4 || type === 'n') && !warp;
    const anticipation = type === 'p' ? 0.08 / duration : type === 'r' ? 0.12 : 0;
    const pointAt = (t: number, target: THREE.Vector3) => {
      const progress = Math.max(0, (t - anticipation) / (1 - anticipation));
      const u = warp ? Number(t >= 0.48) : ease(progress);
      const arc = 4 * progress * (1 - progress);
      const lean = castle && type === 'r' ? Math.sin(Math.PI * u) * 0.36
        : faction === 'alien' && !warp ? Math.sin(2 * Math.PI * progress) * arc * 0.10 : 0;
      const lift = warp ? Math.sin(Math.PI * t) * 0.2
        : type === 'n' ? arc * profile.lift : Math.sin(Math.PI * u) * profile.lift;
      return target.set(from.x + dx * u + (dz / distance) * lean, lift, from.z + dz * u - (dx / distance) * lean);
    };

    const trailPoint = new THREE.Vector3();
    mesh.position.set(from.x, 0, from.z);
    if (type === 'b' || type === 'q' || castle && type === 'r') {
      this.motionTrail((t) => pointAt(t, new THREE.Vector3()).setY(pointAt(t, trailPoint).y + 0.27), color, type === 'q', duration);
    }
    if (type === 'k') this.royalAura(mesh, color, duration);
    if (warp) {
      this.portal(from, color, false);
      this.portal(to, color, true);
    }

    const progress = { t: 0 };
    let lastSample = -1;
    let strike = false;
    const tween = gsap.to(progress, {
      t: 1, duration, ease: 'none',
      onUpdate: () => {
        const t = progress.t;
        const movement = Math.max(0, (t - anticipation) / (1 - anticipation));
        const lean = Math.sin(Math.PI * movement);
        pointAt(t, mesh.position);
        if (type === 'r' && !castle) mesh.position.y += Math.sin(t * 72) * lean ** 2 * 0.012;
        mesh.rotation.x = type === 'n' ? -Math.sin(2 * Math.PI * movement) * (movement < 0.5 ? 0.384 : 0.314) : (dz / distance) * lean * 0.22;
        mesh.rotation.z = type === 'b' ? -0.279 * lean * (dx < 0 ? -1 : 1) : -(dx / distance) * lean * 0.22;
        mesh.rotation.y = type === 'n' && capture && !warp ? 2 * Math.PI * movement : 0;
        if (faction === 'medieval' && type !== 'n' && !warp) {
          const thrust = lean ** 2 * 0.13;
          mesh.rotation.x += (dz / distance) * thrust;
          mesh.rotation.z -= (dx / distance) * thrust;
        }
        if (faction === 'alien') {
          mesh.rotation.y += Math.sin(2 * Math.PI * movement) * 0.32 * lean;
          mesh.rotation.z += Math.sin(4 * Math.PI * movement) * 0.14 * lean;
        }
        if (warp) {
          const scale = Math.max(0.025, Math.abs(t - 0.48) / (t < 0.48 ? 0.48 : 0.52));
          mesh.scale.set(scale, 1 + (1 - scale) * 0.35, scale);
        } else {
          const squash = type === 'p' && t < anticipation ? Math.sin(Math.PI * t / anticipation) * 0.12 : 0;
          mesh.scale.set(1 + squash * 0.45, 1 - squash, 1 + squash * 0.45);
        }

        const sample = Math.floor(t * 10);
        if (sample !== lastSample && t > 0.06 && t < 0.96) {
          lastSample = sample;
          if ((type === 'q' || phaseShift) && sample % 2 === 0) this.afterimage(mesh, color, 0.24);
          if (faction === 'alien') this.particles(mesh.position, faction, 'trail', 2);
          if (phaseShift) this.particles(mesh.position, faction, 'trail', 2);
        }
        if (capture && faction === 'medieval' && !strike && t >= 0.83) {
          strike = true;
          this.cameraShake(0.07);
          this.particles(new THREE.Vector3(to.x, 0.30, to.z), faction, 'impact', 14, Math.atan2(dz, dx));
        }
      },
      onComplete: () => {
        this.movement.delete(mesh);
        mesh.position.set(to.x, 0, to.z);
        mesh.rotation.set(0, 0, 0);
        mesh.scale.setScalar(1);
        if (type === 'n' && !warp) {
          this.shockwaveRing(to, color, 1.05);
          this.cameraShake(0.055);
        }
        if (type === 'r' && !castle) {
          this.cameraShake(0.13);
          this.particles(new THREE.Vector3(to.x, 0.09, to.z), faction, 'impact', 18);
        }
      },
    });
    this.movement.set(mesh, tween);
  }

  capture(victim: THREE.Group, at: BoardPoint, faction: FactionId, direction?: number, movingType?: PieceType) {
    const delay = movingType ? PROFILES[movingType].duration * 0.83 : 0;
    const angle = direction ?? 0;
    victim.position.set(at.x, 0, at.z);
    this.scene.add(victim);
    this.effect(victim, 0.15, (t) => {
      if (faction === 'medieval') {
        victim.position.set(at.x + Math.cos(angle) * t * 0.45, Math.sin(Math.PI * t) * 0.14, at.z + Math.sin(angle) * t * 0.45);
        victim.rotation.z = -t * 0.9;
      } else if (faction === 'future') {
        victim.scale.set(1 - t * 0.86, 1 + t * 0.49, 1 - t * 0.86);
        victim.position.y = t * 0.32;
      } else {
        victim.rotation.y = t * 0.58;
        victim.scale.set(1 - t * 0.92, 1 - t * 0.99, 1 - t * 0.92);
      }
    }, () => disposeDynamicPieceGroup(victim), delay);
    this.particles(new THREE.Vector3(at.x, 0.32, at.z), faction, 'capture', 24, direction, delay);
    this.shockwaveRing(at, COLORS[faction], faction === 'medieval' ? 1.1 : 0.76, delay);
  }

  knockback(mesh: THREE.Group, angle: number, distance: number) {
    if (this.isMoving(mesh)) return;
    const progress = { t: 0 };
    const origin = mesh.position.clone();
    const tween = gsap.to(progress, {
      t: 1, duration: 0.27, ease: 'power2.out',
      onUpdate: () => {
        const push = Math.sin(Math.PI * progress.t) * distance;
        mesh.position.set(origin.x + Math.cos(angle) * push, origin.y, origin.z + Math.sin(angle) * push);
        mesh.rotation.z = -push * Math.cos(angle);
      },
      onComplete: () => {
        this.impacts.delete(mesh);
        mesh.position.copy(origin);
        mesh.rotation.z = 0;
      },
    });
    this.impacts.set(mesh, tween);
  }

  private particles(
    at: THREE.Vector3, faction: FactionId, kind: 'capture' | 'trail' | 'impact',
    count: number, direction?: number, delay = 0,
  ) {
    const origin = at.clone();
    const future = faction === 'future' && kind !== 'impact';
    const alien = faction === 'alien' && kind !== 'impact';
    const glass = alien && kind === 'capture';
    const group = new THREE.Group();
    const geometry = future ? new THREE.BoxGeometry(0.08, 0.08, 0.08)
      : alien ? new THREE.SphereGeometry(0.07, 8, 6) : new THREE.OctahedronGeometry(0.095);
    const colors = [glow(COLORS[faction], 0.8), glow(alien ? VIOLET : COLORS[faction], 0.8)];
    if (glass) colors.forEach((material) => { material.wireframe = true; });
    if (!future && !alien && kind === 'capture') {
      colors.forEach((material) => { material.blending = THREE.NormalBlending; });
    }
    const batches = colors.map((material, i) => new THREE.InstancedMesh(geometry, material, Math.ceil((count - i) / colors.length)));
    for (const batch of batches) {
      batch.frustumCulled = false;
      batch.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
      group.add(batch);
    }
    const transform = new THREE.Object3D();
    const particles = Array.from({ length: count }, (_, i) => {
      const angle = direction === undefined ? i / count * 2 * Math.PI : direction + (Math.random() - 0.5) * 1.8;
      const speed = 0.32 + Math.random() * 1.02;
      const spread = kind === 'trail' ? 0.16 : 1;
      return { batch: batches[i % colors.length], index: Math.floor(i / colors.length), dx: Math.cos(angle) * speed * spread, dz: Math.sin(angle) * speed * spread, spin: 1 + Math.random() * 5, rise: 0.48 + Math.random() * 0.8 };
    });
    this.effect(group, kind === 'trail' ? 0.35 : future || alien ? 0.72 : 0.50, (t) => {
      for (const { batch, index, dx, dz, spin, rise } of particles) {
        const drift = future ? 0.36 : 1;
        const y = future ? t * rise * 1.6
          : alien ? t * rise + Math.sin(t * 9 + spin) * 0.08
          : t * rise * 2 - 2.8 * t * t;
        const height = y > -origin.y ? origin.y + y : 0.06 + Math.abs(y + origin.y) * 0.14 * (1 - t);
        transform.position.set(origin.x + dx * t * drift, height, origin.z + dz * t * drift);
        transform.rotation.set(t * spin, t * spin * 1.5, 0);
        const scale = alien ? (0.6 + t) * (1 - t ** 4) : 1 - t ** 2;
        transform.scale.setScalar(Math.max(0.02, scale));
        transform.updateMatrix();
        batch.setMatrixAt(index, transform.matrix);
      }
      for (const batch of batches) batch.instanceMatrix.needsUpdate = true;
      colors.forEach((material) => { material.opacity = 0.88 * (1 - t ** 2); });
    }, () => {
      batches.forEach((batch) => batch.dispose());
      geometry.dispose();
      colors.forEach((material) => material.dispose());
    }, delay);
  }

  private royalAura(mesh: THREE.Group, color: number, duration: number) {
    const aura = new THREE.Group();
    const light = new THREE.PointLight(color, 2.8, 2.65);
    light.position.y = 0.46;
    const geometry = new THREE.RingGeometry(0.28, 0.36, 48);
    const material = glow(color, 0.55);
    const seal = new THREE.Mesh(geometry, material);
    seal.rotation.x = -Math.PI / 2;
    aura.add(light, seal);
    this.effect(aura, duration + 0.18, (t) => {
      aura.position.set(mesh.position.x, 0.06, mesh.position.z);
      light.intensity = 2.8 * Math.sin(Math.PI * t);
      material.opacity = 0.55 * Math.sin(Math.PI * t);
      seal.scale.setScalar(1 + 2.25 * t);
    }, () => { geometry.dispose(); material.dispose(); });
  }

  private portal(at: BoardPoint, color: number, exit: boolean) {
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.45, 0.06, 10, 44), glow(color, 0.82));
    ring.position.set(at.x, 0.54, at.z);
    this.surface(ring, 0.33, (t) => {
      ring.rotation.set(Math.PI * (exit ? t : 1 - t) * 0.48, t * 0.8, 0);
      ring.scale.setScalar(0.25 + Math.sin(Math.PI * t) * 1.24);
      ring.material.opacity = 0.82 * Math.sin(Math.PI * t);
    }, exit ? 0.17 : 0);
  }

  private beam(from: BoardPoint, to: BoardPoint, color: number, charging: boolean) {
    const start = new THREE.Vector3(from.x, 0.85, from.z);
    const end = new THREE.Vector3(to.x, 0.45, to.z);
    const direction = end.clone().sub(start);
    const length = direction.length();
    if (length < 0.01) return;
    const group = new THREE.Group();
    group.position.copy(start).lerp(end, 0.5);
    group.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), direction.normalize());
    const radii = charging ? [0.032, 0.075] : [0.065, 0.16, 0.28];
    const layers = radii.map((radius, i) => {
      const mesh = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius, length, 16, 1, true), glow(i === 0 ? 0xe0faff : color, 1));
      group.add(mesh);
      return mesh;
    });
    this.effect(group, charging ? 0.55 : 0.72, (t) => {
      const envelope = Math.min(1, t * 13) * (1 - t) ** 0.85;
      group.scale.set(0.3 + envelope * 0.94, Math.min(1, 0.15 + t * 9), 0.3 + envelope * 0.94);
      layers.forEach((mesh, i) => { mesh.material.opacity = envelope * [0.95, 0.45, 0.22][i]; });
    }, () => layers.forEach((mesh) => { mesh.geometry.dispose(); mesh.material.dispose(); }));
    if (!charging) {
      this.shockwaveRing(to, color, 0.95, 0.08);
      this.particles(new THREE.Vector3(to.x, 0.45, to.z), 'future', 'impact', 16);
    }
  }

  private shield(at: BoardPoint, color: number) {
    const group = new THREE.Group();
    group.position.set(at.x, 0.08, at.z);
    const geometry = new THREE.RingGeometry(0.141, 0.156, 6);
    const material = glow(color, 0.72);
    const up = new THREE.Vector3(0, 0, 1);
    for (const [latitude, count] of [[0.19, 12], [0.56, 11], [0.94, 8], [1.29, 4], [Math.PI / 2, 1]]) {
      for (let i = 0; i < count; i++) {
        const angle = (i + latitude) / count * 2 * Math.PI;
        const normal = new THREE.Vector3(Math.cos(angle) * Math.cos(latitude), Math.sin(latitude), Math.sin(angle) * Math.cos(latitude));
        const cell = new THREE.Mesh(geometry, material);
        cell.position.copy(normal).multiplyScalar(0.56);
        cell.quaternion.setFromUnitVectors(up, normal);
        group.add(cell);
      }
    }
    const magicTex = getKenneyTexture('magic_05.png') ?? getKenneyTexture('circle_05.png');
    if (magicTex) {
      const sealGeo = new THREE.PlaneGeometry(1.15, 1.15);
      const sealMat = new THREE.MeshBasicMaterial({ map: magicTex, color, transparent: true, opacity: 0.85, blending: THREE.AdditiveBlending, depthWrite: false });
      const seal = new THREE.Mesh(sealGeo, sealMat);
      seal.rotation.x = -Math.PI / 2;
      seal.position.y = 0.02;
      group.add(seal);
    }
    this.effect(group, 0.64, (t) => {
      group.scale.setScalar(0.68 + Math.min(t * 2, 0.42));
      group.rotation.y = t * 1.4;
      material.opacity = 0.8 * Math.sin(Math.PI * t ** 0.65);
    }, () => { geometry.dispose(); material.dispose(); });
  }

  private singularity(at: BoardPoint, color: number, affected: BoardPoint[]) {
    const group = new THREE.Group();
    group.position.set(at.x, 0.55, at.z);
    const coreGeo = new THREE.SphereGeometry(0.28, 20, 16);
    const coreMat = new THREE.MeshBasicMaterial({ color: 0x050811, transparent: true, opacity: 0.92 });
    const core = new THREE.Mesh(coreGeo, coreMat);
    const ringGeo = new THREE.TorusGeometry(0.56, 0.035, 10, 32);
    const ringMat = glow(color, 0.85);
    const r1 = new THREE.Mesh(ringGeo, ringMat);
    const r2 = new THREE.Mesh(ringGeo, ringMat);
    r1.rotation.x = Math.PI / 3;
    r2.rotation.y = Math.PI / 3;
    group.add(core, r1, r2);
    this.effect(group, 0.68, (t) => {
      const s = t < 0.7 ? 0.5 + t * 1.1 : Math.max(0.05, 1.27 * (1 - (t - 0.7) / 0.3));
      group.scale.setScalar(s);
      r1.rotation.z = t * Math.PI * 4;
      r2.rotation.x = t * Math.PI * 3;
      ringMat.opacity = 0.85 * Math.sin(Math.PI * t);
    }, () => { coreGeo.dispose(); coreMat.dispose(); ringGeo.dispose(); ringMat.dispose(); });
    for (const square of affected.length ? affected : [at]) this.shockwaveRing(square, color, 0.95, 0.12);
  }

  private radiantSlash(at: BoardPoint, color: number, affected: BoardPoint[]) {
    const arcGeo = new THREE.RingGeometry(0.38, 1.18, 24, 1, 0, Math.PI);
    const arcMat = glow(color, 0.88);
    const arc = new THREE.Mesh(arcGeo, arcMat);
    arc.rotation.x = -Math.PI / 2;
    arc.position.set(at.x, 0.24, at.z);
    this.surface(arc, 0.52, (t) => {
      arc.rotation.z = t * Math.PI * 1.4;
      arc.scale.setScalar(0.7 + t * 0.65);
      arc.material.opacity = 0.88 * Math.sin(Math.PI * t);
    });
    for (const square of affected.length ? affected : [at]) this.shockwaveRing(square, color, 0.92, 0.08);
  }

  private risingPillars(at: BoardPoint, color: number) {
    const group = new THREE.Group();
    group.position.set(at.x, 0, at.z);
    const pillarGeo = new THREE.BoxGeometry(0.14, 0.62, 0.14);
    const pillarMat = new THREE.MeshStandardMaterial({ color, emissive: color, emissiveIntensity: 0.45, roughness: 0.4 });
    const pillars: THREE.Mesh[] = [];
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2 + Math.PI / 4;
      const m = new THREE.Mesh(pillarGeo, pillarMat);
      m.position.set(Math.cos(a) * 0.42, -0.35, Math.sin(a) * 0.42);
      group.add(m);
      pillars.push(m);
    }
    this.effect(group, 0.72, (t) => {
      const h = t < 0.3 ? t / 0.3 : t > 0.75 ? (1 - t) / 0.25 : 1;
      for (const m of pillars) m.position.y = -0.35 + h * 0.62;
    }, () => { pillarGeo.dispose(); pillarMat.dispose(); });
  }

  private synapticArc(from: BoardPoint, to: BoardPoint, color: number) {
    const pts: THREE.Vector3[] = [];
    const steps = 7;
    for (let i = 0; i <= steps; i++) {
      const f = i / steps;
      const jitter = i === 0 || i === steps ? 0 : (i % 2 === 0 ? 0.16 : -0.16);
      pts.push(new THREE.Vector3(
        from.x + (to.x - from.x) * f + jitter,
        0.58 + Math.sin(f * Math.PI) * 0.35,
        from.z + (to.z - from.z) * f - jitter,
      ));
    }
    const geo = new THREE.BufferGeometry().setFromPoints(pts);
    const mat = new THREE.LineBasicMaterial({ color, transparent: true, opacity: 0.95 });
    const line = new THREE.Line(geo, mat);
    this.effect(line, 0.42, (t) => {
      mat.opacity = 0.95 * (1 - t);
    }, () => { geo.dispose(); mat.dispose(); });
    this.shockwaveRing(to, color, 0.85, 0.06);
  }

  ability(type: VFXEventType, faction: FactionId, from: BoardPoint | undefined, to: BoardPoint, affected: BoardPoint[]) {
    const color = faction === 'alien' ? VIOLET : COLORS[faction];
    switch (type) {
      case 'orbital_laser':
      case 'laser_fire':
      case 'laser_lock':
      case 'prism_refract': {
        const tex = getKenneyTexture('crosshair-001.png') ?? getKenneyTexture('circle_05.png');
        if (tex) {
          const reticleGeo = new THREE.PlaneGeometry(0.92, 0.92);
          const reticleMat = new THREE.MeshBasicMaterial({ map: tex, color, transparent: true, opacity: 0.9, blending: THREE.AdditiveBlending, depthWrite: false });
          const reticle = new THREE.Mesh(reticleGeo, reticleMat);
          reticle.rotation.x = -Math.PI / 2;
          reticle.position.set(to.x, 0.05, to.z);
          this.surface(reticle, 0.65, (t) => {
            reticle.rotation.z = t * Math.PI * 1.5;
            reticle.scale.setScalar(0.8 + Math.sin(t * Math.PI) * 0.45);
            reticleMat.opacity = 0.9 * (1 - t);
          });
        }
        if (faction === 'alien' && from) {
          this.synapticArc(from, to, VIOLET);
        } else if (from && type === 'prism_refract' && affected[0]) {
          this.beam(from, affected[0], color, false);
          this.beam(affected[0], to, color, false);
        } else if (from) {
          this.beam(from, to, color, type === 'laser_lock');
        } else {
          this.shockwaveRing(to, color, 1.1, 0);
        }
        break;
      }
      case 'warp_jump':
        if (from) {
          this.portal(from, color, false);
          this.particles(new THREE.Vector3(from.x, 0.25, from.z), 'future', 'capture', 16);
        }
        this.portal(to, color, true);
        this.particles(new THREE.Vector3(to.x, 0.25, to.z), 'future', 'capture', 18, undefined, 0.15);
        this.shockwaveRing(to, color, 0.95, 0.15);
        break;
      case 'shield_bounce':
      case 'blessing':
        if (faction === 'medieval') this.risingPillars(to, color);
        for (const square of affected.length ? affected : [to]) this.shield(square, color);
        break;
      case 'singularity_pulse':
        this.singularity(to, COLORS.future, affected);
        break;
      case 'dragon_breath':
        this.radiantSlash(from ?? to, COLORS.medieval, affected);
        break;
      case 'call_to_arms':
        this.risingPillars(to, color);
        this.shockwaveRing(to, color, 0.88);
        break;
      case 'parasite_mutation':
      case 'mind_control':
        if (from) this.synapticArc(from, to, VIOLET);
        else this.shockwaveRing(to, COLORS.alien, 0.82);
        break;
      case 'spore_egg_plant':
      case 'spore_egg_hatch':
      case 'spore_egg_major_hatch':
        this.particles(new THREE.Vector3(to.x, 0.12, to.z), 'alien', 'capture', 14);
        this.shockwaveRing(to, COLORS.alien, 0.78);
        break;
    }
  }

  pinFlash(at: BoardPoint) {
    const frame = new THREE.Mesh(new THREE.RingGeometry(0.61, 0.65, 4, 1, Math.PI / 4), glow(0xef4444, 0.65));
    frame.rotation.x = -Math.PI / 2;
    frame.position.set(at.x, 0.04, at.z);
    this.surface(frame, 0.6, (t) => { frame.material.opacity = 0.65 * (1 - t); });
  }
}
