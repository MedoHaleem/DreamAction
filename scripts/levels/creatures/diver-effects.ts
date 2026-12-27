import "../../../src/levels/foes";
import { Matrix4, Quaternion, Vector3 } from "three";
import type { V3 } from "../../../src/arena/banisher";
import { type Diver, diver } from "../../../src/levels/foes/diver";
import { DIVER, tug } from "../../../src/levels/foes/diver-hook";
import { ahead, floorAt, type Foe, type World } from "../../../src/levels/world";
import { hex, PaintMesh, type Rgb, type Vec3 } from "../../../src/ui/campaign/town/mesh";
import { lerp, Rig, smooth, strike } from "../../arena/creatures/rig";
import { createActs, type Cues } from "../cues";
import type { Effects } from "../things";
import { creature, tells } from "./diver";
import { KNOCKS, roundAt } from "./diver-acts";
import { CROWN, EYE, GRIP } from "./diver-rig";
import { grapnel, rope } from "./diver-shape";
import { T, TURN } from "./terror-kit";

/** What the Diver has out of his hands: the hook on its way and in whatever it has caught, its rope through both his gloves, the line on the floor that it will follow; and what one hears of brass, lead and water. */

const { swing: SWING, haul: HAUL, reel: REEL, fist: FIST } = DIVER;
const [EMBER, RUST, AMBER, WATER, FOAM, BRASS, WEED, HEMP]: readonly Rgb[] = ["#ff4a22", "#c4502a", "#ffb02e", "#3f6f7d", "#9fc0c4", "#b7924c", "#4c7a33", "#a98658"].map(hex);
const LONG = Math.hypot(...[0, 1, 2].map((k) => CROWN[k]! - EYE[k]!));
const GRIP_L: Vec3 = [-GRIP[0], GRIP[1], GRIP[2]];
/** Metres of floor that he wets with a step, and of rope between two gloves of slack. */
const STRIDE = 1.12, THICK = 0.018;

const CUES: Cues = {
  rise: [[0.02, "wave", 0.8, 0.8], [0.4, "step", 1, 0.6], [0.95, "boss-land", 0.5, 1.1], [1.15, "boss-creak", 0.6, 0.8]],
  windup: [[0.02, "boss-creak", 0.7, 0.75], [0.16, "sleeper-iron", 0.5, 1.4], [0.95, "boss-strings", 0.6, 0.7]],
  throw: [[0.1, "boss-sweep", 1, 1.1], [0.14, "slash", 0.9, 0.6]],
  stuck: [[0.28, "boss-strings", 0.9, 0.7], [0.74, "boss-strings", 0.9, 0.75], [1.18, "boss-strings", 1, 0.8], [1.45, "boss-creak", 0.8, 0.7]],
  reel: [[0.1, "boss-creak", 0.5, 1], [REEL.home, "sleeper-iron", 0.6, 1.2]],
  raise: [[0.04, "boss-creak", 1, 0.65], [0.4, "sleeper-iron", 0.5, 0.8]],
  fist: [[0.01, "boss-sweep", 1.1, 0.75], [FIST.hits, "boss-land", 0.8, 0.9]],
  broken: [[0.5, "boss-land", 0.7, 0.8], [0.9, "boss-creak", 0.7, 0.7], [1.7, "boss-creak", 0.5, 0.85]],
  stagger: [[0.02, "boss-creak", 0.9, 0.8], [0.34, "step", 1, 0.6]],
};

/** One metre of rope, up from the origin. */
function ropeMesh(): PaintMesh {
  const mesh = new PaintMesh();
  rope(mesh, Array.from({ length: 7 }, (_, i): Vec3 => [0, i / 6, 0]), THICK, 5, 0.3);
  return mesh;
}
function heapMesh(): PaintMesh {
  const mesh = new PaintMesh();
  for (const [r, y, x] of [[0.2, 0.015, 0], [0.17, 0.035, 0.03], [0.19, 0.055, -0.02], [0.14, 0.075, 0.01]] as const) rope(mesh, Array.from({ length: 11 }, (_, i): Vec3 => [x + Math.sin((i / 10) * TURN) * r, y, Math.cos((i / 10) * TURN) * r * 0.85]), THICK, 4);
  return mesh;
}
function hookMesh(): PaintMesh {
  const mesh = new PaintMesh();
  const tips = new PaintMesh();
  grapnel(mesh, tips, (x, y, z) => [x, y, z], LONG, 0.5, { ...T.ember, glow: 1.1 });
  mesh.data.push(...tips.data);
  return mesh;
}

