import { Euler, Quaternion, ShapeUtils, Vector2, Vector3 } from "three";
import { hex, PaintMesh, scale, type Look, type Rgb, type Vec3 } from "../../../src/ui/campaign/town/mesh";
import { BLEND, type Bone, type Creature, facet, lerp, loft, type Moment, type Part, ring, type Rig, smooth, through } from "./rig";

/**
 * The Mirror, inspired by `the Mirror Hall`: an ornate one-handed brass-and-silver kaleidoscopic prism focus.
 * An open brass rail cradle suspends a spinning faceted golden star-prism crystal behind an angled octagonal
 * silver-glass mirror dish and three articulated reflector vanes that flare outward on fire and sweep wide on reload.
 *
 * It hangs in the banisher's right hand, so its axes are the hand's: optical axis along +y, up +x, left +z,
 * and (0, 0, 0) the middle of the palm. Shapes are written in centimetres: [along, up].
 */

const NAVY = hex("#243056");
const EDGE = hex("#6f83aa");
const RECESS = hex("#141a30");
const MIRROR = hex("#dce8f8");
const SILVER = hex("#a6c2e4");
const SHEEN = hex("#f6ecd2");
const BRASS = hex("#cf8b32");
const SHINE = hex("#f2b947");
const BRONZE = hex("#86602b");
const FLECK = hex("#ffdf8a");
const PRISM = ["#ffe982", "#fff6c2", "#f6ecd2", "#f2b947"].map(hex);

/** The centerline of the weapon, to the left of the palm's own middle (matching Lamplighter). */
const MID = -1.2;
/** The optical axis running through the rear mirror, suspended prism, dish, and front focal emitter. */
const AXIS = 6.4;
/** Forward focal emitter tip along +y (cm). */
const MUZZLE = 30.6;
/** Axial center of the suspended star-prism crystal (cm). */
const PRISM_AT = 9.8;
/** Hinge plane and radius of the three articulated reflector vanes (cm). */
const HINGE_ALONG = 22.2;
const HINGE_R = 4.35;
const OCT = Math.PI / 8;

const VANES = [0, 1, 2] as const;
/** 90 deg (top crown), 210 deg (lower-right flank), 330 deg (lower-left flank). */
const VANE_ANGLES: readonly [number, number, number] = [
  Math.PI / 2,
  Math.PI / 2 + (2 * Math.PI) / 3,
  Math.PI / 2 + (4 * Math.PI) / 3,
];
/** Upper cradle rails at 30 deg and 150 deg, interleaved 60 deg with the three reflector vanes. */
const RAIL_ANGLES = [Math.PI / 6, (5 * Math.PI) / 6] as const;

type Flat = readonly [along: number, up: number];
const at = (along: number, up: number, left = MID): Vec3 => [up / 100, along / 100, left / 100];

/** Where shots emerge in `heldR` local metres: [up, along, left]. */
export const MIRROR_MUZZLE: readonly [number, number, number] = [AXIS / 100, MUZZLE / 100, MID / 100];
/** One-handed pistol focus, matching the Lamplighter. */
export const MIRROR_SUPPORT: null = null;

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

/** A raised golden star fleck on the side of the receiver; `side` 1 is his left. */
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

/** Point in polar coordinates around the optical axis: `r` radially outward at `angle`, `w` along the tangent. */
function radial(along: number, angle: number, r: number, w = 0): Vec3 {
  const [sa, ca] = [Math.sin(angle), Math.cos(angle)];
  return at(along, AXIS + r * sa + w * ca, MID + r * ca - w * sa);
}

const vaneHinge = (i: number): Vec3 => radial(HINGE_ALONG, VANE_ANGLES[i]!, HINGE_R);

