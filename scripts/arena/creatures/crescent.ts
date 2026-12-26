import { ShapeUtils, Vector2 } from "three";
import { hex, PaintMesh, scale, type Look, type Rgb, type Vec3 } from "../../../src/ui/campaign/town/mesh";
import { BLEND, type Bone, type Creature, facet, lerp, loft, type Moment, type Part, ring, type Rig, smooth, through } from "./rig";

/**
 * The Crescent, the banisher's double-barrel starry scattergun: twin side-by-side barrels framed by golden moon horns
 * that break open on an under-breech hinge to take two starlight shells. It hangs in the bone of his hand, so its axes
 * are the hand's: the barrels along +y, up +x, his left +z, and 0, 0, 0 the middle of the palm. Shapes are written as
 * read off side.png in centimetres: [along the barrel, up].
 */

const STEEL = hex("#1e294e");
const EDGE = hex("#5872a2");
const SWIRL = hex("#264974");
const SWIRL_HI = hex("#3b6b96");
const BORE = hex("#101528");
const BRASS = hex("#cf8b32");
const SHINE = hex("#f4be4e");
const BRONZE = hex("#845c28");
const FLECK = hex("#ffe394");
/** Starlight facets for the two shells and muzzle bursts. */
const STAR = ["#ff9a2e", "#ffbd52", "#ffe29a", "#ffae40"].map(hex);

/** The middle of the gun, to the left of the palm's own middle. */
const MID = -1.2;
/** Twin side-by-side barrel axes: height above palm, half-separation across left/right, and muzzle end. */
const BARREL = 5.65;
const SEP = 2.15;
const BREECH = 11.15;
const MUZZLE = 32.6;
/** Under-breech break-action hinge: low and right at the front of the standing brass breechblock so nothing clips. */
const HINGE = { along: 11.0, up: 0.3 };
const SIDES = [1, -1] as const;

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

/** A raised four-pointed star fleck painted on a side of the gun; `side` 1 is his left. */
function fleck(mesh: PaintMesh, along: number, up: number, size: number, off: number, side: 1 | -1, glow = 0.78): void {
  const tip = (i: number): Vec3 => {
    const [a, r] = [(i / 8) * Math.PI * 2, i % 2 ? size * 0.28 : i % 4 ? size * 0.78 : size];
    return at(along + Math.sin(a) * r, up + Math.cos(a) * r, MID + side * off);
  };
  const top = at(along, up, MID + side * (off + 0.14));
  for (let i = 0; i < 8; i++) {
    const [a, b] = [tip(i), tip((i + 1) % 8)];
    const look: Look = { color: scale(FLECK, i % 2 ? 1 : 0.82), glow };
    if (side > 0) facet(mesh, a, b, top, look);
    else facet(mesh, b, a, top, look);
  }
}

/** A tiny diamond star dot on a side face. */
function dot(mesh: PaintMesh, along: number, up: number, size: number, off: number, side: 1 | -1): void {
  const pts: Vec3[] = [
    at(along, up + size, MID + side * off),
    at(along + size, up, MID + side * off),
    at(along, up - size, MID + side * off),
    at(along - size, up, MID + side * off),
  ];
  const top = at(along, up, MID + side * (off + 0.1));
  for (let i = 0; i < 4; i++) {
    const [a, b] = [pts[i]!, pts[(i + 1) % 4]!];
    const look: Look = { color: FLECK, glow: 0.7 };
    if (side > 0) facet(mesh, a, b, top, look);
    else facet(mesh, b, a, top, look);
  }
}

/** Side-view outline of one golden crescent moon horn, opening forward (+along), tuned tightly to side.png. */
const CRESCENT_OUTLINE: readonly Flat[] = [
  [32.15, 3.25],
  [33.1, 2.25],
  [34.5, 1.55],
  [36.0, 1.5],
  [37.3, 2.0],
  [38.05, 2.6],
  [36.9, 2.8],
  [35.6, 3.4],
  [34.65, 4.45],
  [34.35, 5.65],
  [34.65, 6.85],
  [35.6, 7.9],
  [36.9, 8.5],
  [38.05, 8.7],
  [37.3, 9.3],
  [36.0, 9.75],
  [34.5, 9.65],
  [33.1, 9.0],
  [32.15, 8.0],
];

