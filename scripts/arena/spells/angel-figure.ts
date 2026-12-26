import { hex, type Rgb } from "../../../src/ui/campaign/town/mesh";
import {
  add, BACK, type Body, bodyAt, cross, dot, FALLS, frame, held, inside, LANDS, LASTS, LEAPS, long, mid, mix, odd, type Pose, poseAt, root, seenAt, smooth, sub, times, unit, type V,
} from "./angel-pose";
import { DISC, type Paint, SIZE } from "./angel-strokes";

/** What she looks like: every feather, fold and ring of the halo at one moment, in her own metres. */

const [CREAM, STRAW, GOLD, AMBER, OCHRE, UMBER, TEAL, BLUE] = ["#fff0bf", "#ffdf83", "#f6b93a", "#dd8d1c", "#a8641a", "#5c3718", "#4a9db2", "#2b6ba6"].map(hex) as [Rgb, Rgb, Rgb, Rgb, Rgb, Rgb, Rgb, Rgb];
const STORM_CYAN = hex("#6ce8ff");
const STORM_COBALT = hex("#2f74e8");
const NIGHT = hex("#1c3a63");
const FACE = hex("#b07c40");
const pick = (list: readonly Rgb[], k: number): Rgb => list[Math.min(list.length - 1, Math.floor(k * list.length))]!;
const FLIGHT = [CREAM, STRAW, STRAW, GOLD, GOLD, AMBER, AMBER, OCHRE, UMBER, TEAL];
const COVERT = [CREAM, STRAW, STRAW, GOLD, GOLD, AMBER, OCHRE, UMBER, BLUE, TEAL];
const CLOTH = [STRAW, GOLD, GOLD, AMBER, OCHRE, CREAM, UMBER, TEAL, BLUE];
const SPARKS = ["#ffcb4a", "#ffa61c", "#ff7f12", "#ffe9a8", "#ffa61c"].map(hex);

/** She begins to come apart at `GOES`, from the hem and the wing tips inwards. */
export const GOES = LEAPS + 0.12;

/** How big she is: she grows out of the star. */
const grown = (t: number): number => smooth(0.05, 0.24, t);
/** Where all of her ends: a star a little above her last place. */
export const STAR: V = add(root(LASTS), [0, 2.6, 0]);

/** As `odd`, but looked up: hundreds of slivers ask for ten of them each. */
const LUCK = Float32Array.from({ length: 4096 }, (_, i) => odd(i));
const luck = (i: number, k: number): number => LUCK[(i * 13 + k * 397) & 4095]!;

interface Leaf { a: V; b: V; c: V; wide: number; glow: number }
/**
 * A stroke that lets go at `goes` breaks into slivers. They are caught up in a whirl round the star, as he painted
 * them: three arms that wind inwards, seen from the front. The answer is false once the stroke itself is gone.
 */
function stays(paint: Paint, { a, b, c, wide }: Leaf, t: number, goes: number, i: number, slivers: number): boolean {
  if (t <= goes) return true;
  const back = sub(root(goes), root(t));
  const whole = long(sub(c, a));
  for (let j = 0; j < slivers; j++) {
    const own = i * 4 + j;
    const p = (t - goes) / (LASTS - 0.04 - 0.12 * luck(own, 11) - goes);
    if (p >= 1) continue;
    const k = (j + 0.5) / slivers;
    const from = add(mid(mid(a, b, k), mid(b, c, k), k), back);
    const [dx, dy] = [from[0] - STAR[0], from[1] - STAR[1]];
    // Where it stands in the whirl: it goes to the nearest arm and is carried in along it.
    const first = Math.hypot(dx, dy) + 0.01;
    const r = first * (1 - p ** 1.9) * (1 + 0.22 * Math.sin(Math.PI * p) * (luck(own, 14) - 0.3));
    const start = Math.atan2(dy, dx);
    const wound = (far: number): number => 2.3 * Math.log(far + 0.35);
    const third = (Math.PI * 2) / 3;
    const arm = Math.round((start - wound(first)) / third) * third + wound(r) + (luck(own, 12) - 0.5) * 0.36 * Math.min(1, 1.6 / (r + 0.3));
    const turn = mix(start, arm, smooth(0, 0.45, p)) - 2.5 * p ** 1.7;
    const [cs, sn] = [Math.cos(turn), Math.sin(turn)];
    const at: V = [STAR[0] + cs * r, Math.max(0.16, STAR[1] + sn * r - 0.35 * Math.sin(Math.PI * Math.min(1, p * 1.6)) * luck(own, 15)), mix(from[2], STAR[2], smooth(0, 0.7, p))];
    // At first it lies as the stroke lay, then along its arm.
    const roll = luck(own, 16) * 6.3 + p * 7;
    const flow: V = [sn - cs * 0.55, -cs - sn * 0.55, 0.35 * Math.cos(roll)];
    const lie = unit(add(times(sub(c, a), 1 / (whole || 1)), add(flow, [0.3 * Math.sin(roll), 0.3 * Math.cos(roll * 1.3), 0]), Math.min(4, p * 11)));
    const ember = own % 9 === 0;
    const flicker = 0.7 + 0.3 * Math.sin(t * 34 + own * 1.7);
    // Most are crumbs; every twelfth stays a whole long stroke.
    const large = own % 12 === 5;
    const size = ember ? 0.05 * (1 - p) ** 0.4 : Math.min(0.34, (whole / slivers) * 0.6) * mix(1, large ? 1.1 : 0.22 + 0.8 * luck(own, 20) ** 2, Math.min(1, p * 5)) * (1 - 0.55 * p);
    const thin = ember ? size * 0.85 : Math.min(wide * 0.6, mix(wide * 0.6, large ? 0.045 : 0.015 + 0.018 * luck(own, 22), Math.min(1, p * 5))) * (1 - p ** 3);
    const bow = unit([-lie[1], lie[0], lie[2] * 0.3]);
    const points = [add(at, lie, -size), add(at, bow, size * 0.3 * Math.min(1, p * 4)), add(at, lie, size)] as const;
    for (const point of points) point[1] = Math.max(point[1], 0.03);
    paint.dabs.add(...points, thin, null, ember ? SPARKS[2]! : pick(SPARKS, luck(own, 19)), (ember ? 2.4 : 1.8) * flicker, 10_000 + own, "light", 0.6);
  }
  return false;
}

