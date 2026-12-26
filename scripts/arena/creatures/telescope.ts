import { ShapeUtils, Vector2 } from "three";
import { hex, PaintMesh, scale, type Look, type Rgb, type Vec3 } from "../../../src/ui/campaign/town/mesh";
import { BLEND, type Bone, type Creature, facet, lerp, loft, type Moment, type Part, ring, type Rig, smooth, through } from "./rig";

/**
 * The Telescope, a bolt-action starry sniper rifle: a faceted starry-indigo stock carries a brass scope and a long
 * flared brass barrel housing a glowing five-pointed golden star inside the muzzle bore. It hangs in the banisher's
 * right hand, so its axes are the hand's: barrel along +y, up +x, left +z, and 0, 0, 0 the middle of the palm.
 * Shapes are written in centimetres: [along the barrel, up].
 */

const INDIGO = hex("#1d2b54");
const STAR_EDGE = hex("#4c6fa3");
const SWIRL = hex("#2e6b8e");
const BORE = hex("#101528");
const LENS = hex("#1d3260");
const GLINT = hex("#9ad6ff");
const BRASS = hex("#cf8b32");
const SHINE = hex("#f4be4c");
const BRONZE = hex("#865e28");
const FLECK = hex("#ffdf8a");
const STAR = hex("#ffdf5a");
const STAR_CORE = hex("#fff5b8");
const CARTRIDGE = ["#ffe982", "#fff6c2", "#ffbe48", "#d4f0ff"].map(hex);

/** The middle of the rifle, to the left of the palm's own middle (matching Lamplighter). */
const MID = -1.2;
/** The barrel and bolt axis, and the scope optical axis above it. */
const BARREL = 6.46;
const SCOPE = 10.2;
const MUZZLE = 57.3;
const OCT = Math.PI / 8;

type Flat = readonly [along: number, up: number];
const at = (along: number, up: number, left = MID): Vec3 => [up / 100, along / 100, left / 100];

/** A little lighter or darker, so that neighbouring facets part cleanly. */
const tone = (color: Rgb, i: number): Look => ({ color: scale(color, [1, 1.15, 0.88, 1.07, 0.94][i % 5]!) });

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

/** A glowing star painted on a side of the stock; `side` 1 is his left. */
function fleck(mesh: PaintMesh, along: number, up: number, size: number, off: number, side: 1 | -1): void {
  const tip = (i: number): Vec3 => {
    const [a, r] = [(i / 8) * Math.PI * 2, i % 2 ? size * 0.32 : i % 4 ? size * 0.78 : size];
    return at(along + Math.sin(a) * r, up + Math.cos(a) * r, MID + side * off);
  };
  const top = at(along, up, MID + side * (off + 0.1));
  for (let i = 0; i < 8; i++) {
    const [a, b] = [tip(i), tip((i + 1) % 8)];
    const look: Look = { color: scale(FLECK, i % 2 ? 1 : 0.82), glow: 0.75 };
    if (side > 0) facet(mesh, a, b, top, look);
    else facet(mesh, b, a, top, look);
  }
}

/** A faceted teal-and-gold galaxy swirl arc laid flat against one side of the stock. */
function swirlArc(mesh: PaintMesh, cx: number, cy: number, r0: number, r1: number, a0: number, a1: number, steps: number, off: number, side: 1 | -1, color: Rgb, glow = 0.28): void {
  const z = MID + side * off;
  const pt = (r: number, a: number): Vec3 => at(cx + Math.cos(a) * r, cy + Math.sin(a) * r, z);
  for (let i = 0; i < steps; i++) {
    const [t0, t1] = [i / steps, (i + 1) / steps];
    const [ang0, ang1] = [lerp(a0, a1, t0), lerp(a0, a1, t1)];
    const [in0, out0] = [lerp(r0, r1, t0 * 0.55), lerp(r0 + 0.95, r1 + 0.4, t0)];
    const [in1, out1] = [lerp(r0, r1, t1 * 0.55), lerp(r0 + 0.95, r1 + 0.4, t1)];
    const [p0, p1, p2, p3] = [pt(in0, ang0), pt(out0, ang0), pt(out1, ang1), pt(in1, ang1)];
    const look: Look = { color: scale(color, i % 2 ? 1.15 : 0.92), glow };
    // Counter-clockwise when seen from outside (+z for side > 0, -z for side < 0).
    if (side > 0) {
      facet(mesh, p2, p1, p0, look);
      facet(mesh, p3, p2, p0, look);
    } else {
      facet(mesh, p0, p1, p2, look);
      facet(mesh, p0, p2, p3, look);
    }
  }
}

