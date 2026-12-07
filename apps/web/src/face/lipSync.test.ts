import { describe, expect, it } from "vitest";
import { createLipSync } from "./lipSync";
import type { MouthShape } from "./mouth";
import { HZ_PER_BIN, VOWELS, hissSpectrum, silence, vowelSpectrum } from "./speechSpectrumFixture";

const FRAME = 1 / 60;

function play(lipSync: ReturnType<typeof createLipSync>, bins: Uint8Array, seconds: number) {
  const shapes: MouthShape[] = [];
  for (let t = 0; t < seconds - 1e-9; t += FRAME)
    shapes.push(lipSync.update({ bins, hzPerBin: HZ_PER_BIN }, FRAME));
  return shapes;
}

const a = vowelSpectrum(VOWELS.a);
const u = vowelSpectrum(VOWELS.u);
const i = vowelSpectrum(VOWELS.i);

describe("createLipSync", () => {
  it("rests closed with no audio", () => {
    expect(createLipSync().update(null, FRAME).open).toBe(0);
  });

  it("snaps open within a few frames of a vowel starting", () => {
    const shapes = play(createLipSync(), a, 0.05);
    expect(shapes.at(-1)?.open).toBeGreaterThan(0.6);
  });

  it("visibly closes for a short stop between vowels, like the p in 'apa'", () => {
    const lipSync = createLipSync();
    play(lipSync, a, 0.3);
    const gap = play(lipSync, silence(), 0.06);
    expect(Math.min(...gap.map((shape) => shape.open))).toBeLessThan(0.3);
  });

  it("rounds the lips when moving from /a/ to /u/", () => {
    const lipSync = createLipSync();
    play(lipSync, a, 0.3);
    const after = play(lipSync, u, 0.15);
    expect(after.at(-1)?.round).toBeGreaterThan(0.6);
  });

  it("starts fresh after a pause instead of carrying the last vowel over", () => {
    const lipSync = createLipSync();
    play(lipSync, u, 0.3);
    play(lipSync, silence(), 0.5);
    const shapes = play(lipSync, i, 0.08);
    expect(shapes.at(-1)?.round).toBeLessThan(0.3);
  });

  it("holds steady on a sustained vowel", () => {
    const opens = play(createLipSync(), a, 1)
      .slice(-30)
      .map((shape) => shape.open);
    expect(Math.max(...opens) - Math.min(...opens)).toBeLessThan(0.02);
  });

  it("keeps the vowel's lip shape through a quick s, as in 'usu'", () => {
    const lipSync = createLipSync();
    play(lipSync, u, 0.3);
    play(lipSync, hissSpectrum(-38), 0.08);
    const back = play(lipSync, u, 0.03);
    expect(back.at(-1)?.round).toBeGreaterThan(0.5);
  });
});
