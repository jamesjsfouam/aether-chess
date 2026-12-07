import fs from 'fs';
import path from 'path';
import { NodeIO } from '@gltf-transform/core';
import { dedup, prune, weld } from '@gltf-transform/functions';

const io = new NodeIO();

const arenaGlbs = [
  'public/assets/arenas/quantum/ion_drive.glb',
  'public/assets/arenas/quantum/data_core.glb',
  'public/assets/arenas/forge/solar_core.glb',
  'public/assets/arenas/forge/forge_vessel.glb',
];

for (const rel of arenaGlbs) {
  if (!fs.existsSync(rel)) {
    throw new Error(`Missing arena GLB: ${rel}`);
  }
  const doc = await io.read(rel);
  await doc.transform(dedup(), prune(), weld());
  await io.write(rel, doc);
  const bytes = fs.statSync(rel).size;
  console.log(`ARENA_GLB_OPTIMIZED: ${rel} (${bytes} bytes)`);
}

const factions = ['future', 'medieval', 'alien'];
const pieces = ['pawn', 'knight', 'bishop', 'rook', 'queen', 'king'];
let verifiedPieces = 0;

for (const f of factions) {
  for (const p of pieces) {
    const rel = path.join('public', 'assets', 'models', `${f}_${p}.glb`);
    const buf = fs.readFileSync(rel);
    const magic = buf.subarray(0, 4).toString('ascii');
    if (magic !== 'glTF' || buf.length < 1000) {
      throw new Error(`Corrupt piece GLB: ${rel}`);
    }
    const doc = await io.read(rel);
    const meshes = doc.getRoot().listMeshes();
    if (meshes.length === 0) {
      throw new Error(`Empty mesh count in ${rel}`);
    }
    verifiedPieces++;
  }
}

console.log(`VERIFIED_18_PIECE_MODELS: ${verifiedPieces}/18`);