/** A 4-fold symmetric faceted star-octahedron crystal aligned with the optical axis. */
function starOctahedron(mesh: PaintMesh, back: number, center: number, front: number, outer: number, inner: number, turn = 0, glow = 0): void {
  const eq: Vec3[] = Array.from({ length: 8 }, (_, i) => {
    const a = turn + (i / 8) * Math.PI * 2;
    const r = i % 2 === 0 ? outer : inner;
    return at(center, AXIS + Math.sin(a) * r, MID + Math.cos(a) * r);
  });
  const nose = at(front, AXIS);
  const tail = at(back, AXIS);
  for (let i = 0; i < 8; i++) {
    const j = (i + 1) % 8;
    const [a, b] = [eq[i]!, eq[j]!];
    // 4-fold symmetric facet shading so every 90-degree turn looks identical.
    const frontLook: Look = { color: PRISM[i % 2]!, ...(glow > 0 && { glow }) };
    const backLook: Look = { color: PRISM[2 + (i % 2)]!, ...(glow > 0 && { glow: glow * 0.85 }) };
    // Counter-clockwise from outside: eq[i] -> eq[i+1] goes CCW from +y, so (a, b, nose) faces forward-outward.
    facet(mesh, a, b, nose, frontLook);
    facet(mesh, b, a, tail, backLook);
  }
}

/** A single articulated brass-and-mirror baroque reflector vane at `VANE_ANGLES[i]`. */
function buildVane(mesh: PaintMesh, i: number): void {
  const a = VANE_ANGLES[i]!;
  // Brass hinge knuckle anchoring the vane onto the octagonal dish rim.
  const hingeRing = (along: number, r: number, w: number, t: number): Vec3[] => [
    radial(along, a, r + t, 0),
    radial(along, a, r, w),
    radial(along, a, r - t, 0),
    radial(along, a, r, -w),
  ];
  loft(mesh, [
    hingeRing(21.6, 4.35, 0.95, 0.36),
    hingeRing(22.6, 4.35, 1.15, 0.42),
  ], (r, side) => tone(r === 0 || side % 2 === 0 ? SHINE : BRASS, side), "both");

  // Sculpted arched baroque mirror blade: 8-point cross-section (CCW in (r, w) from +y).
  // Faces: 0,7 = raised brass spine; 1,6 = starry-navy outer armor; 2,5 = brass bevel rims; 3,4 = bright silver mirror panels.
  const station = (along: number, rMid: number, wEdge: number, spine: number): Vec3[] => {
    const wOut = wEdge * 0.72;
    const wIn = wEdge * 0.78;
    return [
      radial(along, a, rMid + spine, 0),
      radial(along, a, rMid + 0.22, wOut),
      radial(along, a, rMid + 0.04, wEdge),
      radial(along, a, rMid - 0.14, wIn),
      radial(along, a, rMid - 0.19, 0),
      radial(along, a, rMid - 0.14, -wIn),
      radial(along, a, rMid + 0.04, -wEdge),
      radial(along, a, rMid + 0.22, -wOut),
    ];
  };
  const blade = [
    station(22.2, 4.35, 1.15, 0.40),
    station(24.9, 4.66, 1.82, 0.44),
    station(28.1, 4.98, 1.32, 0.38),
    station(MUZZLE, 5.20, 0.22, 0.30),
  ];
  loft(mesh, blade, (r, side) => {
    if (side === 0 || side === 7) return tone(r === 1 ? SHINE : BRASS, r + side);
    if (side === 1 || side === 6) return tone(r === 2 ? EDGE : NAVY, r + side);
    if (side === 2 || side === 5) return tone(SHINE, r);
    // Inner reflective mirror panels (sides 3 and 4): bright pale silver-blue & pale-gold facets.
    const col = side === 3 ? (r % 2 === 0 ? MIRROR : SHEEN) : (r % 2 === 0 ? SILVER : MIRROR);
    return { color: col, glow: 0.18 };
  }, "both");
}