/** The length of the arm of a wing: to the elbow, to the wrist, to the last joint. */
const ARM = [0.78, 1.1, 0.82] as const;
const WHOLE = ARM[0] + ARM[1] + ARM[2];

/** What moves in the wings starts at the shoulder and runs outwards: how a number stood `late` steps ago. */
type Past = (late: number, name: "a1" | "a2" | "a3" | "tip" | "back") => number;
const STEPS = 6;
function pastOf(t: number): Past {
  // At the blow everything is where it should be, and from there on the feathers lag again.
  const lag = 0.023 * (t < LANDS ? 1 - smooth(LANDS - 0.16, LANDS - 0.02, t) : Math.min(1, (t - LANDS) / 0.16));
  const poses: Pose[] = Array.from({ length: STEPS + 1 }, (_, i) => poseAt(Math.max(0, t - i * lag)));
  return (late, name) => {
    const at = Math.min(STEPS - 1e-6, Math.max(0, late));
    const i = Math.floor(at);
    return mix(poses[i]![name], poses[i + 1]![name], at - i);
  };
}

/** A point on the arm of a wing, 0 at the back to 1 at the tip. */
function along(joints: readonly V[], k: number): V {
  let way = k * WHOLE;
  for (let i = 0; i < 3; i++) {
    if (way <= ARM[i]! || i === 2) return mid(joints[i]!, joints[i + 1]!, way / ARM[i]!);
    way -= ARM[i]!;
  }
  return joints[3]!;
}

/**
 * The feathers of a wing, from the long ones up to the leading edge: how many, from where to where on the arm, how long and
 * wide, how far off its middle they lie, how much they lean along the arm, and how soon they follow it. Three layers and an edge.
 */
const ROWS = [
  { many: 12, from: 0.64, to: 1, long: [1.2, 1.62], wide: [0.1, 0.082], off: 0, lean: 0.05, late: 3.4, colors: FLIGHT },
  { many: 15, from: 0.03, to: 0.63, long: [0.92, 1.2], wide: [0.105, 0.1], off: 0.01, lean: 0, late: 2.6, colors: FLIGHT },
  { many: 21, from: 0.01, to: 0.97, long: [0.6, 0.92], wide: [0.082, 0.075], off: 0.045, lean: 0.2, late: 1.8, colors: COVERT },
  { many: 20, from: 0.01, to: 0.96, long: [0.4, 0.56], wide: [0.066, 0.058], off: 0.075, lean: 0.36, late: 1, colors: COVERT },
  { many: 19, from: 0, to: 0.97, long: [0.26, 0.36], wide: [0.055, 0.046], off: 0.095, lean: 0.55, late: 0.3, colors: [CREAM, STRAW, CREAM, GOLD, AMBER] },
] as const;

