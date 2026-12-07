import * as THREE from 'three';
import type { Color, FactionId, PieceType } from '../../engine/types';

function makeLathe(points: [number, number][], segments = 24): THREE.LatheGeometry {
  const vecs = points.map(([r, y]) => new THREE.Vector2(Math.max(0.001, r), y));
  return new THREE.LatheGeometry(vecs, segments);
}

function getMaterials(faction: FactionId, color: Color, overpowered: boolean) {
  if (color === 'b') {
    if (faction === 'future') {
      return {
        body: new THREE.MeshStandardMaterial({
          color: 0x0b1120,
          metalness: 0.65,
          roughness: 0.22,
          emissive: 0x0e7490,
          emissiveIntensity: overpowered ? 0.32 : 0.2,
        }),
        accent: new THREE.MeshStandardMaterial({
          color: 0xcbd5e1,
          metalness: 0.85,
          roughness: 0.2,
        }),
        emissive: new THREE.MeshStandardMaterial({
          color: 0xf43f5e,
          emissive: 0xe11d48,
          emissiveIntensity: overpowered ? 1.5 : 1.0,
          roughness: 0.18,
        }),
      };
    }
    if (faction === 'medieval') {
      return {
        body: new THREE.MeshStandardMaterial({
          color: 0x0b1120,
          metalness: 0.65,
          roughness: 0.22,
          emissive: 0x9a3412,
          emissiveIntensity: overpowered ? 0.32 : 0.22,
        }),
        accent: new THREE.MeshStandardMaterial({
          color: 0xd4d4d8,
          metalness: 0.88,
          roughness: 0.22,
        }),
        emissive: new THREE.MeshStandardMaterial({
          color: 0xf59e0b,
          emissive: 0xb45309,
          emissiveIntensity: overpowered ? 1.2 : 0.65,
          metalness: 0.7,
          roughness: 0.25,
        }),
      };
    }
    if (faction === 'alien') {
      return {
        body: new THREE.MeshStandardMaterial({
          color: 0x0b1120,
          metalness: 0.65,
          roughness: 0.22,
          emissive: 0x581c87,
          emissiveIntensity: overpowered ? 0.35 : 0.24,
        }),
        accent: new THREE.MeshStandardMaterial({
          color: 0x94a3b8,
          metalness: 0.7,
          roughness: 0.25,
        }),
        emissive: new THREE.MeshStandardMaterial({
          color: 0xf43f5e,
          emissive: 0xa855f7,
          emissiveIntensity: overpowered ? 1.4 : 0.9,
          roughness: 0.18,
        }),
      };
    }
    return {
      body: new THREE.MeshStandardMaterial({
        color: 0x0b1120,
        metalness: 0.65,
        roughness: 0.22,
        emissive: 0x1e293b,
        emissiveIntensity: 0.2,
      }),
      accent: new THREE.MeshStandardMaterial({
        color: 0x334155,
        metalness: 0.28,
        roughness: 0.28,
      }),
      emissive: new THREE.MeshStandardMaterial({
        color: 0x0b1120,
        emissive: 0x000000,
        emissiveIntensity: 0,
        roughness: 0.22,
      }),
    };
  }

  // White Army (luminous high-albedo ivory/titanium)
  if (faction === 'classic') {
    return {
      body: new THREE.MeshStandardMaterial({
        color: 0xf8fafc,
        metalness: 0.24,
        roughness: 0.28,
      }),
      accent: new THREE.MeshStandardMaterial({
        color: 0xcbd5e1,
        metalness: 0.22,
        roughness: 0.28,
      }),
      emissive: new THREE.MeshStandardMaterial({
        color: 0xf8fafc,
        emissive: 0x000000,
        emissiveIntensity: 0,
        roughness: 0.28,
      }),
    };
  }

  if (faction === 'future') {
    return {
      body: new THREE.MeshStandardMaterial({
        color: 0xf1f5f9,
        metalness: 0.35,
        roughness: 0.28,
      }),
      accent: new THREE.MeshStandardMaterial({
        color: 0x1e293b,
        metalness: 0.85,
        roughness: 0.28,
      }),
      emissive: new THREE.MeshStandardMaterial({
        color: 0x38bdf8,
        emissive: overpowered ? 0xf59e0b : 0x06b6d4,
        emissiveIntensity: 1.4,
        roughness: 0.15,
      }),
    };
  }

  if (faction === 'medieval') {
    return {
      body: new THREE.MeshStandardMaterial({
        color: 0xf5efe6,
        metalness: 0.35,
        roughness: 0.28,
      }),
      accent: new THREE.MeshStandardMaterial({
        color: 0xd97706,
        metalness: 0.88,
        roughness: 0.24,
      }),
      emissive: new THREE.MeshStandardMaterial({
        color: 0xfbbf24,
        emissive: 0xb45309,
        emissiveIntensity: overpowered ? 1.1 : 0.4,
        metalness: 0.7,
        roughness: 0.25,
      }),
    };
  }

  // Alien White: luminous bio-pearl titanium with emerald bioluminescence
  return {
    body: new THREE.MeshStandardMaterial({
      color: 0xeefaf6,
      metalness: 0.35,
      roughness: 0.26,
    }),
    accent: new THREE.MeshStandardMaterial({
      color: 0x0f172a,
      metalness: 0.55,
      roughness: 0.3,
    }),
    emissive: new THREE.MeshStandardMaterial({
      color: 0x34d399,
      emissive: overpowered ? 0xc084fc : 0x10b981,
      emissiveIntensity: 1.35,
      roughness: 0.18,
    }),
  };
}

