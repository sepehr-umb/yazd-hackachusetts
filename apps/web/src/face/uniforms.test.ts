import { describe, expect, it } from "vitest";
import type { FaceParams } from "./faceParams";
import { uniformsFor } from "./uniforms";

const face: FaceParams = {
  mouthOpen: 0.3,
  mouthWidth: 0.7,
  mouthRound: 0.2,
  blink: 0.5,
  browRaise: -0.4,
  headYaw: 0.1,
  headPitch: -0.05,
  headRoll: 0.02,
  gazeX: -0.3,
  gazeY: 0.6,
  thought: 0.8,
  thinkingFor: 0.5,
};

describe("uniformsFor", () => {
  it("names each face param and the clock after its shader uniform", () => {
    expect(uniformsFor(face, 12.5)).toEqual({
      uMouthOpen: 0.3,
      uMouthWidth: 0.7,
      uMouthRound: 0.2,
      uBlink: 0.5,
      uBrowRaise: -0.4,
      uHeadYaw: 0.1,
      uHeadPitch: -0.05,
      uHeadRoll: 0.02,
      uGazeX: -0.3,
      uGazeY: 0.6,
      uThought: 0.8,
      uDots: 2,
      uTime: 12.5,
    });
  });
});
