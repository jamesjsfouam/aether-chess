import fs from 'node:fs';
import path from 'node:path';
import * as THREE from 'three';
import { Document, NodeIO } from '@gltf-transform/core';
import {
  KHRMaterialsClearcoat,
  KHRMaterialsEmissiveStrength,
  KHRMaterialsIridescence,
  KHRONOS_EXTENSIONS,
} from '@gltf-transform/extensions';
import { prune } from '@gltf-transform/functions';

const BASE_DIR = path.resolve('public/assets/models/base');
const OUT_DIR = path.resolve('public/assets/models');

const io = new NodeIO().registerExtensions(KHRONOS_EXTENSIONS);

function hexToRgba(hex, a = 1) {
  const c = new THREE.Color(hex);
  return [c.r, c.g, c.b, a];
}

function hexToRgb(hex) {
  const c = new THREE.Color(hex);
  return [c.r, c.g, c.b];
}

function computeCylindricalUvs(posArr) {
  const count = posArr.length / 3;
  const uvs = new Float32Array(count * 2);
  for (let i = 0; i < count; i++) {
    const x = posArr[i * 3];
    const y = posArr[i * 3 + 1];
    const z = posArr[i * 3 + 2];
    const u = Math.atan2(z, x) / (Math.PI * 2) + 0.5;
    const v = y;
    uvs[i * 2] = u;
    uvs[i * 2 + 1] = v;
  }
  return uvs;
}

function threeGeoToPrimitive(doc, buffer, geo, material) {
  const nonIndexed = geo.index ? geo.toNonIndexed() : geo;
  nonIndexed.computeVertexNormals();
  const posAttr = nonIndexed.getAttribute('position');
  const normAttr = nonIndexed.getAttribute('normal');
  const posArr = new Float32Array(posAttr.array);
  const uvArr = computeCylindricalUvs(posArr);

  const posAcc = doc.createAccessor().setType('VEC3').setArray(posArr).setBuffer(buffer);
  const normAcc = doc
    .createAccessor()
    .setType('VEC3')
    .setArray(new Float32Array(normAttr.array))
    .setBuffer(buffer);
  const uvAcc = doc.createAccessor().setType('VEC2').setArray(uvArr).setBuffer(buffer);

  return doc
    .createPrimitive()
    .setAttribute('POSITION', posAcc)
    .setAttribute('NORMAL', normAcc)
    .setAttribute('TEXCOORD_0', uvAcc)
    .setMaterial(material);
}

function addPart(doc, buffer, mesh, geo, mat, [x, y, z], [rx, ry, rz] = [0, 0, 0]) {
  const g = geo.clone();
  if (rx || ry || rz) {
    g.rotateX(rx);
    g.rotateY(ry);
    g.rotateZ(rz);
  }
  g.translate(x, y, z);
  mesh.addPrimitive(threeGeoToPrimitive(doc, buffer, g, mat));
}

