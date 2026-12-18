import { strings } from "@mahmood/strings";
import { errorMessageOf } from "../request/errorMessageOf";

export type SayClient = { say(text: string): Promise<string> };

export type SayClientConfig = { fetch?: typeof fetch; url?: string };

function audioUrlOf(payload: unknown): string | undefined {
  const url = (payload as { audioUrl?: unknown } | null)?.audioUrl;
  return typeof url === "string" ? url : undefined;
}

export function createSayClient({
  fetch: fetchImpl = (input, init) => fetch(input, init),
  url = "/say",
}: SayClientConfig = {}): SayClient {
  return {
    async say(text) {
      const response = await fetchImpl(url, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ text }),
      });
      const payload: unknown = await response.json();
      if (!response.ok) throw new Error(errorMessageOf(payload));
      const audioUrl = audioUrlOf(payload);
      if (audioUrl === undefined) throw new Error(strings.request.unexpectedResponse);
      return audioUrl;
    },
  };
}
