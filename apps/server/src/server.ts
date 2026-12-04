import { strings } from "@mahmood/strings";
import Fastify from "fastify";
import { WebSocketServer } from "ws";
import type { FastifyInstance } from "fastify";
import type { Clock } from "./clock/clock";
import type { EventHub } from "./events/eventHub";
import { createReplier } from "./failure/replier";
import type { LlmClient, Orchestrator } from "./orchestrator";
import { readLanguage, readLanguageHeader, readText } from "./readRequestBody";
import { createSpeechStore } from "./speech/speechStore";
import type { SpeechStore } from "./speech/speechStore";
import type { Stt } from "./stt/stt";
import type { Translator } from "./translation/translator";
import type { Tts } from "./tts/tts";
import { createServerSession } from "./serverSession";
import type { SessionAssistant } from "./serverSession";
import { registerStaticSite } from "./web/staticSite";

export type ServerDeps = {
  orchestrator: Orchestrator;
  hub: EventHub;
  initializeSettings?: SessionAssistant["initializeSettings"];
  createSessionAssistant?: () => SessionAssistant;
  stt: Stt;
  tts: Tts;
  translator: Translator;
  speech?: SpeechStore;
  idleAfterMs?: number;
  staticDir?: string;
  apologyLlm?: LlmClient;
  clock?: Clock;
};

const MAX_RECORDING_BYTES = 10 * 1024 * 1024;

export function createServer({
  orchestrator,
  hub,
  createSessionAssistant,
  initializeSettings,
  stt,
  tts,
  translator,
  speech = createSpeechStore(),
  idleAfterMs,
  staticDir,
  apologyLlm,
  clock = { now: () => new Date() },
}: ServerDeps): FastifyInstance {
  const app = Fastify();
  const replier = createReplier({ llm: apologyLlm });
  const sessionDeps = { clock, tts, translator, idleAfterMs, reply: replier.reply };
  const legacy = createServerSession({ ...sessionDeps, speech, assistant: { hub, orchestrator, initializeSettings } });
  type Session = typeof legacy;
  const sessions = new Map<string, { session: Session; sockets: number; lastUsed: number }>();
  const sessionKey = (url: string) => new URL(url, "http://localhost").searchParams.get("session");
  const resolveSession = (key: string | null, create: boolean) => {
    if (key === null) return { session: legacy, sockets: 0, lastUsed: 0 };
    if (!/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/.test(key)) return;
    let entry = sessions.get(key);
    if (!entry && create && createSessionAssistant && sessions.size < 512) {
      const session = createServerSession({
        ...sessionDeps,
        assistant: createSessionAssistant(),
        speech: createSpeechStore(),
        speechQuery: `?session=${key}`,
      });
      entry = { session, sockets: 0, lastUsed: Date.now() };
      sessions.set(key, entry);
    }
    if (entry) entry.lastUsed = Date.now();
    return entry;
  };
  const sweep = setInterval(() => {
    const cutoff = Date.now() - 5 * 60_000;
    for (const [key, entry] of sessions) {
      if (entry.sockets || entry.session.busy || entry.lastUsed >= cutoff) continue;
      entry.session.close();
      sessions.delete(key);
    }
  }, 60_000);
  sweep.unref();
  const sockets = new WebSocketServer({ server: app.server, path: "/events" });

  sockets.on("connection", (socket, request) => {
    const entry = resolveSession(sessionKey(request.url ?? "/events"), true);
    if (!entry) {
      socket.close(1008, "Session unavailable");
      return;
    }
    entry.sockets += 1;
    const unsubscribe = entry.session.hub.subscribe((event) => socket.send(JSON.stringify(event)));
    socket.on("close", () => {
      unsubscribe();
      entry.sockets -= 1;
      entry.lastUsed = Date.now();
    });
  });

  app.addHook("onClose", async () => {
    clearInterval(sweep);
    legacy.close();
    for (const { session } of sessions.values()) session.close();
    for (const socket of sockets.clients) socket.terminate();
    await new Promise<void>((resolve) => sockets.close(() => resolve()));
    sessions.clear();
  });

  app.addContentTypeParser(
    /^audio\//,
    { parseAs: "buffer", bodyLimit: MAX_RECORDING_BYTES },
    (_request, body, done) => done(null, body),
  );

  const settingsHeader = (value: string | string[] | undefined) =>
    typeof value === "string" ? value : undefined;

  app.post("/request", async (request, reply) => {
    const text = readText(request.body);
    if (text === undefined) {
      return reply.code(400).send({ error: 'Body must be { "text": a non-empty string }' });
    }
    const entry = resolveSession(sessionKey(request.url), true);
    if (!entry) return reply.code(503).send({ error: "Session unavailable" });
    return entry.session.run(() => text, readLanguage(request.body), settingsHeader(request.headers["x-yazd-settings"]));
  });

  app.post("/audio", async (request, reply) => {
    const data = request.body;
    if (!Buffer.isBuffer(data) || data.length === 0) {
      return reply.code(400).send({ error: strings.audio.emptyRecording });
    }
    const language = readLanguageHeader(request.headers);
    const entry = resolveSession(sessionKey(request.url), true);
    if (!entry) return reply.code(503).send({ error: "Session unavailable" });
    let transcriptionError: { code: number; message: string } | undefined;
    try {
      return await entry.session.run(async () => {
        let text: string;
        try {
          const recording = { data, mimeType: request.headers["content-type"] ?? "" };
          text = (await stt.transcribe(recording, { language })).trim();
        } catch (error) {
          const message = error instanceof Error ? error.message : String(error);
          transcriptionError = { code: 502, message: strings.audio.transcriptionFailed(message) };
          throw error;
        }
        if (!text) {
          transcriptionError = { code: 422, message: strings.audio.nothingHeard };
          throw new Error(transcriptionError.message);
        }
        return text;
      }, language, settingsHeader(request.headers["x-yazd-settings"]));
    } catch (error) {
      if (!transcriptionError) throw error;
      return reply.code(transcriptionError.code).send({ error: transcriptionError.message });
    }
  });

  app.get<{ Params: { id: string } }>("/speech/:id", async (request, reply) => {
    const entry = resolveSession(sessionKey(request.url), false);
    const audio = entry?.session.speech.get(request.params.id);
    if (!audio) return reply.code(404).send();
    return reply.header("cache-control", "private, no-store").type(audio.mimeType).send(audio.data);
  });

  if (staticDir !== undefined) registerStaticSite(app, staticDir);

  return app;
}
