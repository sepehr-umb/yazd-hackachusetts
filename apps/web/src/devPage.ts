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
import { createSayClient } from "./say/sayClient";
import { sayLine } from "./say/sayLine";
import { createSpeechPlayer } from "./speech/speechPlayer";

const ON_PAGES = import.meta.env.MODE === "pages";
const VOICES = ["fa", "en"].map((name) => `${import.meta.env.BASE_URL}voices/${name}.wav`);
const DWELL_MS = 5000;

const canvas = document.querySelector<HTMLCanvasElement>("#face");
const controls = document.querySelector<HTMLDivElement>("#controls");
const form = document.querySelector<HTMLFormElement>("#say");
const line = document.querySelector<HTMLInputElement>("#line");
const status = document.querySelector<HTMLParagraphElement>("#status");
const sayButton = form?.querySelector("button");
if (!canvas || !controls || !form || !line || !status || !sayButton)
  throw new Error("Dev page markup is missing");

const animator = createFaceAnimator();
const source = createFakeEventSource({ dwellMs: DWELL_MS, voices: VOICES });
const speech = createSpeechPlayer({
  events: source,
  context: new AudioContext(),
  settings: { get: () => defaultSettings },
  onFinished: () => {
    if (autoButton.getAttribute("aria-pressed") !== "true") source.show("idle");
  },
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

const client = createSayClient();

if (ON_PAGES) {
  line.disabled = true;
  sayButton.disabled = true;
  line.placeholder = "Typing a line needs the local server. See the README.";
}

form.addEventListener("submit", (event) => {
  event.preventDefault();
  const text = line.value.trim();
  if (text === "") return;
  setAuto(false);
  status.textContent = "";
  sayButton.disabled = true;
  void sayLine(text, { source, client }).then((problem) => {
    status.textContent = problem ?? "";
    sayButton.disabled = false;
  });
});

source.subscribe(handle);

startFaceLoop({
  animator,
  renderer: createFaceRenderer(canvas),
  getAudio: speech.frame,
  requestFrame: (callback) => requestAnimationFrame(callback),
  cancelFrame: (handle) => cancelAnimationFrame(handle),
});

setAuto(true);