/** A 3D five-pointed golden star facing forward along +y. */
function fiveStar(mesh: PaintMesh, along: number, back: number, front: number, outer: number, inner: number, turn: number, glow: number): void {
  const tips: Vec3[] = Array.from({ length: 10 }, (_, i) => {
    const a = turn + (i / 10) * Math.PI * 2;
    const r = i % 2 === 0 ? outer : inner;
    return at(along, BARREL + Math.cos(a) * r, MID + Math.sin(a) * r);
  });
  const nose = at(front, BARREL);
  const tail = at(back, BARREL);
  for (let i = 0; i < 10; i++) {
    const [a, b] = [tips[i]!, tips[(i + 1) % 10]!];
    const look: Look = { color: i % 2 ? STAR_CORE : STAR, ...(glow > 0 && { glow }) };
    // Counter-clockwise when seen from +y (front) and -y (back).
    facet(mesh, a, nose, b, look);
    facet(mesh, b, tail, a, { color: scale(STAR, 0.8), ...(glow > 0 && { glow: glow * 0.7 }) });
  }
}

function parts(): Part[] {
  const make = (bone: string, build: (mesh: PaintMesh) => void, lit?: Part["lit"]): Part => {
    const mesh = new PaintMesh();
    build(mesh);
    return { bone, mesh, ...(lit && { lit }) };
  };
  const round = (along: number, up: number, r: number, sides: number, turn = OCT, left = MID): Vec3[] =>
    ring(at(along, up, left), r / 100, r / 100, sides, turn);

  return [
    // Main stock, forend, buttplate, trigger guard, receiver, scope, barrel & muzzle bell.
    make("body", (mesh) => {
      // Brass buttplate wrapping the angled butt heel and toe.
      plate(mesh, [
        [-30.5, 2.05], [-31.2, 0.45], [-29.9, -3.5], [-29.3, -10.1], [-27.8, -9.6], [-28.5, -3.2], [-29.0, 1.0], [-28.4, 2.15],
      ], 1.6, BRASS, { bevel: 0.26, edge: SHINE });

      // Faceted dark starry-indigo stock, curved pistol-grip wrist, and tapered forend (tucks cleanly into buttplate).
      plate(mesh, [
        [-29.4, 2.05], [-12.5, 3.55], [-9.2, 2.25], [-4.2, 4.05], [-1.5, 5.4],
        [32.5, 5.5], [32.5, 4.15], [30.3, 2.5], [18.0, 1.7], [8.0, 1.15], [4.5, 0.9],
        [0.5, 0.9], [-2.0, -0.1], [-4.2, -1.35], [-7.2, -5.6], [-11.2, -3.5], [-28.5, -9.7],
      ], 1.65, INDIGO, { bevel: 0.48, broad: 0.85, edge: STAR_EDGE });

      // Starry flecks and buttstock galaxy swirl on both sides.
      for (const side of [1, -1] as const) {
        fleck(mesh, -0.3, 3.25, 1.35, 1.67, side);
        fleck(mesh, 6.2, 4.15, 0.8, 1.67, side);
        fleck(mesh, 15.8, 3.1, 0.62, 1.67, side);
        fleck(mesh, 24.6, 4.1, 0.72, 1.67, side);
        fleck(mesh, -19.8, -1.5, 1.25, 1.69, side);
        swirlArc(mesh, -19.8, -1.5, 1.15, 2.75, 0.2, 3.5, 4, 1.67, side, SWIRL, 0.34);
        swirlArc(mesh, -19.8, -1.5, 0.95, 2.35, 3.4, 6.0, 3, 1.67, side, STAR_EDGE, 0.3);
        // Sleek starry-night wave sweeping horizontally along the indigo forend (kept strictly inside forend bounds).
        const wave = (t: number, dy: number): Vec3 => at(lerp(8.0, 22.0, t), 3.05 + 0.55 * Math.sin(t * Math.PI * 1.4) + dy, MID + side * 1.67);
        for (let i = 0; i < 3; i++) {
          const [t0, t1] = [i / 3, (i + 1) / 3];
          const [a, b, c, d] = [wave(t0, -0.45), wave(t0, 0.45), wave(t1, 0.35), wave(t1, -0.35)];
          const look: Look = { color: scale(SWIRL, i % 2 ? 1.18 : 0.95), glow: 0.3 };
          if (side > 0) {
            facet(mesh, c, b, a, look);
            facet(mesh, d, c, a, look);
          } else {
            facet(mesh, a, b, c, look);
            facet(mesh, a, c, d, look);
          }
        }
      }

      // Brass trigger guard loop beneath the wrist and receiver.
      plate(mesh, [
        [-1.1, 0.3], [-0.2, -1.35], [0.5, -2.05], [1.4, -2.35], [2.9, -2.2], [4.2, -1.65], [5.1, -0.6], [6.4, 0.4], [7.4, 1.1],
        [4.5, 1.1], [4.0, -0.6], [3.3, -1.4], [2.4, -1.6], [1.2, -1.65], [0.5, -1.2], [0.1, -0.3], [-0.2, 0.7],
      ], 0.58, BRASS);

      // Receiver rear tang & bridge.
      loft(mesh, [round(-1.5, 6.15, 0.96, 6), round(0.4, 6.15, 1.0, 6)], (r, i) => tone(r ? BRASS : BRONZE, i), "first");
      loft(mesh, [round(0.4, BARREL, 1.22, 8), round(2.8, BARREL, 1.22, 8)], (_, i) => tone(BRASS, i), "first");

      // Open breech trough (along 2.8..10.5): solid brass lower-left shell + dark BORE interior chamber.
      const outA = round(2.8, BARREL, 1.22, 8);
      const outB = round(10.5, BARREL, 1.22, 8);
      const inA = round(2.8, BARREL, 0.92, 8);
      const inB = round(10.5, BARREL, 0.92, 8);
      // Keep faces 4..7, 0 (bottom and left) solid brass; leave faces 1, 2, 3 (top & right) open for bolt/loading.
      for (const i of [4, 5, 6, 7, 0]) {
        const j = (i + 1) % 8;
        facet(mesh, outA[i]!, outA[j]!, outB[j]!, tone(BRASS, i));
        facet(mesh, outA[i]!, outB[j]!, outB[i]!, tone(BRASS, i));
        // Inner dark breech chamber lining (normals facing inward).
        facet(mesh, inA[j]!, inA[i]!, inB[i]!, { color: BORE });
        facet(mesh, inA[j]!, inB[i]!, inB[j]!, { color: BORE });
      }
      // Lip rails along the breech edges (at vertices 1 and 4).
      for (const idx of [1, 4]) {
        const flip = idx === 4;
        const [a, b, c, d] = [outA[idx]!, outB[idx]!, inB[idx]!, inA[idx]!];
        if (flip) {
          facet(mesh, a, b, c, { color: BRONZE });
          facet(mesh, a, c, d, { color: BRONZE });
        } else {
          facet(mesh, c, b, a, { color: BRONZE });
          facet(mesh, d, c, a, { color: BRONZE });
        }
      }
      // Dark breech rear and front bulkheads so the cavity reads deep when the bolt pulls back.
      const boreCenterRear = at(2.85, BARREL);
      const boreCenterFront = at(10.45, BARREL);
      for (let i = 0; i < 8; i++) {
        const j = (i + 1) % 8;
        facet(mesh, inA[i]!, inA[j]!, boreCenterRear, { color: BORE });
        facet(mesh, inB[j]!, inB[i]!, boreCenterFront, { color: BORE });
      }

      // Front receiver tube (along 10.5..19.3).
      loft(mesh, [round(10.5, BARREL, 1.22, 8), round(19.3, BARREL, 1.22, 8)], (_, i) => tone(BRASS, i), "none");

      // Two antique-bronze & brass scope mount rings and vertical riser posts.
      for (const [a, b] of [[2.5, 4.2], [9.6, 11.4]] as const) {
        plate(mesh, [[a, 7.1], [b, 7.1], [b, 9.2], [a, 9.2]], 0.72, BRONZE);
        loft(mesh, [round(a, SCOPE, 1.46, 8), round(b, SCOPE, 1.46, 8)], (_, i) => tone(i % 2 ? BRONZE : scale(BRONZE, 0.85), i));
      }

      // Brass optical scope: eyepiece bell, slender tube, flared objective bell, recessed dark lenses.
      loft(mesh, [
        round(-4.5, SCOPE, 1.12, 8),
        round(-4.9, SCOPE, 1.6, 8),
        round(-3.7, SCOPE, 1.6, 8),
        round(-2.8, SCOPE, 1.26, 8),
        round(12.8, SCOPE, 1.26, 8),
        round(15.3, SCOPE, 2.08, 8),
        round(17.6, SCOPE, 2.08, 8),
        round(17.6, SCOPE, 1.62, 8),
        round(17.0, SCOPE, 1.56, 8),
      ], (r, i) => (r === 0 || r >= 7 ? { color: LENS } : tone(r === 1 || r === 5 || r === 6 ? SHINE : BRASS, i)), "both");

      // Long faceted brass barrel: rear sleeve, tapered front barrel, flared muzzle bell & dark bore.
      loft(mesh, [
        round(19.3, BARREL, 1.96, 8),
        round(33.1, BARREL, 1.97, 8),
        round(47.7, BARREL, 1.9, 8),
        round(49.2, BARREL, 2.77, 8),
        round(54.5, BARREL, 2.77, 8),
        round(55.3, BARREL, 3.44, 8),
        round(MUZZLE, BARREL, 3.44, 8),
        round(MUZZLE, BARREL, 2.48, 8),
        round(54.0, BARREL, 2.24, 8),
      ], (r, i) => (r >= 7 ? { color: BORE } : tone(r === 5 || r === 3 ? SHINE : i === 0 || i === 1 ? SHINE : BRASS, i)), "both");

      // Dark starry-indigo barrel band collar midway along the barrel.
      loft(mesh, [
        round(32.25, BARREL, 2.26, 8),
        round(32.5, BARREL, 2.43, 8),
        round(33.75, BARREL, 2.43, 8),
        round(34.0, BARREL, 2.26, 8),
      ], (r, i) => tone(r === 1 ? INDIGO : STAR_EDGE, i), "none");
    }),

    // Subtle starlit lens glint on the scope objective, breathing with `glow.threat`.
    make("body", (mesh) => {
      const top = at(17.08, SCOPE + 0.52, MID + 0.35);
      const a = at(17.08, SCOPE + 0.12, MID + 0.68);
      const b = at(17.08, SCOPE + 0.85, MID + 0.05);
      const c = at(17.08, SCOPE + 0.92, MID + 0.45);
      facet(mesh, a, top, c, { color: GLINT });
      facet(mesh, top, b, c, { color: GLINT });
    }, "threat"),

    // Articulated brass trigger.
    make("trigger", (mesh) => plate(mesh, [
      [0.6, 0.8], [1.0, -0.35], [1.3, -1.15], [1.85, -1.4], [2.05, -1.15], [1.55, -0.45], [1.65, 0.8],
    ], 0.35, SHINE)),

    // Articulated brass bolt body, rear shroud, swept right-side handle stem, and faceted bolt knob.
    make("bolt", (mesh) => {
      // Cylindrical bolt body filling the breech opening when closed.
      loft(mesh, [
        round(-0.7, BARREL, 1.02, 6),
        round(0.6, BARREL, 1.16, 6),
        round(10.35, BARREL, 1.16, 6),
      ], (r, i) => tone(r ? SHINE : BRONZE, i));
      // Bolt handle arm protruding right (-z) and sweeping down (-x) beside the receiver.
      const sq = (along: number, up: number, left: number, r: number): Vec3[] => [
        at(along - r, up - r, left), at(along + r, up - r, left), at(along + r, up + r, left), at(along - r, up + r, left),
      ];
      loft(mesh, [
        sq(1.4, BARREL - 0.15, MID - 0.95, 0.36),
        sq(1.4, BARREL - 0.35, MID - 1.72, 0.34),
        sq(1.4, 4.15, MID - 1.92, 0.32),
      ], (_, i) => tone(BRASS, i), "none");
      // Faceted brass bolt knob at the end of the handle.
      const knob = (dy: number, r: number): Vec3[] => ring(at(1.4 + dy, 3.65, MID - 1.96), r / 100, r / 100, 6);
      loft(mesh, [knob(-0.66, 0.34), knob(0, 0.78), knob(0.66, 0.34)], (r, i) => tone(r === 0 ? SHINE : BRASS, i));
    }),

    // Starlight cartridge / faceted star-prism loaded into the open breech during reload.
    make("cartridge", (mesh) => {
      const starRing = (along: number, outer: number, inner: number): Vec3[] =>
        Array.from({ length: 6 }, (_, i) => {
          const a = (i / 6) * Math.PI * 2;
          const r = i % 2 === 0 ? outer : inner;
          return at(along, BARREL + Math.sin(a) * r, MID + Math.cos(a) * r);
        });
      loft(mesh, [
        starRing(4.7, 0.28, 0.18),
        starRing(5.5, 0.9, 0.5),
        starRing(7.4, 0.9, 0.5),
        starRing(8.3, 0.22, 0.14),
      ], (_, i) => ({ color: CARTRIDGE[i % 4]!, glow: 1.9 }));
    }),

    // Glowing five-pointed golden star housed inside the flared muzzle bell.
    make("star", (mesh) => fiveStar(mesh, 56.45, 55.65, 57.15, 1.95, 0.82, 0, 0), "weak"),

    // Hidden golden starlight muzzle burst tucked inside the bore at rest; expands explosively on frame 1 of fire.
    make("burst", (mesh) => {
      fiveStar(mesh, 56.0, 55.3, 56.7, 1.2, 0.4, 0, 2.2);
      fiveStar(mesh, 56.15, 55.55, 56.85, 0.95, 0.3, Math.PI / 5, 2.4);
    }),
  ];
}

