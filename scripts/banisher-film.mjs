/**
 * Films the banisher's moves in a level of the game, with his weapons, and measures his feet and his aim.
 *
 *   node scripts/banisher-film.mjs <folder> [--moves=jog,strafe] [--view=side|front|behind] [--every=2] [--size=400] [--old=<folder>]
 *        One sheet for each move, <move>-<view>.jpg, and its pictures in a folder of the same name. A picture every so many
 *        thirtieths of a second. Needs ffmpeg for the sheets.
 *   node scripts/banisher-film.mjs --measure [--moves=jog,strafe] [--old=<folder>]
 *        Films nothing and needs no folder. For each move it prints:
 *          slid    centimetres that flat feet move over the ground, both together, and the most in one step of 1/60 s
 *          aim     degrees between his weapon and where he aims, at the end: it means something only while he aims
 *          lowest  the lowest that his head, chest or a hand gets, in metres; below 0 it is in the floor
 *          broken  steps in which a bone was not a number
 *   --old=<folder> shows the code before: a folder with a copy of src/ and scripts/ from one and the same moment. Their .ts files are used
 *        in place of the project's.
 *
 * Moves: idle turn jog strafe back sprint aimwalk shoot shotgun swap cast leap drop dive hurt death, and a reload of each weapon:
 * r_lamplighter r_two r_crescent r_telescope r_nightlight r_toy r_mirror. Needs Chrome or Edge. Some ten seconds to open, then a few for each
 * move. Two runs at once need two folders.
 */
import { spawnSync } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { parseArgs } from "node:util";
import { bytesOf, servePages } from "./lib/town-page.mjs";

const press = (code) => `window.dispatchEvent(new KeyboardEvent("keydown", { code: "${code}" }))`;
const letGo = "for (const code of [...k]) k.delete(code)";
const reload = (weapon) => ({ n: 50, pre: `h.weapon = "${weapon}"; h.shots = 1`, at: { 12: `h.shots = 1; ${press("KeyR")}` } });
/** `n` thirtieths of a second each. `pre` runs before he has settled, `at` before the picture with that number; `h` is the hero, `k` the keys held. */
const MOVES = {
  idle: { n: 150, at: {} },
  turn: { n: 75, at: { 5: "levels.look(h.yaw + 1.6, 0)", 35: "levels.look(h.yaw - 2.4, 0)" } },
  jog: { n: 80, at: { 4: "k.add('KeyW')", 50: letGo } },
  strafe: { n: 75, at: { 4: "k.add('KeyA')", 26: "k.delete('KeyA'); k.add('KeyD')", 48: letGo } },
  back: { n: 65, at: { 4: "k.add('KeyS')", 38: letGo } },
  sprint: { n: 90, at: { 4: "k.add('KeyW'); k.add('ShiftLeft')", 52: letGo } },
  aimwalk: { n: 56, at: { 2: "k.add('Mouse2'); levels.look(h.yaw, 0.25)", 14: "k.add('KeyW')", 40: "k.delete('KeyW')" } },
  shoot: { n: 40, at: { 3: "k.add('Mouse0')", 24: letGo } },
  shotgun: { n: 40, pre: "h.weapon = 'crescent'", at: { 3: "k.add('Mouse0')", 6: letGo, 16: "k.add('Mouse0')", 18: letGo } },
  swap: { n: 30, at: { 3: "levels.weapon('crescent')" } },
  cast: { n: 30, at: { 3: "h.casting = { spell: 'stand', t: 0 }" } },
  leap: {
    n: 36, pre: "k.add('KeyW'); k.add('ShiftLeft')",
    at: { 3: `h.leap = { over: { from: { x: h.x, y: h.y, z: h.z }, to: { x: h.x + Math.sin(h.yaw) * 3, y: h.y, z: h.z + Math.cos(h.yaw) * 3 } }, t: 0, lasts: 0.7 }; ${letGo}` },
  },
  drop: { n: 40, at: { 3: "h.y += 1.8; h.on = null; h.was.y = h.y" } },
  dive: { n: 100, at: { 3: "k.add('KeyW')", 5: press("Space"), 8: letGo } },
  hurt: { n: 44, at: { 4: "blow(1.5, 0)", 26: "blow(0, -1.5)" } },
  death: { n: 90, at: { 4: "h.health = 0; blow(0, 1.5)" } },
  r_lamplighter: reload("lamplighter"), r_crescent: reload("crescent"), r_telescope: reload("telescope"),
  r_nightlight: reload("nightlight"), r_toy: reload("toy"), r_mirror: reload("mirror"),
  // Last, for the second revolver stays with him.
  r_two: { ...reload("lamplighter"), pre: "levels.grantUpgrade('lamplighter'); h.shots = 1" },
};
/** Where the camera stands from him: metres to his left and ahead. */
const EYE = { side: [4.2, 0.4], front: [1.6, 3.9], behind: [0.9, -3.9] };

