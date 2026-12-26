import * as THREE from "three";
import type { V3 } from "../../../src/arena/banisher";
import { blend, hex, PaintMesh, type Look, type Rgb, scale, type Vec3 } from "../../../src/ui/campaign/town/mesh";
import { createHerd } from "../../arena/creatures/herd";
import { type Bone, type Creature, facet, type Moment, type Part } from "../../arena/creatures/rig";
import type { Kit } from "../things";

/** The Cistern's water. Each piece of it is one skin over many rounds, and every round can be put anywhere: so it bends, swells and runs without gaps. */

export const [EMBER, HOT, WATER, DEEP, FOAM, RUST] = ["#ff4a22", "#ff5a36", "#3d7f96", "#1d4a62", "#c2dbe0", "#7c3b2a"].map(hex) as [Rgb, Rgb, Rgb, Rgb, Rgb, Rgb];
export const dice = (a: number, b = 0): number => {
  const v = Math.sin(a * 127.1 + b * 311.7) * 43758.5453;
  return v - Math.floor(v);
};

/** One round of a skin: its middle, the way the water goes there, what lies across it, and half sizes across and through. */
export interface Round {
  at: V3;
  way: V3;
  across: V3;
  wide: number;
  deep: number;
}
export interface Skin {
  clear(): void;
  put(rounds: readonly Round[]): void;
  show(): void;
  readonly rounds: number;
}
const STILL: Moment = { act: "idle", t: 0, time: 0, seed: 0, way: 0, speed: { ahead: 0, left: 0 } };

/** Rounds are modelled 1 apart along +y, and each has a bone of its own. */
function skinOf(kit: Kit, count: number, most: number, segment: (mesh: PaintMesh, s: number) => void, more: readonly Part[] = []): Skin {
  const bones: Bone[] = Array.from({ length: count }, (_, i) => ({ name: `r${i}`, at: [0, i, 0] }));
  const parts = (): Part[] => [...Array.from({ length: count - 1 }, (_, s): Part => {
    const mesh = new PaintMesh();
    segment(mesh, s);
    return { bone: `r${s}`, mesh, bend: ([, y]) => ({ bone: `r${s + 1}`, share: y > s + 0.5 ? 1 : 0 }) };
  }), ...more];
  let now: readonly Round[] = [];
  const [x, y, z, basis] = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3(), new THREE.Matrix4()];
  const creature: Creature = {
    name: "cistern-water", height: 1, shadow: 0, bones, parts, acts: { idle: { seconds: 1, loops: true } }, glow: () => ({ weak: 1, threat: 1, gone: 0 }),
    pose(rig) {
      now.forEach(({ at, way, across, wide, deep }, i) => {
        y.set(...way).normalize();
        x.set(...across).addScaledVector(y, -y.dot(x.set(...across))).normalize();
        z.crossVectors(x, y);
        rig.turns[i]!.setFromRotationMatrix(basis.makeBasis(x, y, z));
        rig.moves[i]!.set(at[0], at[1] - i, at[2]);
        rig.sizes[i]!.set(Math.max(0.002, wide), 1, Math.max(0.002, deep));
      });
    },
  };
  const herd = createHerd(kit.view, creature, most);
  const place = new THREE.Matrix4();
  return {
    rounds: count, clear: herd.clear, show: herd.show,
    put(rounds) {
      now = rounds;
      herd.put(place, STILL);
    },
  };
}

const smoothly = (from: number, to: number, v: number): number => Math.max(0, Math.min(1, (v - from) / (to - from)));

