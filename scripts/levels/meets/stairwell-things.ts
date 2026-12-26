import * as THREE from "three";
import { FALLS, HOUR } from "../../../src/levels/meets/stairwell";
import { FINE_STROKES, hex, type Look, PaintMesh, type Rgb, scale, Skin } from "../../../src/ui/campaign/town/mesh";
import type { World } from "../../../src/levels/world";
import { createHerd } from "../../arena/creatures/herd";
import { odd, TAU } from "../../arena/midnight/scene-strokes";
import { CREATURES } from "../creatures";
import { chain, cog, floorPlane, solid, stone, TONE } from "../places/stairwell-kit";
import { pendulum } from "../places/stairwell-works";
import type { Kit, Thing } from "../things";
import { held, type P3, smooth } from "./camera";
import { flungAt } from "./stairwell-burst";
import { AHEAD, CUT, FLOOR, headingAt, isDown, isUp, LARGE, leanAt, lipAt, PIVOT, type Torn, tornAt, UNDER } from "./stairwell-fall";
import { swungAt } from "./stairwell-light";

/** The bodies of the scene with the Toll: the pendulum over him, the bell with its chain as large as it falls and lands, what it tears along, and the glass that stands up around it. */

const made = (build: (mesh: PaintMesh) => void): PaintMesh => {
  const mesh = new PaintMesh();
  build(mesh);
  return mesh;
};
const LINK = 0.92;
const MODELS: Readonly<Record<Torn, () => PaintMesh>> = {
  stone: () => made((mesh) => {
    const look: Look = { color: scale(TONE.stone, 1.15), skin: Skin.stone };
    stone(mesh, [[-0.34, -0.22, -0.26], [0.3, -0.24, -0.3], [0.36, -0.2, 0.24], [-0.28, -0.22, 0.3]], [[-0.3, 0.2, -0.22], [0.22, 0.26, -0.26], [0.3, 0.18, 0.2], [-0.2, 0.24, 0.22]], look, { bevel: 0.05, edge: 1.5 });
  }),
  cog: () => made((mesh) => cog(mesh, floorPlane([0, 0.08, 0], 0), { teeth: 14, r: 0.86, tall: 0.2, rim: 0.56, thick: 0.17, spokes: 5, hub: 0.2, tone: scale(TONE.brassLit, 1.05) })),
  link: () => made((mesh) => chain(mesh, [0, -LINK / 2, 0], [0, LINK / 2, 0], 0.62, { color: scale(TONE.ironLit, 1.25) })),
};
const MOST: Readonly<Record<Torn, number>> = { stone: 2, cog: 1, link: 44 };

/** A splinter of the dial that stands up, 1 m high, its inner side towards +z; its edges are hot. */
const splinter = (): PaintMesh => made((mesh) => {
  const [w, h] = [0.42, 1];
  const four = (z: number) => [[-w, -0.3, z], [w * 0.9, -0.3, z], [w * 0.28, h, z * 0.4], [-w * 0.35, h * 0.72, z * 0.5]] as const;
  solid(mesh, four(-0.05), four(0.05), { color: hex("#4a1626"), map: FINE_STROKES });
  mesh.bar([w * 0.9, -0.3, 0], [w * 0.28, h, 0], 0.012, { color: hex("#ff7a3c"), glow: 1.7, id: 60 }, 4);
  mesh.bar([w * 0.28, h, 0], [-w * 0.35, h * 0.72, 0], 0.012, { color: hex("#ff7a3c"), glow: 1.7, id: 60 }, 4);
  mesh.bar([-w, -0.3, 0], [-w * 0.35, h * 0.72, 0], 0.01, { color: hex("#ff5a26"), glow: 1.5, id: 60 }, 4);
});
/** They stand in a ring that is open where he and the cameras are, and where its fists come down. */
const SPLINTERS = Array.from({ length: 26 }, (_, i) => ({ turn: ((i + 0.3 + 0.5 * odd(i, 61)) / 26) * TAU, r: 2.7 + 1.1 * odd(i, 62), high: 0.45 + 0.8 * odd(i, 63) ** 1.5, leans: 0.4 + 0.6 * odd(i, 64) }))
  .filter(({ turn }) => [[Math.PI, 0.45], [-0.5, 0.86], [-1.2, 0.86], [-1.9, 0.86], [1.6, 0.86]].every(([free, near]) => Math.cos(turn - AHEAD - free!) < near!));

