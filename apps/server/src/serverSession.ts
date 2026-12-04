import type { Clock } from "./clock/clock";
import { createConversation } from "./conversation/conversation";
import type { EventHub } from "./events/eventHub";
import type { Orchestrator } from "./orchestrator";
import { createSpeaker } from "./speech/speaker";
import type { SpeechStore } from "./speech/speechStore";
import { createCaptioner } from "./translation/captioner";
import type { ServerDeps } from "./server";

export type SessionAssistant = {
  hub: EventHub;
  orchestrator: Orchestrator;
  initializeSettings?: (header?: string) => void;
};

type SessionDeps = Pick<ServerDeps, "tts" | "translator" | "idleAfterMs"> & {
  assistant: SessionAssistant;
  speech: SpeechStore;
  clock: Clock;
  speechQuery?: string;
  reply: (result: Awaited<ReturnType<Orchestrator["handle"]>>, text: string, language?: string) => Promise<string>;
};

export function createServerSession({
  assistant, speech, clock, tts, translator, idleAfterMs, speechQuery, reply,
}: SessionDeps) {
  const { hub, orchestrator, initializeSettings } = assistant;
  const speaker = createSpeaker({ tts, store: speech, bus: hub, query: speechQuery });
  const captioner = createCaptioner({ translator, bus: hub });
  const conversation = createConversation({ orchestrator, clock });
  let idleTimer: ReturnType<typeof setTimeout> | undefined;
  let queue = Promise.resolve();
  let pending = 0;

  return {
    hub,
    speech,
    get busy() { return pending > 0; },
    close() { clearTimeout(idleTimer); },
    run(read: () => Promise<string> | string, language?: string, settings?: string) {
      pending += 1;
      const result = queue.then(async () => {
        const text = await read();
        initializeSettings?.(settings);
        clearTimeout(idleTimer);
        hub.emit({ type: "transcript", text });
        const [, result] = await Promise.all([
          captioner.announce("user", text),
          conversation.handle(text, language),
        ]);
        const replyText = await reply(result, text, language);
        await Promise.all([
          captioner.announce("assistant", replyText),
          speaker.speak(replyText).catch((error: unknown) => {
            console.error("Speech failed:", error instanceof Error ? error.message : String(error));
          }),
        ]);
        if (idleAfterMs !== undefined) {
          idleTimer = setTimeout(() => hub.emit({ type: "state", state: "idle" }), idleAfterMs);
        }
        return result;
      }).finally(() => { pending -= 1; });
      queue = result.then(() => undefined, () => undefined);
      return result;
    },
  };
}
