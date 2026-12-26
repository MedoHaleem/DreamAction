import { Euler, Matrix4, Quaternion, Vector3 } from "three";
import type { Vec3 } from "../../../src/ui/campaign/town/mesh";
import { type Act, type Creature, type Glow, lerp, type Moment, type Rig, smooth, through } from "./rig";
import { BODY, BONES, coil, COILS, CORD_THICK, FEET, HANDSET, LID, OUT, phoneParts, PIECES, PLUG_LONG, SOCKET, TILT, WIRES } from "./phone-shape";

/**
 * The Ringing Phone: an old telephone that hangs in the air and looks at you with its dial. The body is moved by a few
 * numbers; the handset and the cord work out from the same numbers, a little later, where they are.
 */

const ACTS = {
  idle: { seconds: 2.4, loops: true }, drift: { seconds: 1.6, loops: true }, rise: { seconds: 1, loops: false }, windup: { seconds: 0.9, loops: false },
  ring: { seconds: 0.35, loops: false }, whip: { seconds: 0.5, loops: false }, flinch: { seconds: 0.2, loops: false }, stagger: { seconds: 1.2, loops: false },
  death: { seconds: 0.9, loops: false },
} satisfies Record<string, Act>;

/** How something is moved and turned away from where it was modelled. */
interface Place { x: number; y: number; z: number; rx: number; ry: number; rz: number }
/** The cord's line: a curve through the air that it winds around, and where its plug ends up. `flat` 0 winds round, 1 only up and down. */
interface Line { a: Vec3; b: Vec3; to: Vec3; plug: Vec3; wide: number; turns: number; flat: number }

const still: Place = { x: 0, y: 0, z: 0, rx: 0, ry: 0, rz: 0 };
const place = (some: Partial<Place>): Place => ({ ...still, ...some });
const TURN = Math.PI * 2;
/** Down from floating above the cradle to lying on it. */
const SEATED = -0.222;

// ---------- Lines the cord can take ----------

const HANGS: Line = { a: [0, 1.1, -0.5], b: [0, 0.95, 0.08], to: [0, 0.5, -0.02], plug: [0.08, 0.41, 0.2], wide: 0.205, turns: 2.05, flat: 0 };
const TRAILS: Line = { a: [0, 0.95, -0.42], b: [0, 0.8, -0.75], to: [0, 0.86, -1.35], plug: [0.02, 1.08, -1.62], wide: 0.15, turns: 2.05, flat: 0.75 };
const COILED: Line = { a: [0, 1.36, -0.42], b: [0, 1.22, -0.06], to: [0, 0.86, -0.02], plug: [0.03, 0.78, 0.1], wide: 0.15, turns: 4, flat: 0 };
const DRAWN: Line = { a: [0, 1, -0.62], b: [0, 0.72, -1.1], to: [0, 1.2, -1.34], plug: [0, 1.5, -1.2], wide: 0.02, turns: 2.05, flat: 1 };
const LASHED: Line = { a: [0, 0.5, -0.5], b: [0.05, 0.62, 0.55], to: [0.08, 1.2, 1.2], plug: [0.08, 1.36, 1.5], wide: 0, turns: 2.05, flat: 1 };
const TANGLED: Line = { a: [0, 1.3, -0.75], b: [-0.2, 1.15, -0.1], to: [-0.12, 0.6, -0.25], plug: [-0.3, 0.72, -0.5], wide: 0.24, turns: 2.6, flat: 0 };
const LIES: Line = { a: [-0.1, 0.02, -0.85], b: [-1.3, 0.03, -1.05], to: [-0.98, 0.03, 0.08], plug: [-0.68, 0.04, 0.36], wide: 0.06, turns: 2.6, flat: 0 };

