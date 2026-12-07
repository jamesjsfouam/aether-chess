import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';
import type { Color, FactionId, PieceType } from '../../engine/types';
import { createDynamic3DPieceGroup, disposeDynamicPieceGroup } from '../three/DynamicPieceLoader';
import { getFinisherSpec } from '../fx/CheckmateFinishersMatrix';

export interface CheckmateCinemaStage3DProps {
  attackerFaction: FactionId;
  attackerPiece: PieceType;
  defenderFaction?: FactionId;
  attackerColor?: Color;
  durationMs?: number;
  onComplete?: () => void;
  className?: string;
}

const FACTION_BEAM_COLORS: Record<FactionId, number> = {
  future: 0x38bdf8,
  medieval: 0xf59e0b,
  alien: 0xa855f7,
  classic: 0xf43f5e,
};

const FACTION_ACCENT_COLORS: Record<FactionId, number> = {
  future: 0x22d3ee,
  medieval: 0xfbbf24,
  alien: 0x10b981,
  classic: 0xe2e8f0,
};

interface ShatterShard {
  mesh: THREE.Mesh;
  vx: number;
  vy: number;
  vz: number;
  vrx: number;
  vry: number;
}

export const CheckmateCinemaStage3D: React.FC<CheckmateCinemaStage3DProps> = ({
  attackerFaction,
  attackerPiece,
  defenderFaction = 'classic',
  attackerColor = 'w',
  durationMs = 3500,
  onComplete,
  className = 'h-full w-full',
}) => {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const onCompleteRef = useRef(onComplete);
  onCompleteRef.current = onComplete;

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const effectiveFaction = attackerFaction === 'classic' ? 'future' : attackerFaction;
    try {
      void getFinisherSpec(effectiveFaction, attackerPiece).playAudio();
    } catch {
      // Ignore audio autoplay blocks
    }

    let renderer: THREE.WebGLRenderer | null = null;
    let raf = 0;
    let completed = false;
    const finish = () => {
      if (completed) return;
      completed = true;
      onCompleteRef.current?.();
    };

    const width = container.clientWidth || window.innerWidth || 1280;
    const height = container.clientHeight || window.innerHeight || 720;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color('#050811');
    scene.fog = new THREE.FogExp2('#050811', 0.018);

    const camera = new THREE.PerspectiveCamera(38, width / height, 0.1, 80);
    camera.position.set(-2.6, 1.45, 4.1);

    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
      renderer.setSize(width, height);
      renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
      renderer.shadowMap.enabled = true;
      renderer.shadowMap.type = THREE.PCFSoftShadowMap;
      renderer.toneMapping = THREE.ACESFilmicToneMapping;
      renderer.toneMappingExposure = 1.12;
      container.innerHTML = '';
      container.appendChild(renderer.domElement);
    } catch {
      const timer = window.setTimeout(finish, durationMs);
      return () => window.clearTimeout(timer);
    }

    // Studio 3-point lighting + cold back Rim Light + frontal Fill Light
    const hemi = new THREE.HemisphereLight(0xe2e8f0, 0x0f172a, 0.9);
    scene.add(hemi);

    const keyLight = new THREE.DirectionalLight(0xfffbeb, 1.85);
    keyLight.position.set(4, 9, 5);
    keyLight.castShadow = true;
    keyLight.shadow.mapSize.set(1024, 1024);
    scene.add(keyLight);

    const backRim = new THREE.DirectionalLight(0xe0f2fe, 1.5);
    backRim.position.set(-2, 5.5, -7.5);
    scene.add(backRim);

    const fillLight = new THREE.DirectionalLight(0xf8fafc, 0.95);
    fillLight.position.set(0, 4.5, 8.5);
    scene.add(fillLight);

    const beamHex = FACTION_BEAM_COLORS[attackerFaction];
    const accentHex = FACTION_ACCENT_COLORS[attackerFaction];

    const factionPoint = new THREE.PointLight(beamHex, 3.8, 12, 1.6);
    factionPoint.position.set(0.6, 2.4, -0.4);
    scene.add(factionPoint);

    // Tactical Arena Board
    const boardGroup = new THREE.Group();
    const frameMesh = new THREE.Mesh(
      new THREE.BoxGeometry(8.7, 0.34, 8.7),
      new THREE.MeshStandardMaterial({
        color: 0x1e3a5f,
        metalness: 0.78,
        roughness: 0.28,
        emissive: 0x0c4a6e,
        emissiveIntensity: 0.28,
      })
    );
    frameMesh.position.y = -0.2;
    frameMesh.receiveShadow = true;
    boardGroup.add(frameMesh);

    const sqGeo = new THREE.BoxGeometry(0.985, 0.06, 0.985);
    const lightSqMat = new THREE.MeshStandardMaterial({
      color: 0xcbd5e1,
      roughness: 0.42,
      metalness: 0.12,
    });
    const darkSqMat = new THREE.MeshStandardMaterial({
      color: 0x1e293b,
      roughness: 0.36,
      metalness: 0.2,
    });
    for (let r = 0; r < 8; r++) {
      for (let c = 0; c < 8; c++) {
        const sq = new THREE.Mesh(sqGeo, (r + c) % 2 === 1 ? darkSqMat : lightSqMat);
        sq.position.set(c - 3.5, -0.03, r - 3.5);
        sq.receiveShadow = true;
        boardGroup.add(sq);
      }
    }
    scene.add(boardGroup);

    // Attacker & Enemy King
    const attackerStart = new THREE.Vector3(-1.1, 0, 1.3);
    const kingTarget = new THREE.Vector3(1.15, 0, -1.15);
    const attackerStrikePos = new THREE.Vector3(0.45, 0, -0.45);

    const attackerMesh = createDynamic3DPieceGroup(
      attackerPiece,
      attackerFaction,
      attackerColor,
      true
    );
    attackerMesh.position.copy(attackerStart);
    attackerMesh.lookAt(kingTarget.x, 0, kingTarget.z);
    scene.add(attackerMesh);

    const defenderColor: Color = attackerColor === 'w' ? 'b' : 'w';
    const kingMesh = createDynamic3DPieceGroup('k', defenderFaction, defenderColor, false);
    kingMesh.position.copy(kingTarget);
    scene.add(kingMesh);

    // Faction Beam & Shockwave Torus
    const beamGeo = new THREE.CylinderGeometry(0.18, 0.42, 11, 20);
    const beamMat = new THREE.MeshBasicMaterial({
      color: beamHex,
      transparent: true,
      opacity: 0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const beamMesh = new THREE.Mesh(beamGeo, beamMat);
    beamMesh.position.set(kingTarget.x, 5.5, kingTarget.z);
    scene.add(beamMesh);

    const ringGeo = new THREE.TorusGeometry(0.45, 0.045, 12, 36);
    const ringMat = new THREE.MeshBasicMaterial({
      color: accentHex,
      transparent: true,
      opacity: 0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const shockRing = new THREE.Mesh(ringGeo, ringMat);
    shockRing.rotation.x = Math.PI / 2;
    shockRing.position.set(kingTarget.x, 0.05, kingTarget.z);
    scene.add(shockRing);

    // 36 King Shatter Shards
    const shardGeo = new THREE.IcosahedronGeometry(0.08, 0);
    const shards: ShatterShard[] = [];
    let shattered = false;

    const spawnKingShatter = () => {
      if (shattered) return;
      shattered = true;
      kingMesh.visible = false;
      for (let i = 0; i < 36; i++) {
        const sMat = new THREE.MeshStandardMaterial({
          color: defenderColor === 'b' ? 0x0b1120 : 0xf1f5f9,
          emissive: i % 3 === 0 ? beamHex : accentHex,
          emissiveIntensity: i % 3 === 0 ? 1.4 : 0.55,
          metalness: 0.72,
          roughness: 0.22,
        });
        const m = new THREE.Mesh(shardGeo, sMat);
        const angle = (i / 36) * Math.PI * 2 + Math.random() * 0.35;
        const speed = 0.045 + Math.random() * 0.085;
        m.position.set(
          kingTarget.x + (Math.random() - 0.5) * 0.22,
          0.25 + Math.random() * 0.85,
          kingTarget.z + (Math.random() - 0.5) * 0.22
        );
        scene.add(m);
        shards.push({
          mesh: m,
          vx: Math.cos(angle) * speed,
          vy: 0.055 + Math.random() * 0.11,
          vz: Math.sin(angle) * speed,
          vrx: (Math.random() - 0.5) * 0.22,
          vry: (Math.random() - 0.5) * 0.22,
        });
      }
    };

    const onResize = () => {
      if (!container || !renderer) return;
      const w = container.clientWidth || window.innerWidth;
      const h = container.clientHeight || window.innerHeight;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener('resize', onResize);

    const startTime = performance.now();
    let prevTime = startTime;

    const animate = (now: number) => {
      const elapsed = now - startTime;
      const rawDt = Math.min(0.05, (now - prevTime) / 1000);
      prevTime = now;

      const tNorm = Math.min(1, elapsed / durationMs);
      // Bullet-time 0.35x slow-motion during impact window (1.25s - 2.55s)
      const inSlowMo = elapsed >= 1250 && elapsed <= 2550;
      const timeScale = inSlowMo ? 0.35 : 1.0;

      // Phase 1 (0 -> 1.25s): Attacker charges toward Enemy King
      if (elapsed < 1250) {
        const p = elapsed / 1250;
        const ease = 1 - Math.pow(1 - p, 3);
        attackerMesh.position.lerpVectors(attackerStart, attackerStrikePos, ease);
        attackerMesh.position.y = Math.sin(p * Math.PI) * (attackerPiece === 'n' ? 1.15 : 0.32);
      } else {
        attackerMesh.position.copy(attackerStrikePos);
        attackerMesh.position.y = 0;
      }

      // Phase 2 (1.25s -> 2.55s): Faction Beam & Enemy King Fragmentation at 0.35x speed
      if (elapsed >= 1250) {
        const p2 = Math.min(1, (elapsed - 1250) / 1300);
        if (elapsed >= 1350) {
          spawnKingShatter();
        }
        beamMat.opacity = p2 < 0.7 ? 0.92 * Math.sin((p2 / 0.7) * Math.PI) : 0;
        const beamRadius = Math.max(0.15, 1.35 * (1 - p2 * 0.7));
        beamMesh.scale.set(beamRadius, 1, beamRadius);

        ringMat.opacity = Math.max(0, 0.95 * (1 - p2));
        const ringScale = 1 + p2 * 5.2;
        shockRing.scale.set(ringScale, ringScale, 1);
        factionPoint.intensity = 3.8 + Math.sin(p2 * Math.PI) * 5.0;
      }

      // Update Shatter Shards in 0.35x bullet-time
      for (const s of shards) {
        const step = rawDt * 60 * timeScale;
        s.mesh.position.x += s.vx * step;
        s.mesh.position.y += s.vy * step;
        s.mesh.position.z += s.vz * step;
        s.vy -= 0.0042 * step;
        if (s.mesh.position.y < 0.04) {
          s.mesh.position.y = 0.04;
          s.vy *= -0.38;
        }
        s.mesh.rotation.x += s.vrx * step;
        s.mesh.rotation.y += s.vry * step;
      }

      // Dramatic Orbital Camera Sweep
      const orbitAngle = -0.65 + tNorm * 1.45;
      const camRadius = 3.95 - Math.sin(tNorm * Math.PI) * 0.65;
      const camHeight = 1.45 + Math.sin(tNorm * Math.PI) * 0.85;
      camera.position.set(
        kingTarget.x * 0.45 + Math.sin(orbitAngle) * camRadius,
        camHeight,
        kingTarget.z * 0.45 + Math.cos(orbitAngle) * camRadius
      );
      camera.lookAt(kingTarget.x * 0.6, 0.55, kingTarget.z * 0.6);

      renderer?.render(scene, camera);

      if (elapsed >= durationMs) {
        finish();
        return;
      }
      raf = requestAnimationFrame(animate);
    };

    raf = requestAnimationFrame(animate);

    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', onResize);
      disposeDynamicPieceGroup(attackerMesh);
      disposeDynamicPieceGroup(kingMesh);
      frameMesh.geometry.dispose();
      (frameMesh.material as THREE.Material).dispose();
      sqGeo.dispose();
      lightSqMat.dispose();
      darkSqMat.dispose();
      beamGeo.dispose();
      beamMat.dispose();
      ringGeo.dispose();
      ringMat.dispose();
      shardGeo.dispose();
      for (const s of shards) {
        (s.mesh.material as THREE.Material).dispose();
      }
      renderer?.dispose();
      renderer?.forceContextLoss();
      renderer?.domElement.remove();
    };
  }, [attackerFaction, attackerPiece, defenderFaction, attackerColor, durationMs]);

  return <div ref={mountRef} className={className} />;
};
