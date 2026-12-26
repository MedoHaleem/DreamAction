import { Matrix4 } from "three";
import { blend, hex, norm, PaintMesh, type Rgb, type Vec3 } from "../../../src/ui/campaign/town/mesh";
import { createHerd } from "../../arena/creatures/herd";
import { type Creature, facet, loft, type Moment } from "../../arena/creatures/rig";
import { creature } from "../creatures/chair";
import { tube } from "../creatures/chair-shape";
import type { Kit } from "../things";
import { mix, smooth, soft } from "./camera";
import { stride } from "./street-stride";
import { HIGH, SIZE, straw, upperAt } from "./street-straw";
import { bodyAt, by, CHAIR as T, HIM, leapt, SEAT } from "./street-way";

/** What stands on the seat of the small chair, a pipe, and what the chair grows into. */

const RUSH = ["#e8b84a", "#b8741e", "#f7dc80", "#d39c36", "#94591a"].map(hex);
const [CLAY, STEM, POUCH] = ["#8c3a20", "#241a1c", "#e9e2cc"].map(hex) as [Rgb, Rgb, Rgb];

/** The seat of rush: from each edge its strands run towards the middle. It is modelled as deep as it can sink. */
const SAG = 0.27;
function rush(): PaintMesh {
  const mesh = new PaintMesh();
  const corners: readonly Vec3[] = [[0.29, 0, 0.27], [0.25, 0, -0.27], [-0.25, 0, -0.27], [-0.29, 0, 0.27]];
  const rows = 11;
  const at = (a: Vec3, b: Vec3, along: number, deep: number): Vec3 => {
    const [x, z] = [mix(a[0], b[0], along) * (1 - deep), mix(a[2], b[2], along) * (1 - deep)];
    return [x, -SAG * Math.sin((deep * Math.PI) / 2) ** 0.8, z];
  };
  corners.forEach((a, side) => {
    const b = corners[(side + 1) % 4]!;
    for (let i = 0; i < rows; i++) {
      const [p, q] = [i / rows, (i + 1) / rows];
      const color = RUSH[(i * 3 + side * 2) % RUSH.length]!;
      // Every strand has a round back of its own.
      const crest = (k: number): Vec3 => { const c = at(a, b, k, (p + q) / 2); return [c[0], c[1] + 0.016, c[2]]; };
      for (let k = 0; k < 4; k++) {
        const [u, v] = [k / 4, (k + 1) / 4];
        const tint = (much: number): { color: Rgb } => ({ color: color.map((c) => c * (much - 0.42 * ((p + q) / 2) ** 1.5) * (0.92 + 0.16 * ((k * 7 + i * 5) % 3) / 2)) as unknown as Rgb });
        facet(mesh, at(a, b, u, p), at(a, b, v, p), crest(v), tint(0.5));
        facet(mesh, at(a, b, u, p), crest(v), crest(u), tint(0.5));
        facet(mesh, crest(u), crest(v), at(a, b, v, q), tint(1.2));
        facet(mesh, crest(u), at(a, b, v, q), at(a, b, u, q), tint(1.2));
      }
    }
    // Its edge is wound round the frame.
    for (let k = 0; k < 7; k++) {
      const [p, q] = [at(a, b, k / 7, 0), at(a, b, (k + 1) / 7, 0)];
      const low = (v: Vec3): Vec3 => [v[0] * 0.97, -0.055, v[2] * 0.97];
      facet(mesh, p, low(p), low(q), { color: RUSH[(k + side) % 5]! });
      facet(mesh, p, low(q), q, { color: RUSH[(k + side) % 5]! });
    }
  });
  return mesh;
}
/** A clay pipe with a black stem beside a crumpled paper of tobacco. */
function pipe(): PaintMesh {
  const mesh = new PaintMesh();
  const clay = (r: number, i: number): { color: Rgb } => ({ color: CLAY.map((c) => c * (0.8 + 0.25 * ((r + i * 2) % 3))) as unknown as Rgb });
  const ring = (y: number, r: number): Vec3[] => Array.from({ length: 9 }, (_, i): Vec3 => [Math.sin((i / 9) * Math.PI * 2) * r, y, Math.cos((i / 9) * Math.PI * 2) * r]);
  loft(mesh, [ring(0.006, 0.016), ring(0.02, 0.029), ring(0.05, 0.031), ring(0.075, 0.027), ring(0.078, 0.02), ring(0.055, 0.017)], clay, "both");
  tube(mesh, [[0, 0.024, 0.02], [0.004, 0.026, 0.07], [0.008, 0.034, 0.12]], [0.012, 0.011, 0.01], norm([1, 0, 0]), clay, 6);
  tube(mesh, [[0.008, 0.034, 0.115], [0.012, 0.046, 0.17], [0.014, 0.05, 0.22]], [0.009, 0.007, 0.008], norm([1, 0, 0]), () => ({ color: STEM }), 6);
  const paper: Vec3[] = [[-0.16, 0.01, -0.05], [-0.07, 0.01, -0.07], [-0.055, 0.014, 0.02], [-0.15, 0.012, 0.035]];
  const top: Vec3 = [-0.11, 0.045, -0.015];
  paper.forEach((p, i) => facet(mesh, p, top, paper[(i + 1) % 4]!, { color: POUCH.map((c) => c * (0.75 + 0.12 * i)) as unknown as Rgb }));
  return mesh;
}

