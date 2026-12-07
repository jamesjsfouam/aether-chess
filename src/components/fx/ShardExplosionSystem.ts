import * as THREE from 'three';

interface ShardItem {
  mesh: THREE.Mesh;
  vx: number;
  vy: number;
  vz: number;
  vrx: number;
  vry: number;
  life: number;
  isDust: boolean;
}

interface FlashLightItem {
  light: THREE.PointLight;
  life: number;
}

export class ShardExplosionSystem {
  private shards: ShardItem[] = [];
  private lights: FlashLightItem[] = [];
  private readonly shardGeo = new THREE.OctahedronGeometry(0.09, 0);
  private readonly dustGeo = new THREE.SphereGeometry(0.06, 6, 6);

  public spawnExplosion(
    scene: THREE.Scene,
    x: number,
    z: number,
    colorHex: number,
    pieceMeshes?: Map<string, THREE.Group>
  ): void {
    // 16 angled shards
    for (let i = 0; i < 16; i++) {
      const mat = new THREE.MeshStandardMaterial({
        color: colorHex,
        emissive: colorHex,
        emissiveIntensity: 1.4,
        metalness: 0.65,
        roughness: 0.25,
        transparent: true,
        opacity: 1,
      });
      const mesh = new THREE.Mesh(this.shardGeo, mat);
      mesh.position.set(x, 0.38, z);
      scene.add(mesh);
      const angle = (i / 16) * Math.PI * 2 + (Math.random() - 0.5) * 0.35;
      const speed = 0.07 + Math.random() * 0.11;
      this.shards.push({
        mesh,
        vx: Math.cos(angle) * speed,
        vy: 0.11 + Math.random() * 0.14,
        vz: Math.sin(angle) * speed,
        vrx: (Math.random() - 0.5) * 0.35,
        vry: (Math.random() - 0.5) * 0.35,
        life: 1,
        isDust: false,
      });
    }

    // 8 rising dust motes
    for (let i = 0; i < 8; i++) {
      const mat = new THREE.MeshBasicMaterial({
        color: colorHex,
        transparent: true,
        opacity: 0.55,
      });
      const mesh = new THREE.Mesh(this.dustGeo, mat);
      mesh.position.set(x + (Math.random() - 0.5) * 0.5, 0.2, z + (Math.random() - 0.5) * 0.5);
      scene.add(mesh);
      this.shards.push({
        mesh,
        vx: (Math.random() - 0.5) * 0.025,
        vy: 0.02 + Math.random() * 0.03,
        vz: (Math.random() - 0.5) * 0.025,
        vrx: 0,
        vry: 0,
        life: 1,
        isDust: true,
      });
    }

    // Transient flash PointLight
    const flash = new THREE.PointLight(colorHex, 5.5, 5.0, 2);
    flash.position.set(x, 0.85, z);
    scene.add(flash);
    this.lights.push({ light: flash, life: 1 });

    // Subtle radial deflection nudge on neighboring pieces
    if (pieceMeshes) {
      for (const m of pieceMeshes.values()) {
        const dx = m.position.x - x;
        const dz = m.position.z - z;
        const dist = Math.hypot(dx, dz);
        if (dist > 0.1 && dist < 1.65) {
          m.rotation.z = (dx / dist) * 0.09;
          m.rotation.x = -(dz / dist) * 0.09;
        }
      }
    }
  }

  public update(scene: THREE.Scene): void {
    const nextShards: ShardItem[] = [];
    for (const s of this.shards) {
      s.mesh.position.x += s.vx;
      s.mesh.position.y += s.vy;
      s.mesh.position.z += s.vz;
      if (!s.isDust) {
        s.vy -= 0.013;
        if (s.mesh.position.y < 0.04) {
          s.mesh.position.y = 0.04;
          s.vy *= -0.38;
          s.vx *= 0.82;
          s.vz *= 0.82;
        }
        s.mesh.rotation.x += s.vrx;
        s.mesh.rotation.y += s.vry;
      } else {
        s.mesh.scale.multiplyScalar(1.015);
      }

      s.life -= s.isDust ? 0.022 : 0.017;
      if (s.life > 0) {
        (s.mesh.material as THREE.Material & { opacity: number }).opacity = Math.max(0, s.life * (s.isDust ? 0.5 : 1));
        nextShards.push(s);
      } else {
        scene.remove(s.mesh);
        (s.mesh.material as THREE.Material).dispose();
      }
    }
    this.shards = nextShards;

    const nextLights: FlashLightItem[] = [];
    for (const fl of this.lights) {
      fl.life -= 0.065;
      if (fl.life > 0) {
        fl.light.intensity = 5.5 * fl.life;
        nextLights.push(fl);
      } else {
        scene.remove(fl.light);
      }
    }
    this.lights = nextLights;
  }

  public dispose(scene: THREE.Scene): void {
    for (const s of this.shards) {
      scene.remove(s.mesh);
      (s.mesh.material as THREE.Material).dispose();
    }
    for (const fl of this.lights) {
      scene.remove(fl.light);
    }
    this.shards = [];
    this.lights = [];
    this.shardGeo.dispose();
    this.dustGeo.dispose();
  }
}
