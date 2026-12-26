import type { V3 } from "../../../src/arena/banisher";
import { SPELLS } from "../../../src/arena/cards";
import { lerp, smooth } from "../creatures/rig";
import { type Body, chance, chestOf, drawn, END, flow, sizeFor, type Stroke } from "./embrace-pose";

/**
 * Whoever the arms belong to: a bowed head, shoulders and a mantle of light behind the one that is held, as on the card.
 * Nothing but strokes with the night between them. It comes up with the arms, bends over the hug, looks up after the star and goes with it.
 */

const { bursts } = SPELLS.embrace;
/** Down one side from the crown over the head and the shoulder to the floor: across, and up from the shoulders, in arm units. */
const EDGE = [[0, 0.83], [0.17, 0.8], [0.3, 0.66], [0.335, 0.47], [0.3, 0.28], [0.34, 0.13], [0.48, 0.03], [0.63, -0.1], [0.74, -0.33], [0.8, -0.65], [0.82, -1], [0.78, -1.4]] as const;
/** From the edge inwards: what its strokes are painted in, and how broad they are. */
const LANES = [[0.36, 0.022], [0.52, 0.027], [0.8, 0.02], [0.42, 0.025], [0.2, 0.024]] as const;
const COUNT = { edge: 7, lick: 8, hair: 11, neck: 3, back: 13, inner: 5 } as const;
export const MOST_KEEPER = 2 * (COUNT.edge * LANES.length + COUNT.lick + COUNT.hair + COUNT.neck + COUNT.back + COUNT.inner);
const NECK = 0.14;

export const shoulderOf = (body: Body): number => chestOf(body) + 0.8 * sizeFor(body);
/** How far its head is bowed, in radians. */
export const bowAt = (t: number): number => flow([[0.1, 0.35], [0.36, 0.02], [0.62, 0.68], [0.92, 0.58], [1.16, 0.85], [bursts, 0.75], [1.5, 0], [1.75, -0.12]], t);

/** Along the edge, 0 at the crown and 1 at the floor. */
function edge(v: number, out: [number, number]): void {
  const at = Math.max(0, Math.min(0.9999, v)) * (EDGE.length - 1);
  const i = Math.floor(at);
  const k = at - i;
  out[0] = lerp(EDGE[i]![0], EDGE[i + 1]![0], k);
  out[1] = lerp(EDGE[i]![1], EDGE[i + 1]![1], k);
}

const points = new Float32Array(12);
const a: [number, number] = [0, 0];
const b: [number, number] = [0, 0];

