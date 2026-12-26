import { HOUR } from "../../../src/levels/meets/stairwell";
import { hex, type Rgb } from "../../../src/ui/campaign/town/mesh";
import { DUST, LIGHT, odd, PAINTS, type Strokes, TAU, type V } from "../../arena/midnight/scene-strokes";
import { axisAt, byBell, byHim, CUT, FLOOR, inTower, LANDS, LARGE, LENS, lipAt, middleOf, OVER, TO, UNDER } from "./stairwell-fall";
import { radiusAt, RIM } from "../creatures/bell-shape";
import { held, mix, smooth } from "./camera";
import { shotAt } from "./stairwell-cameras";
import { layStar } from "./stairwell-star";

/** The wind of the falling bell, sparks, dust, and the sound, which can be seen. All of it from the second alone. */

const [SILVER, FROST, STEEL, NIGHT, BRASS, GRIT, PLUM] = ["#cfdcff", "#8fb0ee", "#5f7cc4", "#2c3f86", "#ffc65a", "#b9aecb", "#6b3f86"].map(hex) as [Rgb, Rgb, Rgb, Rgb, Rgb, Rgb, Rgb];
const round = (r: number, turn: number, y: number): V => [Math.sin(turn) * r, y, Math.cos(turn) * r];
/** A clock that runs out at `stops`, and stands. */
export const running = (t: number, stops: number, takes: number): number => (t < stops - takes ? t : t < stops ? stops - takes / 2 - (stops - t) ** 2 / (2 * takes) : stops - takes / 2);

/** Sparks and splinters from one blow: they fly on their own ways and fall. */
function spray(to: Strokes, s: number, at: V, count: number, fast: number, takes: number, seed: number, color: Rgb, wide = 0.03, glow = 1.9, up = 0.5): void {
  if (s < 0 || s > takes) return;
  for (let i = 0; i < count; i++) {
    const [turn, tilt, v] = [odd(i, seed) * TAU, mix(up - 0.6, 1, odd(i, seed + 1)), fast * (0.35 + 0.65 * odd(i, seed + 2))];
    const flat = Math.sqrt(Math.max(0.05, 1 - tilt * tilt));
    const life = takes * (0.5 + 0.5 * odd(i, seed + 3));
    if (s > life) continue;
    const p = (q: number): V => {
      const go = (1 - Math.exp(-q * 2.4)) / 2.4;
      return [at[0] + Math.sin(turn) * flat * v * go, Math.max(FLOOR + 0.03, at[1] + tilt * v * go - 7 * q * q), at[2] + Math.cos(turn) * flat * v * go];
    };
    const tail = Math.max(0, s - 0.055);
    to.add(p(tail), p((tail + s) / 2), p(s), wide * (1 - s / life) ** 0.6, color, glow, i + seed * 31, LIGHT, 0.4);
  }
}
/** Dust that a blow throws out over the floor; it rolls, rises and hangs. */
function cloud(to: Strokes, s: number, at: V, count: number, far: number, high: number, takes: number, seed: number, wide = 0.4, dark: Rgb = GRIT): void {
  if (s < 0 || s > takes) return;
  for (let i = 0; i < count; i++) {
    const turn = ((i + odd(i, seed)) / count) * TAU;
    const go = 1 - Math.exp(-s * (2.2 + 2 * odd(i, seed + 1)));
    const r = 0.4 + far * (0.45 + 0.55 * odd(i, seed + 2)) * go;
    const y = at[1] + 0.12 + high * odd(i, seed + 3) * go + 0.1 * s;
    const curl = 0.2 + 0.24 * odd(i, seed + 4);
    const p = (a: number, up: number): V => [at[0] + Math.sin(turn + a) * r, y + up, at[2] + Math.cos(turn + a) * r];
    const size = wide * (0.5 + 0.7 * odd(i, seed + 5)) * smooth(0, 0.09, s) * (1 - smooth(takes * 0.35, takes, s));
    to.add(p(-curl * 0.6, 0), p(0, 0.35 * curl + 0.22 * Math.sin(i + s)), p(curl * 0.6, 0.06), size, i % 4 === 0 ? PLUM : i % 3 ? dark : PAINTS.ash, 0.9, i + seed * 17, DUST, 0.7);
  }
}

