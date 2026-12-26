/**
 * Paints the pose boards of `boards-queue.json` (written by paint_boards.py) into `boards/`, a few at a time:
 * node docs/arena/levels/paint_boards.mjs [name…]. What is there already, or whose creature has no views yet, is left out.
 * One gflow job runs at a time for a profile: do not start it while another one paints.
 */
import { spawnSync } from "node:child_process";
import { copyFileSync, existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";
const here = "docs/arena/levels";
const { project, model } = JSON.parse(readFileSync(`${here}/references.json`, "utf8"));
const wanted = process.argv.slice(2);
const refOf = (name) => path.resolve(`docs/campaign/reference/views/nightmare-${name}/three-quarter.jpg`);
const queue = JSON.parse(readFileSync(`${here}/boards-queue.json`, "utf8")).filter(({ name, of }) => (!wanted.length || wanted.includes(name) || wanted.includes(of)) && !existsSync(`${here}/boards/${name}.png`) && existsSync(refOf(of)));
mkdirSync(`${here}/boards`, { recursive: true });
const out = path.join(os.tmpdir(), "dream-boards");
mkdirSync(out, { recursive: true });
for (let i = 0; i < queue.length; i += 4) {
  const some = queue.slice(i, i + 4);
  writeFileSync(`${out}/batch.json`, JSON.stringify({ project, prompts: some.map(({ name, prompt, of }) => ({ text: prompt, aspect_ratio: "16:9", model, output_filename: name, ref: refOf(of) })) }));
  const { status, stdout, stderr } = spawnSync("gflow", ["run", "--config", `${out}/batch.json`, "--output-dir", out], { encoding: "utf8", env: { ...process.env, GFLOW_CLI_UPDATE_CHECK: "0", GFLOW_CLI_AGENT_CENTRIC_COMPOSER: "1", PYTHONIOENCODING: "utf-8", COLUMNS: "400" } });
  for (const { name } of some) {
    const file = readdirSync(out).find((one) => one.startsWith(`${name}_0.`));
    if (file) copyFileSync(`${out}/${file}`, `${here}/boards/${name}.png`);
    console.log(file ? "saved" : "MISSING", name);
  }
  if (status !== 0) console.log("exit", status, `${stdout}\n${stderr}`.trim().split("\n").slice(-6).join("\n").slice(0, 1500));
  // Out of quota, or taken for a robot: stop, as gflow asks.
  if ([4, 10, 47].includes(status)) process.exit(status);
}
