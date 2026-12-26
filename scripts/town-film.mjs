/**
 * Films the hero while he is steered, with the game's own motion, and measures how he moves.
 *
 *   node scripts/town-film.mjs <folder> --play="0.2 stand, 1.8 run, 1.5 stand" [--view=side|front|behind] [--wall=<m>]
 *     [--every=<n>] [--from=<s>] [--stride=<0..1>] [--takes]
 *
 * --play is what the player holds, part by part: seconds and `run`, `walk` or `stand`. --wall puts a wall that many metres
 * ahead, which is not in the picture. --stride is where in the stride he stands at the start, 0 when left out. It saves
 * film.mp4 (30 pictures a second), the pictures and sheet.jpg: every fourth picture, or every --every, beginning --from
 * seconds into the film, in rows of eight. Needs ffmpeg. For each part it prints:
 *   slide  metres that heels and balls of the feet move over the ground they are on, both feet together
 *   jump   the furthest an ankle, a wrist, the hips or the neck moves in one step of 1/60 s, seen by someone who goes along
 *   still  seconds into the part at which he has come to rest, feet included
 *
 * --takes films nothing and needs no folder. It plays the parts sixteen times, each from another place in the stride and
 * with every run and walk 0.05 s longer than in the take before, and prints the least and the most of each number.
 */
import { spawnSync } from "node:child_process";
import { mkdirSync, writeFileSync } from "node:fs";
import path from "node:path";
import { bytesOf, serveTown } from "./lib/town-page.mjs";

const usage = 'Usage: node scripts/town-film.mjs <folder> --play="0.2 stand, 1.8 run, 1.5 stand" [--view=side|front|behind] [--wall=<m>] [--every=<n>] [--from=<s>] [--stride=<0..1>] [--takes]';
const options = Object.fromEntries(process.argv.slice(2).filter((a) => a.startsWith("--")).map((a) => a.slice(2).split(/=(.*)/s)));
const folder = process.argv.slice(2).find((a) => !a.startsWith("--"));
const parts = (options.play ?? "").split(",").map((part) => /^\s*([\d.]+)\s+(run|walk|stand)\s*$/.exec(part)).map((m) => m && { seconds: Number(m[1]), hold: m[2] });
const view = options.view ?? "side";
/** Where the camera stands from the hero, who goes east. */
const EYE = { side: [0, 1, 4.6], front: [4.6, 1.2, 0.6], behind: [-4.6, 1.4, 0.6] }[view];
const unknown = Object.keys(options).filter((name) => !["play", "view", "wall", "every", "from", "stride", "takes"].includes(name));
const takes = "takes" in options;
const { every, from, stride } = Object.fromEntries(Object.entries({ every: 4, from: 0, stride: 0 }).map(([name, usual]) => [name, Number(options[name] ?? usual)]));
if ((!folder && !takes) || !EYE || !(Number.isInteger(every) && every > 0) || !(from >= 0) || !(stride >= 0 && stride < 1) || unknown.length > 0 || parts.some((part) => !part) || (options.wall !== undefined && !(Number(options.wall) > 0))) {
  console.error(usage);
  process.exit(1);
}

/** Runs in the page: the same steps as the game takes, and what is seen of them. */
async function play(parts, wall, stride) {
  const { advance, createMotion, STEP } = await import("/src/ui/campaign/town/motion.ts");
  const { createRig, pose } = await import("/src/ui/campaign/town/pose.ts");
  const { BONES, JOINT } = await import("/src/ui/campaign/town/skeleton.ts");
  const m = Object.assign(createMotion({ x: 0, z: 0, heading: 0 }), { stride });
  const rig = createRig();
  const solids = wall ? [{ kind: "box", x: 0, z: wall, hw: 3, hd: 0.2, h: 3 }] : [];
  const point = (bone, [x, y, z]) => {
    const at = BONES.indexOf(bone) * 16;
    return [0, 1, 2].map((r) => rig.bones[at + r] * x + rig.bones[at + 4 + r] * y + rig.bones[at + 8 + r] * z + rig.bones[at + 12 + r]);
  };
  const [x, y, z] = JOINT.wrist;
  /** Heel and ball of each foot. */
  const soles = [["footL", 1], ["footR", -1]].map(([bone, side]) => [-0.07, 0.135].map((ahead) => [bone, [side * JOINT.ankle[0], 0, JOINT.ankle[2] + ahead]]));
  const frames = [];
  const report = [];
  let last = null;
  let step = 0;
  for (const { seconds, hold } of parts) {
    const line = { hold, seconds, slide: 0, jump: 0, of: "", at: 0, still: null, speed: 0 };
    const count = Math.round(seconds / STEP);
    for (let i = 0; i < count; i++, step++) {
      advance(m, { ahead: hold === "stand" ? 0 : 1, right: 0, hurry: hold === "run", lookYaw: 0, lookPitch: 0 }, STEP, solids);
      // What stage.ts hands to the banisher's pose.
      const input = { speed: m.speed, stride: m.stride, surge: m.surge, ...(m.halt && { halt: { ...m.halt } }), ...(m.launch && { launch: { ...m.launch } }) };
      pose(rig, { x: 0, y: 0, z: 0, heading: 0, scale: 1 }, { ...input, time: 0, look: { yaw: 0, nod: 0 }, talking: 0, rest: "hang" });
      const now = {
        z: m.z,
        soles: soles.map((foot) => foot.map(([bone, p]) => point(bone, p))),
        points: { "left ankle": [...rig.legs.slice(6, 9)], "right ankle": [...rig.legs.slice(15, 18)], "left wrist": point("handL", [x, y, z]), "right wrist": point("handR", [-x, y, z]), hips: point("hips", JOINT.hips), neck: point("head", JOINT.neck) },
      };
      if (last) {
        let most = 0;
        for (const [name, p] of Object.entries(now.points)) {
          const was = last.points[name];
          const moved = Math.hypot(...p.map((v, k) => v - was[k]));
          most = Math.max(most, moved);
          if (moved > line.jump) Object.assign(line, { jump: moved, of: name, at: i * STEP });
        }
        for (const [k, foot] of now.soles.entries()) {
          const moved = foot.flatMap((p, end) => {
            const was = last.soles[k][end];
            return p[1] < 0.012 && was[1] < 0.012 ? [Math.hypot(p[0] - was[0], p[2] + now.z - was[2] - last.z)] : [];
          });
          // A foot that rolls from heel to ball stands on the one that keeps still.
          if (moved.length > 0) line.slide += Math.min(...moved);
        }
        if (m.speed > 0 || m.halt || most > 0.001) line.still = null;
        else line.still ??= i * STEP;
      }
      last = now;
      if (step % 2 === 0) frames.push({ t: step * STEP, z: m.z, ...input });
    }
    line.speed = m.speed;
    report.push(line);
  }
  return { frames, report };
}