/** Seen from under the sky: the dust in the shaft, which stands still with the clocks. */
function hanging(to: Strokes, t: number): void {
  if (t < CUT.shaft || t >= CUT.sky) return;
  const own = running(t, HOUR.stops + 0.05, 0.5);
  for (let i = 0; i < 150; i++) {
    const [r, y] = [1.8 + 11 * odd(i, 1) ** 0.8, mix(FLOOR + 1, 4, odd(i, 2))];
    const turn = odd(i, 3) * TAU + own * (0.5 + 0.5 * odd(i, 4));
    const bend = 0.035 + 0.05 * odd(i, 5);
    const hot = y < -13;
    to.add(round(r, turn - bend, y), round(r + 0.1, turn, y + 0.1), round(r, turn + bend, y), (0.018 + 0.022 * odd(i, 6)) * (hot ? 1.2 : 1), hot ? (i % 3 ? PAINTS.honey : PAINTS.hot) : i % 3 ? FROST : SILVER, hot ? 1.25 : 1.1, i);
  }
}
/** Round the bell under the sky: whirls that blow past it; rust and sparks each time its chain slips. */
function aloft(to: Strokes, t: number): void {
  if (t < CUT.sky || t >= CUT.ride) return;
  const free = Math.max(0, t - HOUR.breaks);
  for (let i = 0; i < 54; i++) {
    const [r, y] = [3.4 + 5.5 * odd(i, 11), mix(9.5, 20, odd(i, 12))];
    const turn = odd(i, 13) * TAU + t * (0.75 + 0.5 * odd(i, 14));
    const b = 0.16 + 0.14 * odd(i, 15);
    to.add(round(r, turn - b, y - 0.2), round(r * 1.02, turn, y), round(r, turn + b, y + 0.25), 0.03 + 0.03 * odd(i, 16), [NIGHT, STEEL, FROST, BRASS][i % 11 === 0 ? 3 : i % 3]!, 1, i + 60);
  }
  const crown: V = [middleOf(t)[0], 16.6, middleOf(t)[2]];
  for (const [i, at] of [HOUR.slips[0], HOUR.slips[1], HOUR.breaks].entries()) spray(to, t - at - (i < 2 ? 0.13 : 0), crown, i < 2 ? 34 : 60, i < 2 ? 5 : 8, 0.75, 20 + i * 5, i % 2 ? BRASS : PAINTS.hot, 0.035, 2);
  // It leaves a hole in the air, and the air falls in after it.
  if (free > 0) for (let i = 0; i < 40; i++) {
    const s = free - 0.35 * odd(i, 41);
    if (s <= 0) continue;
    const turn = odd(i, 42) * TAU;
    const [r, y] = [2.9 + 1.7 * odd(i, 43), lipAt(t) + 7 * odd(i, 44) + 1];
    const long = 0.9 + 2.2 * held(free * 1.4);
    to.add(round(r, turn, y + long), round(r * 0.96, turn + 0.05, y + long / 2), round(r, turn + 0.1, y), 0.025 + 0.03 * odd(i, 45), i % 4 ? STEEL : SILVER, 1.1, i + 140, LIGHT, 0.5);
  }
}
/** Down the tower over its shoulder: the walls are nothing but streaks, dark above and red where the fire comes near. */
function rushing(to: Strokes, t: number): void {
  if (t < CUT.ride || t >= CUT.shade) return;
  const s = t - CUT.ride;
  const lip = lipAt(t);
  const { eye } = shotAt(t, { eye: [0, 0, 0], at: [0, 0, 1], fov: 50 });
  const own = middleOf(t);
  const speed = 10 + 7 * s;
  for (let i = 0; i < 150; i++) {
    const [r, turn] = [4.4 + 6 * odd(i, 51), ((i + odd(i, 52)) / 150) * TAU];
    const wraps = 20;
    const y = lip - 12 + (((odd(i, 53) * wraps - lip) % wraps) + wraps) % wraps;
    const long = speed * (0.3 + 0.3 * odd(i, 54));
    const [a, b, c] = [round(r, turn, Math.max(FLOOR + 0.1, y - long / 2)), round(r, turn, y), round(r, turn, y + long / 2)];
    // None close to the lens, and none before the bell.
    if ([a, b, c].some((p) => Math.hypot(p[0] - eye[0], p[1] - eye[1], p[2] - eye[2]) < 5.2) || covers(eye, own, b)) continue;
    const low = smooth(FLOOR + 12, FLOOR + 3, y);
    to.add(a, b, c, 0.035 + 0.045 * odd(i, 55) ** 2, odd(i, 56) < low ? PAINTS.ember : NIGHT, 0.5, i + 300, LIGHT, 0.35);
  }
  // What it leaves behind in the air: fire from its lip and cold wind from its shoulders, straight up.
  const { lip: mouth, up } = axisAt(t);
  for (let i = 0; i < 60; i++) {
    const [turn, high] = [((i + odd(i, 57)) / 60) * TAU, i % 3 ? 0.05 : 1.9];
    const wide = (radiusAt(RIM.y + high) + 0.06) * LARGE;
    const run = (odd(i, 58) + s * (2.2 + odd(i, 59))) % 1;
    const from: V = [mouth[0] + up[0] * high * LARGE + Math.sin(turn) * wide, mouth[1] + up[1] * high * LARGE - (Math.sin(turn) * up[0] + Math.cos(turn) * up[2]) * wide / up[1], mouth[2] + up[2] * high * LARGE + Math.cos(turn) * wide];
    const [foot, tall] = [1.2 * run, (1.8 + 3 * odd(i, 60)) * (1 - run * 0.5)];
    const trail = [0, 0.5, 1].map((q): V => [from[0], from[1] + foot + tall * q, from[2]]) as [V, V, V];
    if (trail.some((p) => Math.hypot(p[0] - eye[0], p[1] - eye[1], p[2] - eye[2]) < 3.6) || trail.some((p) => covers(eye, own, p, 1.75))) continue;
    to.add(...trail, 0.035 * (1 - run * 0.7), i % 3 ? (i % 2 ? BRASS : PAINTS.hot) : SILVER, i % 3 ? 1.8 : 1.3, i + 2200, LIGHT, 0.4);
  }
  // Where it strikes the great wheel: the sparks are carried down with it for a moment.
  for (const [i, [late, deg, up]] of ([[0, 100, 0.6], [0.04, 85, 1.4]] as const).entries()) {
    const since = t - HOUR.rips - late;
    spray(to, since, inTower(2.6 + 0.8 * i, deg, lip + up + Math.max(0, since) * 3), 90, 13, 0.8, 70 + i * 5, i ? PAINTS.hot : BRASS, 0.075, 2.1, 0.7);
  }
}
/** Metres over its lip, before it is made large; and how wide it is there. */
const BODY = [0.04, 0.4, 0.58, 0.95, 1.4, 1.85, 2.22].map((high) => [high, radiusAt(RIM.y + high)] as const);
/** The edges of light on it as it falls: the sky on its flanks, and on its lip the fire that it falls into. */
function edged(to: Strokes, t: number): void {
  if (t < CUT.ride || t >= CUT.shade) return;
  const { lip, up } = axisAt(t);
  const { eye } = shotAt(t, { eye: [0, 0, 0], at: [0, 0, 1], fov: 50 });
  const cross = (a: V, b: V): V => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const long = (v: V): V => v.map((q) => q / Math.hypot(...v)) as V;
  const side = long(cross(up, eye.map((v, i) => v - lip[i]!) as V));
  const near = long(cross(side, up));
  const p = (r: number, turn: number, high: number): V => lip.map((v, i) => v + (side[i]! * Math.cos(turn) * r + near[i]! * Math.sin(turn) * r + up[i]! * high) * LARGE) as V;
  for (const turn of [0.06, Math.PI - 0.06]) for (let i = 0; i < BODY.length - 1; i++) {
    const [[a, ra], [b, rb]] = [BODY[i]!, BODY[i + 1]!];
    to.add(p(ra, turn, a), p((ra + rb) / 2, turn, (a + b) / 2), p(rb, turn, b), 0.06, a < 0.5 ? BRASS : SILVER, a < 0.5 ? 1.7 : 1.3, i + 2100 + (turn > 1 ? 20 : 0), LIGHT, 0.25);
  }
  for (let i = 0; i < 9; i++) {
    const [a, b] = [(i / 9) * Math.PI, ((i + 1.15) / 9) * Math.PI];
    to.add(p(RIM.r, a, 0), p(RIM.r + 0.02, (a + b) / 2, 0), p(RIM.r, b, 0), 0.075, i % 3 ? BRASS : PAINTS.hot, 1.9, i + 2140, LIGHT, 0.2);
  }
}
/** Whether something lies between the eye and the bell. */
function covers(eye: V, bell: V, p: V, wide = 3.2): boolean {
  const way = bell.map((v, i) => v - eye[i]!) as V;
  const far = Math.hypot(...way);
  const on = p.reduce((sum, v, i) => sum + ((v - eye[i]!) * way[i]!) / far, 0);
  return on < far + 0.5 && Math.hypot(...p.map((v, i) => v - eye[i]! - (way[i]! / far) * on)) < wide;
}
/** Seen from above, on the glass: what comes down before the bell, and the wind that it drives before it. */
function fallen(to: Strokes, t: number): void {
  if (t < CUT.shade || t >= CUT.face) return;
  for (const [i, { kind, at, on, right }] of LANDS.entries()) {
    const [x, , z] = byHim(on, right, 0);
    const s = t - at;
    spray(to, s, [x, FLOOR + 0.1, z], 40, kind === "cog" ? 8 : 6, 0.7, 120 + i * 7, kind === "cog" ? BRASS : PAINTS.pale, 0.05, 2, 0.5);
  }
  // Streaks that go down with the lens into the picture.
  for (let i = 0; i < 34; i++) {
    const k = (odd(i, 131) + (t - CUT.shade) * (1.1 + 0.5 * odd(i, 132))) % 1;
    const y = mix(FLOOR + 9, FLOOR, k);
    const [r, turn] = [3 + 9 * odd(i, 133), odd(i, 134) * TAU];
    to.add(round(r, turn, y + 0.9), round(r, turn, y + 0.45), round(r, turn, y), 0.018 + 0.02 * odd(i, 135), i % 4 ? FROST : BRASS, 1.2, i + 560, LIGHT, 0.6);
  }
}
/** The held breath: grit falls past his face, slower, and hangs there. */
function hush(to: Strokes, t: number): void {
  if (t < CUT.face || t >= CUT.mouth) return;
  const own = running(t, HOUR.hush, 0.7);
  for (let i = 0; i < 190; i++) {
    const [on, right] = [mix(-1.6, 1.15, odd(i, 141)), mix(-1.15, 1.15, odd(i, 142))];
    // Nothing right before his eyes.
    if (on > 0.1 && Math.abs(right - 0.1) < 0.24 && on < 1) continue;
    const y = 0.6 + 2 * ((((odd(i, 143) - own * (0.9 + 0.5 * odd(i, 144))) % 1) + 1) % 1);
    const size = 0.007 + 0.014 * odd(i, 145) ** 2;
    const long = size * 2.4 + 0.1 * (1 - smooth(HOUR.hush - 0.7, HOUR.hush, t));
    const turn = odd(i, 146) * TAU;
    const still = 0.4 + 0.6 * smooth(HOUR.hush - 0.7, HOUR.hush, t);
    const [dx, dy] = [Math.sin(turn) * long * still * 0.7, 1 - 0.5 * still];
    to.add(byHim(on, right - dx, y - long * dy), byHim(on, right, y), byHim(on, right + dx, y + long * dy), size, i % 5 === 0 ? BRASS : i % 2 ? SILVER : GRIT, 1.25, i + 640);
  }
}
/** On the rim of the mouth over him, which stands square to the lens. */
function rimAt(turn: number, r: number, lip: number): V {
  const [x, y, z] = [OVER[0] - UNDER[0], lip - UNDER[1], OVER[2] - UNDER[2]];
  const [flat, far] = [Math.hypot(x, z), Math.hypot(x, y, z)];
  const [side, up]: [V, V] = [[z / flat, 0, -x / flat], [(-x * y) / (flat * far), flat / far, (-z * y) / (flat * far)]];
  const [a, b] = [Math.cos(turn) * r * LARGE, Math.sin(turn) * r * LARGE];
  return [OVER[0] + side[0] * a + up[0] * b, lip + up[1] * b, OVER[2] + side[2] * a + up[2] * b];
}
/** Under its mouth: all the light there is streams past him into it. */
function driven(to: Strokes, t: number): void {
  if (t < CUT.mouth || t >= CUT.blow) return;
  const s = t - CUT.mouth;
  const lip = lipAt(t);
  for (let i = 0; i < 90; i++) {
    const turn = odd(i, 151) * TAU + s * 0.6;
    const k = (odd(i, 152) + s * (1.1 + odd(i, 153))) % 1;
    const p = (q: number): V => {
      const r = 1.4 * LARGE + (1 - q) * (2 + 6 * odd(i, 154));
      return [OVER[0] + Math.sin(turn + q * 0.5) * r, mix(lip + 2.4, lip - 0.1, q), OVER[2] + Math.cos(turn + q * 0.5) * r];
    };
    const long = 0.12 + 0.12 * s;
    // Its rim burns, and the draught pulls the flames inwards.
    const [b, tall] = [((i + odd(i, 156)) / 90) * TAU + t * 0.4, (0.25 + 0.45 * odd(i, 157)) * (0.8 + 0.2 * Math.sin(t * 19 + i * 2))];
    const flame = (q: number): V => rimAt(b + 0.35 * q, 1.34 + (tall * q) / LARGE, lip);
    to.add(flame(0), flame(0.5), flame(1), 0.09, [PAINTS.hot, PAINTS.honey, PAINTS.ember][i % 3]!, 1.9, i + 1000, LIGHT, 0.15);
    to.add(p(Math.max(0, k - long)), p(Math.max(0, k - long / 2)), p(k), 0.05 + 0.07 * odd(i, 155), i % 5 ? (i % 2 ? SILVER : PAINTS.pale) : PAINTS.honey, 1.35, i + 760, LIGHT, 0.6);
  }
}

