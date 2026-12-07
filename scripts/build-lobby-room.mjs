import fs from 'node:fs';
import path from 'node:path';
import * as THREE from 'three';
import { Document, NodeIO } from '@gltf-transform/core';
import { KHRONOS_EXTENSIONS } from '@gltf-transform/extensions';
import { prune } from '@gltf-transform/functions';

const OUT_PATH = path.resolve('public/assets/models/lobby/chessroom.glb');
fs.mkdirSync(path.dirname(OUT_PATH), { recursive: true });

const io = new NodeIO().registerExtensions(KHRONOS_EXTENSIONS);

function hexToRgba(hex, a = 1) {
  const c = new THREE.Color(hex);
  return [c.r, c.g, c.b, a];
}

function addBox(doc, buffer, mesh, mat, [w, h, d], [x, y, z], [rx, ry, rz] = [0, 0, 0]) {
  const g = new THREE.BoxGeometry(w, h, d);
  if (rx || ry || rz) {
    g.rotateX(rx);
    g.rotateY(ry);
    g.rotateZ(rz);
  }
  g.translate(x, y, z);
  const nonIndexed = g.index ? g.toNonIndexed() : g;
  nonIndexed.computeVertexNormals();
  const posAttr = nonIndexed.getAttribute('position');
  const normAttr = nonIndexed.getAttribute('normal');
  const posAcc = doc.createAccessor().setType('VEC3').setArray(new Float32Array(posAttr.array)).setBuffer(buffer);
  const normAcc = doc.createAccessor().setType('VEC3').setArray(new Float32Array(normAttr.array)).setBuffer(buffer);
  const prim = doc.createPrimitive().setAttribute('POSITION', posAcc).setAttribute('NORMAL', normAcc).setMaterial(mat);
  mesh.addPrimitive(prim);
}

async function run() {
  const doc = new Document();
  const buffer = doc.createBuffer();

  const oakMat = doc.createMaterial('warm_oak').setBaseColorFactor(hexToRgba('#4a3222')).setMetallicFactor(0.08).setRoughnessFactor(0.62);
  const floorMat = doc.createMaterial('hardwood_floor').setBaseColorFactor(hexToRgba('#251b16')).setMetallicFactor(0.05).setRoughnessFactor(0.7);
  const wallMat = doc.createMaterial('room_wall').setBaseColorFactor(hexToRgba('#16181e')).setMetallicFactor(0.05).setRoughnessFactor(0.85);
  const brassMat = doc.createMaterial('brass_trim').setBaseColorFactor(hexToRgba('#c8963e')).setMetallicFactor(0.88).setRoughnessFactor(0.28);
  const lightSqMat = doc.createMaterial('board_ivory').setBaseColorFactor(hexToRgba('#e6e1d6')).setMetallicFactor(0.08).setRoughnessFactor(0.42);
  const darkSqMat = doc.createMaterial('board_slate').setBaseColorFactor(hexToRgba('#343d4c')).setMetallicFactor(0.12).setRoughnessFactor(0.42);

  const mesh = doc.createMesh('chessroom');

  // Cozy room floor & back/side walls
  addBox(doc, buffer, mesh, floorMat, [18, 0.2, 16], [0, -2.5, -1]);
  addBox(doc, buffer, mesh, wallMat, [18, 9, 0.3], [0, 2.0, -7.5]);
  addBox(doc, buffer, mesh, wallMat, [0.3, 9, 16], [-8.8, 2.0, -1]);
  addBox(doc, buffer, mesh, wallMat, [0.3, 9, 16], [8.8, 2.0, -1]);
  addBox(doc, buffer, mesh, oakMat, [18, 0.25, 0.35], [0, -1.35, -7.3]);

  // Bookshelf / architectural side cabinet silhouette
  addBox(doc, buffer, mesh, oakMat, [2.6, 4.2, 0.8], [-5.2, -0.3, -6.7]);
  addBox(doc, buffer, mesh, brassMat, [2.4, 0.06, 0.82], [-5.2, 0.6, -6.7]);
  addBox(doc, buffer, mesh, brassMat, [2.4, 0.06, 0.82], [-5.2, 1.5, -6.7]);

  // Warm oak chess table & legs
  addBox(doc, buffer, mesh, oakMat, [6.4, 0.26, 4.8], [0, -0.32, 0]);
  addBox(doc, buffer, mesh, brassMat, [6.5, 0.06, 4.9], [0, -0.45, 0]);
  for (const [lx, lz] of [[-2.7, -1.9], [2.7, -1.9], [-2.7, 1.9], [2.7, 1.9]]) {
    addBox(doc, buffer, mesh, oakMat, [0.28, 2.1, 0.28], [lx, -1.45, lz]);
  }

  // Inlaid 8x8 chess board on table surface
  addBox(doc, buffer, mesh, brassMat, [3.75, 0.08, 3.75], [0, -0.16, 0]);
  const sqSize = 0.44;
  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      const isLight = (r + c) % 2 === 0;
      const x = (c - 3.5) * sqSize;
      const z = (r - 3.5) * sqSize;
      addBox(doc, buffer, mesh, isLight ? lightSqMat : darkSqMat, [sqSize * 0.99, 0.04, sqSize * 0.99], [x, -0.11, z]);
    }
  }

  // Warm brass desk lamp on back-right corner of table
  addBox(doc, buffer, mesh, brassMat, [0.36, 0.08, 0.36], [2.6, -0.15, -1.7]);
  addBox(doc, buffer, mesh, brassMat, [0.08, 1.15, 0.08], [2.6, 0.45, -1.7]);
  addBox(doc, buffer, mesh, brassMat, [0.46, 0.22, 0.46], [2.45, 1.05, -1.55], [0.25, 0, 0.2]);

  const node = doc.createNode('chessroom').setMesh(mesh);
  doc.createScene('Scene').addChild(node);
  await doc.transform(prune());
  await io.write(OUT_PATH, doc);
  console.log(`BUILT_CHESSROOM_GLB: ${OUT_PATH} (${fs.statSync(OUT_PATH).size} bytes)`);
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