export const effects: Effects = ({ thing, quick, burst, sound, shake }) => {
  const rig = new Rig(creature.bones);
  const acts = createActs<{ trod: number; steps: number; turns: number; pulls: number }>(sound, CUES);
  const [hook, line, heap] = [thing(hookMesh(), 8), thing(ropeMesh(), 128), thing(heapMesh(), 8)];
  const [all, pos, spin, size, way, UP] = [new Matrix4(), new Vector3(), new Quaternion(), new Vector3(), new Vector3(), new Vector3(0, 1, 0)];

  /** A rope through points, never thinner than one can see. */
  const draws = (points: readonly V3[], eye: V3): void => {
    for (let i = 0; i + 1 < points.length; i++) {
      const [a, b] = [points[i]!, points[i + 1]!];
      way.set(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
      const long = way.length();
      if (long < 0.01) continue;
      const far = Math.hypot((a[0] + b[0]) / 2 - eye[0], (a[1] + b[1]) / 2 - eye[1], (a[2] + b[2]) / 2 - eye[2]);
      const thick = Math.max(1, (far * 0.0022) / THICK);
      line.put(all.compose(pos.set(...a), spin.setFromUnitVectors(UP, way.divideScalar(long)), size.set(thick, long * 1.01, thick)));
    }
  };

  /** Where the hook will go, on the floor: rust while he still turns after the banisher, ember as soon as he does not. */
  const warning = (w: World, foe: Foe<Diver>, t: number, clock: number): void => {
    const opens = smooth(0.12, 0.5, t);
    if (opens <= 0) return;
    const fixed = t >= SWING.aims;
    const [color, glow] = fixed ? [EMBER, 1.7 + 0.4 * Math.sin(clock * 40)] : [RUST, 0.7 + 0.5 * opens];
    const until = 0.7 + (Math.max(1, foe.own.line) - 0.7) * opens;
    const gone = smooth(0.1, SWING.lasts, t);
    const pieces = Math.max(2, Math.ceil(until / 1.1));
    const at = (forth: number, left: number): V3 => {
      const { x, z } = ahead(foe, forth, left);
      const y = lerp(foe.y, w.hero.y, Math.min(1, forth / Math.max(1, foe.own.gap)));
      const floor = floorAt(w, { x, y: y + 0.1, z });
      return [x, (Math.abs(floor - y) < 1.2 ? floor : y) + 0.035, z];
    };
    for (let i = 0; i < pieces; i++) {
      const [a, b] = [0.7 + ((until - 0.7) * i) / pieces, 0.7 + ((until - 0.7) * (i + 1)) / pieces];
      for (const s of [-1, 1]) quick.beam(at(a, s * 0.3), at(b, s * 0.3), fixed ? 0.05 : 0.03, color, glow);
      // Its middle fills up from him to its end; that is how long there still is.
      const full = Math.min(b, 0.7 + (until - 0.7) * gone);
      if (full > a) quick.beam(at(a, 0), at(full, 0), 0.1, color, glow * 0.8);
    }
    quick.beam(at(until, -0.42), at(until, 0.42), 0.07, color, glow);
  };

  /** What the hook leaves in the air as it goes round: from before him one sees a circle over his head, and not a bit of iron beside it. */
  const trail = (foe: Foe<Diver>, t: number): void => {
    const strong = smooth(0.34, 0.6, t);
    if (strong <= 0) return;
    const count = 9;
    const line = Array.from({ length: count }, (_, i): V3 => {
      strike(creature, rig, { act: "windup", t: Math.max(0, t - i * 0.016), time: t, seed: foe.id, way: foe.way, speed: foe.pace, own: tells(foe) });
      const [x, y, z] = rig.point("hook", CROWN);
      const { x: a, y: b, z: c } = ahead(foe, z, x, y);
      return [a, b, c];
    });
    for (let i = 0; i + 1 < count; i++) quick.beam(line[i]!, line[i + 1]!, 0.075 * strong * (1 - i / count), EMBER, 1.5 * (1 - i / count));
  };

  /** How far his fist goes. */
  const reach = (foe: Foe<Diver>, t: number): void => {
    const opens = smooth(0.08, 0.4, t);
    if (opens <= 0) return;
    const [r, half] = [FIST.reach * opens, FIST.half];
    const middle: V3 = [foe.x, foe.y + 0.035, foe.z];
    const edge = (a: number): V3 => [foe.x + Math.sin(foe.heading + a) * r, middle[1], foe.z + Math.cos(foe.heading + a) * r];
    const glow = t > FIST.raise * 0.7 ? 1.7 : 0.9;
    quick.hoop(middle, r, 0.06, EMBER, glow, 9, foe.heading - half, foe.heading + half);
    for (const s of [-1, 1]) quick.beam([lerp(foe.x, edge(s * half)[0], 0.35), middle[1], lerp(foe.z, edge(s * half)[2], 0.35)], edge(s * half), 0.045, EMBER, glow);
    quick.hoop(middle, r * smooth(0.1, FIST.raise, t), 0.04, EMBER, glow * 0.8, 7, foe.heading - half, foe.heading + half);
  };

  const splash = (at: V3, much: number): void => {
    burst(at, Math.ceil(4 * much), WATER, 1.7 * much, 0.05, 7);
    burst(at, Math.ceil(2 * much), FOAM, 2 * much, 0.035, 7);
  };

  const listen = (foe: Foe<Diver>, act: string, t: number | null, dt: number): number => {
    const { now, own, passes, goes } = acts.hear(foe, act, t, dt);
    own.trod = (own.trod ?? 0) + Math.hypot(foe.pace.ahead, foe.pace.left) * dt;
    if (act === "walk") {
      // Lead on planks, once for each foot.
      const steps = Math.floor((own.trod / STRIDE + foe.id * 0.37) * 2);
      if (own.steps !== undefined && goes && steps !== own.steps) {
        const left = ((steps % 2) + 2) % 2 === 0 ? 1 : -1;
        const { x, y, z } = ahead(foe, 0.34, left * 0.22);
        sound("pursuer-step", foe, 0.7, 0.8 + 0.06 * left);
        splash([x, y + 0.05, z], 0.7);
      }
      own.steps = steps;
    } else delete own.steps;
    if (act === "windup") {
      const turns = Math.floor(roundAt(now) / TURN + 0.25);
      if (own.turns !== undefined && turns !== own.turns) sound("boss-whirl", foe, 0.8, 0.9 + 0.25 * smooth(0.3, 1.1, now));
      own.turns = turns;
    } else delete own.turns;
    if (act === "haul") {
      const pulls = Math.floor((now - HAUL.slack + 0.08) / HAUL.every);
      if (own.pulls !== undefined && pulls !== own.pulls && pulls >= 0) {
        sound("boss-strings", foe, 0.7, 0.62 + 0.03 * (pulls % 2));
        sound("boss-creak", foe, 0.5, 0.8);
      }
      own.pulls = pulls;
    } else delete own.pulls;
    if (act === "idle") for (const at of KNOCKS) if (passes(at, creature.acts.idle!.seconds)) sound("clock-tick", foe, 0.5, 0.7);
    return now;
  };

  return {
    show({ w, k, clock, dt, eye, dream }) {
      const mine = w.foes.filter(({ who }) => who === "diver") as Foe<Diver>[];
      acts.keep(mine);
      for (const one of [hook, line, heap]) one.clear();
      for (const foe of mine) {
        const { act, t } = diver.doing(foe, w);
        const now = listen(foe, act, t, dt);
        const seen: Foe<Diver> = { ...foe, x: lerp(foe.was.x, foe.x, k), y: lerp(foe.was.y, foe.y, k), z: lerp(foe.was.z, foe.z, k) };
        if (act === "windup") {
          warning(w, seen, now, clock);
          trail(seen, now);
        }
        if (act === "raise") reach(seen, now);
        if (act === "rise" ? now > 0.1 : Math.random() < 1.6 * dt) {
          if (act !== "rise" || Math.random() < 14 * dt) {
            const { x, y, z } = ahead(seen, 0.3 * (Math.random() * 2 - 1), 0.42 * (Math.random() * 2 - 1));
            burst([x, y + (Math.random() < 0.5 ? 1.45 : 0.9), z], 1, FOAM, 0.25, 0.03, 8);
          }
        }
        const own = foe.own.hook;
        if (!own) continue;
        strike(creature, rig, { act, t: now, time: dream, seed: foe.id, way: foe.way, trod: acts.ownOf(foe.id).trod ?? 0, speed: foe.pace, own: tells(foe) });
        const glove = (bone: string, p: Vec3): V3 => {
          const [x, y, z] = rig.point(bone, p);
          const at = ahead(seen, z, x, y);
          return [at.x, at.y, at.z];
        };
        const [right, left] = [glove("handR", GRIP), glove("handL", GRIP_L)];
        const at: V3 = [lerp(own.was.x, own.x, k), lerp(own.was.y, own.y, k), lerp(own.was.z, own.z, k)];
        const flies = own.as === "flies";
        // It has left his hand further on than where the rules let it go.
        const lead = flies ? lerp(0.85, 0.05, smooth(0, 3, own.far)) : own.as === "home" ? 0.05 * (1 - smooth(0.85, 1, own.t / own.lasts)) : 0.05;
        const goal = new Vector3(at[0] - right[0], at[1] - right[1], at[2] - right[2]);
        if (goal.lengthSq() < 0.01) goal.set(Math.sin(foe.heading), -0.4, Math.cos(foe.heading));
        goal.normalize();
        const towards = flies ? new Vector3(...own.way) : goal;
        const end: V3 = [at[0] - towards.x * (LONG - lead), at[1] - towards.y * (LONG - lead), at[2] - towards.z * (LONG - lead)];
        const turn = new Quaternion().setFromUnitVectors(new Vector3(0, -1, 0), towards).multiply(new Quaternion().setFromAxisAngle(UP, flies ? own.far * 0.9 : 0.4));
        hook.put(all.compose(pos.set(...end), turn, size.set(1, 1, 1)));

        const both = act === "throw" ? now > 0.42 : act === "haul" || act === "stuck" || (act === "reel" && now < REEL.home);
        // The glove that is further out has it first.
        const near = (p: V3): number => (p[0] - seen.x) * Math.sin(foe.heading) + (p[2] - seen.z) * Math.cos(foe.heading);
        const hands = both ? (near(left) > near(right) ? [left, right] : [right, left]) : [right];
        const from = hands[0]!;
        const far = Math.hypot(end[0] - from[0], end[1] - from[1], end[2] - from[2]);
        const tight = own.as === "sticks" ? 1 : own.as === "holds" ? (act === "haul" ? smooth(0.1, HAUL.slack, now) : 0.8) : 0;
        const sag = own.as === "home" ? 0.5 + 0.03 * far : flies ? 0.12 : 0.55 * (1 - tight);
        const pieces = tight > 0.95 ? 5 : Math.min(14, Math.max(3, Math.ceil(far / 0.8)));
        const [sx, sz] = [Math.cos(foe.heading), -Math.sin(foe.heading)];
        const pull = act === "haul" ? tug(now) : act === "stuck" ? 1 : 0;
        const points = Array.from({ length: pieces + 1 }, (_, i): V3 => {
          const s = i / pieces;
          const belly = 4 * s * (1 - s);
          const waves = flies ? 0.13 * belly * Math.sin(s * 11 - own.far * 2.2) : 0.012 * tight * belly * (0.4 + pull) * Math.sin(clock * 70 + s * 9);
          const [x, z] = [lerp(from[0], end[0], s) + sx * waves, lerp(from[2], end[2], s) + sz * waves];
          const y = lerp(from[1], end[1], s) - sag * belly;
          return [x, own.as === "home" ? Math.max(y, floorAt(w, { x, y: foe.y + 0.3, z }) + 0.03) : y, z];
        });
        draws(points, eye);
        for (let i = 0; i + 1 < hands.length; i++) draws([hands[i]!, hands[i + 1]!], eye);
        // What he has drawn in lies at his feet.
        const drawn = act === "haul" ? smooth(HAUL.slack, HAUL.most, now) : act === "reel" ? smooth(0, REEL.home, now) : own.as === "sticks" ? 0.35 : 0;
        if (drawn > 0.04) {
          const lies = ahead(seen, 0.12, -0.52);
          const floor = floorAt(w, { x: lies.x, y: foe.y + 0.3, z: lies.z });
          heap.at(lies.x, floor + 0.01, lies.z, foe.heading, 0.45 + 0.65 * drawn);
          const last = hands[hands.length - 1]!;
          draws([last, [lerp(last[0], lies.x, 0.45), lerp(last[1], floor, 0.35) - 0.05, lerp(last[2], lies.z, 0.45)], [lies.x, floor + 0.06, lies.z]], eye);
          if (act === "haul" && Math.random() < 9 * pull * dt) burst(last, 1, FOAM, 0.8, 0.03, 7);
        }
      }
      for (const one of [hook, line, heap]) one.show();
    },
    happen(event, w) {
      if (event.kind === "rise" || event.kind === "windup" || event.kind === "lunge") {
        if (event.who !== "diver") return false;
        if (event.kind === "rise") splash([event.x, event.y + 0.1, event.z], 4);
        return true;
      }
      if (event.kind === "fall" && event.who === "diver") {
        if (event.by === "embrace" || event.by === "away") return false;
        // There was nobody in it: only water.
        const at: V3 = [event.x, event.y + 0.9, event.z];
        splash(at, 5);
        burst(at, 8, BRASS, 2.6, 0.07, 8);
        burst([at[0], at[1] + 0.5, at[2]], 7, WEED, 1.6, 0.07, 5);
        sound("wave", event, 0.9, 0.9);
        sound("clock-bell", event, 0.8, 0.55);
        return false;
      }
      if (event.kind !== "own" || !event.what.startsWith("diver ")) return false;
      const at: V3 = [event.x, event.y, event.z];
      switch (event.what.slice(6)) {
        case "catches":
          sound("boss-snare", event, 1, 0.8);
          burst([at[0], at[1] + 1.1, at[2]], 7, EMBER, 2.2, 0.045, 6);
          shake(0.35);
          return true;
        case "sticks":
          sound("boss-snap", event, 1.2, 0.8);
          sound("sleeper-iron", event, 1, 1);
          burst(at, 9, HEMP, 2.6, 0.05, 7);
          burst(at, 6, AMBER, 3, 0.035, 6);
          return true;
        case "tears":
          sound("boss-snap", event, 1, 1);
          burst(at, 8, HEMP, 2.4, 0.05, 7);
          return true;
        case "misses":
          sound("sleeper-iron", event, 0.9, 1.25);
          burst(at, 4, RUST, 2, 0.04, 7);
          return true;
        case "slips":
          sound("boss-snap", event, 0.9, 1.3);
          burst(at, 5, HEMP, 2, 0.045, 6);
          return true;
        case "breaks":
          sound("weak", event, 1, 0.7);
          sound("clock-bell", event, 0.9, 0.7);
          burst([at[0], at[1], at[2]], 16, AMBER, 3.6, 0.06, 5);
          splash(at, 3);
          return true;
        case "strikes": {
          const near = Math.hypot(w.hero.x - at[0], w.hero.z - at[2]) < 5;
          if (near) shake(0.4);
          sound("pursuer-slam", event, 0.8, 0.9);
          return true;
        }
        case "throws": return true;
        default: return false;
      }
    },
  };
};