const bones: readonly Bone[] = [
  { name: "body", at: [0, 0, 0] },
  { name: "trigger", parent: "body", at: at(1.2, 0.8) },
  { name: "bolt", parent: "body", at: at(1.4, BARREL) },
  { name: "cartridge", parent: "body", at: at(6.5, BARREL) },
  { name: "star", parent: "body", at: at(56.45, BARREL) },
  { name: "burst", parent: "body", at: at(56.1, BARREL) },
];

const FIRE = 0.30;
const RELOAD = 1.38;
const EMPTY = 0.24;

/** Bolt unlock rotation around +y (-1.26 rad = 72 deg upward for the right-side handle) and rearward travel (7.6 cm). */
const BOLT_LIFT = -1.26;
const BOLT_SLIDE = 0.076;
/** Reload timing landmarks (seconds). */
const LOAD_START = 0.42;
const LOAD_END = 0.78;
const BOLT_LOCK = 1.20;

/** How much of this act shows while it leads over from the one before. */
const shown = (t: number, { t: now, before }: Moment): number => (before && t === now && t < BLEND ? smooth(0, BLEND, t) : 1);

function pose(rig: Rig, act: string, t: number, moment: Moment): void {
  const k = shown(t, moment);
  const quick = 1 / Math.max(0.3, k);

  if (act === "fire") {
    rig.turn("trigger", 0, 0, quick * through([[0, 0.48], [0.1, 0.48], [0.22, 0]], t));
    // Golden starlight burst blooms past the muzzle rim on frame 1, undoing BLEND so the flash is instant.
    const burst = through([[0, 1], [0.025, 1], [0.14, 0]], t);
    const over = 1 / Math.max(0.02, k);
    rig.move("burst", 0, 0.02 * burst * over, 0);
    const wide = 1 + 5.8 * burst * over;
    rig.size("burst", wide, 1 + 2.6 * burst * over, wide);
    rig.turn("burst", 0, 0.65 * Math.sin(burst * Math.PI), 0);
    // Muzzle star surges briefly forward and swells with the shot.
    const pulse = through([[0, 1], [0.04, 1], [0.2, 0]], t);
    rig.move("star", 0, 0.0035 * pulse, 0);
    rig.size("star", 1 + 0.24 * pulse);
  } else if (act === "empty") {
    rig.turn("trigger", 0, 0, quick * through([[0, 0.46], [0.11, 0.46], [0.22, 0]], t));
    // Crisp dry-fire bolt rattle.
    const twitch = through([[0.02, 0], [0.055, 1], [0.095, -0.3], [0.14, 0]], t);
    rig.turn("bolt", 0, -0.14 * twitch, 0);
    rig.move("bolt", 0, -0.0035 * twitch, 0);
  } else if (act === "reload") {
    const lift = through([[0.04, 0], [0.2, 1.06], [0.24, 1], [1.08, 1], [1.25, -0.05], [1.32, 0]], t);
    const slide = through([[0.2, 0], [0.38, 1.04], [0.43, 1], [0.84, 1], [1.04, 0]], t);
    rig.turn("bolt", 0, BOLT_LIFT * lift, 0);
    rig.move("bolt", 0, -BOLT_SLIDE * slide, 0);

    // Starlight cartridge: hidden while breech opens, arcs in from behind/left, seats in breech, pushed home by bolt.
    if (t > 0.16 && t < LOAD_START) {
      rig.size("cartridge", 0.001);
    } else if (t >= LOAD_START && t < LOAD_END) {
      const u = (t - LOAD_START) / (LOAD_END - LOAD_START);
      const rem = 1 - u;
      rig.move("cartridge", 0.062 * rem ** 1.6 + 0.028 * Math.sin(u * Math.PI), -0.068 * rem * rem, 0.078 * rem ** 1.8);
      rig.turn("cartridge", rem * 2.1, rem * 4.2, rem * 1.4);
      rig.size("cartridge", lerp(0.55, 1.18, smooth(0, 0.35, u)));
    } else if (t >= LOAD_END && t < 1.24) {
      const seat = smooth(LOAD_END, 0.85, t);
      const push = smooth(0.84, 1.04, t);
      rig.move("cartridge", 0, 0.036 * push, 0);
      rig.size("cartridge", lerp(lerp(1.18, 1, seat), 0.001, smooth(0.96, 1.06, t)));
    }
    // At t >= 1.24 the bolt is locked shut over the breech, so cartridge sits invisibly at rest (matching idle).

    // Muzzle star flares slightly in size on bolt lock-in ignition.
    const ignite = through([[BOLT_LOCK - 0.03, 0], [BOLT_LOCK + 0.03, 1], [RELOAD - 0.02, 0]], t);
    rig.size("star", 1 + 0.2 * ignite);
  }
}

