import type { AssistantEvent } from "@mahmood/contracts";
import { describe, expect, it } from "vitest";
import { createFakeEventSource } from "../face/fakeEventSource";
import { sayLine } from "./sayLine";

function setup(say: (text: string) => Promise<string>) {
  const source = createFakeEventSource();
  const events: AssistantEvent[] = [];
  source.subscribe((event) => events.push(event));
  return { source, events, client: { say } };
}

describe("sayLine", () => {
  it("thinks while the voice is made, then speaks it", async () => {
    let finish: (url: string) => void = () => {};
    const { source, events, client } = setup(
      () => new Promise<string>((resolve) => (finish = resolve)),
    );

    const done = sayLine("salam", { source, client });
    expect(events).toEqual([{ type: "state", state: "thinking" }]);
    finish("/speech/abc");
    await done;

    expect(events).toEqual([
      { type: "state", state: "thinking" },
      { type: "state", state: "speaking" },
      { type: "speech", audioUrl: "/speech/abc" },
    ]);
  });

  it("shows the error state and returns the message when the voice fails", async () => {
    const { source, events, client } = setup(async () => {
      throw new Error("voice rejected");
    });

    const problem = await sayLine("salam", { source, client });

    expect(problem).toBe("voice rejected");
    expect(events.at(-1)).toEqual({ type: "state", state: "error" });
  });

  it("returns nothing when it speaks", async () => {
    const { source, client } = setup(async () => "/speech/abc");

    expect(await sayLine("salam", { source, client })).toBeUndefined();
  });
});
