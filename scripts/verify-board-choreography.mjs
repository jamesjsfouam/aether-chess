import assert from 'node:assert/strict';
import { getBoardChoreography, sampleBoardPose } from '../src/components/fx/BoardChoreography.ts';

const families = ['future', 'medieval', 'alien'];
const roles = ['p', 'n', 'b', 'r', 'q', 'k'];
const signatures = new Set();

for (const family of families) {
  for (const role of roles) {
    const choreography = getBoardChoreography(family, role);
    const poses = Array.from({ length: 41 }, (_, frame) =>
      sampleBoardPose(choreography, frame / 40, true)
    );

    assert.equal(poses[0].along, 0, `${family}/${role} starts on its square`);
    assert.equal(poses.at(-1).along, 1, `${family}/${role} lands on its target`);

    for (const pose of poses) {
      assert(Object.values(pose).every(Number.isFinite), `${family}/${role} has finite animation values`);
      assert(pose.lift >= 0 && pose.lift <= 2.4, `${family}/${role} lift stays on board`);
    }

    signatures.add(JSON.stringify(poses));
  }
}

assert.equal(signatures.size, families.length * roles.length, 'Every playable unit has a distinct movement path');
console.log('18 faction and piece movement profiles validated.');
