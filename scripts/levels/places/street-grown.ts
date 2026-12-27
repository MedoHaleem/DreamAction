import { isPast, type Street } from "../../../src/levels/places/street-common";
import { type Frame, inFrame, STREET, TERRACE, YARD } from "../../../src/levels/places/street-plan";
import { PART } from "../../../src/levels/places/street-beats";
import { SCHOOL, YARD_DOORS } from "../../../src/levels/places/street-school-plan";
import { ROW_DOORS, WEST, CANS } from "../../../src/levels/places/street-west-plan";
import { PaintMesh, STRIDE } from "../../../src/ui/campaign/town/mesh";
import type { Kit, Thing } from "../things";
import type { Grown } from "./street-houses";
import { createSet, house, inPlace, mover, nightly, type Set_, settle, slice, stampAt } from "./street-kit";
import { lampShow, mast } from "./street-lamp";
import type { Longer } from "./street-moving";
import { long, Room, shine, stone, tone } from "./street-rooms";
import { school } from "./street-school";
import { roadOf } from "./street-steps";
import { schoolSet } from "./street-school-set";
import { schoolShow } from "./street-school-show";
import { westSet } from "./street-west-set";
import { westShow } from "./street-west-show";

/** How the long night is put into the street: doors in the houses of the square and of the yard, and what lies behind them. */

/** From, to along each axis: what is cut out of a mesh, in its own metres. */
type Hole = readonly [x: readonly [number, number], y: readonly [number, number], z: readonly [number, number]];
/** Takes boxes out of a mesh; only what they touch is cut. */
export function carve(mesh: PaintMesh, holes: readonly Hole[]): PaintMesh {
  let left = mesh;
  for (const [x, y, z] of holes) {
    const [whole, touched] = [new PaintMesh(), new PaintMesh()];
    for (let i = 0; i < left.data.length; i += STRIDE * 3) {
      const inside = ([x, y, z] as const).every(([lo, hi], axis) => {
        const [a, b, c] = [left.data[i + axis]!, left.data[i + STRIDE + axis]!, left.data[i + STRIDE * 2 + axis]!];
        return Math.max(a, b, c) > lo && Math.min(a, b, c) < hi;
      });
      const into = inside ? touched : whole;
      for (let k = i; k < i + STRIDE * 3; k++) into.data.push(left.data[k]!);
    }
    const beside = slice(touched, 0, x[0], x[1]);
    const within = slice(beside, 2, z[0], z[1]);
    for (const one of [slice(touched, 0, -1e4, x[0]), slice(touched, 0, x[1], 1e4), slice(beside, 2, -1e4, z[0]), slice(beside, 2, z[1], 1e4), slice(within, 1, -1e4, y[0]), slice(within, 1, y[1], 1e4)]) for (const v of one.data) whole.data.push(v);
    left = whole;
  }
  return left;
}
/** Turns a mesh of the level back into the metres of a frame. */
function backInto(mesh: PaintMesh, frame: Frame): PaintMesh {
  const out = new PaintMesh();
  const { way } = mover({ x: 0, z: 0, heading: -frame.turn });
  for (let i = 0; i < mesh.data.length; i += STRIDE) {
    const at = inFrame(frame, { x: mesh.data[i]!, z: mesh.data[i + 2]! });
    const n = way([mesh.data[i + 3]!, mesh.data[i + 4]!, mesh.data[i + 5]!]);
    out.data.push(at.side, mesh.data[i + 1]!, at.forth, ...n);
    for (let k = i + 6; k < i + STRIDE; k++) out.data.push(mesh.data[k]!);
  }
  return out;
}

