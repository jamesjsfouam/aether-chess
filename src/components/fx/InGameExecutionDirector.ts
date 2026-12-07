import gsap from 'gsap';
import * as THREE from 'three';
import type { FactionId, PieceType } from '../../engine/types';
import { globalTurnExecutionLock } from '../../game/turnExecutionLock';
import type { PieceAnimationController } from './PieceAnimationController';
import type { ShardExplosionSystem } from './ShardExplosionSystem';

let restoreTimer: number | null = null;

export function triggerBulletTimeImpact(durationMs = 1100): void {
  try {
    gsap.globalTimeline.timeScale(0.38);
    if (restoreTimer !== null) {
      window.clearTimeout(restoreTimer);
    }
    restoreTimer = window.setTimeout(() => {
      gsap.globalTimeline.timeScale(1.0);
      restoreTimer = null;
    }, durationMs);
  } catch {
    gsap.globalTimeline.timeScale(1.0);
  }
}

export function resetBulletTime(): void {
  if (restoreTimer !== null) {
    window.clearTimeout(restoreTimer);
    restoreTimer = null;
  }
  gsap.globalTimeline.timeScale(1.0);
}

export interface CheckmateDirectorParams {
  scene: THREE.Scene;
  animations: PieceAnimationController;
  shardSystem: ShardExplosionSystem;
  attackerType: PieceType;
  faction: FactionId;
  attackerPos: { x: number; z: number };
  kingPos: { x: number; z: number };
  defeatedKingMesh?: THREE.Group | null;
  onImpact?: () => void;
  onComplete?: () => void;
}

/**
 * 18 Role x Faction Checkmate Finishers + Physical 32-Fragment King Destruction at t=1100ms.
 * Always wrapped in `globalTurnExecutionLock` (`maxDurationMs = 2400`) so control never stalls.
 */
export async function directCheckmateExecution({
  scene,
  animations,
  shardSystem,
  attackerType,
  faction,
  attackerPos,
  kingPos,
  defeatedKingMesh,
  onImpact,
  onComplete,
}: CheckmateDirectorParams): Promise<void> {
  await globalTurnExecutionLock.runGuarded(
    () =>
      new Promise<void>((resolve) => {
        const effFaction: Exclude<FactionId, 'classic'> =
          faction === 'classic' ? 'future' : faction;

        // 1. Differentiated choreography by executing piece role + faction
        switch (attackerType) {
          case 'b':
            animations.ability(
              effFaction === 'alien' ? 'mind_control' : 'orbital_laser',
              effFaction,
              attackerPos,
              kingPos,
              [kingPos]
            );
            break;
          case 'n':
            triggerBulletTimeImpact(1050);
            animations.ability(
              effFaction === 'future' ? 'warp_jump' : 'dragon_breath',
              effFaction,
              attackerPos,
              kingPos,
              [kingPos]
            );
            break;
          case 'r':
            animations.ability(
              effFaction === 'future' ? 'shield_bounce' : 'call_to_arms',
              effFaction,
              attackerPos,
              kingPos,
              [kingPos]
            );
            break;
          case 'q':
            animations.ability(
              effFaction === 'future'
                ? 'singularity_pulse'
                : effFaction === 'medieval'
                ? 'dragon_breath'
                : 'spore_egg_major_hatch',
              effFaction,
              attackerPos,
              kingPos,
              [kingPos]
            );
            break;
          default:
            animations.ability(
              'blessing',
              effFaction,
              attackerPos,
              kingPos,
              [kingPos]
            );
            break;
        }

        // 2. Physical 32-fragment King destruction at t = 1100ms
        window.setTimeout(() => {
          try {
            if (defeatedKingMesh) {
              defeatedKingMesh.visible = false;
            }
            shardSystem.spawnPooledKingDestruction(
              scene,
              kingPos.x,
              kingPos.z,
              effFaction
            );
            onImpact?.();
          } finally {
            resetBulletTime();
            window.setTimeout(() => {
              onComplete?.();
              resolve();
            }, 650);
          }
        }, 1100);
      }),
    () => {
      resetBulletTime();
      onComplete?.();
    }
  );
}
