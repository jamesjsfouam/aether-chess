import fs from 'node:fs';
import path from 'node:path';
import * as THREE from 'three';
import { Document, NodeIO } from '@gltf-transform/core';
import {
  KHRMaterialsClearcoat,
  KHRMaterialsEmissiveStrength,
  KHRONOS_EXTENSIONS,
} from '@gltf-transform/extensions';
import { prune } from '@gltf-transform/functions';

const BASE_GLB = path.resolve('public/assets/models/base/ABeautifulGame.glb');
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

/**
 * Converts a Three.js BufferGeometry into a glTF-Transform Primitive with POSITION + NORMAL.
 */
function threeGeoToPrimitive(doc, buffer, geo, material) {
  const nonIndexed = geo.index ? geo.toNonIndexed() : geo;
  nonIndexed.computeVertexNormals();
  const posAttr = nonIndexed.getAttribute('position');
  const normAttr = nonIndexed.getAttribute('normal');

  const posArray = new Float32Array(posAttr.array);
  const normArray = new Float32Array(normAttr.array);

  const posAcc = doc.createAccessor().setType('VEC3').setArray(posArray).setBuffer(buffer);
  const normAcc = doc.createAccessor().setType('VEC3').setArray(normArray).setBuffer(buffer);

  return doc
    .createPrimitive()
    .setAttribute('POSITION', posAcc)
    .setAttribute('NORMAL', normAcc)
    .setMaterial(material);
}

/**
 * Extracts raw vertex positions & normals from a glTF-Transform Mesh and normalizes them
 * to base y = 0, centered on XZ, height = 1.0.
 */
function extractNormalizedGeometry(sourceMeshNodes) {
  const allPos = [];
  const allNorm = [];

  for (const node of sourceMeshNodes) {
    const mesh = node.getMesh();
    if (!mesh) continue;
    for (const prim of mesh.listPrimitives()) {
      const posAcc = prim.getAttribute('POSITION');
      if (!posAcc) continue;
      const normAcc = prim.getAttribute('NORMAL');
      const idxAcc = prim.getIndices();

      const count = idxAcc ? idxAcc.getCount() : posAcc.getCount();
      const v = [0, 0, 0];
      const n = [0, 1, 0];
      for (let i = 0; i < count; i++) {
        const vi = idxAcc ? idxAcc.getScalar(i) : i;
        posAcc.getElement(vi, v);
        allPos.push(v[0], v[1], v[2]);
        if (normAcc) {
          normAcc.getElement(vi, n);
          allNorm.push(n[0], n[1], n[2]);
        } else {
          allNorm.push(0, 1, 0);
        }
      }
    }
  }

  let minX = Infinity,
    minY = Infinity,
    minZ = Infinity;
  let maxX = -Infinity,
    maxY = -Infinity,
    maxZ = -Infinity;
  for (let i = 0; i < allPos.length; i += 3) {
    const x = allPos[i],
      y = allPos[i + 1],
      z = allPos[i + 2];
    if (x < minX) minX = x;
    if (y < minY) minY = y;
    if (z < minZ) minZ = z;
    if (x > maxX) maxX = x;
    if (y > maxY) maxY = y;
    if (z > maxZ) maxZ = z;
  }

  const cx = (minX + maxX) / 2;
  const cz = (minZ + maxZ) / 2;
  const height = Math.max(0.0001, maxY - minY);
  const scale = 1.0 / height;

  const normPos = new Float32Array(allPos.length);
  for (let i = 0; i < allPos.length; i += 3) {
    normPos[i] = (allPos[i] - cx) * scale;
    normPos[i + 1] = (allPos[i + 1] - minY) * scale;
    normPos[i + 2] = (allPos[i + 2] - cz) * scale;
  }

  return {
    positions: normPos,
    normals: new Float32Array(allNorm),
  };
}

