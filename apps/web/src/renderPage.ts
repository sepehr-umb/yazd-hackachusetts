import type { AssistantState } from "@mahmood/contracts";
import { createFaceAnimator, createFaceRenderer } from "./face";
import { MOUTH_LEAD_SECONDS } from "./face/lipSync";
import { createOfflineSpectrum, type OfflineSpectrum } from "./face/offlineSpectrum";
import { createStopMotion } from "./face/stopMotion";
import { uniformsFor } from "./face/uniforms";

type Overlay = {
  from: number;
  to: number;
  place: "top" | "bottom" | "center" | "left";
  kicker?: string;
  title?: string;
  caption?: string;
  sub?: string;
  rtl?: boolean;
};

type Scene = {
  fps: number;
  preroll?: number;
  cues: { at: number; state: AssistantState }[];
  audio?: { base64: string; at: number };
  yawSweep?: number;
  shift?: number;
  fadeIn?: number;
  fadeOut?: number;
  duration: number;
  overlays: Overlay[];
};

const FADE_SECONDS = 0.35;

const canvas = document.querySelector<HTMLCanvasElement>("#face");
const layer = document.querySelector<HTMLDivElement>("#overlays");
const curtain = document.querySelector<HTMLDivElement>("#curtain");
if (!canvas || !layer || !curtain) throw new Error("Render page markup is missing");
const renderer = createFaceRenderer(canvas);

async function decode(base64: string): Promise<OfflineSpectrum> {
  const bytes = Uint8Array.from(atob(base64), (c) => c.charCodeAt(0));
  const context = new OfflineAudioContext(1, 1, 48000);
  const buffer = await context.decodeAudioData(bytes.buffer);
  return createOfflineSpectrum(buffer.getChannelData(0), buffer.sampleRate);
}

function buildOverlay(overlay: Overlay) {
  const box = document.createElement("div");
  box.className = `overlay ${overlay.place}`;
  for (const part of ["kicker", "title", "caption", "sub"] as const) {
    const text = overlay[part];
    if (!text) continue;
    const line = document.createElement("div");
    line.className = overlay.rtl && part === "caption" ? `${part} rtl` : part;
    line.textContent = text;
    box.append(line);
  }
  layer?.append(box);
  return box;
}

function fade(time: number, from: number, to: number) {
  return Math.min(1, Math.max(0, Math.min(time - from, to - time) / FADE_SECONDS));
}

function frame(shift: number) {
  if (!canvas) return;
  canvas.style.width = `${100 + 2 * Math.abs(shift)}vw`;
  canvas.style.left = shift < 0 ? `${2 * shift}vw` : "0";
}

function curtainAt(scene: Scene, time: number) {
  const opening = scene.fadeIn ? 1 - Math.min(1, time / scene.fadeIn) : 0;
  const closing = scene.fadeOut ? 1 - Math.min(1, (scene.duration - time) / scene.fadeOut) : 0;
  return Math.max(opening, closing);
}

async function setup(scene: Scene) {
  layer?.replaceChildren();
  frame(scene.shift ?? 0);
  const spectrum = scene.audio ? await decode(scene.audio.base64) : null;
  const boxes = scene.overlays.map((overlay) => ({ overlay, box: buildOverlay(overlay) }));
  const animator = createFaceAnimator({ random: mulberry(7) });
  const stopMotion = createStopMotion();
  const dt = 1 / scene.fps;
  const first = scene.cues[0];
  if (first) animator.apply({ type: "state", state: first.state });
  for (let t = 0; t < (scene.preroll ?? 0); t += dt) animator.update(dt, null);
  let previous = -1;

  return (index: number, paint = true) => {
    const time = index * dt;
    for (const cue of scene.cues) {
      if (cue.at > previous && cue.at <= time) animator.apply({ type: "state", state: cue.state });
    }
    previous = time;
    const audioTime = scene.audio ? time - scene.audio.at : -1;
    const heard = audioTime + MOUTH_LEAD_SECONDS;
    const audio = spectrum && heard >= 0 ? spectrum.at(heard) : null;
    const face = animator.update(dt, audio);
    const sweep = scene.yawSweep ? scene.yawSweep * Math.sin(time * 0.9) : 0;
    const held = stopMotion.frame(uniformsFor({ ...face, headYaw: face.headYaw + sweep }, time));
    if (paint) renderer.render(held);
    for (const { overlay, box } of boxes)
      box.style.opacity = String(fade(time, overlay.from, overlay.to));
    if (curtain) curtain.style.opacity = String(curtainAt(scene, time));
  };
}

function mulberry(seed: number) {
  let a = seed;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

let draw: ((index: number, paint?: boolean) => void) | null = null;
Object.assign(window, {
  setupScene: async (scene: Scene) => {
    draw = await setup(scene);
  },
  drawFrame: (index: number, paint?: boolean) => draw?.(index, paint),
  renderReady: true,
});