function buildFactionMaterials(doc, faction) {
  const emissiveExt = doc.createExtension(KHRMaterialsEmissiveStrength);
  const clearcoatExt = doc.createExtension(KHRMaterialsClearcoat);
  const iridExt = doc.createExtension(KHRMaterialsIridescence);

  if (faction === 'classic') {
    const primary = doc
      .createMaterial('classic_staunton')
      .setBaseColorFactor(hexToRgba('#181c24'))
      .setMetallicFactor(0.18)
      .setRoughnessFactor(0.26)
      .setExtension(
        'KHR_materials_clearcoat',
        clearcoatExt.createClearcoat().setClearcoatFactor(0.72).setClearcoatRoughnessFactor(0.16)
      );
    return { primary };
  }

  if (faction === 'future') {
    const primary = doc
      .createMaterial('future_titanium')
      .setBaseColorFactor(hexToRgba('#e2e8f0'))
      .setMetallicFactor(0.78)
      .setRoughnessFactor(0.24);
    const secondary = doc
      .createMaterial('future_carbon')
      .setBaseColorFactor(hexToRgba('#111827'))
      .setMetallicFactor(0.32)
      .setRoughnessFactor(0.48);
    const glow = doc
      .createMaterial('future_cyan_glow')
      .setBaseColorFactor(hexToRgba('#00e5ff'))
      .setMetallicFactor(0.2)
      .setRoughnessFactor(0.14)
      .setEmissiveFactor(hexToRgb('#00e5ff'))
      .setExtension(
        'KHR_materials_emissive_strength',
        emissiveExt.createEmissiveStrength().setEmissiveStrength(2.4)
      );
    const gold = doc
      .createMaterial('future_gold_trim')
      .setBaseColorFactor(hexToRgba('#fbbf24'))
      .setMetallicFactor(0.92)
      .setRoughnessFactor(0.18)
      .setEmissiveFactor(hexToRgb('#f59e0b'))
      .setExtension(
        'KHR_materials_emissive_strength',
        emissiveExt.createEmissiveStrength().setEmissiveStrength(1.2)
      );
    return { primary, secondary, glow, gold };
  }

  if (faction === 'medieval') {
    const primary = doc
      .createMaterial('medieval_forged_steel')
      .setBaseColorFactor(hexToRgba('#27303f'))
      .setMetallicFactor(0.92)
      .setRoughnessFactor(0.3);
    const secondary = doc
      .createMaterial('medieval_polished_gold')
      .setBaseColorFactor(hexToRgba('#f59e0b'))
      .setMetallicFactor(0.98)
      .setRoughnessFactor(0.16);
    const glow = doc
      .createMaterial('medieval_amber_gem')
      .setBaseColorFactor(hexToRgba('#fbbf24'))
      .setMetallicFactor(0.65)
      .setRoughnessFactor(0.15)
      .setEmissiveFactor(hexToRgb('#f59e0b'))
      .setExtension(
        'KHR_materials_emissive_strength',
        emissiveExt.createEmissiveStrength().setEmissiveStrength(2.0)
      );
    return { primary, secondary, glow };
  }

  // Alien: Glossy obsidian chitin + iridescence + emerald & violet bio-plasma
  const primary = doc
    .createMaterial('alien_obsidian_chitin')
    .setBaseColorFactor(hexToRgba('#070a10'))
    .setMetallicFactor(0.25)
    .setRoughnessFactor(0.14)
    .setExtension(
      'KHR_materials_clearcoat',
      clearcoatExt.createClearcoat().setClearcoatFactor(1.0).setClearcoatRoughnessFactor(0.08)
    )
    .setExtension(
      'KHR_materials_iridescence',
      iridExt.createIridescence().setIridescenceFactor(0.65).setIridescenceIOR(1.4)
    );
  const secondary = doc
    .createMaterial('alien_emerald_bio')
    .setBaseColorFactor(hexToRgba('#00ff88'))
    .setMetallicFactor(0.15)
    .setRoughnessFactor(0.16)
    .setEmissiveFactor(hexToRgb('#00ff88'))
    .setExtension(
      'KHR_materials_emissive_strength',
      emissiveExt.createEmissiveStrength().setEmissiveStrength(2.5)
    );
  const glow = doc
    .createMaterial('alien_violet_psi')
    .setBaseColorFactor(hexToRgba('#a855f7'))
    .setMetallicFactor(0.15)
    .setRoughnessFactor(0.16)
    .setEmissiveFactor(hexToRgb('#a855f7'))
    .setExtension(
      'KHR_materials_emissive_strength',
      emissiveExt.createEmissiveStrength().setEmissiveStrength(2.5)
    );
  return { primary, secondary, glow };
}

