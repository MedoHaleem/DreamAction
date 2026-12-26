import { CISTERN_MEETS as T } from "../../../src/levels/meets/rooftops";
import { hex, scale } from "../../../src/ui/campaign/town/mesh";
import { DUST, LIGHT, odd, type Strokes, TAU } from "../../arena/midnight/scene-strokes";
import { meetFoot, meetUp } from "../creatures/cistern-meet";
import type { Quick } from "../things";
import { mix, type P3, smooth } from "./camera";
import { CUTS as C, HANGS, HIM, lifted, seenFrom } from "./rooftops-cameras";
import type { Drops } from "./rooftops-drops";
import { FLOOR, PULL, pours, roars, stamps, WET, X, Z } from "./rooftops-falls";
import type { Pool, Ring } from "./rooftops-pool";

/** All that falls, hangs, rises and bursts while the Cistern wakes. Every piece is worked out from the second alone. */

export interface Paints {
  t: number;
  strokes: Strokes;
  drops: Drops;
  quick: Quick;
}
const DUSTY = { dust: hex("#6d5a86"), tile: hex("#7a5a5c"), brick: hex("#a34a34"), lamp: hex("#ffe0a0"), gold: hex("#ffc24a"), amber: hex("#c98a3a"), shade: hex("#24123a") };

/** Where the drops go into the puddle: into the head of the tower that stands in it. */
const INTO = [[14.75, 170.8], [14.6, 171.4], [14.95, 170.5], [14.62, 171.0]] as const;
const fallen: readonly (readonly [at: number, x: number, z: number])[] = [T.first, ...T.drops].map((at, i) => [at, ...INTO[i]!] as const);

export function poolAt(t: number): Pool {
  const [stamped, dries] = [smooth(T.stamps, T.stamps + 0.3, t), smooth(T.face, T.ends - 0.9, t)];
  const rings: Ring[] = fallen.filter(([at]) => t >= at && t < at + 2.4).map(([at, x, z]) => [x, z, t - at, 1]);
  if (t >= C.mirror && t < T.moon) for (const [at, x, z] of [[C.mirror - 0.25, 15.35, 168.4], [T.mirror - 0.1, 15.2, 169.3], [T.mirror + 0.35, 15.0, 170.4]] as const) if (t >= at) rings.push([x, z, t - at, -1.1]);
  if (t >= T.wakes) for (const at of T.feet) if (t >= at) rings.push([14.6, 173.6, t - at, 1.2]);
  // The heart of the roof: every beat goes from the rim to the tower.
  const beat = T.beats.reduce((most, at) => (t < at ? most : Math.max(most, Math.exp(-(t - at) * 4.2))), 0);
  const above = t >= C.above && t < C.hangs;
  return {
    much: above ? 0 : smooth(0.15, 1.6, t) * (1 - 0.45 * stamped) * (1 - dries),
    stands: t < C.mirror ? -1.69 : t < T.wakes ? mix(-1.69, 0.55, smooth(T.mirror, T.mirror + 0.62, t)) : meetUp(t),
    sees: t < T.mirror ? 0 : smooth(T.sees, T.sees + 0.12, t), rings: rings.slice(-8),
    runs: above ? 0.34 + 0.66 * smooth(C.above, T.beats[2] + 0.1, t) : 0, iris: above ? smooth(T.beats[1], T.beats[1] + 0.3, t) * 0.8 + 0.2 * smooth(T.beats[2], T.beats[2] + 0.15, t) : 0, beat,
  };
}

/** A drop on its way down, its crown, and the few that jump out of it. */
function drop({ t, drops, strokes }: Paints, at: number, x: number, y: number, z: number, size: number, seed: number): void {
  const since = t - at;
  if (since < 0 && since > -0.75) {
    const high = 1.2 * -since + 0.5 * PULL * since * since;
    return drops.add([x, y + high, z], size, [0, 0.55, 0]);
  }
  if (since < 0 || since > 0.7) return;
  for (let i = 0; i < 11; i++) {
    const [a, fast] = [((i + 0.6 * odd(seed, i)) / 11) * TAU, 0.45 + 0.5 * odd(seed + 3, i)];
    const [up, gone] = [(1.2 + 1.3 * odd(seed + 5, i)) * since - 0.5 * PULL * since * since, fast * since];
    if (up > 0) drops.add([x + Math.sin(a) * gone, y + up, z + Math.cos(a) * gone], size * (0.25 + 0.4 * odd(seed + 7, i)), [0, 0.2, 0]);
  }
  const k = since / 0.3;
  if (k < 1) for (let i = 0; i < 9; i++) {
    const a = ((i + 0.5) / 9) * TAU;
    const [r, up] = [0.05 + 0.2 * k, size * 5.5 * Math.sin(Math.PI * k ** 0.6)];
    const at_ = (turn: number, far: number, high: number): P3 => [x + Math.sin(a + turn) * far, y + high, z + Math.cos(a + turn) * far];
    strokes.add(at_(-0.35, r, 0.01), at_(0, r * 1.25, up), at_(0.35, r * 1.1, 0.01), size * 0.7 * (1 - k), WET.pale, 1.1, seed * 13 + i, LIGHT, 0.6);
  }
}