function addKitbashPart(doc, buffer, mesh, geo, mat, [x, y, z], [rx, ry, rz] = [0, 0, 0]) {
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

  if (faction === 'future') {
    const primary = doc
      .createMaterial('future_titanium')
      .setBaseColorFactor(hexToRgba('#f1f5f9'))
      .setMetallicFactor(0.72)
      .setRoughnessFactor(0.24);
    const accent = doc
      .createMaterial('future_carbon')
      .setBaseColorFactor(hexToRgba('#1e293b'))
      .setMetallicFactor(0.35)
      .setRoughnessFactor(0.55);
    const glow = doc
      .createMaterial('future_cyan_glow')
      .setBaseColorFactor(hexToRgba('#38bdf8'))
      .setMetallicFactor(0.2)
      .setRoughnessFactor(0.15)
      .setEmissiveFactor(hexToRgb('#38bdf8'))
      .setExtension(
        'KHR_materials_emissive_strength',
        emissiveExt.createEmissiveStrength().setEmissiveStrength(2.0)
      );
    return { primary, accent, glow };
  }

  if (faction === 'medieval') {
    const primary = doc
      .createMaterial('medieval_steel')
      .setBaseColorFactor(hexToRgba('#334155'))
      .setMetallicFactor(0.88)
      .setRoughnessFactor(0.28);
    const accent = doc
      .createMaterial('medieval_gold')
      .setBaseColorFactor(hexToRgba('#f59e0b'))
      .setMetallicFactor(0.96)
      .setRoughnessFactor(0.16);
    const glow = doc
      .createMaterial('medieval_amber_glow')
      .setBaseColorFactor(hexToRgba('#fbbf24'))
      .setMetallicFactor(0.7)
      .setRoughnessFactor(0.18)
      .setEmissiveFactor(hexToRgb('#fbbf24'))
      .setExtension(
        'KHR_materials_emissive_strength',
        emissiveExt.createEmissiveStrength().setEmissiveStrength(1.6)
      );
    return { primary, accent, glow };
  }

  // Alien
  const primary = doc
    .createMaterial('alien_chitin')
    .setBaseColorFactor(hexToRgba('#090d14'))
    .setMetallicFactor(0.25)
    .setRoughnessFactor(0.12)
    .setExtension(
      'KHR_materials_clearcoat',
      clearcoatExt.createClearcoat().setClearcoatFactor(1.0).setClearcoatRoughnessFactor(0.08)
    );
  const accent = doc
    .createMaterial('alien_emerald_bio')
    .setBaseColorFactor(hexToRgba('#10b981'))
    .setMetallicFactor(0.2)
    .setRoughnessFactor(0.2)
    .setEmissiveFactor(hexToRgb('#10b981'))
    .setExtension(
      'KHR_materials_emissive_strength',
      emissiveExt.createEmissiveStrength().setEmissiveStrength(1.5)
    );
  const glow = doc
    .createMaterial('alien_violet_psi')
    .setBaseColorFactor(hexToRgba('#a855f7'))
    .setMetallicFactor(0.15)
    .setRoughnessFactor(0.15)
    .setEmissiveFactor(hexToRgb('#a855f7'))
    .setExtension(
      'KHR_materials_emissive_strength',
      emissiveExt.createEmissiveStrength().setEmissiveStrength(1.9)
    );
  return { primary, accent, glow };
}

