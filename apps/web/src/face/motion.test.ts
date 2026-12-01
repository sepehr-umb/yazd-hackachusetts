import fc from "fast-check";
import { describe, expect, it } from "vitest";
import { headMotion, MAX_SWAY } from "./motion";

describe("headMotion", () => {
  it("drifts the head over time instead of holding still", () => {
    const a = headMotion(0, 0);
    const b = headMotion(1.7, 0);
    expect(Math.abs(a.yaw - b.yaw) + Math.abs(a.pitch - b.pitch)).toBeGreaterThan(0.005);
  });

  it("is the same for the same moment, so offline renders are repeatable", () => {
    expect(headMotion(3.25, 0.4)).toEqual(headMotion(3.25, 0.4));
  });

  it("nods further while speech is loud", () => {
    const quietRange = range((t) => headMotion(t, 0).pitch);
    const loudRange = range((t) => headMotion(t, 1).pitch);
    expect(loudRange).toBeGreaterThan(quietRange);
  });

  it("never sways past its limit for any time or speech level", () => {
    fc.assert(
      fc.property(
        fc.double({ min: 0, max: 1e4, noNaN: true }),
        fc.double({ min: 0, max: 1, noNaN: true }),
        (time, speech) => {
          const motion = headMotion(time, speech);
          for (const value of Object.values(motion)) {
            expect(Math.abs(value)).toBeLessThanOrEqual(MAX_SWAY);
          }
        },
      ),
    );
  });
});

function range(sample: (time: number) => number) {
  let low = Infinity;
  let high = -Infinity;
  for (let t = 0; t < 10; t += 0.02) {
    const value = sample(t);
    low = Math.min(low, value);
    high = Math.max(high, value);
  }
  return high - low;
}
