import { randomUUID } from "node:crypto";
import type { AddressInfo } from "node:net";
import type { AssistantEvent } from "@mahmood/contracts";
import { isAssistantEvent } from "@mahmood/contracts";
import type { FastifyInstance } from "fastify";
import { afterEach, describe, expect, it } from "vitest";
import { createApp } from "./app";

const openApps: FastifyInstance[] = [];
const openSockets: WebSocket[] = [];

afterEach(async () => {
  for (const socket of openSockets.splice(0)) socket.close();
  await Promise.all(openApps.splice(0).map((app) => app.close()));
});

async function startApp() {
  const app = createApp({});
  openApps.push(app);
  await app.listen({ port: 0, host: "127.0.0.1" });
  const { port } = app.server.address() as AddressInfo;
  return { port };
}

async function connectToEvents(port: number, query = "") {
  const socket = new WebSocket(`ws://127.0.0.1:${port}/events${query}`);
  openSockets.push(socket);
  const events: AssistantEvent[] = [];
  socket.addEventListener("message", (message) => {
    const parsed: unknown = JSON.parse(String(message.data));
    if (isAssistantEvent(parsed)) events.push(parsed);
  });
  await new Promise<void>((resolve, reject) => {
    socket.addEventListener("open", () => resolve());
    socket.addEventListener("error", () => reject(new Error("WebSocket failed to connect")));
  });
  const until = async (done: (events: AssistantEvent[]) => boolean) => {
    const deadline = Date.now() + 2000;
    while (!done(events)) {
      if (Date.now() > deadline)
        throw new Error(`Timed out waiting; got ${JSON.stringify(events)}`);
      await new Promise((resolve) => setTimeout(resolve, 5));
    }
    return events;
  };
  return { events, until };
}

function postRequest(port: number, text: string, query = "", settings?: object) {
  return fetch(`http://127.0.0.1:${port}/request${query}`, {
    method: "POST",
    headers: {
      "content-type": "application/json",
      ...(settings && { "x-yazd-settings": JSON.stringify(settings) }),
    },
    body: JSON.stringify({ text }),
  });
}

const captionsOf = (events: AssistantEvent[]) => events.filter((event) => event.type === "caption");

const withoutCaptions = (events: AssistantEvent[]) =>
  events.filter((event) => event.type !== "caption");

const reachedSpeech = (events: AssistantEvent[]) =>
  events.some((event) => event.type === "speech") && captionsOf(events).length === 2;

const speechEvent = { type: "speech", audioUrl: expect.stringMatching(/^\/speech\/.+/) };

describe("typed request end to end", () => {
  it("broadcasts the event sequence of a successful call over /events", async () => {
    const { port } = await startApp();
    const { until } = await connectToEvents(port);

    const response = await postRequest(port, "به مامان زنگ بزن");
    const events = await until(reachedSpeech);

    expect(await response.json()).toEqual({
      status: "succeeded",
      agent: "comms",
      reply: "دارم به مامان زنگ می‌زنم",
    });
    expect(captionsOf(events)).toEqual([
      {
        type: "caption",
        speaker: "user",
        text: "به مامان زنگ بزن",
        english: "به مامان زنگ بزن",
      },
      {
        type: "caption",
        speaker: "assistant",
        text: "دارم به مامان زنگ می‌زنم",
        english: "دارم به مامان زنگ می‌زنم",
      },
    ]);
    expect(withoutCaptions(events)).toEqual([
      { type: "transcript", text: "به مامان زنگ بزن" },
      { type: "state", state: "thinking" },
      { type: "agent", agent: "orchestrator" },
      { type: "agent", agent: "comms" },
      { type: "tool_call", tool: "call_contact", status: "started" },
      { type: "tool_call", tool: "call_contact", status: "succeeded" },
      { type: "state", state: "speaking" },
      speechEvent,
    ]);
  });

  it("broadcasts a succeeded tool call and the question when the contact is ambiguous", async () => {
    const { port } = await startApp();
    const { until } = await connectToEvents(port);

    const response = await postRequest(port, "به احمدی زنگ بزن");
    const events = await until(reachedSpeech);

    expect(await response.json()).toEqual({
      status: "succeeded",
      agent: "comms",
      reply: "می‌خواهید با کدام یک تماس بگیرم: حسین احمدی یا حسن احمدی؟",
    });
    expect(captionsOf(events).map((event) => event.speaker)).toEqual(["user", "assistant"]);
    expect(withoutCaptions(events)).toEqual([
      { type: "transcript", text: "به احمدی زنگ بزن" },
      { type: "state", state: "thinking" },
      { type: "agent", agent: "orchestrator" },
      { type: "agent", agent: "comms" },
      { type: "tool_call", tool: "call_contact", status: "started" },
      { type: "tool_call", tool: "call_contact", status: "succeeded" },
      { type: "state", state: "speaking" },
      speechEvent,
    ]);
  });
});