/** `star` is where the light is that its strokes follow once they are free. */
export function drawKeeper(t: number, body: Body, star: V3, stroke: Stroke): void {
  if (t < 0.08 || t >= END) return;
  const s = sizeFor(body);
  const tall = shoulderOf(body) / s;
  const back = -(body.radius + 0.34 * s);
  const bow = bowAt(t);
  const [cos, sin] = [Math.cos(bow), Math.sin(bow)];
  const lean = flow([[0.1, 0], [0.36, -0.03], [0.62, 0.17], [0.92, 0.14], [1.16, 0.2], [1.45, 0.05], [1.75, 0]], t);
  const wide = flow([[0.1, 0.8], [0.36, 1.1], [0.62, 0.95], [0.92, 0.99], [1.16, 0.92], [1.5, 1.08], [END, 1.12]], t);
  const under = -(tall + 0.85) * (1 - flow([[0.08, 0], [0.38, 1.02], [0.52, 1]], t));

  /** Puts one stroke down, given how to find a place on it: across, up from the shoulders and forward, in arm units. */
  const lay = (side: number, seed: number, broad: number, heat: number, spot: (k: number, out: [number, number]) => number): void => {
    let [low, top] = [Infinity, -Infinity];
    // Each of its strokes comes loose for itself, those by the floor first, and is drawn up after the star.
    spot(0.5, a);
    const loose = Math.max(0, (t - 1.4 - 0.2 * Math.max(0, Math.min(1, (a[1] + tall) / (tall + 0.7))) - 0.1 * chance(seed, 71)) / 0.36);
    if (loose >= 1) return;
    const [free, turn] = [loose * loose, loose * (chance(seed, 72) - 0.5) * 1.6];
    for (let j = 0; j < 4; j++) {
      let z = spot(j / 3, a);
      let [x, y] = a;
      // Its sides come round towards the one it holds.
      z += 0.28 * x * x;
      // The head bows about the neck, and lies a little to one side.
      const k = smooth(NECK - 0.06, NECK + 0.12, y);
      const [dy, dz] = [y - NECK, z];
      y += k * (dy * cos - dz * sin - dy);
      z += k * (dz * cos + dy * sin - dz);
      x *= side;
      y -= (0.3 * k + 0.05) * x;
      x += 0.3 * dy * k;
      z += lean * (y + tall) * 0.55;
      y -= lean * 0.25 * Math.max(0, y + 1);
      x = x * wide * (1 - 0.35 * free) + Math.sin(turn + j * 0.5) * free * 0.22;
      y += under + free * 0.3;
      const up = (y + tall) * s;
      low = Math.min(low, up);
      top = Math.max(top, up);
      points[j * 3] = x * s;
      points[j * 3 + 1] = Math.max(0.03, up);
      points[j * 3 + 2] = back + z * s;
    }
    drawn(points, star, 1.5 * s * free);
    const size = smooth(-0.02 * s, 0.16 * s, (low + top) / 2) * (1 - free) * smooth(0.1, 0.3, t);
    if (size > 0.05) stroke(points, broad * s * size, heat, false);
  };

  for (const side of [1, -1]) {
    const salt = side > 0 ? 0 : 500;
    // The mantle of light: it runs down from the crown like hair, for as long as it is there.
    LANES.forEach(([heat, broad], lane) => {
      for (let i = 0; i < COUNT.edge; i++) {
        const seed = salt + lane * 20 + i;
        const v0 = ((i + 0.5 * (lane % 2) + 0.3 * chance(seed, 73)) / COUNT.edge + t * 0.16) % 1;
        const long = 0.15 + 0.05 * chance(seed, 74);
        // Where it runs out at the floor it grows thin, as it does at the crown where it begins.
        const ends = smooth(-0.04, 0.05, v0) * (1 - smooth(0.9, 1, v0));
        lay(side, seed, broad * (0.8 + 0.5 * chance(seed, 75)) * ends, heat + 0.18 * (chance(seed, 76) - 0.5), (k, out) => {
          const v = v0 + (k - 0.5) * long;
          edge(v + 0.03, b);
          edge(v - 0.03, out);
          const [dx, dy] = [b[0] - out[0], b[1] - out[1]];
          const far = Math.hypot(dx, dy) || 1;
          const inwards = 0.05 * lane + 0.012 * Math.sin(v * 21 + t * 4 + lane);
          out[0] = Math.max(0, (out[0] + b[0]) / 2 + (dy / far) * inwards);
          out[1] = (out[1] + b[1]) / 2 - (dx / far) * inwards;
          return 0.045 * lane + 0.1 * smooth(0.6, 1, v);
        });
      }
    });
    // Tongues of it lick off into the night.
    for (let i = 0; i < COUNT.lick; i++) {
      const seed = salt + 200 + i;
      const run = (t * 0.9 + chance(seed, 77)) % 1;
      const v0 = 0.24 + (0.66 * (i + 0.5)) / COUNT.lick;
      lay(side, seed, 0.019 * Math.sin(run * Math.PI), i % 4 === 1 ? -1 : i % 4 === 3 ? 0.24 : 0.36 + 0.14 * chance(seed, 78), (k, out) => {
        edge(v0 + (k * 0.8 - 0.3) * 0.17, out);
        const off = 0.03 + 0.05 * run + k * k * (0.07 + 0.12 * run);
        out[0] += off;
        out[1] += off * 0.3;
        return -0.03;
      });
    }
    // Dark hair over the bowed crown.
    for (let i = 0; i < COUNT.hair; i++) {
      const seed = salt + 300 + i;
      const share = (i + 0.5) / COUNT.hair;
      lay(side, seed, 0.031, [0.1, 0.2, 0.05, 0.27, 0.12, 0.3, 0.08, 0.22, 0.15, 0.33, 0.2][i]!, (k, out) => {
        // From the parting, a little to one side, over the brow and down past the cheek.
        const down = 0.05 + k * (2.3 - 0.75 * share);
        const r = 0.035 + 0.225 * share;
        out[0] = Math.sin(down) * r + 0.014 * Math.sin(k * 5 + seed) - 0.03 * (1 - k) * side;
        out[1] = 0.4 + (0.31 + 0.02 * share) * Math.cos(down) - 0.04 * share;
        return 0.26 - 0.16 * share;
      });
    }
    for (let i = 0; i < COUNT.neck; i++) lay(side, salt + 340 + i, 0.034, [0.1, 0.24, 0.38][i]!, (k, out) => {
      out[0] = 0.03 + 0.065 * i + 0.09 * k * k * (1 + i);
      out[1] = 0.32 - 0.38 * k;
      return 0.1;
    });
    // Its back and shoulders: a few long strokes from the neck outwards and down, gold on top, night colours below.
    for (let i = 0; i < COUNT.back; i++) {
      const seed = salt + 400 + i;
      const share = i / (COUNT.back - 1);
      lay(side, seed, 0.03 + 0.014 * chance(seed, 79), i === 0 ? 0.6 : i === 1 ? 0.4 : i === 6 ? 0.34 : i % 4 === 3 ? -2 : i % 4 === 1 ? -1 : 0.13 + 0.14 * chance(seed, 80), (k, out) => {
        const far = k * (1.1 - 0.5 * chance(seed, 83)) + 0.3 * chance(seed, 84) * share;
        out[0] = -0.07 + 0.6 * far - 0.16 * share * far;
        out[1] = 0.06 - 0.42 * share + 0.07 * (chance(seed, 85) - 0.5) - far * far * (0.16 + 0.5 * share) + 0.01 * Math.sin(t * 3 + i);
        return 0.16 + 0.05 * Math.sin(k * 3);
      });
    }
    // The upper arms, down to where the arms come out of the pool.
    for (let i = 0; i < COUNT.inner; i++) {
      const seed = salt + 450 + i;
      const v = 0.3 + 0.34 * chance(seed, 81);
      lay(side, seed, 0.024, [0.16, 0.38, -2, 0.22, -1][i]!, (k, out) => {
        out[0] = 0.4 + 0.055 * i + 0.05 * Math.sin((k + v) * 3);
        out[1] = -0.2 - v - k * 0.42;
        return 0.2;
      });
    }
  }
}