function wing(paint: Paint, t: number, body: Body, past: Past, s: 1 | -1, glow: number, upgraded = false): void {
  const { pose } = body;
  const { x, u, f } = frame(pose.tilt, pose.turn * 0.3);
  const [c, d] = [Math.cos(pose.sweep), Math.sin(pose.sweep)];
  const o = add(times(x, s * c), f, -d);
  const n = add(times(f, c), x, s * d);
  const to = (angle: number): V => add(times(o, Math.cos(angle)), u, Math.sin(angle));
  // Shoulder, elbow, wrist and the last joint, each a little later than the one before.
  const arms = [past(0, "a1"), past(1.1, "a2"), past(2.2, "a3")] as const;
  const armScale = upgraded ? 1.18 : 1;
  const joints: V[] = [add(add(add(body.chest, body.high.x, 0.13 * s), body.high.u, 0.02), body.high.f, -0.2)];
  arms.forEach((angle, i) => joints.push(add(joints[i]!, to(angle), ARM[i]! * armScale)));
  const armAt = (k: number): number => (k < 0.29 ? arms[0] : k < 0.5 ? mix(arms[0], arms[1], (k - 0.29) / 0.21) : k < 0.7 ? arms[1] : mix(arms[1], arms[2], (k - 0.7) / 0.3));
  let i = s > 0 ? 1000 : 2000;
  ROWS.forEach((row, r) => {
    for (const face of r < 2 ? [1] : [1, -1]) {
      for (let k = 0; k < row.many; k++, i++) {
        const share = (k + (r > 1 ? (odd(i, 7) - 0.5) * 0.7 : 0)) / (row.many - 1);
        const at = held(mix(row.from, row.to, share));
        const fan = (late: number): number => mix(mix(past(late, "back"), past(late, "tip"), at ** 1.15), armAt(at), row.lean);
        const late = row.late + at * 1.6;
        const angle = fan(late) + (odd(i) - 0.5) * (r < 2 ? 0.07 : 0.2);
        // The end of a feather comes after its root, and bends while it does.
        const behind = fan(late + 1.7) - fan(late);
        const size = mix(row.long[0], row.long[1], share) * pose.full * (upgraded ? 1.14 : 1) * (0.88 + 0.24 * odd(i, 1));
        const a = add(along(joints, at), n, face * row.off + (share - 0.5) * 0.02);
        const c = add(add(a, to(angle + behind * 0.8), size), n, -0.06 * size + (odd(i, 2) - 0.5) * 0.06);
        const b = add(add(a, to(angle - 0.17 + behind * 0.15), size * 0.52), n, face * row.off * 0.5);
        const leaf = { a, b, c, wide: mix(row.wide[0], row.wide[1], share) * (upgraded ? 1.12 : 1) * (0.85 + 0.3 * odd(i, 6)), glow: glow * (r === 4 ? 1.2 : 1) * (upgraded ? 1.15 : 1) };
        const goes = GOES + 0.05 + 0.26 * (1 - at) + 0.1 * odd(i, 3) - (r < 2 ? 0.05 : 0);
        // Each lies on the next like a tile.
        if (stays(paint, leaf, t, goes, i, face < 0 ? 0 : r < 2 ? 3 : 1)) {
          const col = upgraded && r === 0 && k % 4 === 0 ? STORM_CYAN : pick(row.colors, odd(i, 4));
          paint.feathers.add(a, b, c, leaf.wide, add(times(n, face), to(angle + Math.PI / 2), 0.28), col, leaf.glow, i, "paint", 0.4);
        }
      }
    }
  });
  // The leading edge is a few long loaded strokes, one running into the next.
  for (let k = 0; k < 13; k++, i++) {
    const [from, end] = [k / 14, Math.min(1, k / 14 + 0.17)];
    const off = (k % 3) * 0.028 - 0.02;
    const [a, c] = [add(along(joints, from), n, off), add(along(joints, end), n, off * 0.5)];
    const b = add(along(joints, (from + end) / 2), to(armAt(from) + Math.PI / 2), 0.03);
    if (stays(paint, { a, b, c, wide: 0.05, glow }, t, GOES + 0.34 - 0.2 * from, i, 1)) {
      paint.feathers.add(a, b, c, mix(0.066, 0.045, from) * (upgraded ? 1.15 : 1), add(n, to(armAt(from) + Math.PI / 2), 0.9), pick([CREAM, STRAW, CREAM, GOLD], odd(i, 4)), glow * (upgraded ? 1.4 : 1.25), i, "paint", 0.6);
    }
  }
  if (!upgraded) return;
  // Upgraded Seraph of the Tempest: two additional soaring seraphic wing tiers (upper crown-wings & lower tempest-wings)!
  const tiers = [
    { angleOff: 0.54, scale: 0.78, backOff: -0.32, yOff: 0.24, colors: [CREAM, STRAW, GOLD, CREAM, STORM_CYAN] as const, seedOff: 7000 },
    { angleOff: -0.52, scale: 0.72, backOff: -0.28, yOff: -0.18, colors: [GOLD, STRAW, AMBER, STORM_COBALT, STORM_CYAN] as const, seedOff: 7500 },
  ] as const;
  for (const tier of tiers) {
    const tJoints: V[] = [add(add(add(body.chest, body.high.x, 0.16 * s), body.high.u, tier.yOff), body.high.f, tier.backOff)];
    const tAngles = [arms[0] + tier.angleOff, arms[1] + tier.angleOff * 0.92, arms[2] + tier.angleOff * 0.82] as const;
    tAngles.forEach((ang, idx) => tJoints.push(add(tJoints[idx]!, to(ang), ARM[idx]! * tier.scale)));
    const fCount = 16;
    for (let k = 0; k < fCount; k++) {
      const idx = tier.seedOff + (s > 0 ? 0 : 200) + k;
      const share = k / (fCount - 1);
      const at = held(0.06 + share * 0.94);
      const ang = mix(past(2.0, "back") + tier.angleOff * 0.75, past(2.0, "tip") + tier.angleOff * 0.9, at ** 1.1);
      const size = mix(0.75, 1.38, share) * pose.full * tier.scale * (0.9 + 0.2 * odd(idx, 1));
      const a = add(along(tJoints, at), n, -0.04);
      const c = add(add(a, to(ang), size), n, -0.08 * size);
      const b = add(add(a, to(ang - 0.14), size * 0.52), n, -0.02);
      const goes = GOES + 0.04 + 0.25 * (1 - at) + 0.08 * odd(idx, 3);
      if (stays(paint, { a, b, c, wide: 0.09, glow }, t, goes, idx, 1)) {
        paint.feathers.add(a, b, c, mix(0.095, 0.075, share), add(n, to(ang + Math.PI / 2), 0.3), pick(tier.colors, odd(idx, 4)), glow * 1.25, idx, "paint", 0.42);
      }
    }
  }
}

