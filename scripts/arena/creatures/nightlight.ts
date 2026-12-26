import { ShapeUtils, Vector2 } from "three";
import { hex, PaintMesh, scale, type Look, type Rgb, type Vec3 } from "../../../src/ui/campaign/town/mesh";
import { BLEND, type Bone, type Creature, facet, lerp, loft, type Moment, type Part, ring, type Rig, smooth, through } from "./rig";

/**
 * The Nightlight, the banisher's compact rapid-fire starlight projector carbine (inspired by `your Nightlight`):
 * a rotating 6-sided brass filigree star-perforated shade drum spins around a glowing amber-gold starlight filament
 * core beneath a hinged brass lantern hood, projecting rapid bursts through a flared octagonal brass lens barrel.
 * It hangs in the bone of his right hand, so its axes are the hand's: barrel along +y, up +x, left +z, and 0, 0, 0
 * the middle of the palm. Shapes are written in centimetres: [along the barrel, up].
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
/** Warm amber-gold glowing starlight glass facets, identical on every face so a sixth turn looks seamless. */
const GLASS = ["#ff962c", "#ffb84e", "#ffdc92", "#ffaa3c"].map(hex);
/** Bright warm starlight filament mantle tones for the replaceable lantern bulb core. */
const CORE = ["#fff0b8", "#ffdc8a", "#ffb84e", "#ffe59e"].map(hex);

/** The middle of the carbine, to the left of the palm's own middle. */
const MID = -1.2;
/** Shared optical & projector axis: rotating drum, glowing starlight bulb, and flared projector lens barrel. */
const AXLE = 5.6;
const MUZZLE = 35.5;
/** Top-rear hinge of the brass lantern hood so it flips upward/backward clear of the receiver and drum. */
const HINGE = { along: 3.6, up: 9.05 };
const SIXTH = Math.PI / 3;
const OCT = Math.PI / 8;
const FACES = [0, 1, 2, 3, 4, 5] as const;
const SIDES = [1, -1] as const;

/** Barrel muzzle position in `heldR` local metres: `[up, along, left]`. */
export const NIGHTLIGHT_MUZZLE: readonly [number, number, number] = [0.056, 0.355, -0.012];
/** Left-hand forend support point in `heldR` local metres: `[up, along, left]`. */
export const NIGHTLIGHT_SUPPORT: readonly [number, number, number] = [0.01, 0.2, -0.012];

type Flat = readonly [along: number, up: number];
const at = (along: number, up: number, left = MID): Vec3 => [up / 100, along / 100, left / 100];
const mix3 = (a: Vec3, b: Vec3, k: number): Vec3 => [lerp(a[0], b[0], k), lerp(a[1], b[1], k), lerp(a[2], b[2], k)];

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

/** A raised four-pointed golden star fleck painted on a side of the carbine; `side` 1 is his left. */
function fleck(mesh: PaintMesh, along: number, up: number, size: number, off: number, side: 1 | -1): void {
  const tip = (i: number): Vec3 => {
    const [a, r] = [(i / 8) * Math.PI * 2, i % 2 ? size * 0.28 : i % 4 ? size * 0.78 : size];
    return at(along + Math.sin(a) * r, up + Math.cos(a) * r, MID + side * off);
  };
  const top = at(along, up, MID + side * (off + 0.12));
  for (let i = 0; i < 8; i++) {
    const [a, b] = [tip(i), tip((i + 1) % 8)];
    const look: Look = { color: scale(FLECK, i % 2 ? 1 : 0.82), glow: 0.78 };
    if (side > 0) facet(mesh, a, b, top, look);
    else facet(mesh, b, a, top, look);
  }
}

/** A tiny golden diamond star dot on a side face. */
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
    const look: Look = { color: FLECK, glow: 0.72 };
    if (side > 0) facet(mesh, a, b, top, look);
    else facet(mesh, b, a, top, look);
  }
}

