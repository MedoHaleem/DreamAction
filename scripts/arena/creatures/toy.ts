import { ShapeUtils, Vector2 } from "three";
import { hex, PaintMesh, scale, type Look, type Rgb, type Vec3 } from "../../../src/ui/campaign/town/mesh";
import { BLEND, type Bone, type Creature, facet, lerp, loft, type Moment, type Part, ring, type Rig, smooth, through } from "./rig";

/**
 * The Favorite Toy, a heavy wind-up clockwork star-cannon: a compact walnut-and-navy stock leads into a chunky
 * brass-and-tin clockwork drum breech with a prominent oversized brass wind-up butterfly key on the right flank, a
 * hinged top brass feed chute that takes a glowing faceted golden star-marble, and a thick flared brass bell-mouth
 * cannon barrel wrapped in starry navy bands and golden rivets. It hangs in the banisher's right hand, so its axes
 * are the hand's: barrel along +y, up +x, left +z, and 0, 0, 0 the middle of the palm. Shapes are written in
 * centimetres: [along the barrel, up].
 */

const STEEL = hex("#243056");
const EDGE = hex("#6f83aa");
const BORE = hex("#101528");
const BRASS = hex("#cf8b32");
const SHINE = hex("#f2b947");
const BRONZE = hex("#86602b");
const CRIMSON = hex("#9e3428");
const CRIMSON_HI = hex("#c24c3a");
const WALNUT = hex("#6d432c");
const GRAIN = hex("#94613f");
const FLECK = hex("#ffdf8a");
/** Faceted glowing amber star-marble and muzzle burst colors. */
const STAR = ["#ff9a2e", "#ffbd52", "#ffe29a", "#ffae40"].map(hex);
const STAR_CORE = hex("#fff5b8");

/** Weapon centerline to the left of palm origin (matching Lamplighter, Crescent, and Telescope). */
const MID = -1.2;
/** Main clockwork drum and bell-mouth barrel centerline height above palm, and muzzle rim along +y. */
const BARREL = 6.2;
const DRUM_MID = 9.0;
const MUZZLE = 37.0;
const OCT = Math.PI / 8;

/** Muzzle tip in hand-local metres [up, along, left]. */
export const TOY_MUZZLE: readonly [number, number, number] = [BARREL / 100, MUZZLE / 100, MID / 100];
/** Left-hand forend support point in hand-local metres [up, along, left]. */
export const TOY_SUPPORT: readonly [number, number, number] = [0.006, 0.2, MID / 100];

type Flat = readonly [along: number, up: number];
const at = (along: number, up: number, left = MID): Vec3 => [up / 100, along / 100, left / 100];

/** Slight tonal steps so adjacent low-poly facets separate cleanly. */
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

/** A raised four-pointed golden star fleck on a side face; `side` 1 is left (+z). */
function fleck(mesh: PaintMesh, along: number, up: number, size: number, off: number, side: 1 | -1, glow = 0.78): void {
  const tip = (i: number): Vec3 => {
    const [a, r] = [(i / 8) * Math.PI * 2, i % 2 ? size * 0.3 : i % 4 ? size * 0.78 : size];
    return at(along + Math.sin(a) * r, up + Math.cos(a) * r, MID + side * off);
  };
  const top = at(along, up, MID + side * (off + 0.12));
  for (let i = 0; i < 8; i++) {
    const [a, b] = [tip(i), tip((i + 1) % 8)];
    const look: Look = { color: scale(FLECK, i % 2 ? 1 : 0.82), glow };
    if (side > 0) facet(mesh, a, b, top, look);
    else facet(mesh, b, a, top, look);
  }
}

/** A faceted 4-sided radial pyramid stud/porthole seated at cylinder angle `ang` around `(along, BARREL, MID)`. */
function radialGem(mesh: PaintMesh, along: number, rBase: number, ang: number, wTan: number, lAlong: number, lift: number, lookAt: (i: number) => Look): void {
  const nx = Math.sin(ang);
  const nz = Math.cos(ang);
  const tx = Math.cos(ang);
  const tz = -Math.sin(ang);
  const pt = (da: number, dt: number, dn: number): Vec3 =>
    at(along + da, BARREL + nx * (rBase + dn) + tx * dt, MID + nz * (rBase + dn) + tz * dt);
  const rim: Vec3[] = [pt(0, wTan, 0), pt(lAlong, 0, 0), pt(0, -wTan, 0), pt(-lAlong, 0, 0)];
  const apex = pt(0, 0, lift);
  for (let i = 0; i < 4; i++) facet(mesh, rim[i]!, rim[(i + 1) % 4]!, apex, lookAt(i));
}