const still = (t: number): V => {
  const { px, py, pz } = poseAt(t);
  return add(root(t), [px, py, pz - BACK]);
};
const within = (v: V, most: number): V => {
  const far = long(v);
  return far > most ? times(v, most / far) : v;
};
/** Cloth that would go through the floor lies on it, further out. */
function laid(p: V, middle: V, off: number): V {
  if (p[1] >= off) return p;
  const out = unit([p[0] - middle[0], 0, p[2] - middle[2]]);
  const more = Math.min(0.7, (off - p[1]) * 0.6);
  return [p[0] + out[0] * more, off, p[2] + out[2] * more];
}

const FOLDS = [
  { many: 12, r: 0.17, long: 1.7, wide: 0.17, hem: 0.36, colors: [UMBER, UMBER, OCHRE, NIGHT] },
  { many: 16, r: 0.22, long: 1.95, wide: 0.1, hem: 0.55, colors: CLOTH },
  { many: 17, r: 0.25, long: 1.7, wide: 0.072, hem: 0.7, colors: CLOTH },
  { many: 15, r: 0.27, long: 0.95, wide: 0.066, hem: 0.45, colors: [CREAM, STRAW, GOLD, GOLD, AMBER, TEAL] },
] as const;

/** The robe hangs from the waist, streams behind her when she flies and lies about her when she kneels. Every fold is two strokes, one running into the other. */
function robe(paint: Paint, t: number, body: Body, glow: number): void {
  const now = still(t);
  const drag = [sub(still(Math.max(0, t - 0.07)), now), sub(still(Math.max(0, t - 0.17)), now)] as const;
  const waist = add(body.hips, body.low.u, 0.18);
  const burns = 0.75 * smooth(FALLS, FALLS + 0.15, t) * (1 - smooth(LANDS - 0.06, LANDS + 0.03, t));
  // The blow lifts it all round for a moment.
  const blown = smooth(LANDS + 0.02, LANDS + 0.13, t) * (1 - smooth(LANDS + 0.18, LANDS + 0.62, t));
  const calm = t < LANDS ? 0.6 * (1 - smooth(0.25, 0.4, t)) : smooth(LANDS + 0.3, LANDS + 0.9, t);
  const kneels = smooth(LANDS, LANDS + 0.12, t) * (1 - smooth(LANDS + 0.55, LANDS + 0.95, t));
  const knees = body.legs.map(([, knee]) => {
    const flat: V = [knee[0] - waist[0], 0, knee[2] - waist[2]];
    return { way: unit(flat), far: Math.min(0.75, Math.max(0, long(flat) - 0.2)) };
  });
  let i = 3000;
  FOLDS.forEach(({ many, r, long: size, wide, hem, colors }, layer) => {
    for (let k = 0; k < many; k++, i++) {
      const turn = ((k + layer * 0.5 + 0.5 * (odd(i, 7) - 0.5)) / many) * Math.PI * 2;
      const [x, z] = [Math.sin(turn), Math.cos(turn)];
      const a = add(waist, inside(body.low, x * r, -0.05 * layer, z * r * 0.85));
      const out = unit([a[0] - waist[0], 0, a[2] - waist[2]]);
      const spread = hem * (0.8 + 0.4 * odd(i)) + Math.sin(t * 5.2 + k * 1.9 + layer) * 0.05 + blown * 1.05;
      const lift = blown * (0.55 + 0.6 * odd(i, 1));
      const reach = size * (0.82 + 0.34 * odd(i, 2));
      // Where a knee stands out, the cloth goes over it.
      let over: V = [0, 0, 0];
      for (const { way, far } of knees) over = add(over, way, far * Math.max(0, dot(out, way)) ** 2);
      const cover = long(over);
      const low = 0.03 + layer * 0.014;
      const at = (share: number): V => {
        // At ease the hem drifts to one side and curls, as on the card, and is never still.
        const curl = 0.16 * share * share * Math.sin(share * 5.5 - t * 3.1 + turn * 2 + layer) * (0.3 + 0.7 * calm);
        const hangs: V = [out[0] * spread * share * share + (0.5 * share * share + curl * out[2]) * calm, -reach * share + lift * share * share, out[2] * spread * share * share + (-0.28 * share * share - curl * out[0]) * calm];
        const lag = mid(times(drag[0], share), drag[1], share);
        const p = add(a, within(add(hangs, lag), reach * share));
        return laid(add(add(p, over, 1.1 * Math.sin(Math.min(1, share * 1.7) * 1.5708)), [0, 0.5 * cover * Math.sin(Math.PI * share), 0]), waist, low);
      };
      const [half, fall] = [at(0.52), at(1)];
      // In the fall the dark folds glow too, or her robe would be a hole in the light.
      const own = pick(colors, odd(i, 4));
      const color = burns > 0 ? mid(own, GOLD, burns) : own;
      // Under and behind the raised knee it is dark, so that the knee stands out.
      const shade = (layer ? 1 : 0.5) * (1 - 0.35 * kneels * (z < 0.5 ? 1 : 0.4));
      const goes = GOES - 0.06 + 0.24 * odd(i, 3) + 0.03 * layer;
      const [b, m, e] = [at(0.25), at(0.4), at(0.72)];
      // The hem goes first.
      if (stays(paint, { a, b, c: half, wide, glow }, t, goes + 0.13, i + 200, 2)) paint.feathers.add(a, b, half, wide * 0.95, add(out, [0, 0.12, 0]), color, glow * shade * 0.85, i + 200, "paint", 0.55);
      if (stays(paint, { a: m, b: e, c: fall, wide, glow }, t, goes, i, 3)) {
        paint.feathers.add(m, sub(times(e, 2), mid(m, fall, 0.5)), fall, wide, add(out, [0, 0.3, 0]), odd(i, 8) < 0.7 ? color : pick(colors, odd(i, 9)), glow * shade, i, "paint", 0.7);
      }
    }
  });
}

