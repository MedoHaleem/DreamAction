/**
 * Reproducible custom upgrade card art generator for Dream.
 *
 * Uses a SINGLE sequential `gflow run --config <config.json> --output-dir <out>` batch
 * (never `gflow image t2i`, never parallel gflow processes).
 *
 * Usage:
 *   node scripts/build-upgrade-art.mjs                # Generate all missing artworks in one batch
 *   node scripts/build-upgrade-art.mjs --dry-run      # Preview manifest & selected items
 *   node scripts/build-upgrade-art.mjs --only lamplighter,mirror --force  # Repaint specific cards
 *   node scripts/build-upgrade-art.mjs --force        # Regenerate all 12 cards
 */
import { spawnSync } from "node:child_process";
import { copyFileSync, existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { parseArgs } from "node:util";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const outDir = path.join(root, "assets", "upgrades-raw");
const manifestPath = path.join(outDir, "batch.json");

const { values } = parseArgs({
  options: {
    "dry-run": { type: "boolean", default: false },
    force: { type: "boolean", default: false },
    only: { type: "string" },
    project: { type: "string" },
    model: { type: "string" },
    "gflow-bin": { type: "string" },
    "python-bin": { type: "string", default: "python" },
  },
});

const stop = (message, code = 1) => {
  console.error(message);
  process.exit(code);
};

if (!existsSync(manifestPath)) {
  stop(`Manifest not found: ${manifestPath}`);
}

const manifest = JSON.parse(readFileSync(manifestPath, "utf8"));
const project = values.project ?? manifest.project;
const model = values.model ?? manifest.model ?? "nano2";
const defaultGflowBin = existsSync("C:/Users/Medo/.local/bin/gflow.exe")
  ? "C:/Users/Medo/.local/bin/gflow.exe"
  : "gflow";
const gflowBin = values["gflow-bin"] ?? process.env.GFLOW_BIN ?? defaultGflowBin;
const pythonBin = values["python-bin"];

if (!project) {
  stop("Missing gflow project UUID in batch.json or --project.");
}

const onlyFilter = values.only
  ? new Set(
      values.only
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean)
        .map((s) => (s.startsWith("upgrade_") ? s.slice("upgrade_".length) : s)),
    )
  : null;

const selected = manifest.items.filter((item) => {
  if (onlyFilter && !onlyFilter.has(item.id) && !onlyFilter.has(item.stem)) {
    return false;
  }
  const dest = path.join(outDir, `${item.stem}.jpg`);
  if (!values.force && existsSync(dest)) {
    return false;
  }
  return true;
});

if (onlyFilter) {
  const knownIds = new Set(manifest.items.flatMap((i) => [i.id, i.stem]));
  const unknown = [...onlyFilter].filter((id) => !knownIds.has(id));
  if (unknown.length) {
    stop(`Unknown --only upgrade ID(s): ${unknown.join(", ")}`);
  }
}

console.log(
  `[upgrade-art] Manifest: ${manifest.items.length} total, ${selected.length} to paint (model=${model}, project=${project})`,
);

if (values["dry-run"]) {
  for (const item of manifest.items) {
    const dest = path.join(outDir, `${item.stem}.jpg`);
    const status = selected.includes(item)
      ? existsSync(dest)
        ? "REPAINT"
        : "PAINT"
      : existsSync(dest)
        ? "KEEP"
        : "SKIP";
    console.log(`  [${status.padEnd(7)}] ${item.stem}.jpg — ${item.name} (${item.aspect_ratio ?? manifest.aspect_ratio})`);
  }
  console.log(`[dry-run] gflow binary: ${gflowBin}`);
  process.exit(0);
}

if (selected.length === 0) {
  console.log("[upgrade-art] All selected artworks already exist. Use --force to repaint.");
  process.exit(0);
}

const workDir = mkdtempSync(path.join(tmpdir(), "dream-upgrade-art-"));
const configPath = path.join(workDir, "config.json");
const prompts = selected.map((item) => ({
  text: item.prompt,
  aspect_ratio: item.aspect_ratio ?? manifest.aspect_ratio ?? "3:4",
  model,
  output_filename: item.stem,
}));
writeFileSync(configPath, JSON.stringify({ project, prompts }, null, 2));

console.log(
  `[upgrade-art] Running single sequential gflow batch for ${selected.length} artwork(s) in ${workDir}...`,
);

const run = spawnSync(gflowBin, ["run", "--config", configPath, "--output-dir", workDir], {
  encoding: "utf8",
  env: {
    ...process.env,
    GFLOW_CLI_UPDATE_CHECK: "0",
    PYTHONIOENCODING: "utf-8",
    COLUMNS: "600",
  },
});