export const SINKS = T.seat + 0.34;
/** How deep the seat has sunk, 0..1, although nobody sits there: at once, and a little further. */
export const sunkAt = (t: number): number => {
  const since = t - SINKS;
  return since < 0 ? 0 : (0.78 + 0.22 * smooth(0.45, 0.62, since)) * (1 - Math.exp(-since * 9) * Math.cos(since * 21));
};
/** Where the pipe smokes. */
export const bowlAt = (t: number): readonly [number, number, number] => {
  const [x, y, z] = [mix(-0.07, -0.02, sunkAt(t)), HIGH + 0.085 - 0.19 * sunkAt(t), 0.03];
  const turn = HIM.heading + Math.PI;
  return [SEAT.x + SIZE * (x * Math.cos(turn) + z * Math.sin(turn)), SIZE * y, SEAT.z + SIZE * (-x * Math.sin(turn) + z * Math.cos(turn))];
};


// ---------- What it grows into ----------

const [FROM, UNTIL] = [T.drives[1], T.drives[2]];
/** The second of the scene, for what an act does not tell. */
let second = 0;
/** While it is born its coat runs down over it like ink, its lamp drops out of the seat, and its eyes open last. */
const pose: Creature["pose"] = (rig, act, t, moment) => {
  creature.pose(rig, act, t, moment);
  if (second >= T.stands) return;
  if (second >= UNTIL) return stride(rig, second);
  const coat = soft(FROM, FROM + 0.17, second);
  rig.size("coat", mix(0.6, 1, coat), Math.max(0.03, coat), mix(0.5, 1, coat));
  rig.size("lamp", Math.max(0.02, leapt(second - FROM - 0.05)));
  const wakes = second - (UNTIL - 0.15);
  rig.size("eyes", 1.3, Math.max(0.01, 1.7 * leapt(wakes)), 1);
  // It is not him that it looks at first.
  rig.turn("back", -0.2, -1.05 * soft(FROM, UNTIL - 0.12, second), 0);
};
const grownUp: Creature = { ...creature, pose };
const [LIGHT, DARK] = ["#f6c850", "#a8641e"].map(hex) as [Rgb, Rgb];
/** The same, still in the yellow of the straw. From its feet up the yellow burns away, and under it, it is brown. */
const yellow: Creature = {
  ...creature, pose, burns: [-0.1, 4.1],
  parts: () => creature.parts().map((part) => {
    if (part.lit) return part;
    const mesh = new PaintMesh();
    mesh.take(part.mesh);
    for (let i = 0; i < mesh.data.length; i += 14) {
      const [r, g, b] = [mesh.data[i + 6]!, mesh.data[i + 7]!, mesh.data[i + 8]!];
      blend(DARK, LIGHT, Math.min(1, (r + g + b) * 2.2)).forEach((c, n) => (mesh.data[i + 6 + n] = c));
    }
    return { ...part, mesh };
  }),
  glow: (act, t, moment) => ({ ...creature.glow(act, t, moment), gone: Math.max(0.001, soft(FROM + 0.03, UNTIL - 0.1, second)) }),
};

