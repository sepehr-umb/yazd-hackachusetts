import { afterEach, describe, expect, it } from "vitest";
import type { FastifyInstance } from "fastify";
import { createFaceServer } from "./faceServer";
import type { Tts } from "../tts/tts";

const open: FastifyInstance[] = [];
afterEach(async () => {
  await Promise.all(open.splice(0).map((app) => app.close()));
});

const echoTts: Tts = {
  synthesize: async (text) => ({ data: Buffer.from(`voice:${text}`), mimeType: "audio/wav" }),
};

function build() {
  const app = createFaceServer({ tts: echoTts });
  open.push(app);
  return app;
}

describe("createFaceServer", () => {
  it("speaks a line and serves the voice", async () => {
    const app = build();

    const said = await app.inject({ method: "POST", url: "/say", payload: { text: "salam" } });
    const audio = await app.inject({
      method: "GET",
      url: said.json<{ audioUrl: string }>().audioUrl,
    });

    expect(said.statusCode).toBe(200);
    expect(audio.headers["content-type"]).toContain("audio/wav");
    expect(audio.body).toBe("voice:salam");
  });

  it("answers 404 for a voice it does not have", async () => {
    const response = await build().inject({ method: "GET", url: "/speech/missing" });

    expect(response.statusCode).toBe(404);
  });

  it("serves nothing from the assistant", async () => {
    const response = await build().inject({
      method: "POST",
      url: "/request",
      payload: { text: "call mom" },
    });

    expect(response.statusCode).toBe(404);
  });
});