if (run.error) {
  stop(`Failed to spawn gflow (${gflowBin}): ${run.error.message}`);
}

const said = `${run.stdout ?? ""}\n${run.stderr ?? ""}`.trim();
writeFileSync(path.join(workDir, "gflow.log"), `${said}\n`);

// Parse gflow's result table (same logic as scripts/reference-views.mjs)
const rows = new Map(
  said
    .split("\n")
    .map((line) => line.split(/[│|]/).map((cell) => cell.trim()))
    .filter((cells) => /^\d+$/.test(cells[1] ?? "") && cells.length > 5)
    .map((cells) => [
      selected[Number(cells[1])]?.stem,
      { status: cells.at(-3), detail: cells.at(-2) },
    ]),
);

const findOutput = (stem) => {
  const found = readdirSync(workDir).find((entry) => entry.startsWith(`${stem}_0.`));
  return found ? path.join(workDir, found) : undefined;
};

const convertToJpg = (srcPath, destPath) => {
  const py = `
import shutil, sys
from PIL import Image
src, dst = sys.argv[1], sys.argv[2]
with Image.open(src) as im:
    fmt = (im.format or "").upper()
    size = im.size
    mode = im.mode
if fmt == "JPEG" and mode == "RGB":
    shutil.copyfile(src, dst)
    print(f"{size[0]}x{size[1]} (JPEG copied)")
else:
    with Image.open(src) as im:
        im.convert("RGB").save(dst, format="JPEG", quality=95, subsampling=0)
    print(f"{size[0]}x{size[1]} ({fmt}->JPEG)")
`;
  const res = spawnSync(pythonBin, ["-c", py, srcPath, destPath], { encoding: "utf8" });
  if (res.status !== 0) {
    throw new Error(`Pillow conversion failed for ${srcPath}: ${res.stderr || res.stdout}`);
  }
  return res.stdout.trim();
};

const succeeded = [];
const failed = [];
const replacedDir = path.join(workDir, "replaced");

for (const item of selected) {
  const outFile = findOutput(item.stem);
  const row = rows.get(item.stem);
  const rowStatus = row?.status ?? (run.status === 0 ? "OK" : "FAIL");
  if (rowStatus === "OK" && outFile) {
    const dest = path.join(outDir, `${item.stem}.jpg`);
    if (existsSync(dest)) {
      mkdirSync(replacedDir, { recursive: true });
      copyFileSync(dest, path.join(replacedDir, `${item.stem}.jpg`));
    }
    const info = convertToJpg(outFile, dest);
    succeeded.push({ item, info });
    console.log(`  [SAVED] ${item.stem}.jpg (${info})`);
  } else {
    const reason = row?.detail ?? (outFile ? `status=${rowStatus}` : "no output generated");
    failed.push({ item, reason });
  }
}

if (run.status === 4 || run.status === 47 || run.status === 10) {
  const kind =
    run.status === 10
      ? "BOT CHECK (exit 10 — DO NOT RETRY!)"
      : `QUOTA / RATE LIMIT (exit ${run.status} — STOP IMMEDIATELY)`;
  console.error(`\n[STOP] gflow halted with ${kind}`);
  console.error(`  Succeeded (${succeeded.length}): ${succeeded.map((s) => s.item.stem).join(", ") || "none"}`);
  console.error(`  Unpainted (${failed.length}): ${failed.map((f) => f.item.stem).join(", ") || "none"}`);
  console.error(`  Log: ${path.join(workDir, "gflow.log")}`);
  console.error("  Last output lines:");
  for (const line of said.split("\n").slice(-15)) console.error(`    ${line}`);
  process.exit(run.status);
}

if (failed.length > 0 || run.status !== 0) {
  console.error(`\n[ERROR] gflow exit ${run.status}.`);
  console.error(`  Succeeded (${succeeded.length}): ${succeeded.map((s) => s.item.stem).join(", ") || "none"}`);
  for (const { item, reason } of failed) {
    console.error(`  Failed: ${item.stem} — ${reason}`);
  }
  console.error(`  Log: ${path.join(workDir, "gflow.log")}`);
  for (const line of said.split("\n").slice(-12)) console.error(`    ${line}`);
  process.exit(run.status || 1);
}

console.log(`\n[upgrade-art] Done! Saved ${succeeded.length}/${selected.length} artwork(s) to ${path.relative(root, outDir)}.`);
console.log(`[upgrade-art] gflow log: ${path.join(workDir, "gflow.log")}`);
