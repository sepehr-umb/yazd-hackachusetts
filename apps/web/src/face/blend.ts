import type { FaceParams } from "./faceParams";

export function easeToward(current: number, target: number, dt: number, rate: number): number {
  return current + (target - current) * (1 - Math.exp(-rate * dt));
}

export function blendFace(
  current: FaceParams,
  target: FaceParams,
  dt: number,
  rate: number,
): FaceParams {
  const next = { ...current };
  for (const key of Object.keys(target) as (keyof FaceParams)[]) {
    next[key] = easeToward(current[key], target[key], dt, rate);
  }
  return next;
}