function parts(): Part[] {
  const make = (bone: string, build: (mesh: PaintMesh) => void, lit?: Part["lit"]): Part => {
    const mesh = new PaintMesh();
    build(mesh);
    return { bone, mesh, ...(lit && { lit }) };
  };
  const round = (along: number, up: number, r: number, sides: number, turn = OCT): Vec3[] =>
    ring(at(along, up), r / 100, r / 100, sides, turn);

  return [
    // Main starry-navy frame, grip, brass pommel, trigger guard, open brass rail cradle, and octagonal mirror dish.
    make("body", (mesh) => {
      // Sculpted starry-navy pistol grip (slim enough for right hand fingers to wrap cleanly at palm origin).
      plate(mesh, [
        [-5.2, 4.0], [-2.5, 2.0], [-1.8, -0.6], [-3.2, -1.7], [-4.2, -4.6], [-4.0, -7.5], [-9.6, -7.5], [-8.0, -2.0], [-5.8, 1.5],
      ], 1.6, NAVY, { bevel: 0.55, broad: 1.0, edge: EDGE });

      // Ornate flared brass pommel cap at the heel of the grip.
      plate(mesh, [
        [-9.7, -7.0], [-4.0, -7.0], [-3.8, -8.1], [-5.0, -8.8], [-9.3, -8.8], [-10.2, -8.0],
      ], 1.65, BRASS, { bevel: 0.35, edge: SHINE });

      // Starry-navy receiver block & arched rear mirror hood behind the prism cradle.
      plate(mesh, [
        [-5.2, 4.0], [-4.2, 6.2], [-2.8, 8.2], [-0.8, 9.6], [1.6, 9.6], [2.6, 8.6], [2.6, 1.4], [1.4, 0.4], [-0.8, 0.4], [-1.8, -0.6], [-2.8, 1.8],
      ], 1.65, NAVY, { bevel: 0.38, edge: EDGE });

      // Golden star flecks inlaid on both sides of the upper receiver arch.
      for (const side of [1, -1] as const) {
        fleck(mesh, -1.6, 5.6, 1.15, 1.67, side);
        fleck(mesh, 0.8, 7.6, 0.65, 1.67, side);
      }

      // Rear octagonal brass-rimmed backing mirror reflecting the suspended star-prism forward.
      loft(mesh, [
        round(1.9, AXIS, 2.2, 8),
        round(2.45, AXIS, 2.2, 8),
        round(2.45, AXIS, 1.8, 8),
        round(2.25, AXIS, 1.72, 8),
      ], (r, i) => (r >= 2 ? { color: i % 2 ? MIRROR : SILVER, glow: 0.16 } : tone(r ? SHINE : BRASS, i)), "both");

      // Ornate brass trigger guard loop beneath the receiver and cradle root.
      plate(mesh, [
        [-1.4, -0.5], [-0.6, -2.0], [0.5, -2.75], [2.0, -2.8], [3.8, -2.35], [4.9, -1.1], [5.4, 0.8],
        [4.1, 0.8], [3.9, -0.8], [3.1, -1.75], [1.8, -2.15], [0.7, -2.1], [-0.1, -1.5], [-0.7, -0.3],
      ], 0.55, BRASS);

      // Open cradle lower spine rail (curves upward at the front to seat solidly into the dish underside).
      const spine = (along: number, halfW: number, top: number, bot: number): Vec3[] => [
        at(along, top, MID),
        at(along, (top + bot) / 2, MID + halfW),
        at(along, bot, MID + halfW * 0.65),
        at(along, bot, MID - halfW * 0.65),
        at(along, (top + bot) / 2, MID - halfW),
      ];
      loft(mesh, [
        spine(2.2, 1.15, 2.6, 0.8),
        spine(10.0, 1.0, 2.4, 0.9),
        spine(16.6, 1.15, 2.7, 1.1),
        spine(19.0, 1.15, 4.3, 2.65),
        spine(19.8, 1.0, 4.2, 3.1),
      ], (r, i) => tone(i === 0 || i === 4 ? BRASS : r === 1 || r === 3 ? NAVY : EDGE, i), "both");

      // Two slender upper-flank brass cradle rails (30 deg and 150 deg) leaving top & sides wide open for the prism.
      for (const a of RAIL_ANGLES) {
        const railRing = (along: number, r: number, t: number): Vec3[] => [
          radial(along, a, r + t, 0),
          radial(along, a, r, t),
          radial(along, a, r - t, 0),
          radial(along, a, r, -t),
        ];
        loft(mesh, [
          railRing(2.0, 1.95, 0.42),
          railRing(4.2, 3.05, 0.34),
          railRing(15.4, 3.05, 0.34),
          railRing(18.6, 2.70, 0.42),
        ], (r, side) => tone(r === 1 ? BRASS : side % 2 ? SHINE : BRONZE, side), "both");
      }

      // Fore & aft focal pins suspending the star-prism inside the open brass cradle.
      loft(mesh, [round(2.3, AXIS, 0.45, 4, 0), round(3.6, AXIS, 0.14, 4, 0)], (_, i) => tone(SHINE, i), "last");
      loft(mesh, [round(16.2, AXIS, 0.14, 4, 0), round(17.6, AXIS, 0.48, 4, 0)], (_, i) => tone(SHINE, i), "first");

      // Angled octagonal silver-glass mirror dish framing the front emitter.
      loft(mesh, [
        round(17.4, AXIS, 2.55, 8),
        round(18.6, AXIS, 3.15, 8),
        round(20.6, AXIS, 4.15, 8),
        round(22.3, AXIS, 4.65, 8),
        round(22.8, AXIS, 4.65, 8),
        round(22.8, AXIS, 4.05, 8),
        round(19.6, AXIS, 1.55, 8),
        round(19.2, AXIS, 1.45, 8),
      ], (r, i) => {
        if (r === 0) return tone(BRONZE, i);
        if (r === 1) return tone(NAVY, i);
        if (r === 2) return tone(EDGE, i);
        if (r === 3 || r === 4) return tone(r === 4 ? SHINE : BRASS, i);
        if (r === 5) return { color: [MIRROR, SILVER, SHEEN, MIRROR][i % 4]!, glow: 0.2 };
        return { color: RECESS };
      }, "both");
    }),

    // Shimmering silver-gold mirror glint ring inside the angled dish, breathing with `glow.threat`.
    make("body", (mesh) => {
      const inner = round(20.2, AXIS, 1.95, 8);
      const outer = round(21.7, AXIS, 3.15, 8);
      for (let i = 0; i < 8; i += 2) {
        const j = (i + 1) % 8;
        const look: Look = { color: i % 4 === 0 ? MIRROR : SHEEN };
        // Facing forward-inward (counter-clockwise from +y looking into dish).
        facet(mesh, inner[i]!, outer[i]!, outer[j]!, look);
        facet(mesh, inner[i]!, outer[j]!, inner[j]!, look);
      }
    }, "threat"),

    // Articulated golden-brass trigger.
    make("trigger", (mesh) => plate(mesh, [
      [0.2, 0.8], [0.7, -0.35], [0.95, -1.2], [1.55, -1.6], [1.9, -1.35], [1.35, -0.45], [1.5, 0.8],
    ], 0.35, SHINE)),

    // Suspended faceted golden octahedron star-prism crystal (lit: weak).
    make("prism", (mesh) => starOctahedron(mesh, 5.2, PRISM_AT, 14.4, 2.05, 1.45, 0, 0), "weak"),

    // Three articulated brass-and-mirror reflector vanes arranged at 120 deg around the barrel axis.
    ...VANES.map((i) => make(`vane${i}`, (mesh) => buildVane(mesh, i))),

    // Prismatic starlight muzzle burst tucked inside the concave dish at rest; blooms past the vanes on frame 1 of fire.
    make("burst", (mesh) => {
      starOctahedron(mesh, 19.8, 20.8, 21.8, 1.1, 0.36, 0, 2.3);
      starOctahedron(mesh, 20.0, 20.9, 21.8, 0.92, 0.28, Math.PI / 4, 2.5);
    }),
  ];
}