/** So many rounds make one pattern; moved on by that many it is the same again. */
export const PATTERN = 6;
/** A long body of water of `sides` sides, one of them a thin ember line that wanders along it; it lies on the side that `across` and the way are a right hand to. */
export function streamSkin(kit: Kit, count: number, most: number, sides: number, { winds = true, ember = true, rough = 0.1, falls = false } = {}): Skin {
  // The danger is one narrow side out of all of them.
  const THIN = 0.07;
  const angles = Array.from({ length: sides }, (_, i) => (i === 0 ? -THIN : THIN + ((i - 1) / (sides - 1)) * (Math.PI * 2 - THIN * 2)));
  const at = (ring: number, side: number): Vec3 => {
    const own = ((ring % PATTERN) + PATTERN) % PATTERN;
    const a = (ember ? angles[side]! : (side / sides) * Math.PI * 2) + (winds ? 0.55 * Math.sin((own / PATTERN) * Math.PI * 2) : 0);
    const far = 1 + rough * (Math.sin((own / PATTERN) * Math.PI * 2) * 0.7 + (dice(side, own) - 0.5) * 0.9);
    return [Math.sin(a) * far, ring, Math.cos(a) * far];
  };
  const look = (ring: number, side: number): Look => {
    if (ember && side === 0) return { color: HOT, glow: 1.25 };
    const own = ring % PATTERN;
    // Its colours run lengthwise: streaks of foam that begin and end, between darker and lighter water.
    const lot = dice(side * 3 + 1, 4);
    const long = Math.sin(((own + dice(side, 6) * PATTERN) / PATTERN) * Math.PI * 2);
    // What falls is drawn out: narrow streaks all the way down, so that it is no chequered cloth.
    const streak = falls ? (side % 4 === 2 ? 0.75 + 0.25 * long : side % 4 === 3 ? 0.3 : 0) : side % 3 === 2 ? smoothly(-0.35, 0.5, long) : 0;
    const body = lot > 0.6 ? WATER : lot > 0.3 ? blend(WATER, DEEP, 0.5) : DEEP;
    return { color: scale(blend(body, FOAM, streak * 0.9), (falls ? 0.97 : 0.92) + (falls ? 0.06 : 0.16) * dice(own, side + 5)) };
  };
  return skinOf(kit, count, most, (mesh, s) => {
    for (let i = 0; i < sides; i++) {
      const j = (i + 1) % sides;
      const [a, b, c, d] = [at(s, i), at(s, j), at(s + 1, j), at(s + 1, i)];
      facet(mesh, a, b, c, look(s, i));
      facet(mesh, a, c, d, look(s, i));
    }
  });
}

/** Runs water along a line: `line` and `size` by how far it has come, 0..1; `run` is how many rounds it has moved on. */
export function pour(skin: Skin, line: (k: number) => V3, size: (k: number) => readonly [wide: number, deep: number], across: V3, run: number): void {
  const long = skin.rounds - 1 - PATTERN;
  const on = ((run % PATTERN) + PATTERN) % PATTERN;
  skin.put(Array.from({ length: skin.rounds }, (_, i): Round => {
    const k = Math.max(0, Math.min(1, (i - PATTERN + on) / long));
    const [p, q] = [line(Math.max(0, k - 0.02)), line(Math.min(1, k + 0.02))];
    const [wide, deep] = size(k);
    return { at: line(k), way: [q[0] - p[0], q[1] - p[1], q[2] - p[2]], across, wide, deep };
  }));
}

// ---------- The wave ----------

