import type { FakeEventSource } from "../face/fakeEventSource";
import type { SayClient } from "./sayClient";

export type SayLineDeps = {
  source: Pick<FakeEventSource, "show" | "speak">;
  client: SayClient;
};

export async function sayLine(text: string, { source, client }: SayLineDeps) {
  source.show("thinking");
  try {
    source.speak(await client.say(text));
    return undefined;
  } catch (error) {
    source.show("error");
    return error instanceof Error ? error.message : String(error);
  }
}
