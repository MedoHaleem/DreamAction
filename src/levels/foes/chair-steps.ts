import { smooth } from "../world";
import { CHAIRS, HOME, type Leg, SIT, STAB } from "./chair";

/**
 * The legs that an attack of the Empty Chair moves by itself, in metres to its left, up, and ahead of it. The rules need
 * them for the two bindings that can be shot off its front legs, and `chair-acts.ts` draws the legs with the same numbers.
 */

type Vec3 = readonly [number, number, number];
const lerp = (a: number, b: number, k: number): number => a + (b - a) * k;
/** The last piece of a leg as it is modelled: its ankle and its tip, each so far out to the side and to the front alike, and up. */
const [LONG, SHORT] = [[[1.63, 0.86], [1.865, 0.012]], [[1.27, 0.695], [1.34, 0.012]]] as const;
const LAST: Readonly<Record<Leg, typeof LONG | typeof SHORT>> = { FL: LONG, FR: SHORT, BL: SHORT, BR: LONG };
const sidesOf = (leg: Leg): readonly [side: 1 | -1, front: 1 | -1] => [leg[1] === "L" ? 1 : -1, leg[0] === "F" ? 1 : -1];

/** How it comes to a posture: evenly; at one speed; faster and faster, as a blow does; quickly and then slowly; or past it and back. */
export type Way = "even" | "flat" | "hit" | "out" | "over";
export const WAYS: Readonly<Record<Way, (k: number) => number>> = {
  even: (k) => k * k * (3 - 2 * k), flat: (k) => k, hit: (k) => k * k, out: (k) => 1 - (1 - k) ** 3,
  over: (k) => 1 - Math.exp(-5.2 * k) * Math.cos(k * 8.6) * (1 - k * k),
};

export interface Stand { x: number; up: number; z: number }

export interface Foot extends Stand {
  /** Which way its last piece points, from the ankle to the tip. Left out: as it stands, a little outwards. */
  way?: Vec3;
}

// ---------- Legs that an attack moves by itself ----------

type Track = readonly (readonly [second: number, x: number, up: number, z: number, way?: Vec3, how?: Way])[];
const DOWN: Vec3 = [0.12, -1, 0.12];
/** A foot led through places; between them it goes in a straight line, and its last piece turns with it. */
export function along(track: Track, t: number): Foot {
  const next = track.findIndex(([second]) => second > t);
  const [a, b] = next === 0 ? [track[0]!, track[0]!] : next < 0 ? [track.at(-1)!, track.at(-1)!] : [track[next - 1]!, track[next]!];
  const k = a === b ? 0 : WAYS[b[5] ?? "even"]((t - a[0]) / (b[0] - a[0]));
  const [p, q] = [a[4] ?? DOWN, b[4] ?? DOWN];
  return { x: lerp(a[1], b[1], k), up: lerp(a[2], b[2], k), z: lerp(a[3], b[3], k), way: [lerp(p[0], q[0], k), lerp(p[1], q[1], k), lerp(p[2], q[2], k)] };
}
export const mix = (a: Foot, b: Foot, k: number): Foot => ({ x: lerp(a.x, b.x, k), up: lerp(a.up, b.up, k), z: lerp(a.z, b.z, k), ...(b.way && k > 0 && { way: a.way ? [lerp(a.way[0], b.way[0], k), lerp(a.way[1], b.way[1], k), lerp(a.way[2], b.way[2], k)] as const : b.way }) });
/** The way a foot points while it only stands, so that a track can begin and end with it. */
export const standing = (leg: Leg): Vec3 => {
  const [ankle, tip] = LAST[leg];
  const [side, front] = sidesOf(leg);
  return [(tip[0] - ankle[0]) * side, tip[1] - ankle[1], (tip[0] - ankle[0]) * front];
};