/** Its outline from behind over the crest to the foot: ahead, up, and the colour of the strip that begins there. */
const OUTLINE: readonly (readonly [ahead: number, up: number, color: Rgb, glow?: number])[] = [
  [-1.75, 0, DEEP], [-1.15, 0.2, blend(DEEP, WATER, 0.5)], [-0.68, 0.52, WATER], [-0.3, 0.84, WATER], [0.02, 1.01, blend(WATER, FOAM, 0.3)], [0.36, 1.02, blend(WATER, FOAM, 0.75)], [0.56, 0.92, FOAM], [0.68, 0.76, HOT, 1.3],
  [0.6, 0.7, DEEP], [0.36, 0.66, blend(DEEP, WATER, 0.35)], [0.2, 0.44, WATER], [0.24, 0.22, blend(WATER, FOAM, 0.4)], [0.42, 0.08, HOT, 1.3], [0.52, 0, HOT, 1.3],
];
/** A wave about to break. Its rounds stand side by side: `wide` is a round's depth and `deep` its height. */
export function waveSkin(kit: Kit, count: number): Skin {
  // A round's own x points ahead and its own z up, because the row runs to the wave's left.
  const at = (i: number, n: number): Vec3 => {
    const [ahead, up] = OUTLINE[n]!;
    const wild = up > 0 ? (dice(i, n) - 0.5) * 0.07 : 0;
    return [ahead + wild, i, Math.max(0, up + wild * 0.5)];
  };
  const look = (i: number, n: number): Look => {
    const [, , color, glow] = OUTLINE[n]!;
    if (glow) return { color, glow };
    // Foam runs down the face and over the back in streaks.
    const lot = dice(i * 3, n > 8 ? 9 : 2);
    return { color: scale(lot > 0.72 && n !== 8 ? blend(color, FOAM, 0.4) : color, 0.86 + 0.26 * dice(n, i)) };
  };
  const caps = [0, count - 1].map((i): Part => {
    const mesh = new PaintMesh();
    const middle: Vec3 = [-0.1, i, 0.35];
    for (let n = 0; n < OUTLINE.length - 1; n++) {
      const [a, b] = [at(i, n), at(i, n + 1)];
      if (i) facet(mesh, a, b, middle, look(i, 2));
      else facet(mesh, b, a, middle, look(i, 2));
    }
    return { bone: `r${i}`, mesh };
  });
  return skinOf(kit, count, 3, (mesh, s) => {
    for (let n = 0; n < OUTLINE.length - 1; n++) {
      const [a, b, c, d] = [at(s, n), at(s, n + 1), at(s + 1, n + 1), at(s + 1, n)];
      facet(mesh, a, b, c, look(s, n));
      facet(mesh, a, c, d, look(s, n));
    }
  }, caps);
}

/** A crown of water, 1 m out and 1 m high: a low wall that runs out into bent points, thin enough to see that it is water. */
export function crownMesh(): PaintMesh {
  const mesh = new PaintMesh();
  const TIPS = 11;
  const on = (a: number, far: number, up: number): Vec3 => [Math.sin(a) * far, up, Math.cos(a) * far];
  for (let i = 0; i < TIPS; i++) {
    const [a, half] = [(i / TIPS) * Math.PI * 2, Math.PI / TIPS];
    const [high, bent] = [0.5 + 0.5 * dice(i, 71), (dice(i, 72) - 0.5) * 0.3];
    // From the foot to the tip: how far out, how high, how broad.
    const rows = [[0.5, 0, 1.02], [0.66, 0.22 * high + 0.08, 1], [0.8, 0.55 * high, 0.55], [0.93, 0.82 * high, 0.3]] as const;
    const edge = rows.map(([far, up, broad], n) => [on(a + bent * (n / 3) - half * broad, far, up), on(a + bent * (n / 3) + half * broad, far, up)] as const);
    const tip = on(a + bent * 1.3, 1.02, high * 0.9);
    const color = (n: number): Look => ({ color: scale([DEEP, WATER, blend(WATER, FOAM, 0.65), FOAM][n]!, 0.9 + 0.25 * dice(i, n)) });
    for (let n = 0; n < rows.length; n++) {
      const [l, r] = edge[n]!;
      const next = edge[n + 1];
      const pieces: readonly (readonly [Vec3, Vec3, Vec3])[] = next ? [[l, r, next[1]], [l, next[1], next[0]]] : [[l, r, tip]];
      for (const [p, q, o] of pieces) {
        facet(mesh, p, q, o, color(n));
        facet(mesh, p, o, q, color(Math.max(0, n - 1)));
      }
    }
  }
  return mesh;
}
