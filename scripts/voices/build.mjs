import { execFile } from "node:child_process";
import { existsSync, readdirSync, rmSync, statSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { promisify } from "node:util";
import { runnerImport } from "vite";

/**
 * Turns the takes from Colab into what the game plays: silence trimmed, equally loud, mono MP3 at the best variable rate but two.
 * Unpack voices.zip into assets/voices-raw first. Recordings of lines that nobody says any more are removed.
 *
 *   node scripts/voices/build.mjs
 */
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const raw = path.join(root, "assets/voices-raw/lines");
const out = path.join(root, "src/assets/voices");
const { module } = await runnerImport(path.join(root, "src/game/campaign/voices.ts"));
const wanted = new Set(module.spokenLines().map(module.voiceKey));

for (const name of readdirSync(out)) if (name.endsWith(".mp3") && !wanted.has(name.slice(0, -4))) rmSync(path.join(out, name));
const missing = [];
let bytes = 0;
const run = promisify(execFile);
const TRIM = "silenceremove=start_periods=1:start_threshold=-45dB:start_silence=0.03";
const CUT = `${TRIM},areverse,${TRIM.replace("0.03", "0.12")},areverse`;
const LOUD = "loudnorm=I=-18:TP=-2:LRA=20";

async function build(key) {
  const take = path.join(raw, `${key}.flac`);
  const file = path.join(out, `${key}.mp3`);
  if (!existsSync(take)) {
    if (!existsSync(file)) missing.push(key);
    return;
  }
  // Measured first and then turned up as a whole: in one go, loudnorm would pump the quiet and the loud words of a line towards each other.
  const { stderr } = await run("ffmpeg", ["-hide_banner", "-i", take, "-af", `${CUT},${LOUD}:print_format=json`, "-f", "null", "-"]);
  const heard = JSON.parse(stderr.slice(stderr.lastIndexOf("{"), stderr.lastIndexOf("}") + 1));
  const gain = Math.min(-18 - heard.input_i, -2 - heard.input_tp + 4);
  const limit = "alimiter=limit=0.794:attack=2:release=60:level=disabled";
  await run("ffmpeg", ["-v", "error", "-y", "-i", take, "-af", `${CUT},volume=${gain.toFixed(2)}dB,${limit},aresample=44100`, "-ac", "1", "-q:a", "2", file]);
  bytes += statSync(file).size;
}

const queue = [...wanted];
await Promise.all(Array.from({ length: 6 }, async () => {
  while (queue.length) await build(queue.shift());
}));
console.log(`${wanted.size - missing.length} of ${wanted.size} lines have a voice, ${(bytes / 1e6).toFixed(1)} MB written`);
if (missing.length) console.log(`missing: ${missing.join(" ")}`);
