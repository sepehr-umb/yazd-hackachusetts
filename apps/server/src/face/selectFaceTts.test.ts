import { describe, expect, it } from "vitest";
import { selectFaceTts } from "./selectFaceTts";

function recordingFetch() {
  const bodies: Record<string, unknown>[] = [];
  const fetchImpl: typeof fetch = async (_input, init) => {
    bodies.push(JSON.parse(String(init?.body)) as Record<string, unknown>);
    return new Response(new Uint8Array([0, 0, 0, 0]), { status: 200 });
  };
  return { fetchImpl, bodies };
}

describe("selectFaceTts", () => {
  it("answers with the test clip when there is no key", async () => {
    const tts = selectFaceTts({});

    const audio = await tts.synthesize("salam");

    expect(audio.mimeType).toBe("audio/wav");
    expect(audio.data.length).toBeGreaterThan(44);
  });

  it("needs only the key, and speaks with the Gemini voice the clips were made with", async () => {
    const { fetchImpl, bodies } = recordingFetch();
    const tts = selectFaceTts({ OPENROUTER_API_KEY: "key" }, { fetch: fetchImpl });

    const audio = await tts.synthesize("salam");

    expect(bodies).toEqual([
      {
        model: "google/gemini-3.8-flash-tts",
        input: "salam",
        voice: "Charon",
        response_format: "pcm",
      },
    ]);
    expect(audio.mimeType).toBe("audio/wav");
  });

  it("uses the model, voice and format set in the environment", async () => {
    const { fetchImpl, bodies } = recordingFetch();
    const tts = selectFaceTts(
      { OPENROUTER_API_KEY: "key", TTS_MODEL: "m", TTS_VOICE: "v", TTS_FORMAT: "mp3" },
      { fetch: fetchImpl },
    );

    await tts.synthesize("hi");

    expect(bodies[0]).toMatchObject({ model: "m", voice: "v", response_format: "mp3" });
  });

  it("treats a blank key as no key", async () => {
    const { fetchImpl, bodies } = recordingFetch();
    const tts = selectFaceTts({ OPENROUTER_API_KEY: "  " }, { fetch: fetchImpl });

    await tts.synthesize("hi");

    expect(bodies).toEqual([]);
  });

  it("rejects an unknown format", () => {
    expect(() => selectFaceTts({ OPENROUTER_API_KEY: "key", TTS_FORMAT: "ogg" })).toThrow(
      "TTS_FORMAT must be mp3 or pcm",
    );
  });
});