export function stabbing(aims: readonly Vec3[]): Track {
  const [[hx, hz], [S1, S2, S3]] = [HOME.FL, STAB.hits];
  const first = aims[0] ?? [0.3, 0, 3.5];
  const second = aims[1] ?? first;
  const third = aims[2] ?? second;
  // Raised, it stands over him like a scorpion's tail, its point already towards where it will go.
  const over = ([x, , z]: Vec3, share: number, up: number, back: number): readonly [number, number, number] => [lerp(0.95, x, share), up, Math.max(1.5, z * 0.72 - back)];
  const towards = ([x, , z]: Vec3, down: number, flat: number): Vec3 => {
    const far = Math.hypot(x, z) || 1;
    return [(x / far) * flat, down, (z / far) * flat];
  };
  const looks = (at: Vec3): Vec3 => towards(at, -0.62, 0.8);
  // The farther it reaches, the flatter its last piece lies.
  const down = (at: Vec3): Vec3 => towards(at, -1, lerp(0.35, 0.95, smooth(2.6, 4.5, Math.hypot(at[0], at[2]))));
  const [r1, r2, r3] = [over(first, 0.35, 2.55, 0.1), over(second, 0.4, 2.35, 0.1), over(third, 0.35, 3.35, 0.4)];
  const into = (second_: number, [x, , z]: Vec3, deep: number, way: Vec3, how?: Way): Track[number] => [second_, x, -deep, z, way, how];
  const [x, , z] = third;
  return [
    [0.15, hx, 0, hz, standing("FL")], [0.36, hx * 0.95, 0.9, hz * 0.95, [0.3, -1, 0.3]], [0.6, ...r1, looks(first), "out"], [S1.at - 0.12, r1[0], r1[1] + 0.18, r1[2] - 0.2, looks(first)],
    into(S1.at, first, 0, down(first), "hit"), into(S1.at + 0.15, first, 0, down(first)), [S2.at - 0.28, ...r2, looks(second), "out"], [S2.at - 0.12, r2[0], r2[1] + 0.2, r2[2] - 0.2, looks(second)],
    into(S2.at, second, 0, down(second), "hit"), into(S2.at + 0.15, second, 0, down(second)), [S3.at - 0.34, ...r3, looks(third), "out"], [S3.at - 0.13, r3[0], r3[1] + 0.22, r3[2] - 0.25, looks(third)],
    into(S3.at, third, 0.09, down(third), "hit"), into(3.3, third, 0.09, down(third)), into(3.46, third, 0.05, down(third)), [3.62, x * 0.7 + 0.4, 1.1, z * 0.85, [0.3, -1, 0.3], "out"], [3.95, hx, 0, hz, standing("FL"), "hit"],
  ];
}

/** How far its feet slide apart as it sits down, against where they stand. */
const WIDE = 1.4;
/** `high` is how far its body is above where it stands. */
export function sitting(leg: Leg, high: number, t: number): Foot {
  const [side, front] = sidesOf(leg);
  const [hx, hz] = HOME[leg];
  const home: Foot = { x: hx, up: 0, z: hz, way: standing(leg) };
  // In the air the legs hang folded under it, and spread before it lands.
  const off = Math.max(0, high - 0.45);
  const air = smooth(SIT.jumps, SIT.jumps + 0.22, t);
  const wide = smooth(1.45, SIT.lands, t);
  const fold = lerp(0.62, WIDE, wide);
  const tucked: Foot = { x: hx * fold, up: off + lerp(0.5, 0, wide) * air, z: hz * fold, way: [side * 0.3, -1, front * 0.3] };
  const spread: Foot = { x: hx * WIDE, up: 0, z: hz * WIDE, way: [side * 0.55, -1, front * 0.55] };
  if (t < SIT.lands) return mix({ ...home, up: off }, { ...tucked, up: Math.max(0, tucked.up) }, air);
  if (front < 0) {
    // The hind ones carry it now: they come in under it one after the other, and go back at the end.
    const under: Foot = { x: side * 1.15, up: 0, z: -1.75, way: [side * 0.2, -1, -0.25] };
    const from = side > 0 ? 2.04 : 2.12;
    const k = smooth(from, from + 0.22, t);
    const there = mix(spread, under, k);
    there.up = Math.sin(k * Math.PI) * 0.22;
    const back = smooth(4.3 + (side > 0 ? 0 : 0.16), 4.5 + (side > 0 ? 0 : 0.16), t);
    const gone = mix(there, home, back);
    return { ...gone, up: gone.up + Math.sin(back * Math.PI) * 0.18 };
  }
  // The front ones paddle in the air until it has the ground again.
  const paw = Math.sin(t * 7.5 + (side > 0 ? 0 : 2.4));
  const air2: Foot = { x: side * (1.35 + paw * 0.12), up: 1.95 + paw * 0.36, z: 2.25 - paw * 0.2, way: [side * 0.25, -0.75, 0.75 + paw * 0.3] };
  const lifted = mix(spread, air2, smooth(2.06, 2.46, t));
  return mix(lifted, home, WAYS.hit(Math.min(1, Math.max(0, (t - 4.0) / 0.32))));
}

