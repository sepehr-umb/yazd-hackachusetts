import { describe, expect, it } from "vitest";
import { STOP_MOTION_FPS, createStopMotion } from "./stopMotion";
import type { FaceUniforms } from "./uniforms";

function pose(uTime: number, uMouthOpen: number): FaceUniforms {
  return {
    uMouthOpen,
    uMouthWidth: 0.6,
    uMouthRound: 0,
    uBlink: 0,
    uBrowRaise: 0,
    uHeadYaw: 0,
    uHeadPitch: 0,
    uHeadRoll: 0,
    uGazeX: 0,
    uGazeY: 0,
    uThought: 0,
    uDots: 1,
    uTime,
  };
}

describe("createStopMotion", () => {
  it("animates on twos at 30 fps, like stop-motion film", () => {
    expect(STOP_MOTION_FPS).toBe(15);
  });

  it("holds a pose until the next puppet frame", () => {
    const stop = createStopMotion();
    const first = stop.frame(pose(0, 0.2));
    const held = stop.frame(pose(0.04, 0.9));
    expect(held).toEqual(first);
  });

  it("moves to the newest pose at the next puppet frame", () => {
    const stop = createStopMotion();
    stop.frame(pose(0, 0.2));
    expect(stop.frame(pose(0.07, 0.9)).uMouthOpen).toBe(0.9);
  });

  it("steps the clock too, so the clay surface changes only between frames", () => {
    const stop = createStopMotion();
    expect(stop.frame(pose(0.5, 0)).uTime).toBeCloseTo(7 / 15, 9);
    expect(stop.frame(pose(0.53, 0)).uTime).toBeCloseTo(7 / 15, 9);
    expect(stop.frame(pose(0.54, 0)).uTime).toBeCloseTo(8 / 15, 9);
  });

  it("can be turned off for smooth motion", () => {
    const stop = createStopMotion(0);
    expect(stop.frame(pose(0.04, 0.9))).toEqual(pose(0.04, 0.9));
  });
});
