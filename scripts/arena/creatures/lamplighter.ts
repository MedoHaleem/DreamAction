import { ShapeUtils, Vector2 } from "three";
import { hex, PaintMesh, scale, type Look, type Rgb, type Vec3 } from "../../../src/ui/campaign/town/mesh";
import { BLEND, type Bone, type Creature, facet, lerp, loft, type Moment, type Part, ring, type Rig, smooth, through } from "./rig";

/**
 * The Lamplighter, the banisher's revolver: a street lantern turns where the cylinder would be. It hangs in the bone of
 * his hand, so its axes are the hand's: the barrel along +y, up +x, his left +z, and 0, 0, 0 the middle of the palm.
 * Shapes are written as they were read off the sheet, in centimetres: [along the barrel, up].
 */

const STEEL = hex("#243056");
const EDGE = hex("#6f83aa");
const BORE = hex("#141a30");
const BRASS = hex("#cf8b32");
const SHINE = hex("#f2b947");
const BRONZE = hex("#86602b");
const WALNUT = hex("#6d432c");
const GRAIN = hex("#94613f");
const FLECK = hex("#ffdf8a");
/** The glass of one pane, facet by facet. Every pane is the same, so a lantern turned by a sixth looks as before. */
const GLASS = ["#ff962c", "#ffb84e", "#ffdc92", "#ffaa3c"].map(hex);

/** The middle of the gun, to the left of the palm's own middle. */
const MID = -1.2;
/** The line the lantern turns about, and the one the barrel lies on: a sixth of a turn apart is a chamber in line. */
const AXLE = 4.9;
const BARREL = 6.6;
const CHAMBER = BARREL - AXLE;
const MUZZLE = 27.5;
/** The hinge of the crane that lets the lantern out to the left. */
const HINGE = { up: 1.2, left: MID + 1.2 };
const SIXTH = Math.PI / 3;
const STARS = [0, 1, 2, 3, 4, 5] as const;

type Flat = readonly [along: number, up: number];
const at = (along: number, up: number, left = MID): Vec3 => [up / 100, along / 100, left / 100];

/** A little lighter or darker, so that neighbouring facets part. */
const tone = (color: Rgb, i: number): Look => ({ color: scale(color, [1, 1.16, 0.88, 1.07, 0.94][i % 5]!) });

/** An outline cut from a plate, `half` thick to each side of `middle`; `bevel` takes its edges off, `broad` as far in as that. */
function plate(mesh: PaintMesh, outline: readonly Flat[], half: number, color: Rgb, more: { bevel?: number; broad?: number; edge?: Rgb; middle?: number } = {}): void {
  const { bevel = 0, edge = color, middle = MID } = more;
  const broad = more.broad ?? bevel;
  const points = outline.map(([along, up]) => new Vector2(up, along));
  if (ShapeUtils.isClockWise(points)) points.reverse();
  const n = points.length;
  const inner = points.map((p, i) => {
    if (!bevel) return p;
    const [a, b] = [p.clone().sub(points[(i + n - 1) % n]!).normalize(), points[(i + 1) % n]!.clone().sub(p).normalize()];
    const way = new Vector2(-a.y - b.y, a.x + b.x).normalize();
    return p.clone().addScaledVector(way, broad / Math.max(0.6, way.dot(new Vector2(-a.y, a.x))));
  });
  const lay = (ps: readonly Vector2[], left: number): Vec3[] => ps.map((p) => at(p.y, p.x, middle + left));
  const rings = bevel ? [lay(inner, -half), lay(points, bevel - half), lay(points, half - bevel), lay(inner, half)] : [lay(points, -half), lay(points, half)];
  loft(mesh, rings, (r, i) => tone(bevel && r !== 1 ? edge : color, i), "none");
  for (const [a, b, c] of ShapeUtils.triangulateShape(inner, []) as [number, number, number][]) {
    const [low, high] = [rings[0]!, rings[rings.length - 1]!];
    facet(mesh, high[a]!, high[b]!, high[c]!, { color });
    facet(mesh, low[c]!, low[b]!, low[a]!, { color });
  }
}

