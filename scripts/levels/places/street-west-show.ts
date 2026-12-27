import { Matrix4 } from "three";
import { isPast, type Street } from "../../../src/levels/places/street-common";
import { put, STREET } from "../../../src/levels/places/street-plan";
import { LIME } from "../../../src/levels/places/street-west";
import { CANS, COURT, DEEP, DISSOLVES, FALLS, FIRST, FRONTS, HOISTS, HOUSE, HOUSE_PAILS, LANE, LIME_DOOR, ROW_DOORS, SECOND, VATS, west, WEST } from "../../../src/levels/places/street-west-plan";
import { onSpine } from "../../../src/levels/places/street-white";
import { clamp, type World } from "../../../src/levels/world";
import { hex, PaintMesh, random, scale, Skin } from "../../../src/ui/campaign/town/mesh";
import type { Kit, Shown, Thing } from "../things";
import { type Canvas, createLines, createPiece, type Line, type Piece } from "./street-canvas";
import { createSet, inPlace, movedTo, sketchOf } from "./street-kit";
import { bucket } from "./street-objects";
import { long, Room, shine, skin, stone, tone } from "./street-rooms";
import { DYES, front, wet } from "./street-west-set";

/** What moves behind the houses: fronts that fall, lime that comes off, hooks over the vats, a house that comes back, and a floor that goes. */

const { PI, max, min, sin } = Math;
export const ease = (now: number, to: number, seconds: number, dt: number): number => (to > now ? min(to, now + dt / seconds) : max(to, now - dt / seconds));
const ROPE = hex("#6b6250");
const PAINTS = { stair: "#d9a24a", floor: "#2f9f98", ceiling: "#7a4fc0" } as const;
const MIDDLE = west((HOUSE.left + HOUSE.right) / 2, 40);
/** Nowhere: behind it everything is painted. */
const FAR = { x: 0, y: 0, z: -900, turn: 0 };

/** Pieces of the house as they come back, each built where it stands. */
function housePieces(): Record<string, PaintMesh> {
  const built = (build: (room: Room) => void): PaintMesh => {
    const room = new Room(createSet(), WEST);
    build(room);
    return movedTo(room.mesh, inPlace(WEST, 0, 0));
  };
  const next = random(681);
  const { left, right } = HOUSE;
  return {
    "house-stair": built((room) => {
      room.steps([-37.6, -34.4], [48.4, 40], [0, FIRST], stone("#a8a284"), skin("#7d4d42", Skin.brick));
      for (let i = 0; i < 6; i++) room.box(-34.36, (i + 1) * 0.5, 47.4 - i * 1.4, 0.06, 0.9, 0.06, tone("#3f5a5c"), "");
    }),
    "house-floor": built((room) => {
      room.boards([right, left], [31, 40.05], FIRST + 0.012, "#9a6c46", 682);
      room.box((left + right) / 2, FIRST - 0.24, 35.5, left - right, 0.23, 9.05, long("#4a3626"), "");
      for (const forth of [33, 35.6, 38.2]) room.box((left + right) / 2, FIRST - 0.42, forth, left - right, 0.18, 0.24, long("#54402f"), "");
      // A bed, a chest, and somebody's slippers.
      room.box(-26, FIRST, 32.4, 1.9, 0.45, 1, long("#7a4a34")); room.box(-26, FIRST + 0.45, 32.4, 1.8, 0.16, 0.94, tone("#b85a5a"), ""); room.box(-25.3, FIRST + 0.6, 32.4, 0.4, 0.12, 0.7, tone("#d8d2b8"), "");
      room.box(-29.6, FIRST, 31.5, 1.3, 0.8, 0.6, long("#6a4a34")); room.box(-30, FIRST, 39.7, 6, 0.42, 0.12, tone("#5f7a78"), "");
    }),
    "house-wall": built((room) => {
      const papered = { body: skin("#6f9a92", Skin.plaster), dado: [skin("#35605e", Skin.plaster), 0.9] as const, cap: stone("#a4b0a4"), jamb: long("#6d5238") };
      room.wall("side", 30.9, [-39, -33.4], [FIRST, FIRST + 2.6], papered, [[-37, -35.2, FIRST + 0.8, FIRST + 2.2]]);
      room.window("side", 30.9, [-37, -35.2, FIRST + 0.8, FIRST + 2.2], shine("#ffb765", 1.1), long("#d8d2b8"), 2, 2);
      room.wall("forth", -39.1, [31, 40], [FIRST, FIRST + 2.6], papered, [[34, 35.6, FIRST + 0.8, FIRST + 2.2]]);
      room.window("forth", -39.1, [34, 35.6, FIRST + 0.8, FIRST + 2.2], shine("#ffb765", 0.9), long("#d8d2b8"), 2, 2);
    }),
    "house-ceiling": built((room) => {
      wet(room, [-33.9, -26.5], [31, 49], SECOND, ["#6a56a8", "#5a6ab0", "#7f5a98"], next);
      wet(room, [-26.6, -22.4], [43, 49], SECOND, ["#6a56a8", "#4c8a92"], next);
      for (const forth of [33, 37, 41]) room.box(-30.2, SECOND - 0.4, forth, 7.4, 0.24, 0.26, long("#54402f"), "");
      for (const [side, forth] of [[-33.7, 31.3], [-26.7, 31.3], [-33.7, 40.2], [-26.7, 40.2]] as const) room.box(side, FIRST, forth, 0.22, SECOND - FIRST - 0.2, 0.22, long("#54402f"));
    }),
    "house-stair-2": built((room) => {
      room.steps([-25.6, -22.4], [34.5, 43], [FIRST, SECOND], stone("#a8a284"), skin("#7d4d42", Skin.brick), "forth", FIRST - 0.2);
    }),
  };
}