export function stamping(leg: Leg, t: number): Foot {
  const [side] = sidesOf(leg);
  const [hx, hz] = HOME[leg];
  const late = side > 0 ? 0 : 0.03;
  const lands: readonly [number, number, number] = [side * 1.25, 0, 2.1];
  return along([
    [0.25, hx, 0, hz, standing(leg)], [0.44 + late, hx, 1.2, hz + 0.3, [side * 0.2, -1, 0.3]], [0.74, side * 1.3, 2.75, 1.75, [side * 0.12, -0.8, 0.7], "out"], [CHAIRS.stamps - 0.11, side * 1.25, 3.0, 1.6, [side * 0.1, -0.7, 0.8]],
    [CHAIRS.stamps, ...lands, [side * 0.2, -1, 0.2], "hit"], [1.32, ...lands, [side * 0.2, -1, 0.2]], [1.45, side * 1.4, 0.3, 1.9, [side * 0.25, -1, 0.25], "out"], [1.58, hx, 0, hz, standing(leg)],
  ], t);
}

/** As it falters its front right leg slides out from under it, and its knee sinks; it drags it back as it gets up. */
export function faltering(t: number, from: Foot): Foot {
  const [hx, hz] = HOME.FR;
  const folded: Foot = { x: hx - 0.8, up: 0.03, z: hz + 0.45, way: [-0.75, -0.8, 0.5] };
  const given = WAYS.hit(Math.min(1, Math.max(0, (t - 0.14) / 0.24)));
  const back = smooth(2.2, 2.5, t);
  const there = mix({ ...from, way: standing("FR") }, folded, given);
  const home = mix(there, { x: hx, up: 0, z: hz, way: standing("FR") }, back);
  return { ...home, up: home.up + Math.sin(back * Math.PI) * 0.35 };
}


/** Where a front leg is just now, for whoever has to hit what is bound about it: the middle of its ankle. */
export function ankleOf(leg: "FL" | "FR", stands: Stand, act: string | null, t: number, stabs: readonly Vec3[]): Vec3 {
  let foot: Foot = stands;
  if (act === "stab" && leg === "FL" && t < 4) foot = mix(stands, along(stabbing(stabs), t), smooth(0.15, 0.34, t));
  if (act === "sit" && t < 4.75) foot = mix(stands, sitting(leg, 0, t), smooth(SIT.jumps - 0.06, SIT.jumps + 0.06, t));
  if (act === "chairs" && t < 1.6) foot = mix(stands, stamping(leg, t), smooth(0.25, 0.4, t));
  if (act === "stagger" && leg === "FR") foot = faltering(t, stands);
  const [[ankle, tip], [side, front]] = [LAST[leg], sidesOf(leg)];
  const [long, spread] = [Math.hypot((tip[0] - ankle[0]) * Math.SQRT2, ankle[1] - tip[1]), ((tip[0] - ankle[0]) * Math.SQRT2) / (ankle[1] - tip[1])];
  let way = foot.way;
  if (!way) {
    // As it stands: away from its hip, but along its own diagonal where the foot comes under the body.
    const [dx, dz] = [foot.x - side * 0.5, foot.z - front * 0.5];
    const far = Math.hypot(dx, dz) || 1;
    const k = 0.25 + 0.75 * smooth(0.9, 0.3, far);
    const [ox, oz] = [lerp(dx / far, side * Math.SQRT1_2, k), lerp(dz / far, front * Math.SQRT1_2, k)];
    const wide = (spread * smooth(-0.2, 1.1, far)) / (Math.hypot(ox, oz) || 1);
    way = [ox * wide, -1, oz * wide];
  }
  const k = long / Math.hypot(...way);
  return [foot.x - way[0] * k, foot.up + tip[1] - way[1] * k, foot.z - way[2] * k];
}