function attachFactionKitbash(doc, buffer, mesh, faction, piece, mats) {
  const { accent, glow } = mats;

  if (faction === 'future') {
    if (piece === 'pawn') {
      addKitbashPart(doc, buffer, mesh, new THREE.TorusGeometry(0.19, 0.022, 8, 24), glow, [0, 0.56, 0], [Math.PI / 2, 0, 0]);
    } else if (piece === 'knight') {
      addKitbashPart(doc, buffer, mesh, new THREE.BoxGeometry(0.07, 0.12, 0.07), glow, [0.11, 0.58, 0.08]);
      addKitbashPart(doc, buffer, mesh, new THREE.BoxGeometry(0.07, 0.12, 0.07), glow, [-0.11, 0.58, 0.08]);
    } else if (piece === 'bishop') {
      addKitbashPart(doc, buffer, mesh, new THREE.OctahedronGeometry(0.09, 0), glow, [0, 1.07, 0]);
    } else if (piece === 'rook') {
      addKitbashPart(doc, buffer, mesh, new THREE.CylinderGeometry(0.12, 0.12, 0.12, 12), glow, [0, 0.98, 0]);
      addKitbashPart(doc, buffer, mesh, new THREE.BoxGeometry(0.06, 0.44, 0.08), accent, [0.22, 0.42, 0]);
      addKitbashPart(doc, buffer, mesh, new THREE.BoxGeometry(0.06, 0.44, 0.08), accent, [-0.22, 0.42, 0]);
    } else if (piece === 'queen') {
      addKitbashPart(doc, buffer, mesh, new THREE.TorusGeometry(0.24, 0.018, 8, 32), glow, [0, 0.92, 0], [Math.PI / 2.6, 0.35, 0]);
    } else if (piece === 'king') {
      addKitbashPart(doc, buffer, mesh, new THREE.BoxGeometry(0.04, 0.18, 0.04), glow, [0, 1.06, 0]);
      addKitbashPart(doc, buffer, mesh, new THREE.BoxGeometry(0.15, 0.04, 0.04), glow, [0, 1.08, 0]);
    }
    return;
  }

  if (faction === 'medieval') {
    if (piece === 'pawn') {
      addKitbashPart(doc, buffer, mesh, new THREE.BoxGeometry(0.22, 0.26, 0.04), accent, [0, 0.38, 0.19]);
    } else if (piece === 'knight') {
      addKitbashPart(doc, buffer, mesh, new THREE.ConeGeometry(0.07, 0.24, 4), accent, [0, 0.78, 0.2], [Math.PI / 3, 0, 0]);
    } else if (piece === 'bishop') {
      addKitbashPart(doc, buffer, mesh, new THREE.BoxGeometry(0.04, 0.18, 0.04), glow, [0, 1.05, 0]);
      addKitbashPart(doc, buffer, mesh, new THREE.BoxGeometry(0.16, 0.04, 0.04), glow, [0, 1.06, 0]);
    } else if (piece === 'rook') {
      addKitbashPart(doc, buffer, mesh, new THREE.CylinderGeometry(0.2, 0.2, 0.08, 6), accent, [0, 0.45, 0.18], [Math.PI / 2, 0, 0]);
    } else if (piece === 'queen') {
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2;
        addKitbashPart(
          doc,
          buffer,
          mesh,
          new THREE.ConeGeometry(0.032, 0.14, 4),
          accent,
          [Math.cos(a) * 0.14, 0.98, Math.sin(a) * 0.14]
        );
      }
    } else if (piece === 'king') {
      addKitbashPart(doc, buffer, mesh, new THREE.TorusGeometry(0.22, 0.02, 8, 28), accent, [0, 0.85, 0], [Math.PI / 2, 0, 0]);
      addKitbashPart(doc, buffer, mesh, new THREE.OctahedronGeometry(0.065, 0), glow, [0, 1.06, 0]);
    }
    return;
  }

  // Alien
  if (piece === 'pawn') {
    addKitbashPart(doc, buffer, mesh, new THREE.SphereGeometry(0.08, 12, 10), accent, [0, 0.45, 0.14]);
  } else if (piece === 'knight') {
    addKitbashPart(doc, buffer, mesh, new THREE.ConeGeometry(0.04, 0.15, 6), glow, [0, 0.72, -0.15], [-0.5, 0, 0]);
    addKitbashPart(doc, buffer, mesh, new THREE.ConeGeometry(0.035, 0.13, 6), accent, [0, 0.56, -0.17], [-0.6, 0, 0]);
  } else if (piece === 'bishop') {
    addKitbashPart(doc, buffer, mesh, new THREE.OctahedronGeometry(0.08, 0), glow, [0, 1.07, 0]);
  } else if (piece === 'rook') {
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2;
      addKitbashPart(
        doc,
        buffer,
        mesh,
        new THREE.BoxGeometry(0.05, 0.6, 0.06),
        accent,
        [Math.cos(a) * 0.21, 0.45, Math.sin(a) * 0.21]
      );
    }
  } else if (piece === 'queen') {
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2;
      addKitbashPart(
        doc,
        buffer,
        mesh,
        new THREE.SphereGeometry(0.045, 10, 8),
        glow,
        [Math.cos(a) * 0.24, 0.86, Math.sin(a) * 0.24]
      );
    }
  } else if (piece === 'king') {
    addKitbashPart(doc, buffer, mesh, new THREE.TorusGeometry(0.16, 0.022, 8, 24), glow, [0, 0.92, 0], [Math.PI / 3, 0.4, 0]);
    addKitbashPart(doc, buffer, mesh, new THREE.TorusGeometry(0.16, 0.022, 8, 24), accent, [0, 0.92, 0], [-Math.PI / 3, -0.4, 0]);
  }
}

