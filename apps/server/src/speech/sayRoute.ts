import type { FastifyInstance } from "fastify";
import { readText } from "../readRequestBody";
import type { Tts } from "../tts/tts";
import type { SpeechStore } from "./speechStore";

export type SayRouteDeps = { tts: Tts; speech: SpeechStore };

export function registerSayRoute(app: FastifyInstance, { tts, speech }: SayRouteDeps) {
  app.post("/say", async (request, reply) => {
    const text = readText(request.body);
    if (text === undefined) {
      return reply.code(400).send({ error: 'Body must be { "text": a non-empty string }' });
    }
    try {
      const audio = await tts.synthesize(text);
      return { audioUrl: `/speech/${speech.put(audio)}` };
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      return reply.code(502).send({ error: message });
    }
  });
}