/** Builds one forged, beveled golden crescent horn centered at `left = middle` (3-ring chamfered blade). */
function crescentHorn(mesh: PaintMesh, middle: number): void {
  const half = 0.62;
  const outer = CRESCENT_OUTLINE.map(([along, up]) => new Vector2(up, along));
  if (ShapeUtils.isClockWise(outer)) outer.reverse();
  const n = outer.length;
  const inner = outer.map((p, i) => {
    const [a, b] = [p.clone().sub(outer[(i + n - 1) % n]!).normalize(), outer[(i + 1) % n]!.clone().sub(p).normalize()];
    const way = new Vector2(-a.y - b.y, a.x + b.x);
    if (way.lengthSq() < 1e-6) return p.clone();
    way.normalize();
    return p.clone().addScaledVector(way, Math.min(0.22, 0.2 / Math.max(0.75, way.dot(new Vector2(-a.y, a.x)))));
  });
  const lay = (ps: readonly Vector2[], off: number): Vec3[] => ps.map((p) => at(p.y, p.x, middle + off));
  const rings = [lay(inner, -half), lay(outer, 0), lay(inner, half)];
  loft(mesh, rings, (r, i) => tone(r === 0 ? BRASS : SHINE, i), "none");
  for (const [a, b, c] of ShapeUtils.triangulateShape(inner, []) as [number, number, number][]) {
    const [low, high] = [rings[0]!, rings[2]!];
    facet(mesh, high[a]!, high[b]!, high[c]!, { color: SHINE });
    facet(mesh, low[c]!, low[b]!, low[a]!, { color: SHINE });
  }
}

const barrelLeft = (i: 0 | 1): number => MID + (i === 0 ? SEP : -SEP);