const mixed = (a: Vec3, b: Vec3, k: number): Vec3 => [lerp(a[0], b[0], k), lerp(a[1], b[1], k), lerp(a[2], b[2], k)];
const between = (p: Line, q: Line, k: number): Line => ({
  a: mixed(p.a, q.a, k), b: mixed(p.b, q.b, k), to: mixed(p.to, q.to, k), plug: mixed(p.plug, q.plug, k), wide: lerp(p.wide, q.wide, k), turns: lerp(p.turns, q.turns, k), flat: lerp(p.flat, q.flat, k),
});
const moved = (p: Vec3, by: Place, share = 1): Vec3 => [p[0] + by.x * share, p[1] + by.y * share, p[2] + by.z * share];

// ---------- The body ----------

/** Always hanging in the air a little: a slow rise and fall with a nod that follows it. */
function hover(t: number, seconds: number, seed: number): Place {
  const a = (t / seconds) * TURN + seed * 2.4;
  return { x: 0.012 * Math.cos(a), y: 0.035 * Math.sin(a), z: 0, rx: 0.045 * Math.sin(a - 0.9), ry: 0.07 * Math.cos(a + 0.5), rz: 0.04 * Math.sin(a - 1.07) };
}

/** Where the body is; asked again for an earlier second, it tells what trails behind where to be. */
function bodyAt(act: string, t: number, { seed, speed }: Moment): Place {
  switch (act) {
    case "drift": {
      const p = hover(t, ACTS.drift.seconds, seed);
      return { ...p, x: p.x * 2, y: p.y * 1.3, rx: p.rx + speed.ahead * 0.11, rz: p.rz - speed.left * 0.11 };
    }
    case "rise":
      return place({
        y: through([[0, -2.65], [0.52, 0.16], [0.76, -0.05], [1, 0]], t), ry: through([[0, -3.2], [0.66, 0.14], [1, 0]], t),
        rx: through([[0, -0.5], [0.5, -0.3], [0.7, 0.14], [1, 0]], t), rz: through([[0, 0.3], [0.6, -0.1], [1, 0]], t),
      });
    case "windup": {
      const k = smooth(0.05, 0.7, t);
      const shake = k * k * 0.012;
      return place({
        x: shake * Math.sin(t * 71 + seed), y: through([[0, 0], [0.09, -0.1], [0.28, 0.05], [0.9, 0.09]], t) + shake * Math.sin(t * 83), z: through([[0, 0], [0.9, -0.09]], t),
        rx: through([[0, 0], [0.09, 0.18], [0.28, -0.12], [0.9, 0.1]], t), rz: 0.1 * smooth(0.12, 0.35, t) + k * 0.06 * Math.sin(t * 57 + seed),
      });
    }
    case "ring": {
      const buzz = 1 - smooth(0.05, 0.35, t);
      return place({
        x: 0.014 * buzz * Math.sin(t * 90), y: through([[0, 0.09], [0.05, -0.12], [0.16, 0.03], [0.35, 0]], t), z: through([[0, -0.09], [0.05, 0.05], [0.14, -0.17], [0.35, -0.04]], t),
        rx: through([[0, 0.1], [0.05, 0.24], [0.14, -0.22], [0.35, 0]], t), rz: 0.06 * buzz * Math.sin(t * 75 + 1),
      });
    }
    case "whip":
      return place({
        z: through([[0, 0], [0.13, -0.16], [0.25, 0.14], [0.5, 0]], t), y: through([[0, 0], [0.13, 0.06], [0.25, 0], [0.5, 0]], t),
        rx: through([[0, 0], [0.13, 0.24], [0.25, -0.26], [0.5, 0]], t), ry: through([[0, 0], [0.13, -0.3], [0.26, 0.24], [0.5, 0]], t),
      });
    case "flinch":
      return place({
        y: through([[0, 0], [0.07, 0.08], [0.2, 0.03]], t), z: through([[0, 0], [0.07, -0.22], [0.2, -0.13]], t),
        rx: through([[0, 0], [0.07, -0.34], [0.2, -0.17]], t), ry: through([[0, 0], [0.07, 0.25], [0.2, 0.1]], t), rz: through([[0, 0], [0.08, -0.34], [0.2, -0.12]], t),
      });
    case "stagger": {
      // Flat on its feet it has lost the tilt it floats with. It hits the floor, hops once, and lies.
      const down = through([[0, 0], [0.2, 1], [0.29, 0.94], [0.38, 1], [0.78, 1], [1.12, -0.03], [1.2, 0]], t);
      const flat = through([[0, 0], [0.2, 1], [0.8, 1], [1.1, 0]], t);
      return place({
        y: -ON_FLOOR * down, rx: -TILT * flat + through([[0, 0], [0.2, 0], [0.27, 0.07], [0.36, 0], [0.8, 0], [0.95, -0.2], [1.2, 0]], t),
        ry: through([[0, 0], [0.2, 0.26], [0.8, 0.26], [1.2, 0]], t), rz: through([[0, 0], [0.12, 0.2], [0.2, 0], [0.8, 0], [0.98, 0.1], [1.2, 0]], t),
      });
    }
    case "death":
      return place({ y: 0.07 * smooth(0, 0.1, t), rx: -0.25 * smooth(0, 0.12, t), rz: 0.02 * Math.sin(t * 90) });
    default:
      return hover(t, ACTS.idle.seconds, seed);
  }
}

