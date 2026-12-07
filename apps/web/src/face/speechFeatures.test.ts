import { describe, expect, it } from "vitest";
import { speechFeatures } from "./speechFeatures";
import { HZ_PER_BIN, VOWELS, hissSpectrum, silence, vowelSpectrum } from "./speechSpectrumFixture";

describe("speechFeatures", () => {
  it.each(Object.entries(VOWELS))("finds the first two formants of /%s/", (_, vowel) => {
    const features = speechFeatures(vowelSpectrum(vowel), HZ_PER_BIN);
    expect(Math.abs(features.f1 - vowel.f1)).toBeLessThan(90);
    expect(Math.abs(features.f2 - vowel.f2)).toBeLessThan(150);
  });

  it("finds the formants at a higher speaking pitch too", () => {
    const features = speechFeatures(vowelSpectrum(VOWELS.i, -35, 220), HZ_PER_BIN);
    expect(Math.abs(features.f1 - VOWELS.i.f1)).toBeLessThan(110);
    expect(Math.abs(features.f2 - VOWELS.i.f2)).toBeLessThan(200);
  });

  it("reads louder speech as higher loudness", () => {
    const quiet = speechFeatures(vowelSpectrum(VOWELS.a, -60), HZ_PER_BIN).loudnessDb;
    const loud = speechFeatures(vowelSpectrum(VOWELS.a, -35), HZ_PER_BIN).loudnessDb;
    expect(loud - quiet).toBeGreaterThan(15);
  });

  it("reads silence as no loudness and no formants", () => {
    const features = speechFeatures(silence(), HZ_PER_BIN);
    expect(features.loudnessDb).toBe(-Infinity);
    expect(features.f1).toBe(0);
    expect(features.f2).toBe(0);
  });

  it("measures hiss for sibilants and not for vowels", () => {
    const s = speechFeatures(hissSpectrum(), HZ_PER_BIN);
    const a = speechFeatures(vowelSpectrum(VOWELS.a), HZ_PER_BIN);
    expect(s.hiss).toBeGreaterThan(0.6);
    expect(a.hiss).toBeLessThan(0.15);
  });
});