function parts(): Part[] {
  const make = (bone: string, build: (mesh: PaintMesh) => void, lit?: Part["lit"]): Part => {
    const mesh = new PaintMesh();
    build(mesh);
    return { bone, mesh, ...(lit && { lit }) };
  };
  const tube = (along: number, up: number, left: number, r: number, sides: number, turn = Math.PI / sides): Vec3[] =>
    ring(at(along, up, left), r / 100, r / 100, sides, turn);

  return [
    // Standing body: stock, buttplate, receiver, trigger guard, ornate brass breechblock, and receiver star flecks.
    make("body", (mesh) => {
      // Brass buttplate capping the rear of the stock.
      plate(mesh, [
        [-24.85, 2.2], [-24.45, 3.25], [-23.1, 3.32], [-22.6, -6.7], [-23.4, -6.9], [-24.0, -0.7],
      ], 1.72, BRASS);

      // Faceted dark starry indigo stock and curved pistol-grip neck (sits cleanly at palm 0,0,0).
      plate(mesh, [
        [-23.3, 3.32], [-11.2, 3.82], [-10.4, 3.75], [-8.8, 2.55], [-7.4, 2.38],
        [-5.1, 3.42], [-2.1, 5.05], [-0.8, 5.4], [-1.3, -0.45], [-2.1, -0.25], [-4.4, -1.5],
        [-6.6, -4.65], [-7.4, -5.42], [-11.2, -3.05], [-23.1, -6.8],
      ], 1.7, STEEL, { bevel: 0.55, broad: 1.0, edge: EDGE });

      // Faceted dark indigo receiver widening from grip neck into the breechblock.
      plate(mesh, [
        [-2.2, 5.05], [-0.4, 5.85], [1.0, 6.9], [3.6, 7.6], [5.4, 7.85], [5.4, 0.5],
        [3.4, 0.85], [1.4, 0.65], [-0.2, 0.4], [-2.2, -0.2],
      ], 2.55, STEEL, { bevel: 0.5, broad: 0.7, edge: EDGE });

      // Brass trigger guard loop (joining smoothly behind the grip throat).
      plate(mesh, [
        [-2.0, -0.2], [-0.6, -1.8], [0.9, -2.68], [2.7, -2.55], [4.1, -1.9], [5.2, -0.9], [6.2, -0.2],
        [5.2, 0.4], [4.1, 0.6], [3.6, -1.2], [2.5, -1.95], [1.0, -2.0], [0.0, -1.45], [-0.9, 0.1],
      ], 0.68, BRASS);

      // Ornate standing brass breechblock / wrap-around collar (houses the twin breeches and hinge knuckle).
      plate(mesh, [
        [4.95, 8.15], [6.7, 8.15], [7.2, 8.36], [11.1, 8.36], [11.1, 0.1], [7.6, -0.05], [5.7, -0.45], [4.95, -0.1],
      ], 4.75, BRASS, { bevel: 0.55, broad: 0.65, edge: SHINE });
      // Stepped rear bronze-brass collar band for faceted contrast.
      plate(mesh, [[4.85, 8.05], [6.65, 8.05], [6.65, 0.0], [4.85, -0.25]], 4.35, BRONZE);
      // Standing breech twin firing-pin recesses (visible when broken open).
      for (const i of [0, 1] as const) {
        const left = barrelLeft(i);
        const rim = tube(11.12, BARREL, left, 1.4, 6);
        const mid = at(11.08, BARREL, left);
        rim.forEach((p, k) => facet(mesh, p, rim[(k + 1) % 6]!, mid, { color: k % 2 ? BRONZE : BORE }));
      }
      // Under-breech hinge pin knuckle running cleanly across the front bottom of the breechblock.
      loft(mesh, [
        ring(at(HINGE.along, HINGE.up, MID - 3.6), 0.0085, 0.0085, 6),
        ring(at(HINGE.along, HINGE.up, MID + 3.6), 0.0085, 0.0085, 6),
      ], (_, i) => tone(BRONZE, i));

      // Star flecks on both sides of the dark indigo receiver (matching side.png).
      for (const side of SIDES) {
        fleck(mesh, 3.4, 5.2, 1.15, 2.58, side);
        dot(mesh, 1.6, 3.9, 0.42, 2.58, side);
        dot(mesh, -0.2, 3.2, 0.35, 2.58, side);
      }
    }),

    // Articulated brass hammer spur at the top rear of the receiver.
    make("hammer", (mesh) => plate(mesh, [
      [-0.8, 7.35], [-0.4, 7.88], [0.4, 7.65], [1.4, 7.25], [2.3, 7.2], [2.2, 6.2], [0.6, 5.9], [0.1, 6.7], [-0.7, 6.95],
    ], 0.7, SHINE)),

    // Articulated curved brass trigger inside the guard.
    make("trigger", (mesh) => plate(mesh, [
      [0.15, 0.7], [0.8, -0.35], [1.05, -1.15], [1.55, -1.65], [1.85, -1.45], [1.35, -0.75], [1.5, 0.7],
    ], 0.42, SHINE)),

    // Break-action barrel assembly: twin dark starry indigo barrels, forend, brass muzzle collar, and barrel stars.
    make("barrel", (mesh) => {
      // Twin side-by-side 8-sided starry indigo barrels with dark bores and chamber mouths at the breech.
      for (const i of [0, 1] as const) {
        const left = barrelLeft(i);
        const flat = Math.PI / 8;
        loft(mesh, [
          tube(BREECH + 2.4, BARREL, left, 1.32, 8, flat),
          tube(BREECH, BARREL, left, 1.35, 8, flat),
          tube(BREECH, BARREL, left, 2.25, 8, flat),
          tube(21.2, BARREL, left, 2.24, 8, flat),
          tube(30.8, BARREL, left, 2.22, 8, flat),
          tube(MUZZLE, BARREL, left, 1.32, 8, flat),
          tube(MUZZLE - 3.0, BARREL, left, 1.25, 8, flat),
        ], (r, side) => {
          if (r === 0 || r === 5) return { color: BORE };
          if (r === 1) return { color: BRONZE };
          if (r === 4) return { color: BRASS };
          // Subtle starry night swirl tones across the dark indigo barrel facets.
          const swirlBand = (r === 2 && (side === 1 || side === 5 || side === 6)) ||
            (r === 3 && (side === 0 || side === 2 || side === 7));
          if (swirlBand) return tone(side % 2 ? SWIRL_HI : SWIRL, side + r);
          return tone(side === 0 || side === 1 || side === 7 ? EDGE : STEEL, side + r);
        }, "both");

        // Brass muzzle collar wrapping the muzzle end of each barrel.
        loft(mesh, [
          tube(30.6, BARREL, left, 2.38, 8, flat),
          tube(MUZZLE, BARREL, left, 2.38, 8, flat),
        ], (_, side) => tone(side === 1 || side === 2 ? SHINE : BRASS, side), "first");
      }

      // Twin center rib bridging the two barrels cleanly along top and bottom.
      plate(mesh, [[BREECH + 0.05, 7.25], [30.7, 7.25], [30.7, 3.85], [BREECH + 0.05, 3.85]], 1.2, STEEL);

      // Sculpted dark indigo forend tucked beneath the twin barrels (meets breechblock cleanly without gap).
      plate(mesh, [
        [11.15, 3.45], [30.15, 3.45], [29.7, 1.75], [28.4, 0.55], [21.5, -0.3], [16.9, -0.85],
        [15.0, 0.2], [11.15, 0.32],
      ], 3.15, STEEL, { bevel: 0.6, broad: 0.85, edge: EDGE });

      // Golden star flecks on the outer flanks of the starry barrels.
      for (const side of SIDES) {
        fleck(mesh, 15.6, 5.5, 0.9, SEP + 2.26, side, 0.85);
        dot(mesh, 26.2, 6.7, 0.45, SEP + 2.26, side);
      }
    }),

    // Iconic twin golden crescent moon horns flanking both muzzles (lit as weak spot so they breathe and flare).
    make("barrel", (mesh) => {
      for (const side of SIDES) crescentHorn(mesh, MID + side * (SEP + 2.25));
    }, "weak"),

    // Two starlight shotgun shells seated inside the rear chambers at rest; fly in during break-action reload.
    ...([0, 1] as const).map((i) => make(`shell${i}`, (mesh) => {
      const left = barrelLeft(i);
      loft(mesh, [
        tube(BREECH + 0.25, BARREL, left, 1.26, 6),
        tube(BREECH + 1.05, BARREL, left, 1.22, 6),
        tube(BREECH + 4.4, BARREL, left, 1.12, 6),
        tube(BREECH + 5.1, BARREL, left, 0.65, 6),
      ], (r, side) => (r === 0 ? { color: SHINE, glow: 0.4 } : { color: STAR[(side + r) % STAR.length]!, glow: 1.5 }), "both");
    })),

    // Two starlight muzzle bursts hidden behind the dark bore caps at rest; blaze out on frame 1 of fire.
    ...([0, 1] as const).map((i) => make(`burst${i}`, (mesh) => {
      const left = barrelLeft(i);
      const tips = Array.from({ length: 8 }, (_, k) =>
        ring(at(28.2, BARREL, left), k % 2 ? 0.003 : 0.0095, k % 2 ? 0.003 : 0.0095, 8, i * (Math.PI / 8))[k]!);
      tips.forEach((p, k) => {
        const q = tips[(k + 1) % 8]!;
        const look: Look = { color: STAR[k % 2 ? 1 : 2]!, glow: 1.9 };
        facet(mesh, p, q, at(29.0, BARREL, left), look);
        facet(mesh, q, p, at(27.4, BARREL, left), look);
      });
    })),
  ];
}