const bones: readonly Bone[] = [
  { name: "body", at: [0, 0, 0] },
  { name: "trigger", parent: "body", at: at(1.0, 0.8) },
  { name: "prism", parent: "body", at: at(PRISM_AT, AXIS) },
  ...VANES.map((i): Bone => ({ name: `vane${i}`, parent: "body", at: vaneHinge(i) })),
  { name: "burst", parent: "body", at: at(20.8, AXIS) },
];

const IDLE = 2.0;
const FIRE = 0.28;
const RELOAD = 1.20;
const EMPTY = 0.22;

/** Reload landmarks (seconds). */
const DROP_START = 0.20;
const SWAP_AT = 0.50;
const RISE_END = 0.90;
const LOCK_AT = 1.02;

/** Scratch objects for exact axis-angle -> ZYX Euler conversion on the three 120-degree reflector vanes. */
const _qFlare = new Quaternion();
const _qSweep = new Quaternion();
const _euler = new Euler(0, 0, 0, "ZYX");
const _axis = new Vector3();

/**
 * Rotates reflector vane `i` radially outward by `flare` radians around its exact tangent hinge axis
 * `t = (cos a, 0, -sin a)`, plus an optional kaleidoscopic `sweep` twist around the barrel axis (+y).
 */
function poseVane(rig: Rig, i: number, flare: number, sweep = 0): void {
  if (flare === 0 && sweep === 0) return;
  const a = VANE_ANGLES[i]!;
  _qFlare.setFromAxisAngle(_axis.set(Math.cos(a), 0, -Math.sin(a)), flare);
  if (sweep !== 0) {
    _qSweep.setFromAxisAngle(_axis.set(0, 1, 0), sweep);
    _qFlare.multiply(_qSweep);
  }
  _euler.setFromQuaternion(_qFlare, "ZYX");
  rig.turn(`vane${i}`, _euler.x, _euler.y, _euler.z);
}

