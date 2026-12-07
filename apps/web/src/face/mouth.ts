import { easeToward } from "./blend";

export type MouthShape = { open: number; width: number; round: number };

export type MouthSmootherConfig = { attackRate?: number; releaseRate?: number; shapeRate?: number };

export type MouthSmoother = { update(target: MouthShape, dt: number): MouthShape };

export function createMouthSmoother({
  attackRate = 60,
  releaseRate = 10,
  shapeRate = 20,
}: MouthSmootherConfig = {}): MouthSmoother {
  let current: MouthShape = { open: 0, width: 1, round: 0 };

  return {
    update(target, dt) {
      const openRate = target.open > current.open ? attackRate : releaseRate;
      current = {
        open: easeToward(current.open, target.open, dt, openRate),
        width: easeToward(current.width, target.width, dt, shapeRate),
        round: easeToward(current.round, target.round, dt, shapeRate),
      };
      return current;
    },
  };
}
