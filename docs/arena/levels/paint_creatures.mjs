/**
 * Paints the flat views of every creature of the levels, one after another, with `scripts/reference-views.mjs`:
 * node docs/arena/levels/paint_creatures.mjs [name…]. What is there already is left out. Words and heights are in creatures.json.
 */
import { spawnSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
const { style, creatures } = JSON.parse(readFileSync("docs/arena/levels/creatures.json", "utf8"));
const wanted = process.argv.slice(2);
for (const { name, height, page, thing } of creatures) {
  if (wanted.length && !wanted.includes(name)) continue;
  const id = `nightmare-${name}`;
  if (["front", "side", "back", "three-quarter"].every((view) => existsSync(`docs/campaign/reference/views/${id}/${view}.jpg`))) continue;
  console.log(`=== ${name} ${new Date().toISOString()}`);
  const { status } = spawnSync(process.execPath, ["scripts/reference-views.mjs", id, `${thing}, ${style}`, "--height", String(height), "--views", "front,side,back,three-quarter", ...(page ? ["--page", page] : [])], { stdio: "inherit", env: { ...process.env, GFLOW_CLI_AGENT_CENTRIC_COMPOSER: "1" } });
  console.log(`=== ${name} exit ${status}`);
}