async function run() {
  if (!fs.existsSync(BASE_GLB)) {
    throw new Error(`Missing ${BASE_GLB}`);
  }

  const srcDoc = await io.read(BASE_GLB);
  const allNodes = srcDoc.getRoot().listNodes();

  const pieceNodeMap = {
    pawn: allNodes.filter((n) => n.getName() === 'Pawn_Body_W1' || n.getName() === 'Pawn_Top_W1'),
    rook: allNodes.filter((n) => n.getName() === 'Castle_W1'),
    knight: allNodes.filter((n) => n.getName() === 'Knight_W1'),
    bishop: allNodes.filter((n) => n.getName() === 'Bishop_W1'),
    queen: allNodes.filter((n) => n.getName() === 'Queen_W'),
    king: allNodes.filter((n) => n.getName() === 'King_W'),
  };

  const normalizedGeos = {};

  // 1. Export the 6 clean normalized base Staunton .glb files in public/assets/models/base/
  for (const [piece, nodes] of Object.entries(pieceNodeMap)) {
    const geoData = extractNormalizedGeometry(nodes);
    normalizedGeos[piece] = geoData;

    const baseDoc = new Document();
    const buffer = baseDoc.createBuffer();
    const mat = baseDoc
      .createMaterial(`base_${piece}`)
      .setBaseColorFactor(hexToRgba('#e2e8f0'))
      .setMetallicFactor(0.2)
      .setRoughnessFactor(0.35);

    const posAcc = baseDoc.createAccessor().setType('VEC3').setArray(geoData.positions).setBuffer(buffer);
    const normAcc = baseDoc.createAccessor().setType('VEC3').setArray(geoData.normals).setBuffer(buffer);
    const prim = baseDoc.createPrimitive().setAttribute('POSITION', posAcc).setAttribute('NORMAL', normAcc).setMaterial(mat);
    const mesh = baseDoc.createMesh(piece).addPrimitive(prim);
    const node = baseDoc.createNode(piece).setMesh(mesh);
    baseDoc.createScene('Scene').addChild(node);
    await baseDoc.transform(prune());

    const outBasePath = path.join(BASE_DIR, `${piece}.glb`);
    await io.write(outBasePath, baseDoc);
    console.log(`Exported base/${piece}.glb (${fs.statSync(outBasePath).size} bytes)`);
  }

  // 2. Kitbash & export all 18 Faction .glb files in public/assets/models/
  for (const faction of ['future', 'medieval', 'alien']) {
    for (const piece of ['pawn', 'rook', 'knight', 'bishop', 'queen', 'king']) {
      const outPath = path.join(OUT_DIR, `${faction}_${piece}.glb`);
      const geoData = normalizedGeos[piece];

      const doc = new Document();
      const buffer = doc.createBuffer();
      const mats = buildFactionMaterials(doc, faction);

      const posAcc = doc.createAccessor().setType('VEC3').setArray(geoData.positions).setBuffer(buffer);
      const normAcc = doc.createAccessor().setType('VEC3').setArray(geoData.normals).setBuffer(buffer);
      const basePrim = doc
        .createPrimitive()
        .setAttribute('POSITION', posAcc)
        .setAttribute('NORMAL', normAcc)
        .setMaterial(mats.primary);

      const mesh = doc.createMesh(`${faction}_${piece}`).addPrimitive(basePrim);
      attachFactionKitbash(doc, buffer, mesh, faction, piece, mats);

      const node = doc.createNode(`${faction}_${piece}`).setMesh(mesh);
      doc.createScene('Scene').addChild(node);
      await doc.transform(prune());
      await io.write(outPath, doc);

      const sz = fs.statSync(outPath).size;
      if (sz < 500) throw new Error(`Generated empty GLB: ${outPath}`);
      console.log(`Exported ${faction}_${piece}.glb (${sz} bytes)`);
    }
  }

  // Remove the 43MB raw bundle so public/assets/models/ stays lean
  fs.unlinkSync(BASE_GLB);
  console.log('ALL_18_GLB_MODELS_EXPORTED_SUCCESSFULLY');
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
