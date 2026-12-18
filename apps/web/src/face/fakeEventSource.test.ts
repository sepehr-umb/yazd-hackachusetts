import type { AssistantEvent } from "@mahmood/contracts";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createFakeEventSource } from "./fakeEventSource";

beforeEach(() => vi.useFakeTimers());
afterEach(() => vi.useRealTimers());

function collect(source: ReturnType<typeof createFakeEventSource>) {
  const events: AssistantEvent[] = [];
  source.subscribe((event) => events.push(event));
  return events;
}

describe("createFakeEventSource", () => {
  it("emits the first state as soon as it starts", () => {
    const source = createFakeEventSource({ dwellMs: 1000 });
    const events = collect(source);
    source.start();
    expect(events).toEqual([{ type: "state", state: "idle" }]);
  });

  it("cycles through every state in order and wraps around", () => {
    const source = createFakeEventSource({ dwellMs: 1000 });
    const events = collect(source);
    source.start();
    vi.advanceTimersByTime(5000);
    expect(events.map((event) => event.type === "state" && event.state)).toEqual([
      "idle",
      "listening",
      "thinking",
      "speaking",
      "error",
      "idle",
    ]);
  });

  it("stops emitting once stopped", () => {
    const source = createFakeEventSource({ dwellMs: 1000 });
    const events = collect(source);
    source.start();
    source.stop();
    vi.advanceTimersByTime(5000);
    expect(events).toHaveLength(1);
  });

  it("does not double its pace when started twice", () => {
    const source = createFakeEventSource({ dwellMs: 1000 });
    const events = collect(source);
    source.start();
    source.start();
    vi.advanceTimersByTime(2000);
    expect(events.map((event) => event.type === "state" && event.state)).toEqual([
      "idle",
      "listening",
      "thinking",
    ]);
  });

  it("sends a voice clip each time it starts speaking, taking turns through the clips", () => {
    const source = createFakeEventSource({ dwellMs: 1000, voices: ["/fa.wav", "/en.wav"] });
    const events = collect(source);
    source.start();
    vi.advanceTimersByTime(10000);
    const speeches = events.flatMap((event, i) =>
      event.type === "speech" ? [{ url: event.audioUrl, after: events[i - 1] }] : [],
    );
    expect(speeches).toEqual([
      { url: "/fa.wav", after: { type: "state", state: "speaking" } },
      { url: "/en.wav", after: { type: "state", state: "speaking" } },
    ]);
  });

  it("sends no speech without voice clips", () => {
    const source = createFakeEventSource({ dwellMs: 1000 });
    const events = collect(source);
    source.start();
    vi.advanceTimersByTime(10000);
    expect(events.some((event) => event.type === "speech")).toBe(false);
  });

  it("shows a chosen state and stops the cycle", () => {
    const source = createFakeEventSource({ dwellMs: 1000 });
    const events = collect(source);
    source.start();
    source.show("thinking");
    vi.advanceTimersByTime(5000);
    expect(events).toEqual([
      { type: "state", state: "idle" },
      { type: "state", state: "thinking" },
    ]);
  });

  it("speaks the next clip when speaking is shown", () => {
    const source = createFakeEventSource({ voices: ["/fa.wav", "/en.wav"] });
    const events = collect(source);
    source.show("speaking");
    source.show("speaking");
    expect(events.filter((event) => event.type === "speech")).toEqual([
      { type: "speech", audioUrl: "/fa.wav" },
      { type: "speech", audioUrl: "/en.wav" },
    ]);
  });

  it("speaks a given clip and stops the cycle", () => {
    const source = createFakeEventSource({ dwellMs: 1000, voices: ["/fa.wav"] });
    const events = collect(source);
    source.start();
    source.speak("/speech/abc");
    vi.advanceTimersByTime(5000);
    expect(events).toEqual([
      { type: "state", state: "idle" },
      { type: "state", state: "speaking" },
      { type: "speech", audioUrl: "/speech/abc" },
    ]);
  });

  it("picks the cycle up from the shown state", () => {
    const source = createFakeEventSource({ dwellMs: 1000 });
    const events = collect(source);
    source.show("thinking");
    source.start();
    vi.advanceTimersByTime(1000);
    expect(events.map((event) => event.type === "state" && event.state)).toEqual([
      "thinking",
      "thinking",
      "speaking",
    ]);
  });

  it("stops delivering to a listener that unsubscribed", () => {
    const source = createFakeEventSource({ dwellMs: 1000 });
    const heard: AssistantEvent[] = [];
    const unsubscribe = source.subscribe((event) => heard.push(event));
    source.start();
    unsubscribe();
    vi.advanceTimersByTime(3000);
    expect(heard).toHaveLength(1);
  });
});
