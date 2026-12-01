import type { FaceParams } from "./faceParams";

export type HeadMotion = { yaw: number; pitch: number; roll: number; gazeX: number; gazeY: number };

export const MAX_SWAY = 0.12;

const SACCADE_SECONDS = 2.3;
const SACCADE_SNAP = 0.05;

const clamp01 = (value: number) => Math.min(1, Math.max(0, value));

function hash(n: number) {
  const x = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
}

function saccade(time: number, seed: number) {
  const segment = time / SACCADE_SECONDS;
  const index = Math.floor(segment);
  const snap = clamp01((segment - index) / SACCADE_SNAP);
  const from = hash(index - 1 + seed) * 2 - 1;
  const to = hash(index + seed) * 2 - 1;
  return from + (to - from) * snap * snap * (3 - 2 * snap);
}

export function headMotion(time: number, speech: number): HeadMotion {
  const loud = clamp01(speech);
  return {
    yaw: 0.035 * Math.sin(time * 0.37) + 0.015 * Math.sin(time * 0.91 + 1.3),
    pitch: 0.02 * Math.sin(time * 0.53 + 0.7) + 0.05 * loud * Math.sin(time * 5.1),
    roll: 0.015 * Math.sin(time * 0.29 + 2.1),
    gazeX: 0.08 * saccade(time, 0),
    gazeY: 0.05 * saccade(time, 17),
  };
}

export function withMotion(face: FaceParams, motion: HeadMotion): FaceParams {
  return {
    ...face,
    headYaw: face.headYaw + motion.yaw,
    headPitch: face.headPitch + motion.pitch,
    headRoll: face.headRoll + motion.roll,
    gazeX: face.gazeX + motion.gazeX,
    gazeY: face.gazeY + motion.gazeY,
  };
}