/** They stand in the air wherever one looks; and then every one goes up. */
function hanging(paints: Paints): void {
  const { t, drops } = paints;
  if (t < C.hangs || t >= C.first) return;
  const up = lifted(t);
  if (t < C.mirror) {
    const shivers = 0.0035 * smooth(T.lifts - 0.3, T.lifts, t) * Math.sin(t * 70);
    drops.add([HANGS[0] + shivers, HANGS[1] + up, HANGS[2]], 0.043, [0, Math.min(1.6, up * 7), 0], 1);
    for (let i = 0; i < 110; i++) {
      const later = Math.max(0, t - T.lifts - 0.12 * odd(i, 4));
      const y = 4.75 + 3.6 * odd(i, 2) + 0.5 * 5.2 * later * later;
      const [x, z] = [12.1 + 3.4 * odd(i), 164.6 + 4.9 * odd(i, 1) ** 0.8];
      // None before his face.
      if (z > 168.5 && Math.abs(x - 13.8) < 0.34) continue;
      drops.add([x, y, z], 0.014 + 0.02 * odd(i, 3), [0, Math.min(2, later * 5), 0], odd(i, 5));
    }
    return;
  }
  // Out of the puddle, faster and faster, up to the tower's moon.
  for (let i = 0; i < 150; i++) {
    const [turn, begins] = [1.1 + 0.5 * odd(i, 6), 1.3 * odd(i, 7)];
    const on = ((t - C.mirror + 1.6 + begins) % turn) / turn;
    const [x, z] = [13.4 + 3 * (odd(i) - 0.5) + 1.1 * odd(i, 8), 168 + 8 * odd(i, 1)];
    drops.add([x, FLOOR + 6 * on * on, z], 0.013 + 0.022 * odd(i, 3), [0, 0.4 + 2.2 * on, 0], 0.3 + 0.7 * odd(i, 5));
  }
}

/** A foot tears itself out of the roof: tiles, mortar and dust. */
function breaks({ t, strokes, quick }: Paints, at: number, x: number, z: number, seed: number, much = 1, stones = 1): void {
  const since = t - at;
  if (since < 0 || since > 1.6) return;
  for (let i = 0; i < 24 * much; i++) {
    const [a, fast] = [odd(seed, i) * TAU, 1.2 + 3.4 * odd(seed + 1, i) * much];
    const [up, size] = [(2.6 + 3.8 * odd(seed + 2, i)) * since - 0.5 * PULL * since * since, 0.05 + 0.13 * odd(seed + 3, i)];
    if (up < -0.1) continue;
    const spin = since * (4 + 9 * odd(seed + 4, i));
    quick.box([x + Math.sin(a) * fast * since, FLOOR + up, z + Math.cos(a) * fast * since], [size * 1.5 * stones, 0.05, size * stones], scale(odd(seed + 5, i) > 0.5 ? DUSTY.tile : DUSTY.brick, 0.7 + 0.6 * odd(seed + 6, i)), 0, [spin, a, spin * 0.7]);
  }
  const k = since / 1.5;
  if (k < 1) for (let i = 0; i < 12; i++) {
    const [a, r] = [((i + odd(seed + 8, i)) / 12) * TAU, 0.35 + (1.9 * much + 1.2 * odd(seed + 9, i)) * (1 - (1 - k) ** 3)];
    // Low and thin: he can be seen over it.
    const high = FLOOR + 0.06 + (0.08 + 0.2 * odd(seed + 10, i)) * k;
    const spot = (turn: number, over: number): P3 => [x + Math.sin(a + turn) * r, high + over, z + Math.cos(a + turn) * r];
    strokes.add(spot(-0.3, 0), spot(0, 0.14), spot(0.32, 0.03), 0.09 * much * Math.sin(Math.PI * Math.min(1, k * 1.3 + 0.12)), DUSTY.dust, 0.8, seed * 31 + i, DUST, 0.7);
  }
}

/** Lines of a brush that the beat of the heart sets off the rim of the roof, as seen from above. */
function beats({ t, strokes }: Paints): void {
  if (t < C.above || t >= C.hangs) return;
  T.beats.forEach((at, n) => {
    const k = (t - at) / 0.6;
    if (k < 0 || k >= 1) return;
    const r = mix(9.6, 2.2, k ** 0.8);
    // Ripples: broken, of uneven strength, and never a drawn circle.
    for (let i = 0; i < 90; i++) {
      const a = odd(i, 60 + n) * TAU;
      const much = Math.max(0, Math.sin(a * 3 + n * 2) * 0.5 + odd(i, 64) - 0.25);
      const [far, long] = [r * (1 + 0.16 * (odd(i, 65) - 0.5)), 0.05 + 0.10 * odd(i, 66)];
      const spot = (turn: number): P3 => [X + Math.sin(a + turn) * far, FLOOR + 0.12, Z + Math.cos(a + turn) * far * 0.94];
      strokes.add(spot(-long), spot(0), spot(long), 0.22 * Math.sin(Math.PI * k) * much, n > 1 && i % 3 ? WET.blood : i % 2 ? WET.pale : WET.blue, 0.85, 1400 + n * 100 + i, LIGHT, 0.7, true);
    }
  });
}

