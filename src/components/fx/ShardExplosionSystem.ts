import * as THREE from 'three';
import { getOrCreateVFXPool } from '../../three/VFXPrewarmer';
import type { FactionId } from '../../engine/types';

interface ShardItem {
  mesh: THREE.Mesh;
  vx: number;
  vy: number;
  vz: number;
  vrx: number;
  vry: number;
  life: number;
  isDust: boolean;
  pooled?: boolean;
  faction?: FactionId;
}

export class ShardExplosionSystem {
  private shards: ShardItem[] = [];
  private readonly shardGeo = new THREE.OctahedronGeometry(0.09, 0);
  private readonly dustGeo = new THREE.SphereGeometry(0.06, 6, 6);

  /**
   * Bursts 32 pre-warmed pooled fragments on King destruction (zero runtime shader compilation).
   */
  public spawnPooledKingDestruction(
    scene: THREE.Scene,
    x: number,
    z: number,
    faction: FactionId
  ): void {
    const pool = getOrCreateVFXPool(scene);
    const primary =
      faction === 'future'
        ? 0x2b7fff
        : faction === 'medieval'
        ? 0xc8963e
        : 0x1f8a70;
    const secondary = faction === 'alien' ? 0x6d4c9f : primary;

    pool.fragments.forEach((frag, i) => {
      const mat = frag.mesh.material as THREE.MeshStandardMaterial;
      const col = i % 3 === 0 ? secondary : primary;
      mat.color.setHex(col);
      mat.emissive.setHex(col);
      frag.mesh.position.set(x, 0.42 + (i % 4) * 0.14, z);
      frag.mesh.rotation.set(0, 0, 0);
      frag.mesh.scale.setScalar(faction === 'alien' ? 1.15 : 1.0);
      frag.mesh.visible = true;
      frag.active = true;

      const angle = (i / pool.fragments.length) * Math.PI * 2 + (i % 5) * 0.12;
      const speed = 0.055 + (i % 7) * 0.014;
      const vy =
        faction === 'future'
          ? 0.08 + (i % 5) * 0.025
          : 0.1 + (i % 6) * 0.022;

      this.shards.push({
        mesh: frag.mesh,
        vx: Math.cos(angle) * speed,
        vy,
        vz: Math.sin(angle) * speed,
        vrx: ((i % 2 === 0 ? 1 : -1) * (0.14 + (i % 4) * 0.05)),
        vry: ((i % 3 === 0 ? 1 : -1) * (0.18 + (i % 3) * 0.05)),
        life: 1,
        isDust: false,
        pooled: true,
        faction,
      });
    });
  }

  public spawnExplosion(
    scene: THREE.Scene,
    x: number,
    z: number,
    colorHex: number,
    pieceMeshes?: Map<string, THREE.Group>
  ): void {
    const faction: FactionId =
      colorHex === 0x2b7fff || colorHex === 0x38bdf8
        ? 'future'
        : colorHex === 0xc8963e || colorHex === 0xf59e0b
        ? 'medieval'
        : 'alien';
    this.spawnPooledKingDestruction(scene, x, z, faction);

    if (pieceMeshes) {
      for (const m of pieceMeshes.values()) {
        const dx = m.position.x - x;
        const dz = m.position.z - z;
        const dist = Math.hypot(dx, dz);
        if (dist > 0.1 && dist < 2.2) {
          m.position.x += (dx / dist) * 0.04;
          m.position.z += (dz / dist) * 0.04;
        }
      }
    }
  }

  public update(_scene?: THREE.Scene): void {
    for (let i = this.shards.length - 1; i >= 0; i--) {
      const s = this.shards[i];
      s.mesh.position.x += s.vx;
      s.mesh.position.y += s.vy;
      s.mesh.position.z += s.vz;
      s.mesh.rotation.x += s.vrx;
      s.mesh.rotation.y += s.vry;

      if (s.faction === 'future') {
        // Cobalt voxels ascend and disintegrate
        s.vy += 0.002;
      } else {
        // Gravity + bounce on board squares
        s.vy -= 0.0085;
        if (s.mesh.position.y <= 0.06 && s.vy < 0) {
          s.mesh.position.y = 0.06;
          s.vy *= -0.42;
          s.vx *= 0.82;
          s.vz *= 0.82;
        }
      }

      s.life -= 0.018;
      s.mesh.scale.setScalar(Math.max(0.05, s.life));
      if (s.life <= 0) {
        if (s.pooled) {
          s.mesh.visible = false;
        } else {
          s.mesh.removeFromParent();
          (s.mesh.material as THREE.Material).dispose();
        }
        this.shards.splice(i, 1);
      }
    }
  }

  public dispose(_scene?: THREE.Scene): void {
    this.shardGeo.dispose();
    this.dustGeo.dispose();
    this.shards = [];
  }
}
