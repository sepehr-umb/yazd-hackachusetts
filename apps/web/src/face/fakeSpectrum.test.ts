import { describe, expect, it } from "vitest";
import { fakeSpectrum } from "./fakeSpectrum";
import { createLipSync } from "./lipSync";
import type { MouthShape } from "./mouth";

const BIN_COUNT = 1024;
const HZ_PER_BIN = 48000 / 2048;
const FRAME = 1 / 60;

function shapesOver(seconds: number): MouthShape[] {
  const lipSync = createLipSync();
  const shapes: MouthShape[] = [];
  for (let t = 0; t < seconds; t += FRAME) {
    shapes.push(
      lipSync.update({ bins: fakeSpectrum(t, BIN_COUNT, HZ_PER_BIN), hzPerBin: HZ_PER_BIN }, FRAME),
    );
  }
  return shapes;
}

describe("fakeSpectrum", () => {
  it("returns one byte per bin, always the same for the same moment", () => {
    const a = fakeSpectrum(1.234, BIN_COUNT, HZ_PER_BIN);
    expect(a).toHaveLength(BIN_COUNT);
    expect(Array.from(fakeSpectrum(1.234, BIN_COUNT, HZ_PER_BIN))).toEqual(Array.from(a));
  });

  it("pulses like syllables: the mouth opens wide and closes between them", () => {
    const opens = shapesOver(2).map((shape) => shape.open);
    expect(Math.max(...opens)).toBeGreaterThan(0.7);
    expect(Math.min(...opens.slice(10))).toBeLessThan(0.05);
  });

  it("sweeps between rounded and spread vowels", () => {
    const loud = shapesOver(6).filter((shape) => shape.open > 0.3);
    const rounds = loud.map((shape) => shape.round);
    const widths = loud.map((shape) => shape.width);
    expect(Math.max(...rounds)).toBeGreaterThan(0.6);
    expect(Math.min(...rounds)).toBeLessThan(0.15);
    expect(Math.max(...widths)).toBeGreaterThan(0.85);
  });
});