/** One arched brass lantern-hood cross-section ring, CCW as seen from +y looking back at -y (+z -> +x -> -z -> inner). */
function hoodArch(along: number, outerW: number, eaveUp: number, shoulderW: number, shoulderUp: number, thick = 0.5): Vec3[] {
  return [
    at(along, eaveUp, MID + outerW),
    at(along, shoulderUp, MID + shoulderW),
    at(along, shoulderUp, MID - shoulderW),
    at(along, eaveUp, MID - outerW),
    at(along, eaveUp + 0.14, MID - (outerW - thick)),
    at(along, shoulderUp - thick, MID - (shoulderW - 0.25)),
    at(along, shoulderUp - thick, MID + (shoulderW - 0.25)),
    at(along, eaveUp + 0.14, MID + (outerW - thick)),
  ];
}

function parts(): Part[] {
  const make = (bone: string, build: (mesh: PaintMesh) => void, lit?: Part["lit"]): Part => {
    const mesh = new PaintMesh();
    build(mesh);
    return { bone, mesh, ...(lit && { lit }) };
  };
  const round = (along: number, up: number, r: number, sides: number, turn = 0): Vec3[] =>
    ring(at(along, up), r / 100, r / 100, sides, turn);

  return [
    // Standing body: buttplate, walnut stock/grip, navy steel receiver & cradle, brass bulkheads, guard, fluted forend & projector barrel.
    make("body", (mesh) => {
      // Brass buttplate capping the compact carbine stock.
      plate(mesh, [
        [-18.5, 2.7], [-18.1, 3.6], [-16.8, 3.6], [-16.8, -6.2], [-17.6, -6.2], [-18.2, -1.2],
      ], 1.65, BRASS);

      // Compact warm walnut buttstock and pistol-grip neck (fits cleanly inside the right hand at 0,0,0).
      plate(mesh, [
        [-17.0, 3.6], [-9.2, 3.6], [-7.4, 2.3], [-5.2, 2.6], [-2.4, 4.7], [-0.8, 4.9],
        [-1.2, -0.45], [-2.2, -0.35], [-4.1, -1.6], [-5.8, -4.5], [-6.8, -5.2], [-9.8, -3.4], [-17.0, -6.2],
      ], 1.65, WALNUT, { bevel: 0.55, broad: 0.95, edge: GRAIN });

      // Dark navy steel rear receiver rising cleanly from grip wrist behind the lantern bay.
      plate(mesh, [
        [-2.2, 4.7], [-0.6, 5.9], [0.8, 7.6], [2.4, 8.4], [3.4, 8.4], [3.4, 0.4], [0.2, 0.35], [-1.8, 0.3],
      ], 2.25, STEEL, { bevel: 0.45, broad: 0.65, edge: EDGE });

      // Lower steel receiver cradle running underneath the open lantern chamber.
      plate(mesh, [
        [2.8, 2.35], [14.8, 2.35], [14.8, 0.7], [11.8, 0.4], [4.2, 0.4], [2.8, 0.8],
      ], 2.5, STEEL, { bevel: 0.4, edge: EDGE });

      // Rear bronze lantern bulkhead ring, top-rear hinge pin knuckle, twin brass drum axle bearings, and front bulkhead collar.
      plate(mesh, [[2.4, 8.5], [3.8, 8.6], [3.8, 1.4], [2.4, 1.4]], 3.05, BRONZE);
      const pin = (left: number): Vec3[] => Array.from({ length: 6 }, (_, i) => {
        const a = -i * SIXTH;
        return at(HINGE.along + Math.cos(a) * 0.42, HINGE.up + Math.sin(a) * 0.42, left);
      });
      loft(mesh, [pin(MID - 2.6), pin(MID + 2.6)], (_, i) => tone(BRONZE, i), "both");
      for (const [from, to] of [[3.6, 4.3], [12.1, 12.8]] as const) {
        loft(mesh, [round(from, AXLE, 1.25, 6), round(to, AXLE, 1.25, 6)], (_, i) => tone(BRONZE, i), "none");
      }
      plate(mesh, [
        [12.6, 8.8], [14.3, 8.8], [15.2, 7.9], [15.2, 1.2], [14.2, 0.8], [12.6, 0.8],
      ], 3.2, BRASS, { bevel: 0.45, edge: SHINE });

      // Curved brass trigger guard loop.
      plate(mesh, [
        [-1.8, -0.25], [-0.7, -1.85], [0.7, -2.65], [2.5, -2.55], [3.9, -1.85], [4.9, -0.75], [5.4, 0.5],
        [4.3, 0.65], [3.6, -1.1], [2.4, -1.95], [0.8, -2.0], [-0.1, -1.4], [-0.9, 0.05],
      ], 0.62, BRASS);

      // Short fluted navy-steel forend with brass barrel bands & side flutes (left-hand support sits at along 20.0, up 1.0).
      plate(mesh, [
        [14.8, 4.2], [25.6, 4.2], [25.2, 2.2], [23.8, 1.15], [20.0, 1.0], [17.4, 1.05], [14.8, 1.2],
      ], 2.1, STEEL, { bevel: 0.5, broad: 0.75, edge: EDGE });
      plate(mesh, [[16.0, 4.35], [17.0, 4.35], [17.0, 1.08], [16.0, 1.08]], 2.3, BRASS);
      plate(mesh, [[23.6, 4.35], [24.8, 4.35], [24.6, 1.3], [23.6, 1.15]], 2.3, SHINE);
      plate(mesh, [[17.2, 2.85], [23.4, 2.85], [23.4, 2.2], [17.2, 2.2]], 2.22, BRASS);

      // Flared octagonal brass projector lens barrel with navy steel core and dark recessed bore.
      loft(mesh, [
        round(14.8, AXLE, 1.85, 8, OCT),
        round(24.8, AXLE, 1.8, 8, OCT),
        round(26.4, AXLE, 2.08, 8, OCT),
        round(28.0, AXLE, 2.02, 8, OCT),
        round(31.6, AXLE, 2.68, 8, OCT),
        round(34.9, AXLE, 3.15, 8, OCT),
        round(MUZZLE, AXLE, 2.9, 8, OCT),
        round(MUZZLE, AXLE, 2.28, 8, OCT),
        round(32.0, AXLE, 2.15, 8, OCT),
      ], (r, i) => {
        if (r === 7 || r === 8) return { color: BORE };
        if (r === 0) return tone(i === 0 || i === 1 || i === 2 ? EDGE : STEEL, i);
        if (r === 1 || r === 2) return tone(r === 1 ? BRONZE : BRASS, i);
        if (r === 5 || r === 6) return tone(SHINE, i);
        return tone(i === 1 || i === 2 ? SHINE : BRASS, i + r);
      }, "last");

      // Crisp brass front sight fin perched atop the flared projector bell.
      plate(mesh, [[30.8, 8.0], [32.8, 8.6], [33.4, 9.5], [34.2, 9.5], [34.4, 8.2]], 0.35, SHINE);

      // Raised golden star flecks on both flanks of the dark navy receiver.
      for (const side of SIDES) {
        fleck(mesh, 0.8, 4.7, 1.05, 2.28, side);
        dot(mesh, -0.8, 3.1, 0.38, 2.28, side);
      }
    }),

    // Glowing amber-gold faceted projector condenser lens seated inside the flared octagonal brass bell.
    make("body", (mesh) => {
      const rim = round(32.1, AXLE, 2.1, 8, OCT);
      const apex = at(33.1, AXLE);
      rim.forEach((p, i) => {
        const q = rim[(i + 1) % 8]!;
        facet(mesh, p, q, apex, { color: GLASS[i % GLASS.length]! });
      });
    }, "weak"),

    // Articulated curved brass trigger inside the guard.
    make("trigger", (mesh) => plate(mesh, [
      [0.15, 0.75], [0.75, -0.35], [1.0, -1.15], [1.55, -1.65], [1.9, -1.45], [1.35, -0.75], [1.5, 0.75],
    ], 0.4, SHINE)),

    // Hinged brass top lantern hood/dome: flips upward and backward during reload so a fresh starlight bulb drops in.
    make("hood", (mesh) => {
      loft(mesh, [
        hoodArch(3.6, 3.1, 9.05, 1.7, 9.65),
        hoodArch(5.0, 3.5, 8.5, 2.0, 9.85),
        hoodArch(11.4, 3.5, 8.5, 2.0, 9.85),
        hoodArch(13.0, 3.1, 8.55, 1.7, 9.45),
      ], (r, i) => {
        if (i >= 4) return tone(BRONZE, i);
        return tone(i === 1 || r === 2 ? SHINE : BRASS, i + r);
      }, "both");
      // Top brass vent ridge and front thumb-latch lip.
      plate(mesh, [[5.4, 9.4], [6.4, 10.2], [11.2, 10.2], [12.4, 9.5], [13.2, 9.5], [13.2, 9.0], [5.4, 9.0]], 0.55, SHINE);
    }),

    // Rotating 6-sided brass filigree shade drum with star-shaped cutouts on every face.
    make("drum", (mesh) => {
      // Front and rear hexagonal brass rim collars.
      for (const [from, to] of [[4.1, 4.7], [11.7, 12.3]] as const) {
        loft(mesh, [round(from, AXLE, 3.25, 6), round(to, AXLE, 3.25, 6)], (r) => ({ color: r ? BRASS : SHINE }));
      }
      // Six longitudinal brass corner ribs framing the hexagonal lantern cage.
      for (const i of FACES) {
        const post = (along: number): Vec3[] => [0, 1, 2].map((k) => {
          const [a, r] = [SIXTH * i + (k - 1) * (k === 1 ? 0 : 0.11), k === 1 ? 3.22 : 2.86];
          return at(along, AXLE + Math.sin(a) * r, MID + Math.cos(a) * r);
        });
        loft(mesh, [post(4.65), post(11.75)], (_, side) => ({ color: side ? BRASS : BRONZE }), "none");
      }
      // Six brass filigree panels with genuine 4-pointed star apertures cut out of each face.
      const [low, high] = [round(4.7, AXLE, 3.04, 6), round(11.7, AXLE, 3.04, 6)];
      for (const i of FACES) {
        const j = (i + 1) % 6;
        const p = [low[i]!, low[j]!, high[j]!, high[i]!] as const;
        const center = mix3(mix3(p[0], p[1], 0.5), mix3(p[3], p[2], 0.5), 0.5);
        const edge = [mix3(p[0], p[1], 0.5), mix3(p[1], p[2], 0.5), mix3(p[2], p[3], 0.5), mix3(p[3], p[0], 0.5)] as const;
        for (let k = 0; k < 4; k++) {
          const pk = p[k]!;
          const waist = mix3(center, pk, 0.34);
          facet(mesh, pk, edge[k]!, waist, { color: k % 2 ? BRASS : BRONZE });
          facet(mesh, pk, waist, edge[(k + 3) % 4]!, { color: k % 2 ? BRONZE : BRASS });
        }
      }
    }),

    // Glowing amber-gold starlight panes shining through all six 4-pointed star cutouts of the rotating drum.
    make("drum", (mesh) => {
      const [low, high] = [round(4.7, AXLE, 2.94, 6), round(11.7, AXLE, 2.94, 6)];
      for (const i of FACES) {
        const j = (i + 1) % 6;
        const p = [low[i]!, low[j]!, high[j]!, high[i]!] as const;
        const a = SIXTH * (i + 0.5);
        const center = at(8.2, AXLE + Math.sin(a) * 2.72, MID + Math.cos(a) * 2.72);
        const edge = [mix3(p[0], p[1], 0.5), mix3(p[1], p[2], 0.5), mix3(p[2], p[3], 0.5), mix3(p[3], p[0], 0.5)] as const;
        const star: Vec3[] = [];
        for (let k = 0; k < 4; k++) {
          star.push(edge[k]!, mix3(center, p[(k + 1) % 4]!, 0.34));
        }
        for (let k = 0; k < 8; k++) {
          facet(mesh, star[k]!, star[(k + 1) % 8]!, center, { color: GLASS[k % GLASS.length]! });
        }
      }
    }, "weak"),

    // Replaceable starlight bulb: brass end sockets (plain) and glowing amber-gold filament mantle (lit weak).
    make("bulb", (mesh) => {
      loft(mesh, [round(5.1, AXLE, 1.05, 6), round(5.8, AXLE, 1.18, 6)], (_, i) => tone(BRASS, i), "both");
      loft(mesh, [round(10.6, AXLE, 1.18, 6), round(11.3, AXLE, 1.05, 6)], (_, i) => tone(SHINE, i), "both");
    }),
    make("bulb", (mesh) => {
      loft(mesh, [
        round(5.8, AXLE, 1.15, 6),
        round(7.0, AXLE, 1.85, 6),
        round(9.4, AXLE, 1.85, 6),
        round(10.6, AXLE, 1.15, 6),
      ], (r, i) => ({ color: CORE[(i + r) % CORE.length]! }), "both");
    }, "weak"),

    // Starlight muzzle burst hidden inside the barrel bore behind the condenser lens at rest; flares on frame 1 of fire.
    make("burst", (mesh) => {
      const tips = Array.from({ length: 8 }, (_, k) =>
        ring(at(30.6, AXLE), k % 2 ? 0.0028 : 0.0085, k % 2 ? 0.0028 : 0.0085, 8, OCT)[k]!);
      tips.forEach((p, k) => {
        const q = tips[(k + 1) % 8]!;
        const look: Look = { color: GLASS[k % 2 ? 1 : 2]!, glow: 1.9 };
        facet(mesh, p, q, at(31.4, AXLE), look);
        facet(mesh, q, p, at(29.8, AXLE), look);
      });
    }),
  ];
}

