import { publicAsset } from '../../config/assets';
import { soundEngine } from '../../audio/soundEngine';
import gsap from 'gsap';
import { getBoardChoreography, sampleBoardPose } from './BoardChoreography';
import * as THREE from 'three';
import { disposeDynamicPieceGroup } from '../three/DynamicPieceLoader';
import { getOrCreateVFXPool } from '../../three/VFXPrewarmer';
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
  fast?: boolean;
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
    tex = vfxTexLoader.load(publicAsset(`/assets/textures/vfx/${name}`));
    vfxTexCache.set(name, tex);
  }
  return tex;
}

function glow(color: number, opacity: number) {
  return new THREE.MeshBasicMaterial({
    color, opacity, transparent: true, depthWrite: false, toneMapped: false,
    blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
  });
}

export class PieceAnimationController {
  private readonly movement = new Map<THREE.Group, gsap.core.Tween>();
  private readonly effects = new Map<THREE.Object3D, () => void>();

  private readonly scene: THREE.Scene;
  private readonly cameraShake: (intensity: number) => void;

  constructor(
    scene: THREE.Scene,
    cameraShake: (intensity: number) => void
  ) {
    this.scene = scene;
    this.cameraShake = cameraShake;
  }

  isMoving(mesh: THREE.Group) {
    return this.movement.has(mesh);
  }

  stop(mesh: THREE.Group) {
    this.movement.get(mesh)?.kill();
    this.movement.delete(mesh);
    mesh.rotation.set(0, 0, 0);
    mesh.scale.setScalar(1);
  }

