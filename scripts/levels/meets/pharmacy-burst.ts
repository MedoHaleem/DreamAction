import * as THREE from "three";
import { CALL } from "../../../src/levels/meets/pharmacy";
import { ROUND } from "../../../src/levels/places/pharmacy-rules";
import { hex } from "../../../src/ui/campaign/town/mesh";
import { DUST, LIGHT, odd, PAINTS as P, type Strokes, TAU, type V } from "../../arena/midnight/scene-strokes";
import type { Kit } from "../things";
import { blows, held, mix, smooth } from "./camera";
import { BELL, FISTS, LIES } from "./pharmacy-cameras";
import { ALL_DRAWERS } from "./pharmacy-hall";
import { bell, button, slip, stroke } from "./pharmacy-models";

/** What is struck, torn and thrown in the scene: the bell, the slip with his name, the boxes of the pile, embers and dust. */

const DESK = 180.75;
const flat = (x: number, z: number, a: number, r: number, y: number): V => [x + Math.sin(a) * r, y, z + Math.cos(a) * r];

// ---------- The pile in the counter ----------

/** Its boxes shiver, fly apart, and are pressed into the fist with everything else. */
export function boxAt(t: number, i: number, rest: { x: number; y: number; z: number }, at: THREE.Matrix4): boolean {
  const since = t - CALL.bursts;
  if (since < 0) {
    const shiver = 0.012 * blows(t, [[CALL.rings[1], 1], [CALL.struck, 1.6]], 2.4) + 0.016 * smooth(CALL.struck, CALL.bursts, t);
    at.compose(new THREE.Vector3(rest.x + shiver * Math.sin(t * 70 + i), rest.y + shiver * Math.abs(Math.sin(t * 47 + i * 2)), rest.z), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, 0.1 * (odd(i, 7) - 0.5), 0)), new THREE.Vector3(0.465, 0.465, 0.465));
    return true;
  }
  const k = since / (CALL.clench - CALL.bursts);
  if (k >= 1) return false;
  const [r0, a0] = [Math.hypot(rest.x, rest.z - ROUND.z), Math.atan2(rest.x, rest.z - ROUND.z)];
  const [out, back] = [1 - (1 - Math.min(1, k * 2.2)) ** 3, smooth(0.35, 1, k) ** 1.5];
  const r = mix(mix(r0, 2.6 + 4 * odd(i, 52), out), 0.4, back);
  const y = mix(mix(rest.y, 0.9 + 3.4 * odd(i, 53), out), 1.2 + 1.6 * odd(i, 54), back);
  const a = a0 + (1.6 + 1.2 * odd(i, 55)) * k + 2.6 * k ** 3;
  const size = 0.465 * (1 - 0.35 * back);
  at.compose(
    new THREE.Vector3(Math.sin(a) * r, y, mix(ROUND.z, DESK, back) + Math.cos(a) * r), new THREE.Quaternion().setFromEuler(new THREE.Euler(since * (3 + 5 * odd(i, 57)), since * 5, since * (odd(i, 58) - 0.5) * 9)), new THREE.Vector3(size, size, size),
  );
  return true;
}

// ---------- The bell, and the slip with her name ----------

