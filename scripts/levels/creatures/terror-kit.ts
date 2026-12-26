import { Euler, Matrix4, Quaternion, Vector3 } from "three";
import { FOES } from "../../../src/levels/foes";
import { LEAP_HALF, leapOf } from "../../../src/levels/foes/night-terror";
import { ahead, type Foe, type FoeTune, type NightTerror } from "../../../src/levels/world";
import { cross, FINE_STROKES, hex, type Look, norm, type PaintMesh, Skin, type SkinId, type Vec3 } from "../../../src/ui/campaign/town/mesh";
import { type Act, facet, type Glow, lerp, loft, type Moment, type Rig, smooth, through } from "../../arena/creatures/rig";
import { createActs, type Cue, type Cues } from "../cues";
import { flow, stride } from "./motion";
import type { Effects, Kit, Quick, Shown } from "../things";

/**
 * What the bodies of the Night Terrors are made of: tapered limbs, hands, faces, ribs and torn cloth; the beats of a blow, which every
 * one of them has in common; how they walk; and how their sounds and outlines hang on their acts. Their rules: `src/levels/foes/night-terror.ts`.
 */

export const SIDES = [-1, 1] as const;
export const TURN = Math.PI * 2;
export const paint = (color: string, skin: SkinId = Skin.plaster): Look => ({ color: hex(color), skin, map: FINE_STROKES });
/** Colours they share. Amber belongs to the weak spot alone, ember to what hurts him. */
export const T = {
  amber: paint("#ffb02e"), ember: paint("#ff4a22"), black: paint("#171019"), dark: paint("#2b2030"),
  iron: paint("#4a3a3c"), rust: paint("#6b4238"), ironLight: paint("#75605c"), brass: paint("#a87a42"), gilt: paint("#d8ae66"), bronze: paint("#6d4a35"),
  bone: paint("#cdb79c"), boneDark: paint("#927c6c"), boneLight: paint("#e8d8bd"), skin: paint("#b89a8c"), skinDark: paint("#80655f"),
  linen: paint("#b9b5b4", Skin.awning), linenLight: paint("#dedad4", Skin.awning), linenDark: paint("#7d7a80", Skin.awning),
  wood: paint("#6d4a35", Skin.wood), woodLight: paint("#94683f", Skin.wood), woodDark: paint("#3d2a29", Skin.wood),
} as const;

// ---------- Places ----------

/** Leads points of a small thing of its own to where it belongs: turned by x, then y, then z, as `Rig.turn` does. */
export type Place = (x: number, y: number, z: number) => Vec3;
export function place(at: Vec3, turn: Vec3 = [0, 0, 0], size = 1): Place {
  const m = new Matrix4().compose(new Vector3(...at), new Quaternion().setFromEuler(new Euler(turn[0], turn[1], turn[2], "ZYX")), new Vector3(size, size, size));
  return (x, y, z) => {
    const v = new Vector3(x, y, z).applyMatrix4(m);
    return [v.x, v.y, v.z];
  };
}
export const mix = (a: Vec3, b: Vec3, k: number): Vec3 => [lerp(a[0], b[0], k), lerp(a[1], b[1], k), lerp(a[2], b[2], k)];

// ---------- Shapes ----------

/** A limb along a line of points, as thick at each as `radii` says, flat between its `sides` and closed at both ends. `flat` below 1 makes it thinner one way. */
export function tube(mesh: PaintMesh, points: readonly Vec3[], radii: readonly number[], look: Look | ((ring: number, side: number) => Look), sides = 6, flat = 1): void {
  let u: Vec3 | null = null;
  loft(mesh, points.map((p, i) => {
    const [a, b] = [points[Math.max(0, i - 1)]!, points[Math.min(points.length - 1, i + 1)]!];
    const d = norm([b[0] - a[0], b[1] - a[1], b[2] - a[2]]);
    const from: Vec3 = u ?? (Math.abs(d[0]) > 0.9 ? [0, 0, 1] : [1, 0, 0]);
    const v = norm(cross(d, from));
    const across = cross(v, d);
    u = across;
    const r = radii[i]!;
    return Array.from({ length: sides }, (_, s): Vec3 => {
      const [c, n] = [Math.cos((s / sides) * TURN) * r, Math.sin((s / sides) * TURN) * r * flat];
      return [p[0] + across[0] * c + v[0] * n, p[1] + across[1] * c + v[1] * n, p[2] + across[2] * c + v[2] * n];
    });
  }), look);
}