const bones: readonly Bone[] = [
  { name: "body", at: [0, 0, 0] },
  { name: "hammer", parent: "body", at: at(1.2, 6.0) },
  { name: "trigger", parent: "body", at: at(0.9, 0.65) },
  { name: "barrel", parent: "body", at: at(HINGE.along, HINGE.up) },
  { name: "shell0", parent: "barrel", at: at(BREECH + 2.4, BARREL, barrelLeft(0)) },
  { name: "shell1", parent: "barrel", at: at(BREECH + 2.4, BARREL, barrelLeft(1)) },
  { name: "burst0", parent: "barrel", at: at(28.2, BARREL, barrelLeft(0)) },
  { name: "burst1", parent: "barrel", at: at(28.2, BARREL, barrelLeft(1)) },
];

const FIRE = 0.28;
const RELOAD = 1.32;
const EMPTY = 0.22;
/** Break-action timing: open downward, load left then right shell, snap briskly shut. */
const OPENS = 0.06;
const OPEN = 0.72;
const SHUTS = 1.08;
const FLIGHT = 0.16;
const LEAVES = [0.34, 0.62] as const;

/** How many shells have seated home so far during reload, and seconds since the most recent one landed. */
function loaded(t: number): { count: number; since: number } {
  const homes = LEAVES.map((start) => t - start - FLIGHT).filter((s) => s >= 0);
  return { count: homes.length, since: homes.length ? homes[homes.length - 1]! : -1 };
}

/** How much of this act shows while it leads over from the one before. */
const shown = (t: number, { t: now, before }: Moment): number => (before && t === now && t < BLEND ? smooth(0, BLEND, t) : 1);

