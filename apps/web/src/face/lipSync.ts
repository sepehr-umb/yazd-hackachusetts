import { easeToward } from "./blend";
import type { AudioFrame } from "./faceAnimator";
import { createLevelTracker } from "./levelTracker";
import { createMouthSmoother, type MouthShape } from "./mouth";
import { RESTING_MOUTH, mouthShape } from "./mouthShape";
import { speechFeatures, type SpeechFeatures } from "./speechFeatures";

export type LipSync = { update(audio: AudioFrame | null, dt: number): MouthShape };

export const MOUTH_LEAD_SECONDS = 0.07;

const FORMANT_RATE = 25;
const FORMANT_RESET_SECONDS = 0.25;
const HISSY = 0.35;
const SILENT_FEATURES: SpeechFeatures = { loudnessDb: -Infinity, f1: 0, f2: 0, hiss: 0 };

export function createLipSync(): LipSync {
  const level = createLevelTracker();
  const smoother = createMouthSmoother({ attackRate: 40, releaseRate: 22, shapeRate: 16 });
  let f1 = 0;
  let f2 = 0;
  let unvoicedFor = Infinity;

  return {
    update(audio, dt) {
      const features = audio ? speechFeatures(audio.bins, audio.hzPerBin) : SILENT_FEATURES;
      const reading = level.update(features.loudnessDb, dt);
      const vowelLike = reading.voiced && features.f1 > 0 && features.hiss < HISSY;
      if (vowelLike) {
        const fresh = unvoicedFor > FORMANT_RESET_SECONDS || f1 === 0;
        f1 = fresh ? features.f1 : easeToward(f1, features.f1, dt, FORMANT_RATE);
        f2 = fresh ? features.f2 : easeToward(f2, features.f2, dt, FORMANT_RATE);
        unvoicedFor = 0;
      } else if (!reading.voiced) {
        unvoicedFor += dt;
      }
      const target = audio ? mouthShape({ ...features, f1, f2 }, reading) : RESTING_MOUTH;
      return smoother.update(target, dt);
    },
  };
}