/** A ring in the `(up, along)` plane for parts extruded along the left/right (`z`) axis; step from lower z to higher z. */
function zRing(along: number, up: number, left: number, rAlong: number, rUp: number, sides: number, turn = 0): Vec3[] {
  return Array.from({ length: sides }, (_, i): Vec3 => {
    const a = turn + (i / sides) * Math.PI * 2;
    return at(along + Math.sin(a) * rAlong, up + Math.cos(a) * rUp, left);
  });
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
    const look: Look = { color: i % 2 ? STAR_CORE : STAR[i % STAR.length]!, ...(glow > 0 && { glow }) };
    facet(mesh, a, nose, b, look);
    facet(mesh, b, tail, a, { color: scale(STAR[0]!, 0.85), ...(glow > 0 && { glow: glow * 0.72 }) });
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
    // Main cannon body: buttplate, walnut stock & grip, navy receiver, trigger guard, clockwork drum, open feed chute, forend, and bell-mouth barrel.
    make("body", (mesh) => {
      // Brass buttplate capping the rear of the compact toy-cannon stock.
      plate(mesh, [
        [-21.0, 2.0], [-20.5, 3.0], [-19.2, 3.0], [-19.2, -6.2], [-20.0, -6.4], [-20.6, -1.6],
      ], 1.65, BRASS);

      // Compact curved walnut stock and pistol-grip wrist (<= 3.2 cm thick so the right hand wraps cleanly at palm 0,0,0).
      plate(mesh, [
        [-19.6, 2.95], [-10.5, 3.45], [-8.4, 2.3], [-5.2, 3.3], [-2.0, 4.75], [-0.5, 4.8],
        [-0.8, 0.55], [-2.2, -0.2], [-4.5, -1.55], [-6.6, -4.9], [-7.6, -5.25], [-10.8, -2.9], [-19.4, -6.3],
      ], 1.6, WALNUT, { bevel: 0.45, broad: 0.85, edge: GRAIN });

      // Tin-navy upper receiver collar joining the grip wrist into the clockwork drum (kept above up 2.0 so palm stays slim).
      plate(mesh, [
        [-2.0, 4.75], [-0.4, 6.2], [1.6, 7.65], [4.8, 8.1], [4.8, 2.0], [-1.8, 2.0],
      ], 2.35, STEEL, { bevel: 0.45, broad: 0.65, edge: EDGE });
      // Slim lower receiver tang under the grip throat (half 1.55 cm -> fits cleanly inside hand).
      plate(mesh, [[-1.8, 2.2], [4.8, 2.2], [4.8, 0.4], [-1.8, 0.5]], 1.55, STEEL);

      // Ornate brass trigger guard loop with toy-cannon scroll beneath the wrist.
      plate(mesh, [
        [-1.4, 0.25], [-0.4, -1.65], [0.9, -2.65], [2.7, -2.7], [4.2, -1.95], [5.8, -0.5],
        [5.8, 0.85], [4.4, 0.9], [3.6, -1.2], [2.5, -2.0], [1.0, -2.0], [0.1, -1.25], [-0.5, 0.35],
      ], 0.62, BRASS);

      // Chunky brass-and-navy clockwork drum breech with painted crimson toy-tin accent bands.
      loft(mesh, [
        round(4.5, BARREL, 4.5, 8),
        round(5.7, BARREL, 4.5, 8),
        round(5.9, BARREL, 4.35, 8),
        round(6.3, BARREL, 4.52, 8),
        round(7.2, BARREL, 4.52, 8),
        round(7.3, BARREL, 4.35, 8),
        round(11.1, BARREL, 4.35, 8),
        round(11.2, BARREL, 4.52, 8),
        round(12.1, BARREL, 4.52, 8),
        round(12.5, BARREL, 4.6, 8),
        round(13.8, BARREL, 4.6, 8),
      ], (r, i) => {
        if (r === 0 || r === 9) return tone(i === 1 || i === 2 ? SHINE : BRASS, i);
        if (r === 3 || r === 7) return tone(i % 2 ? CRIMSON_HI : CRIMSON, i);
        if (r === 1 || r === 2 || r === 4 || r === 6 || r === 8) return tone(BRONZE, i);
        return tone(i === 0 || i === 1 || i === 7 ? EDGE : STEEL, i + r);
      }, "both");

      // Open top brass feed chute hopper collar with dark bore cavity leading down into the drum breech.
      const rect = (up: number, a0: number, a1: number, l0: number, l1: number): Vec3[] => [
        at(a0, up, MID + l0), at(a1, up, MID + l0), at(a1, up, MID + l1), at(a0, up, MID + l1),
      ];
      const chuteOutLow = rect(9.4, 6.5, 11.5, -2.2, 2.2);
      const chuteOutHigh = rect(11.4, 6.5, 11.5, -2.2, 2.2);
      const chuteInHigh = rect(11.4, 6.9, 11.1, -1.85, 1.85);
      const chuteInLow = rect(9.5, 6.9, 11.1, -1.85, 1.85);
      loft(mesh, [chuteOutLow, chuteOutHigh, chuteInHigh, chuteInLow], (r, i) => (r >= 2 ? { color: BORE } : tone(r === 1 ? SHINE : BRASS, i)), "none");
      facet(mesh, chuteInLow[0]!, chuteInLow[1]!, chuteInLow[2]!, { color: BORE });
      facet(mesh, chuteInLow[0]!, chuteInLow[2]!, chuteInLow[3]!, { color: BORE });

      // Sculpted walnut forend beneath the front drum collar and rear barrel (left-hand support at TOY_SUPPORT).
      plate(mesh, [
        [13.6, 3.6], [25.5, 3.6], [25.0, 1.7], [23.6, 0.65], [17.8, 0.4], [14.5, 0.7], [13.6, 1.6],
      ], 2.4, WALNUT, { bevel: 0.5, broad: 0.75, edge: GRAIN });

      // Thick, tapered, flared brass bell-mouth cannon barrel (blunderbuss / toy-cannon profile) with deep dark bore.
      loft(mesh, [
        round(13.5, BARREL, 3.25, 8),
        round(15.2, BARREL, 2.85, 8),
        round(23.5, BARREL, 2.7, 8),
        round(28.5, BARREL, 3.15, 8),
        round(32.5, BARREL, 4.15, 8),
        round(35.0, BARREL, 5.15, 8),
        round(MUZZLE, BARREL, 5.45, 8),
        round(MUZZLE, BARREL, 4.05, 8),
        round(35.0, BARREL, 3.25, 8),
        round(31.0, BARREL, 2.15, 8),
      ], (r, i) => {
        if (r >= 7) return { color: BORE };
        if (r === 5 || r === 6) return tone(i === 0 || i === 1 || i === 7 ? SHINE : BRASS, i);
        return tone(r === 0 ? BRONZE : i === 0 || i === 1 ? SHINE : BRASS, i + r);
      }, "both");

      // Starry tin-navy barrel band sleeve with crimson-gold toy-tin trim rims around the mid-barrel.
      loft(mesh, [
        round(16.0, BARREL, 2.86, 8),
        round(16.7, BARREL, 3.12, 8),
        round(17.0, BARREL, 2.98, 8),
        round(24.0, BARREL, 2.98, 8),
        round(24.3, BARREL, 3.12, 8),
        round(25.0, BARREL, 2.86, 8),
      ], (r, i) => {
        if (r === 0 || r === 4) return tone(i % 2 ? CRIMSON_HI : CRIMSON, i);
        if (r === 1 || r === 3) return tone(SHINE, i);
        return tone(i === 0 || i === 1 || i === 7 ? EDGE : STEEL, i);
      }, "none");

      // Raised golden rivets ringing the flared brass bell collar.
      for (let i = 0; i < 6; i++) {
        const ang = (i / 6) * Math.PI * 2 + Math.PI / 6;
        radialGem(mesh, 33.4, 4.18, ang, 0.42, 0.42, 0.34, (k) => tone(k % 2 ? SHINE : BRASS, k + i));
      }

      // Raised golden star flecks painted on both flanks of the navy receiver and barrel sleeve.
      for (const side of [1, -1] as const) {
        fleck(mesh, 1.8, 5.2, 1.05, 2.37, side);
        fleck(mesh, 20.5, BARREL, 1.1, 2.77, side, 0.85);
      }
    }),

    // Glowing amber star-marble breech windows (left flank pane + upper portholes + deep bore star-core glow), lit as weak spot.
    make("body", (mesh) => {
      // Main left-flank faceted amber breech window inset into flat drum face 7 (+z).
      const w0 = at(7.5, 4.75, MID + 4.04);
      const w1 = at(10.9, 4.75, MID + 4.04);
      const w2 = at(10.9, 7.65, MID + 4.04);
      const w3 = at(7.5, 7.65, MID + 4.04);
      const apex = at(9.2, 6.2, MID + 4.26);
      const quad = [w0, w3, w2, w1];
      for (let i = 0; i < 4; i++) facet(mesh, quad[i]!, quad[(i + 1) % 4]!, apex, { color: STAR[i % STAR.length]! });

      // Upper-left and upper-right glowing starlight portholes on drum bevel faces 0 and 2.
      for (const ang of [Math.PI / 4, (3 * Math.PI) / 4]) {
        radialGem(mesh, DRUM_MID, 4.04, ang, 0.95, 1.35, 0.24, (k) => ({ color: STAR[k % STAR.length]! }));
      }

      // Warm glowing amber bore core deep inside the flared cannon mouth.
      const coreRing = round(31.2, BARREL, 1.65, 6, 0);
      const coreCenter = at(31.6, BARREL);
      for (let i = 0; i < 6; i++) facet(mesh, coreRing[i]!, coreRing[(i + 1) % 6]!, coreCenter, { color: i % 2 ? STAR_CORE : STAR[1]! });
    }, "weak"),

    // Articulated curved brass trigger inside the guard.
    make("trigger", (mesh) => plate(mesh, [
      [0.2, 0.75], [0.85, -0.35], [1.05, -1.15], [1.6, -1.65], [1.9, -1.4], [1.35, -0.7], [1.5, 0.75],
    ], 0.4, SHINE)),

    // Hinged brass feed chute latch (`hatch` bone): flips upward during reload so the star-marble drops in cleanly.
    make("hatch", (mesh) => {
      plate(mesh, [
        [6.5, 11.35], [11.5, 11.35], [12.1, 11.65], [11.8, 12.1], [6.5, 12.1],
      ], 2.2, SHINE, { bevel: 0.16, edge: BRASS });
    }),

    // Prominent oversized brass wind-up butterfly key mounted on the right flank (-z) of the clockwork drum.
    make("key", (mesh) => {
      // Clockwork winding shaft & boss extending along -z from drum flank (-5.2) out to key hub (-8.5).
      loft(mesh, [
        zRing(DRUM_MID, BARREL, MID - 7.3, 1.32, 1.32, 6),
        zRing(DRUM_MID, BARREL, MID - 6.6, 0.95, 0.95, 6),
        zRing(DRUM_MID, BARREL, MID - 4.6, 0.95, 0.95, 6),
        zRing(DRUM_MID, BARREL, MID - 4.0, 1.48, 1.48, 6),
      ], (r, i) => tone(r === 0 ? SHINE : r === 2 ? BRONZE : BRASS, i), "both");

      // Two oversized open faceted brass butterfly wing loops (front +along and rear -along) meeting at the central hub.
      for (const offsetAlong of [2.4, -2.4]) {
        const cx = DRUM_MID + offsetAlong;
        const outLow = zRing(cx, BARREL, MID - 7.8, 2.4, 3.1, 6, Math.PI / 6);
        const outHigh = zRing(cx, BARREL, MID - 6.6, 2.4, 3.1, 6, Math.PI / 6);
        const inHigh = zRing(cx, BARREL, MID - 6.6, 1.35, 1.85, 6, Math.PI / 6);
        const inLow = zRing(cx, BARREL, MID - 7.8, 1.35, 1.85, 6, Math.PI / 6);
        loft(mesh, [outLow, outHigh, inHigh, inLow, outLow], (r, i) => tone(r === 1 || r === 3 ? SHINE : r === 2 ? BRONZE : BRASS, i), "none");
      }
    }),

    // Glowing faceted golden star-marble seated inside the clockwork breech; drops down through the open chute on reload.
    make("marble", (mesh) => {
      loft(mesh, [
        round(DRUM_MID - 1.6, BARREL, 0.35, 6, 0),
        round(DRUM_MID - 0.85, BARREL, 1.55, 6, Math.PI / 6),
        round(DRUM_MID + 0.85, BARREL, 1.55, 6, 0),
        round(DRUM_MID + 1.6, BARREL, 0.35, 6, Math.PI / 6),
      ], (r, i) => ({ color: (r + i) % 3 === 0 ? STAR_CORE : STAR[(i + r) % STAR.length]!, glow: 1.85 }), "both");
    }),

    // Bold double-star muzzle burst hidden inside the deep flared bore at rest; expands explosively on frame 1 of fire.
    make("burst", (mesh) => {
      fiveStar(mesh, 34.2, 33.4, 35.0, 1.55, 0.55, 0, 2.1);
      fiveStar(mesh, 34.35, 33.65, 34.95, 1.2, 0.42, Math.PI / 5, 2.3);
    }),
  ];
}