/** How the slip comes down: rocking from side to side, as paper does. */
function sinks(t: number): { at: V; turn: readonly [number, number, number] } {
  const k = held((t - CALL.still + 0.5) / (CALL.lies - CALL.still + 0.5));
  const rocks = (1 - k) ** 0.6 * Math.sin(k * 15);
  const high = 7.4 * (1 - k) ** 1.15;
  const rests = smooth(0.9, 1, k);
  return { at: [LIES[0] + 0.55 * rocks, LIES[1] + high + 0.12 * Math.abs(rocks), LIES[2] + 0.25 * (1 - k)], turn: [-Math.PI / 2 + (0.5 * rocks + 0.75) * (1 - rests), 0.14 - 1.5 * (1 - smooth(0.6, 0.98, k)), 0.8 * rocks * (1 - rests)] };
}
export interface Things {
  show(t: number): void;
  hide(): void;
}
export function createProps(kit: Kit): Things {
  const [brass, knob, name, struck] = [kit.thing(bell()), kit.thing(button()), kit.thing(slip(36, false)), kit.thing(stroke(37))];
  const all = [brass, knob, name, struck];
  const [at, spin, turn, place, scale] = [new THREE.Matrix4(), new THREE.Quaternion(), new THREE.Euler(), new THREE.Vector3(), new THREE.Vector3()];
  return {
    show(t) {
      for (const one of all) one.clear();
      if (t < CALL.back) {
        const flatter = t >= CALL.slams ? 0.36 : 1;
        // It is struck, and nobody is there: the button goes down, and the bell trembles.
        const rings = blows(t, CALL.rings.map((when) => [when, 1] as const), 3.4);
        const pressed = Math.max(...CALL.rings.map((when) => smooth(when - 0.09, when, t) * (1 - smooth(when + 0.06, when + 0.24, t))));
        const shakes = 0.05 * rings * Math.sin(t * 74);
        brass.put(at.compose(place.set(...BELL), spin.setFromEuler(turn.set(shakes, 0, shakes * 0.7 + (flatter < 1 ? 0.12 : 0))), scale.set(flatter < 1 ? 1.25 : 1, flatter, flatter < 1 ? 1.25 : 1)));
        if (flatter === 1) knob.at(BELL[0], BELL[1] + 0.2 - 0.035 * pressed, BELL[2]);
      }
      if (t > CALL.still - 0.1 && t < CALL.bursts + 0.04) {
        const { at: [x, y, z], turn: [a, b, c] } = sinks(t);
        // Seen from the wall of the hall it has to be larger.
        const size = t < CALL.slip ? 1.5 : 0.8;
        // And it turns its face to that wall while it comes down.
        const [tips, faces] = t < CALL.slip ? [0.5 * c, -2.33 + 0.5 * c] : [a, b];
        at.compose(place.set(x, y, z), spin.setFromEuler(turn.set(tips, faces, c, "YXZ")), scale.setScalar(size));
        name.put(at);
        const drawn = held((t - CALL.struck) / 0.13);
        if (drawn > 0) struck.put(at.multiply(new THREE.Matrix4().compose(place.set(-0.46, -0.1, 0.09), spin.setFromEuler(turn.set(0, 0, 0.24)), scale.set(0.95 * drawn, 1, 1))));
      }
      for (const one of all) one.show();
    },
    hide() {
      for (const one of all) {
        one.clear();
        one.show();
      }
    },
  };
}

// ---------- Strokes ----------

const MINT = hex("#c9f7e2");
const PALE = hex("#f4fff6");