const bones: readonly Bone[] = [
  { name: "body", at: [0, 0, 0] },
  { name: "trigger", parent: "body", at: at(0.85, 0.65) },
  { name: "hood", parent: "body", at: at(HINGE.along, HINGE.up) },
  { name: "drum", parent: "body", at: at(8.2, AXLE) },
  { name: "bulb", parent: "body", at: at(8.2, AXLE) },
  { name: "burst", parent: "body", at: at(30.6, AXLE) },
];

const FIRE = 0.16;
const RELOAD = 1.35;
const EMPTY = 0.24;
/** Hinged hood reload timing: flip open, eject spent bulb, drop in fresh glowing mantle, latch shut with flare. */
const OPENS = 0.05;
const OPEN = 1.35;
const EJECT_START = 0.14;
const EJECT_END = 0.38;
const DROP_START = 0.5;
const DROP_END = 0.88;
const SHUTS = 1.14;

/** How far the 6-sided shade drum has turned in an act, in sixths (exact integer at act end so idle matches seamlessly). */
function turned(act: string, t: number): number {
  if (act === "fire") return through([[0.01, 0], [0.09, 2.14], [0.13, 1.96], [0.15, 2]], t);
  if (act === "empty") return through([[0, 0], [0.05, 0.18], [0.11, -0.06], [0.18, 0]], t);
  if (act === "reload") {
    // Smooth full spin-up once the brass hood latches shut on the fresh starlight bulb.
    const k = Math.min(1, Math.max(0, (t - SHUTS + 0.02) / (RELOAD - SHUTS - 0.01)));
    return 6 * (1 - (1 - k) ** 2.2);
  }
  return 0;
}