function pose(rig: Rig, act: string, t: number, moment: Moment): void {
  const k = shown(t, moment);
  const quick = 1 / Math.max(0.3, k);
  if (act === "fire") {
    rig.turn("hammer", 0, 0, quick * through([[0, 0.48], [0.09, 0.48], [0.19, -0.28], [0.26, 0]], t));
    rig.turn("trigger", 0, 0, quick * through([[0, 0.42], [0.1, 0.42], [0.22, 0]], t));
    // Twin golden starlight muzzle bursts erupting immediately on frame 1 (undoing BLEND just like Lamplighter).
    const burst = through([[0, 1], [0.035, 1], [0.16, 0]], t);
    const over = 1 / Math.max(0.02, k);
    ([0, 1] as const).forEach((i) => {
      const name = `burst${i}`;
      rig.move(name, 0, 0.082 * burst * over, (i === 0 ? 0.008 : -0.008) * burst * over);
      const wide = 1 + 5.8 * burst * over;
      rig.size(name, wide, 1 + 4.2 * burst * over, wide);
      rig.turn(name, 0, (i === 0 ? 1 : -1) * (Math.PI / 5) * Math.min(1, burst * 3));
    });
  } else if (act === "empty") {
    rig.turn("hammer", 0, 0, quick * through([[0, 0.48], [0.07, 0.48], [0.11, 0.28], [0.14, 0.44], [0.21, 0]], t));
    rig.turn("trigger", 0, 0, quick * through([[0, 0.42], [0.13, 0.42], [0.21, 0]], t));
  } else if (act === "reload") {
    // Hammer stays cocked back while open, then clicks crisply home after lock-in.
    rig.turn("hammer", 0, 0, through([[0, 0], [0.12, -0.32], [SHUTS - 0.04, -0.32], [SHUTS + 0.05, 0.14], [1.24, 0]], t));
    // Barrels hinge downward on the under-breech pivot, dipping subtly as each shell seats, then snap shut.
    const { count, since } = loaded(t);
    const dip = count === 0 ? 0 : 0.055 * through([[0, 0], [0.025, 1], [0.07, -0.25], [0.11, 0]], since);
    const hinge = OPEN * through([[OPENS, 0], [0.22, 1.07], [0.29, 0.98], [0.33, 1], [0.88, 1], [0.92, 1.04], [SHUTS, 0]], t);
    rig.turn("barrel", 0, 0, Math.max(0, hinge + dip));
    // Two glowing starlight shells fly in from behind and the left into the left and right chambers one after the other.
    ([0, 1] as const).forEach((i) => {
      const name = `shell${i}`;
      const flown = (t - LEAVES[i]) / FLIGHT;
      if (flown <= 0) return void rig.size(name, 0.001);
      if (flown >= 1) return void rig.size(name, 1 + 0.25 * (1 - smooth(1, 1.45, flown)));
      const back = 1 - flown * flown;
      const side = (1 - flown) ** 2;
      // Approach from behind/above the open chamber mouths and from his left loading hand.
      rig.move(name, 0.028 * side, -0.095 * back, (0.045 + i * 0.025) * side);
      rig.turn(name, -0.35 * side, 0.4 * side, -0.45 * side);
      rig.size(name, lerp(0.55, 1.18, smooth(0, 0.45, flown)));
    });
  }
}

/** Living starlight breath on the crescent moon horns. */
const burning = ({ time, seed }: Moment): number => 0.82 + 0.09 * Math.sin(time * 2.2 + seed) + 0.05 * Math.sin(time * 10.9 + seed * 3) * Math.sin(time * 4.7);

function light(act: string, t: number, moment: Moment): number {
  const usual = burning(moment);
  if (act === "fire") return usual + 2.5 * Math.exp(-t / 0.065) * (1 - smooth(0.14, FIRE, t));
  if (act === "empty") return lerp(0.12 + 0.22 * Math.exp(-(((t - 0.05) / 0.013) ** 2)), usual, smooth(0.15, EMPTY, t));
  if (act !== "reload") return usual;
  // Dims as the barrels break open, steps up with a flare as each shell seats, then flashes bright on lock-in.
  const homes = LEAVES.map((start) => t - start - FLIGHT).filter((s) => s >= 0);
  const filled = 0.16 + homes.reduce((sum, s) => sum + 0.31 + 0.55 * Math.exp(-s / 0.04), 0);
  const shut = t < SHUTS ? 0 : 1.5 * Math.exp(-(t - SHUTS) / 0.055) * (1 - smooth(1.2, RELOAD, t));
  return lerp(lerp(usual, filled, smooth(0.02, 0.2, t)), usual, smooth(SHUTS - 0.03, SHUTS + 0.03, t)) + shut;
}

export const crescent: Creature = {
  name: "crescent",
  // For the workshop's pictures alone, framing the full scattergun cleanly.
  height: 0.52,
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