const turnOf = ({ rx, ry, rz }: Place): Quaternion => new Quaternion().setFromEuler(new Euler(rx, ry, rz, "ZYX"));
/** The casing swells before it bursts or rings, and is squashed for a moment when the handset strikes it. */
function sizeAt(act: string, t: number): Vec3 {
  const flat = act === "ring" ? through([[0, 0], [0.05, 0.14], [0.13, -0.06], [0.35, 0]], t) : 0;
  const more = act === "windup" ? 0.07 * smooth(0.3, 0.9, t) : act === "death" ? 0.12 * smooth(0, 0.1, t) : 0;
  return [1 + more + flat * 0.6, 1 + more - flat, 1 + more + flat * 0.6];
}

/** A point of the body, wherever the body is. */
const carriedBy = (p: Vec3, by: Place, [w, h, d]: Vec3 = [1, 1, 1]): Vec3 => {
  const v = new Vector3((p[0] - BODY[0]) * w, (p[1] - BODY[1]) * h, (p[2] - BODY[2]) * d).applyQuaternion(turnOf(by));
  return [v.x + BODY[0] + by.x, v.y + BODY[1] + by.y, v.z + BODY[2] + by.z];
};
/** How far it sinks from floating until its feet touch the floor, once it lies flat. */
const ON_FLOOR = Math.min(...FEET.map((foot) => carriedBy(foot, place({ rx: -TILT }))[1]));

// ---------- The handset ----------

/** Its outline from the front, for resting on the floor: it rocks on whatever is lowest. */
const HULL: readonly Vec3[] = [-1, 1].flatMap((way) => [[0, 0.12, 0.056], [0.16, 0.097, 0.055], [0.26, 0.066, 0.056], [0.345, 0.01, 0.1], [0.36, -0.08, 0.105], [0.32, -0.16, 0.1], [0.2, -0.105, 0.1]]
  .flatMap(([x, y, z]) => [[way * x!, y!, z!], [way * x!, y!, -z!]] as unknown as Vec3[]));