/** Breast, collar, shoulders and sleeves: short feathers, no two alike, that run aslant from her shoulder into the robe. */
function plumes(paint: Paint, t: number, body: Body, glow: number): void {
  let i = 4000;
  // When she strikes, her shoulders, collar and free arm are the brightest of her.
  const rim = 1 + 1.7 * smooth(LANDS - 0.05, LANDS + 0.02, t) * (1 - smooth(LANDS + 0.4, LANDS + 0.8, t));
  const put = (a: V, way: V, size: number, wide: number, out: V, colors: readonly Rgb[], bright = 1, lift = 0.12): void => {
    const c = add(add(a, way, size), out, size * lift);
    const b = add(add(a, way, size * 0.5), out, size * (lift + 0.05));
    if (stays(paint, { a, b, c, wide, glow }, t, GOES + 0.12 + 0.22 * odd(i, 3), i, 1)) paint.feathers.add(a, b, c, wide, out, pick(colors, odd(i, 4)), glow * bright, i, "paint", 0.4);
    i++;
  };
  for (let ring = 0; ring < 7; ring++) {
    const k = ring / 6;
    const axis = k < 0.5 ? body.low : body.high;
    const [rx, rz] = [[0.25, 0.225, 0.21, 0.23, 0.26, 0.27, 0.19][ring]!, [0.2, 0.18, 0.17, 0.185, 0.21, 0.2, 0.15][ring]!];
    for (let n = 0; n < 10; n++) {
      const turn = ((n + ring * 0.38 + 0.6 * (odd(i, 5) - 0.5)) / 10) * Math.PI * 2;
      const [x, z] = [Math.sin(turn), Math.cos(turn)];
      const up = held(k + 0.09 * (odd(i, 6) - 0.5));
      const middle = up < 0.5 ? add(body.hips, body.low.u, 0.1 + up * 0.6) : add(add(body.hips, body.low.u, 0.4), body.high.u, (up - 0.5) * 1.02);
      const way = unit(add(times(axis.u, -1), inside(axis, z, 0, -x), 0.32 + 0.5 * (odd(i, 7) - 0.3)));
      put(add(middle, inside(axis, x * rx, 0, z * rz)), way, 0.24 + 0.24 * odd(i, 8), 0.038 + 0.03 * odd(i, 9), inside(axis, x, 0.1, z), ring > 4 ? [CREAM, STRAW, GOLD, CREAM, AMBER] : COVERT, ring > 4 ? 1.15 * rim : 1);
    }
  }
  // The collar stands up round her neck and falls open.
  for (let n = 0; n < 13; n++) {
    const turn = (n / 13) * Math.PI * 2;
    const [x, z] = [Math.sin(turn), Math.cos(turn)];
    const out = inside(body.high, x, 0.25, z);
    put(add(add(body.chest, body.high.u, 0.2), inside(body.high, x * 0.075, 0, z * 0.07)), unit(add(out, body.high.u, -0.75)), 0.2 + 0.1 * odd(i), 0.042, unit(add(out, body.high.u, 0.9)), [CREAM, STRAW, GOLD], 1.1 * rim, 0.2);
  }
  // The thighs are wrapped too: kneeling, one of them shows.
  body.legs.forEach(([hip, knee, foot]) => {
    for (const [from, to, many, r] of [[hip, knee, 12, 0.105], [knee, foot, 8, 0.075]] as const) {
      const way = unit(sub(to, from));
      const flat = unit(cross(way, body.low.f));
      const over = cross(flat, way);
      for (let n = 0; n < many; n++) {
        const turn = n * 2.4 + 0.5;
        const out = add(times(flat, Math.cos(turn)), over, Math.sin(turn));
        put(add(add(from, sub(to, from), 0.15 + (n / many) * 0.72), out, r), unit(add(way, cross(out, way), 0.5)), 0.3, 0.045, out, [STRAW, GOLD, GOLD, AMBER, CREAM], 1, 0.03);
      }
    }
  });
  body.arms.forEach(([shoulder, elbow, hand], side) => {
    const s = side ? -1 : 1;
    for (let n = 0; n < 7; n++) {
      const turn = (n / 7) * Math.PI * 2;
      const out = unit(add(times(body.high.x, s * 0.7), inside(body.high, 0, Math.cos(turn), Math.sin(turn)), 0.8));
      put(add(shoulder, out, 0.085), unit(sub(elbow, shoulder)), 0.3 + 0.12 * odd(i), 0.055, out, [CREAM, STRAW, GOLD, AMBER], rim);
    }
    for (const [from, to, many, r] of [[shoulder, elbow, 7, 0.072], [elbow, hand, 11, 0.052]] as const) {
      const way = unit(sub(to, from));
      const flat = unit(cross(way, [0.1, 1, 0.2]));
      const over = cross(flat, way);
      // Small strokes wind round the arm down to the wrist.
      for (let n = 0; n < many; n++) {
        const turn = n * 2.4;
        const out = add(times(flat, Math.cos(turn)), over, Math.sin(turn));
        put(add(add(from, sub(to, from), (n / many) * 0.82), out, r), unit(add(way, cross(out, way), 0.35)), 0.2, 0.03, out, [CREAM, STRAW, GOLD, AMBER, OCHRE], (from === elbow ? 1.2 : 1) * (side ? 1 : rim), 0.02);
      }
      // Sleeves hang under it.
      for (let n = 0; n < 4; n++) {
        const down = unit(add([0, -1, 0], way, 0.9 + 0.5 * odd(i)));
        put(add(from, sub(to, from), n / 4.6), down, 0.3 + 0.2 * odd(i, 1), 0.05, times(unit(cross(way, down)), n % 2 ? 1 : -1), CLOTH);
      }
    }
  });
}

