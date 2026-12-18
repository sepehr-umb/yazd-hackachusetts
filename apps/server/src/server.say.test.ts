import { afterEach, describe, expect, it } from "vitest";
import type { FastifyInstance } from "fastify";
import { createStubTools, createOrchestrator } from "./orchestrator";
import { createEventHub } from "./events/eventHub";
import { createTranscriptReplayLlmClient } from "./llm/transcriptReplayLlmClient";
import { replayConversations } from "./llm/replayConversations";
import { buildServer } from "./serverTestKit";
import type { Tts } from "./tts/tts";

const openServers: FastifyInstance[] = [];
afterEach(async () => {
  await Promise.all(openServers.splice(0).map((app) => app.close()));
});

function recordingTts(heard: string[]): Tts {
  return {
    synthesize: async (text) => {
      heard.push(text);
      return { data: Buffer.from(`voice:${text}`), mimeType: "audio/wav" };
    },
  };
}

function build(tts: Tts) {
  const hub = createEventHub();
  const orchestrator = createOrchestrator({
    llm: createTranscriptReplayLlmClient(replayConversations),
    tools: createStubTools().tools,
    bus: hub,
  });
  return buildServer({ orchestrator, hub, tts }, openServers);
}

describe("POST /say", () => {
  it("speaks the text and returns a url that serves the voice", async () => {
    const heard: string[] = [];
    const { app } = build(recordingTts(heard));

    const said = await app.inject({ method: "POST", url: "/say", payload: { text: "  salam  " } });
    const { audioUrl } = said.json<{ audioUrl: string }>();
    const audio = await app.inject({ method: "GET", url: audioUrl });

    expect(said.statusCode).toBe(200);
    expect(heard).toEqual(["salam"]);
    expect(audioUrl).toMatch(/^\/speech\/.+/);
    expect(audio.headers["content-type"]).toContain("audio/wav");
    expect(audio.body).toBe("voice:salam");
  });

  it("rejects a missing or blank text", async () => {
    const heard: string[] = [];
    const { app } = build(recordingTts(heard));

    const blank = await app.inject({ method: "POST", url: "/say", payload: { text: "   " } });
    const missing = await app.inject({ method: "POST", url: "/say", payload: {} });

    expect(blank.statusCode).toBe(400);
    expect(missing.statusCode).toBe(400);
    expect(heard).toEqual([]);
  });

  it("reports a failed synthesis by its message only", async () => {
    const failing: Tts = {
      synthesize: async () => {
        throw Object.assign(new Error("OpenRouter speech failed (400): voice rejected"), {
          apiKey: "sk-secret-key",
        });
      },
    };
    const { app } = build(failing);

    const response = await app.inject({ method: "POST", url: "/say", payload: { text: "hi" } });

    expect(response.statusCode).toBe(502);
    expect(response.json()).toEqual({ error: "OpenRouter speech failed (400): voice rejected" });
    expect(response.body).not.toContain("sk-secret-key");
  });

  it("does not tell the app anything", async () => {
    const { app, hub } = build(recordingTts([]));
    const events: unknown[] = [];
    hub.subscribe((event) => events.push(event));

    await app.inject({ method: "POST", url: "/say", payload: { text: "hi" } });

    expect(events).toEqual([]);
  });
});
