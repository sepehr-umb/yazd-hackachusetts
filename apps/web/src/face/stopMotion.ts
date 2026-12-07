import type { FaceUniforms } from "./uniforms";

export const STOP_MOTION_FPS = 15;

const EPSILON = 1e-9;

export type StopMotion = { frame(uniforms: FaceUniforms): FaceUniforms };

export function createStopMotion(fps = STOP_MOTION_FPS): StopMotion {
  let step = -Infinity;
  let held: FaceUniforms | undefined;

  return {
    frame(uniforms) {
      if (fps <= 0) return uniforms;
      const current = Math.floor(uniforms.uTime * fps + EPSILON);
      if (!held || current !== step) {
        step = current;
        held = { ...uniforms, uTime: current / fps };
      }
      return held;
    },
  };
}
