import { FLOOR } from "../../../src/arena/place";
import { ATTACKS, type Lane } from "../../../src/arena/marionette-acts";
import { beside, type Brush, flung, held, mix, odd, PAINTS, pick, pulse, smooth, type Spot, type V } from "./brush";

/** The rows of strings: a seam across the whole floor, needles that gather over it, and the stab. */

const { falls: FALLS, stays: STAYS, wide: WIDE } = ATTACKS.strings;
const { white, hot, ember, red, crimson, blood, wine, plum, silver, ash, bark } = PAINTS;

/** The floor inside its raised edge. */
const EDGE = FLOOR - 0.3;
/** Where the line runs onto the floor and off it again, in metres along its own way. */
export function acrossFloor({ x, z, heading }: Lane): [number, number] {
  const [sin, cos] = [Math.sin(heading), Math.cos(heading)];
  const along = x * sin + z * cos;
  const root = Math.sqrt(Math.max(0, along * along - x * x - z * z + EDGE * EDGE));
  return [-along - root, -along + root];
}

const SKY = 16;
/** How high the needles gather before they fall. */
const HANGS = 4.7;
const STAB = 0.075;
/** The height of their points, or null while there are none. They are in the floor exactly as long as the rules let them hurt, and a moment more. */
export function pointAt(t: number): number | null {
  if (t < 0.12 || t > FALLS + STAYS) return null;
  if (t < FALLS - STAB) return mix(SKY, HANGS, 1 - (1 - held((t - 0.12) / 0.42)) ** 3) + 0.35 * smooth(FALLS - 0.22, FALLS - STAB, t);
  if (t < FALLS) return (HANGS + 0.35) * (1 - ((t - FALLS + STAB) / STAB) ** 1.6);
  return t < FALLS + 0.2 ? 0 : SKY * ((t - FALLS - 0.2) / (STAYS - 0.2)) ** 2.2;
}

function seam(to: Brush, spot: Spot, t: number, [from, until]: readonly [number, number], seed: number): void {
  const off = 1 - smooth(FALLS + 0.12, FALLS + 0.4, t);
  if (off <= 0) return;
  const near = held(t / FALLS);
  /** It is sewn from where he stands to both ends at once. */
  const sewn = 0.8 + 30 * held(t / 0.28);
  const struck = t >= FALLS ? 1 - held((t - FALLS) / 0.18) : 0;
  const pieces = Math.ceil((until - from) / 0.62);
  const step = (until - from) / pieces;
  for (let i = 0; i < pieces; i++) {
    const a = from + i * step;
    const k = seed + i * 6;
    const there = smooth(0, 1.2, sewn - Math.abs(a)) * off;
    if (there <= 0) continue;
    const beat = pulse(near, 3, 0.03 * Math.abs(a)) * near;
    for (const side of [-1, 1]) {
      const wide = (0.02 + 0.03 * near * (0.6 + 0.8 * odd(k, side + 1)) + 0.012 * beat) * there;
      const rail = WIDE - 0.008 - Math.max(0.03, wide);
      to.floor(beside(spot, a, side * rail, 0.042), beside(spot, a + step * 0.5, side * (rail - 0.05 * odd(k, side + 3)), 0.042), beside(spot, Math.min(until, a + step * 1.04), side * rail, 0.042), wide, near > 0.65 && i % 4 === 0 ? hot : pick([ember, red], odd(k, 5)), 0.95 + 0.9 * near + 0.5 * beat, k + (side > 0 ? 1 : 0), 0.6);
    }
    // The cloth is dark where it is pierced: a broad stroke under every stitch.
    const way = i % 2 ? 1 : -1;
    const reach = WIDE - 0.13;
    to.floor(beside(spot, a, -way * reach * 0.8, 0.026), beside(spot, a + step * 0.5, way * 0.08, 0.026), beside(spot, a + step, way * reach * 0.8, 0.026), (0.05 + 0.07 * near) * there, pick([wine, blood, plum], odd(k, 6)), 0.8 + 0.3 * near, k + 2, 0.7);
    // Cross stitches: thread that stands out of the floor a little in a round bow, and is drawn tight with every beat.
    const high = (0.05 + 0.18 * near * (0.7 + 0.6 * odd(k, 7))) * (1 - 0.45 * beat);
    const [thread, bow] = [(0.016 + 0.024 * near * (0.6 + 0.8 * odd(k, 8))) * there, (u: number): V => beside(spot, a + step * (0.05 + 0.9 * u), way * reach * -Math.cos(Math.PI * u), 0.03 + high * Math.sin(Math.PI * u) ** 0.8)];
    const color = near > 0.5 ? pick([red, ember, crimson], odd(k, 9)) : crimson;
    const [first, middle, last] = [bow(0), bow(0.5), bow(1)];
    for (const [p, q, half] of [[first, middle, 0], [middle, last, 1]] as const) {
      const over = bow(0.25 + 0.5 * half);
      to.air(p, [2 * over[0] - (p[0] + q[0]) / 2, 2 * over[1] - (p[1] + q[1]) / 2, 2 * over[2] - (p[2] + q[2]) / 2], q, thread, color, 1 + 0.7 * near + 0.4 * beat, k + 3 + half, half ? 0.7 : 1.1);
    }
    // The blow runs through it as a line of the hottest paint.
    if (struck > 0) to.floor(beside(spot, a, 0.18 * (odd(k, 10) - 0.5), 0.052), beside(spot, a + step * 0.6, 0.3 * (odd(k, 11) - 0.5), 0.052), beside(spot, Math.min(until, a + step * 1.2), 0.18 * (odd(k, 12) - 0.5), 0.052), (0.05 + 0.06 * odd(k, 13)) * struck, i % 3 ? hot : white, 2.2, k + 5, 0.5);
  }
}

