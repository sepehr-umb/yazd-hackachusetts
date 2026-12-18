import {
  assistantStates,
  defaultSettings,
  type AssistantEvent,
  type AssistantState,
} from "@mahmood/contracts";
import {
  createFakeEventSource,
  createFaceAnimator,
  createFaceRenderer,
  startFaceLoop,
} from "./face";
import { createSpeechPlayer } from "./speech/speechPlayer";

const VOICES = ["/voices/fa.wav", "/voices/en.wav"];
const DWELL_MS = 5000;

const canvas = document.querySelector<HTMLCanvasElement>("#face");
const controls = document.querySelector<HTMLDivElement>("#controls");
if (!canvas || !controls) throw new Error("Dev page markup is missing");

const animator = createFaceAnimator();
const source = createFakeEventSource({ dwellMs: DWELL_MS, voices: VOICES });
const speech = createSpeechPlayer({
  events: source,
  context: new AudioContext(),
  settings: { get: () => defaultSettings },
});

const stateButtons = new Map<AssistantState, HTMLButtonElement>();
const autoButton = document.createElement("button");

function showState(state: AssistantState) {
  for (const [name, button] of stateButtons)
    button.setAttribute("aria-pressed", String(name === state));
}

function setAuto(on: boolean) {
  autoButton.setAttribute("aria-pressed", String(on));
  if (on) source.start();
  else source.stop();
}

function handle(event: AssistantEvent) {
  animator.apply(event);
  if (event.type === "state") showState(event.state);
}

for (const state of assistantStates) {
  const button = document.createElement("button");
  button.textContent = state;
  button.addEventListener("click", () => {
    setAuto(false);
    source.show(state);
  });
  stateButtons.set(state, button);
  controls.append(button);
}

autoButton.textContent = "auto cycle";
autoButton.addEventListener("click", () =>
  setAuto(autoButton.getAttribute("aria-pressed") !== "true"),
);
controls.append(autoButton);

source.subscribe(handle);

startFaceLoop({
  animator,
  renderer: createFaceRenderer(canvas),
  getAudio: speech.frame,
  requestFrame: (callback) => requestAnimationFrame(callback),
  cancelFrame: (handle) => cancelAnimationFrame(handle),
});

setAuto(true);
