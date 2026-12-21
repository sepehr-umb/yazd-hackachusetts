import { createFaceServer } from "./faceServer";
import { selectFaceTts } from "./selectFaceTts";

const DEFAULT_PORT = 8787;

const port = Number(process.env.PORT) || DEFAULT_PORT;
const hasKey = Boolean(process.env.OPENROUTER_API_KEY?.trim());
const app = createFaceServer({ tts: selectFaceTts(process.env) });

await app.listen({ port, host: "127.0.0.1" });
console.log("Open the face at http://localhost:5173/dev.html");
console.log(
  hasKey
    ? `Face server on port ${port}, speaking typed lines with OpenRouter.`
    : `Face server on port ${port}, no OPENROUTER_API_KEY, so typed lines play a test clip.`,
);
