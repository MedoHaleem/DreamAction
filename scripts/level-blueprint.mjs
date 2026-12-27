/**
 * Draws the blueprint of a level from its plan: the map from above, the heights along the way, how hard it presses, and every beat.
 *
 *   node scripts/level-blueprint.mjs [level…]        all plans in docs/arena/levels/expanded when no level is named
 *
 * Reads docs/arena/levels/expanded/<level>.json and writes <level>.svg and <level>.png beside it. Prints what does not hold
 * together: the length against the one that was asked for, beats without a place, stretches without anything new, tension that never falls.
 * The format is told in docs/arena/levels/EXPANSION.md. The PNG needs Chrome or Edge.
 */
import { spawnSync } from "node:child_process";
import { existsSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { pathToFileURL } from "node:url";

const FOLDER = "docs/arena/levels/expanded";
const CHROME = [process.env.CHROME_PATH, "C:/Program Files/Google/Chrome/Application/chrome.exe", "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe", "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome", "/usr/bin/google-chrome"].find((file) => file && existsSync(file));

const INK = "#241f33";
const TONE = { kept: ["#e6e2da", "#8d8698"], new: ["#cfe3f5", "#2f6ea5"], changed: ["#f6e3bd", "#a97717"] };
const HEAT = { quiet: "#4f8f6b", travel: "#5b7fa8", puzzle: "#8a63b0", fight: "#c8622d", set: "#b0344b", boss: "#7d1128" };
const esc = (text) => String(text).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
const n = (v) => Number(v.toFixed(1));

const lengths = (way) => {
  const at = [0];
  for (let i = 1; i < way.length; i++) at.push(at[i - 1] + Math.hypot(way[i].x - way[i - 1].x, way[i].y - way[i - 1].y, way[i].z - way[i - 1].z));
  return at;
};
const placeAt = (way, at, s) => {
  const i = Math.min(way.length - 2, Math.max(0, at.findIndex((v, k) => k > 0 && v >= s) - 1));
  const k = Math.max(0, Math.min(1, (s - at[i]) / Math.max(1e-6, at[i + 1] - at[i])));
  return { x: way[i].x + (way[i + 1].x - way[i].x) * k, y: way[i].y + (way[i + 1].y - way[i].y) * k, z: way[i].z + (way[i + 1].z - way[i].z) * k };
};
const wrap = (text, most) => {
  const lines = [""];
  for (const word of String(text).split(/\s+/)) {
    if ((lines.at(-1) + word).length > most && lines.at(-1)) lines.push("");
    lines[lines.length - 1] += `${word} `;
  }
  return lines.map((line) => line.trim());
};

function check(plan, long) {
  const said = [];
  const { from } = plan;
  if (from && long < from.long * 2.85) said.push(`only ${(long / from.long).toFixed(2)} times as long as it was (${long.toFixed(0)} of ${(from.long * 3).toFixed(0)} m)`);
  if (from && long > from.long * 3.4) said.push(`${(long / from.long).toFixed(2)} times as long as it was: more than was asked for`);
  let last = 0;
  let hot = 0;
  const ideas = new Set();
  for (const beat of plan.beats) {
    if (!(beat.at >= 0 && beat.at <= long + 0.5)) said.push(`${beat.id}: its place ${beat.at} is not on the way`);
    if (beat.at - last > 48) said.push(`${(beat.at - last).toFixed(0)} m without anything new before ${beat.id}`);
    if (beat.at < last) said.push(`${beat.id} comes before the beat that is listed ahead of it`);
    if (ideas.has(beat.idea)) said.push(`${beat.id} repeats an idea`);
    ideas.add(beat.idea);
    hot = beat.heat >= 6 && beat.kind !== "boss" ? hot + 1 : 0;
    if (hot === 4) said.push(`four hard beats in a row up to ${beat.id}: nothing to breathe`);
    last = beat.at;
  }
  if (!plan.beats.some(({ kind }) => kind === "quiet")) said.push("no quiet beat");
  if (!plan.sights?.length) said.push("nothing large is seen from afar");
  if (!plan.loops?.length) said.push("no loop and no way back into a known place");
  plan.parts.slice(1).forEach(({ at, name }, i) => {
    const wide = at - plan.parts[i].at;
    if (wide > (plan.level === "shuttered" ? 150 : 95)) said.push(`${plan.parts[i].name} is ${wide.toFixed(0)} m long: a fall costs too much (${name} begins too late)`);
  });
  return said;
}

function draw(plan) {
  const { path: way, places, beats, parts } = plan;
  const at = lengths(way);
  const long = at.at(-1);
  const corners = places.flatMap((p) => {
    if (p.shape === "ring") return [[p.x - p.r, p.z - p.r], [p.x + p.r, p.z + p.r]];
    if (p.shape === "poly") return p.points;
    const [s, c] = [Math.sin(p.turn ?? 0), Math.cos(p.turn ?? 0)];
    return [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => [p.x + a * p.hw * c + b * p.hd * s, p.z - a * p.hw * s + b * p.hd * c]);
  }).concat(way.map(({ x, z }) => [x, z]));
  const box = [Math.min(...corners.map(([x]) => x)) - 8, Math.max(...corners.map(([x]) => x)) + 8, Math.min(...corners.map(([, z]) => z)) - 8, Math.max(...corners.map(([, z]) => z)) + 8];
  // The longer side lies across the sheet. Seen from above with +z up, +x is to the left: his left stays his left.
  const lies = box[3] - box[2] > (box[1] - box[0]) * 1.15;
  const [across, up] = lies ? [box[3] - box[2], box[1] - box[0]] : [box[1] - box[0], box[3] - box[2]];
  const W = 1760;
  const scale = Math.min((W - 80) / across, 900 / up);
  const mapHigh = up * scale;
  const P = lies ? (x, z) => [40 + (z - box[2]) * scale, 130 + (x - box[0]) * scale] : (x, z) => [40 + (box[1] - x) * scale, 130 + (box[3] - z) * scale];
  const out = [];
  const text = (x, y, words, size = 13, more = "") => out.push(`<text x="${n(x)}" y="${n(y)}" font-size="${size}"${/\bfill=/.test(more) ? "" : ` fill="${INK}"`} ${more}>${esc(words)}</text>`);

  text(40, 44, plan.title, 28, 'font-weight="700"');
  wrap(plan.idea, 190).forEach((line, i) => text(40, 70 + i * 18, line, 14));
  const [ring, order] = [(p) => p.kind ?? "new", ["kept", "changed", "new"]];
  for (const p of [...places].sort((a, b) => (a.y ?? 0) - (b.y ?? 0))) {
    const [fill, line] = TONE[ring(p)];
    const look = `fill="${fill}" fill-opacity=".86" stroke="${line}" stroke-width="1.4"${p.goes ? ' stroke-dasharray="6 4"' : ""}`;
    if (p.shape === "ring") {
      const [cx, cy] = P(p.x, p.z);
      out.push(`<circle cx="${n(cx)}" cy="${n(cy)}" r="${n(p.r * scale)}" ${look}/>`);
      if (p.inner) out.push(`<circle cx="${n(cx)}" cy="${n(cy)}" r="${n(p.inner * scale)}" fill="#fff" stroke="${line}"/>`);
      continue;
    }
    const [s, c] = [Math.sin(p.turn ?? 0), Math.cos(p.turn ?? 0)];
    const points = p.shape === "poly" ? p.points : [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => [p.x + a * p.hw * c + b * p.hd * s, p.z - a * p.hw * s + b * p.hd * c]);
    out.push(`<polygon points="${points.map(([x, z]) => P(x, z).map(n).join(",")).join(" ")}" ${look}/>`);
  }
  for (const { from, to, label } of plan.sights ?? []) {
    const [a, b] = [P(from.x, from.z), P(to.x, to.z)];
    out.push(`<line x1="${n(a[0])}" y1="${n(a[1])}" x2="${n(b[0])}" y2="${n(b[1])}" stroke="#2c7a7b" stroke-width="1.6" stroke-dasharray="3 6" marker-end="url(#see)"><title>${esc(label)}</title></line>`);
  }
  for (const { from, to, label } of plan.loops ?? []) {
    const [a, b] = [P(from.x, from.z), P(to.x, to.z)];
    const [mx, my] = [(a[0] + b[0]) / 2 + (b[1] - a[1]) * 0.22, (a[1] + b[1]) / 2 - (b[0] - a[0]) * 0.22];
    out.push(`<path d="M${n(a[0])} ${n(a[1])}Q${n(mx)} ${n(my)} ${n(b[0])} ${n(b[1])}" fill="none" stroke="#7b3fa0" stroke-width="2.4" stroke-dasharray="9 5" marker-end="url(#loop)"/>`);
    text((a[0] + 2 * mx + b[0]) / 4, (a[1] + 2 * my + b[1]) / 4 - 4, label, 11, 'fill="#7b3fa0" text-anchor="middle" paint-order="stroke" stroke="#fff" stroke-width="3"');
  }
  out.push(`<polyline points="${way.map(({ x, z }) => P(x, z).map(n).join(",")).join(" ")}" fill="none" stroke="#c89211" stroke-width="3" stroke-linejoin="round" marker-end="url(#way)"/>`);
  for (const p of places) if (p.name) {
    const middle = p.shape === "poly" ? [p.points.reduce((sum, [x]) => sum + x, 0) / p.points.length, p.points.reduce((sum, [, z]) => sum + z, 0) / p.points.length] : [p.x, p.z];
    const [x, y] = P(...middle);
    text(x, y + 16, p.name, 11, 'text-anchor="middle" paint-order="stroke" stroke="#fff" stroke-width="3"');
  }
  const [px, py] = P(way[0].x, way[0].z);
  text(px, py - 12, "START", 12, 'font-weight="700" text-anchor="middle" paint-order="stroke" stroke="#fff" stroke-width="3"');
  beats.forEach((beat, i) => {
    const on = placeAt(way, at, beat.at);
    const [x, y] = P(on.x, on.z);
    out.push(`<circle cx="${n(x)}" cy="${n(y)}" r="10" fill="${HEAT[beat.kind]}" stroke="#fff" stroke-width="1.5"/><text x="${n(x)}" y="${n(y + 4)}" font-size="11" font-weight="700" fill="#fff" text-anchor="middle">${i + 1 + (plan.first ?? 0)}</text>`);
  });
  const by = 130 + mapHigh + 12;
  out.push(`<line x1="40" y1="${n(by)}" x2="${n(40 + 20 * scale)}" y2="${n(by)}" stroke="${INK}" stroke-width="3"/>`);
  text(48 + 20 * scale, by + 4, "20 m", 12);
  let lx = 140 + 20 * scale;
  for (const kind of order) {
    out.push(`<rect x="${n(lx)}" y="${n(by - 8)}" width="16" height="12" fill="${TONE[kind][0]}" stroke="${TONE[kind][1]}"/>`);
    text(lx + 22, by + 3, { kept: "there already", changed: "changed", new: "new" }[kind], 12);
    lx += 130;
  }
  for (const [kind, color] of Object.entries(HEAT)) {
    out.push(`<circle cx="${n(lx)}" cy="${n(by - 2)}" r="6" fill="${color}"/>`);
    text(lx + 10, by + 3, { quiet: "quiet", travel: "on the way", puzzle: "a trick of the place", fight: "fight", set: "set piece", boss: "boss" }[kind], 12);
    lx += 130;
  }

  // Heights and tension along the way.
  const X = (s) => 40 + (s / long) * (W - 80);
  const hy = by + 50;
  const ys = way.map(({ y }) => y);
  const [low, high] = [Math.min(...ys), Math.max(...ys)];
  const H = (y) => hy + 110 - ((y - low) / Math.max(1, high - low)) * 90;
  text(40, hy, `Heights along the ${long.toFixed(0)} m of the way, ${low.toFixed(0)} to ${high.toFixed(0)} m`, 13, 'font-weight="700"');
  out.push(`<polygon points="${X(0)},${hy + 124} ${way.map(({ y }, i) => `${n(X(at[i]))},${n(H(y))}`).join(" ")} ${X(long)},${hy + 124}" fill="#dcd6ea" stroke="${INK}" stroke-width="1.4"/>`);
  const ty = hy + 160;
  text(40, ty, "How hard it presses, beat by beat, 0 to 10", 13, 'font-weight="700"');
  const T = (heat) => ty + 128 - heat * 11;
  beats.forEach((beat, i) => {
    const [x0, x1] = [X(beat.at), X(beats[i + 1]?.at ?? long)];
    out.push(`<rect x="${n(x0)}" y="${n(T(beat.heat))}" width="${n(Math.max(3, x1 - x0 - 1))}" height="${n(beat.heat * 11 + 2)}" fill="${HEAT[beat.kind]}" fill-opacity=".85"/>`);
    text((x0 + Math.max(x0 + 3, x1)) / 2, ty + 144, i + 1 + (plan.first ?? 0), 10, 'text-anchor="middle"');
  });
  parts.forEach(({ name, at: s }, i) => {
    out.push(`<line x1="${n(X(s))}" y1="${hy + 6}" x2="${n(X(s))}" y2="${ty + 152}" stroke="${INK}" stroke-width="1" stroke-dasharray="2 4"/>`);
    text(X(s) + 4, hy + 18 + (i % 2) * 13, `${i + 1} ${name}`, 10.5);
  });

  // Every beat in words, in two columns.
  let y = ty + 184;
  text(40, y, "Beats", 16, 'font-weight="700"');
  const half = Math.ceil(beats.length / 2);
  const wide = (W - 100) / 2;
  let bottom = y;
  [beats.slice(0, half), beats.slice(half)].forEach((some, column) => {
    let row = y + 22;
    const x = 40 + column * (wide + 20);
    some.forEach((beat, k) => {
      const i = column * half + k;
      out.push(`<circle cx="${x + 9}" cy="${n(row - 4)}" r="9" fill="${HEAT[beat.kind]}"/><text x="${x + 9}" y="${n(row)}" font-size="10" font-weight="700" fill="#fff" text-anchor="middle">${i + 1 + (plan.first ?? 0)}</text>`);
      text(x + 26, row, `${beat.name ?? beat.id} · ${Math.round(beat.at)} m${beat.is === "kept" ? "" : ` · ${beat.is ?? "new"}`}`, 12.5, 'font-weight="700"');
      row += 15;
      for (const line of wrap(beat.idea, 128)) {
        text(x + 26, row, line, 11.5);
        row += 14;
      }
      if (beat.who?.length) {
        for (const line of wrap(`Who: ${beat.who.join(", ")}`, 128)) {
          text(x + 26, row, line, 11.5, 'fill="#9b3a17"');
          row += 14;
        }
      }
      row += 7;
    });
    bottom = Math.max(bottom, row);
  });
  const tall = Math.ceil(bottom + 20);
  const arrow = (id, color) => `<marker id="${id}" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto"><path d="M0 0L10 5L0 10z" fill="${color}"/></marker>`;
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${tall}" width="${W}" height="${tall}" font-family="Segoe UI, system-ui, sans-serif">\n<title>Blueprint of ${esc(plan.title)}</title>\n<defs>${arrow("way", "#c89211")}${arrow("see", "#2c7a7b")}${arrow("loop", "#7b3fa0")}</defs>\n<rect width="${W}" height="${tall}" fill="#fff"/>\n${out.join("\n")}\n</svg>\n`;
  return { svg, long, tall, W };
}

const wanted = process.argv.slice(2);
const names = readdirSync(FOLDER).filter((file) => file.endsWith(".json") && !file.endsWith("-concepts.json")).map((file) => file.slice(0, -5)).filter((name) => !wanted.length || wanted.includes(name));
if (!names.length) {
  console.error(`No plan in ${FOLDER}${wanted.length ? ` for ${wanted.join(", ")}` : ""}`);
  process.exit(1);
}
/** One chapter of a plan whose `nights` lie above one another: its own stretch of the way, and the places on it. */
function nightOf(plan, i) {
  const at = lengths(plan.path);
  const [from, to] = [plan.nights[i].at, plan.nights[i + 1]?.at ?? at.at(-1)];
  const way = [{ ...placeAt(plan.path, at, from) }, ...plan.path.filter((_, k) => at[k] > from + 0.1 && at[k] < to - 0.1), { ...placeAt(plan.path, at, to) }];
  const all = lengths(way);
  const steps = Array.from({ length: Math.ceil((to - from) / 1.5) }, (_, k) => placeAt(way, all, k * 1.5));
  const on = (p) => steps.some(({ x, y, z }) => Math.abs(y - (p.y ?? 0)) < 2.5 && Math.abs(x - p.x) < (p.r ?? p.hw) + 1 && Math.abs(z - p.z) < (p.r ?? p.hd) + 1);
  const cut = (list) => list.filter((one) => one.at >= from - 0.1 && one.at < to - 0.1).map((one) => ({ ...one, at: Math.max(0, one.at - from) }));
  const places = plan.places.filter((p) => (p.night ? p.night === i + 1 : p.shape === "poly" || on(p))).map((p) => ({ ...p, name: p.name ?? p.called }));
  return { ...plan, title: `${plan.title}. ${plan.nights[i].name}`, path: way, places, beats: cut(plan.beats), parts: cut(plan.parts), sights: [], loops: [], first: plan.beats.findIndex((one) => one.at >= from - 0.1) };
}
function print(name, plan) {
  const { svg, long, tall, W } = draw(plan);
  const file = path.join(FOLDER, `${name}.svg`);
  writeFileSync(file, svg);
  if (CHROME) {
    const profile = mkdtempSync(path.join(tmpdir(), "blueprint-"));
    spawnSync(CHROME, ["--headless=new", "--disable-gpu", "--hide-scrollbars", `--user-data-dir=${profile}`, `--window-size=${W},${tall}`, `--screenshot=${path.resolve(FOLDER, `${name}.png`)}`, pathToFileURL(path.resolve(file)).href], { stdio: "ignore", timeout: 60_000 });
    rmSync(profile, { recursive: true, force: true, maxRetries: 5 });
  }
  return long;
}
for (const name of names) {
  const plan = JSON.parse(readFileSync(path.join(FOLDER, `${name}.json`), "utf8"));
  const long = print(name, plan);
  plan.nights?.forEach((_, i) => print(`${name}-night-${i + 1}`, nightOf(plan, i)));
  const kinds = new Set(plan.beats.flatMap(({ who = [] }) => who.map((one) => one.split(/[ ×]/)[0])));
  console.log(`${name}: ${long.toFixed(0)} m${plan.from ? ` (${(long / plan.from.long).toFixed(2)} times)` : ""}, ${plan.parts.length} parts, ${plan.beats.length} beats, ${kinds.size} kinds of nightmares`);
  for (const line of check(plan, long)) console.log(`  ! ${line}`);
}
