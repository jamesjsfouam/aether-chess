import * as THREE from 'three';

interface CombatDecal {
  group: THREE.Group;
  ringMat: THREE.MeshBasicMaterial;
  coreMat: THREE.MeshBasicMaterial;
  createdAt: number;
}

export class BoardCombatDecals {
  private decals: CombatDecal[] = [];
  private readonly ringGeo = new THREE.RingGeometry(0.24, 0.36, 28);
  private readonly coreGeo = new THREE.CircleGeometry(0.22, 24);
  private readonly maxDecals = 12;
  private readonly lifetimeMs = 7500;

  public spawnDecal(scene: THREE.Scene, x: number, z: number, colorHex: number): void {
    if (this.decals.length >= this.maxDecals) {
      const oldest = this.decals.shift();
      if (oldest) this.removeDecal(scene, oldest);
    }

    const group = new THREE.Group();
    group.position.set(x, 0.015, z);

    const ringMat = new THREE.MeshBasicMaterial({
      color: colorHex,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.72,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const ring = new THREE.Mesh(this.ringGeo, ringMat);
    ring.rotation.x = -Math.PI / 2;
    group.add(ring);

    const coreMat = new THREE.MeshBasicMaterial({
      color: 0x090d16,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.55,
      depthWrite: false,
    });
    const core = new THREE.Mesh(this.coreGeo, coreMat);
    core.rotation.x = -Math.PI / 2;
    group.add(core);

    scene.add(group);
    this.decals.push({
      group,
      ringMat,
      coreMat,
      createdAt: performance.now(),
    });
  }

  private removeDecal(scene: THREE.Scene, d: CombatDecal): void {
    scene.remove(d.group);
    d.ringMat.dispose();
    d.coreMat.dispose();
  }

  public update(scene: THREE.Scene, now: number): void {
    const alive: CombatDecal[] = [];
    for (const d of this.decals) {
      const age = now - d.createdAt;
      if (age >= this.lifetimeMs) {
        this.removeDecal(scene, d);
        continue;
      }
      const progress = age / this.lifetimeMs;
      d.ringMat.opacity = 0.72 * (1 - progress);
      d.coreMat.opacity = 0.55 * (1 - progress);
      alive.push(d);
    }
    this.decals = alive;
  }

  public dispose(scene: THREE.Scene): void {
    for (const d of this.decals) {
      this.removeDecal(scene, d);
    }
    this.decals = [];
    this.ringGeo.dispose();
    this.coreGeo.dispose();
  }
}
