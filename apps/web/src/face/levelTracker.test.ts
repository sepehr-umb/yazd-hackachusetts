import { describe, expect, it } from "vitest";
import { createLevelTracker } from "./levelTracker";

const FRAME = 1 / 60;

function hold(tracker: ReturnType<typeof createLevelTracker>, loudnessDb: number, seconds: number) {
  let reading = tracker.update(loudnessDb, FRAME);
  for (let t = FRAME; t < seconds; t += FRAME) reading = tracker.update(loudnessDb, FRAME);
  return reading;
}

describe("createLevelTracker", () => {
  it("opens fully at the loudest recent speech", () => {
    expect(hold(createLevelTracker(), -40, 0.5).level).toBeCloseTo(1, 2);
  });

  it("opens a quiet voice as wide as a loud one once it has adapted", () => {
    const quiet = createLevelTracker();
    hold(quiet, -48, 1);
    const loud = createLevelTracker();
    hold(loud, -18, 1);
    expect(hold(quiet, -54, 0.1).level).toBeCloseTo(hold(loud, -24, 0.1).level, 1);
  });

  it("closes on a sharp dip, the way the lips close for p, b and m", () => {
    const tracker = createLevelTracker();
    hold(tracker, -35, 0.5);
    expect(tracker.update(-75, FRAME).level).toBe(0);
  });

  it("treats digital silence as closed and unvoiced", () => {
    const tracker = createLevelTracker();
    hold(tracker, -35, 0.5);
    const reading = hold(tracker, -Infinity, 0.2);
    expect(reading.level).toBe(0);
    expect(reading.voiced).toBe(false);
  });

  it("stays voiced through a small dip instead of flickering", () => {
    const tracker = createLevelTracker();
    hold(tracker, -20, 0.5);
    expect(tracker.update(-43, FRAME).voiced).toBe(true);
  });

  it("does not call faint background noise speech", () => {
    expect(hold(createLevelTracker(), -88, 1).voiced).toBe(false);
  });

  it("keeps its sense of loud through a pause between sentences", () => {
    const tracker = createLevelTracker();
    hold(tracker, -30, 0.5);
    hold(tracker, -Infinity, 1.5);
    expect(tracker.update(-45, FRAME).level).toBeLessThan(0.75);
  });

  it("ignores the faint hiss a recording has before the voice starts", () => {
    const tracker = createLevelTracker();
    const before = [-63, -66, -77, -75, -68].map((db) => tracker.update(db, FRAME));
    expect(before.every((reading) => reading.level === 0 && !reading.voiced)).toBe(true);
    expect(hold(tracker, -20, 0.1).level).toBeCloseTo(1, 2);
  });
});
