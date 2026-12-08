import type { FactionId, PieceType } from '../../engine/types';

export interface BoardPose {
  along: number;
  lift: number;
  drift: number;
  pitch: number;
  roll: number;
  yaw: number;
  stretch: number;
}

type Pose = [along: number, lift?: number, drift?: number, pitch?: number, roll?: number, yaw?: number, stretch?: number];

interface Choreography {
  duration: number;
  effect: 'echo' | 'gates' | 'beam' | 'jets' | 'ribbon' | 'hex' |
    'step' | 'landing' | 'embers' | 'quake' | 'sweep' | 'march' |
    'spores' | 'ripple' | 'orbit' | 'wake' | 'swarm' | 'pulse' | 'none';
  color: number;
  pose: (t: number, a: number, capture: boolean) => Pose;
}

const PI = Math.PI;
const smooth = (t: number) => t * t * (3 - 2 * t);
const out = (t: number) => 1 - (1 - t) ** 3;
const dash = (t: number) => smooth(Math.min(1, Math.max(0, (t - 0.15) / 0.75)));
const hops = (t: number, n: number) => Math.abs(Math.sin(t * n * PI));
const arc = (t: number) => 4 * t * (1 - t);
const beat = (t: number, n: number) => Math.sin(t * n * PI);

const CHOREOGRAPHY: Record<FactionId, Record<PieceType, Choreography>> = {
  future: {
    // Small recoil, then a locked forward sprint.
    p: { duration: 0.40, effect: 'echo', color: 0x38bdf8, pose: (t, a) =>
      [dash(t) - 0.04 * beat(Math.min(1, t / 0.18), 1), 0.09 * a, 0, 0.32 * a, 0, 0, -0.18 * beat(Math.min(1, t / 0.27), 1)] },
    // The drive jumps high with a brief bank; Warp as an ability uses actual paired portals.
    n: { duration: 0.58, effect: 'gates', color: 0x67e8f9, pose: (t, a, capture) =>
      [smooth(t), 2.4 * arc(t), 0.13 * beat(t, 2) * a, -0.46 * beat(t, 2), 0.27 * a, capture ? 2 * PI * smooth(t) : -0.65 * a] },
    b: { duration: 0.49, effect: 'beam', color: 0x7dd3fc, pose: (t, a) =>
      [dash(t), 0.26 * a, 0, 0.07 * a, -0.35 * a, 0.22 * a] },
    r: { duration: 0.59, effect: 'jets', color: 0x22d3ee, pose: (t, a) =>
      [dash(t), 0.065 * a + 0.015 * hops(t, 8) * a, 0, -0.16 * beat(t, 2), 0, 0, -0.09 * a] },
    q: { duration: 0.56, effect: 'ribbon', color: 0xa5b4fc, pose: (t, a) =>
      [dash(t), 0.72 * a ** 0.7, 0.25 * beat(t, 2) * a, 0, 0.24 * beat(t, 2), -0.68 * beat(t, 2), 0.18 * a] },
    k: { duration: 0.60, effect: 'hex', color: 0xbae6fd, pose: (t, a) =>
      [smooth(t) - 0.035 * beat(t, 4), 0.05 * a, 0, 0, 0, 0.28 * beat(t, 2), 0.06 * a] },
  },
  medieval: {
    p: { duration: 0.46, effect: 'step', color: 0xefbc77, pose: (t, a, capture) =>
      [out(t), 0.14 * hops(t, 2) * a, 0, (capture ? 0.46 : 0.24) * a, 0.11 * beat(t, 2), 0, -0.10 * a] },
    n: { duration: 0.65, effect: 'landing', color: 0xf4b967, pose: (t, a, capture) =>
      [t ** 1.7, 2.4 * arc(t) ** 1.45, 0, -0.52 * beat(t, 2), 0, capture ? -2 * PI * smooth(t) : 0.15 * a, -0.14 * hops(t, 4) * (1 - a)] },
    b: { duration: 0.57, effect: 'embers', color: 0xf9a75d, pose: (t, a) =>
      [smooth(t), 0.18 * a, 0.10 * a, 0.17 * a, 0.26 * beat(t, 2), -0.33 * a] },
    r: { duration: 0.70, effect: 'quake', color: 0xd9ad76, pose: (t, a) =>
      [t ** 2 * (2 - t), 0.018 * hops(t, 6) * a, 0, 0.21 * a, -0.08 * beat(t, 4), 0, -0.13 * a] },
    q: { duration: 0.60, effect: 'sweep', color: 0xffcf7e, pose: (t, a, capture) =>
      [out(t), 0.32 * a, 0.25 * a, 0.08 * a, -0.40 * a, (capture ? 2 * PI * smooth(t) : 0.75 * beat(t, 2))] },
    k: { duration: 0.69, effect: 'march', color: 0xf4d29b, pose: (t, a) =>
      [t - 0.075 * beat(t, 4), 0.12 * hops(t, 2), 0.05 * beat(t, 2), 0.10 * a, 0.13 * beat(t, 2)] },
  },
  alien: {
    p: { duration: 0.43, effect: 'spores', color: 0x78e0b1, pose: (t, a) =>
      [smooth(t), 0.40 * hops(t, 2) * (1 - 0.45 * t), 0.09 * beat(t, 2), 0.12 * beat(t, 4), 0.21 * beat(t, 2), 0, 0.16 * beat(t, 4) * a] },
    n: { duration: 0.62, effect: 'ripple', color: 0xbb98ec, pose: (t, a, capture) =>
      [dash(t), 2.4 * beat(t, 1) ** 3, 0.24 * beat(t, 2), 0.42 * beat(t, 2), -0.40 * a, capture ? 2 * PI * smooth(t) : 0.34 * beat(t, 2), -0.33 * (1 - a) * hops(t, 2)] },
    b: { duration: 0.61, effect: 'orbit', color: 0xc0a2f5, pose: (t, a) =>
      [smooth(t), 0.38 * a + 0.12 * hops(t, 3) * a, 0.18 * beat(t, 3) * a, -0.17 * a, 0.24 * beat(t, 2), -0.43 * a, 0.08 * a] },
    r: { duration: 0.68, effect: 'wake', color: 0x49b98d, pose: (t, a) =>
      [t - 0.044 * beat(t, 6), 0.047 * hops(t, 3), 0.13 * beat(t, 4) * a, 0.19 * beat(t, 6), 0.15 * beat(t, 4), 0.22 * beat(t, 4), -0.25 * a] },
    q: { duration: 0.64, effect: 'swarm', color: 0x6fd4a5, pose: (t, a) =>
      [smooth(t), 0.55 * a, -0.34 * a * beat(t, 3), 0.14 * beat(t, 3), 0.22 * beat(t, 3), 2 * PI * smooth(t), 0.12 * a] },
    k: { duration: 0.70, effect: 'pulse', color: 0xb189df, pose: (t, a) =>
      [dash(t), 0.28 * a ** 2, 0, 0, 0, -0.47 * beat(t, 2), -0.24 * a * Math.cos(t * 4 * PI)] },
  },
  classic: {
    p: { duration: 0.29, effect: 'none', color: 0xf0ede3, pose: (t, a) => [out(t), 0.07 * a, 0, 0.19 * a] },
    n: { duration: 0.51, effect: 'landing', color: 0xf0ede3, pose: (t, _a, capture) => [t, 2.4 * arc(t), 0, -0.35 * beat(t, 2), 0, capture ? 2 * PI * t : 0] },
    b: { duration: 0.36, effect: 'none', color: 0xf0ede3, pose: (t, a) => [smooth(t), 0.17 * a, 0, 0, 0.21 * a] },
    r: { duration: 0.42, effect: 'none', color: 0xf0ede3, pose: (t, a) => [smooth(t), 0.035 * a] },
    q: { duration: 0.37, effect: 'none', color: 0xf0ede3, pose: (t, a) => [out(t), 0.22 * a, 0, 0, 0, 0.22 * a] },
    k: { duration: 0.44, effect: 'none', color: 0xf0ede3, pose: (t, a) => [smooth(t), 0.11 * a] },
  },
};

export const getBoardChoreography = (faction: FactionId, type: PieceType) => CHOREOGRAPHY[faction][type];

export function sampleBoardPose(choreography: Choreography, t: number, capture: boolean): BoardPose {
  const [along, lift = 0, drift = 0, pitch = 0, roll = 0, yaw = 0, stretch = 0] =
    choreography.pose(t, Math.sin(PI * t), capture);
  return { along, lift, drift, pitch, roll, yaw, stretch };
}