let failed = false;
let server;
let town;
try {
  server = await serveTown();
  town = await server.open({ gpu: !process.env.TOWN_CPU });
  const take = (held, at) => town.evaluate(`(${play})(${JSON.stringify(held)},${Number(options.wall ?? 0)},${at})`);
  if (takes) {
    const all = [];
    for (let i = 0; i < 16; i++) all.push((await take(parts.map(({ seconds, hold }) => ({ hold, seconds: seconds + (hold === "stand" ? 0 : i * 0.05) })), i / 16)).report);
    for (const [k, { seconds, hold }] of parts.entries()) {
      const lines = all.map((report) => report[k]);
      const range = (name) => `${Math.min(...lines.map((line) => line[name])).toFixed(3)} to ${Math.max(...lines.map((line) => line[name])).toFixed(3)} m`;
      const worst = lines.reduce((a, b) => (b.jump > a.jump ? b : a));
      const rests = lines.map(({ still }) => still);
      const rest = rests.includes(null) ? `${rests.filter((still) => still === null).length} of 16 still going` : `still after ${Math.min(...rests).toFixed(2)} to ${Math.max(...rests).toFixed(2)} s`;
      console.log(`${hold} ${seconds} s, 16 takes: slide ${range("slide")}, jump ${range("jump")} (${worst.of || "nothing"} at ${worst.at.toFixed(2)} s, take ${lines.indexOf(worst)}), ${rest}`);
    }
  }
  const { frames, report } = takes ? { frames: [], report: [] } : await take(parts, stride);
  for (const { hold, seconds, slide, jump, of, at, still, speed } of report) {
    console.log(`${hold} ${seconds} s: slide ${slide.toFixed(3)} m, jump ${jump.toFixed(3)} m (${of || "nothing"} at ${at.toFixed(2)} s), ${still === null ? `still going at ${speed.toFixed(1)} m/s` : `still after ${still.toFixed(2)} s`}`);
  }
  if (!takes) {
    mkdirSync(folder, { recursive: true });
    for (const [i, { t, z, ...input }] of frames.entries()) {
      const x = -9.8 + z;
      const pose = { width: 480, height: 440, time: 5 + t, cast: [{ who: "banisher", x, z: 0, heading: Math.PI / 2, ...input }], shot: { eye: [x + EYE[0], EYE[1], EYE[2]], at: [x, 0.92, 0], fov: 28 } };
      writeFileSync(path.join(folder, `f${String(i).padStart(4, "0")}.jpg`), bytesOf(await town.lab("pose", pose)));
    }
    const first = Math.min(frames.length - 1, Math.round(from * 30));
    const rows = Math.ceil(Math.ceil((frames.length - first) / every) / 8);
    const ffmpeg = (...args) => {
      const { status, stderr, error } = spawnSync("ffmpeg", ["-nostdin", "-v", "error", "-y", "-framerate", "30", "-i", path.join(folder, "f%04d.jpg"), "-frames:v", ...args], { encoding: "utf8" });
      if (status !== 0) throw new Error(`ffmpeg failed: ${error?.message ?? stderr}`);
    };
    ffmpeg(String(frames.length), "-pix_fmt", "yuv420p", "-crf", "18", path.join(folder, "film.mp4"));
    ffmpeg("1", "-vf", `select=gte(n\\,${first})*not(mod(n-${first}\\,${every}))*lt(n\\,${frames.length}),scale=240:-1,tile=8x${rows}`, path.join(folder, "sheet.jpg"));
    console.log(`film.mp4 and sheet.jpg, ${frames.length} pictures`);
  }
} catch (error) {
  failed = true;
  console.error(error);
} finally {
  await town?.close();
  await server?.close();
}
process.exit(failed ? 1 : 0);