function handsetAt(act: string, t: number, moment: Moment): Place {
  const { seed } = moment;
  // It floats after the body, and leans a little further than the body does.
  const late = bodyAt(act, t - (act === "ring" ? 0 : act === "rise" ? 0.025 : 0.09), moment);
  const [x, y, z] = carriedBy(HANDSET, late);
  const p: Place = { x: x - HANDSET[0], y: y - HANDSET[1], z: z - HANDSET[2], rx: late.rx, ry: late.ry, rz: late.rz * 1.6 };
  const add = (more: Partial<Place>): Place => {
    for (const key of Object.keys(more) as (keyof Place)[]) p[key] += more[key]!;
    return p;
  };
  /** Along the body's own upright, so that it meets the cradle whatever the tilt. */
  const lift = (by: number, more: Partial<Place> = {}): Place => {
    const up = new Vector3(0, by, 0).applyQuaternion(turnOf(late));
    return add({ x: up.x + (more.x ?? 0), y: up.y + (more.y ?? 0), z: up.z + (more.z ?? 0), rx: more.rx ?? 0, ry: more.ry ?? 0, rz: more.rz ?? 0 });
  };
  switch (act) {
    case "rise":
      return lift(through([[0, 0], [0.5, 0], [0.72, 0.1], [1, 0]], t));
    case "windup": {
      const k = smooth(0.1, 0.4, t);
      return lift(through([[0, 0], [0.09, -0.09], [0.29, 0.38], [0.4, 0.31], [0.9, 0.36]], t), {
        x: k * 0.035 * Math.sin(t * 63 + seed), y: k * 0.02 * Math.sin(t * 91), rz: k * 0.32 * Math.sin(t * 52 + seed), rx: k * 0.1 * Math.sin(t * 67),
      });
    }
    case "ring":
      // A little further back as it lies there, clear of the front wedge.
      return lift(through([[0, 0.36], [0.05, SEATED], [0.09, SEATED], [0.15, SEATED + 0.07], [0.2, SEATED], [0.24, SEATED], [0.35, -0.12]], t) + 0.31 * (sizeAt(act, t)[1] - 1), { rz: through([[0, 0], [0.09, 0], [0.15, 0.09], [0.2, 0], [0.35, 0]], t) - late.rz * 0.6, z: through([[0, 0], [0.05, -0.02], [0.24, -0.02], [0.35, 0]], t) });
    case "whip":
      return lift(through([[0, 0], [0.13, 0.05], [0.28, 0.02], [0.5, 0]], t), { rz: through([[0, 0], [0.15, 0.18], [0.3, 0.32], [0.5, 0]], t), x: through([[0, 0], [0.28, -0.05], [0.5, 0]], t) });
    case "flinch":
      return lift(through([[0, 0], [0.09, 0.2], [0.2, 0.17]], t), { x: through([[0, 0], [0.09, 0.2], [0.2, 0.2]], t), rz: through([[0, 0], [0.1, -0.42], [0.2, -0.4]], t), ry: through([[0, 0], [0.1, 0.3], [0.2, 0.2]], t) });
    case "stagger": {
      // Falls to its left, rolls onto its back and rocks there; then leaps back to its place.
      const away = through([[0, 0], [0.2, 1], [0.86, 1], [1.12, 0]], t);
      // Out before it comes down and up before it comes in: round the body, not through it.
      const aside = through([[0, 0], [0.18, 1], [0.98, 1], [1.19, 0]], t);
      const rock = 0.3 * Math.exp(-Math.max(0, t - 0.26) * 5) * Math.sin(Math.max(0, t - 0.26) * 22);
      const q: Place = place({ rx: lerp(p.rx, 0, away), ry: lerp(p.ry, 0.5, away), rz: lerp(p.rz, -Math.PI + 0.3 + rock, away) });
      const turn = turnOf(q);
      const low = -Math.min(...HULL.map((v) => new Vector3(...v).applyQuaternion(turn).y));
      const hop = 0.07 * Math.sin(Math.PI * smooth(0.26, 0.42, t)) + 0.06 * Math.sin(Math.PI * smooth(0.82, 1.1, t));
      const falls = through([[0, 0], [0.05, -0.03], [0.26, 1], [0.8, 1], [1.02, 0]], t);
      const home = t < 0.5 ? p.y : lerp(0.14, p.y, smooth(1.06, 1.2, t));
      return { ...q, x: lerp(p.x, 0.8, aside), z: lerp(p.z, 0.3, aside), y: lerp(home, low - HANDSET[1], falls) + hop };
    }
    case "death":
      return lift(0.5 * (1 - Math.exp(-3 * t)) - 0.5 * t * t, { x: 0.1 * t, rz: -0.8 * t, rx: -1.2 * t });
    default:
      return p;
  }
}