function normalizeBasePiecePositions(piece, posArr) {
  if (piece !== 'pawn') return;
  let minY = Infinity;
  let maxY = -Infinity;
  for (let i = 0; i < posArr.length; i += 3) {
    let x = posArr[i];
    let y = posArr[i + 1];
    let z = posArr[i + 2];
    if (y < 0.67) {
      x += 0.129602;
      z -= 0.129602;
    } else {
      x -= 0.254439;
      y -= 0.1265;
      z += 0.254439;
    }
    posArr[i] = x;
    posArr[i + 1] = y;
    posArr[i + 2] = z;
    if (y < minY) minY = y;
    if (y > maxY) maxY = y;
  }
  const spanY = Math.max(0.0001, maxY - minY);
  for (let i = 0; i < posArr.length; i += 3) {
    posArr[i + 1] = (posArr[i + 1] - minY) / spanY;
  }
}

/**
 * Physically embeds or anchors every accessory directly into the main Staunton silhouette
 * (ZERO disconnected floating spheres/cones/rings).
 */
function attachAnchoredDetails(doc, buffer, mesh, faction, piece, mats) {
  if (faction === 'classic') return;

  if (faction === 'future') {
    const { secondary, glow, gold } = mats;
    if (piece === 'pawn') {
      // Embedded collar ring + 12 chrono notches + recessed chest chevrons
      addPart(doc, buffer, mesh, new THREE.CylinderGeometry(0.17, 0.19, 0.055, 24), secondary, [0, 0.54, 0]);
      for (let i = 0; i < 12; i++) {
        const a = (i / 12) * Math.PI * 2;
        addPart(doc, buffer, mesh, new THREE.BoxGeometry(0.028, 0.032, 0.04), glow, [Math.cos(a) * 0.175, 0.54, Math.sin(a) * 0.175], [0, -a, 0]);
      }
      addPart(doc, buffer, mesh, new THREE.BoxGeometry(0.095, 0.025, 0.04), glow, [-0.035, 0.39, 0.145], [0, 0, 0.55]);
      addPart(doc, buffer, mesh, new THREE.BoxGeometry(0.095, 0.025, 0.04), glow, [0.035, 0.39, 0.145], [0, 0, -0.55]);
    } else if (piece === 'knight') {
      // Angular titanium armor plates + embedded cyan optic visor + anchored neck emitters
      addPart(doc, buffer, mesh, new THREE.BoxGeometry(0.19, 0.16, 0.12), secondary, [0, 0.66, 0.07]);
      addPart(doc, buffer, mesh, new THREE.BoxGeometry(0.21, 0.04, 0.13), glow, [0, 0.74, 0.14]);
      addPart(doc, buffer, mesh, new THREE.CylinderGeometry(0.04, 0.045, 0.19, 14), glow, [0, 0.50, 0.02], [0, 0, Math.PI / 2]);
    } else if (piece === 'bishop') {
      // Anchored carbon socket + embedded prism + focal tip
      addPart(doc, buffer, mesh, new THREE.CylinderGeometry(0.09, 0.12, 0.08, 16), secondary, [0, 0.83, 0]);
      addPart(doc, buffer, mesh, new THREE.OctahedronGeometry(0.08, 0), glow, [0, 0.89, 0]);
    } else if (piece === 'rook') {
      // 4 hydraulic armored fins anchored to upper battlements + central plasma core
      for (let i = 0; i < 4; i++) {
        const a = (i / 4) * Math.PI * 2 + Math.PI / 4;
        addPart(doc, buffer, mesh, new THREE.BoxGeometry(0.11, 0.22, 0.07), secondary, [Math.cos(a) * 0.19, 0.82, Math.sin(a) * 0.19], [0, -a, 0]);
      }
      addPart(doc, buffer, mesh, new THREE.CylinderGeometry(0.11, 0.11, 0.12, 16), glow, [0, 0.86, 0]);
    } else if (piece === 'queen') {
      // Anchored dark core at crown + tilted orbital ring connected via lateral struts
      addPart(doc, buffer, mesh, new THREE.SphereGeometry(0.085, 16, 14), secondary, [0, 0.88, 0]);
      addPart(doc, buffer, mesh, new THREE.CylinderGeometry(0.02, 0.02, 0.42, 8), secondary, [0, 0.85, 0], [0, 0, Math.PI / 2]);
      addPart(doc, buffer, mesh, new THREE.TorusGeometry(0.21, 0.018, 10, 32), glow, [0, 0.85, 0], [Math.PI / 2.5, 0.25, 0]);
      addPart(doc, buffer, mesh, new THREE.TorusGeometry(0.17, 0.014, 8, 28), gold, [0, 0.83, 0], [Math.PI / 2, 0, 0]);
    } else if (piece === 'king') {
      // Anchored collar + circuit cross seated firmly in crown + 3 pedestal nodes
      addPart(doc, buffer, mesh, new THREE.CylinderGeometry(0.11, 0.14, 0.06, 16), secondary, [0, 0.84, 0]);
      addPart(doc, buffer, mesh, new THREE.BoxGeometry(0.045, 0.15, 0.045), glow, [0, 0.91, 0]);
      addPart(doc, buffer, mesh, new THREE.BoxGeometry(0.15, 0.04, 0.045), glow, [0, 0.93, 0]);
      for (const x of [-0.13, 0, 0.13]) {
        addPart(doc, buffer, mesh, new THREE.BoxGeometry(0.045, 0.045, 0.06), glow, [x, 0.07, 0.25]);
      }
    }
    return;
  }

  if (faction === 'medieval') {
    const { secondary, glow } = mats;
    if (piece === 'pawn') {
      // Embedded gold collar + anchored kite shield + spear finial seated in top
      addPart(doc, buffer, mesh, new THREE.CylinderGeometry(0.17, 0.18, 0.045, 24), secondary, [0, 0.54, 0]);
      addPart(doc, buffer, mesh, new THREE.BoxGeometry(0.18, 0.22, 0.06), secondary, [0, 0.34, 0.15]);
      addPart(doc, buffer, mesh, new THREE.ConeGeometry(0.06, 0.14, 4), secondary, [0, 0.88, 0]);
    } else if (piece === 'knight') {
      // Gold chamfron seated onto snout + armored mane plates along back of neck
      addPart(doc, buffer, mesh, new THREE.ConeGeometry(0.08, 0.26, 4), secondary, [0, 0.72, 0.16], [Math.PI / 3.2, 0, 0]);
      for (let i = 0; i < 4; i++) {
        addPart(doc, buffer, mesh, new THREE.BoxGeometry(0.065, 0.1, 0.12), secondary, [0, 0.82 - i * 0.11, -0.11 - i * 0.015]);
      }
    } else if (piece === 'bishop') {
      // Embedded 4-point solar cross + central amber gem
      addPart(doc, buffer, mesh, new THREE.BoxGeometry(0.042, 0.16, 0.045), secondary, [0, 0.89, 0]);
      addPart(doc, buffer, mesh, new THREE.BoxGeometry(0.15, 0.042, 0.045), secondary, [0, 0.90, 0]);
      addPart(doc, buffer, mesh, new THREE.OctahedronGeometry(0.042, 0), glow, [0, 0.90, 0.025]);
    } else if (piece === 'rook') {
      // Gold base collar + crenellation rivets + raised hexagonal gold shield embedded in shaft
      addPart(doc, buffer, mesh, new THREE.CylinderGeometry(0.24, 0.25, 0.05, 24), secondary, [0, 0.16, 0]);
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2;
        addPart(doc, buffer, mesh, new THREE.SphereGeometry(0.026, 8, 8), secondary, [Math.cos(a) * 0.20, 0.88, Math.sin(a) * 0.20]);
      }
      addPart(doc, buffer, mesh, new THREE.CylinderGeometry(0.16, 0.16, 0.07, 6), secondary, [0, 0.45, 0.15], [Math.PI / 2, 0, 0]);
    } else if (piece === 'queen') {
      // Vertical gold sword engraving + anchored winged tiara spikes on crown
      addPart(doc, buffer, mesh, new THREE.BoxGeometry(0.036, 0.34, 0.06), secondary, [0, 0.45, 0.14]);
      addPart(doc, buffer, mesh, new THREE.CylinderGeometry(0.14, 0.16, 0.05, 24), secondary, [0, 0.86, 0]);
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2;
        addPart(doc, buffer, mesh, new THREE.ConeGeometry(0.035, 0.14, 4), secondary, [Math.cos(a) * 0.13, 0.93, Math.sin(a) * 0.13]);
      }
    } else if (piece === 'king') {
      // Double runic gold base rings + anchored imperial crown collar + cross with amber gem
      addPart(doc, buffer, mesh, new THREE.TorusGeometry(0.24, 0.02, 8, 28), secondary, [0, 0.08, 0], [Math.PI / 2, 0, 0]);
      addPart(doc, buffer, mesh, new THREE.TorusGeometry(0.20, 0.018, 8, 28), secondary, [0, 0.15, 0], [Math.PI / 2, 0, 0]);
      addPart(doc, buffer, mesh, new THREE.CylinderGeometry(0.11, 0.13, 0.055, 20), secondary, [0, 0.85, 0]);
      addPart(doc, buffer, mesh, new THREE.BoxGeometry(0.042, 0.15, 0.042), secondary, [0, 0.92, 0]);
      addPart(doc, buffer, mesh, new THREE.BoxGeometry(0.14, 0.04, 0.042), secondary, [0, 0.94, 0]);
      addPart(doc, buffer, mesh, new THREE.OctahedronGeometry(0.045, 0), glow, [0, 0.94, 0.025]);
    }
    return;
  }

  // Alien: Embedded bio-vesicles, dorsal crests, organic ribs & dual core
  const { secondary, glow } = mats;
  if (piece === 'pawn') {
    // Embedded emerald bio-vesicle fused into chest
    addPart(doc, buffer, mesh, new THREE.SphereGeometry(0.085, 14, 12), secondary, [0, 0.44, 0.11]);
    addPart(doc, buffer, mesh, new THREE.TorusGeometry(0.16, 0.02, 8, 24), glow, [0, 0.54, 0], [Math.PI / 2, 0, 0]);
  } else if (piece === 'knight') {
    // 6 bioluminescent dorsal nodes embedded along spine
    for (let i = 0; i < 6; i++) {
      const m = i % 2 === 0 ? secondary : glow;
      addPart(doc, buffer, mesh, new THREE.SphereGeometry(0.036, 10, 8), m, [0, 0.82 - i * 0.085, -0.09 - i * 0.014]);
    }
  } else if (piece === 'bishop') {
    // Organic rib cage anchored into mitre base enclosing central violet crystal
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2;
      addPart(doc, buffer, mesh, new THREE.BoxGeometry(0.032, 0.18, 0.032), secondary, [Math.cos(a) * 0.085, 0.93, Math.sin(a) * 0.085]);
    }
    addPart(doc, buffer, mesh, new THREE.OctahedronGeometry(0.068, 0), glow, [0, 0.95, 0]);
  } else if (piece === 'rook') {
    // 4 thick chitin ribs anchored from base to upper vents
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2;
      addPart(doc, buffer, mesh, new THREE.BoxGeometry(0.055, 0.66, 0.065), secondary, [Math.cos(a) * 0.185, 0.46, Math.sin(a) * 0.185]);
      addPart(doc, buffer, mesh, new THREE.SphereGeometry(0.04, 10, 8), secondary, [Math.cos(a) * 0.175, 0.85, Math.sin(a) * 0.175]);
    }
  } else if (piece === 'queen') {
    // Curved crown spines + neck core + embedded shoulder bio-glands (zero floating spheres)
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2;
      addPart(doc, buffer, mesh, new THREE.ConeGeometry(0.03, 0.15, 6), glow, [Math.cos(a) * 0.14, 0.91, Math.sin(a) * 0.14], [Math.sin(a) * 0.25, 0, -Math.cos(a) * 0.25]);
    }
    addPart(doc, buffer, mesh, new THREE.SphereGeometry(0.065, 12, 10), secondary, [0, 0.70, 0.10]);
    addPart(doc, buffer, mesh, new THREE.SphereGeometry(0.048, 10, 8), glow, [0.15, 0.62, 0]);
    addPart(doc, buffer, mesh, new THREE.SphereGeometry(0.048, 10, 8), secondary, [-0.15, 0.62, 0]);
  } else if (piece === 'king') {
    // Embedded body filaments + anchored neural core + intertwined dual rings seated in crown
    addPart(doc, buffer, mesh, new THREE.SphereGeometry(0.075, 12, 10), secondary, [0, 0.84, 0]);
    addPart(doc, buffer, mesh, new THREE.TorusGeometry(0.13, 0.022, 8, 24), glow, [0, 0.85, 0], [Math.PI / 3, 0.4, 0]);
    addPart(doc, buffer, mesh, new THREE.TorusGeometry(0.13, 0.022, 8, 24), secondary, [0, 0.85, 0], [-Math.PI / 3, -0.4, 0]);
    addPart(doc, buffer, mesh, new THREE.BoxGeometry(0.032, 0.56, 0.045), secondary, [0, 0.42, 0.145]);
  }
}

