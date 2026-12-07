export type LevelReading = { level: number; voiced: boolean };

export type LevelTracker = { update(loudnessDb: number, dt: number): LevelReading };

const RANGE_DB = 30;
const VOICE_ON_BELOW_PEAK_DB = 25;
const VOICE_OFF_BELOW_PEAK_DB = 35;
const PEAK_DECAY_RATE = 0.4;
const SPEECH_FLOOR_DB = -80;

export function createLevelTracker(): LevelTracker {
  let peak = -Infinity;
  let voiced = false;

  return {
    update(loudnessDb, dt) {
      if (!Number.isFinite(loudnessDb) || loudnessDb < SPEECH_FLOOR_DB) {
        voiced = false;
        return { level: 0, voiced };
      }
      if (loudnessDb > peak) peak = loudnessDb;
      const belowPeak = peak - loudnessDb;
      voiced = voiced ? belowPeak < VOICE_OFF_BELOW_PEAK_DB : belowPeak < VOICE_ON_BELOW_PEAK_DB;
      if (voiced) peak += (loudnessDb - peak) * (1 - Math.exp(-PEAK_DECAY_RATE * dt));
      const level = Math.min(1, Math.max(0, 1 - belowPeak / RANGE_DB));
      return { level, voiced };
    },
  };
}
