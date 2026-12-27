/**
 * Paints the concept art of the expanded levels with gflow, from docs/arena/levels/expanded/<level>-concepts.json:
 * [{ "name": "train-mail-car", "ref": "docs/arena/levels/train-play.png", "prompt": "…" }, …]. One gflow job at a time.
 *
 *   node scripts/level-concepts.mjs [level or picture…]      paints what is missing
 *   node scripts/level-concepts.mjs --again <picture…>       paints these once more; the old one is kept as <name>.before.jpg
 *
 * Writes <name>.jpg (1,600 px wide) beside the plans. Stops when the day's quota is used up, or gflow is taken for a robot.
 */
import { spawnSync } from "node:child_process";
import { copyFileSync, existsSync, mkdtempSync, readdirSync, readFileSync, renameSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";

const FOLDER = "docs/arena/levels/expanded";
const again = process.argv.includes("--again");
const wanted = process.argv.slice(2).filter((one) => !one.startsWith("--"));
const { model, project } = JSON.parse(readFileSync("docs/arena/levels/references.json", "utf8"));
const jobs = readdirSync(FOLDER).filter((file) => file.endsWith("-concepts.json")).flatMap((file) => {
  const level = file.replace("-concepts.json", "");
  return JSON.parse(readFileSync(path.join(FOLDER, file), "utf8")).map((one) => ({ ...one, level }));
}).filter(({ name, level }) => !wanted.length || wanted.includes(name) || wanted.includes(level));

let failed = 0;
for (const [i, { name, ref, prompt, aspect = "16:9" }] of jobs.entries()) {
  const file = path.join(FOLDER, `${name}.jpg`);
  if (existsSync(file) && !again) continue;
  const out = mkdtempSync(path.join(tmpdir(), "level-concept-"));
  // gflow turns down a reference it has had before: a pixel more or less makes it a new one.
  const own = path.join(out, `ref-${name}.jpg`);
  spawnSync("ffmpeg", ["-y", "-loglevel", "error", "-i", ref, "-vf", `crop=iw-${2 + (i % 7) * 2}:ih-${2 + (Date.now() % 9) * 2}`, "-q:v", "3", own]);
  const { status, stdout, stderr } = spawnSync("gflow", ["image", "i2i", prompt, "--ref", existsSync(own) ? own : ref, "--model", model, "--aspect", aspect, "--project", project, "--out", path.join(out, "made")],
    { encoding: "utf8", env: { ...process.env, GFLOW_CLI_UPDATE_CHECK: "0", GFLOW_CLI_AGENT_CENTRIC_COMPOSER: "1", PYTHONIOENCODING: "utf-8" } });
  const made = existsSync(path.join(out, "made")) ? readdirSync(path.join(out, "made")).find((entry) => /\.(png|jpe?g|webp)$/i.test(entry)) : undefined;
  if (status === 0 && made) {
    if (existsSync(file)) renameSync(file, path.join(FOLDER, `${name}.before.jpg`));
    const { status: cut } = spawnSync("ffmpeg", ["-y", "-loglevel", "error", "-i", path.join(out, "made", made), "-vf", "scale=1600:-2", "-q:v", "3", file]);
    if (cut !== 0) copyFileSync(path.join(out, "made", made), file);
    console.log(`painted ${name}`);
  } else {
    failed += 1;
    console.log(`MISSING ${name}: exit ${status}\n${(stderr || stdout || "").trim().split("\n").slice(-6).join("\n")}`);
  }
  rmSync(out, { recursive: true, force: true });
  if ([4, 10, 47].includes(status)) process.exit(status);
}
process.exitCode = failed ? 1 : 0;
