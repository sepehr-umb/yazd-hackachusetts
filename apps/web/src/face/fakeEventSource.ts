import { assistantStates, type AssistantEvent, type AssistantState } from "@mahmood/contracts";

export type EventListener = (event: AssistantEvent) => void;

export type FakeEventSource = {
  subscribe(listener: EventListener): () => void;
  start(): void;
  stop(): void;
  show(state: AssistantState): void;
  speak(audioUrl: string): void;
};

export function createFakeEventSource({
  dwellMs = 3000,
  voices = [],
}: { dwellMs?: number; voices?: readonly string[] } = {}): FakeEventSource {
  const listeners = new Set<EventListener>();
  let index = 0;
  let spoken = 0;
  let timer: ReturnType<typeof setInterval> | undefined;

  const emit = (event: AssistantEvent) => listeners.forEach((listener) => listener(event));
  const emitCurrentState = () => {
    const state = assistantStates[index] ?? "idle";
    emit({ type: "state", state });
    const voice = voices[spoken % voices.length];
    if (state !== "speaking" || voice === undefined) return;
    spoken++;
    emit({ type: "speech", audioUrl: voice });
  };
  const stop = () => {
    clearInterval(timer);
    timer = undefined;
  };

  return {
    subscribe(listener) {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    start() {
      if (timer !== undefined) return;
      emitCurrentState();
      timer = setInterval(() => {
        index = (index + 1) % assistantStates.length;
        emitCurrentState();
      }, dwellMs);
    },
    stop,
    show(state) {
      stop();
      index = assistantStates.indexOf(state);
      emitCurrentState();
    },
    speak(audioUrl) {
      stop();
      index = assistantStates.indexOf("speaking");
      emit({ type: "state", state: "speaking" });
      emit({ type: "speech", audioUrl });
    },
  };
}