/** Steady warm breathing glow of the muzzle star. */
const starGlow = ({ time, seed }: Moment): number =>
  0.85 + 0.09 * Math.sin(time * 2.3 + seed) + 0.04 * Math.sin(time * 10.7 + seed * 3) * Math.sin(time * 4.9);

/** Subtle starlit glint on the scope objective lens. */
const lensGlow = ({ time, seed }: Moment): number => 0.32 + 0.12 * Math.sin(time * 1.9 + seed * 1.3);

function weakLight(act: string, t: number, moment: Moment): number {
  const usual = starGlow(moment);
  if (act === "fire") return usual + 3.1 * Math.exp(-t / 0.065) * (1 - smooth(0.16, FIRE, t));
  if (act === "empty") return lerp(0.1 + 0.28 * Math.exp(-(((t - 0.055) / 0.015) ** 2)), usual, smooth(0.15, EMPTY, t));
  if (act !== "reload") return usual;
  // Dims when the bolt opens, pulses warmly as the cartridge seats, and ignites with a bright lock-in flare.
  const dim = lerp(usual, 0.14, smooth(0.12, 0.34, t));
  const seatPulse = 0.32 * Math.exp(-(((t - LOAD_END) / 0.05) ** 2));
  const lockFlare = t < BOLT_LOCK - 0.02 ? 0 : 2.1 * Math.exp(-Math.max(0, t - BOLT_LOCK) / 0.055) * (1 - smooth(1.28, RELOAD, t));
  return lerp(dim + seatPulse, usual, smooth(BOLT_LOCK - 0.08, BOLT_LOCK + 0.04, t)) + lockFlare;
}

function threatLight(act: string, t: number, moment: Moment): number {
  const glint = lensGlow(moment);
  if (act === "fire") return glint + 0.75 * Math.exp(-t / 0.05) * (1 - smooth(0.14, FIRE, t));
  if (act === "reload") return glint + (t < BOLT_LOCK ? 0 : 0.45 * Math.exp(-(t - BOLT_LOCK) / 0.06) * (1 - smooth(1.28, RELOAD, t)));
  return glint;
}

export const telescope: Creature = {
  name: "telescope",
  // For the workshop's pictures alone, which look from the palm upwards to the muzzle.
  height: 0.58,
  shadow: 0.14,
  bones,
  parts,
  acts: {
    idle: { seconds: 2, loops: true },
    fire: { seconds: FIRE, loops: false },
    reload: { seconds: RELOAD, loops: false },
    empty: { seconds: EMPTY, loops: false },
  },
  pose,
  glow: (act, t, moment) => ({ weak: weakLight(act, t, moment), threat: threatLight(act, t, moment), gone: 0 }),
};