// ---------- The cord ----------

function lineAt(act: string, t: number, moment: Moment): Line {
  const { seed, speed } = moment;
  const swing = (line: Line, seconds: number, by: number): Line => {
    const a = (t / seconds) * TURN + seed * 2.4;
    const off = (late: number): Partial<Place> => ({ x: by * Math.sin(a - late), z: by * 0.7 * Math.cos(a - late) });
    return { ...line, b: moved(line.b, place(off(0.8)), 0.5), to: moved(line.to, place(off(1.5))), plug: moved(line.plug, place(off(2.1)), 1.5) };
  };
  switch (act) {
    case "drift": {
      // Drawn out behind it, whichever way it goes.
      const pace = Math.hypot(speed.ahead, speed.left);
      const k = Math.min(1, pace / 2);
      const [ahead, left] = pace > 0.01 ? [speed.ahead / pace, speed.left / pace] : [1, 0];
      const swung = ([x, y, z]: Vec3): Vec3 => [x * ahead + z * left, y, z * ahead - x * left];
      const behind = { ...TRAILS, a: swung(TRAILS.a), b: swung(TRAILS.b), to: swung(TRAILS.to), plug: swung(TRAILS.plug) };
      return swing(between(HANGS, behind, k), ACTS.drift.seconds, 0.07);
    }
    case "windup":
      return between(HANGS, COILED, through([[0, 0], [0.09, -0.1], [0.36, 1.08], [0.48, 0.98], [0.9, 1]], t));
    case "ring": {
      // The blow opens the spring: it drops out of its coil and is thrown back, swinging up and down only.
      const open = between(COILED, between(HANGS, TRAILS, through([[0, 0], [0.18, 0.7], [0.35, 0.22]], t)), through([[0, 0], [0.03, 0], [0.2, 1.05], [0.35, 1]], t));
      return { ...open, wide: open.wide * (1 - 0.45 * smooth(0.04, 0.12, t)), flat: 0.8 * smooth(0.03, 0.12, t) };
    }
    case "whip": {
      // Swung back like a tail, then forward beneath the casing and not through it; its windings come back last.
      const lash = smooth(0.12, 0.26, t);
      const dip = Math.sin(Math.PI * lash);
      const out = between(between(HANGS, DRAWN, smooth(0, 0.12, t)), LASHED, lash);
      const under = { ...out, to: moved(out.to, place({ y: -0.4 * dip })), plug: moved(out.plug, place({ y: -0.6 * dip })) };
      const home = between(under, HANGS, smooth(0.33, 0.5, t));
      return { ...home, wide: t < 0.33 ? under.wide : HANGS.wide * smooth(0.38, 0.5, t) };
    }
    case "flinch":
      return between(HANGS, TANGLED, through([[0, 0], [0.1, 1], [0.2, 0.8]], t));
    case "stagger":
      return between(HANGS, LIES, through([[0, 0], [0.24, 1], [0.84, 1], [1.2, 0]], t));
    case "death":
      return between(HANGS, TANGLED, 1.3 * smooth(0, 0.7, t));
    default:
      return swing(HANGS, ACTS.idle.seconds, 0.035);
  }
}

