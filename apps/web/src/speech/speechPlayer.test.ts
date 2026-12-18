import { describe, expect, it, vi } from "vitest";
import { defaultSettings } from "@mahmood/contracts";
import { MOUTH_LEAD_SECONDS } from "../face/lipSync";
import { setupSpeechPlayer as setup } from "./speechPlayerFixture";

describe("createSpeechPlayer", () => {
  it("has no audio frame before anything is spoken", () => {
    expect(setup().player.frame()).toBeNull();
  });

  it("creates one audio element whose source feeds the analyser and, through a delay, the speakers", async () => {
    const { emit, settle, audios, sourceNodes, analyser, delay, destination } = setup();

    emit({ type: "speech", audioUrl: "/speech/one" });
    await settle();
    emit({ type: "speech", audioUrl: "/speech/two" });
    await settle();

    expect(audios).toHaveLength(1);
    expect(sourceNodes).toHaveLength(1);
    expect(sourceNodes[0]?.element).toBe(audios[0]);
    expect(sourceNodes[0]?.connectedTo).toEqual([analyser, delay]);
    expect(delay.connectedTo).toEqual([destination]);
    expect(analyser.connectedTo).toEqual([]);
    expect(audios[0]?.src).toBe("/speech/two");
    expect(audios[0]?.plays).toBe(2);
  });

  it("delays the voice by the mouth lead so the lips move just before the sound", () => {
    const { delay } = setup();
    expect(delay.delayTime.value).toBe(MOUTH_LEAD_SECONDS);
    expect(MOUTH_LEAD_SECONDS).toBeGreaterThan(0.04);
    expect(MOUTH_LEAD_SECONDS).toBeLessThan(0.12);
  });

  it("reads the spectrum with light smoothing so quick lip closures are not smeared away", () => {
    expect(setup().analyser.smoothingTimeConstant).toBeLessThanOrEqual(0.3);
  });

  it("reports an audio frame while a clip plays and none once it ends", async () => {
    const { player, emit, settle, audios } = setup();
    emit({ type: "speech", audioUrl: "/speech/abc" });
    await settle();

    expect(player.frame()).toEqual({
      bins: new Uint8Array([10, 20, 30, 40]),
      hzPerBin: 48000 / 1024,
    });

    audios[0]?.onended?.();

    expect(player.frame()).toBeNull();
  });

  it("says when a clip finishes", async () => {
    const { emit, settle, audios, finished } = setup();
    emit({ type: "speech", audioUrl: "/speech/abc" });
    await settle();

    expect(finished()).toBe(0);
    audios[0]?.onended?.();
    expect(finished()).toBe(1);
  });

  it("treats a clip the browser refuses to play as finished", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    const { player, emit, finished } = setup({ refuse: () => true });
    emit({ type: "speech", audioUrl: "/speech/abc" });
    await new Promise((resolve) => setTimeout(resolve, 20));

    expect(player.frame()).toBeNull();
    expect(finished()).toBe(1);
  });

  it("keeps playing the new clip when a replaced one is refused", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    const { player, emit, settle, finished } = setup({ refuse: (src) => src === "/speech/one" });
    emit({ type: "speech", audioUrl: "/speech/one" });
    await settle();
    emit({ type: "speech", audioUrl: "/speech/two" });
    await new Promise((resolve) => setTimeout(resolve, 20));

    expect(player.frame()).not.toBeNull();
    expect(finished()).toBe(0);
  });

  it("keeps pitch and uses the speech rate setting for each clip", async () => {
    const { emit, settle, audios } = setup();

    emit({ type: "speech", audioUrl: "/speech/one" });
    await settle();
    emit({ type: "setting_changed", name: "speechRate", value: 0.8 });
    expect(audios[0]?.playbackRate).toBe(defaultSettings.speechRate);
    emit({ type: "speech", audioUrl: "/speech/two" });
    await settle();

    expect(audios[0]?.preservesPitch).toBe(true);
    expect(audios[0]?.rateAtPlay).toEqual([defaultSettings.speechRate, 0.8]);
  });

  it("returns to the default rate for the next clip after a reset", async () => {
    const { emit, settle, audios } = setup();
    emit({ type: "setting_changed", name: "speechRate", value: 0.8 });
    emit({ type: "speech", audioUrl: "/speech/one" });
    await settle();
    emit({ type: "settings_reset" });
    expect(audios[0]?.playbackRate).toBe(0.8);
    emit({ type: "speech", audioUrl: "/speech/two" });
    await settle();

    expect(audios[0]?.rateAtPlay).toEqual([0.8, defaultSettings.speechRate]);
  });

  it("ignores events that are not speech", async () => {
    const { emit, settle, audios } = setup();

    emit({ type: "state", state: "thinking" });
    await settle();

    expect(audios[0]?.plays ?? 0).toBe(0);
  });

  it("stops listening when disposed", () => {
    const { player, listeners } = setup();
    const before = listeners.size;

    player.dispose();

    expect(listeners.size).toBe(before - 1);
  });
});
