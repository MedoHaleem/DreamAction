/**
 * Paints the candles and the ammunition on the glass with gflow, one picture after another in a single batch,
 * from the words in `assets/hud-raw/batch.json`. Then `python scripts/cut-hud-art.py` cuts them out for the game.
 *
 *   node scripts/build-hud-art.mjs                        # what is missing
 *   node scripts/build-hud-art.mjs --only toy,mirror      # these again; the old ones move to a temporary folder
 *
 * It spends the image quota of the user's own Google account. When gflow stops with 4, 47 or 10, stop too:
 * `.claude/skills/model-3d/REFERENCES.md` says what each means.
 */
import { spawnSync } from "node:child_process";
import { copyFileSync, existsSync, mkdtempSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { parseArgs } from "node:util";

const folder = path.join(path.dirname(fileURLToPath(import.meta.url)), "../assets/hud-raw");
const { only } = parseArgs({ options: { only: { type: "string" } } }).values;
const { project, model, items } = JSON.parse(readFileSync(path.join(folder, "batch.json"), "utf8"));
const file = (id) => path.join(folder, `${id}.jpg`);
const asked = only?.split(",");
const strange = asked?.filter((id) => !items.some((item) => item.id === id)) ?? [];
if (strange.length) throw new Error(`Not in batch.json: ${strange}`);
const list = items.filter(({ id }) => (asked ? asked.includes(id) : !existsSync(file(id))));
if (!list.length) {
  console.log("Everything is painted. --only <id> paints one again.");
  process.exit();
}

const out = mkdtempSync(path.join(tmpdir(), "hud-art-"));
const config = path.join(out, "config.json");
writeFileSync(config, JSON.stringify({ project, prompts: list.map(({ id, prompt, aspect_ratio }) => ({ text: prompt, aspect_ratio, model, output_filename: id })) }));
console.log(`Painting ${list.map(({ id }) => id).join(", ")} in ${out}`);
const run = spawnSync(process.env.GFLOW_BIN ?? "gflow", ["run", "--config", config, "--output-dir", out],
  { encoding: "utf8", env: { ...process.env, GFLOW_CLI_UPDATE_CHECK: "0", PYTHONIOENCODING: "utf-8", COLUMNS: "600" } });
if (run.error) throw run.error;
const missing = [];
for (const { id } of list) {
  const found = readdirSync(out).find((entry) => entry.startsWith(`${id}_0.`));
  if (!found) {
    missing.push(id);
    continue;
  }
  if (existsSync(file(id))) copyFileSync(file(id), path.join(out, `replaced-${id}.jpg`));
  const saved = spawnSync("python", ["-c", "import sys; from PIL import Image; Image.open(sys.argv[1]).convert('RGB').save(sys.argv[2], quality=95, subsampling=0)", path.join(out, found), file(id)], { encoding: "utf8" });
  if (saved.status) throw new Error(saved.stderr);
}
console.log(`Saved ${list.length - missing.length} of ${list.length}`);
if (missing.length || run.status) {
  console.error(`gflow exit ${run.status}. Not painted: ${missing.join(", ") || "none"}\n${`${run.stdout}\n${run.stderr}`.trim().split("\n").slice(-15).join("\n")}`);
  process.exit(run.status || 1);
}
