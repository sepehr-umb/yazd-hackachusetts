import type { AssistantState } from "@mahmood/contracts";
import type { FaceParams } from "./faceParams";

const idle: FaceParams = {
  mouthOpen: 0,
  mouthWidth: 0.6,
  mouthRound: 0,
  blink: 0,
  browRaise: 0,
  headYaw: 0,
  headPitch: 0,
  headRoll: 0,
  gazeX: 0,
  gazeY: 0,
  thought: 0,
  thinkingFor: 0,
};

const expressions: Record<AssistantState, FaceParams> = {
  idle,
  listening: { ...idle, browRaise: 0.6, headRoll: 0.08, headPitch: -0.04 },
  thinking: {
    ...idle,
    mouthWidth: 0.35,
    mouthRound: 0.5,
    browRaise: 0.25,
    headYaw: -0.12,
    headPitch: 0.1,
    gazeX: -0.6,
    gazeY: 0.6,
    thought: 1,
  },
  speaking: { ...idle, mouthWidth: 0.7, browRaise: 0.15 },
  error: {
    ...idle,
    mouthWidth: 0.2,
    browRaise: -0.8,
    headPitch: -0.12,
    headRoll: -0.04,
    gazeY: -0.3,
  },
};

export function expressionFor(state: AssistantState): FaceParams {
  return { ...expressions[state] };
}