const { positionals: [folder], values } = parseArgs({
  allowPositionals: true,
  options: {
    moves: { type: "string" }, view: { type: "string", default: "side" }, every: { type: "string", default: "2" }, size: { type: "string", default: "400" },
    old: { type: "string" }, measure: { type: "boolean", default: false },
  },
});
const names = Object.keys(MOVES).filter((name) => !values.moves || values.moves.split(",").includes(name));
const unknown = (values.moves ?? "").split(",").filter((name) => name && !MOVES[name]);
const [every, size] = [Number(values.every), Number(values.size)];
if ((!folder && !values.measure) || !EYE[values.view] || unknown.length > 0 || !(Number.isInteger(every) && every > 0) || !(size >= 64)) {
  console.error(`${unknown.length > 0 ? `No move ${unknown.join(", ")}. ` : ""}See the top of this file.`);
  process.exit(1);
}

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const before = {
  name: "code-before", enforce: "pre",
  load(id) {
    const inside = path.relative(root, path.normalize(id.split("?")[0]));
    if (!/^(src|scripts)[\\/].*\.ts$/.test(inside)) return;
    const was = path.resolve(values.old, inside);
    if (existsSync(was)) return readFileSync(was, "utf8");
  },
};
if (values.old && !["src", "scripts"].every((copy) => existsSync(path.join(values.old, copy)))) {
  console.error(`${values.old} does not hold src/ and scripts/`);
  process.exit(1);
}

/** Runs in the page. A blow from a place to his left and ahead of him, as the rules would deal it. */
function prepare() {
  window.blow = (left, ahead) => {
    const h = window.levels.w.hero;
    const [s, c] = [Math.sin(h.yaw), Math.cos(h.yaw)];
    const [x, z] = [h.x + s * ahead + c * left, h.z + c * ahead - s * left];
    const away = Math.atan2(h.x - x, h.z - z);
    Object.assign(h, { health: Math.max(0, h.health - 12), safe: 0.6, kx: Math.sin(away) * 3, kz: Math.cos(away) * 3 });
    window.levels.w.events.push({ kind: "hurt", x, y: h.y + 1, z, damage: 12 });
  };
}
/** Runs in the page. He stands in the level with nobody about, ready for a move. */
const settle = (pre = "") => `(() => {
  levels.held.clear(); levels.begin(0); levels.go(0.6);
  const h = levels.w.hero, k = levels.held;
  levels.w.foes.length = 0; h.weapon = "lamplighter"; ${pre};
  levels.go(0.8); window.facing = h.yaw;
})()`;
const happens = (what = "") => `const h = levels.w.hero, k = levels.held; levels.w.foes.length = 0; ${what};`;

/** Runs in the page: finds the bones he is drawn with, which the page keeps to itself. */
async function findBones() {
  const three = performance.getEntriesByType("resource").map(({ name }) => name).find((name) => /deps\/three\.js|three\.module/.test(name));
  const [{ Matrix4 }, { BONES, JOINT }] = [await import(three), await import("/src/ui/campaign/town/skeleton.ts")];
  Object.assign(window, { BONES, JOINT });
  const read = Matrix4.prototype.fromArray;
  Matrix4.prototype.fromArray = function (from, offset) {
    if (from instanceof Float32Array && from.length === BONES.length * 16) window.bones = from;
    return read.call(this, from, offset);
  };
}
/** Runs in the page, after each step. */
function look(seen) {
  const { bones, BONES, JOINT } = window;
  const h = window.levels.w.hero;
  const point = (bone, [x, y, z]) => {
    const o = BONES.indexOf(bone) * 16;
    return [0, 1, 2].map((r) => bones[o + r] * x + bones[o + 4 + r] * y + bones[o + 8 + r] * z + bones[o + 12 + r]);
  };
  if (!bones.every(Number.isFinite)) seen.broken++;
  for (const [i, bone] of ["footL", "footR"].entries()) {
    const [heel, ball] = [-0.02, 0.12].map((ahead) => point(bone, [JOINT.ankle[0] * (i ? -1 : 1), 0, JOINT.ankle[2] + ahead]));
    const flat = Math.max(heel[1], ball[1]) < 0.012;
    if (flat && seen.feet[i]) {
      const far = Math.hypot(heel[0] - seen.feet[i][0], heel[2] - seen.feet[i][2]) * 100;
      seen.slid += far;
      seen.most = Math.max(seen.most, far);
    }
    seen.feet[i] = flat ? heel : null;
  }
  const o = BONES.indexOf("heldR") * 16;
  const along = [bones[o + 4], bones[o + 5], bones[o + 6]];
  const aim = [Math.sin(h.yaw) * Math.cos(h.pitch), -Math.sin(h.pitch), Math.cos(h.yaw) * Math.cos(h.pitch)];
  seen.aim = (Math.acos(Math.min(1, along.reduce((sum, v, i) => sum + v * aim[i], 0) / Math.hypot(...along))) * 180) / Math.PI;
  const [x, y, z] = JOINT.wrist;
  for (const [bone, at] of [["head", [0, 1.72, 0.1]], ["chest", [0, 1.3, 0.12]], ["handL", [x, y, z]], ["handR", [-x, y, z]]]) {
    const high = point(bone, at)[1];
    if (high < seen.low) Object.assign(seen, { low: high, who: bone });
  }
}