/** Whether something would lie across him, seen from where the ring goes through him. */
const [EAR, HIM] = [byHim(1.35, 2.9, 1), byHim(0.15, 0, 0)];
function hides(p: V): boolean {
  const [x, z, ax, az] = [p[0] - EAR[0], p[2] - EAR[2], HIM[0] - EAR[0], HIM[2] - EAR[2]];
  const [far, own] = [Math.hypot(ax, az), Math.hypot(x, z) || 1e-3];
  const [on, off] = [(x * ax + z * az) / own, Math.abs(x * az - z * ax) / own];
  return own < far + 0.4 && on > 0 && off < 0.62 && EAR[1] + ((p[1] - EAR[1]) * far) / own < FLOOR + 2.15;
}

/** How far the ring of sound has run, in metres from the bell. */
export const ringAt = (t: number): number => (t < HOUR.lands ? 0 : 1.9 + 5.5 * ((t - HOUR.lands) / (HOUR.meets - HOUR.lands)) ** 0.75);
/** The sound: one ring over another, a wave that leans forwards and breaks at its crest, and two more behind it as in struck water. */
function sound(to: Strokes, t: number): void {
  const s = t - HOUR.lands;
  // Only from beside him, and only the piece that passes him: from farther off the light in the glass says it.
  if (t < CUT.wave || t >= CUT.still) return;
  const fades = 1 - smooth(1.5, 2, s);
  const [first, all, parts] = [Math.atan2(-TO[0], -TO[2]) - 0.7, 1.4, 7];
  for (let wave = 0; wave < 3; wave++) {
    const r = ringAt(t) - wave * 1.2;
    if (r < 2.5) continue;
    const high = (2.9 - 0.8 * wave) * smooth(2.2, 4, r) * (1 - 0.3 * smooth(6, 11, r));
    const levels = 13 - wave * 2;
    for (let level = 0; level < levels; level++) {
      const up = (level + 0.3) / levels;
      const out = 0.9 * up ** 2.2 - 0.25 * Math.sin(up * Math.PI);
      for (let i = 0; i < parts; i++) {
        const seed = i + level * 32 + wave * 400;
        const [a, b] = [first + ((i + 0.8 * odd(seed, 161)) / parts) * all, (all / parts) * (0.9 + 1.1 * odd(seed, 162))];
        const p = (turn: number): V => round((r + out + 0.07 * Math.sin(turn * 11 + level)) / (turn === a + b / 2 ? Math.cos(b / 2) : 1), turn, FLOOR + 0.05 + up * high + 0.07 * high * Math.sin(turn * 7 + t * 12 + level * 0.6));
        if ([p(a), p(a + b / 2), p(a + b)].some(hides)) continue;
        const crest = level > levels - 3;
        const color = wave ? (seed % 3 ? STEEL : FROST) : crest && seed % 3 === 0 ? PAINTS.hot : seed % 3 ? SILVER : FROST;
        to.add(p(a), p(a + b / 2), p(a + b), 0.05 * (crest ? 1.35 : 0.6 + 0.7 * odd(seed, 163)) * fades, color, wave ? 0.95 : crest ? 1.7 : 1.3, seed + 880, LIGHT, 0.6);
      }
    }
    // Spray from its crest.
    if (!wave) for (let i = 0; i < 34; i++) {
      const turn = first + odd(i, 171) * all;
      const [y, far] = [high * (0.75 + 0.6 * odd(i, 172)), r + 0.6 + 0.9 * odd(i, 173)];
      if (hides(round(far, turn, FLOOR + y))) continue;
      to.add(round(far - 0.22, turn, FLOOR + y), round(far - 0.08, turn, FLOOR + y + 0.05), round(far, turn, FLOOR + y - 0.02), 0.018 * fades, i % 4 ? SILVER : PAINTS.hot, 1.6, i + 1300, LIGHT, 0.5);
    }
  }
}
/** The blow, and the dust that stands over the dial after it. */
function struck(to: Strokes, t: number): void {
  const s = t - HOUR.lands;
  if (s < 0) return;
  if (t < CUT.star) spray(to, s, [0, FLOOR + 0.3, 0], 130, 17, 0.9, 190, PAINTS.hot, 0.06, 2, 0.7);
  // Dust rolls out along the glass, and lies down again.
  if (t >= CUT.wave && t < CUT.still) cloud(to, s, [0, FLOOR, 0], 90, 5, 1.1, 2.6, 200, 0.13, PAINTS.dust);
  if (t >= CUT.still && t < 15.2) for (let i = 0; i < 90; i++) {
    const [r, turn] = [2.6 + 7 * odd(i, 211), odd(i, 212) * TAU + s * 0.05];
    const y = 0.2 + 3.6 * odd(i, 213) - s * 0.12;
    if (y < 0.05 || Math.hypot(Math.sin(turn) * r - HIM[0], Math.cos(turn) * r - HIM[2]) < 1.5 || (t >= CUT.fist && Math.hypot(...round(r, turn, FLOOR + y).map((v, k) => v - LENS.fist[k]!)) < 1.9)) continue;
    const size = 0.014 + 0.02 * odd(i, 214);
    to.add(round(r, turn - 0.012, FLOOR + y), round(r, turn, FLOOR + y + 0.03), round(r, turn + 0.012, FLOOR + y), size * (1 - smooth(14.4, 15.2, t)), i % 3 ? GRIT : PAINTS.honey, 1.2, i + 1500);
  }
}
/** One fist of stone strikes the glass before the lens, and the other one behind the bell. */
function fists(to: Strokes, t: number): void {
  if (t < CUT.still || t >= CUT.wakes) return;
  for (const [i, at] of [HOUR.fist, HOUR.fist + 0.42].entries()) {
    const s = t - at;
    const from = byBell(0.7 * LARGE, (i ? -2 : 2) * LARGE, 0.1);
    spray(to, s, from, i ? 40 : 90, i ? 7 : 9, 0.85, 220 + i * 6, i ? PAINTS.hot : PAINTS.pale, 0.05, 2, 0.8);
    // New cracks run out from under it.
    if (s >= 0) for (let k = 0; k < 9; k++) {
      const [turn, long] = [((k + 0.6 * odd(k, 231 + i)) / 9) * TAU, (0.9 + 1.5 * odd(k, 233 + i)) * held(s / 0.1)];
      const p = (q: number): V => [from[0] + Math.sin(turn + 0.5 * q * (odd(k, 235) - 0.5)) * long * q, FLOOR + 0.04, from[2] + Math.cos(turn + 0.5 * q * (odd(k, 235) - 0.5)) * long * q];
      to.add(p(0.12), p(0.5), p(1), 0.075, s < 0.3 ? PAINTS.pale : PAINTS.hot, 1.4 + Math.exp(-s * 4), k + 1560 + i * 12, LIGHT, 0.15, true);
    }
  }
  // As it gets up, the light streams out under its rim.
  const lifts = smooth(HOUR.fist + 0.5, HOUR.stands, t);
  if (lifts > 0) for (let i = 0; i < 150; i++) {
    const [turn, k] = [(i / 150) * TAU + 0.04 * odd(i, 251), (odd(i, 252) + t * (1.5 + odd(i, 253))) % 1];
    const [from, long] = [1.6 + 1.7 * k * lifts, 0.7 + 1.3 * odd(i, 254)];
    const y = FLOOR + 0.05 + 0.4 * lifts * odd(i, 255) ** 2;
    const p = (q: number): V => round(from + q * long * lifts, turn, y + 0.12 * q * k);
    to.add(p(0), p(0.5), p(1), 0.07 * (1 - k) * Math.min(1, k * 5 + 0.2) * (0.6 + 0.8 * odd(i, 256)), i % 3 ? PAINTS.honey : i % 2 ? PAINTS.pale : PAINTS.hot, 1.8, i + 1590, LIGHT, 0.5);
  }
  // The hum: thin rings that go out from the bronze as long as it is silent.
  const silent = smooth(CUT.still, CUT.still + 0.15, t) * (1 - smooth(HOUR.fist - 0.25, HOUR.fist - 0.05, t));
  if (silent > 0) for (let k = 0; k < 4; k++) {
    const q = (t * 0.9 + k / 4) % 1;
    const r = 2.4 + q * 3;
    for (let i = 0; i < 22; i++) {
      const [a, b] = [(i / 22) * TAU, TAU / 22];
      to.add(round(r, a, FLOOR + 0.05), round(r / Math.cos(b / 2), a + b / 2, FLOOR + 0.05), round(r, a + b, FLOOR + 0.05), 0.03 * silent * (1 - q), SILVER, 1.1, i + 1600 + k * 24, LIGHT, 1, true);
    }
  }
}
/** It strikes the hour: three thin rings run out from behind it to the edges of the picture, and leave its face alone. */
function peal(to: Strokes, t: number): void {
  const s = t - HOUR.peals;
  if (s < 0 || s > 1.1) return;
  for (let wave = 0; wave < 3; wave++) {
    const q = s - wave * 0.15;
    if (q <= 0 || q > 0.8) continue;
    const [r, on] = [2.1 + 8 * q, -0.4];
    const n = 44;
    for (let i = 0; i < n; i++) {
      const p = (a: number): V => {
        // The air shakes along it.
        const own = r * (1 + 0.022 * Math.sin(a * 9 + t * 31 + wave * 2) + 0.012 * Math.sin(a * 23 - t * 47));
        return byBell(on, Math.cos(a) * own, 2 + Math.sin(a) * own * 0.8);
      };
      const [a, b] = [((i + 0.5 * odd(i, wave + 261)) / n) * TAU, TAU / n];
      const wide = (0.034 - 0.007 * wave) * (1 - q / 0.8) ** 0.6 * (1 - smooth(15, 15.3, t)) * (0.6 + 0.8 * odd(i, wave + 241));
      to.add(p(a), p(a + b * 1.1), p(a + b * 2.2), wide, i % 5 === 0 ? PAINTS.hot : i % 2 ? SILVER : FROST, 1.6, i + wave * 50 + 1700, LIGHT, 0.7);
    }
  }
}

export function layStrokes(to: Strokes, t: number): void {
  for (const lay of [hanging, aloft, rushing, edged, fallen, hush, driven, layStar, sound, struck, fists, peal]) lay(to, t);
}
