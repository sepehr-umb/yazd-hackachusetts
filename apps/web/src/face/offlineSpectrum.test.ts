import { describe, expect, it } from "vitest";
import { createOfflineSpectrum } from "./offlineSpectrum";

const RATE = 48000;

function tone(hz: number, seconds: number, amplitude = 0.5) {
  const samples = new Float32Array(Math.round(RATE * seconds));
  for (let i = 0; i < samples.length; i++) {
    samples[i] = amplitude * Math.sin((2 * Math.PI * hz * i) / RATE);
  }
  return samples;
}

function peakBin(bins: Uint8Array) {
  let best = 0;
  for (let i = 1; i < bins.length; i++) if ((bins[i] ?? 0) > (bins[best] ?? 0)) best = i;
  return best;
}

describe("createOfflineSpectrum", () => {
  it("reports bins the way a default AnalyserNode does", () => {
    const spectrum = createOfflineSpectrum(tone(440, 1), RATE);
    const frame = spectrum.at(0.5);
    expect(frame.bins).toHaveLength(1024);
    expect(frame.hzPerBin).toBeCloseTo(RATE / 2048, 6);
  });

  it("reads silence as all zeros", () => {
    const spectrum = createOfflineSpectrum(new Float32Array(RATE), RATE);
    expect(Math.max(...spectrum.at(0.5).bins)).toBe(0);
  });

  it("puts a pure tone's energy in the bin for its frequency", () => {
    const spectrum = createOfflineSpectrum(tone(1000, 1), RATE);
    const frame = spectrum.at(0.6);
    expect(peakBin(frame.bins) * frame.hzPerBin).toBeCloseTo(1000, -2);
  });

  it("reads a louder signal as higher levels", () => {
    const quiet = createOfflineSpectrum(tone(500, 1, 0.05), RATE).at(0.6);
    const loud = createOfflineSpectrum(tone(500, 1, 0.8), RATE).at(0.6);
    expect(Math.max(...loud.bins)).toBeGreaterThan(Math.max(...quiet.bins));
  });

  it("reads past the end of the audio as silence", () => {
    const spectrum = createOfflineSpectrum(tone(500, 0.5), RATE);
    expect(Math.max(...spectrum.at(2).bins)).toBe(0);
  });
});