  clear() {
    for (const mesh of this.movement.keys()) this.stop(mesh);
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
    const lengths = [0];
    for (let i = 1; i <= segments; i++) lengths.push(lengths[i - 1] + points[i].distanceTo(points[i - 1]));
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

  move({ mesh, type, faction, from, to, capture, castle, warp, fast }: PieceMove) {
    this.stop(mesh);
    const dx = to.x - from.x;
    const dz = to.z - from.z;
    const length = Math.hypot(dx, dz) || 1;
    const acrossX = dz / length;
    const acrossZ = -dx / length;
    const choreography = getBoardChoreography(faction, type);
    const { color, effect } = choreography;
    const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
    const duration = reduced ? 0.12 : (castle ? 0.94 : warp ? 0.48 : choreography.duration) * (fast ? 0.39 : 1);
    const settle = () => {
      mesh.position.set(to.x, 0, to.z);
      mesh.rotation.set(0, 0, 0);
      mesh.scale.setScalar(1);
    };

    const poseAt = (t: number) => {
      if (reduced) return { along: t, lift: 0, drift: 0, pitch: 0, roll: 0, yaw: 0, stretch: 0 };
      if (castle) {
        const step = THREE.MathUtils.smoothstep(t, 0.10, 0.86);
        const phase = type === 'r' ? Math.sin(Math.PI * step) : 0;
        return { along: step, lift: 1.43 * phase, drift: 0.14 * phase, pitch: 0, roll: 0, yaw: 0, stretch: 0 };
      }
      if (warp) {
        return { along: Number(t >= 0.48), lift: 0.20 * Math.sin(t * Math.PI), drift: 0, pitch: 0, roll: 0, yaw: 0, stretch: 0 };
      }
      return sampleBoardPose(choreography, t, capture);
    };

    const positionAt = (t: number, target: THREE.Vector3) => {
      const { along, lift, drift } = poseAt(t);
      return target.set(from.x + dx * along + acrossX * drift, lift, from.z + dz * along + acrossZ * drift);
    };

    mesh.position.set(from.x, 0, from.z);
    if (!reduced) {
      if (castle) {
        this.shockwaveRing(from, color, 0.40);
        this.shockwaveRing(to, color, 0.54, duration * 0.75);
        if (type === 'k') {
          this.royalAura(mesh, color, duration);
          soundEngine.playCastlingSlide();
        }
      } else if (!warp) {
        const track = (side = 0, height = 0.32) => (t: number) => {
          const p = positionAt(t, new THREE.Vector3());
          return p.set(p.x + acrossX * side, p.y + height, p.z + acrossZ * side);
        };
        switch (effect) {
          case 'beam': this.motionTrail(track(), color, false, duration); break;
          case 'jets':
            this.motionTrail(track(-0.19, 0.12), color, false, duration);
            this.motionTrail(track(0.19, 0.12), color, false, duration);
            break;
          case 'sweep':
          case 'ribbon': this.motionTrail(track(0, 0.42), color, true, duration); break;
          case 'wake': this.motionTrail(track(0, 0.03), color, true, duration); break;
          case 'gates':
            this.shockwaveRing(from, color, 0.47);
            break;
          case 'hex':
          case 'march':
          case 'pulse':
            this.royalAura(mesh, color, duration, effect === 'hex' ? 6 : effect === 'pulse' ? 12 : 48);
            break;
          case 'orbit':
          case 'swarm': this.orbitMotes(mesh, color, duration, effect === 'orbit' ? 2 : 3); break;
        }
      }
    }

    const progress = { t: 0 };
    let lastBeat = 0;
    const tween = gsap.to(progress, {
      t: 1, duration, ease: 'none',
      onUpdate: () => {
        const t = progress.t;
        const { pitch, roll, yaw, stretch } = poseAt(t);
        positionAt(t, mesh.position);
        mesh.rotation.set(-acrossX * pitch + acrossZ * roll, yaw, -acrossZ * pitch - acrossX * roll);
        const warpScale = warp && !reduced ? Math.max(0.035, Math.abs(t - 0.48) / (t < 0.48 ? 0.48 : 0.52)) : 1;
        mesh.scale.set(warpScale * (1 - stretch * 0.45), 1 + stretch + (1 - warpScale) * 0.23, warpScale * (1 - stretch * 0.45));
        if (reduced || castle || warp) return;
        const beat = Math.min(3, Math.floor(t * 4));
        if (beat <= lastBeat) return;
        lastBeat = beat;
        if (effect === 'echo' || effect === 'ribbon') this.afterimage(mesh, color, 0.17);
        if (effect === 'embers' || effect === 'spores') this.particles(mesh.position, faction, 'trail', 4);
        if (effect === 'step' && beat === 2) this.particles(mesh.position, faction, 'trail', 3);
      },
      onComplete: () => {
        this.movement.delete(mesh);
        settle();
        if (reduced) return;
        if (castle && type === 'k') soundEngine.playHeavyStoneLock();
        if (effect === 'gates' || effect === 'landing' || effect === 'ripple') {
          this.shockwaveRing(to, color, effect === 'landing' ? 0.86 : 0.61);
          this.cameraShake(effect === 'landing' ? 0.035 : 0.015);
        }
        if (effect === 'quake' || effect === 'jets') {
          this.cameraShake(effect === 'quake' ? 0.065 : 0.025);
          this.particles(new THREE.Vector3(to.x, 0.10, to.z), faction, 'impact', 10);
        }
      },
    });
    this.movement.set(mesh, tween);
    if (warp) return duration * 0.48;
    if (reduced) return duration * 0.7;
    for (let frame = 1; frame <= 30; frame++) {
      if (poseAt(frame / 30).along >= 0.88) return duration * frame / 30;
    }
    return duration;
  }

  private orbitMotes(mesh: THREE.Group, color: number, duration: number, count: number) {
    const group = new THREE.Group();
    const geometry = new THREE.OctahedronGeometry(0.067);
    const material = glow(color, 0.70);
    const motes = Array.from({ length: count }, () => new THREE.Mesh(geometry, material));
    group.add(...motes);
    this.effect(group, duration, (t) => {
      group.position.copy(mesh.position);
      material.opacity = 0.82 * Math.sin(Math.PI * t);
      motes.forEach((mote, i) => {
        const angle = t * Math.PI * 4 + i * Math.PI * 2 / count;
        mote.position.set(0.44 * Math.cos(angle), 0.51 + 0.26 * Math.sin(angle + t * 3), 0.44 * Math.sin(angle));
        mote.rotation.set(t * 5, angle, 0);
      });
    }, () => { geometry.dispose(); material.dispose(); });
  }

  capture(victim: THREE.Group, at: BoardPoint, faction: FactionId, direction?: number, delay = 0) {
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

  finishingImpact(faction: FactionId, type: PieceType, from: BoardPoint, to: BoardPoint) {
    const { color, effect } = getBoardChoreography(faction, type);
    const heading = Math.atan2(to.z - from.z, to.x - from.x);
    switch (effect) {
      case 'echo': this.holographicScanner(to, color); break;
      case 'gates': this.portal(from, color, false); this.portal(to, color, true); break;
      case 'beam': this.beam(from, to, color, false); break;
      case 'jets': this.empToroidalWave(to, color); break;
      case 'ribbon': this.singularity(to, color, []); break;
      case 'hex': this.geodesicAegisDome(to, color); break;
      case 'step': this.radiantSlash(to, color, [to]); break;
      case 'landing': this.shockwaveRing(to, color, 1.05); break;
      case 'embers': this.particles(new THREE.Vector3(to.x, 0.25, to.z), faction, 'impact', 14, heading); break;
      case 'quake': this.shockwaveRing(to, color, 0.64); this.shockwaveRing(to, color, 1.24, 0.16); break;
      case 'sweep': this.radiantSlash(from, color, [to]); break;
      case 'march': this.risingPillars(to, color); break;
      case 'spores': this.shockwaveRing(to, color, 0.72); break;
      case 'ripple': this.shockwaveRing(from, color, 0.48); this.chitinSpinesRing(to, color); break;
      case 'orbit': this.synapticArc(from, to, color); break;
      case 'wake': this.chitinSpinesRing(to, color); break;
      case 'swarm': this.acidSwarmProjectiles(from, [to], color); break;
      case 'pulse': this.hiveNeuralVeins(from, [to], color); this.shockwaveRing(to, color, 0.91); break;
      case 'none': this.shockwaveRing(to, color, 0.61); break;
    }
    this.particles(new THREE.Vector3(to.x, 0.54, to.z), faction, 'capture', 18, heading);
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

  private royalAura(mesh: THREE.Group, color: number, duration: number, sides = 48) {
    const aura = new THREE.Group();
    const light = new THREE.PointLight(color, 2.8, 2.65);
    light.position.y = 0.46;
    const geometry = new THREE.RingGeometry(0.28, 0.36, sides);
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

  private holographicScanner(at: BoardPoint, color: number) {
    const coneGeo = new THREE.ConeGeometry(0.95, 1.15, 24, 1, true);
    const coneMat = glow(color, 0.28);
    const cone = new THREE.Mesh(coneGeo, coneMat);
    cone.position.set(at.x, 0.62, at.z);
    cone.rotation.x = Math.PI;
    this.surface(cone, 0.72, (t) => {
      cone.rotation.y = t * Math.PI * 3;
      coneMat.opacity = 0.28 * Math.sin(Math.PI * t);
    });
  }

  private geodesicAegisDome(at: BoardPoint, color: number) {
    const pool = getOrCreateVFXPool(this.scene);
    const dome = pool.acquireDome();
    if (!dome) return;
    const mat = dome.material as THREE.MeshBasicMaterial;
    mat.color.setHex(color);
    mat.opacity = 0.22;
    dome.position.set(at.x, 0.45, at.z);
    dome.visible = true;
    const progress = { t: 0 };
    gsap.to(progress, {
      t: 1,
      duration: 0.78,
      ease: 'power2.out',
      onUpdate: () => {
        dome.rotation.y = progress.t * 1.4;
        dome.scale.setScalar(0.75 + Math.sin(progress.t * Math.PI) * 0.45);
        mat.opacity = 0.22 * (1 - progress.t * 0.6);
      },
      onComplete: () => pool.releaseDome(dome),
    });
  }

  private empToroidalWave(at: BoardPoint, color: number) {
    const pool = getOrCreateVFXPool(this.scene);
    const ring = pool.acquireRing();
    if (!ring) return;
    const mat = ring.material as THREE.MeshBasicMaterial;
    mat.color.setHex(color);
    ring.position.set(at.x, 0.14, at.z);
    ring.visible = true;
    const progress = { t: 0 };
    gsap.to(progress, {
      t: 1,
      duration: 0.85,
      ease: 'power2.out',
      onUpdate: () => {
        ring.scale.setScalar(1 + progress.t * 11);
        mat.opacity = 0.85 * (1 - progress.t);
      },
      onComplete: () => pool.releaseRing(ring),
    });
  }

  private heraldicShieldWall(at: BoardPoint, color: number) {
    const shieldGeo = new THREE.CylinderGeometry(0.55, 0.45, 0.72, 16, 1, true, -Math.PI * 0.35, Math.PI * 0.7);
    const shieldMat = glow(color, 0.42);
    const wall = new THREE.Mesh(shieldGeo, shieldMat);
    wall.position.set(at.x, 0.38, at.z);
    this.surface(wall, 0.75, (t) => {
      wall.scale.setScalar(0.85 + Math.sin(t * Math.PI) * 0.2);
      shieldMat.opacity = 0.42 * Math.sin(Math.PI * t);
    });
  }

  private chitinSpinesRing(at: BoardPoint, color: number) {
    const group = new THREE.Group();
    group.position.set(at.x, 0, at.z);
    const spineGeo = new THREE.ConeGeometry(0.06, 0.56, 6);
    const spineMat = new THREE.MeshStandardMaterial({ color, emissive: color, emissiveIntensity: 0.5, roughness: 0.35 });
    const spines: THREE.Mesh[] = [];
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      const m = new THREE.Mesh(spineGeo, spineMat);
      m.position.set(Math.cos(a) * 0.38, -0.25, Math.sin(a) * 0.38);
      m.rotation.z = -Math.cos(a) * 0.45;
      m.rotation.x = Math.sin(a) * 0.45;
      group.add(m);
      spines.push(m);
    }
    this.effect(group, 0.7, (t) => {
      const lift = Math.sin(t * Math.PI) * 0.45;
      for (const s of spines) s.position.y = -0.2 + lift;
    }, () => { spineGeo.dispose(); spineMat.dispose(); });
  }

  private hiveNeuralVeins(from: BoardPoint, affected: BoardPoint[], color: number) {
    for (const target of affected.slice(0, 6)) {
      this.synapticArc(from, target, color);
    }
  }

  private acidSwarmProjectiles(from: BoardPoint, affected: BoardPoint[], color: number) {
    const targets = affected.length ? affected.slice(0, 5) : [from];
    targets.forEach((to, idx) => {
      const orbGeo = new THREE.SphereGeometry(0.09, 10, 10);
      const orbMat = glow(color, 0.92);
      const orb = new THREE.Mesh(orbGeo, orbMat);
      this.surface(orb, 0.52, (t) => {
        orb.position.set(
          from.x + (to.x - from.x) * t,
          0.45 + Math.sin(t * Math.PI) * 1.15,
          from.z + (to.z - from.z) * t
        );
      }, idx * 0.08);
    });
  }

  ability(type: VFXEventType, faction: FactionId, from: BoardPoint | undefined, to: BoardPoint, affected: BoardPoint[]) {
    const color = faction === 'alien' ? VIOLET : COLORS[faction];
    const origin = from ?? to;
    switch (type) {
      case 'orbital_laser':
      case 'laser_fire':
      case 'laser_lock':
      case 'prism_refract': {
        const tex = getKenneyTexture('circle_05.png');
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
          this.holographicScanner(to, color);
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
        break;
      case 'shield_bounce':
      case 'blessing':
        if (faction === 'future') {
          for (const sq of affected.length ? affected : [to]) this.geodesicAegisDome(sq, color);
        } else if (faction === 'medieval') {
          this.heraldicShieldWall(to, color);
          this.risingPillars(to, color);
        } else {
          this.chitinSpinesRing(to, COLORS.alien);
        }
        break;
      case 'singularity_pulse':
        if (faction === 'future') {
          this.singularity(to, COLORS.future, affected);
        } else if (faction === 'medieval') {
          this.radiantSlash(origin, COLORS.medieval, affected);
        } else {
          this.acidSwarmProjectiles(origin, affected, COLORS.alien);
        }
        break;
      case 'dragon_breath':
        this.radiantSlash(origin, COLORS.medieval, affected);
        break;
      case 'call_to_arms':
        if (faction === 'future') {
          this.empToroidalWave(to, COLORS.future);
        } else if (faction === 'medieval') {
          this.risingPillars(to, COLORS.medieval);
          this.hiveNeuralVeins(to, affected, COLORS.medieval);
        } else {
          this.hiveNeuralVeins(to, affected, COLORS.alien);
        }
        break;
      case 'parasite_mutation':
      case 'mind_control':
        if (from) this.synapticArc(from, to, VIOLET);
        else this.particles(new THREE.Vector3(to.x, 0.18, to.z), 'alien', 'capture', 16);
        break;
      case 'spore_egg_plant':
      case 'spore_egg_hatch':
      case 'spore_egg_major_hatch':
        this.chitinSpinesRing(to, COLORS.alien);
        this.particles(new THREE.Vector3(to.x, 0.15, to.z), 'alien', 'capture', 18);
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
