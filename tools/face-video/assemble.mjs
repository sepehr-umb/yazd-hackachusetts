import { execFileSync } from "node:child_process";
import { readFileSync, renameSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";

const [scenesDir, clipsDir, outFile] = process.argv.slice(2);
const order = readFileSync(join(scenesDir, "order.txt"), "utf8").split(/\s+/).filter(Boolean);

let start = 0;
const voices = [];
for (const name of order) {
  const sceneFile = join(scenesDir, `${name}.json`);
  const scene = JSON.parse(readFileSync(sceneFile, "utf8"));
  if (scene.audio?.file) {
    voices.push({
      file: resolve(dirname(sceneFile), scene.audio.file),
      at: start + scene.audio.at,
    });
  }
  start += scene.duration;
}

const list = join(clipsDir, "concat.txt");
writeFileSync(list, order.map((name) => `file '${resolve(clipsDir, `${name}.mp4`)}'`).join("\n"));
const silent = join(clipsDir, "silent.mp4");
execFileSync("ffmpeg", [
  "-loglevel",
  "error",
  "-y",
  "-f",
  "concat",
  "-safe",
  "0",
  "-i",
  list,
  "-c",
  "copy",
  silent,
]);

const inputs = voices.flatMap((voice) => ["-i", voice.file]);
const delayed = voices.map(
  (voice, i) => `[${i + 1}]aresample=48000,adelay=${Math.round(voice.at * 1000)}:all=1,apad[v${i}]`,
);
const mix = `${voices.map((_, i) => `[v${i}]`).join("")}amix=inputs=${voices.length}:normalize=0,atrim=duration=${start},pan=stereo|c0=c0|c1=c0,loudnorm=I=-16:TP=-1.5[voice]`;
const temp = outFile.replace(/\.mp4$/, ".partial.mp4");
execFileSync("ffmpeg", [
  "-loglevel",
  "error",
  "-y",
  "-i",
  silent,
  ...inputs,
  "-filter_complex",
  [...delayed, mix].join(";"),
  "-map",
  "0:v",
  "-map",
  "[voice]",
  "-c:v",
  "copy",
  "-c:a",
  "aac",
  "-b:a",
  "192k",
  "-movflags",
  "+faststart",
  temp,
]);
renameSync(temp, outFile);
console.log(`${outFile}: ${start.toFixed(1)}s`);