/** A faceted ball, wide, high and deep, as sockets, knuckles and lumps are. */
export function knob(mesh: PaintMesh, at: Vec3, [w, h, d]: Vec3, look: Look, sides = 6): void {
  loft(mesh, [[-1, 0.38], [-0.45, 0.92], [0.45, 0.92], [1, 0.38]].map(([y, r]) => Array.from({ length: sides }, (_, i): Vec3 => {
    const a = (i / sides) * TURN;
    return [at[0] + Math.sin(a) * w * r!, at[1] + y! * h, at[2] + Math.cos(a) * d * r!];
  })), look);
}

/** Cloth over rows of points, seen from both sides; `inner` colours its back. */
export function sheet(mesh: PaintMesh, rows: readonly (readonly Vec3[])[], look: Look | ((row: number, column: number) => Look), inner?: Look): void {
  const lookAt = typeof look === "function" ? look : () => look;
  for (let r = 0; r + 1 < rows.length; r++) for (let i = 0; i + 1 < rows[r]!.length; i++) {
    const [a, b, c, d] = [rows[r]![i]!, rows[r]![i + 1]!, rows[r + 1]![i + 1]!, rows[r + 1]![i]!];
    const one = lookAt(r, i);
    for (const [p, q, s] of [[a, b, c], [a, c, d]] as const) {
      facet(mesh, p, s, q, one);
      facet(mesh, p, q, s, inner ?? one);
    }
  }
}
/** A garment that hangs open below: rings from its top down, and a hem torn into teeth as long as `tears` says. */
export function gown(mesh: PaintMesh, rings: readonly (readonly Vec3[])[], look: Look | ((ring: number, side: number) => Look), lining: Look, tears: (side: number) => number): void {
  const lookAt = typeof look === "function" ? look : () => look;
  const hem = rings[rings.length - 1]!;
  const n = hem.length;
  sheet(mesh, rings.map((one) => [...one, one[0]!]), (r, i) => lookAt(r, i % n), lining);
  hem.forEach((a, i) => {
    const b = hem[(i + 1) % n]!;
    const over = rings[rings.length - 2]![i]!;
    const tip: Vec3 = [(a[0] + b[0]) / 2 + (a[0] - over[0]) * 0.1, (a[1] + b[1]) / 2 - tears(i), (a[2] + b[2]) / 2 + (a[2] - over[2]) * 0.1];
    facet(mesh, a, tip, b, lookAt(rings.length - 1, i));
    facet(mesh, a, b, tip, lining);
  });
}

/** Ribs about a spine: `count` pairs over a height, open in front by `gap`. Its middle is the origin of `at`. */
export function ribs(mesh: PaintMesh, at: Place, { count, w, d, h, gap, r, look, spine }: { count: number; w: number; d: number; h: number; gap: number; r: number; look: Look; spine?: Look }): void {
  for (let i = 0; i < count; i++) {
    const k = i / Math.max(1, count - 1);
    const y = h * (0.5 - k);
    const wide = w * (0.78 + 0.32 * Math.sin(Math.PI * Math.min(1, 0.25 + k * 0.75)));
    for (const s of SIDES) {
      const a0 = Math.asin(Math.min(0.95, gap / wide));
      mesh.wire(Array.from({ length: 6 }, (_, n) => {
        const a = lerp(Math.PI * 0.97, a0, n / 5);
        return at(s * Math.sin(a) * wide, y - 0.16 * h * Math.sin((n / 5) * Math.PI * 0.62) + 0.04 * h, Math.cos(a) * d);
      }), r, look, 4);
    }
  }
  if (!spine) return;
  const bones = Math.ceil(count * 1.6);
  for (let i = 0; i < bones; i++) knob(mesh, at(0, h * (0.62 - 1.3 * (i / (bones - 1))), -d), [r * 2.3, (h / bones) * 0.5, r * 2.3], spine, 5);
}