/** How much of this act shows while it leads over from the one before. */
const shown = (t: number, { t: now, before }: Moment): number => (before && t === now && t < BLEND ? smooth(0, BLEND, t) : 1);

function pose(rig: Rig, act: string, t: number, moment: Moment): void {
  const k = shown(t, moment);
  const quick = 1 / Math.max(0.3, k);

  if (act === "idle") {
    const phase = (t / IDLE) * Math.PI * 2;
    rig.turn("prism", 0, phase, 0);
    rig.move("prism", 0.0012 * Math.sin(phase), 0, 0);
  } else if (act === "fire") {
    rig.turn("trigger", 0, 0, quick * through([[0, 0.46], [0.09, 0.46], [0.21, 0]], t));

    // All three reflector vanes flare sharply outward like a camera aperture / lotus mirror, then snap back.
    const flare = through([[0, 0.36], [0.055, 0.72], [0.15, 0.28], [0.23, -0.04], [0.27, 0]], t);
    const vaneBoost = lerp(1 / Math.max(0.55, k), 1, smooth(0.04, 0.12, t));
    for (const i of VANES) poseVane(rig, i, flare * vaneBoost);

    // Suspended prism executes a crisp 90-degree symmetry surge and pulses bright.
    const spin = (Math.PI / 2) * through([[0, 0], [0.09, 1.14], [0.19, 0.96], [0.26, 1]], t);
    const pulse = through([[0, 1], [0.04, 1], [0.18, 0]], t);
    rig.turn("prism", 0, spin, 0);
    rig.size("prism", 1 + 0.25 * pulse);

    // Prismatic starlight burst blooms past the emitter vanes on frame 1, undoing BLEND for instant punch.
    const burst = through([[0, 1], [0.025, 1], [0.14, 0]], t);
    const over = 1 / Math.max(0.02, k);
    rig.move("burst", 0, 0.088 * burst * over, 0);
    const wide = 1 + 6.2 * burst * over;
    rig.size("burst", wide, 1 + 3.2 * burst * over, wide);
    rig.turn("burst", 0, 0.75 * Math.sin(burst * Math.PI), 0);
  } else if (act === "empty") {
    rig.turn("trigger", 0, 0, quick * through([[0, 0.44], [0.11, 0.44], [0.20, 0]], t));
    const shudder = through([[0.02, 0], [0.055, 1], [0.10, -0.35], [0.16, 0]], t);
    rig.turn("prism", 0, 0.14 * shudder, 0);
    for (const i of VANES) poseVane(rig, i, 0.08 * shudder);
  } else if (act === "reload") {
    // Vanes fold briefly inward to unlatch, flare wide open with a kaleidoscopic sweep, then snap locked.
    const vaneFlare = through([
      [0.0, 0],
      [0.06, -0.14],
      [0.24, 1.02],
      [0.32, 0.96],
      [0.86, 0.96],
      [0.94, 1.04],
      [LOCK_AT, -0.08],
      [1.14, 0],
    ], t);
    const vaneSweep = through([
      [0.06, 0],
      [0.26, 0.24],
      [0.86, 0.24],
      [LOCK_AT, -0.04],
      [1.14, 0],
    ], t);
    for (const i of VANES) poseVane(rig, i, vaneFlare, vaneSweep);

    // Dim depleted prism drops out of the cradle; fresh glowing prism rises smoothly into place.
    if (t < SWAP_AT) {
      const u = smooth(DROP_START, SWAP_AT - 0.02, t);
      rig.move("prism", -0.105 * u * u, -0.022 * u, -0.015 * u);
      rig.turn("prism", u * 0.9, u * 1.4, u * 0.6);
      rig.size("prism", lerp(1, 0.001, smooth(SWAP_AT - 0.08, SWAP_AT - 0.01, t)));
    } else if (t < RISE_END) {
      const u = (t - SWAP_AT) / (RISE_END - SWAP_AT);
      const rem = 1 - u;
      rig.move("prism", -0.098 * rem * rem, -0.02 * rem * rem, 0.045 * rem ** 1.6);
      rig.turn("prism", rem * 0.7, rem * Math.PI * 2, rem * 0.4);
      rig.size("prism", lerp(0.55, 1.12, smooth(0, 0.5, u)));
    } else {
      const settle = smooth(RISE_END, 0.96, t);
      const lockPulse = through([[LOCK_AT - 0.03, 0], [LOCK_AT + 0.02, 1], [RELOAD - 0.03, 0]], t);
      rig.size("prism", lerp(1.12, 1, settle) + 0.18 * lockPulse);
    }
  }
}

