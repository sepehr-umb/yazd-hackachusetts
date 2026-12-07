import { describe, expect, it } from "vitest";
import { mouthShape } from "./mouthShape";
import type { SpeechFeatures } from "./speechFeatures";
import { VOWELS } from "./speechSpectrumFixture";

const LOUD = { level: 1, voiced: true };

function vowel(name: keyof typeof VOWELS): SpeechFeatures {
  return { loudnessDb: -30, ...VOWELS[name], hiss: 0.02 };
}

describe("mouthShape", () => {
  it("drops the jaw furthest for open vowels like /a/", () => {
    const a = mouthShape(vowel("a"), LOUD).open;
    expect(a).toBeGreaterThan(mouthShape(vowel("i"), LOUD).open);
    expect(a).toBeGreaterThan(mouthShape(vowel("u"), LOUD).open);
    expect(a).toBeGreaterThan(mouthShape(vowel("e"), LOUD).open);
  });

  it("still opens noticeably for close vowels", () => {
    expect(mouthShape(vowel("i"), LOUD).open).toBeGreaterThan(0.35);
  });

  it("rounds and narrows the lips for back vowels like /u/ and /o/", () => {
    for (const name of ["u", "o"] as const) {
      const shape = mouthShape(vowel(name), LOUD);
      expect(shape.round).toBeGreaterThan(0.7);
      expect(shape.width).toBeLessThan(0.45);
    }
  });

  it("spreads the lips without rounding for front vowels like /i/ and /e/", () => {
    for (const name of ["i", "e"] as const) {
      const shape = mouthShape(vowel(name), LOUD);
      expect(shape.round).toBeLessThan(0.15);
      expect(shape.width).toBeGreaterThan(0.8);
    }
  });

  it("keeps the teeth nearly together for hissing sounds like s and sh", () => {
    const s = mouthShape({ loudnessDb: -40, f1: 0, f2: 0, hiss: 0.8 }, LOUD);
    expect(s.open).toBeLessThan(0.25);
    expect(s.open).toBeGreaterThan(0.05);
    expect(s.width).toBeGreaterThan(0.6);
  });

  it("scales the opening with loudness", () => {
    const soft = mouthShape(vowel("a"), { level: 0.4, voiced: true }).open;
    expect(soft).toBeLessThan(mouthShape(vowel("a"), LOUD).open);
    expect(soft).toBeGreaterThan(0);
  });

  it("closes the mouth when nobody is speaking", () => {
    expect(mouthShape(vowel("a"), { level: 0.9, voiced: false }).open).toBe(0);
  });
});