/** A hand from its wrist: fingers along -y, the palm towards +z, the thumb on the side `s`. `spread` and `curl` in radians, `long` the longest finger. */
export function hand(mesh: PaintMesh, at: Place, s: number, look: Look, { palm = 0.09, long = 0.11, r = 0.012, spread = 0.2, curl = 0.35, claw = 0 }: { palm?: number; long?: number; r?: number; spread?: number; curl?: number; claw?: number } = {}): void {
  const w = palm * 0.42;
  loft(mesh, [[-palm, w, r * 1.2], [-palm * 0.5, w * 1.05, r * 1.5], [0, w * 0.55, r * 1.35]].map(([y, a, b]) => ([[a, -b], [-a, -b], [-a, b], [a, b]] as const).map(([x, z]) => at(x!, y!, z!))), look);
  const digit = (from: [number, number, number], lean: number, length: number, bend: number) => {
    let [x, y, z] = from;
    const line = [at(x, y, z)];
    for (let i = 0; i < 3; i++) {
      const [l, c] = [length * [0.42, 0.33, 0.25][i]!, bend * (i + 0.4)];
      [x, y, z] = [x + Math.sin(lean) * l * Math.cos(c), y - Math.cos(lean) * l * Math.cos(c), z + Math.sin(c) * l];
      line.push(at(x, y, z));
    }
    tube(mesh, line, [r, r * 0.95, r * 0.8, claw || r * 0.45], look, 4);
  };
  for (let i = 0; i < 4; i++) digit([(i - 1.5) * w * 0.58, -palm * 0.95, 0], (i - 1.5) * spread, long * [0.88, 1, 0.94, 0.74][s > 0 ? 3 - i : i]!, curl);
  digit([s * w * 0.9, -palm * 0.35, r * 0.6], s * (0.55 + spread), long * 0.72, curl * 0.8);
}

/** A flat outline of points laid as a fan, seen from in front (+z of its place). */
export function patch(mesh: PaintMesh, points: readonly Vec3[], look: Look): void {
  const n = points.length;
  const middle = [0, 1, 2].map((k) => points.reduce((sum, p) => sum + p[k]!, 0) / n) as unknown as Vec3;
  points.forEach((p, i) => facet(mesh, middle, p, points[(i + 1) % n]!, look));
}

export interface Face {
  /** Half its width and height, and how far it bulges. */
  w: number;
  h: number;
  d: number;
  skin: Look;
  shade: Look;
  hollow: Look;
  /** How far the mouth stands open, as a share of its height; 0 is a line. */
  mouth?: number;
  /** Half the height of an eye as a share of the face; 0 leaves the eyes out. */
  eyes?: number;
  /** A bright point in each eye. */
  pupils?: Look;
  nose?: number;
}
/** A face as a mask that looks along +z of its place, with +y as its top. */
export function face(mesh: PaintMesh, at: Place, { w, h, d, skin, shade, hollow, mouth = 0, eyes = 0.09, pupils, nose = 0.24 }: Face): void {
  const rows = [[-1, 0.3], [-0.72, 0.68], [-0.32, 0.9], [0.12, 1], [0.55, 0.9], [0.88, 0.56], [1, 0.2]] as const;
  const depth = (x: number, y: number): number => d * Math.sqrt(Math.max(0, 1 - x * x)) * Math.sqrt(Math.max(0, 1 - y * y * 0.82));
  const columns = [-1, -0.7, -0.32, 0, 0.32, 0.7, 1];
  const point = (r: number, c: number): Vec3 => {
    const [y, wide] = rows[r]!;
    const x = columns[c]! * wide;
    const socket = r === 3 && (c === 2 || c === 4) ? -0.2 * d : 0;
    const bridge = c === 3 && r === 2 ? nose * d * 1.5 : c === 3 && r === 3 ? nose * d * 0.6 : 0;
    return at(x * w, y * h, depth(columns[c]! * 0.97, y) + socket + bridge);
  };
  for (let r = 0; r < rows.length - 1; r++) for (let c = 0; c < columns.length - 1; c++) {
    const look = c === 0 || c === 5 || r === 0 ? shade : skin;
    facet(mesh, point(r, c), point(r, c + 1), point(r + 1, c + 1), look);
    facet(mesh, point(r, c), point(r + 1, c + 1), point(r + 1, c), look);
  }
  const lies = (x: number, y: number, out = 0.05): Vec3 => at(x * w, y * h, depth(x, y) + out * d);
  const round = (x: number, y: number, a: number, b: number, look: Look, out: number, n = 8): void => patch(mesh, Array.from({ length: n }, (_, i) => lies(x + Math.cos((i / n) * TURN) * a, y + Math.sin((i / n) * TURN) * b, out)), look);
  if (eyes > 0) for (const s of SIDES) {
    round(s * 0.4, 0.14, 0.2, eyes, hollow, 0.1);
    if (pupils) round(s * 0.4, 0.14, 0.06, Math.min(0.06, eyes * 0.7), pupils, 0.15, 5);
  }
  if (mouth > 0.1) round(0, -0.52, 0.34, mouth, shade, 0.17, 10);
  round(0, -0.52, 0.27, Math.max(0.025, mouth * 0.82), hollow, 0.23, 10);
}

