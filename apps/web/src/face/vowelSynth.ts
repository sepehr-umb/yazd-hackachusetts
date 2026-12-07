export type Formants = { f1: number; f2: number; f3?: number };

export type SynthOptions = {
  levelDb?: number;
  pitchHz?: number;
  binCount: number;
  hzPerBin: number;
};

const MIN_DB = -100;
const MAX_DB = -30;
const BANDWIDTH_HZ = 90;
const DEFAULT_F3 = 2900;

function resonanceDb(hz: number, center: number) {
  const gain = (center * center) / Math.hypot(center * center - hz * hz, BANDWIDTH_HZ * hz);
  return 20 * Math.log10(gain);
}

export function toAnalyserBytes(
  powerDb: (hz: number) => number,
  levelDb: number,
  binCount: number,
  hzPerBin: number,
) {
  const bins = new Uint8Array(binCount);
  let peak = -Infinity;
  for (let i = 1; i < binCount; i++) peak = Math.max(peak, powerDb(i * hzPerBin));
  for (let i = 1; i < binCount; i++) {
    const db = powerDb(i * hzPerBin) - peak + levelDb;
    bins[i] = Math.round(Math.min(1, Math.max(0, (db - MIN_DB) / (MAX_DB - MIN_DB))) * 255);
  }
  return bins;
}

export function synthVowel(
  { f1, f2, f3 = DEFAULT_F3 }: Formants,
  { levelDb = -35, pitchHz = 140, binCount, hzPerBin }: SynthOptions,
) {
  return toAnalyserBytes(
    (hz) => {
      const harmonic = Math.round(hz / pitchHz);
      const offset = (hz - harmonic * pitchHz) / Math.max(hzPerBin * 1.2, 20);
      const line = harmonic < 1 ? -60 : -12 * offset * offset;
      const tilt = -12 * Math.log2(Math.max(hz, 100) / 100);
      return line + tilt + resonanceDb(hz, f1) + resonanceDb(hz, f2) + resonanceDb(hz, f3);
    },
    levelDb,
    binCount,
    hzPerBin,
  );
}
