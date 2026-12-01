import { spawn } from "node:child_process";
import { readFileSync, renameSync } from "node:fs";
import { dirname, resolve } from "node:path";
import puppeteer from "puppeteer-core";

const [sceneFile, outFile, pageUrl = "http://localhost:5173/render.html"] = process.argv.slice(2);
const scene = JSON.parse(readFileSync(sceneFile, "utf8"));
const width = scene.width ?? 1920;
const height = scene.height ?? 1080;
const frames = Math.round(scene.duration * scene.fps);
if (scene.audio?.file) {
  scene.audio.base64 = readFileSync(resolve(dirname(sceneFile), scene.audio.file)).toString(
    "base64",
  );
}

const browser = await puppeteer.launch({
  executablePath: process.env.CHROME_PATH ?? "/usr/bin/google-chrome",
  args: [
    "--no-sandbox",
    "--use-angle=swiftshader",
    "--enable-unsafe-swiftshader",
    "--ignore-gpu-blocklist",
  ],
});
const page = await browser.newPage();
page.on("pageerror", (error) => console.error("page error:", error.message));
await page.setViewport({ width, height });
await page.goto(pageUrl, { waitUntil: "networkidle0" });
await page.waitForFunction("window.renderReady === true");
await page.evaluate((s) => window.setupScene(s), scene);

if (process.env.STILLS) {
  const wanted = process.env.STILLS.split(",").map(Number);
  const last = Math.max(...wanted);
  for (let i = 0; i <= last; i++) {
    await page.evaluate((index, paint) => window.drawFrame(index, paint), i, wanted.includes(i));
    if (wanted.includes(i))
      await page.screenshot({
        path: outFile.replace(/\.\w+$/, `-${i}.jpg`),
        type: "jpeg",
        quality: 92,
      });
  }
  await browser.close();
  process.exit(0);
}

const temp = outFile.replace(/\.mp4$/, ".partial.mp4");
const ffmpeg = spawn(
  "ffmpeg",
  [
    "-loglevel",
    "error",
    "-y",
    "-f",
    "image2pipe",
    "-framerate",
    String(scene.fps),
    "-i",
    "-",
    "-c:v",
    "libx264",
    "-crf",
    "18",
    "-preset",
    "veryfast",
    "-pix_fmt",
    "yuv420p",
    temp,
  ],
  { stdio: ["pipe", "inherit", "inherit"] },
);

const started = Date.now();
for (let i = 0; i < frames; i++) {
  await page.evaluate((index) => window.drawFrame(index), i);
  const jpeg = await page.screenshot({ type: "jpeg", quality: 92 });
  if (!ffmpeg.stdin.write(jpeg))
    await new Promise((resolve) => ffmpeg.stdin.once("drain", resolve));
  if (i % 30 === 0)
    console.log(
      `${outFile}: frame ${i}/${frames} (${((Date.now() - started) / (i + 1)).toFixed(0)} ms/frame)`,
    );
}
ffmpeg.stdin.end();
const code = await new Promise((resolve) => ffmpeg.on("close", resolve));
await browser.close();
if (code !== 0) throw new Error(`ffmpeg exited ${code}`);
renameSync(temp, outFile);
console.log(`${outFile}: done`);