/** Teeth of cones between two points, tips along `way`. */
export function teeth(mesh: PaintMesh, a: Vec3, b: Vec3, way: Vec3, count: number, look: Look, wide = 0.8): void {
  for (let i = 0; i < count; i++) {
    const [p, q] = [mix(a, b, (i + 0.5 - wide / 2) / count), mix(a, b, (i + 0.5 + wide / 2) / count)];
    const m = mix(p, q, 0.5);
    const tip: Vec3 = [m[0] + way[0], m[1] + way[1], m[2] + way[2]];
    facet(mesh, p, q, tip, look);
    facet(mesh, q, p, tip, look);
  }
}

// ---------- Beats ----------

/** What the body has to know of its rules: the second in the warning at which it is done gathering, the second in the blow at which it lands, and how long it lies broken. */
export interface Timing {
  tune: FoeTune;
  gait: string;
  strike: string;
  gather: number;
  hits: number;
  broken: number;
  /** Seconds of one round of its gait. */
  round: number;
  death?: number;
}
export const actsOf = ({ tune, gait, strike, broken, round, death = 1.15 }: Timing): Record<string, Act> => ({
  idle: { seconds: 2.6, loops: true }, [gait]: { seconds: round, loops: true }, rise: { seconds: tune.rise, loops: false },
  windup: { seconds: tune.windup, loops: false }, [strike]: { seconds: tune.lunge, loops: false }, rest: { seconds: tune.rest, loops: false },
  flinch: { seconds: tune.flinch, loops: false }, stagger: { seconds: tune.stagger, loops: false }, broken: { seconds: broken, loops: false }, death: { seconds: death, loops: false },
});