export function create3DPieceGroup(
  type: PieceType,
  faction: FactionId,
  color: Color,
  overpowered = false
): THREE.Group {
  const group = new THREE.Group();
  const mats = getMaterials(faction, color, overpowered);

  const addMesh = (geo: THREE.BufferGeometry, mat: THREE.Material, y = 0, x = 0, z = 0) => {
    const m = new THREE.Mesh(geo, mat);
    m.position.set(x, y, z);
    m.castShadow = true;
    m.receiveShadow = true;
    group.add(m);
    return m;
  };

  if (type === 'p') {
    const body = makeLathe([
      [0.32, 0],
      [0.32, 0.08],
      [0.26, 0.14],
      [0.14, 0.42],
      [0.2, 0.48],
      [0.11, 0.54],
      [0.18, 0.68],
      [0.13, 0.8],
      [0.01, 0.84],
    ]);
    addMesh(body, mats.body);
  } else if (type === 'r') {
    const body = makeLathe([
      [0.35, 0],
      [0.35, 0.09],
      [0.28, 0.16],
      [0.2, 0.56],
      [0.27, 0.68],
      [0.27, 0.86],
      [0.19, 0.86],
      [0.19, 0.78],
      [0.01, 0.78],
    ]);
    addMesh(body, mats.body);
    // Battlements
    for (let i = 0; i < 6; i++) {
      const ang = (i * Math.PI * 2) / 6;
      addMesh(
        new THREE.BoxGeometry(0.11, 0.12, 0.1),
        mats.accent,
        0.9,
        Math.cos(ang) * 0.22,
        Math.sin(ang) * 0.22
      );
    }
  } else if (type === 'b') {
    const body = makeLathe([
      [0.34, 0],
      [0.34, 0.09],
      [0.26, 0.15],
      [0.14, 0.52],
      [0.22, 0.62],
      [0.18, 0.82],
      [0.08, 0.98],
      [0.01, 1.03],
    ]);
    addMesh(body, mats.body);
    addMesh(new THREE.SphereGeometry(0.075, 16, 12), mats.emissive, 1.08);
  } else if (type === 'n') {
    const base = makeLathe([
      [0.35, 0],
      [0.35, 0.09],
      [0.27, 0.16],
      [0.22, 0.28],
      [0.01, 0.3],
    ]);
    addMesh(base, mats.body);
    const neck = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.46, 0.32), mats.body);
    neck.position.set(0, 0.52, 0.03);
    neck.rotation.x = -0.25;
    neck.castShadow = true;
    group.add(neck);
    const snout = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.22, 0.34), mats.body);
    snout.position.set(0, 0.74, -0.1);
    snout.rotation.x = 0.28;
    snout.castShadow = true;
    group.add(snout);
    // Ears
    addMesh(new THREE.ConeGeometry(0.06, 0.16, 8), mats.accent, 0.92, -0.07, 0.06);
    addMesh(new THREE.ConeGeometry(0.06, 0.16, 8), mats.accent, 0.92, 0.07, 0.06);
  } else if (type === 'q') {
    const body = makeLathe([
      [0.37, 0],
      [0.37, 0.1],
      [0.28, 0.18],
      [0.15, 0.66],
      [0.24, 0.78],
      [0.17, 0.94],
      [0.25, 1.08],
      [0.01, 1.02],
    ]);
    addMesh(body, mats.body);
    for (let i = 0; i < 6; i++) {
      const ang = (i * Math.PI * 2) / 6;
      addMesh(
        new THREE.SphereGeometry(0.05, 10, 10),
        mats.accent,
        1.1,
        Math.cos(ang) * 0.22,
        Math.sin(ang) * 0.22
      );
    }
    addMesh(new THREE.SphereGeometry(0.07, 14, 12), mats.emissive, 1.15);
  } else {
    // King
    const body = makeLathe([
      [0.38, 0],
      [0.38, 0.1],
      [0.29, 0.18],
      [0.16, 0.7],
      [0.25, 0.84],
      [0.22, 1.06],
      [0.01, 1.1],
    ]);
    addMesh(body, mats.body);
    // Royal Cross
    addMesh(new THREE.BoxGeometry(0.08, 0.26, 0.08), mats.accent, 1.24);
    addMesh(new THREE.BoxGeometry(0.22, 0.08, 0.08), mats.accent, 1.27);
  }

  // Faction-specific sculptural accents
  if (faction !== 'classic') {
    if (faction === 'future') {
      // Glowing cyan/gold energy collar & visor
      const ring = addMesh(new THREE.TorusGeometry(0.21, 0.025, 8, 24), mats.emissive, 0.48);
      ring.rotation.x = Math.PI / 2;
      if (type === 'p' || type === 'n' || type === 'k') {
        addMesh(new THREE.BoxGeometry(0.2, 0.06, 0.14), mats.emissive, type === 'p' ? 0.68 : 0.78, 0, -0.14);
      }
    } else if (faction === 'medieval') {
      // Metallic gold collar & heraldic shield plate
      const collar = addMesh(new THREE.TorusGeometry(0.22, 0.028, 8, 20), mats.accent, 0.42);
      collar.rotation.x = Math.PI / 2;
      addMesh(new THREE.BoxGeometry(0.18, 0.22, 0.04), mats.accent, 0.42, 0, -0.18);
    } else if (faction === 'alien') {
      // Bioluminescent core & curved dorsal spines
      addMesh(new THREE.OctahedronGeometry(0.09, 0), mats.emissive, 0.56, 0, -0.15);
      addMesh(new THREE.ConeGeometry(0.05, 0.22, 6), mats.emissive, 0.72, 0, 0.17).rotation.x = 0.6;
    }
  }

  // Diegetic pedestal ring at y = 0.02 for instant White vs Black identification
  const ringColor = color === 'w' ? 0xf8fafc : faction === 'medieval' ? 0xf59e0b : 0xef4444;
  const ringMesh = new THREE.Mesh(
    new THREE.TorusGeometry(0.32, 0.022, 10, 32),
    new THREE.MeshStandardMaterial({
      color: ringColor,
      emissive: ringColor,
      emissiveIntensity: color === 'w' ? 0.55 : 0.85,
      roughness: 0.22,
      metalness: color === 'w' ? 0.2 : 0.3,
    })
  );
  ringMesh.name = '__pedestalRing';
  ringMesh.rotation.x = Math.PI / 2;
  ringMesh.position.y = 0.02;
  group.add(ringMesh);

  return group;
}