/** The mouth of the bell as whoever stands under it sees it: nothing, in a burning rim. */
const mouth = (): PaintMesh => made((mesh) => {
  const n = 64;
  const [at, up]: [(r: number, i: number, y: number) => P3, P3] = [(r, i, y) => [Math.sin((i / n) * TAU) * r, y, Math.cos((i / n) * TAU) * r], [0, -1, 0]];
  const black: Look = { color: hex("#04020a"), glow: 0.6, id: 61 };
  for (let i = 0; i < n; i++) {
    mesh.tri([0, 0.06, 0], at(1.3, i + 1, 0.02), at(1.3, i, 0.02), up, up, up, black);
    // Uneven, as embers eat along an edge.
    const wide = 0.05 + 0.02 * odd(i % n, 71);
    mesh.bar(at(1.33, i, 0), at(1.33, i + 1.15, 0), wide, { color: [hex("#ff6a2c"), hex("#ff7a32"), hex("#ff8c3c")][Math.floor(odd(i % n, 73) * 3)]!, glow: 1.8, id: 60 }, 5);
  }
});
/** The open sky over the tower, as bright as it never was: what the mouth eats. It turns around the shaft. */
const heaven = (): PaintMesh => made((mesh) => {
  const [n, rows] = [96, 26];
  const tones = ["#2b50ad", "#4478d6", "#7fb0f2", "#c4dcff", "#ffe6a0", "#86b2ee", "#3a66c2"].map(hex) as Rgb[];
  const down: P3 = [0, -1, 0];
  const at = (row: number, i: number): P3 => {
    const r = 19 * (row / rows) ** 1.2;
    return [Math.sin((i / n) * TAU + r * 0.2) * r, 0, Math.cos((i / n) * TAU + r * 0.2) * r];
  };
  for (let row = 0; row < rows; row++) for (let i = 0; i < n; i++) {
    // Long strokes along the whirl, each a little off its neighbour.
    const swirl = 2.4 * Math.sin((i / n) * TAU * 2 + row * 0.42) + row * 0.62 + 0.5 * odd(row * n + (i >> 2), 72);
    const [one, next, k] = [tones[((Math.floor(swirl) % 7) + 7) % 7]!, tones[((Math.floor(swirl) % 7) + 8) % 7]!, swirl - Math.floor(swirl)];
    // Brightest round the black, night towards the walls.
    const lit = 1.12 - 0.62 * (row / rows);
    const look: Look = { color: one.map((v, c) => (v + (next[c]! - v) * smooth(0.45, 1, k)) * lit) as unknown as Rgb, glow: 1.05, id: 62 };
    mesh.quad(at(row, i), at(row, i + 1), at(row + 1, i + 1), at(row + 1, i), look, down);
  }
});

