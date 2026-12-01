import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const envFile = join(here, "../../.env");
const fileEnv = Object.fromEntries(
  (existsSync(envFile) ? readFileSync(envFile, "utf8") : "")
    .split("\n")
    .map((line) => line.match(/^\s*([A-Z_]+)\s*=\s*(.*?)\s*$/))
    .filter(Boolean)
    .map(([, key, value]) => [key, value.replace(/^["']|["']$/g, "")]),
);
const env = { ...fileEnv, ...process.env };
mkdirSync(join(here, "audio"), { recursive: true });

const apiKey = env.OPENROUTER_API_KEY;
if (!apiKey) throw new Error("OPENROUTER_API_KEY is missing from .env");
const model = env.TTS_MODEL || "google/gemini-3.8-flash-tts";
const voice = process.env.VOICE || env.TTS_VOICE || "Charon";
const format = env.TTS_FORMAT || "pcm";

const lines = {
  fa: "سلام! من یزد هستم. به کی زنگ بزنم؟",
  en: "I understand any language, and my face follows my voice.",
};

function pcmToWav(pcm) {
  const header = Buffer.alloc(44);
  header.write("RIFF", 0);
  header.writeUInt32LE(36 + pcm.length, 4);
  header.write("WAVEfmt ", 8);
  header.writeUInt32LE(16, 16);
  header.writeUInt16LE(1, 20);
  header.writeUInt16LE(1, 22);
  header.writeUInt32LE(24000, 24);
  header.writeUInt32LE(48000, 28);
  header.writeUInt16LE(2, 32);
  header.writeUInt16LE(16, 34);
  header.write("data", 36);
  header.writeUInt32LE(pcm.length, 40);
  return Buffer.concat([header, pcm]);
}

for (const [name, text] of Object.entries(lines)) {
  const response = await fetch("https://openrouter.ai/api/v1/audio/speech", {
    method: "POST",
    headers: { authorization: `Bearer ${apiKey}`, "content-type": "application/json" },
    body: JSON.stringify({ model, input: text, voice, response_format: format }),
  });
  if (!response.ok) throw new Error(`${name}: ${response.status} ${await response.text()}`);
  const bytes = Buffer.from(await response.arrayBuffer());
  const file = join(here, "audio", format === "pcm" ? `${name}.wav` : `${name}.mp3`);
  writeFileSync(file, format === "pcm" ? pcmToWav(bytes) : bytes);
  console.log(`wrote ${file}`);
}
