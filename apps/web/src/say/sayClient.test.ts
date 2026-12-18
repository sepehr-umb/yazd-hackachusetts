import { describe, expect, it } from "vitest";
import { createSayClient } from "./sayClient";

function fakeFetch(reply: { status?: number; body: unknown }) {
  const calls: Array<{ url: string; init: RequestInit }> = [];
  const fetchImpl: typeof fetch = async (input, init) => {
    calls.push({ url: String(input), init: init ?? {} });
    return new Response(JSON.stringify(reply.body), {
      status: reply.status ?? 200,
      headers: { "content-type": "application/json" },
    });
  };
  return { fetchImpl, calls };
}

describe("createSayClient", () => {
  it("posts the text to /say and returns the voice url", async () => {
    const { fetchImpl, calls } = fakeFetch({ body: { audioUrl: "/speech/abc" } });
    const client = createSayClient({ fetch: fetchImpl });

    const url = await client.say("salam");

    expect(url).toBe("/speech/abc");
    expect(calls[0]?.url).toBe("/say");
    expect(calls[0]?.init.method).toBe("POST");
    expect(calls[0]?.init.headers).toEqual({ "content-type": "application/json" });
    expect(JSON.parse(String(calls[0]?.init.body))).toEqual({ text: "salam" });
  });

  it("throws the server's error message when it fails", async () => {
    const { fetchImpl } = fakeFetch({ status: 502, body: { error: "voice rejected" } });
    const client = createSayClient({ fetch: fetchImpl });

    await expect(client.say("salam")).rejects.toThrow("voice rejected");
  });

  it("throws when the reply has no voice url", async () => {
    const { fetchImpl } = fakeFetch({ body: { nope: true } });
    const client = createSayClient({ fetch: fetchImpl });

    await expect(client.say("salam")).rejects.toThrow();
  });
});