/** Rings of strokes behind her head, like the sun in his paintings, one turning against the next; and one loose ring outside them. */
function halo(paint: Paint, t: number, body: Body, upgraded = false): void {
  const { x, u, f } = frame(body.pose.tilt * 0.55, body.pose.turn * 0.3);
  // When she kneels it stands behind her back, or it would hide all of her but the head.
  const bow = Math.sin(body.pose.lean + body.pose.bend) * smooth(LANDS - 0.03, LANDS + 0.05, t);
  const middle = add(add(body.head, f, -0.42 - 0.63 * bow), u, 0.24 * bow);
  const less = 1 - smooth(GOES + 0.26, LASTS - 0.08, t);
  const size = body.pose.halo * less * (upgraded ? 1.18 : 1);
  // The blow sets it spinning, and it runs down again.
  const spin = t * 0.09 + 0.35 * smooth(LANDS, LANDS + 0.9, t);
  paint.suns.add(middle, 0.86 * size, { face: f, rings: 8, fill: 1.5 * less, spin, seed: 3, look: "halo" });
  paint.suns.add(add(middle, f, -0.05), 1.12 * size, { face: f, rings: 9, hole: 0.8, fill: 1.05 * less, spin: -spin * 0.6, seed: 5, look: "halo", swirl: 0.5 });
  if (!upgraded || less <= 0.05) return;
  // Upgraded multi-ring celestial storm-halo crown!
  paint.suns.add(add(middle, f, -0.1), 1.46 * size, { face: f, rings: 10, hole: 0.84, fill: 1.15 * less, spin: spin * 1.15, seed: 7, look: "whirl", swirl: 0.7 });
  paint.suns.add(add(middle, f, -0.14), 1.72 * size, { face: f, rings: 12, hole: 0.9, fill: 1.0 * less, spin: -spin * 0.85, seed: 9, look: "halo", swirl: 0.3 });
  // 12 radiant painted crown spikes fanning out of the storm-halo!
  for (let k = 0; k < 12; k++) {
    const a = (k / 12) * Math.PI * 2 + spin * 1.4;
    const dir = add(times(x, Math.cos(a)), u, Math.sin(a));
    const major = k % 2 === 0;
    const r0 = 0.95 * size;
    const r1 = (major ? 2.05 : 1.58) * size;
    const pa = add(middle, dir, r0);
    const pb = add(middle, dir, (r0 + r1) * 0.52);
    const pc = add(middle, dir, r1);
    paint.dabs.add(pa, pb, pc, (major ? 0.068 : 0.042) * less, null, major ? CREAM : STORM_CYAN, 2.2, 8200 + k, "light", 0.2);
  }
}

