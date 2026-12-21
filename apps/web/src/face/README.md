# yazd face

CS460 final project. A friendly claymation face for yazd, a voice assistant I'm building for my grandfather. He is nearly blind and speaks Farsi. The face listens, thinks and talks, and its mouth reads the voice itself, so it works in any language.

![The clay face thinking, then answering in Farsi](../../../../docs/face/demo.gif)

**Try it live:** [sepehr-umb.github.io/yazd-hackachusetts](https://sepehr-umb.github.io/yazd-hackachusetts/). Turn your sound on and click **speaking**. The live page plays real Farsi and English clips. Typing your own line needs the local server (below).

Everything you see is one WebGL2 fragment shader. There are no meshes, no textures and no image files. The head, hair, eyes, teeth, shirt and thought bubble are all signed distance fields, raymarched per pixel.

## Run it

```bash
npm install
npm run dev -w @mahmood/web
```

Open `http://localhost:5173/dev.html`. The buttons switch the face between states (idle, listening, thinking, speaking). "auto cycle" runs through them on its own.

Turn your sound on. Every time the face speaks, it plays a real voice clip, Farsi then English, through the same speech player and lip sync the app uses. Browsers block sound until you click the page, so click any button first.

### Make him say anything

Type a line in the box at the top and press Enter. He thinks while the voice is made, then says it. This needs the server too, so run both:

```bash
npm run dev
```

The server turns the text into speech with `POST /say`. With `OPENROUTER_API_KEY`, `TTS_MODEL` and `TTS_VOICE` set in `.env`, it uses that voice. Without a key it answers every line with the same test clip, so the page still works.

Tests:

```bash
npm test
```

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

Every TypeScript module has a test next to it. The project has over a thousand tests, written test-first.

## What's next

- Run it live on the phone with the real assistant.
- Tune the shader for a phone GPU.
- More expressions.

## References

- Inigo Quilez, [distance functions](https://iquilezles.org/articles/distfunctions/), [smooth minimum](https://iquilezles.org/articles/smin/), [soft shadows](https://iquilezles.org/articles/rmshadows/) and [normals for an SDF](https://iquilezles.org/articles/normalsSDF/).
- Krzysztof Narkowicz, [ACES filmic tone mapping curve](https://knarkowicz.wordpress.com/2016/01/06/aces-filmic-tone-mapping-curve/).
- [uLipSync](https://github.com/hecomi/uLipSync), [Rhubarb Lip Sync](https://github.com/DanielSWolf/rhubarb-lip-sync) and [Google xrblocks](https://github.com/google/xrblocks) for lip sync approaches. No code was copied.
