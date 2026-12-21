# yazd face

> This face now has its own repo: **[sepehr-umb/yazd-face](https://github.com/sepehr-umb/yazd-face)**. Use that one. It has the latest fixes.

CS460 final project. A friendly claymation face for yazd, a voice assistant I'm building for my grandfather. He is nearly blind and speaks Farsi. The face listens, thinks and talks, and its mouth reads the voice itself, so it works in any language.

![The clay face thinking, then answering in Farsi](../../../../docs/face/demo.gif)

**Try it live:** [sepehr-umb.github.io/yazd-hackachusetts](https://sepehr-umb.github.io/yazd-hackachusetts/). Turn your sound on and click **speaking**. To run it yourself, see [Run it](#run-it).

Everything you see is one WebGL2 fragment shader. There are no meshes, no textures and no image files. The head, hair, eyes, teeth, shirt and thought bubble are all signed distance fields, raymarched per pixel.

## Run it

There are three ways in. Pick the first one that fits.

| Way                                                  | What you need                 | What works                                                       |
| ---------------------------------------------------- | ----------------------------- | ---------------------------------------------------------------- |
| [Live page](#1-live-page-no-install)                 | A browser                     | Every state, auto cycle, real Farsi and English clips            |
| [Local, no key](#2-local-no-key)                     | Node.js                       | All of the above, plus typing a line (answered with a test clip) |
| [Local, with a key](#3-local-with-an-openrouter-key) | Node.js and an OpenRouter key | All of the above, and he says the exact line you type            |

### Requirements

- **Node.js 22.12 or newer.** Check with `node -v`. Get it at [nodejs.org](https://nodejs.org).
- **A browser with WebGL2.** Any current Chrome, Edge, Firefox or Safari.
- **Sound on.** He talks.

### 1. Live page, no install

Open **[sepehr-umb.github.io/yazd-hackachusetts](https://sepehr-umb.github.io/yazd-hackachusetts/)**.

### 2. Local, no key

```bash
git clone -b face-3d https://github.com/sepehr-umb/yazd-hackachusetts.git
cd yazd-hackachusetts
npm install
npm run face
```

`npm run face` starts a small face server and opens the face in your browser. If no tab opens, go to **http://localhost:5173/dev.html**. Use that address, not the plain `localhost:5173` link Vite prints, which is the rest of the yazd app. Stop it with Ctrl+C.

### 3. Local, with an OpenRouter key

Do step 2, but first create a file named `.env` in the repo folder with one line:

```bash
OPENROUTER_API_KEY=your-key-here
```

Then run `npm run face`. The server says which mode it's in when it starts. Typed lines now use Gemini text to speech (`google/gemini-3.8-flash-tts`, voice `Charon`). To change it, add `TTS_MODEL`, `TTS_VOICE` or `TTS_FORMAT` to `.env`.

⚠ Each typed line is a paid OpenRouter request.

### Use it

| Control                                                        | What it does                                                                                   |
| -------------------------------------------------------------- | ---------------------------------------------------------------------------------------------- |
| **idle**, **listening**, **thinking**, **speaking**, **error** | Shows that state. **speaking** plays a real voice clip, Farsi then English on the next press   |
| **auto cycle**                                                 | Runs through every state on its own, 5 seconds each                                            |
| Text box + Enter                                               | He thinks while the voice is made, then says your line. Farsi or English both work. Local only |

⚠ Browsers block sound until you click the page. Click any button once first.

### Tests

```bash
npm test
```

Runs over a thousand tests in under a minute. No browser or key needed.

### If something goes wrong

| Problem                                          | Fix                                                                                                                                                                                               |
| ------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `npm install` fails or Vite says Node is too old | Install Node.js 22.12 or newer                                                                                                                                                                    |
| The page is blank                                | Your browser has WebGL2 off. Try Chrome                                                                                                                                                           |
| No sound                                         | Click a button first, and check the tab isn't muted                                                                                                                                               |
| Typing a line shows an error                     | Without a key that's the test clip failing to load: check the face server is running in the terminal. With a key, the message under the box comes from OpenRouter, usually a bad key or no credit |
| `EADDRINUSE` on port 8787                        | Something else is using port 8787, often another copy of the server. Close it and run `npm run face` again                                                                                        |

To render the face to video one exact frame at a time, see [tools/face-video](../../../../tools/face-video/README.md).

## How it works

```
assistant events ─▶ faceAnimator ─▶ face params ─▶ stopMotion ─▶ uniforms ─▶ fragment shader
voice audio ─────▶ lipSync ──────┘   (mouth, blink,    (holds poses     (uMouthOpen,
                                      gaze, brows,       at 15 fps)       uBlink, uDots…)
                                      head, thought)
```

TypeScript decides what the face is doing. The shader only draws it. Every TypeScript step is a pure function, so it is tested without a GPU.

### Rendering

- **Geometry.** The head is built from ellipsoids, capsules and round cones, blended with smooth minimum (`smin`) and carved with smooth maximum (`smax`). The nose is a round-cone ridge on an ellipsoid base. The lips are two mirrored wings with a cupid's bow. The eyelids, jaw and lip corners move with uniforms.
- **Raymarching.** Sphere tracing, up to 140 steps, with a hit threshold that grows with distance. Normals come from the tetrahedron technique: four SDF samples instead of six.
- **Materials.** `map()` returns a distance and a material id. Skin, lips, eyes, hair, brows, teeth, mouth, tongue, shirt, bubble and dots each get their own color and surface.
- **Lighting.** A warm key light, a cool fill and a rim light. Soft shadows from a second march toward the key light, with a jittered start to stop banding. Five-tap ambient occlusion. Wrap lighting and a red scatter band on skin fake subsurface scattering.
- **Color.** A vignette, the ACES filmic tonemap curve, then gamma.

### Claymation

- **Clay surface.** The normal is bumped by a height field: broad lumps, thumb presses, grain, tool streaks and fingerprints, all from 3D value noise (`shader/clay.ts`). The surface itself wobbles a little too.
- **Boil.** The noise is offset by a new random seed on every held pose. Real stop-motion clay never sits perfectly still between frames, and this copies that.
- **Stop-motion timing.** `stopMotion.ts` holds every pose for two frames, so the face animates at 15 fps ("on twos") while the page still runs at 60.

### Animation

- **States.** Each assistant state maps to an expression: brows, eyelids, gaze and smile (`expression.ts`). Changes blend over time instead of snapping (`blend.ts`).
- **Life.** Random blinks, eye saccades and a slow head sway (`blink.ts`, `motion.ts`). The head nods a little with the mouth while it talks.
- **Thought bubble.** While the assistant waits on the AI, a clay cloud pops in with a small overshoot. Its dots count up and loop: . .. ... . (`thoughtBubble.ts`, `shader/thoughtBubble.ts`).

![The clay face thinking, with a clay thought bubble showing three dots](../../../../docs/face/thinking.png)

### Lip sync

The mouth is driven by the sound, not a transcript. Each frame, the Web Audio `AnalyserNode` spectrum is turned into vowel formants:

- **F1** (the first resonance) opens the jaw. /a/ is high F1, /i/ and /u/ are low.
- **F2** picks the lips. High F2 spreads them for /i/ and /e/. Low F2 rounds them for /u/ and /o/.
- **Hiss** above 3.5 kHz keeps the teeth together for s and sh.

Formants are physics, not language, so the same mapping reads Farsi and English. The mouth leads the audio by 70 ms, because real lips move before the sound comes out. The full write-up, with what I learned from uLipSync, Rhubarb and Google's xrblocks, is in [docs/lip-sync.md](../../../../docs/lip-sync.md).

## How it got here

![Four versions: flat 2D, first 3D head, human sculpt, claymation](../../../../docs/face/evolution.png)

1. **Flat 2D.** A cartoon emoji face drawn with 2D distance functions.
2. **First 3D head.** Raymarched and lit, but it read as a mask.
3. **Human sculpt.** Rebuilt from a frontal wireframe reference. It looked real enough to be creepy.
4. **Claymation.** Out of the uncanny valley on purpose. Stylized proportions, a hand-made surface and stop-motion timing make the flaws look like a choice.

## Challenges

- **Vowels from a browser spectrum.** The analyser gives 8-bit bytes with no phase. The strong voice fundamental dragged F1 down for /e/ and /o/. I fixed it by tracing the tops of the harmonics to recover the vocal-tract envelope.
- **Noise before speech.** The first loud frame set the volume scale, so background noise made the mouth flap. I measured real TTS audio (speech peaks near −20 dB, noise at −60 to −77 dB) and set a −55 dB floor.
- **Shadow banding.** Soft shadows striped the neck and shirt. A jittered start, smaller steps and the classic penumbra estimator fixed it.
- **Seams.** Mirrored blends that crossed the center line left a crease down the forehead. The blends were reworked so each side stays on its side.
- **The uncanny valley.** The more human the face got, the worse it felt. Claymation solved it.
- **Render speed.** Offline renders run on a CPU software renderer at about 2.5 s per 1080p frame. The video tool renders scenes in parallel and joins them with ffmpeg.

## Files

| File                                                                  | Job                                               |
| --------------------------------------------------------------------- | ------------------------------------------------- |
| `faceShader.ts`                                                       | Joins the shader pieces into the fragment shader  |
| `shader/primitives.ts`                                                | SDF shapes, smooth min and max, rotations, noise  |
| `shader/headGeometry.ts`                                              | Head, nose, lips, mouth, teeth, eyelids, `map()`  |
| `shader/clay.ts`                                                      | Clay height field, wobble and bumped normals      |
| `shader/clayPieces.ts`                                                | Hair and eyebrows                                 |
| `shader/thoughtBubble.ts`                                             | Cloud, trail and dots                             |
| `shader/materials.ts`                                                 | Colors per material                               |
| `shader/lighting.ts`                                                  | Marching, normals, shadows, occlusion, shading    |
| `faceAnimator.ts`                                                     | Turns assistant events and audio into face params |
| `speechFeatures.ts`, `levelTracker.ts`, `mouthShape.ts`, `lipSync.ts` | Lip sync                                          |
| `stopMotion.ts`                                                       | 15 fps pose holds and boil seed                   |
| `uniforms.ts`                                                         | Face params to shader uniforms                    |
| `faceRenderer.ts`, `faceLoop.ts`                                      | WebGL2 setup and the frame loop                   |

The face server behind `npm run face` is in `apps/server/src/face/`. It only turns text into speech.

Every TypeScript module has a test next to it. The project has over a thousand tests, written test-first.

## What's next

- Run it live on the phone with the real assistant.
- Tune the shader for a phone GPU.
- More expressions.

## References

- Inigo Quilez, [distance functions](https://iquilezles.org/articles/distfunctions/), [smooth minimum](https://iquilezles.org/articles/smin/), [soft shadows](https://iquilezles.org/articles/rmshadows/) and [normals for an SDF](https://iquilezles.org/articles/normalsSDF/).
- Krzysztof Narkowicz, [ACES filmic tone mapping curve](https://knarkowicz.wordpress.com/2016/01/06/aces-filmic-tone-mapping-curve/).
- [uLipSync](https://github.com/hecomi/uLipSync), [Rhubarb Lip Sync](https://github.com/DanielSWolf/rhubarb-lip-sync) and [Google xrblocks](https://github.com/google/xrblocks) for lip sync approaches. No code was copied.

## Credits

- **Author:** Sepehr.
- **Course:** CS460 Computer Graphics at UMass Boston, taught by Professor Daniel Haehn.
- **Voice:** the Farsi and English clips are made with Google Gemini text to speech through OpenRouter.
- **AI use:** I built this with Claude (Anthropic) as an AI coding assistant. It wrote and reviewed code, tests and documentation with me, helped research lip sync, and drafted this README and the slides. I directed the design, chose the look and checked every result.
