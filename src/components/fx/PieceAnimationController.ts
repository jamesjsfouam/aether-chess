import gsap from 'gsap';
import * as THREE from 'three';
import type { Color, FactionId, PieceType } from '../../engine/types';
import type { MoveMotionStyle } from './UnitMotionRegistry';

export interface PieceMoveAnimParams {
  mesh: THREE.Group;
  pieceType: PieceType;
  moveStyle: MoveMotionStyle;
  fromX: number;
  fromZ: number;
  toX: number;
  toZ: number;
  onLand?: (x: number, z: number, heavy: boolean) => void;
  onCameraShake?: (intensity: number) => void;
  onTrailDot?: (x: number, y: number, z: number) => void;
}

export function animatePieceMoveGsap({
  mesh,
  pieceType,
  moveStyle,
  fromX,
  fromZ,
  toX,
  toZ,
  onLand,
  onCameraShake,
  onTrailDot,
}: PieceMoveAnimParams): void {
  gsap.killTweensOf(mesh.position);
  gsap.killTweensOf(mesh.rotation);
  gsap.killTweensOf(mesh.scale);

  mesh.position.set(fromX, 0, fromZ);
  mesh.scale.set(1, 1, 1);

  const dx = toX - fromX;
  const dz = toZ - fromZ;
  const pitchDir = Math.abs(dz) >= Math.abs(dx) ? (dz > 0 ? 0.16 : -0.16) : 0;
  const rollDir = Math.abs(dx) > Math.abs(dz) ? (dx > 0 ? -0.16 : 0.16) : 0;
  const isHeavy = pieceType === 'r' || pieceType === 'k' || pieceType === 'q';

  if (moveStyle === 'warp_portal' || moveStyle === 'dark_phase') {
    const tl = gsap.timeline();
    tl.to(mesh.scale, { x: 0.04, y: 1.45, z: 0.04, duration: 0.16, ease: 'power2.in' })
      .set(mesh.position, { x: toX, y: 0.18, z: toZ })
      .to(mesh.scale, { x: 1, y: 1, z: 1, duration: 0.22, ease: 'back.out(1.7)' })
      .to(
        mesh.position,
        {
          y: 0,
          duration: 0.14,
          ease: 'power3.out',
          onComplete: () => {
            onLand?.(toX, toZ, false);
          },
        },
        '<'
      );
    return;
  }

  if (moveStyle === 'cavalry_arc' || pieceType === 'n') {
    const startYRot = mesh.rotation.y;
    const tl = gsap.timeline({
      onUpdate: () => {
        if (Math.random() < 0.35) {
          onTrailDot?.(mesh.position.x, mesh.position.y + 0.15, mesh.position.z);
        }
      },
    });
    tl.to(mesh.position, { x: toX, z: toZ, duration: 0.48, ease: 'power2.inOut' }, 0)
      .to(mesh.position, { y: 1.52, duration: 0.24, ease: 'power2.out' }, 0)
      .to(
        mesh.position,
        {
          y: 0,
          duration: 0.24,
          ease: 'power3.in',
          onComplete: () => {
            onCameraShake?.(0.11);
            onLand?.(toX, toZ, true);
          },
        },
        0.24
      )
      .to(mesh.rotation, { y: startYRot + Math.PI * 2, duration: 0.44, ease: 'power2.inOut' }, 0.02)
      .to(mesh.rotation, { x: 0.28, duration: 0.22, yoyo: true, repeat: 1 }, 0);
    return;
  }

  // Standard weighted displacement with pitch & GSAP power3.out landing
  const lift = moveStyle === 'gravity_float' || moveStyle === 'psychic_levitate' ? 0.48 : 0.28;
  const dur = isHeavy ? 0.44 : 0.36;
  const tl = gsap.timeline({
    onUpdate: () => {
      if (Math.random() < 0.28) {
        onTrailDot?.(mesh.position.x, mesh.position.y + 0.12, mesh.position.z);
      }
    },
  });
  tl.to(mesh.position, { x: toX, z: toZ, duration: dur, ease: 'power3.out' }, 0)
    .to(mesh.position, { y: lift, duration: dur * 0.45, ease: 'power2.out' }, 0)
    .to(
      mesh.position,
      {
        y: 0,
        duration: dur * 0.55,
        ease: 'power3.out',
        onComplete: () => {
          if (isHeavy) onCameraShake?.(0.07);
          onLand?.(toX, toZ, isHeavy);
        },
      },
      dur * 0.45
    )
    .to(mesh.rotation, { x: pitchDir, z: rollDir, duration: dur * 0.4, ease: 'power2.out' }, 0)
    .to(mesh.rotation, { x: 0, z: 0, duration: dur * 0.6, ease: 'power3.out' }, dur * 0.4);
}