export function westShow(kit: Kit, canvas: Canvas): Shown & { door(w: Street, dt: number): void } {
  const { view, quick } = kit;
  const of = (build: (mesh: PaintMesh) => void, most = 1): Thing => {
    const mesh = new PaintMesh();
    build(mesh);
    return kit.thing(mesh, most);
  };
  const fronts = FRONTS.map((_, i) => kit.thing(front(3.4, 4.75, ["#a8705a", "#6f9a92", "#b39a62", "#8a6a92"][i]!, i + 1)));
  const leaf = of((mesh) => {
    mesh.box(0.8, 0, 0, 1.6, 2.7, 0.09, { ...long("#3f6f6a"), id: mesh.freshId() });
    for (const [y, tall] of [[0.2, 0.9], [1.35, 1.1]] as const) mesh.box(0.8, y, 0, 1.2, tall, 0.13, { ...long("#2f5752"), id: mesh.freshId() }, "");
    mesh.box(1.45, 1.1, 0, 0.07, 0.22, 0.2, tone("#c09a4c"), "");
  }, 8);
  const lime = of((mesh) => {
    const next = random(683);
    for (let i = 0; i < 9; i++) mesh.box(-0.98 + (i % 3) * 0.98 + (next() - 0.5) * 0.14, Math.floor(i / 3) * 0.86, 0, 1.06, 0.92, 0.05 + next() * 0.03, { ...long("#cdd2c4", 0.86 + next() * 0.2), id: mesh.freshId() }, "");
  });
  const scar = of((mesh) => mesh.box(0, -0.16, 0, 0.42, 0.32, 0.03, { ...skin("#7d4d42", Skin.brick), id: 9 }, ""), 40);
  const hook = of((mesh) => {
    mesh.wire([[0, 0.5, 0], [0, 0.2, 0], [0.18, 0, 0], [0.05, -0.16, 0], [-0.14, -0.04, 0]], 0.05, shine("#ffb02e", 2), 6);
    for (let i = 0; i < 7; i++) mesh.turnedBox(sin(i * 2.4) * 0.2, -1.3 + (i % 3) * 0.12, sin(i * 1.7) * 0.2, 0.34, 1.25, 0.26, i, { ...tone(DYES[(i * 2 + 1) % 12]!, 0.8), id: mesh.freshId() });
    mesh.box(0, -0.18, 0, 0.6, 0.14, 0.6, tone("#8d7f62"), "");
  }, 2);
  const pails = HOUSE_PAILS.map(({ says }) => kit.thing(bucket(PAINTS[says])));
  const can = of((mesh) => {
    mesh.box(0, -0.4, 0, 0.62, 0.72, 0.36, { ...tone("#b4bcb0"), id: mesh.freshId() }, "");
    mesh.box(0, -0.16, 0, 0.64, 0.2, 0.38, { ...shine("#ffb02e", 1.6), id: mesh.freshId() }, "");
    mesh.lathe(0.18, 0.32, 0, [[0.09, 0], [0.09, 0.12], [0, 0.13]], tone("#5d6d70"), 8);
    mesh.wire([[-0.24, 0.32, 0], [-0.2, 0.5, 0], [0.02, 0.5, 0], [0.06, 0.32, 0]], 0.03, tone("#5d6d70"), 5);
  }, 3);

  const meshes = housePieces();
  const ids = Object.keys(meshes);
  const pieces = new Map<string, Piece>(ids.map((id) => [id, createPiece(view, meshes[id]!, MIDDLE, 11)]));
  const sketches = new Map<string, Line[]>(ids.map((id) => [id, sketchOf(meshes[id]!, { least: 0.8, area: 0.9, over: 0.06 })]));
  const plan = createLines(view, [...sketches.values()].reduce((sum, { length }) => sum + length, 0), { bare: true });
  const floors = CANS.map(({ side, forth, hw, hd }, i) => {
    const room = new Room(createSet(), WEST);
    wet(room, [side - hw, side + hw], [forth - hd, forth + hd], SECOND, ["#4c5f98", "#7d5a86", "#3f7f86"], random(690 + i));
    return createPiece(view, movedTo(room.mesh, inPlace(WEST, 0, 0)), west(side, forth), 4);
  });

  let known: World | null = null;
  let gone: number[] = [];
  let holes: number[] = [];
  let doors: number[] = [];
  let [edge, bare, drawn] = [0, 1, ""];
  const DOORS = ["row-door-out", "row-door-back", "lime-door"] as const;
  const begin = (w: Street): void => {
    known = w;
    gone = ids.map((id) => (w.off.has(id) ? 1 : 0));
    holes = CANS.map(({ id }) => (w.off.has(id) ? 1 : 0));
    doors = DOORS.map((id) => (w.off.has(id) ? 1 : 0));
    [edge, bare, drawn] = [w.own.white.front, w.off.has("house-floor") ? 1 : 0, "-"];
    ids.forEach((id, i) => pieces.get(id)!.wipe(gone[i]!));
    floors.forEach((piece, i) => piece.wipe(holes[i]!));
  };
  const swing = (a: { x: number; y: number; z: number }, turn: number, open: number): void => leaf.at(a.x, a.y, a.z, turn + open);
  const place = new Matrix4();
  const lean = new Matrix4();

  return {
    door(w, dt) {
      doors = doors.map((one, i) => ease(one, w.off.has(DOORS[i]!) ? 1 : 0, 0.45, dt));
      leaf.clear();
      for (const [i, forth] of [[0, ROW_DOORS.out], [1, ROW_DOORS.back]] as const) for (const hand of [1, -1] as const) {
        const at = put(STREET, -12.06, forth + hand * 1.64);
        swing({ ...at, y: 0.02 }, STREET.turn + (hand * PI) / 2, -hand * 1.9 * doors[i]!);
      }
      for (const hand of [1, -1] as const) swing(west(LIME_DOOR.side + hand * 1.46, COURT.to + 0.12, 0.02), WEST.turn + (hand > 0 ? PI : 0), hand * 1.8 * doors[2]!);
      leaf.show();
    },
    show({ w: world, dream, dt }) {
      const w = world as Street;
      if (known !== world) begin(w);
      const it = w.own.west;
      this.door(w, dt);

      // The white behind the houses, and the sky that ends with it.
      const { white } = w.own;
      if (white.line === "west") {
        edge = Math.abs(edge - white.front) > 30 ? white.front : edge + clamp(white.front - edge, -40 * dt, 38 * dt);
        const at = onSpine(edge, "west");
        canvas.west(at);
        canvas.sky(white.sleeps ? null : at);
      } else if (!isPast(w, "taken")) canvas.west(FAR);

      FRONTS.forEach(({ forth, hand }, i) => {
        const t = it.falls[i];
        const k = t == null ? 0 : clamp(t / FALLS.seconds, 0, 1);
        const shiver = k > 0 && k < 0.35 ? sin(dream * 40) * 0.012 : 0;
        const at = west(hand > 0 ? LANE.left - 0.1 : LANE.right + 0.1, forth, 0.02 + 0.06 * k);
        // It leans a while, and then all of it comes at once.
        const angle = (0.1 * min(1, k * 3) + (PI / 2 - 0.1) * max(0, (k - 0.3) / 0.7) ** 2.4) + shiver;
        place.makeRotationY(WEST.turn - (hand * PI) / 2).multiply(lean.makeRotationX(angle)).setPosition(at.x, at.y, at.z);
        fronts[i]!.clear();
        fronts[i]!.put(place);
        fronts[i]!.show();
        // Where its window will lie, he sees a while before.
        if (k > 0 && k < 1) for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const) {
          const mark = west(6 + FRONTS[i]!.hole + a * 0.85, forth + b * 0.85, 0.05);
          quick.box([mark.x, mark.y, mark.z], [a ? 0.06 : 1.7, 0.02, a ? 1.7 : 0.06], hex("#ffd9a0"), 0.6 + k, [0, WEST.turn, 0]);
        }
      });

      lime.clear();
      const on = w.off.has("lime-door") ? 1 : it.free > 0 ? 1 : it.hits / LIME.hits;
      if (on < 1) {
        const at = west(LIME_DOOR.side, COURT.to + 0.02 + on * 0.02, -on * 0.5);
        lime.at(at.x, at.y, at.z, WEST.turn, 1);
      }
      lime.show();
      scar.clear();
      for (const { side, high, t } of it.chips) {
        // What was on the door has come off with the lime.
        if (on >= 1 && Math.abs(side - LIME_DOOR.side) < LIME_DOOR.half + 0.1 && high < 2.7) continue;
        const at = west(side, COURT.to - 0.03, high);
        scar.at(at.x, at.y, at.z, WEST.turn, min(1, 0.4 + t * 6) * (0.8 + ((side * 7) % 1) * 0.5));
      }
      scar.show();

      hook.clear();
      it.hooks.forEach(({ id }, i) => {
        const bolt = w.bolts.find((one) => one.id === id);
        if (!bolt || id === null) return;
        hook.at(bolt.x, bolt.y, bolt.z, sin(dream * 0.8 + i) * 0.4);
        const vat = VATS[HOISTS[i]!.vat]!;
        const up = west(vat.side, vat.forth, DEEP + HOISTS[i]!.high + 0.5);
        quick.beam([bolt.x, bolt.y + 0.5, bolt.z], [up.x, up.y + 0.2, up.z], 0.03, ROPE);
        quick.hoop([up.x, DEEP + 1, up.z], 1.5, 0.06, hex("#ffb02e"), 0.7, 18);
      });
      hook.show();
      pails.forEach((one, i) => {
        one.clear();
        const bolt = w.bolts.find(({ id }) => id === it.pails[i] && id !== undefined);
        if (bolt) {
          one.at(bolt.x, bolt.y, bolt.z, sin(dream * 0.7 + i) * 0.5, 1.5);
          quick.beam([bolt.x, bolt.y + 0.9, bolt.z], [HOUSE_PAILS[i]!.x, bolt.y + 9, HOUSE_PAILS[i]!.z], 0.028, ROPE);
          for (let k = 0; k < 3; k++) {
            const fall = (dream * 0.8 + k / 3) % 1;
            const y = bolt.y - 0.5 - 2.4 * fall * fall;
            quick.beam([bolt.x, y, bolt.z], [bolt.x, y - 0.28, bolt.z], 0.04, hex(PAINTS[HOUSE_PAILS[i]!.says]));
          }
        }
        one.show();
      });
      can.clear();
      it.cans.forEach(({ id }, i) => {
        const bolt = w.bolts.find((one) => one.id === id);
        if (!bolt || id === null) return;
        can.at(bolt.x, bolt.y, bolt.z, WEST.turn + sin(dream + i) * 0.3);
        quick.beam([bolt.x, bolt.y + 0.5, bolt.z], [bolt.x, SECOND + 3.7, bolt.z], 0.025, ROPE);
      });
      can.show();

      // What a pail gives back runs over the pencil lines from one end to the other.
      bare = ease(bare, w.off.has("house-floor") ? 1 : 0, 2.2, dt);
      canvas.uniforms.uBares!.value.z = bare;
      let still = "";
      ids.forEach((id, i) => {
        const next = ease(gone[i]!, w.off.has(id) ? 1 : 0, 1.3, dt);
        if (w.off.has(id)) still += `${id} `;
        if (next === gone[i]) return;
        gone[i] = next;
        pieces.get(id)!.wipe(next, WEST.turn);
      });
      if (still !== drawn) {
        drawn = still;
        plan.set(ids.filter((id) => w.off.has(id)).flatMap((id) => sketches.get(id)!));
      }
      CANS.forEach(({ id }, i) => {
        const { t } = it.cans[i]!;
        const next = t !== null ? clamp(t / (DISSOLVES * 1.15), 0, 1) : w.off.has(id) ? 1 : 0;
        if (next === holes[i]) return;
        holes[i] = next;
        floors[i]!.wipe(next, WEST.turn + i);
      });
    },
    happen(event) {
      if (event.kind !== "own") return;
      const { what, x, y, z } = event;
      const at = { x, y, z };
      const dust = (count: number, color = "#b9bdae", fast = 3): void => kit.burst([x, y + 0.3, z], count, hex(color), fast, 0.12, 4);
      switch (what) {
        case "front-tilts":
          kit.sound("boss-creak", at, 1, 0.8);
          return true;
        case "front-falls":
          kit.sound("stone-1", at, 1.3, 0.6);
          kit.sound("dodge", at, 1, 0.5);
          kit.shake(0.45);
          for (const k of [-1, 0, 1]) { const p = west(6 + k * 1.8, FRONTS.reduce((a, b) => (Math.hypot(west(6, b.forth).x - x, west(6, b.forth).z - z) < 0.1 ? b.forth : a), 0)); kit.burst([p.x, 0.3, p.z], 14, scale(hex("#b9bdae"), 1), 3.4, 0.13, 4); }
          return true;
        case "front-misses":
          kit.sound("sight-in", at, 0.7, 1.4);
          return true;
        case "lime-door":
          kit.sound("stone-1", at, 1, 1.2);
          dust(34, "#cdd2c4");
          return true;
        case "limed":
          kit.sound("wave", at, 0.9, 1.3);
          dust(20, "#dfe4d8", 2);
          return true;
        case "hook-drops":
          kit.sound("embrace-burst", at, 1, 0.8);
          kit.burst([x, y, z], 34, hex("#3450c8"), 4, 0.14, 12);
          return true;
        case "dipped":
          kit.sound("slash", at, 0.9, 0.6);
          kit.burst([x, y + 1, z], 24, hex("#d8487e"), 3, 0.12, 12);
          return true;
        case "house-stair":
        case "house-floor":
        case "house-ceiling": {
          const color = hex(PAINTS[what.slice(6) as keyof typeof PAINTS]);
          kit.sound("wave", at, 1, 1.1);
          kit.sound("stone-1", at, 0.8, 0.8);
          for (let k = 0; k < 5; k++) kit.burst([x + sin(k * 1.26) * 2, y - 1.4, z + sin(k * 1.26 + 1.57) * 2], 10, color, 3.4, 0.14, 11);
          return true;
        }
        case "turpentine":
          kit.sound("fizzle", at, 1.2, 0.7);
          kit.burst([x, y + 1.6, z], 30, [0.85, 0.9, 0.86], 3, 0.1, 12);
          return true;
        case "dissolved":
          kit.sound("sight-out", at, 1, 0.8);
          kit.burst([x, y, z], 40, hex("#4c5f98"), 3, 0.15, 13);
          return true;
        case "splash":
          if (!HOUSE_PAILS.some((one) => Math.hypot(one.x - x, one.z - z) < 0.05)) return;
          kit.sound("embrace-burst", at, 0.8, 1.2);
          return true;
        case "gate-shuts":
          kit.sound("stone-1", at, 1, 0.7);
          return true;
        default:
          return;
      }
    },
  };
}