/** A star painted on a side of the gun; `side` 1 is his left. */
function fleck(mesh: PaintMesh, along: number, up: number, size: number, off: number, side: 1 | -1): void {
  const tip = (i: number): Vec3 => {
    const [a, r] = [(i / 8) * Math.PI * 2, i % 2 ? size * 0.3 : i % 4 ? size * 0.75 : size];
    return at(along + Math.sin(a) * r, up + Math.cos(a) * r, MID + side * off);
  };
  const top = at(along, up, MID + side * (off + 0.12));
  for (let i = 0; i < 8; i++) {
    const [a, b] = [tip(i), tip((i + 1) % 8)];
    const look: Look = { color: scale(FLECK, i % 2 ? 1 : 0.8), glow: 0.75 };
    if (side > 0) facet(mesh, a, b, top, look);
    else facet(mesh, b, a, top, look);
  }
}

const chamber = (i: number): readonly [up: number, left: number] => {
  const a = SIXTH * (i + 0.5);
  return [AXLE + Math.sin(a) * CHAMBER, MID + Math.cos(a) * CHAMBER];
};

function parts(): Part[] {
  const make = (bone: string, build: (mesh: PaintMesh) => void, lit?: Part["lit"]): Part => {
    const mesh = new PaintMesh();
    build(mesh);
    return { bone, mesh, ...(lit && { lit }) };
  };
  const round = (along: number, up: number, r: number, sides: number, turn = 0): Vec3[] => ring(at(along, up), r / 100, r / 100, sides, turn);
  return [
    make("body", (mesh) => {
      // The frame, open where the lantern sits.
      plate(mesh, [
        [-5.4, 4.1], [-3.7, 4.5], [-2.2, 5.6], [-1.1, 7.1], [-0.4, 8.85], [2.3, 8.85], [3, 7.75], [0.7, 7.75], [0.7, 1.95], [6.8, 1.95],
        [6.8, 0.6], [4.9, 0.2], [3.5, 0.4], [-0.4, 0.4], [-1, -0.7], [-2.4, -0.8], [-3.2, 1.2],
      ], 1.7, STEEL, { bevel: 0.35, edge: EDGE });
      loft(mesh, [round(-1.5, AXLE, 1.5, 8), round(-0.2, AXLE, 2.6, 8), round(0.75, AXLE, 2.75, 8)], (r, i) => tone(r ? EDGE : STEEL, i));
      plate(mesh, [[2.3, 8.85], [6.9, 8.85], [6.9, 7.75], [3, 7.75]], 1.6, BRASS);
      plate(mesh, [[6.6, 8.85], [8, 8.85], [9.3, 8.2], [9.3, 1.7], [8.5, 1], [6.6, 0.65]], 2, BRASS, { bevel: 0.5, edge: SHINE });
      // The barrel, eight-sided, and the hole in it.
      const flat = Math.PI / 8;
      loft(mesh, [round(9, BARREL, 1.57, 8, flat), round(MUZZLE - 0.3, BARREL, 1.57, 8, flat), round(MUZZLE, BARREL, 1.35, 8, flat), round(MUZZLE, BARREL, 0.85, 8, flat), round(MUZZLE - 1.5, BARREL, 0.8, 8, flat)],
        (r, i) => (r === 3 || r === 4 ? { color: BORE } : tone(r ? EDGE : i === 1 || i === 0 || i === 2 ? EDGE : STEEL, i)), "last");
      plate(mesh, [[9, 4.4], [16, 4.4], [15.6, 3.5], [10.6, 3], [9, 2.3]], 0.8, STEEL);
      plate(mesh, [[23.4, 7.9], [25.1, 8.5], [25.5, 9.15], [26.5, 9.15], [26.8, 7.9]], 0.4, EDGE);
      for (const side of [0.75, -0.75]) plate(mesh, [[-0.3, 8.8], [-0.3, 9.45], [0.2, 9.45], [0.8, 8.8]], 0.35, EDGE, { middle: MID + side });
      plate(mesh, [
        [-1.4, -0.7], [-0.8, -2.2], [0.2, -2.85], [1.5, -2.9], [3.3, -2.4], [4.3, -1.2], [4.9, 0.4],
        [3.6, 0.5], [3.6, -1], [2.9, -1.9], [1.4, -2.35], [0.4, -2.3], [-0.3, -1.7], [-0.8, -0.5],
      ], 0.6, EDGE);
      for (const side of [1, -1] as const) {
        fleck(mesh, -1.65, 3, 1.25, 1.72, side);
        fleck(mesh, 4.4, 1.15, 0.7, 1.72, side);
        // The screw that the crane hinges on.
        const rim = [0, 1, 2, 3, 4, 5].map((i) => at(8 + Math.sin(i * SIXTH) * 0.62, 2.35 + Math.cos(i * SIXTH) * 0.62, MID + side * 2.02));
        rim.forEach((p, i) => facet(mesh, side > 0 ? p : rim[(i + 1) % 6]!, side > 0 ? rim[(i + 1) % 6]! : p, at(8, 2.35, MID + side * 2.25), tone(EDGE, i)));
      }
    }),
    make("body", (mesh) => plate(mesh, [
      [-5.4, 4.1], [-2.8, 2.1], [-2, -0.75], [-3.3, -1.6], [-4.25, -4.5], [-4, -8], [-10.2, -8], [-8.5, -2.2], [-5.9, 1.5],
    ], 1.7, WALNUT, { bevel: 0.75, broad: 1.55, edge: GRAIN })),
    make("hammer", (mesh) => plate(mesh, [
      [-2.9, 4.5], [-2.6, 5.4], [-2.7, 6.3], [-3.6, 7.1], [-4.6, 7.3], [-4.5, 7.85], [-3.7, 7.9], [-2.4, 7.2], [-1.3, 8.1], [-0.7, 7.9], [-0.8, 4.4],
    ], 0.65, SHINE)),
    make("trigger", (mesh) => plate(mesh, [[-0.2, 0.6], [0.55, -0.4], [0.7, -1.3], [1.3, -1.9], [1.7, -1.8], [1.1, -0.9], [1.4, 0.6]], 0.4, SHINE)),
    make("crane", (mesh) => {
      const arm = ([up, left]: readonly [number, number], half: number, along: number): Vec3[] => [at(along, up - half, left - half), at(along, up - half, left + half), at(along, up + half, left + half), at(along, up + half, left - half)];
      // The arm lies in the narrow gap before the lantern; its rod runs under the barrel.
      loft(mesh, [arm([HINGE.up + 1.2, MID + 0.5], 0.6, 6.25), arm([HINGE.up + 1.2, MID + 0.5], 0.6, 9)], { color: BRONZE });
      loft(mesh, [round(6.1, AXLE - 0.1, 0.5, 5), round(14.4, AXLE - 0.1, 0.6, 5), round(16.4, AXLE - 0.1, 0.55, 5)], (r, i) => tone(r ? SHINE : BRONZE, i), "last");
    }),
    make("drum", (mesh) => {
      for (const [from, to] of [[0.9, 1.5], [5.6, 6.2]] as const) loft(mesh, [round(from, AXLE, 3.2, 6), round(to, AXLE, 3.2, 6)], (r) => ({ color: r ? BRASS : SHINE }));
      loft(mesh, [round(2.95, AXLE, 3, 6), round(3.25, AXLE, 3, 6)], { color: BRONZE }, "none");
      for (const i of STARS) {
        const post = (along: number): Vec3[] => [0, 1, 2].map((k) => {
          const [a, r] = [SIXTH * i + (k - 1) * (k === 1 ? 0 : 0.12), k === 1 ? 3.1 : 2.7];
          return at(along, AXLE + Math.sin(a) * r, MID + Math.cos(a) * r);
        });
        loft(mesh, [post(1.4), post(5.7)], (_, side) => ({ color: side ? BRASS : BRONZE }), "none");
      }
    }),
    make("drum", (mesh) => {
      const panes = [[1.5, 2.95], [3.25, 5.6]] as const;
      for (const [from, to] of panes) {
        const [low, high] = [round(from, AXLE, 2.75, 6), round(to, AXLE, 2.75, 6)];
        for (const i of STARS) {
          const j = (i + 1) % 6;
          const a = SIXTH * (i + 0.5);
          const middle = at((from + to) / 2, AXLE + Math.sin(a) * 2.5, MID + Math.cos(a) * 2.5);
          const corners = [low[i]!, low[j]!, high[j]!, high[i]!];
          corners.forEach((p, k) => facet(mesh, p, corners[(k + 1) % 4]!, middle, { color: GLASS[k]! }));
        }
      }
      // The noses of the six shots.
      for (const i of STARS) {
        const [up, left] = chamber(i);
        const foot = ring(at(6.2, up, left), 0.0055, 0.0055, 4, SIXTH * i);
        foot.forEach((p, k) => facet(mesh, p, foot[(k + 1) % 4]!, at(6.6, up, left), { color: GLASS[k]! }));
      }
    }, "weak"),
    ...STARS.map((i) => make(`star${i}`, (mesh) => {
      const [up, left] = chamber(i);
      const tips = Array.from({ length: 8 }, (_, k) => ring(at(0.85, up, left), k % 2 ? 0.0032 : 0.0095, k % 2 ? 0.0032 : 0.0095, 8, SIXTH * i)[k]!);
      tips.forEach((p, k) => {
        const q = tips[(k + 1) % 8]!;
        const look: Look = { color: GLASS[k % 2 ? 1 : 2]!, glow: 1.8 };
        facet(mesh, p, q, at(1.2, up, left), look);
        facet(mesh, q, p, at(0.5, up, left), look);
      });
    })),
  ];
}