/** Sixths already turned when this act began, preventing backwards drum unwind across BLEND transitions. */
function already(t: number, { t: now, before }: Moment): number {
  return before && t === now ? Math.ceil(turned(before.act, before.t) - 0.2) : 0;
}

/** How much of this act shows while it leads over from the one before. */
const shown = (t: number, { t: now, before }: Moment): number => (before && t === now && t < BLEND ? smooth(0, BLEND, t) : 1);

function pose(rig: Rig, act: string, t: number, moment: Moment): void {
  const sixths = already(t, moment) + turned(act, t);
  rig.turn("drum", 0, sixths * SIXTH);
  const k = shown(t, moment);
  const quick = 1 / Math.max(0.3, k);

  if (act === "fire") {
    rig.turn("trigger", 0, 0, quick * through([[0, 0.44], [0.06, 0.44], [0.14, 0]], t));
    // Bright starlight muzzle burst erupts immediately on frame 1 (undoing BLEND just like Lamplighter & Crescent).
    const burst = through([[0, 1], [0.028, 1], [0.11, 0]], t);
    const over = 1 / Math.max(0.02, k);
    rig.move("burst", 0, 0.075 * burst * over, 0);
    const wide = 1 + 6.8 * burst * over;
    rig.size("burst", wide, 1 + 3.8 * burst * over, wide);
    rig.turn("burst", 0, (Math.PI / 4) * Math.min(1, burst * 4));
  } else if (act === "empty") {
    rig.turn("trigger", 0, 0, quick * through([[0, 0.44], [0.13, 0.44], [0.22, 0]], t));
    rig.turn("hood", 0, 0, -0.04 * through([[0, 0], [0.05, 1], [0.12, 0]], t));
  } else if (act === "reload") {
    // Hinged brass top hood flips upward/backward (-z rotation lifts +y forward lip cleanly into +x up).
    const lift = OPEN * through([
      [OPENS, 0], [0.2, 1.06], [0.28, 0.99], [0.34, 1], [0.94, 1], [0.99, 1.04], [SHUTS, 0],
    ], t);
    rig.turn("hood", 0, 0, -Math.max(0, lift));

    // Old spent bulb lifts out as the hood opens; fresh glowing starlight mantle drops in from above and seats cleanly.
    if (t >= EJECT_START && t < EJECT_END) {
      const out = (t - EJECT_START) / (EJECT_END - EJECT_START);
      rig.move("bulb", 0.065 * out * out, -0.01 * out, 0.03 * out);
      rig.turn("bulb", 0, 0, -0.5 * out);
      rig.size("bulb", lerp(1, 0.001, smooth(0.35, 1, out)));
    } else if (t >= EJECT_END && t < DROP_START) {
      rig.size("bulb", 0.001);
    } else if (t >= DROP_START && t < DROP_END) {
      const flown = (t - DROP_START) / (DROP_END - DROP_START);
      const rem = 1 - flown;
      rig.move("bulb", 0.095 * rem * rem, -0.015 * rem, 0.038 * rem * rem);
      rig.turn("bulb", 0.35 * rem, 1.2 * rem, -0.45 * rem);
      rig.size("bulb", lerp(0.45, 1.12, smooth(0, 0.45, flown)));
    } else if (t >= DROP_END) {
      rig.size("bulb", 1 + 0.12 * (1 - smooth(DROP_END, DROP_END + 0.14, t)));
    }
  }
}