const bones: readonly Bone[] = [
  { name: "body", at: [0, 0, 0] },
  { name: "trigger", parent: "body", at: at(1.0, 0.7) },
  { name: "hatch", parent: "body", at: at(6.5, 11.4) },
  { name: "key", parent: "body", at: at(DRUM_MID, BARREL, MID - 5.6) },
  { name: "marble", parent: "body", at: at(DRUM_MID, BARREL) },
  { name: "burst", parent: "body", at: at(34.2, BARREL) },
];

const FIRE = 0.36;
const RELOAD = 1.45;
const EMPTY = 0.24;

/** Reload landmarks (seconds): hatch flips open, star-marble drops into breech, hatch shuts, key winds 2 full turns. */
const HATCH_UP = 0.20;
const MARBLE_START = 0.24;
const MARBLE_LAND = 0.56;
const HATCH_SHUT = 0.72;
const WIND_START = 0.70;
const WIND_MID = 0.98;
const WIND_NEXT = 1.04;
const WIND_END = 1.34;

/** How much of this act shows while it leads over from the one before. */
const shown = (t: number, { t: now, before }: Moment): number => (before && t === now && t < BLEND ? smooth(0, BLEND, t) : 1);

function pose(rig: Rig, act: string, t: number, moment: Moment): void {
  const k = shown(t, moment);
  const quick = 1 / Math.max(0.3, k);

  if (act === "fire") {
    // Big toy-cannon recoil kick: jumps backward along -y and pitches muzzle upward (-z rotation around left axis).
    const kick = through([[0, 0], [0.04, 1], [0.15, 0.72], [0.33, 0]], t);
    rig.move("body", 0, -0.022 * kick, 0);
    rig.turn("body", 0, 0, -0.15 * kick);

    // Trigger pulls briskly back.
    rig.turn("trigger", 0, 0, quick * through([[0, 0.45], [0.1, 0.45], [0.24, 0]], t));

    // Wind-up key spins sharply forward (+z = top moves toward muzzle) 1 full turn, unwinding the mainspring.
    const unwind = through([[0, 0], [0.035, 0.32], [0.19, 1.06], [0.27, 0.98], [0.34, 1]], t);
    rig.turn("key", 0, 0, unwind * Math.PI * 2);

    // Wide golden starlight muzzle burst erupts immediately on frame 1 (undoing BLEND), then collapses back into the bore.
    const burst = through([[0, 1], [0.045, 1], [0.20, 0]], t);
    const over = 1 / Math.max(0.02, k);
    rig.move("burst", 0, 0.072 * burst * over, 0);
    const wide = 1 + 5.8 * burst * over;
    rig.size("burst", wide, 1 + 3.4 * burst * over, wide);
    rig.turn("burst", 0, 0.95 * Math.sin(burst * Math.PI), 0);
  } else if (act === "empty") {
    // Trigger pulls and unwound wind-up key stutters weakly against the ratchet pawl.
    rig.turn("trigger", 0, 0, quick * through([[0, 0.44], [0.12, 0.44], [0.22, 0]], t));
    const stutter = through([[0.02, 0], [0.055, 1], [0.10, -0.35], [0.145, 0.55], [0.21, 0]], t);
    rig.turn("key", 0, 0, 0.22 * stutter);
    rig.move("body", 0, -0.003 * stutter, 0);
  } else if (act === "reload") {
    // Hinged brass chute latch flips open upward (-z rotation lifts +y front edge toward +x), then snaps shut after marble lands.
    const open = through([[0.04, 0], [HATCH_UP, 1.06], [0.25, 1], [0.58, 1], [HATCH_SHUT, 0]], t);
    rig.turn("hatch", 0, 0, -1.85 * open);

    // Glowing star-marble clears out while hatch opens, arcs in from above & left, and drops cleanly straight into the breech.
    if (t > 0.06 && t < MARBLE_START) {
      rig.size("marble", lerp(1, 0.001, smooth(0.06, 0.16, t)));
    } else if (t >= MARBLE_START && t < MARBLE_LAND) {
      const u = (t - MARBLE_START) / (MARBLE_LAND - MARBLE_START);
      // Center over the chute mouth above the rim first, then drop straight down the throat into the breech.
      const drop = u < 0.45 ? lerp(1, 0.68, smooth(0, 0.45, u)) : lerp(0.68, 0, smooth(0.45, 1, u));
      const side = (1 - smooth(0, 0.45, u)) ** 2;
      rig.move("marble", 0.105 * drop, -0.012 * side, 0.052 * side);
      rig.turn("marble", (1 - u) * 3.5, (1 - u) * 2.4, (1 - u) * 1.8);
      rig.size("marble", lerp(0.55, 1.05, smooth(0, 0.35, u)));
    } else if (t >= MARBLE_LAND && t < 0.68) {
      const bounce = through([[MARBLE_LAND, 0], [0.59, 0.007], [0.64, 0]], t);
      rig.move("marble", bounce, 0, 0);
      rig.size("marble", lerp(1.05, 1, smooth(MARBLE_LAND, 0.66, t)));
    }

    // Wind-up butterfly key winds 2 full turns backward (-4 * pi around +z) in two crisp mechanical ratchet strokes.
    const turn1 = smooth(WIND_START, WIND_MID, t);
    const turn2 = smooth(WIND_NEXT, WIND_END, t);
    const settle = through([[WIND_END, 0], [1.38, -0.04], [1.43, 0]], t);
    rig.turn("key", 0, 0, -(turn1 + turn2 + settle) * Math.PI * 2);

    // Subtle sympathetic recoil dip on marble landing and each ratchet lock click, returning cleanly to zero.
    const dip =
      0.03 * through([[MARBLE_LAND, 0], [0.59, 1], [0.65, 0]], t) +
      0.025 * through([[WIND_MID - 0.02, 0], [WIND_MID + 0.02, 1], [WIND_NEXT, 0]], t) +
      0.035 * through([[WIND_END - 0.02, 0], [WIND_END + 0.02, 1], [1.42, 0]], t);
    rig.turn("body", 0, 0, dip);
  }
}