/** Whether a string here would stand between his eye and the puppet. */
function covers([x, , z]: V, eye: V, puppet: { x: number; z: number } | null): boolean {
  if (!puppet) return false;
  const [dx, dz] = [puppet.x - eye[0], puppet.z - eye[2]];
  const long = Math.hypot(dx, dz) || 1;
  const along = ((x - eye[0]) * dx + (z - eye[2]) * dz) / long;
  // At its distance this is as wide as its shoulders are.
  return along > 0 && along < long + 0.3 && Math.abs((x - eye[0]) * dz - (z - eye[2]) * dx) / long < 0.15 + (0.62 * along) / long;
}

function strings(to: Brush, spot: Spot, t: number, [from, until]: readonly [number, number], eye: V, puppet: { x: number; z: number } | null, seed: number): void {
  const tip = pointAt(t);
  if (tip === null) return;
  const since = t - FALLS;
  const count = Math.floor((until - from) / 0.32);
  const poised = since < -STAB;
  for (let i = 0; i < count; i++) {
    const k = seed + i;
    const ahead = from + ((i + 0.5 + 0.9 * (odd(k) - 0.5)) / count) * (until - from);
    // They stand all over the width that hurts, not on one line.
    const left = [-0.38, 0.14, 0.38, -0.14][i % 4]! + 0.1 * (odd(k, 1) - 0.5);
    const foot = beside(spot, ahead, left, 0);
    // One right before the lens would be a bar across the picture.
    const clear = Math.hypot(foot[0] - eye[0], foot[2] - eye[2]);
    if (clear < 0.9) continue;
    const thick = 0.55 + 0.95 * odd(k, 7) ** 2;
    const own = tip + (poised ? 1.1 * odd(k, 2) + 0.05 * Math.sin(t * (24 + 30 * held(t / FALLS)) + k * 1.7) : since > 0.2 ? 1.5 * odd(k, 2) * held(tip) : tip * 0.25 * odd(k, 2));
    // In the floor they sing like wires, wildest at first.
    const sings = since >= 0 ? (0.05 + 0.1 * odd(k, 8)) * Math.exp(-since * 10) : 0;
    const wave = sings * Math.sin(since * 105 + k * 2.1);
    const [cos, sin] = [Math.cos(spot.heading), Math.sin(spot.heading)];
    const at = (y: number, off: number): V => [foot[0] + cos * off, y, foot[2] - sin * off];
    const glow = poised ? 0.45 + 0.4 * held(t / FALLS) : 1.3 * Math.exp(-Math.max(0, since) * 4) + 0.35;
    const [thread, wide] = [i % 3 ? crimson : wine, (poised ? 0.008 : 0.012) * thick];
    if (!covers(foot, eye, puppet) || own > 4.4) {
      const top = own + (poised ? 4.5 + 4 * odd(k, 3) : 12);
      const knot = own + (poised ? 2.2 : 2.7);
      to.longs.add(at(own + 0.7, wave * 0.5), at(own + 1.6, wave * 3.4), at(knot, 0), wide, null, thread, glow, k, 1, 1);
      to.longs.add(at(knot, 0), at((knot + top) / 2, -wave * 4.4), at(top, wave), wide, null, thread, glow * 0.85, k + 0.5, 1, 0.8);
    }
    if (covers(foot, eye, puppet) && own > 0.9 && own < 4.4) continue;
    // The needle: slim steel that runs to a point, its eye an open loop with the thread through it; red-hot while it is new in the floor.
    const fresh = since >= 0 ? 1 - held(since / 0.22) : 0;
    const [steely, sway] = [(poised ? 0.02 : 0.026) * (0.8 + 0.4 * thick), wave * 0.5];
    const metal = fresh > 0.4 ? (i % 2 ? hot : ember) : silver;
    to.air(at(own + 0.6, sway), at(own + 0.3, sway * 0.6), at(own - 0.03, 0), steely, metal, poised ? 1 : 1.1 + 0.8 * fresh, k + 300, 0.1);
    if (clear < 12) for (const side of [-1, 1]) to.hair(at(own + 0.58, sway), at(own + 0.7, sway + side * 0.042 * (0.8 + 0.4 * thick)), at(own + 0.79, sway), 0.0085 * (0.8 + 0.4 * thick), fresh > 0.4 ? hot : silver, poised ? 0.9 : 1.1, k + 450 + (side > 0 ? 0.5 : 0));
    if (since < 0) {
      if (!poised) to.ribbon(at(own + 0.4, 0), at(own + 1.4, 0), at(own + 2.4 + 1.4 * odd(k, 9), 0), 0.03 * thick, i % 2 ? ember : hot, 1.8, k + 600, 0.3);
      continue;
    }
    // The blow runs up the string as light.
    const runs = since / 0.16;
    if (runs < 1 && !covers(foot, eye, puppet)) to.ribbon(at(0.8 + 7 * runs, 0), at(1.5 + 7.6 * runs, wave), at(2.2 + 8.6 * runs, 0), 0.03 * thick * (1 - runs), i % 2 ? hot : white, 2, k + 600, 0.4);
    // It lights the floor where it stands: a star of short strokes about each foot, which goes out.
    const star = 1 - held(since / 0.32);
    if (star > 0) for (const ray of clear < 9 ? [0, 1, 2] : [0]) {
      const a = ((ray + 0.8 * odd(k, 15 + ray)) / 3) * Math.PI * 2;
      const [out, off] = [Math.cos(a) * (0.12 + 0.2 * odd(k, 18 + ray)), Math.max(-WIDE + 0.05 - left, Math.min(WIDE - 0.05 - left, Math.sin(a) * (0.12 + 0.2 * odd(k, 18 + ray))))];
      to.floor(beside(spot, ahead + out * 0.2, left + off * 0.2, 0.056), beside(spot, ahead + out * 0.7, left + off * 0.7, 0.056), beside(spot, ahead + out * 1.6, left + off, 0.056), (0.03 + 0.03 * odd(k, 21 + ray)) * star, ray ? hot : white, 2.2 * star + 0.4, k + 1400 + ray * 100, 0.3);
    }
    // The floor jumps up, and falls back in splinters.
    const up = since / 0.3;
    if (up < 1) for (const side of [-1, 1]) {
      const reach = Math.max(-WIDE + 0.03, Math.min(WIDE - 0.03, left + side * (0.05 + 0.24 * up) * (0.6 + 0.8 * odd(k, 4))));
      const high = (0.1 + 0.5 * odd(k, 5)) * Math.sin(Math.PI * Math.min(1, up * 0.8 + 0.12));
      to.air(beside(spot, ahead, left, 0.04), beside(spot, ahead + 0.05, mix(left, reach, 0.35), high * 1.1), beside(spot, ahead + 0.14 * side, reach, high * (1 - 0.7 * up)), (0.028 + 0.028 * odd(k, 10)) * (1 - up), pick([hot, ember, red, crimson], odd(k, 6)), 2 - 0.8 * up, k + 900 + (side > 0 ? 1 : 0), 0.35);
    }
    if (i % 2) {
      const chip = flung(1.3 + 1.4 * odd(k, 11), since, 14);
      const p = beside(spot, ahead + 0.7 * chip.goes * (odd(k, 12) - 0.5), Math.max(-WIDE + 0.08, Math.min(WIDE - 0.08, left + 0.6 * chip.goes * (odd(k, 13) - 0.5))), 0.035 + chip.y);
      const spin = odd(k, 14) * 6 + chip.goes * 14;
      const size = 0.04 + 0.08 * odd(k, 24);
      to.chip(p, [Math.cos(spin) * size, chip.lies ? 0 : 0.6 * size * Math.sin(spin), Math.sin(spin) * size], 0.028 * (1 - smooth(STAYS - 0.15, STAYS - 0.01, since)), odd(k, 25) < 0.5 ? ash : bark, k + 1200);
    }
  }
}

/** `puppet` is where the Marionette stands: nothing thin and red may hang before it. */
export function needles(to: Brush, lane: Lane, eye: V, seed: number, puppet: { x: number; z: number } | null = null): void {
  const across = acrossFloor(lane);
  seam(to, lane, lane.t, across, seed);
  strings(to, lane, lane.t, across, eye, puppet, seed + 1500);
}
