import { eventsUrl } from "./events/eventsUrl";
import { createLiveEventSource } from "./events/liveEventSource";
import { browserStorage, createProfileStore } from "./profile/profileStore";
import { createRecordingClient } from "./request/recordingClient";
import { createRequestClient } from "./request/requestClient";
import { createSettingsStore } from "./settings/settingsStore";
import { createSpeechPlayer } from "./speech/speechPlayer";
import { mountSurfaces } from "./surfaces/mountSurfaces";
import { defaultSettings, surfaceRegistry } from "./surfaces/registry";
import { playChime } from "./voice/chime";
import { createMicrophone } from "./voice/microphone";

const root = document.querySelector<HTMLElement>("#app");
if (!root) throw new Error("Page markup is missing #app");

const audioContext = new AudioContext();
const sessionQuery = `?session=${crypto.randomUUID()}`;
const events = createLiveEventSource({ url: eventsUrl(location) + sessionQuery });
const settings = createSettingsStore({ events, storage: localStorage });
const speech = createSpeechPlayer({ events, context: audioContext, settings });
const microphone = createMicrophone({
  context: audioContext,
  getUserMedia: (constraints) => navigator.mediaDevices.getUserMedia(constraints),
  createRecorder: (stream) => new MediaRecorder(stream),
});

const profileStore = createProfileStore(browserStorage(() => localStorage));
const getLanguage = () => profileStore.get().language;
const fetchWithSettings: typeof fetch = (input, init) => {
  const headers = new Headers(init?.headers);
  headers.set("x-yazd-settings", JSON.stringify(settings.get()));
  return fetch(input, { ...init, headers });
};

mountSurfaces({
  registry: surfaceRegistry,
  settings: defaultSettings,
  root,
  context: {
    events,
    requests: createRequestClient({ getLanguage, url: "/request" + sessionQuery, fetch: fetchWithSettings }),
    recordings: createRecordingClient({ getLanguage, url: "/audio" + sessionQuery, fetch: fetchWithSettings }),
    microphone,
    chime: (kind) => playChime(audioContext, kind),
    speech,
    profile: profileStore,
    settings,
  },
});

events.start();