/** How far it is in each beat, 0 to 1. What it does not do just now is 0. */
export interface Beats {
  /** The opposite way first. */
  gather: number;
  /** The picture it stands in before the blow, with a slight tremble. */
  held: number;
  /** The blow, a little beyond 1 as its weight runs on, back to 0 as it rests. */
  blow: number;
  /** A shot has hit it: short, or so that it reels. */
  hurt: number;
  reel: number;
  /** It is broken: 0 to 1 and back at the end, and for how many seconds, -1 when it is whole. */
  down: number;
  broken: number;
  fall: number;
  /** 0 as it comes up out of the floor, else 1. */
  rise: number;
  /** It breathes, -1 to 1; and whether it goes. */
  breath: number;
  goes: number;
}
export function beatsOf({ tune, gait, strike, gather: g, hits, broken }: Timing, act: string, t: number, { time, seed }: Moment): Beats {
  const b: Beats = { gather: 0, held: 0, blow: 0, hurt: 0, reel: 0, down: 0, broken: -1, fall: 0, rise: 1, breath: Math.sin(time * 2.2 + seed * 1.7), goes: act === gait ? 1 : 0 };
  if (act === "windup") {
    b.gather = through([[0, 0], [g * 0.7, 1], [g * 0.92, 0.94], [Math.min(tune.windup, g + 0.1), 0]], t);
    b.held = through([[g * 0.86, 0], [Math.min(tune.windup - 0.02, g + 0.1), 1.05], [tune.windup, 1]], t) + 0.025 * smooth(g, g + 0.1, t) * Math.sin(t * 57);
  } else if (act === strike) {
    b.held = 1 - smooth(0, hits, t);
    b.blow = flow([[0, 0], [hits, 1], [hits + 0.08, 1.12], [hits + 0.24, 1]], t);
  } else if (act === "rest") b.blow = through([[0, 1], [tune.rest * 0.2, 1.05], [tune.rest * 0.62, -0.08], [tune.rest * 0.9, 0]], t);
  else if (act === "flinch") b.hurt = through([[0, 0], [tune.flinch * 0.3, 1], [tune.flinch, 0]], t);
  else if (act === "stagger") b.reel = through([[0, 0], [tune.stagger * 0.14, 1], [tune.stagger * 0.45, 0.6], [tune.stagger, 0]], t);
  else if (act === "broken") [b.down, b.broken] = [smooth(0, 0.22, t) * (1 - smooth(broken - 0.42, broken, t)), t];
  else if (act === "death") b.fall = smooth(0.03, 0.72, t);
  else if (act === "rise") b.rise = through([[0, 0], [tune.rise * 0.7, 1.05], [tune.rise, 1]], t);
  return b;
}

/** Its weak spot flares as it is laid bare, and gutters while it is broken. */
export function lightOf({ tune, strike, gather, hits, broken, death = 1.15 }: Timing, act: string, t: number): Glow {
  const gone = act === "death" ? smooth(death * 0.3, death, t) : 0;
  const weak = act === "windup" ? lerp(0.95, 1.9, smooth(gather * 0.7, gather + 0.05, t)) : act === strike ? 1.8
    : act === "broken" ? through([[0, 2.3], [0.12, 2.3], [0.4, 0.5], [broken - 0.3, 0.6], [broken, 1]], t) * (0.88 + 0.12 * Math.sin(t * 31)) : act === "rest" || act === "stagger" ? 1.35 : 0.95;
  const threat = act === "windup" ? smooth(gather * 0.5, tune.windup, t) * 1.7 : act === strike ? 2 * (1 - smooth(hits + 0.05, hits + 0.22, t)) : 0;
  return { weak: weak * (1 - gone), threat, gone };
}

// ---------- Legs ----------

export interface Leg {
  upper: string;
  lower: string;
  /** Where the foot stands as modelled, and what the knee points at. */
  foot: Vec3;
  pole: Vec3;
  /** Its place in the round of steps, 0 to 1. */
  phase: number;
}
/** Sets every foot down where it stands and lifts it over to the next place, by the way it has gone: feet that stand do not slide. */
export function step(rig: Rig, legs: readonly Leg[], { way, trod = way, speed }: Moment, { goes, stride: long, lift, shift }: { goes: number; stride: number; lift: number; shift?: (leg: Leg, i: number) => Vec3 }): void {
  const fast = Math.hypot(speed.ahead, speed.left) || 1;
  legs.forEach((leg, i) => {
    const phase = trod / long + leg.phase;
    const k = phase - Math.floor(phase);
    const along = goes * long * (k < 0.5 ? 0.25 - k : lerp(-0.25, 0.25, stride((k - 0.5) * 2).along));
    const up = goes * (k < 0.5 ? 0 : lift * stride((k - 0.5) * 2).up);
    const [x, y, z] = shift?.(leg, i) ?? [0, 0, 0];
    rig.reach(leg.upper, leg.lower, leg.foot, [leg.foot[0] + x + (along * speed.left) / fast, leg.foot[1] + y + up, leg.foot[2] + z + (along * speed.ahead) / fast], leg.pole);
  });
}