const bones: readonly Bone[] = [
  { name: "body", at: [0, 0, 0] },
  { name: "hammer", parent: "body", at: at(-1.4, 4.7) },
  { name: "trigger", parent: "body", at: at(0.7, 0.6) },
  { name: "crane", parent: "body", at: at(6, HINGE.up, HINGE.left) },
  { name: "drum", parent: "crane", at: at(3.5, AXLE) },
  ...STARS.map((i): Bone => ({ name: `star${i}`, parent: "drum", at: at(0.85, ...chamber(i)) })),
];

const FIRE = 0.24;
const RELOAD = 1.1;
const EMPTY = 0.2;
/** Out to the left, and shut again. */
const OPENS = 0.12;
const SHUTS = 0.95;
const OPEN = 1.75;
/** When a star sets off, and how long it flies. */
const FLIGHT = 0.1;
const BETWEEN = 0.09;
/** Which one it is that comes in: the lantern steps on after each, so that they all go in at the same place. */
const order = (i: number): number => (6 - i) % 6;
const leaves = (i: number): number => 0.25 + order(i) * BETWEEN;
/** Seconds since the last star came home, and how many are in. */
function loaded(t: number): { since: number; count: number } {
  const count = Math.min(6, Math.max(0, Math.floor((t - 0.25 - FLIGHT) / BETWEEN + 1)));
  return { since: t - 0.25 - FLIGHT - (count - 1) * BETWEEN, count };
}