const STEPS = 60;
/** Lays the cord's bones along its line, evenly over its length, and turns each along it. */
function layCord(rig: Rig, act: string, t: number, moment: Moment): void {
  const line = lineAt(act, t, moment);
  // The further down the cord, the later it hears what the body did.
  const late = (s: number): Place => bodyAt(act, t - s * 0.16, moment);
  const from = new Vector3(...carriedBy(SOCKET, bodyAt(act, t, moment), sizeAt(act, t)));
  // On the floor its line is already where it lies; only rising carries it all the way.
  const share = act === "stagger" ? 0 : 1;
  const [a, b, to] = [line.a, line.b, line.to].map((p, i) => new Vector3(...moved(p, late((i + 1) / 3), share)));
  const end = new Vector3(...moved(line.plug, late(1.15), share));
  const floor = act === "rise" ? -Infinity : CORD_THICK;
  // Falling, it is dragged along: no part of it stays above where it leaves the casing.
  const most = act === "stagger" ? from.y + 0.05 : Infinity;
  const keep = (v: Vector3): Vector3 => v.setY(Math.max(Math.min(v.y, most), floor));
  const points: Vector3[] = [];
  // It winds around the way its lower half goes, so that the windings do not tip where the line bends.
  const lies = new Quaternion().setFromUnitVectors(new Vector3(0, -1, 0), to!.clone().sub(b!).normalize());
  // Level and across its way: where it is flat, it hardly swings that way, or a cord drawn out would look like a ring from its end.
  const level = new Vector3(0, 1, 0).cross(to!.clone().sub(b!));
  if (level.lengthSq() > 1e-6) level.normalize();
  const winds = (v: Vector3): Vector3 => v.addScaledVector(level, -line.flat * v.dot(level));
  const [side, front] = [winds(new Vector3(1, 0, 0).applyQuaternion(lies)), winds(new Vector3(0, 0, 1).applyQuaternion(lies))];
  for (let i = 0; i <= STEPS; i++) {
    const s = i / STEPS;
    const r = 1 - s;
    const p = new Vector3().addScaledVector(from, r * r * r).addScaledVector(a!, 3 * r * r * s).addScaledVector(b!, 3 * r * s * s).addScaledVector(to!, s * s * s);
    const angle = Math.PI - TURN * line.turns * Math.max(0, (s - 0.5) / 0.5);
    const wide = line.wide * smooth(0.22, 0.55, s);
    points.push(keep(p.addScaledVector(side, wide * Math.cos(angle)).addScaledVector(front, wide * Math.sin(angle))));
  }
  const far = [0];
  for (let i = 1; i <= STEPS; i++) far.push(far[i - 1]! + points[i]!.distanceTo(points[i - 1]!));
  const spots: Vector3[] = [];
  for (let n = 0, i = 1; n < COILS; n++) {
    const goal = (far[STEPS]! * n) / (COILS - 1);
    while (i < STEPS && far[i]! < goal) i++;
    spots.push(points[i - 1]!.clone().lerp(points[i]!, Math.min(1, (goal - far[i - 1]!) / Math.max(1e-6, far[i]! - far[i - 1]!))));
  }
  // The bare wire leaves the last winding as it came and swings round to the plug.
  const last = spots[COILS - 1]!;
  const on = last.clone().sub(spots[COILS - 2]!).setLength(last.distanceTo(end) * 0.6).add(last);
  for (let i = 1; i <= WIRES + 1; i++) {
    const s = i / (WIRES + 1);
    spots.push(keep(last.clone().multiplyScalar((1 - s) ** 2).addScaledVector(on, 2 * s * (1 - s)).addScaledVector(end, s * s)));
  }
  let across = new Vector3(1, 0, 0);
  spots.forEach((spot, i) => {
    const next = spots[Math.min(i + 1, spots.length - 1)]!;
    const down = next.clone().sub(spots[Math.max(0, i - 1)]!).normalize();
    if (i === spots.length - 1 && floor > 0) {
      // The plug must not dig its pins in.
      const least = Math.min(0, (0.06 - spot.y) / PLUG_LONG);
      if (down.y < least) down.setY(0).setLength(Math.sqrt(1 - least * least)).setY(least);
    }
    across = across.clone().addScaledVector(down, -across.dot(down)).normalize();
    const up = down.clone().negate();
    const n = rig.at(coil(i));
    rig.turns[n]!.setFromRotationMatrix(new Matrix4().makeBasis(across, up, across.clone().cross(up)));
    const { at } = BONES[n]!;
    rig.moves[n]!.set(spot.x - at[0], spot.y - at[1], spot.z - at[2]);
  });
}

