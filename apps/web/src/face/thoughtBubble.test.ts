import { describe, expect, it } from "vitest";
import { thinkingDots } from "./thoughtBubble";

describe("thinkingDots", () => {
  it("counts up one dot at a time, then starts over", () => {
    expect([0, 0.45, 0.9, 1.35, 1.8].map(thinkingDots)).toEqual([1, 2, 3, 1, 2]);
  });

  it("always shows between one and three dots", () => {
    for (let t = 0; t < 20; t += 0.037) {
      expect(thinkingDots(t)).toBeGreaterThanOrEqual(1);
      expect(thinkingDots(t)).toBeLessThanOrEqual(3);
    }
  });
});
