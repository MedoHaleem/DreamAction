/**
 * Paints the campaign's portraits, keepsakes, told dreams and scenes with gflow (Nano Banana), from the words in
 * docs/campaign/paintings.json, and packs them for the game. Images use the daily quota, not credits.
 *
 *   node scripts/build-campaign-paintings.mjs            paints what is missing
 *   node scripts/build-campaign-paintings.mjs <stem> …   paints these again
 *   node scripts/build-campaign-paintings.mjs --pack     only packs what assets/campaign-raw holds
 *
 * The raw pictures stay in assets/campaign-raw, the packed ones go to src/assets/campaign/<stem>.webp.
 */
import { spawnSync } from "node:child_process";
import { copyFileSync, existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const [raw, game] = ["assets/campaign-raw", "src/assets/campaign"].map((folder) => path.join(root, folder));
const { kinds, style, never, items } = JSON.parse(readFileSync(path.join(root, "docs/campaign/paintings.json"), "utf8"));
const { project } = JSON.parse(readFileSync(path.join(root, "docs/arena/levels/references.json"), "utf8"));
const args = process.argv.slice(2);
const only = args.filter((arg) => !arg.startsWith("--"));
const unknown = only.filter((stem) => !items.some((item) => item.stem === stem));
if (unknown.length) {
  console.error(`Not in paintings.json: ${unknown.join(", ")}`);
  process.exit(1);
}

const kindOf = (stem) => kinds[stem.split("_")[0]];
const rawOf = (stem) => existsSync(raw) && readdirSync(raw).find((name) => path.parse(name).name === stem);
const wanted = args.includes("--pack") ? [] : items.filter(({ stem }) => (only.length ? only.includes(stem) : !rawOf(stem)));
mkdirSync(raw, { recursive: true });

let failed = [];
if (wanted.length) {
  const out = mkdtempSync(path.join(tmpdir(), "campaign-paintings-"));
  const prompts = wanted.map(({ stem, subject, ref }) => {
    const { aspect, frame, light } = kindOf(stem);
    const text = [style, light, frame, `Subject: ${subject}`, ...(ref ? ["The reference picture only shows who this person is: keep the face, age, hair or scarf and clothes, and paint them anew as a living person in the painting style above, not as a model sheet."] : []), never].join(" ");
    return { text, aspect_ratio: aspect, model: "nano2", output_filename: stem, ...(ref && { ref: path.join(root, ref) }) };
  });
  const config = path.join(out, "paintings.json");
  writeFileSync(config, JSON.stringify({ project, prompts }, null, 2));
  console.log(`Painting ${wanted.map(({ stem }) => stem).join(", ")}: about half a minute each.`);
  const run = spawnSync(process.env.GFLOW_BIN ?? "gflow", ["run", "--config", config, "--output-dir", out],
    { encoding: "utf8", env: { ...process.env, GFLOW_CLI_UPDATE_CHECK: "0", PYTHONIOENCODING: "utf-8", COLUMNS: "600" } });
  if (run.error) throw run.error;
  writeFileSync(path.join(out, "gflow.log"), `${run.stdout}\n${run.stderr}`);
  for (const { stem } of wanted) {
    const found = readdirSync(out).find((name) => name.startsWith(`${stem}_0.`));
    if (found) copyFileSync(path.join(out, found), path.join(raw, `${stem}${path.extname(found)}`));
    else failed.push(stem);
  }
  if (failed.length) console.error(`Not painted (gflow exit ${run.status}): ${failed.join(", ")}\n${`${run.stdout}\n${run.stderr}`.trim().split("\n").slice(-8).join("\n")}`);
}

const PACK = "import sys\nfrom PIL import Image, ImageOps\n[source, target, w, h] = sys.argv[1:]\nImageOps.fit(Image.open(source).convert('RGB'), (int(w), int(h)), Image.LANCZOS).save(target, quality=80, method=6)";
for (const { stem, size = kindOf(stem).size } of items) {
  const from = rawOf(stem);
  if (!from || (!args.includes("--pack") && !wanted.some((item) => item.stem === stem))) continue;
  const packed = spawnSync("python", ["-c", PACK, path.join(raw, from), path.join(game, `${stem}.webp`), ...size.map(String)], { encoding: "utf8" });
  if (packed.status !== 0) failed.push(`${stem} (${packed.stderr.trim().split("\n").at(-1)})`);
  else console.log(`${stem}.webp`);
}
process.exitCode = failed.length ? 1 : 0;