/** `Rig.reach` turns a lower limb over about its own length when its joint, as modelled, is bent further than a right angle. This turns it back. */
export function turnBack(rig: Rig, lower: string, joint: Vec3, end: Vec3): void {
  rig.turns[rig.at(lower)]!.multiply(new Quaternion().setFromAxisAngle(new Vector3(end[0] - joint[0], end[1] - joint[1], end[2] - joint[2]).normalize(), Math.PI));
}

// ---------- Outlines and sounds ----------

type Spots = Pick<Foe, "x" | "y" | "z" | "heading">;
const at3 = ({ x, y, z }: { x: number; y: number; z: number }): [number, number, number] => [x, y, z];
/** The slice of floor that a blow will cover, from its feet: its edge glows, and its arc runs outwards as time goes by. */
export function cone(quick: Quick, foe: Spots, reach: number, half: number, done: number): void {
  const from = ahead(foe, 0.4, 0, 0.05);
  for (const s of SIDES) quick.beam(at3(from), at3(ahead({ ...foe, heading: foe.heading + s * half }, reach, 0, 0.05)), 0.025 + 0.025 * done, T.ember.color, 0.8 + done);
  for (const [r, wide] of [[reach, 0.05], [reach * done, 0.09]] as const) if (r > 0.5) quick.hoop([foe.x, foe.y + 0.05, foe.z], r, wide, T.ember.color, 0.7 + done, 14, foe.heading - half, foe.heading + half);
}
/** The strip that a leap or a beam will cover. */
export function lane(quick: Quick, foe: Spots, long: number, half: number, done: number): void {
  for (const s of SIDES) quick.beam(at3(ahead(foe, 0.45, s * half, 0.05)), at3(ahead(foe, long, s * half, 0.05)), 0.022 + 0.022 * done, T.ember.color, 0.8 + done);
  quick.beam(at3(ahead(foe, long, -half, 0.05)), at3(ahead(foe, long, half, 0.05)), 0.05, T.ember.color, 0.8 + done);
  quick.beam(at3(ahead(foe, long * done, -half, 0.05)), at3(ahead(foe, long * done, half, 0.05)), 0.07, T.ember.color, 0.6 + done);
}
/** The strip of a leap (`leapsOn`), as wide and as long as it hurts. */
export const leapLane = (quick: Quick, foe: Spots, tune: FoeTune, done: number): void => lane(quick, foe, leapOf(tune), LEAP_HALF, done);

/** What one of them sounds like and shows besides its body. Cues of a gait come round with it. */
export interface Voice {
  who: NightTerror;
  timing: Timing;
  cues: Cues;
  /** Heard as it breaks. */
  breaks: readonly Cue[];
  draws?: readonly string[];
  /** The outline of its blow while it warns, `done` 0 to 1. */
  warns?(quick: Quick, foe: Foe, done: number): void;
  more?(kit: Kit): Partial<Shown>;
}
export const voiced = ({ who, timing, cues, breaks, draws = [], warns, more }: Voice): Effects => (kit) => {
  const acts = createActs(kit.sound, cues);
  const own = more?.(kit);
  return {
    draws,
    show(scene) {
      const { w, dt } = scene;
      const mine = w.foes.filter((foe) => foe.who === who);
      for (const foe of mine) {
        const { act, t } = FOES[who].doing(foe, w);
        acts.hear(foe, act, t, dt, { round: act === timing.gait ? timing.round : act === "idle" ? 2.6 : Infinity });
        if (act === "windup" && warns && t !== null) warns(kit.quick, foe, smooth(timing.gather * 0.4, timing.tune.windup, t));
      }
      acts.keep(mine);
      own?.show?.(scene);
    },
    happen(event, w) {
      if (own?.happen?.(event, w)) return true;
      if (event.kind === "own" && event.what === `${who} breaks`) {
        for (const [, name, loud, pace] of breaks) kit.sound(name, event, loud, pace);
        kit.burst([event.x, event.y, event.z], 16, T.amber.color, 3.2, 0.05, 6);
        return true;
      }
      // Its coming and its warning are heard in its own voice.
      return (event.kind === "rise" || event.kind === "windup") && event.who === who ? true : undefined;
    },
  };
};
