import type { LevelReading } from "./levelTracker";
import type { MouthShape } from "./mouth";
import type { SpeechFeatures } from "./speechFeatures";

export const RESTING_MOUTH: MouthShape = { open: 0, width: 1, round: 0 };

const CLOSE_VOWEL_JAW = 0.45;
const SIBILANT_OPEN = 0.15;
const SIBILANT_WIDTH = 0.75;

function smoothstep(edge0: number, edge1: number, x: number) {
  const t = Math.min(1, Math.max(0, (x - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
}

const clamp01 = (value: number) => Math.min(1, Math.max(0, value));
const mix = (a: number, b: number, t: number) => a + (b - a) * t;

function vowelShape({ f1, f2 }: SpeechFeatures, level: number): MouthShape {
  if (f1 === 0) return { open: level * 0.7, width: 0.6, round: 0 };
  const jaw = smoothstep(300, 750, f1);
  const back = 1 - smoothstep(900, 1400, f2);
  const front = smoothstep(1500, 2100, f2);
  const round = back * (1 - 0.6 * jaw);
  return {
    open: level * mix(CLOSE_VOWEL_JAW, 1, jaw),
    width: clamp01(0.6 + 0.4 * front - 0.5 * round),
    round,
  };
}

export function mouthShape(features: SpeechFeatures, reading: LevelReading): MouthShape {
  if (!reading.voiced) return RESTING_MOUTH;
  const vowel = vowelShape(features, reading.level);
  const sibilant = smoothstep(0.35, 0.65, features.hiss);
  return {
    open: mix(vowel.open, SIBILANT_OPEN * Math.max(reading.level, 0.5), sibilant),
    width: mix(vowel.width, SIBILANT_WIDTH, sibilant),
    round: mix(vowel.round, vowel.round * 0.4, sibilant),
  };
}