/** How far the lantern has turned in an act, in sixths. */
function turned(act: string, t: number): number {
  if (act === "fire") return through([[0.03, 0], [0.13, 1.14], [0.18, 0.96], [0.22, 1]], t);
  if (act === "empty") return through([[0, 0], [0.04, 0.16], [0.09, -0.05], [0.14, 0]], t);
  // A step for every star, one whole turn in all, and another after it has shut, quick at first.
  if (act === "reload") {
    const { since, count } = loaded(t);
    const steps = count === 0 ? 0 : count - 1 + through([[0.005, 0], [0.045, 1.12], [0.07, 1]], since);
    return steps + 6 * (1 - (1 - Math.min(1, Math.max(0, (t - SHUTS + 0.02) / (RELOAD - SHUTS - 0.01)))) ** 2.2);
  }
  return 0;
}

/** Sixths already turned when this act began: without them the lantern would turn back while one act leads over to the next. */
function already(t: number, { t: now, before }: Moment): number {
  return before && t === now ? Math.ceil(turned(before.act, before.t) - 0.2) : 0;
}

/** How much of this act shows while it leads over from the one before. */
const shown = (t: number, { t: now, before }: Moment): number => (before && t === now && t < BLEND ? smooth(0, BLEND, t) : 1);

function pose(rig: Rig, act: string, t: number, moment: Moment): void {
  const sixths = already(t, moment) + turned(act, t);
  rig.turn("drum", 0, sixths * SIXTH);
  // Hammer and trigger begin where they end up: leading over from the act before is what makes them fall. That alone is
  // slow for a shot, so they aim further at first.
  const k = shown(t, moment);
  const quick = 1 / Math.max(0.3, k);
  if (act === "fire") {
    rig.turn("hammer", 0, 0, quick * through([[0, 0.5], [0.09, 0.5], [0.17, -0.35], [0.22, 0]], t));
    rig.turn("trigger", 0, 0, quick * through([[0, 0.45], [0.09, 0.45], [0.18, 0]], t));
    // Light bursts out of the gap before the lantern, as two of its stars. It must be there at once, so the leading over is undone.
    const burst = through([[0, 1], [0.035, 0.82], [0.13, 0]], t);
    const over = 1 / Math.max(0.02, k);
    const bloom = moment.flash ?? 1;
    [0, 3].forEach((i, n) => {
      const [up, left] = chamber(i);
      rig.move(`star${i}`, ((AXLE - up) / 100) * burst * over * bloom, 0.0555 * burst * over * bloom, ((MID - left) / 100) * burst * over * bloom);
      const wide = 1 + (n ? 4.6 : 6.6) * burst * over * bloom;
      rig.size(`star${i}`, wide, 1 + 1.5 * burst * over * bloom, wide);
      rig.turn(`star${i}`, 0, n * (Math.PI / 4) * Math.min(1, burst * 4));
    });
  } else if (act === "empty") {
    rig.turn("hammer", 0, 0, quick * through([[0, 0.5], [0.07, 0.5], [0.1, 0.28], [0.13, 0.46], [0.19, 0]], t));
    rig.turn("trigger", 0, 0, quick * through([[0, 0.45], [0.12, 0.45], [0.19, 0]], t));
  } else if (act === "reload") {
    rig.turn("hammer", 0, 0, through([[0, 0], [0.1, -0.3], [0.9, -0.3], [SHUTS, 0.12], [1.04, 0]], t));
    // Around the barrel's way, minus is towards his left.
    // It gives a little under every star that comes in.
    const { since, count } = loaded(t);
    const dip = count === 0 ? 0 : 0.07 * through([[0, 0], [0.02, 1], [0.055, -0.3], [0.085, 0]], since);
    rig.turn("crane", 0, -dip - OPEN * through([[OPENS - 0.02, 0], [0.2, 1.1], [0.26, 0.97], [0.3, 1], [0.84, 1], [0.88, 1.05], [SHUTS, 0]], t));
    const back = sixths * SIXTH;
    STARS.forEach((i) => {
      const flown = (t - leaves(i)) / FLIGHT;
      const star = `star${i}`;
      if (flown <= 0) return void rig.size(star, 0.001);
      if (flown >= 1) return void rig.size(star, 1 + 0.5 * (1 - smooth(1, 1.6, flown)));
      // From behind and from the left, where his other hand is, and quicker as it comes home.
      const left = 0.03 * (1 - flown) ** 2;
      const far = 1 - flown * flown;
      rig.move(star, -Math.sin(back) * left, -0.065 * far, Math.cos(back) * left);
      rig.turn(star, (1 - flown) * 5, (1 - flown) * 2);
      rig.size(star, lerp(0.4, 1.5, smooth(0, 0.35, flown)));
    });
  }
}

