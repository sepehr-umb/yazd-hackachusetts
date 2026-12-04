import { existsSync } from "node:fs";
import { fixtureContacts } from "@mahmood/contacts";
import type { FastifyInstance } from "fastify";
import type { Clock } from "./clock/clock";
import { withClock } from "./clock/withClock";
import { withContactResolution } from "./contacts/withContactResolution";
import { createEventHub } from "./events/eventHub";
import { selectLlmClient } from "./llm/selectLlmClient";
import type { Env, LlmClientOptions } from "./llm/selectLlmClient";
import { createOrchestrator, createStubTools } from "./orchestrator";
import { createServer } from "./server";
import { createQuickSettings } from "./settings/quickSettings";
import { withSettings } from "./settings/withSettings";
import { selectStt } from "./stt/selectStt";
import { selectTranslator } from "./translation/selectTranslator";
import { selectTts } from "./tts/selectTts";

export type AppOptions = LlmClientOptions & { idleAfterMs?: number; staticDir?: string };

export function createApp(env: Env, options: AppOptions = {}): FastifyInstance {
  const clock: Clock = { now: () => new Date() };
  const llm = selectLlmClient(env, options);
  const createSessionAssistant = () => {
    const hub = createEventHub();
    const tools = withClock(
      withSettings(withContactResolution(createStubTools().tools, fixtureContacts), hub),
      clock,
    );
    const quickSettings = createQuickSettings(hub, tools);
    return {
      hub,
      orchestrator: quickSettings.wrap(createOrchestrator({ llm, tools, bus: hub })),
      initializeSettings: quickSettings.initialize,
    };
  };
  const staticDir =
    options.staticDir !== undefined && existsSync(options.staticDir) ? options.staticDir : undefined;
  return createServer({
    ...createSessionAssistant(),
    createSessionAssistant,
    apologyLlm: llm,
    stt: selectStt(env, options),
    tts: selectTts(env, options),
    translator: selectTranslator(env, options),
    idleAfterMs: options.idleAfterMs,
    staticDir,
    clock,
  });
}