// ---------- Eye and pieces ----------

/** How far each lid is shut, 0..1, and how wide the pupil is. */
function gaze(act: string, t: number, seed: number): { up: number; low: number; pupil: number; heat: number } {
  switch (act) {
    case "idle": {
      // One blink a round, at a moment of its own.
      const at = (((t / ACTS.idle.seconds + seed * 0.37 + 0.4) % 1) + 1) % 1;
      const shut = smooth(0.8, 0.83, at) * (1 - smooth(0.85, 0.9, at));
      return { up: shut, low: shut, pupil: 1, heat: 0 };
    }
    case "rise": return { up: 1 - smooth(0.55, 0.72, t), low: 1 - smooth(0.55, 0.72, t), pupil: 1.3, heat: 0 };
    case "windup": return { up: -0.15, low: -0.15, pupil: lerp(1, 0.5, smooth(0.06, 0.3, t)), heat: smooth(0.1, 0.36, t) };
    case "ring": return { up: -0.15, low: -0.15, pupil: 1.5, heat: 1 - smooth(0.02, 0.12, t) };
    case "whip": return { up: 0.3, low: 0.25, pupil: 0.7, heat: 0 };
    case "flinch": return { up: through([[0, 0], [0.05, 0.95], [0.2, 0.6]], t), low: through([[0, 0], [0.05, 0.95], [0.2, 0.5]], t), pupil: 0.6, heat: 0 };
    case "stagger": return { up: through([[0, 0.7], [0.2, 1], [0.4, 0.8], [0.8, 0.8], [1.1, 0]], t), low: through([[0, 0.6], [0.2, 0.9], [0.4, 0.34], [0.8, 0.34], [1.1, 0]], t), pupil: 1.2, heat: 0 };
    case "death": return { up: 0, low: 0, pupil: 0.4, heat: 1 - smooth(0.1, 0.4, t) };
    default: return { up: 0, low: 0, pupil: 1, heat: 0 };
  }
}

const NONE = 0.001;

/** The body bursts: every piece away from the middle, falling and turning. */
function burst(rig: Rig, t: number): void {
  const s = Math.max(0, t - 0.1);
  PIECES.forEach(({ bone, at }, i) => {
    const out = new Vector3(at[0] - BODY[0], at[1] - BODY[1] + 0.04, at[2] - BODY[2]);
    if (bone === "dial" || bone === "eye") out.set(...OUT).multiplyScalar(bone === "eye" ? 0.2 : 0.32).add(new Vector3(bone === "eye" ? -0.06 : 0.08, 0, 0));
    const way = out.normalize().multiplyScalar(0.95 + 0.5 * ((i * 0.618) % 1));
    // Thrown hard, held back by the air.
    const far = (1 - Math.exp(-3.2 * s)) / 2;
    rig.move(bone, way.x * far, way.y * far + 0.25 * far - 0.55 * s * s, way.z * far);
    rig.turn(bone, (way.z + 0.3) * 2.2 * s, way.x * 1.7 * s, -way.x * 2.4 * s);
    rig.size(bone, 1 - 0.25 * smooth(0.3, 0.8, s));
  });
}

