import type { AssistantEvent, AssistantState } from "@mahmood/contracts";
import { blendFace } from "./blend";
import { createBlinkScheduler } from "./blink";
import { composeFace } from "./compose";
import { expressionFor } from "./expression";
import type { FaceParams } from "./faceParams";
import { headMotion, withMotion } from "./motion";
import { createLipSync } from "./lipSync";

export type AudioFrame = { bins: ArrayLike<number>; hzPerBin: number };

export type FaceAnimator = {
  readonly state: AssistantState;
  apply(event: AssistantEvent): void;
  update(dt: number, audio: AudioFrame | null): FaceParams;
};

const EXPRESSION_RATE = 6;

export function createFaceAnimator({ random }: { random?: () => number } = {}): FaceAnimator {
  let state: AssistantState = "idle";
  let expression = expressionFor(state);
  let elapsed = 0;
  let thinkingFor = 0;
  const blink = createBlinkScheduler({ random });
  const lipSync = createLipSync();

  return {
    get state() {
      return state;
    },
    apply(event) {
      if (event.type === "state") state = event.state;
    },
    update(dt, audio) {
      elapsed += dt;
      thinkingFor = state === "thinking" ? thinkingFor + dt : 0;
      expression = blendFace(expression, expressionFor(state), dt, EXPRESSION_RATE);
      const face = composeFace(expression, lipSync.update(audio, dt), blink.update(dt));
      return { ...withMotion(face, headMotion(elapsed, face.mouthOpen)), thinkingFor };
    },
  };
}