/** Warm living clockwork star-marble breath inside the breech windows. */
const burning = ({ time, seed }: Moment): number =>
  0.84 + 0.09 * Math.sin(time * 2.4 + seed) + 0.05 * Math.sin(time * 11.1 + seed * 3) * Math.sin(time * 4.6);

function light(act: string, t: number, moment: Moment): number {
  const usual = burning(moment);
  if (act === "fire") return usual + 3.0 * Math.exp(-t / 0.075) * (1 - smooth(0.18, FIRE, t));
  if (act === "empty") return lerp(0.11 + 0.24 * Math.exp(-(((t - 0.055) / 0.014) ** 2)), usual, smooth(0.16, EMPTY, t));
  if (act !== "reload") return usual;
  // Dims as hatch opens, warms when the star-marble drops in, rises steadily across the 2 wind-up turns, and flashes bright on lock-in.
  const marbleIn = smooth(MARBLE_LAND - 0.04, MARBLE_LAND + 0.04, t);
  const marblePulse = 0.24 * Math.exp(-(((t - MARBLE_LAND) / 0.045) ** 2));
  const wound = 0.5 * (smooth(WIND_START, WIND_MID, t) + smooth(WIND_NEXT, WIND_END, t));
  const charge = 0.16 + 0.28 * marbleIn + 0.62 * wound + marblePulse;
  const lockFlash = t < WIND_END - 0.02 ? 0 : 1.75 * Math.exp(-Math.max(0, t - WIND_END) / 0.05) * (1 - smooth(1.39, RELOAD, t));
  return lerp(lerp(usual, charge, smooth(0.02, 0.20, t)), usual, smooth(WIND_END - 0.04, WIND_END + 0.04, t)) + lockFlash;
}

export const toy: Creature = {
  name: "toy",
  // For the workshop's pictures alone, framing the full wind-up star-cannon cleanly.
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
  glow: (act, t, moment) => ({ weak: light(act, t, moment), threat: 0, gone: 0 }),
};