/** Living amber-gold starlight breath in the lantern core and star cutouts. */
const burning = ({ time, seed }: Moment): number =>
  0.85 + 0.08 * Math.sin(time * 2.4 + seed) + 0.05 * Math.sin(time * 12.1 + seed * 3) * Math.sin(time * 5.3);

function light(act: string, t: number, moment: Moment): number {
  const usual = burning(moment);
  if (act === "fire") return usual + 2.4 * Math.exp(-t / 0.045) * (1 - smooth(0.08, FIRE, t));
  if (act === "empty") {
    const sputter = 0.1 + 0.16 * Math.exp(-(((t - 0.06) / 0.015) ** 2)) + 0.08 * Math.exp(-(((t - 0.11) / 0.012) ** 2));
    return lerp(sputter, usual, smooth(0.16, EMPTY, t));
  }
  if (act !== "reload") return usual;
  // Dims as the hood opens and old bulb leaves, brightens as the fresh bulb drops in, and flares on hood latch.
  const dropProgress = smooth(DROP_START, DROP_END, t);
  const seatedPulse = t < DROP_END ? 0 : 0.55 * Math.exp(-(t - DROP_END) / 0.045);
  const filled = lerp(0.14, 0.88, dropProgress) + seatedPulse;
  const latchFlare = t < SHUTS ? 0 : 1.5 * Math.exp(-(t - SHUTS) / 0.055) * (1 - smooth(1.24, RELOAD, t));
  return lerp(lerp(usual, filled, smooth(OPENS, 0.24, t)), usual, smooth(SHUTS - 0.03, SHUTS + 0.03, t)) + latchFlare;
}

export const nightlight: Creature = {
  name: "nightlight",
  // For the workshop's pictures alone, framing the full carbine cleanly.
  height: 0.48,
  shadow: 0.13,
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