function head(paint: Paint, t: number, body: Body, glow: number): void {
  const { x, u, f } = body.face;
  const less = 1 - smooth(GOES + 0.16, GOES + 0.38, t);
  const { head: at } = body;
  paint.limbs.add(body.chest, body.neck, add(at, u, -0.05), 0.07 * less, null, FACE, glow * 0.7, 1, "paint", 0.8);
  paint.limbs.add(add(at, u, -0.23), add(at, f, 0.03), add(at, u, 0.2), 0.14 * less, null, FACE, glow * 0.7, 2, "paint", 1.4);
  const lock = (a: V, b: V, c: V, wide: number, out: V, k: number): void => {
    if (stays(paint, { a, b, c, wide, glow }, t, GOES + 0.2 + 0.1 * odd(k, 9), 5000 + k, 1)) paint.feathers.add(a, b, c, wide, out, pick([STRAW, GOLD, AMBER, OCHRE, GOLD, UMBER], odd(k, 8)), glow * 1.1, 5000 + k, "paint", 0.6);
  };
  // Hair: strokes from a knot over the crown to the brow, a second layer over the first.
  for (let k = 0; k < 30; k++) {
    const [row, n] = k < 17 ? [0, 17] : [1, 13];
    const turn = (((k - row * 17) / (n - 1)) - 0.5) * Math.PI * (row ? 0.85 : 1.3);
    const [sx, cx] = [Math.sin(turn), Math.cos(turn)];
    const from = (a: number, b: number, c: number): V => add(add(add(at, x, a), u, b), f, c);
    const brow = row ? from(sx * 0.15 + 0.05, 0.17 - Math.abs(sx) * 0.05, 0.19 * cx) : from(sx * 0.23, 0.08 - Math.abs(sx) * 0.24, 0.2 * cx + 0.01);
    const crown = row ? from(sx * 0.2, 0.52 - Math.abs(sx) * 0.12, 0.02) : from(sx * 0.36, 0.46 - Math.abs(sx) * 0.22, 0.05);
    lock(from(sx * 0.08, 0.04 + row * 0.05, -0.26), crown, brow, 0.042 + 0.024 * odd(k, 7), unit(add(add(times(x, sx), u, row ? 1 : 0.75), f, cx * 0.35)), k);
  }
  // Long locks from the knot, that fly behind her and swing when she stops.
  const now = still(t);
  const lag = [sub(still(Math.max(0, t - 0.05)), now), sub(still(Math.max(0, t - 0.12)), now)] as const;
  const flung = smooth(LANDS, LANDS + 0.08, t) * (1 - smooth(LANDS + 0.16, LANDS + 0.5, t));
  for (let k = 0; k < 9; k++) {
    const side = (k - 4) / 4;
    const from = add(add(add(at, x, side * 0.09), u, 0.02), f, -0.24);
    const wave = 0.05 * Math.sin(t * 4.3 + k * 1.3);
    const falls = (share: number, reach: number, d: V): V => add(from, within(add([x[0] * (side * 0.25 + wave) * share, -reach + flung * 0.75 * share, x[2] * (side * 0.25 + wave) * share], add(d, f, -0.12 * share)), reach));
    lock(from, falls(0.5, 0.34, lag[0]), falls(1, 0.62 + 0.2 * odd(k), lag[1]), 0.04, unit(add(times(f, -1), x, side)), 40 + k);
  }
}

