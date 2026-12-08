import { describe, expect, it } from "vitest";
import { composeFace } from "./compose";
import type { FaceParams } from "./faceParams";

const base: FaceParams = {
  mouthOpen: 0,
  mouthWidth: 0.6,
  mouthRound: 0.1,
  blink: 0,
  browRaise: 0.2,
  headYaw: 0.1,
  headPitch: 0,
  headRoll: 0,
  gazeX: 0.2,
  gazeY: 0,
  thought: 0,
  thinkingFor: 0,
};
const silent = { open: 0, width: 1, round: 0 };

describe("composeFace", () => {
  it("leaves the expression alone when the mouth is silent and no blink is active", () => {
    expect(composeFace(base, silent, 0)).toEqual(base);
  });

  it("opens the mouth by the speech amount", () => {
    const face = composeFace(base, { open: 0.7, width: 1, round: 0 }, 0);
    expect(face.mouthOpen).toBeCloseTo(0.7, 5);
  });

  it("hands lip shape to the speech as the mouth opens", () => {
    const speech = { open: 1, width: 0.4, round: 0.9 };
    const face = composeFace(base, speech, 0);
    expect(face.mouthWidth).toBeCloseTo(0.4, 5);
    expect(face.mouthRound).toBeCloseTo(0.9, 5);

    const half = composeFace(base, { ...speech, open: 0.5 }, 0);
    expect(half.mouthWidth).toBeCloseTo(0.5, 5);
    expect(half.mouthRound).toBeCloseTo(0.5, 5);
  });

  it("closes the eyes for whichever is more closed, the expression or the blink", () => {
    expect(composeFace(base, silent, 0.8).blink).toBeCloseTo(0.8, 5);
    expect(composeFace({ ...base, blink: 0.9 }, silent, 0.3).blink).toBeCloseTo(0.9, 5);
  });
});