/** Rings of sound over the counter. When he strikes it, what lies on the floor shows how the ring goes out. */
function sound(to: Strokes, t: number): void {
  for (const [n, when] of CALL.rings.entries()) {
    const since = t - when;
    if (since < 0 || since > 1) continue;
    for (let ring = 0; ring < 4; ring++) {
      const own = since - ring * 0.11;
      if (own <= 0) continue;
      const r = 0.24 + 1.7 * (1 - Math.exp(-own * 2.6));
      const fades = Math.exp(-own * 3.4) * (1 - smooth(0.7, 1, since));
      const count = 14 + ring * 2;
      for (let i = 0; i < count; i++) {
        const [a, half] = [((i + 0.4 * odd(i, ring + 61)) / count) * TAU + ring, (2.7 / count) * (0.7 + 0.4 * odd(i, 62 + ring))];
        const y = BELL[1] + 0.1 + 0.05 * ring + own * 0.16;
        to.add(flat(BELL[0], BELL[2], a - half, r, y), flat(BELL[0], BELL[2], a, r * 1.04, y), flat(BELL[0], BELL[2], a + half, r, y), 0.03 * fades * (0.7 + 0.6 * odd(i, 63)), i % 3 ? MINT : PALE, 1.3 + fades, i + ring * 20 + n * 90, LIGHT, 0.7);
      }
    }
  }
}
/** Under his fist the bell bursts into splinters of light. */
function splinters(to: Strokes, t: number): void {
  const since = t - CALL.slams;
  if (since < 0 || since > 0.55) return;
  for (let i = 0; i < 64; i++) {
    const [a, tip] = [odd(i, 111) * TAU, 0.02 + 0.75 * odd(i, 112) ** 1.6];
    const far = 0.35 + (1.2 + 3.6 * odd(i, 113)) * (1 - Math.exp(-since * 9));
    const at = (r: number): V => [BELL[0] + Math.sin(a) * Math.cos(tip) * r, BELL[1] + 0.12 + Math.sin(tip) * r - 2.6 * since * since, BELL[2] + Math.cos(a) * Math.cos(tip) * r];
    const long = 0.16 + 1.3 * Math.exp(-since * 11);
    to.add(at(Math.max(0.2, far - long)), at(Math.max(0.25, far - long / 2)), at(far), (0.03 + 0.05 * odd(i, 114)) * (1 - since / 0.55), [P.pale, P.gold, P.hot, P.ember][i % 4]!, 2 - since * 2, i + 700, LIGHT, 0.4);
  }
}
/** Where he stands lies the last warm light: rings of gold on the dark floor. */
function pool(to: Strokes, t: number, clock: number): void {
  const much = smooth(CALL.lamps[1], CALL.lamps[1] + 0.4, t) * (1 - smooth(CALL.bursts - 0.03, CALL.bursts + 0.06, t));
  if (much <= 0) return;
  const above = t >= CALL.above && t < CALL.face;
  for (let ring = 0; ring < 5; ring++) {
    const [r, count] = [0.62 + 0.42 * ring, 9 + 4 * ring];
    for (let i = 0; i < count; i++) {
      const seed = ring * 30 + i;
      const a = ((i + 0.3 * odd(seed, 1)) / count) * TAU + clock * (ring % 2 ? 0.16 : -0.12);
      const half = (2.6 / count) * (0.75 + 0.35 * odd(seed, 2)) * (t >= CALL.slip ? 1.3 : 1);
      const wide = [0.1, 0.085, 0.07, 0.055, 0.04][ring]! * (above ? 1.3 : t >= CALL.slip && t < CALL.bursts ? 0.32 : 0.8) * much;
      to.add(flat(0, 176.46, a - half, r, 0.03), flat(0, 176.46, a, r * (1 + half * half * 0.5), 0.03), flat(0, 176.46, a + half, r, 0.03), wide * (0.7 + 0.5 * odd(seed, 3)), ring < 2 ? P.gold : P.honey, (above ? 1.1 : 0.8) - 0.1 * ring + 0.12 * Math.sin(clock * 4 + seed), seed, LIGHT, 0.75, true);
    }
  }
}
/** The one that falls has a light of its own: it is the only thing that moves. */
function fallen(to: Strokes, t: number): void {
  const much = smooth(CALL.still, CALL.still + 0.12, t) * (t < CALL.slip ? 1 : 0);
  if (much <= 0) return;
  const [x, y, z] = sinks(t).at;
  for (let i = 0; i < 34; i++) {
    const a = (i / 34) * TAU + 0.3 * odd(i, 121);
    const [near, far] = [0.7 + 0.1 * odd(i, 122), 0.95 + 0.5 * odd(i, 123) + 0.12 * Math.sin(t * 9 + i)];
    // They stand upright round it, turned to the lens.
    const at = (r: number): V => [x + Math.sin(a) * r * 0.68, y + Math.cos(a) * r * 0.85, z - Math.sin(a) * r * 0.73];
    to.add(at(near), at((near + far) / 2), at(far), 0.05 * much * (0.6 + 0.8 * odd(i, 124)), i % 4 ? P.gold : P.pale, 1.35, i + 820, LIGHT, 0.5);
  }
  // Where it has been.
  for (let i = 1; i < 12; i++) {
    const [p, q, r] = [i, i + 0.45, i + 0.9].map((n) => sinks(t - n * 0.045).at) as [V, V, V];
    to.add(p, q, r, 0.06 * much * (1 - i / 12), P.gold, 1.2, i + 850, LIGHT, 0.5);
  }
}
/** Light leaps out of every drawer in the instant in which it opens. */
function drawers(to: Strokes, t: number): void {
  if (t < CALL.drawers[0] || t >= CALL.above) return;
  for (const [i, { at: [x, y, z], opens }] of ALL_DRAWERS.entries()) {
    const since = t - opens;
    if (since <= 0 || since > 0.42) continue;
    const [dx, dz] = [-x / ROUND.r, (ROUND.z - z) / ROUND.r];
    const k = 1 - Math.exp(-since * 11);
    const fades = 1 - since / 0.42;
    for (let n = 0; n < 2; n++) {
      const [far, aside, up] = [(1.1 + 1.6 * odd(i, 131 + n)) * k, (odd(i, 133 + n) - 0.5) * 1.3, 0.25 + 1.1 * odd(i, 135 + n)];
      const at = (f: number): V => [x + dx * (0.45 + far * f) + dz * aside * f * k, y + up * f * f * k, z + dz * (0.45 + far * f) - dx * aside * f * k];
      to.add(at(0.1 + 0.5 * k), at(0.4 + 0.35 * k), at(1), (0.05 + 0.07 * odd(i, 137)) * fades, [P.pale, P.gold, MINT][(i + n) % 3]!, 1.2 + fades, i * 2 + n, LIGHT, 0.45);
    }
  }
}
/** The fist opens: red light breaks out of the counter and throws all of it apart. */
function burst(to: Strokes, t: number): void {
  const since = t - CALL.clench;
  if (since < 0 || t >= CALL.back) return;
  const fresh = Math.exp(-since * 3);
  if (since < 0.9) for (let i = 0; i < 90; i++) {
    const [a, tip] = [odd(i, 71) * TAU, 0.12 + 1.25 * odd(i, 72)];
    const far = (1 - Math.exp(-since * (4 + 3 * odd(i, 73)))) * (6 + 6 * odd(i, 74));
    const at = (r: number): V => [Math.sin(a) * Math.cos(tip) * r, 1.4 + Math.sin(tip) * r, ROUND.z + Math.cos(a) * Math.cos(tip) * r];
    const long = 1.8 * fresh + 0.3;
    to.add(at(Math.max(0.6, far - long)), at(Math.max(0.8, far - long / 2)), at(far + 0.8), (0.05 + 0.08 * odd(i, 75)) * (1 - since / 0.9), [P.ember, P.hot, P.crimson, P.pale][i % 4]!, 1.5 + fresh, i + 400, LIGHT, 0.5);
  }
  // It stands in a fire that goes round with it, as long as it is not whole, and smoulders afterwards.
  const works = mix(1, 0.3, smooth(CALL.stacks[3], CALL.faces, t));
  for (let i = 0; i < 96; i++) {
    const per = 0.5 + 0.5 * odd(i, 81);
    const run = since / per + odd(i, 82);
    const [n, k] = [Math.floor(run), run - Math.floor(run)];
    const seed = i * 13 + n * 7;
    const r = mix(3.2 + 1.2 * odd(seed, 83), 1.5, k);
    const a = odd(seed, 84) * TAU + 2.4 * k + since * 1.5;
    const y = 1.2 + (1 + 4.4 * odd(seed, 85)) * k;
    const at = (d: number): V => [Math.sin(a + d) * r, y + d * 1.1, DESK + Math.cos(a + d) * r];
    // None of them before his face, once he has one.
    if (t > CALL.stacks[0] && at(0)[2] < 181.4) continue;
    const size = Math.sin(Math.PI * k) * works * smooth(0, 0.2, since);
    to.add(at(-0.2), at(0), at(0.2), (0.05 + 0.07 * odd(seed, 86)) * size, [P.ember, P.crimson, P.hot, P.blood][i % 4]!, 1.25, seed, LIGHT, 0.4);
  }
}
/** Blows on the floor: when, how hard, where, how far out the ring begins, and how far it goes. */
const FALLS: readonly { when: number; much: number; x: number; z: number; from: number; goes: number }[] = [
  { when: CALL.clench, much: 1, x: 0, z: ROUND.z, from: 3, goes: 9.5 }, { when: CALL.slams, much: 1, x: 0, z: ROUND.z, from: 3, goes: 9.5 },
  ...FISTS.map(([x, , z], i) => ({ when: CALL.fists[i]!, much: 1, x, z, from: 0.75, goes: 3.2 })), { when: CALL.lands, much: 0.8, x: 0, z: 188.9, from: 0.8, goes: 9.5 },
];
/** Dust in his dark, where nothing lights it. */
const SMOKE = ["#4a4456", "#3a3448", "#5f4a50", "#364456"].map(hex);
/** Each blow runs over the floor as a ring, and dust gets up behind it. */
function dust(to: Strokes, t: number): void {
  for (const [n, { when, much, x, z, from, goes }] of FALLS.entries()) {
    const since = t - when;
    if (since < 0 || since > 1) continue;
    const y0 = 0.05;
    const small = goes < 5;
    const r = from + goes * (1 - Math.exp(-since * 3.4));
    const shine = much * Math.exp(-since * 4);
    for (let i = 0; i < 40; i++) {
      const a = ((i + 0.4 * odd(i, 91)) / 40) * TAU;
      const at = (d: number): V => flat(x, z, a + d, Math.min(13, r * (0.95 + 0.1 * odd(i, 92))), y0);
      to.add(at(-0.09), at(0), at(0.09), (small ? 0.1 : 0.2) * shine * (0.6 + 0.8 * odd(i, 93)), i % 3 ? P.ember : P.pale, 1.1 + shine, i + n * 50 + 600, LIGHT, 0.7, true);
    }
    for (let i = 0; i < 70; i++) {
      const a = ((i + odd(i, 94)) / 70) * TAU;
      const far = from + (0.8 + 4.4 * odd(i, 95)) * (small ? 0.4 : 1) * (1 - Math.exp(-since * 3));
      const up = 0.08 + (0.12 + 0.7 * odd(i, 96) ** 2) * (small ? 0.6 : when === CALL.lands ? 2.6 : 1) * (1 - Math.exp(-since * 4));
      const thin = when === CALL.lands ? 1 - smooth(0.2, 0.6, since) : 1 - smooth(0.45, 1, since);
      const at = (d: number, h: number): V => flat(x, z, a + d, Math.min(12.8, far + d), up + h);
      // None across him, nor before the lens that looks at him from behind.
      const [, , dz] = at(0, 0);
      if (dz < (small ? 175.2 : 177.4)) continue;
      to.add(at(-0.16, -0.05), at(0, 0.06), at(0.17, 0), (when === CALL.lands ? 3 : 1) * (0.05 + 0.06 * odd(i, 97)) * thin * much * smooth(0, 0.06, since), SMOKE[i % 4]!, 0, i + n * 80, DUST, 0.8);
    }
  }
}
/** What shakes loose from the glass and the cornice when he strikes: it comes down in lines, a little later. */
function crumbs(to: Strokes, t: number): void {
  for (const [n, [when, much]] of ([[CALL.slams, 1], [CALL.fists[1], 0.6], [CALL.lands, 0.8]] as const).entries()) {
    const since = t - when;
    if (since < 0 || since > 1.3) continue;
    for (let i = 0; i < 70 * much; i++) {
      const own = since - 0.03 - 0.3 * odd(i, 141 + n);
      if (own <= 0) continue;
      const [a, r] = [odd(i, 144 + n) * TAU, 4 + 8.4 * Math.sqrt(odd(i, 147 + n))];
      const [x, z, top] = [Math.sin(a) * r, ROUND.z + Math.cos(a) * r, 12.4 - 0.42 * r];
      const y = top - 1.5 * own - 6 * own * own;
      if (y < 0.1 || z < 178) continue;
      const long = 0.1 + 0.5 * own;
      to.add([x, y + long, z], [x + 0.02, y + long / 2, z], [x, y, z], (0.02 + 0.035 * odd(i, 150)) * (1 - since / 1.3), [P.rose, P.haze, P.ember][i % 3]!, 0.5, i + n * 90 + 900, DUST, 0.5);
    }
  }
}
export function layBurst(to: Strokes, t: number, clock: number): void {
  sound(to, t);
  splinters(to, t);
  pool(to, t, clock);
  drawers(to, t);
  fallen(to, t);
  burst(to, t);
  dust(to, t);
  crumbs(to, t);
}