/** Steady luminous breathing glow of the suspended golden star-prism. */
const prismGlow = ({ time, seed }: Moment): number =>
  0.86 + 0.08 * Math.sin(time * 2.4 + seed) + 0.04 * Math.sin(time * 11.1 + seed * 3) * Math.sin(time * 4.7);

/** Subtle pale silver-gold shimmer inside the octagonal mirror dish. */
const dishGlow = ({ time, seed }: Moment): number => 0.34 + 0.1 * Math.sin(time * 2.1 + seed * 1.4);

function weakLight(act: string, t: number, moment: Moment): number {
  const usual = prismGlow(moment);
  if (act === "fire") return usual + 3.0 * Math.exp(-t / 0.06) * (1 - smooth(0.14, FIRE, t));
  if (act === "empty") return lerp(0.10 + 0.24 * Math.exp(-(((t - 0.05) / 0.014) ** 2)), usual, smooth(0.14, EMPTY, t));
  if (act !== "reload") return usual;
  // Dims as the old prism drops, brightens cleanly as the fresh prism rises, and flares gold as the vanes lock in.
  const dim = lerp(usual, 0.10, smooth(0.08, 0.32, t));
  const fresh = lerp(dim, usual * 1.05, smooth(SWAP_AT + 0.04, RISE_END, t));
  const lockFlare = t < LOCK_AT - 0.02 ? 0 : 2.1 * Math.exp(-Math.max(0, t - LOCK_AT) / 0.055) * (1 - smooth(1.12, RELOAD, t));
  return lerp(fresh, usual, smooth(RISE_END, LOCK_AT, t)) + lockFlare;
}

function threatLight(act: string, t: number, moment: Moment): number {
  const shimmer = dishGlow(moment);
  if (act === "fire") return shimmer + 0.9 * Math.exp(-t / 0.05) * (1 - smooth(0.14, FIRE, t));
  if (act === "empty") return lerp(0.08, shimmer, smooth(0.14, EMPTY, t));
  if (act === "reload") {
    const dim = lerp(shimmer, 0.12, smooth(0.10, 0.34, t));
    const lock = t < LOCK_AT - 0.02 ? 0 : 0.75 * Math.exp(-Math.max(0, t - LOCK_AT) / 0.055) * (1 - smooth(1.12, RELOAD, t));
    return lerp(dim, shimmer, smooth(SWAP_AT + 0.12, RISE_END, t)) + lock;
  }
  return shimmer;
}

export const mirror: Creature = {
  name: "mirror",
  // For the workshop's pictures alone, which look from the palm upwards to the emitter.
  height: 0.32,
  shadow: 0.11,
  bones,
  parts,
  acts: {
    idle: { seconds: IDLE, loops: true },
    fire: { seconds: FIRE, loops: false },
    reload: { seconds: RELOAD, loops: false },
    empty: { seconds: EMPTY, loops: false },
  },
  pose,
  glow: (act, t, moment) => ({ weak: weakLight(act, t, moment), threat: threatLight(act, t, moment), gone: 0 }),
};