const cacheDir = mkdtempSync(path.join(tmpdir(), "arena-page-"));
const own = { name: "own-cache", config: () => ({ cacheDir, optimizeDeps: { entries: ["scripts/arena-workshop.html"], include: ["three"] } }) };
const { open, close } = await servePages([...(values.old ? [before] : []), own]);
let page;
try {
  page = await open("scripts/levels.html?level=street&part=0");
  for (let i = 0; !(await page.evaluate("Boolean(window.levels && window.levels.ready)")); i++) {
    if (i === 600) throw new Error("The level did not open within a minute");
    await new Promise((resolve) => setTimeout(resolve, 100));
  }
  const pixels = values.measure ? 64 : size;
  await page.evaluate(`(() => { levels.film(${pixels}, ${pixels}); document.querySelector('[data-part="veil"]').hidden = true; levels.auto(false); (${prepare})(); })()`);
  if (values.measure) {
    await page.evaluate(`(${findBones})()`);
    for (const name of names) {
      const { n, at, pre } = MOVES[name];
      await page.evaluate(settle(pre));
      const steps = Array.from({ length: n }, (_, i) => `() => { ${happens(at[i])} }`);
      const seen = await page.evaluate(`(() => {
        const seen = { feet: [null, null], slid: 0, most: 0, aim: 0, low: 9, who: "", broken: 0 };
        for (const happens of [${steps.join(",")}]) { happens(); for (let i = 0; i < 2; i++) { levels.frame(1 / 60, true); (${look})(seen); } }
        return seen;
      })()`);
      console.log(`${name.padEnd(14)} slid ${seen.slid.toFixed(1)} cm, at most ${seen.most.toFixed(2)}   aim ${seen.aim.toFixed(1)}°   lowest ${seen.who} ${seen.low.toFixed(3)} m   broken ${seen.broken}`);
    }
  } else for (const name of names) {
    const { n, at, pre } = MOVES[name];
    const pictures = path.join(folder, `${name}-${values.view}`);
    rmSync(pictures, { recursive: true, force: true });
    mkdirSync(pictures, { recursive: true });
    await page.evaluate(settle(pre));
    let count = 0;
    for (let i = 0; i < n; i++) {
      const drawn = i % every === 0;
      const picture = await page.evaluate(`(() => {
        ${happens(at[i])}
        const s = Math.sin(facing), c = Math.cos(facing), [left, ahead] = ${JSON.stringify(EYE[values.view])}, x = h.x + h.vx / 30, z = h.z + h.vz / 30;
        levels.watch({ eye: [x + c * left + s * ahead, h.y + 1.25, z - s * left + c * ahead], at: [x, h.y + 0.9, z], fov: 30 });
        const picture = levels.go(1 / 30, ${drawn});
        return ${drawn} ? picture : "";
      })()`);
      if (drawn) writeFileSync(path.join(pictures, `f${String(count++).padStart(3, "0")}.jpg`), bytesOf(picture));
    }
    const sheet = `${pictures}.jpg`;
    const made = spawnSync("ffmpeg", ["-nostdin", "-v", "error", "-y", "-i", path.join(pictures, "f%03d.jpg"), "-vf", `scale=${size / 2}:-2,tile=10x${Math.ceil(count / 10)}`, "-frames:v", "1", sheet], { encoding: "utf8" });
    console.log(made.status === 0 ? `${sheet}   ${count} pictures` : `${pictures}   ${count} pictures, no sheet: ${made.error?.message ?? made.stderr}`);
  }
} finally {
  await page?.close();
  await close();
  rmSync(cacheDir, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 });
}
