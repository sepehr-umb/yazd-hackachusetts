# Face video

Renders the yazd face to video offline, one exact frame at a time. The render page steps the real face animator at 30 fps and feeds it spectrum frames computed from a voice clip, so the lip sync matches the audio exactly no matter how slow the GPU is.

## Setup

```bash
npm install
cd tools/face-video && npm install
```

Chrome must be installed. Set `CHROME_PATH` if it is not at `/usr/bin/google-chrome`.

## Render

Start the web dev server in one terminal:

```bash
npm run dev -w @mahmood/web
```

Render each scene in another:

```bash
cd tools/face-video
mkdir -p out
for s in $(cat scenes/order.txt); do node render-scene.mjs scenes/$s.json out/$s.mp4 http://localhost:5173/render.html; done
node assemble.mjs scenes out out/yazd-face.mp4
```

`s02_before` shows the old 2D face. Render it from a worktree of commit `7e00f50` with `render.html` and `src/renderPage.ts` copied in.

Preview single frames before a full render:

```bash
STILLS=60,150 node render-scene.mjs scenes/s04_states.json out/s04.jpg http://localhost:5173/render.html
```

## Swap the voice

`audio/fa.wav` and `audio/en.wav` are espeak-ng placeholders. Replace them with real TTS clips of the same lines, adjust `duration` and `audio.at` in `s05_farsi.json` and `s06_english.json` if the clips are longer, rerender those two scenes, and run `assemble.mjs` again.

## Scene file

| Field               | Meaning                                                                |
| ------------------- | ---------------------------------------------------------------------- |
| `duration`, `fps`   | Length in seconds and frame rate                                       |
| `preroll`           | Seconds the animator runs before frame 0 so the expression has settled |
| `cues`              | `{ at, state }` assistant state changes                                |
| `audio`             | `{ file, at }` voice clip and when it starts                           |
| `yawSweep`          | Extra slow head turn, in radians                                       |
| `shift`             | Moves the head right (positive) or left, in vw, to make room for text  |
| `fadeIn`, `fadeOut` | Fade from or to black, in seconds                                      |
| `overlays`          | Text cards: `place` is `top`, `bottom`, `center` or `left`             |