export function createSeat(kit: Kit): { show(t: number, clock: number): void; hide(): void } {
  const [small, rushes, clay] = [createHerd(kit.view, straw, 1), kit.thing(rush()), kit.thing(pipe())];
  const [brown, gold] = [createHerd(kit.view, grownUp, 1), createHerd(kit.view, yellow, 1)];
  const all = [small, rushes, clay, brown, gold];
  const [place, own] = [new Matrix4(), new Matrix4()];
  const base = (size = 1, up = 1): Matrix4 => place.makeRotationY(HIM.heading + Math.PI).multiply(own.makeScale(size, size * up, size)).setPosition(SEAT.x, 0, SEAT.z);
  const still = { seed: -1, way: 0, speed: { ahead: 0, left: 0 }, phase: 0 };
  const nothing = (): void => all.forEach((one) => one.clear());
  const end = (): void => all.forEach((one) => one.show());
  // The view rehearses only one creature of each kind of paint. So these are drawn once with nothing in them, in the first picture of the page.
  for (const herd of [small, brown, gold]) {
    herd.show();
    for (const mesh of herd.meshes) mesh.onAfterRender = () => {
      mesh.onAfterRender = () => {};
      mesh.visible = false;
    };
  }
  return {
    show(t, clock) {
      second = t;
      nothing();
      if (t < T.drives[1]) {
        // The light of the lamp lies on it, while there is night around it.
        const lit = 0.17 * smooth(0.05, 0.5, t) * (1 - smooth(T.near, T.empty, t));
        small.put(base(), { ...still, act: "", t, time: clock }, lit);
        const here = smooth(0.02, 0.34, t);
        if (here > 0) {
          const { size, up, lean } = upperAt(t);
          const sunk = sunkAt(t);
          const shiver = Math.sin(t * 90) * 0.006 * smooth(T.drives[0] - 0.4, T.drives[0], t);
          const seat = (): Matrix4 => base().multiply(own.makeTranslation(0, up * here, 0)).multiply(own.makeRotationX(lean)).multiply(own.makeScale(size, size * here, size));
          rushes.put(seat().multiply(own.makeTranslation(shiver, 0, 0)).multiply(own.makeScale(1, 0.12 + 0.88 * Math.max(0, sunk), 1)), lit);
          // As the chair leaps up, the pipe is thrown off.
          const flies = Math.max(0, t - T.drives[0]);
          clay.put(seat().multiply(own.makeTranslation(mix(-0.07, -0.02, sunk) - 1.5 * flies, 0.004 - 0.19 * sunk + 3.2 * flies - 7 * flies * flies, 0.03 + 2.4 * flies)).multiply(own.makeRotationX(-0.2 * sunk - 14 * flies)).multiply(own.makeRotationY(0.9 + 1.1 * sunk)));
        }
      }
      const now = bodyAt(t);
      if (now) {
        const [x, y, z] = by(0, now.up, now.ahead);
        const moment: Moment = { ...still, act: now.act, t: now.pose, time: clock };
        brown.put(base(now.size).setPosition(x, y, z), moment);
        if (t < UNTIL - 0.04) gold.put(place, moment);
      }
      end();
    },
    hide() {
      nothing();
      end();
    },
  };
}
