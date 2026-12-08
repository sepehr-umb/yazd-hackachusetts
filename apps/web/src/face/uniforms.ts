import type { FaceParams } from "./faceParams";
import { thinkingDots } from "./thoughtBubble";

export type FaceUniforms = {
  uMouthOpen: number;
  uMouthWidth: number;
  uMouthRound: number;
  uBlink: number;
  uBrowRaise: number;
  uHeadYaw: number;
  uHeadPitch: number;
  uHeadRoll: number;
  uGazeX: number;
  uGazeY: number;
  uThought: number;
  uDots: number;
  uTime: number;
};

export function uniformsFor(face: FaceParams, time: number): FaceUniforms {
  return {
    uMouthOpen: face.mouthOpen,
    uMouthWidth: face.mouthWidth,
    uMouthRound: face.mouthRound,
    uBlink: face.blink,
    uBrowRaise: face.browRaise,
    uHeadYaw: face.headYaw,
    uHeadPitch: face.headPitch,
    uHeadRoll: face.headRoll,
    uGazeX: face.gazeX,
    uGazeY: face.gazeY,
    uThought: face.thought,
    uDots: thinkingDots(face.thinkingFor),
    uTime: time,
  };
}
