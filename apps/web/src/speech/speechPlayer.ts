import type { AssistantEventSource } from "../events/assistantEventSource";
import type { AudioFrame } from "../face/faceAnimator";
import { MOUTH_LEAD_SECONDS } from "../face/lipSync";
import type { SettingsStore } from "../settings/settingsStore";

export type PlaybackContext = Pick<
  AudioContext,
  | "sampleRate"
  | "destination"
  | "resume"
  | "createAnalyser"
  | "createDelay"
  | "createMediaElementSource"
>;

const ANALYSER_SMOOTHING = 0.25;

export type SpeechPlayerConfig = {
  events: AssistantEventSource;
  context: PlaybackContext;
  settings: Pick<SettingsStore, "get">;
  createAudio?: () => HTMLAudioElement;
  onFinished?: () => void;
};

export type SpeechPlayer = { frame(): AudioFrame | null; dispose(): void };

export function createSpeechPlayer({
  events,
  context,
  settings,
  createAudio = () => new Audio(),
  onFinished = () => {},
}: SpeechPlayerConfig): SpeechPlayer {
  const analyser = context.createAnalyser();
  analyser.smoothingTimeConstant = ANALYSER_SMOOTHING;
  const delay = context.createDelay(MOUTH_LEAD_SECONDS * 2);
  delay.delayTime.value = MOUTH_LEAD_SECONDS;
  delay.connect(context.destination);
  const bins = new Uint8Array(analyser.frequencyBinCount);
  const audio = createAudio();
  const source = context.createMediaElementSource(audio);
  source.connect(analyser);
  source.connect(delay);
  let playing = false;
  let latest = 0;

  const finish = () => {
    playing = false;
    onFinished();
  };

  audio.onended = finish;

  const play = async (audioUrl: string) => {
    const ticket = ++latest;
    await context.resume();
    if (ticket !== latest) return;
    audio.pause();
    audio.src = audioUrl;
    audio.preservesPitch = true;
    audio.playbackRate = settings.get().speechRate;
    playing = true;
    try {
      await audio.play();
    } catch (error) {
      if (ticket === latest) finish();
      throw error;
    }
  };

  const unsubscribe = events.subscribe((event) => {
    if (event.type !== "speech") return;
    play(event.audioUrl).catch((error: unknown) => console.error(error));
  });

  return {
    frame() {
      if (!playing) return null;
      analyser.getByteFrequencyData(bins);
      return { bins, hzPerBin: context.sampleRate / analyser.fftSize };
    },
    dispose() {
      unsubscribe();
      audio.pause();
    },
  };
}
