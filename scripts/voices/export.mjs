import { existsSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { runnerImport } from "vite";
import { CAST, SPELLED } from "./cast.mjs";
import { notebook } from "./notebook.mjs";

/**
 * Writes assets/voices-raw/voices.ipynb: every line of the campaign with its direction, and the cells that record them with Fish Audio S2 Pro in Colab.
 *
 *   node scripts/voices/export.mjs            one sample line for each speaker
 *   node scripts/voices/export.mjs --all      the whole script
 */
const here = path.dirname(fileURLToPath(import.meta.url));
const { module } = await runnerImport(path.join(here, "../../src/game/campaign/voices.ts"));

const lines = new Map();
const TAGGED = readFileSync(path.join(here, "tagged.txt"), "utf8").split(/\r?\n/).filter((line) => line && !line.startsWith("#")).map((line) => /^(\w+): (.+)$/.exec(line).slice(1));
const tagged = new Map(TAGGED.map(([who, said]) => [module.voiceKey({ who, text: said.replace(/\[[^\]]*\] ?/g, "") }), said]));
for (const { who, text } of module.spokenLines()) {
  const key = module.voiceKey({ who, text });
  const said = tagged.get(key) ?? `[${CAST[who].manner}] ${text}`;
  lines.set(key, { who, text, say: SPELLED.reduce((so, [word, sound]) => so.replace(word, sound), said) });
}
const stale = [...tagged].filter(([key]) => !lines.has(key));
if (stale.length) console.log(`Tagged, but no longer in the script:\n${stale.map(([, said]) => `  ${said}`).join("\n")}`);
console.log(`${tagged.size - stale.length} of ${lines.size} lines have emotion tags`);
if (!process.argv.includes("--all")) {
  const heard = new Set();
  // Long enough to judge a voice by, and not in a whisper, which hides it.
  for (const [key, { who, text, say }] of lines) if (heard.has(who) || text.length < 60 || say.startsWith("[whisper")) lines.delete(key); else heard.add(who);
}
// The approved auditions travel along, since a Colab machine starts empty. They are not in git, so neither is the notebook.
const clips = {};
for (const [who, { take }] of Object.entries(CAST)) {
  const clip = path.join(here, "../../assets/voices-raw/auditions", `${who}-${take}.flac`);
  if (existsSync(clip)) clips[`${who}-${take}`] = readFileSync(clip).toString("base64");
}
writeFileSync(path.join(here, "../../assets/voices-raw/voices.ipynb"), notebook(CAST, Object.fromEntries(lines), clips));
const count = {};
for (const { who } of lines.values()) count[who] = (count[who] ?? 0) + 1;
console.log(`${lines.size} lines, ${[...lines.values()].reduce((sum, { text }) => sum + text.length, 0)} letters`, count);