const DROPPED: readonly (readonly [Frame, number, number])[] = [
  [STREET, -20, 28], [STREET, -21, 43], [STREET, -28, 81], [STREET, -27, 56], [STREET, -27, 70], [STREET, 21, 100], [STREET, 34, 102],
  [YARD, 25.6, -3], [YARD, 30, 8], [YARD, 28, 20], [TERRACE, 27, 14],
];
const { out, back, half } = ROW_DOORS;
/** Where the ground opens: the ramp down to the dyers, their yard, and the ramp up. */
const OPEN: readonly Hole[] = [[[2.3, 5.7], [-1, 1], [34.5, 42.9]], [[-11.15, 11.15], [-1, 1], [42.85, 65.15]], [[-19.5, -11.1], [-1, 1], [55.3, 58.7]]];
const grown: Grown = {
  road(set, look) {
    const own = createSet();
    roadOf(own, look);
    stampAt(set.mesh, carve(backInto(own.mesh, WEST), OPEN), inPlace(WEST, 0, 0));
  },
  drops: (frame, side, forth) => DROPPED.some(([one, a, b]) => one === frame && a === side && b === forth),
  row(set) {
    const own = createSet();
    const shut = (at: number, width = 2.6) => ({ at, width, kind: "shutter" as const });
    for (const [from, to, floors, wall, seed, shops] of [
      [53, 63.4, 5, "redbrick", 71, [shut(2.6)]], [63.4, 71.6, 4, "plaster", 73, [{ at: 1.6, width: 1.3, kind: "door" as const }, shut(5.4)]], [71.6, 77, 5, "brick", 75, []],
    ] as const) house(own, STREET, -1, 12, { from, to, floors, wall, seed, shops: [...shops], deep: 2.7, lean: wall === "plaster" ? "teal" : "umber", ...(seed === 75 && { ends: "far" as const }) });
    const cut = carve(backInto(own.mesh, STREET), [back, out].map((forth): Hole => [[-30, -11], [-1, 2.8], [forth - half, forth + half]]));
    settle(set, { mesh: cut, far: { groups: [], last: { z: 0, y: 0 } }, loose: [], signs: [], halos: [], pillars: [], houses: [] }, inPlace(STREET, 0, 0));
    set.halos.push(...own.halos); set.signs.push(...own.signs); set.shades.push(...own.shades.filter((one) => [back, out].every((forth) => Math.abs(inFrame(STREET, one).forth - forth) > half + 0.8)));
    // Each doorway in a frame of stone, with a lamp over it that burns once the door is open to him.
    const room = new Room(set, STREET);
    for (const forth of [back, out]) {
      for (const hand of [1, -1]) room.box(-11.98, 0, forth + hand * (half + 0.16), 0.42, 2.9, 0.34, stone("#a3a18c"));
      room.box(-11.98, 2.8, forth, 0.5, 0.42, half * 2 + 0.9, stone("#a3a18c"), "");
      room.box(-11.7, 3.4, forth, 0.36, 0.26, 0.5, shine("#ffd08a", 2.2), "");
      room.lamp(-11, 3.3, forth, "#ffc070", 1.7, 6.5, 0.6);
    }
    room.done();
  },
  school(set) {
    const scene = school(31.4, 3);
    const { small, smallHalf, stoop, stoopHalf } = YARD_DOORS;
    // Only its face is left of the body that once stood behind it: now there are rooms.
    const face = carve(slice(scene.mesh, 2, -0.75, 2), [[[-1, 40], [-0.1, 7.8], [-0.75, -0.02]], [[small - smallHalf - 0.9, small + smallHalf - 0.9], [-0.1, 2.4], [-2, 2]], [[stoop - stoopHalf - 0.9, stoop + stoopHalf - 0.9], [1.4, 4], [-2, 2]], [[stoop - 2.7, stoop + 0.9], [-0.1, 1.5], [0.02, 2]]]);
    settle(set, { ...scene, mesh: face, signs: scene.signs.map((one) => ({ ...one, corners: one.corners.map(([x, y, z]) => [x, y + 0.72, z]) as unknown as typeof one.corners })) }, inPlace(YARD, 11.08, 0.9, -Math.PI / 2), nightly(0.95, [1.08, 1, 0.84]), { least: 0.5, area: 0.5 });
    const room = new Room(set, YARD);
    for (const hand of [1, -1]) {
      room.box(11.02, 0, small + hand * (smallHalf + 0.15), 0.4, 2.5, 0.32, stone("#a3a18c"));
      room.box(11.02, 1.4, stoop + hand * (stoopHalf + 0.17), 0.44, 2.8, 0.36, stone("#a3a18c"));
    }
    room.box(11, 2.4, small, 0.46, 1, smallHalf * 2 + 0.7, tone("#26483f"), ""); room.box(10.98, 4, stoop, 0.5, 0.36, stoopHalf * 2 + 0.8, stone("#a3a18c"), "");
    room.box(10.72, 2.62, small, 0.04, 0.4, 1.5, shine("#ffd08a", 0.9), "");
    // Behind the face a wall for whoever looks back from inside.
    room.wall("forth", 11.36, [0.9, 32.3], [0, 7.8], { body: { ...long("#7d7558") } }, [[small - smallHalf, small + smallHalf, 0, 2.4], [stoop - stoopHalf, stoop + stoopHalf, 1.4, 4]], 0.12);
    room.lamp(10.1, 2.6, small, "#ffc070", 2, 7, 0.5);
    room.done(null);
  },
  more(set: Set_) {
    westSet(set, (side, forth) => !CANS.some((can) => Math.abs(can.side - side) < 1 && Math.abs(can.forth - forth) < 1));
    schoolSet(set);
    mast(set);
  },
};

const apart = (at: { x: number; z: number }): boolean => {
  const [a, b] = [inFrame(WEST, at), inFrame(SCHOOL, at)];
  return (a.forth > 3.05 && a.forth < 71 && a.side > -41 && a.side < 15.4) || (b.forth > 0.28 && b.side > -6.6 && b.side < 34.2 && b.forth < 73) || (b.forth > 8 && b.side > 27 && b.side < 54.6 && b.forth < 41);
};
export const longer: Longer = {
  grown,
  coffee: (w) => w.part >= PART.coffee || isPast(w as Street, "gone"),
  yard: (w) => w.part >= PART.yard,
  // Behind the open gate there is nothing but white; only a lamp shows in it.
  beside: (w) => (isPast(w as Street, "chalk") && !isPast(w as Street, "gone") ? 0.4 : null),
  apart,
  create(kit: Kit, canvas) {
    // What moves here is painted by the town itself: in the scene with the boss, when all paint runs out, it is put away.
    const things: Thing[] = [];
    const own: Kit = Object.create(kit, { thing: { value: (...one: Parameters<Kit["thing"]>) => {
      const made = kit.thing(...one);
      things.push(made);
      return made;
    } } });
    const [west, inside, lamp] = [westShow(own, canvas), schoolShow(own, canvas), lampShow(kit)];
    return {
      show(scene) {
        west.show(scene);
        inside.show(scene);
        lamp.show(scene);
        if ((canvas.uniforms.uDrain!.value as { w: number }).w > 0) for (const one of things) {
          one.clear();
          one.show();
        }
      },
      happen: (event, w) => west.happen!(event, w) || inside.happen!(event, w),
      ...(inside.pale && { pale: inside.pale }),
    };
  },
};
