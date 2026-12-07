import * as THREE from 'three';
import { sharedGeometry } from './disposeResources';
import type { Piece } from '../../engine/types';

const sharedHexGeo = new THREE.IcosahedronGeometry(0.36, 1);
const sharedStatusGeo = new THREE.RingGeometry(0.36, 0.43, 28);

sharedGeometry.add(sharedHexGeo);
sharedGeometry.add(sharedStatusGeo);

export function syncPieceCombatOverlays(
  mesh: THREE.Group,
  piece: Piece,
  elapsedSec: number
): void {
  // 1. Reactive Cooldown Energy Pulse (M576-M588)
  const isReady = Boolean(piece.abilityId) && piece.cooldown === 0;
  const onCooldown = Boolean(piece.abilityId) && piece.cooldown > 0;

  mesh.traverse((child) => {
    const m = child as THREE.Mesh;
    if (!m.isMesh || m.name.startsWith('__')) return;
    const mat = m.material as THREE.MeshStandardMaterial | THREE.MeshPhysicalMaterial | undefined;
    if (!mat || !('emissiveIntensity' in mat) || mat.emissiveIntensity <= 0) return;

    if (mat.userData.baseEmissive === undefined) {
      mat.userData.baseEmissive = mat.emissiveIntensity;
    }
    const base = mat.userData.baseEmissive as number;
    if (isReady) {
      mat.emissiveIntensity = base * (1.0 + 0.35 * Math.sin(elapsedSec * 4.2));
    } else if (onCooldown) {
      mat.emissiveIntensity = base * 0.45;
    } else {
      mat.emissiveIntensity = base;
    }
  });

  // 2. Volumetric 3D Hex Shield Dome (M589-M600)
  const needsShield = (piece.shieldCharges ?? 0) > 0 || (piece.blessedTurns ?? 0) > 0;
  let shieldGroup = mesh.getObjectByName('__hexShield') as THREE.Group | undefined;

  if (needsShield) {
    if (!shieldGroup) {
      shieldGroup = new THREE.Group();
      shieldGroup.name = '__hexShield';

      const shellMat = new THREE.MeshPhysicalMaterial({
        color: (piece.blessedTurns ?? 0) > 0 ? '#fbbf24' : '#38bdf8',
        emissive: (piece.blessedTurns ?? 0) > 0 ? '#f59e0b' : '#0ea5e9',
        emissiveIntensity: 0.25,
        transparent: true,
        opacity: 0.13,
        roughness: 0.15,
        metalness: 0.1,
        depthWrite: false,
      });
      const shell = new THREE.Mesh(sharedHexGeo, shellMat);
      shell.name = '__hexShell';
      shell.position.y = 0.42;
      shell.scale.set(1, 1.05, 1);
      shieldGroup.add(shell);

      const wireMat = new THREE.MeshBasicMaterial({
        color: (piece.blessedTurns ?? 0) > 0 ? '#fde68a' : '#7dd3fc',
        wireframe: true,
        transparent: true,
        opacity: 0.22,
      });
      const wire = new THREE.Mesh(sharedHexGeo, wireMat);
      wire.name = '__hexWire';
      wire.position.y = 0.42;
      wire.scale.set(1, 1.05, 1);
      shieldGroup.add(wire);

      mesh.add(shieldGroup);
    }
    shieldGroup.visible = true;
    shieldGroup.rotation.y = elapsedSec * 0.75;
    const pulse = 1.0 + Math.sin(elapsedSec * 3.5) * 0.04;
    shieldGroup.scale.setScalar(pulse);
  } else if (shieldGroup) {
    shieldGroup.visible = false;
  }

  // 3. Diegetic Base Status Ring (M601-M612)
  const isFrozen = (piece.frozenTurns ?? 0) > 0;
  const isShapeshift = Boolean(piece.shapeshiftActive);
  const showRing = isFrozen || isShapeshift || onCooldown;

  let statusRing = mesh.getObjectByName('__statusRing') as THREE.Mesh | undefined;
  if (showRing) {
    const ringColor = isFrozen ? 0x38bdf8 : isShapeshift ? 0xa855f7 : 0xf59e0b;
    if (!statusRing) {
      statusRing = new THREE.Mesh(
        sharedStatusGeo,
        new THREE.MeshBasicMaterial({
          color: ringColor,
          side: THREE.DoubleSide,
          transparent: true,
          opacity: 0.72,
        })
      );
      statusRing.name = '__statusRing';
      statusRing.rotation.x = -Math.PI / 2;
      statusRing.position.y = 0.03;
      mesh.add(statusRing);
    } else {
      (statusRing.material as THREE.MeshBasicMaterial).color.setHex(ringColor);
    }
    statusRing.visible = true;
  } else if (statusRing) {
    statusRing.visible = false;
  }
}
