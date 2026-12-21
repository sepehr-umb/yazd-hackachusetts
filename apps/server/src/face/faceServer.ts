import Fastify from "fastify";
import { registerSayRoute } from "../speech/sayRoute";
import { registerSpeechRoute } from "../speech/speechRoute";
import { createSpeechStore, type SpeechStore } from "../speech/speechStore";
import type { Tts } from "../tts/tts";

export type FaceServerDeps = { tts: Tts; speech?: SpeechStore };

export function createFaceServer({ tts, speech = createSpeechStore() }: FaceServerDeps) {
  const app = Fastify();
  registerSpeechRoute(app, speech);
  registerSayRoute(app, { tts, speech });
  return app;
}
