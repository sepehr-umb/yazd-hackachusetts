import type { Env, LlmClientOptions } from "../llm/selectLlmClient";
import { createOpenRouterTts } from "../tts/openRouterTts";
import { parseFormat } from "../tts/selectTts";
import { createStubTts } from "../tts/stubTts";
import type { Tts } from "../tts/tts";

const FACE_TTS_MODEL = "google/gemini-3.8-flash-tts";
const FACE_TTS_VOICE = "Charon";

export function selectFaceTts(env: Env, options: LlmClientOptions = {}): Tts {
  const apiKey = env.OPENROUTER_API_KEY?.trim();
  if (!apiKey) return createStubTts();
  return createOpenRouterTts({
    apiKey,
    model: env.TTS_MODEL?.trim() || FACE_TTS_MODEL,
    voice: env.TTS_VOICE?.trim() || FACE_TTS_VOICE,
    format: env.TTS_FORMAT?.trim() ? parseFormat(env.TTS_FORMAT) : "pcm",
    fetch: options.fetch,
  });
}
