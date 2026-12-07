import type { AudioFrame } from "./faceAnimator";
import { synthVowel, toAnalyserBytes, type Formants } from "./vowelSynth";

export const HZ_PER_BIN = 48000 / 2048;
const BIN_COUNT = 1024;

export const VOWELS = {
  a: { f1: 750, f2: 1250 },
  i: { f1: 290, f2: 2300 },
  u: { f1: 320, f2: 800 },
  e: { f1: 450, f2: 1950 },
  o: { f1: 480, f2: 880 },
} satisfies Record<string, Formants>;

export function vowelSpectrum(vowel: Formants, levelDb = -35, pitchHz = 140) {
  return synthVowel(vowel, { levelDb, pitchHz, binCount: BIN_COUNT, hzPerBin: HZ_PER_BIN });
}

export function hissSpectrum(levelDb = -45) {
  return toAnalyserBytes(
    (hz) => (hz < 2500 ? -40 : 0) - 6 * Math.abs(Math.log2(hz / 6000)),
    levelDb,
    BIN_COUNT,
    HZ_PER_BIN,
  );
}

export function silence() {
  return new Uint8Array(BIN_COUNT);
}

export const speakingFrame: AudioFrame = { bins: vowelSpectrum(VOWELS.a), hzPerBin: HZ_PER_BIN };