interface Things { show(t: number, w: World): void; hide(): void }
export function createThings({ view, thing }: Kit): Things {
  const herd = createHerd(view, CREATURES.bell, 1);
  const things = Object.fromEntries((Object.keys(MODELS) as Torn[]).map((name) => [name, thing(MODELS[name](), MOST[name])])) as Record<Torn, Thing>;
  const [glass, blade, maw, sky] = [thing(splinter(), SPLINTERS.length + 34), thing(pendulum(true), 1), thing(mouth(), 1), thing(heaven(), 1)];
  const all = [glass, blade, maw, sky, ...Object.values(things)];
  const [m, spin, turn] = [new THREE.Matrix4(), new THREE.Quaternion(), new THREE.Euler(0, 0, 0, "YXZ")];
  const [at, size, up, way] = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3(0, 1, 0), new THREE.Vector3()];

  function bell(t: number): void {
    if (t >= CUT.mouth) return over(t);
    const { x, z, nod, roll } = leanAt(t);
    // Of what looks out of its other side nobody knows yet.
    m.compose(at.set(x, lipAt(t) + PIVOT * LARGE, z), spin.setFromEuler(turn.set(nod, headingAt(t), roll)), size.setScalar(LARGE));
    chainOf(t);
    hang(t);
  }
  // The act holds it 2 m over the floor.
  const hang = (t: number): void => herd.put(m.clone().multiply(new THREE.Matrix4().makeTranslation(0, -2 - PIVOT, 0)), { act: "meet-fall", t, time: t, seed: 3, way: 0, speed: { ahead: 0, left: 0 } });
  /** Over him, its mouth square to the lens: the rest of it is behind that. And the sky, which it eats. */
  function over(t: number): void {
    const { x, z } = leanAt(t);
    const lip = lipAt(t);
    way.set(x - UNDER[0], lip - UNDER[1], z - UNDER[2]).normalize();
    spin.setFromUnitVectors(up, way).multiply(new THREE.Quaternion().setFromAxisAngle(up, 0.4 * t));
    m.compose(at.set(x, lip, z), spin, size.setScalar(LARGE));
    maw.put(m);
    sky.put(m.makeRotationY(-0.35 * t).setPosition(x, FLOOR + 7.5, z));
  }
  /** As long as it lies dead it shows its back to whoever looks at the two of them. */
  const turned = (t: number): number => (t >= CUT.still && t < CUT.fist ? -1.35 : 0);
  /** On the glass it does what it will do as itself. */
  const stands = (t: number): void => herd.put(m.compose(at.set(0, FLOOR, 0), spin.setFromAxisAngle(up, AHEAD + Math.PI + turned(t)), size.setScalar(LARGE)), { act: "meet-rise", t: t - FALLS, time: t, seed: 3, way: 0, speed: { ahead: 0, left: 0 } });
  /** It swings across, between him and the middle. */
  function swings(t: number, { hero }: World): void {
    const r = Math.hypot(hero.x, hero.z);
    const from = r > 1.5 ? Math.atan2(hero.x, hero.z) : hero.yaw + Math.PI;
    const near = Math.max(0.4, r - 1.6);
    const { out: aside, high } = swungAt(t);
    blade.put(m.makeRotationY(from + Math.PI / 2).multiply(new THREE.Matrix4().makeRotationX(aside)).setPosition(Math.sin(from) * near, high, Math.cos(from) * near));
  }
  const link = (a: P3, b: P3, i: number): void => {
    way.set(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
    const long = way.length();
    if (long < 1e-3) return;
    spin.setFromUnitVectors(up, way.divideScalar(long)).multiply(new THREE.Quaternion().setFromAxisAngle(up, i * 0.6));
    things.link.put(new THREE.Matrix4().compose(at.set((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2), spin, size.set(1, long / LINK, 1)));
  };
  /** It hangs from the night itself: no beam is up there. Torn, the upper part whips away and the lower one follows it like a tail. */
  function chainOf(t: number): void {
    const top = at.set(0, 3.5 - 0.95 - PIVOT, 0).applyMatrix4(m).toArray() as P3;
    const free = Math.max(0, t - HOUR.breaks);
    // Down the shaft one sees the torn end of it: nothing holds the bell.
    const [tail, whips] = t < CUT.ride ? [9, 0.13] : [3, 0.42];
    const down = (i: number): P3 => {
      const k = i * LINK;
      if (free <= 0) return [top[0] * (1 - k / 24), top[1] + k, top[2] * (1 - k / 24)];
      const loose = held(free / 0.5);
      const w = k * whips * loose;
      return [top[0] + w * Math.sin(k * 0.75 - t * 8.5), top[1] + k * (1 - 0.22 * loose), top[2] + w * Math.cos(k * 0.62 - t * 7)];
    };
    const count = free > 0 ? tail : 18;
    for (let i = 0; i < count; i++) link(down(i), down(i + 1), i);
    if (free <= 0 || t >= CUT.ride) return;
    // What stays above jumps up and swings.
    const from = 16.2 + tail * LINK + 5 * (1 - Math.exp(-free * 4));
    const swing = (i: number): P3 => [Math.sin(free * 9 + i * 0.5) * 0.09 * (14 - i) * held(free * 4), from + i * LINK, Math.cos(free * 7 + i * 0.4) * 0.05 * (14 - i) * held(free * 4)];
    for (let i = 0; i < 12; i++) link(swing(i), swing(i + 1), i);
  }
  function splinters(t: number): void {
    if (t < HOUR.lands) return;
    for (const one of flungAt(t)) glass.put(m.compose(at.set(...one.at), spin.setFromEuler(turn.set(...one.turn)), size.setScalar(one.size)));
    const s = t - HOUR.lands;
    const jump = held(s / 0.12);
    // They go back into the glass as its light goes.
    const gone = (t < CUT.wakes ? 1 : 0.62) * (1 - smooth(14.5, 15.1, t));
    const near = t < CUT.wakes ? 1 : 0.62;
    for (const [i, one] of SPLINTERS.entries()) {
      const tall = one.high * (1.25 * jump - 0.25 * smooth(0.1, 0.3, s)) * gone;
      if (tall < 0.02) continue;
      const rock = 0.12 * Math.exp(-s * 6) * Math.sin(s * 40 + i);
      const [sin, cos] = [Math.sin(one.turn), Math.cos(one.turn)];
      m.compose(at.set(sin * one.r * near, FLOOR + 0.02, cos * one.r * near), spin.setFromEuler(turn.set(one.leans + rock, one.turn, (odd(i, 65) - 0.5) * 0.5)), size.set(0.75 + 0.5 * odd(i, 66), tall, 1));
      glass.put(m);
    }
  }
  const clear = (): void => {
    herd.clear();
    for (const one of all) one.clear();
  };
  const show = (): void => {
    herd.show();
    for (const one of all) one.show();
  };
  return {
    show(t, w) {
      clear();
      if (t < CUT.shaft) swings(t, w);
      if (isUp(t)) bell(t);
      if (isDown(t)) stands(t);
      for (const { kind, at: [x, y, z], turn: [rx, ry, rz], size: much } of tornAt(t)) things[kind].put(m.compose(at.set(x, y, z), spin.setFromEuler(turn.set(rx, ry, rz)), size.setScalar(Math.max(0.001, much))));
      splinters(t);
      show();
    },
    hide() {
      clear();
      show();
    },
  };
}
