import type { FastifyInstance } from "fastify";
import type { SpeechStore } from "./speechStore";

export function registerSpeechRoute(app: FastifyInstance, speech: SpeechStore) {
  app.get<{ Params: { id: string } }>("/speech/:id", async (request, reply) => {
    const audio = speech.get(request.params.id);
    if (!audio) return reply.code(404).send();
    return reply.type(audio.mimeType).send(audio.data);
  });
}