/** The light of a lamp behind him, in each of the four pictures: so one finds him at once, dark on light. */
function lamp({ t, strokes }: Paints): void {
  const from = seenFrom(t);
  if (!from) return;
  const [dx, dz] = [HIM[0] - from[0], HIM[2] - from[2]];
  const far = Math.hypot(dx, dz);
  const [ax, az] = [dx / far, dz / far];
  // Rings of dabs, as round every lamp of this town; the farther off he is, the wider.
  const size = 0.8 + 0.03 * far;
  for (let ring = 0; ring < 5; ring++) {
    const [r, many] = [(0.16 + 0.16 * ring) * size, 7 + 4 * ring];
    for (let i = 0; i < many; i++) {
      const a = ((i + 0.5 * odd(ring, i)) / many) * TAU + (ring % 2 ? 0.25 : -0.25) * t;
      const spot = (turn: number): P3 => {
        const side = Math.sin(a + turn) * r;
        return [HIM[0] + ax * 0.9 - az * side, 5.75 + Math.cos(a + turn) * r, HIM[2] + az * 0.9 + ax * side];
      };
      if (spot(0)[1] < 4.5) continue;
      const half = (0.085 * size) / r;
      strokes.add(spot(-half), spot(0), spot(half), (0.115 - 0.017 * ring) * size, ring < 2 ? DUSTY.lamp : ring < 4 ? DUSTY.gold : DUSTY.amber, 1.1 - 0.1 * ring, 3000 + ring * 40 + i, LIGHT, 0.5);
    }
  }
}

/** The moon is behind it: what it lifts lies on the roof as far as him, and grows. */
function shadow({ t, strokes }: Paints): void {
  if (t < C.stamps || t > T.stamps + 0.03) return;
  const k = smooth(C.stamps - 0.1, T.stamps, t);
  for (let i = 0; i < 46; i++) {
    const [u, v] = [odd(i, 95), odd(i, 96) * 2 - 1];
    const [z, wide] = [mix(174, 174 - 6.6 * k, u), mix(0.5, 1.25, u)];
    strokes.add([14 + v * wide - 0.3, FLOOR + 0.02, z + 0.3], [14 + v * wide, FLOOR + 0.02, z], [14 + v * wide + 0.3, FLOOR + 0.02, z - 0.3], 0.34, DUSTY.shade, 0.7, 3200 + i, DUST, 0.8, true);
  }
}

export function water(paints: Paints): void {
  const { t } = paints;
  fallen.forEach(([at, x, z], i) => drop(paints, at, x, FLOOR, z, 0.04, 60 + i));
  if (t >= C.him - 0.4 && t < C.above) {
    drop(paints, T.hat, 13.9, 6.02, 169.03, 0.04, 71);
    // It has begun to rain, out of a clear sky.
    for (let i = 0; i < 26; i++) drop(paints, T.hat + 0.15 + 1.4 * odd(i, 70) ** 0.7, 12.4 + 2.4 * odd(i, 71), FLOOR, 167 + 3 * odd(i, 72), 0.02, 80 + i);
  }
  if (t >= C.stays && t < C.face) for (let i = 0; i < 16; i++) {
    // It runs off his brim and his sleeves.
    const fell = (t * (1.9 + 0.5 * odd(i, 74)) + odd(i, 75)) % 1;
    const [x, y] = i % 2 ? [13.7 + 0.36 * (odd(i, 76) - 0.5), 6.05] : [13.7 + (i % 4 ? 0.36 : -0.36), 5.3];
    paints.drops.add([x, y - 0.5 * PULL * (0.45 * fell) ** 2, 168.58 + 0.1 * odd(i, 77)], 0.011 + 0.006 * odd(i, 78), [0, 0.5 + fell, 0], 0.3);
  }
  beats(paints);
  hanging(paints);
  T.feet.forEach((at, n) => {
    const i = [0, 1, 3, 2][n]!;
    const [x, , z] = meetFoot(i, at);
    // It faces him, so what is ahead of it lies towards him.
    breaks(paints, at, X - x, Z - z, 200 + n * 12, 1, i < 2 ? 1 : 0.55);
  });
  if (t >= T.stamps && t < C.face) for (const s of [-1, 1]) breaks(paints, T.stamps, X + s * 2, Z - 2.2, 260 + s * 6, 1.3);
  lamp(paints);
  shadow(paints);
  pours(paints);
  stamps(paints);
  roars(paints);
}