/** The lantern in the hand: a slow breath with a quick, small flicker on it. */
const burning = ({ time, seed }: Moment): number => 0.8 + 0.08 * Math.sin(time * 2.3 + seed) + 0.05 * Math.sin(time * 11.7 + seed * 3) * Math.sin(time * 5.1);

function light(act: string, t: number, moment: Moment): number {
  const usual = burning(moment);
  if (act === "fire") return usual + 2.6 * Math.exp(-t / 0.06) * (1 - smooth(0.12, FIRE, t));
  if (act === "empty") return lerp(0.1 + 0.25 * Math.exp(-(((t - 0.05) / 0.012) ** 2)), usual, smooth(0.14, EMPTY, t));
  if (act !== "reload") return usual;
  // It goes out as it opens, and every star that goes in lights it a little more.
  const homes = STARS.map((i) => t - leaves(i) - FLIGHT).filter((since) => since >= 0);
  const filled = 0.15 + homes.reduce((sum, since) => sum + 0.14 + 0.5 * Math.exp(-since / 0.03), 0);
  const shut = t < SHUTS ? 0 : 1.4 * Math.exp(-(t - SHUTS) / 0.05) * (1 - smooth(1, RELOAD, t));
  return lerp(lerp(usual, filled, smooth(0, OPENS + 0.04, t)), usual, smooth(SHUTS - 0.02, SHUTS + 0.02, t)) + shut;
}

export const lamplighter: Creature = {
  name: "lamplighter",
  // For the workshop's pictures alone, which look from the palm upwards.
  height: 0.3,
  shadow: 0.1,
  bones,
  parts,
  acts: {
    idle: { seconds: 2, loops: true },
    fire: { seconds: FIRE, loops: false },
    reload: { seconds: RELOAD, loops: false },
    empty: { seconds: EMPTY, loops: false },
  },
  pose,
  glow: (act, t, moment) => ({ weak: light(act, t, moment), threat: 0, gone: 0 }),
};