function pose(rig: Rig, act: string, t: number, moment: Moment): void {
  const by = bodyAt(act, t, moment);
  rig.move("body", by.x, by.y, by.z).turn("body", by.rx, by.ry, by.rz);
  const hand = handsetAt(act, t, moment);
  rig.move("handset", hand.x, hand.y, hand.z).turn("handset", hand.rx, hand.ry, hand.rz);
  layCord(rig, act, t, moment);
  rig.size("body", ...sizeAt(act, t));

  const { up, low, pupil, heat } = gaze(act, t, moment.seed);
  rig.turn("lidUp", up * LID).turn("lidLow", -low * LID).size("pupil", pupil, 1, 1).size("heat", heat > 0.01 ? 0.9 + heat * 0.1 : NONE);
  // The dial runs back while it winds up, and rattles when it rings.
  const spin = act === "windup" ? -2.3 * smooth(0.1, 0.8, t) : act === "ring" ? -2.3 * (1 - smooth(0, 0.2, t)) : 0;
  rig.turns[rig.at("dial")]!.setFromAxisAngle(new Vector3(...OUT), spin);
  if (act === "windup") rig.size("eye", 1 + 0.09 * smooth(0.1, 0.5, t));

  const charge = act === "windup" ? smooth(0.12, 0.35, t) : act === "ring" ? 1 - smooth(0.15, 0.35, t) : act === "death" ? 1 - smooth(0.1, 0.5, t) : 0;
  const flicker = Math.floor(t * 18);
  (["sparksL", "sparksR"] as const).forEach((bone, i) => {
    const k = charge * (0.55 + 0.45 * Math.abs(Math.sin(flicker * 2.7 + i * 1.9)));
    rig.size(bone, k > 0.05 ? (act === "death" ? 2 : 1.4) * k : NONE).turn(bone, 0, flicker * 1.3 + i, 0).move(bone, 0, act === "windup" ? 0.13 * charge : 0, 0);
  });
  if (act === "death") {
    burst(rig, t);
    rig.size("cracks", NONE);
    const apart = Math.max(0, t - 0.1);
    rig.move("handsetL", 0.35 * apart, 0.05 * apart, 0).turn("handsetL", 0, 0, -1.5 * apart).move("handsetR", -0.35 * apart, 0.15 * apart, 0).turn("handsetR", 0, 0, 2 * apart);
  }
}

function glow(act: string, t: number, { time, seed }: Moment): Glow {
  const breath = 0.06 * Math.sin(time * 4 + seed * 2);
  switch (act) {
    case "rise": return { weak: smooth(0.5, 0.9, t), threat: 0.7 * smooth(0.5, 0.9, t), gone: 0 };
    case "windup": return { weak: lerp(1, 2.1, smooth(0.05, 0.35, t)) + 0.15 * Math.sin(t * 60), threat: lerp(0.7, 2.2, smooth(0.05, 0.4, t)), gone: 0 };
    case "ring": return { weak: lerp(2.1, 1, smooth(0, 0.3, t)), threat: lerp(2.4, 0.8, smooth(0.05, 0.35, t)), gone: 0 };
    case "whip": return { weak: 1.15, threat: 1.3, gone: 0 };
    case "flinch": return { weak: lerp(0.35, 0.8, smooth(0.04, 0.2, t)), threat: 0.4, gone: 0 };
    case "stagger": return { weak: through([[0, 0.8], [0.2, 0.3], [0.8, 0.5], [1.2, 1]], t), threat: through([[0, 0.4], [0.2, 0.1], [0.8, 0.15], [1.2, 0.7]], t), gone: 0 };
    case "death": return { weak: lerp(2.2, 0.5, smooth(0.08, 0.6, t)), threat: lerp(2.4, 0.7, smooth(0.13, 0.4, t)), gone: Math.min(1, Math.max(0, (t - 0.12) / 0.76)) ** 1.6 };
    default: return { weak: 1 + breath, threat: 0.7 + breath, gone: 0 };
  }
}

export const phone: Creature = { name: "phone", height: 2.2, shadow: 0.42, bones: BONES, parts: phoneParts, acts: ACTS, pose, glow, burns: [0.4, 2.2] };