async function run() {
  for (const faction of ['classic', 'future', 'medieval', 'alien']) {
    for (const piece of ['pawn', 'rook', 'knight', 'bishop', 'queen', 'king']) {
      const basePath = path.join(BASE_DIR, `${piece}.glb`);
      const outPath = path.join(OUT_DIR, `${faction}_${piece}.glb`);
      const baseDoc = await io.read(basePath);
      const basePrim = baseDoc.getRoot().listMeshes()[0].listPrimitives()[0];
      const posArr = new Float32Array(basePrim.getAttribute('POSITION').getArray());
      normalizeBasePiecePositions(piece, posArr);
      const normArr = new Float32Array(basePrim.getAttribute('NORMAL').getArray());
      const uvArr = computeCylindricalUvs(posArr);

      const doc = new Document();
      const buffer = doc.createBuffer();
      const mats = buildFactionMaterials(doc, faction);

      const posAcc = doc.createAccessor().setType('VEC3').setArray(posArr).setBuffer(buffer);
      const normAcc = doc.createAccessor().setType('VEC3').setArray(normArr).setBuffer(buffer);
      const uvAcc = doc.createAccessor().setType('VEC2').setArray(uvArr).setBuffer(buffer);
      const prim = doc
        .createPrimitive()
        .setAttribute('POSITION', posAcc)
        .setAttribute('NORMAL', normAcc)
        .setAttribute('TEXCOORD_0', uvAcc)
        .setMaterial(mats.primary);

      const mesh = doc.createMesh(`${faction}_${piece}`).addPrimitive(prim);
      attachAnchoredDetails(doc, buffer, mesh, faction, piece, mats);

      const node = doc.createNode(`${faction}_${piece}`).setMesh(mesh);
      doc.createScene('Scene').addChild(node);
      await doc.transform(prune());
      await io.write(outPath, doc);

      const sz = fs.statSync(outPath).size;
      if (sz < 1000) throw new Error(`Empty GLB: ${outPath}`);
      console.log(`Built anchored PBR ${faction}_${piece}.glb (${sz} bytes)`);
    }
  }
  console.log('BUILD_18_ANCHORED_PBR_PIECES_COMPLETE');
}

run().catch((e) => {
  console.error(e);
  process.exit(1);
});