describe("browser sessions", () => {
  it("isolates typed and audio events, follow-ups and speech clips", async () => {
    const { port } = await startApp();
    const a = `?session=${randomUUID()}`;
    const b = `?session=${randomUUID()}`;
    const first = await connectToEvents(port, a);
    const second = await connectToEvents(port, b);
    await postRequest(port, "به احمدی زنگ بزن", a);
    const clip = (await first.until(reachedSpeech)).find((event) => event.type === "speech");
    if (!clip) throw new Error("Expected a speech clip");
    const speechPath = clip.audioUrl.split("?")[0];
    const origin = `http://127.0.0.1:${port}`;
    expect((await fetch(origin + clip.audioUrl)).status).toBe(200);
    expect((await fetch(origin + speechPath + b)).status).toBe(404);
    expect((await fetch(origin + speechPath)).status).toBe(404);

    expect(await (await postRequest(port, "حسین", b)).json()).toMatchObject({ status: "failed" });
    expect(await (await postRequest(port, "حسین", a)).json()).toMatchObject({
      status: "succeeded",
      agent: "comms",
    });
    const audio = await fetch(origin + "/audio" + b, {
      method: "POST",
      headers: { "content-type": "audio/wav" },
      body: new Uint8Array([1, 2, 3]),
    });
    expect(await audio.json()).toMatchObject({ status: "succeeded", agent: "comms" });
    const twoReplies = (events: AssistantEvent[]) =>
      events.filter((event) => event.type === "speech").length === 2;
    const transcripts = (events: AssistantEvent[]) =>
      events.flatMap((event) => (event.type === "transcript" ? [event.text] : []));
    expect(transcripts(await first.until(twoReplies))).toEqual(["به احمدی زنگ بزن", "حسین"]);
    expect(transcripts(await second.until(twoReplies))).toEqual(["حسین", "به مامان زنگ بزن"]);
  });

  it("adjusts from saved settings, clamps values and resets without model recordings", async () => {
    const { port } = await startApp();
    const session = `?session=${randomUUID()}`;
    const { until } = await connectToEvents(port, session);
    const commands = [
      "  Speak slower! ", "speak slower", "speak slower", "speak faster",
      "make captions bigger", "make captions bigger", "make captions smaller",
      "reset settings", "speak faster",
    ];
    for (const [i, command] of commands.entries()) {
      const initial = i === 0 ? { speechRate: 1.1, captionSize: "medium" } : { speechRate: 1.5 };
      const response = await postRequest(port, command, session, initial);
      expect(await response.json()).toMatchObject({ status: "succeeded", agent: "settings" });
    }
    const events = await until((events) => events.filter((event) => event.type === "speech").length === commands.length);
    expect(events.filter((event) => event.type === "setting_changed" || event.type === "settings_reset")).toEqual([
      { type: "setting_changed", name: "speechRate", value: 0.9 },
      { type: "setting_changed", name: "speechRate", value: 0.7 },
      { type: "setting_changed", name: "speechRate", value: 0.5 },
      { type: "setting_changed", name: "speechRate", value: 0.7 },
      { type: "setting_changed", name: "captionSize", value: "large" },
      { type: "setting_changed", name: "captionSize", value: "extra-large" },
      { type: "setting_changed", name: "captionSize", value: "large" },
      { type: "settings_reset" },
      { type: "setting_changed", name: "speechRate", value: 1.2 },
    ]);
    expect(await (await postRequest(port, "Do not speak slower", session)).json()).toMatchObject({
      status: "failed",
    });
  });
});