export function spawnAbility3DVfx(
  scene: THREE.Scene,
  toX: number,
  toZ: number,
  faction: FactionId,
  abilityId: string
): void {
  const colorHex =
    faction === 'future'
      ? '#38bdf8'
      : faction === 'medieval'
      ? '#f59e0b'
      : '#10b981';

  if (abilityId === 'orbital_laser' || abilityId === 'laser_fire' || abilityId === 'prism_refract') {
    const beam = new THREE.Mesh(
      new THREE.CylinderGeometry(0.16, 0.28, 12, 16),
      new THREE.MeshBasicMaterial({
        color: '#38bdf8',
        transparent: true,
        opacity: 0.95,
        blending: THREE.AdditiveBlending,
      })
    );
    beam.position.set(toX, 6, toZ);
    scene.add(beam);
    gsap.to(beam.scale, { x: 0.05, z: 0.05, duration: 0.55, ease: 'power2.in' });
    gsap.to(beam.material, {
      opacity: 0,
      duration: 0.55,
      onComplete: () => {
        scene.remove(beam);
        beam.geometry.dispose();
        (beam.material as THREE.Material).dispose();
      },
    });
  } else if (abilityId === 'singularity_pulse' || abilityId === 'black_hole') {
    const vortex = new THREE.Mesh(
      new THREE.TorusGeometry(0.85, 0.06, 12, 32),
      new THREE.MeshBasicMaterial({
        color: '#818cf8',
        transparent: true,
        opacity: 0.9,
        blending: THREE.AdditiveBlending,
      })
    );
    vortex.rotation.x = Math.PI / 2;
    vortex.position.set(toX, 0.25, toZ);
    scene.add(vortex);
    gsap.to(vortex.scale, { x: 0.12, y: 0.12, duration: 0.35, ease: 'power2.in' });
    gsap.to(vortex.material, {
      opacity: 0,
      duration: 0.45,
      onComplete: () => {
        scene.remove(vortex);
        vortex.geometry.dispose();
        (vortex.material as THREE.Material).dispose();
      },
    });
  } else if (abilityId === 'blessing' || abilityId === 'call_to_arms' || abilityId === 'valkyrie_dive') {
    const pillar = new THREE.Mesh(
      new THREE.CylinderGeometry(0.35, 0.42, 7.5, 16),
      new THREE.MeshBasicMaterial({
        color: '#fbbf24',
        transparent: true,
        opacity: 0.55,
        blending: THREE.AdditiveBlending,
      })
    );
    pillar.position.set(toX, 3.75, toZ);
    scene.add(pillar);
    gsap.to(pillar.scale, { x: 0.1, z: 0.1, duration: 0.65, ease: 'power2.out' });
    gsap.to(pillar.material, {
      opacity: 0,
      duration: 0.65,
      onComplete: () => {
        scene.remove(pillar);
        pillar.geometry.dispose();
        (pillar.material as THREE.Material).dispose();
      },
    });
  } else if (abilityId === 'parasite_mutation' || abilityId === 'mind_control' || abilityId === 'spore_nest') {
    const bioDome = new THREE.Mesh(
      new THREE.SphereGeometry(0.55, 14, 14),
      new THREE.MeshBasicMaterial({
        color: '#10b981',
        wireframe: true,
        transparent: true,
        opacity: 0.8,
        blending: THREE.AdditiveBlending,
      })
    );
    bioDome.position.set(toX, 0.35, toZ);
    scene.add(bioDome);
    gsap.to(bioDome.scale, { x: 2.2, y: 2.2, z: 2.2, duration: 0.5, ease: 'power2.out' });
    gsap.to(bioDome.material, {
      opacity: 0,
      duration: 0.5,
      onComplete: () => {
        scene.remove(bioDome);
        bioDome.geometry.dispose();
        (bioDome.material as THREE.Material).dispose();
      },
    });
  }

  // Volumetric shockwave ring for any active ability
  const ring = new THREE.Mesh(
    new THREE.RingGeometry(0.18, 0.34, 32),
    new THREE.MeshBasicMaterial({
      color: colorHex,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.92,
      blending: THREE.AdditiveBlending,
    })
  );
  ring.rotation.x = -Math.PI / 2;
  ring.position.set(toX, 0.04, toZ);
  scene.add(ring);

  gsap.to(ring.scale, { x: 4.5, y: 4.5, duration: 0.55, ease: 'power2.out' });
  gsap.to(ring.material, {
    opacity: 0,
    duration: 0.55,
    ease: 'power2.out',
    onComplete: () => {
      scene.remove(ring);
      ring.geometry.dispose();
      (ring.material as THREE.Material).dispose();
    },
  });
}

export function getFactionParticleColor(faction: FactionId, color: Color): number {
  if (faction === 'future') return color === 'w' ? 0x38bdf8 : 0x0284c7;
  if (faction === 'medieval') return color === 'w' ? 0xfbbf24 : 0xd97706;
  if (faction === 'alien') return color === 'w' ? 0x10b981 : 0xa855f7;
  return color === 'w' ? 0xe2e8f0 : 0x475569;
}