/** All of her at `t`. */
export function figure(paint: Paint, t: number, upgraded = false): void {
  const size = grown(t);
  if (size <= 0.01 || t >= LASTS) return;
  const { feathers, limbs, dabs, suns } = paint;
  const firsts = [feathers.count, limbs.count, dabs.count, suns.count] as const;
  const body = bodyAt(t);
  const past = pastOf(t);
  // She shines most as she falls and as she strikes, and again as she goes.
  // In the crouch she is darker than the sun behind her, and only her edges burn.
  const glow = 0.42 + 0.7 * (1 - smooth(LANDS - 0.08, LANDS + 0.04, t)) + 0.16 * smooth(LANDS, LANDS + 0.05, t) * (1 - smooth(LANDS + 0.3, LANDS + 0.6, t)) + 0.8 * smooth(GOES, LASTS, t);
  /** The arm that struck stays hot for a while. */
  const hot = smooth(LANDS - 0.25, LANDS, t) * (1 - smooth(LANDS + 0.35, LANDS + 0.8, t));
  const less = 1 - smooth(GOES + 0.16, GOES + 0.42, t);
  wing(paint, t, body, past, 1, glow, upgraded);
  wing(paint, t, body, past, -1, glow, upgraded);
  robe(paint, t, body, glow);
  plumes(paint, t, body, glow);
  head(paint, t, body, glow);
  halo(paint, t, body, upgraded);
  const waist = add(body.hips, body.low.u, 0.4);
  limbs.add(add(body.hips, body.low.u, -0.12), add(body.hips, body.low.u, 0.15), waist, 0.2 * less, null, OCHRE, glow * 0.6, 3, "paint", 0.9);
  limbs.add(add(waist, body.low.u, -0.1), mid(waist, body.chest, 0.5), add(body.chest, body.high.u, 0.1), 0.19 * less, null, AMBER, glow * 0.6, 4, "paint", 0.7);
  body.arms.forEach(([shoulder, elbow, hand], k) => {
    const lit = glow + (k ? 1.1 * hot : 0);
    limbs.add(shoulder, mid(shoulder, elbow, 0.5), elbow, 0.08 * less, null, GOLD, lit * 0.9, 5 + k, "paint", 0.8);
    limbs.add(elbow, mid(elbow, hand, 0.5), hand, 0.064 * less, null, k && hot > 0.3 ? STRAW : GOLD, lit, 7 + k, "paint", 0.75);
    const way = unit(sub(hand, elbow));
    // The right one is a fist until she stands.
    const fist = k ? 1 - smooth(LANDS + 0.55, LANDS + 0.8, t) : 0;
    const palm = unit(cross(way, body.high.f));
    const low = (p: V): V => [p[0], Math.max(p[1], 0.05), p[2]];
    limbs.add(low(add(hand, way, -0.05)), low(add(hand, way, 0.04)), low(add(hand, way, mix(0.13, 0.1, fist))), mix(0.05, 0.085, fist) * less, null, FACE, lit, 9 + k, "paint", mix(0.8, 1, fist));
    // Fingers: long and a little spread, or folded over the fist.
    const inner = cross(palm, way);
    for (let n = 0; n < 4; n++) {
      const base = add(add(hand, way, 0.09), palm, (n - 1.5) * 0.034);
      const open = add(add(base, way, 0.17 - 0.02 * Math.abs(n - 1.2)), palm, (n - 1.5) * 0.022);
      const shut = add(add(base, way, -0.02), inner, 0.09);
      const bend = mid(add(add(base, way, 0.09), inner, 0.02), add(add(base, way, 0.055), inner, 0.075), fist);
      limbs.add(low(base), low(bend), low(mid(open, shut, fist)), mix(0.02, 0.028, fist) * less, null, k && hot > 0.3 ? STRAW : FACE, lit * 1.1, 20 + k * 5 + n, "paint", 0.7);
    }
  });
  body.legs.forEach(([hip, knee, foot], k) => {
    limbs.add(hip, mid(hip, knee, 0.5), knee, 0.125 * less, null, AMBER, glow * 0.8, 11 + k, "paint", 0.8);
    limbs.add(knee, mid(knee, foot, 0.5), foot, 0.09 * less, null, GOLD, glow * 0.8, 13 + k, "paint", 0.6);
  });
  // Kneeling, the lowest feathers lie on the floor.
  for (const { data, count } of [feathers, limbs]) for (let i = 0; i < count * SIZE; i += SIZE) {
    for (const at of [1, 5, 9]) if (data[i + at]! < 0.03) data[i + at] = 0.03;
  }
  if (t >= LANDS) return;
  // Far away she is seen larger, and turned to where she flies.
  const seen = seenAt(t, body, size);
  const move = (data: Float32Array, i: number, points: readonly number[], way: number): void => {
    for (const at of points) data.set(seen.at([data[i + at]!, data[i + at + 1]!, data[i + at + 2]!]), i + at);
    data.set(seen.way([data[i + way]!, data[i + way + 1]!, data[i + way + 2]!]), i + way);
    data[i + 3]! *= seen.big;
  };
  [feathers, limbs, dabs].forEach(({ data, count }, n) => {
    for (let i = firsts[n]! * SIZE; i < count * SIZE; i += SIZE) move(data, i, [0, 4, 8], 12);
  });
  for (let i = firsts[3] * DISC; i < suns.count * DISC; i += DISC) move(suns.data, i, [0], 4);
}
