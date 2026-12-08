import { describe, expect, it } from "vitest";
import { expressionFor } from "./expression";

describe("expressionFor", () => {
  it("idle is a calm neutral face", () => {
    expect(expressionFor("idle")).toMatchObject({ mouthOpen: 0, browRaise: 0, blink: 0 });
  });

  it("listening raises the brows above idle", () => {
    expect(expressionFor("listening").browRaise).toBeGreaterThan(expressionFor("idle").browRaise);
  });

  it("thinking pinches the mouth rounder than idle", () => {
    expect(expressionFor("thinking").mouthRound).toBeGreaterThan(expressionFor("idle").mouthRound);
  });

  it("speaking leaves mouth opening to the audio and smiles wider than idle", () => {
    const speaking = expressionFor("speaking");
    expect(speaking.mouthOpen).toBe(0);
    expect(speaking.mouthWidth).toBeGreaterThan(expressionFor("idle").mouthWidth);
  });

  it("error lowers the brows and narrows the mouth", () => {
    const error = expressionFor("error");
    expect(error.browRaise).toBeLessThan(0);
    expect(error.mouthWidth).toBeLessThan(expressionFor("idle").mouthWidth);
  });

  it("idle faces the camera and looks straight ahead", () => {
    expect(expressionFor("idle")).toMatchObject({
      headYaw: 0,
      headPitch: 0,
      headRoll: 0,
      gazeX: 0,
      gazeY: 0,
    });
  });

  it("listening tilts the head toward the speaker", () => {
    expect(Math.abs(expressionFor("listening").headRoll)).toBeGreaterThan(0);
  });

  it("thinking looks up and away", () => {
    const thinking = expressionFor("thinking");
    expect(thinking.gazeY).toBeGreaterThan(0);
    expect(thinking.gazeX).not.toBe(0);
    expect(thinking.headPitch).toBeGreaterThan(0);
  });

  it("error drops the head", () => {
    expect(expressionFor("error").headPitch).toBeLessThan(0);
  });

  it("shows the thought bubble only while thinking", () => {
    expect(expressionFor("thinking").thought).toBe(1);
    for (const state of ["idle", "listening", "speaking", "error"] as const) {
      expect(expressionFor(state).thought).toBe(0);
    }
  });
});
