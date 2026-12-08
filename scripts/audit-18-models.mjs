import assert from 'node:assert/strict';
import { NodeIO, getBounds } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';

const io = new NodeIO().registerExtensions(ALL_EXTENSIONS);
const factions = ['future', 'medieval', 'alien'];
const roles = ['pawn', 'knight', 'bishop', 'rook', 'queen', 'king'];
let grounded = 0;

for (const faction of factions) {
  for (const role of roles) {
    const file = `public/assets/models/${faction}_${role}.glb`;
    const root = (await io.read(file)).getRoot();
    const scene = root.getDefaultScene() ?? root.listScenes()[0];
    assert(scene && root.listMeshes().length, `${file}: no scene geometry`);
    const { min, max } = getBounds(scene);
    assert(min.every(Number.isFinite) && max.every(Number.isFinite), `${file}: non-finite bounding box`);
    assert(max[1] - min[1] > 0.05, `${file}: empty geometry`);
    console.log(`${faction}/${role} · suelo y=${min[1].toFixed(5)} · altura=${(max[1] - min[1]).toFixed(3)}`);
    if (Math.abs(min[1]) <= 0.015) grounded++;
  }
}

console.log(`VERIFIED_18_PIECE_MODELS: ${factions.length * roles.length}/18`);
console.log(`GROUNDED_SOURCE_MODELS: ${grounded}/18`);
assert.equal(grounded, 18, 'The source meshes need ground-aligned pivots');
