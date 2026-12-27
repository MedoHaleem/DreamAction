import { BENCHES_LAB, BLUES, BUCKETS_WET, CLASS, DESKS, GAP_SPONGE, HALL, HALL_Y, HIGH, LAB, LAB_Y, LONG, MAP, PARAPETS, PEGS, REGISTER, RIVER, RIVER_HALF, ROOF, SCHOOL, SPONGE, TANK, TANKS, THIRD, WINDOWS_LONG } from "../../../src/levels/places/street-school-plan";
import { inFrame } from "../../../src/levels/places/street-plan";
import { schoolDesk, teacherTable } from "../../../src/ui/campaign/town/dream-models";
import { dish } from "../../../src/ui/campaign/town/buildings";
import { hex, type Look, PaintMesh, random, scale, Skin, type Vec3 } from "../../../src/ui/campaign/town/mesh";
import type { Set_ } from "./street-kit";
import { blackboard } from "./street-school";
import { hanging, type Hole, jar, long, pail, Room, shine, skin, stone, tone, type WallLook } from "./street-rooms";
import { peg } from "./street-west-set";

/** The inside of the school that stands still: dusty brown, slate and chalk, with cold white light in its windows and one warm lamp in every room. */

const { PI, cos, sin, abs } = Math;
const [CLAY, SAGE] = ["#8d8461", "#3d5f58"] as const;
const WALLS: WallLook = { body: skin(CLAY, Skin.plaster), dado: [skin(SAGE, Skin.plaster), 1.15], cap: stone("#98a094") };
/** Inside there is a ceiling over it instead of stones. */
const INNER: WallLook = { body: skin(CLAY, Skin.plaster, 1.08), dado: [skin(SAGE, Skin.plaster), 1.15], jamb: long("#6d5238") };
const [WOOD, DARK] = [long("#7a5638"), long("#4a3626")];
const WHITE = "#dcecf4";
const FRAME = tone("#4e6a62");

/** A ceiling is only seen from below, so whoever looks into a room from above sees the room. */
function ceiling(room: Room, [s0, s1]: readonly [number, number], [f0, f1]: readonly [number, number], y: number, beams = 2.4): void {
  room.mesh.quad([s0, y, f0], [s1, y, f0], [s1, y, f1], [s0, y, f1], { ...skin("#6f6a56", Skin.plaster), id: room.mesh.freshId() }, [0, -1, 0]);
  for (let f = f0 + beams / 2; f < f1; f += beams) {
    const wood: Look = { ...DARK, id: room.mesh.freshId() };
    room.mesh.quad([s0, y - 0.2, f - 0.1], [s1, y - 0.2, f - 0.1], [s1, y - 0.2, f + 0.1], [s0, y - 0.2, f + 0.1], wood, [0, -1, 0]);
    room.mesh.quad([s1, y - 0.2, f - 0.1], [s0, y - 0.2, f - 0.1], [s0, y, f - 0.1], [s1, y, f - 0.1], wood, [0, 0, -1]);
    room.mesh.quad([s0, y - 0.2, f + 0.1], [s1, y - 0.2, f + 0.1], [s1, y, f + 0.1], [s0, y, f + 0.1], wood, [0, 0, 1]);
  }
}
const pane = (lit: "white" | "warm" | "dark"): Look => (lit === "white" ? shine("#d8ecf6", 1.15) : lit === "warm" ? shine("#ffc070", 0.9) : tone("#1c3440"));
/** A lamp in the room, with its shade and its halo. */
function lamp(room: Room, side: number, y: number, forth: number, color: string, power: number, radius: number, cable = 0.7): void {
  room.put(hanging(color, cable), side, y, forth);
  room.lamp(side, y - cable - 0.35, forth, color, power, radius, 0.6);
}
/** Light that lies on a floor as a window throws it: slanting fields, brighter where the panes are. */
function beam(room: Room, side: number, forth: number, y: number, long_: number, wide: number, way: 1 | -1, lean = 0.25): void {
  for (let i = 0; i < 2; i++) for (let k = 0; k < 3; k++) {
    const [a, b] = [side + way * (0.3 + (k * long_) / 3), side + way * (0.26 + ((k + 0.92) * long_) / 3)];
    const [p, q] = [forth - wide / 2 + (i * wide) / 2, forth - wide / 2 + ((i + 0.9) * wide) / 2];
    const slant = (s: number): number => abs(s - side) * lean;
    const corners: [Vec3, Vec3, Vec3, Vec3] = [[Math.min(a, b), y, q + slant(Math.min(a, b))], [Math.max(a, b), y, q + slant(Math.max(a, b))], [Math.max(a, b), y, p + slant(Math.max(a, b))], [Math.min(a, b), y, p + slant(Math.min(a, b))]];
    room.mesh.quad(...corners, { ...shine("#b9ccd0", 0.34 - k * 0.07), id: room.mesh.freshId() }, [0, 1, 0]);
  }
}
/** Pages that have come out of exercise books. */
function pages(room: Room, sides: readonly [number, number], forths: readonly [number, number], y: number, count: number, seed: number): void {
  const next = random(seed);
  for (let i = 0; i < count; i++) room.turned(sides[0] + next() * (sides[1] - sides[0]), y + 0.012 + next() * 0.01, forths[0] + next() * (forths[1] - forths[0]), 0.24, 0.008, 0.33, next() * 6, tone(i % 4 ? "#c9c9b4" : "#a9bcc0"));
}

function register(room: Room): void {
  const { half, from, to } = REGISTER;
  room.boards([-half, half], [from - 0.3, to], 0.012, "#7f6446", 701);
  room.box(0, 0.012, 8, 1.5, 0.014, 15.4, tone("#6a3f46"), "b");
  for (const side of [-0.68, 0.68]) room.box(side, 0.014, 8, 0.08, 0.016, 15.4, tone("#b08d52"), "b");
  const doors: Hole[] = [[3.4, 4.6, 0, 2.3], [9.6, 10.8, 0, 2.3]];
  room.wall("forth", -half - 0.15, [0.2, to], [0, 3.6], INNER, [...doors, [6.2, 7.6, 1.5, 2.9], [12.4, 13.8, 1.5, 2.9]]);
  room.wall("forth", half + 0.15, [0.2, to], [0, 3.6], INNER, doors.map(([a, b, c, d]) => [a + 2.6, b + 2.6, c, d] as const));
  // The doors along it are shut, and none has a handle left.
  for (const [side, shift] of [[-half - 0.15, 0], [half + 0.15, 2.6]] as const) for (const [a, b] of doors) {
    room.box(side, 0, (a + b) / 2 + shift, 0.1, 2.3, b - a, { ...long("#4f6b5c"), id: room.mesh.freshId() });
    for (const y of [0.25, 1.3]) room.box(side, y, (a + b) / 2 + shift, 0.14, 0.8, 0.8, { ...long("#3e574c"), id: room.mesh.freshId() }, "");
  }
  for (const a of [6.2, 12.4]) room.window("forth", -half - 0.15, [a, a + 1.4, 1.5, 2.9], pane("dark"), FRAME, 2, 2);
  // Hooks along the walls, forty, and one satchel somebody never fetched.
  for (let i = 0; i < 20; i++) for (const hand of [1, -1]) room.box(hand * (half - 0.05), 1.5, 0.9 + i * 0.74, 0.12, 0.04, 0.05, tone("#5f7070"), "");
  room.box(half - 0.14, 1, 13.86, 0.2, 0.42, 0.42, long("#7a4a34")); room.box(half - 0.14, 1.4, 13.86, 0.05, 0.14, 0.05, tone("#4a3024"), "");
  ceiling(room, [-half, half], [0.2, to], 3.6);
  lamp(room, 0, 3.6, 3, "#ffc884", 2, 7); lamp(room, 0, 3.6, 9, "#ffc884", 1.7, 7); lamp(room, 0, 3.6, 14.4, "#e8f2e8", 1.9, 7);
}

function classes(room: Room): void {
  const { right, left, from, middle, to } = CLASS;
  room.boards([right, left], [from, to], 0.012, "#7d5f42", 711);
  const windows: Hole[] = [18, 22.6, 27, 33, 37.4, 41.8].map((a) => [a, a + 2.2, 1.2, 3.4]);
  room.wall("forth", right - 0.15, [from, to], [0, 4], INNER, windows); room.wall("forth", left + 0.15, [from, to], [0, 4], INNER, [[33, 34, 0, 2.3]]);
  windows.forEach((hole, i) => {
    room.window("forth", right - 0.15, hole, pane("white"), FRAME, 3, 3);
    if (i % 2 === 0) room.lamp(right + 1.4, 2.7, hole[0] + 1.1, WHITE, 1.9, 7);
    beam(room, right, hole[0] + 1.1, 0.026, 3.4, 2, 1);
  });
  room.box(left + 0.15, 0, 33.5, 0.1, 2.3, 1, long("#4f6b5c"));
  room.wall("side", from - 0.15, [right - 0.3, left + 0.3], [0, 4], INNER, [[-1.3, 1.3, 0, 2.7]]);
  room.wall("side", middle, [right, left], [0, 4], INNER, [[-1.6, 3.4, 0, 3]]);
  room.wall("side", to + 0.15, [right - 0.3, left + 0.3], [0, 4], INNER, [[-0.8, 2.8, 0, 3]]);

  // The room of the sponge: a wide blackboard on the wall, wiped so often that it shines, and the rail across.
  room.put(blackboard(1.9), 5.4, 0.5, from + 0.24, 0);
  room.put(teacherTable(), 5.9, 0, 18.6, PI);
  room.put(jar("#b8503a", 0.2, 0.3, 0.12), 5.5, 0.8, 18.6);
  for (const [a, b] of [[right, GAP_SPONGE[0]], [GAP_SPONGE[1], left]] as const) {
    room.box((a + b) / 2, 0, SPONGE.forth, b - a, 0.1, 0.4, WOOD); room.box((a + b) / 2, 1.75, SPONGE.forth, b - a, 0.12, 0.12, WOOD, "");
    for (const s of [a + 0.08, b - 0.08]) room.box(s, 0, SPONGE.forth, 0.1, 2, 0.24, WOOD);
    // Coats of children who have gone without them, all of one grey, for the sponge has been over them.
    for (let s = a + 0.4; s < b - 0.3; s += 0.5) {
      const coat = { ...tone(["#8f9a98", "#a2a698", "#7f8c90"][Math.round(s * 2 + 40) % 3]!), id: room.mesh.freshId() };
      room.turned(s, 0.62, SPONGE.forth, 0.4, 1.05, 0.2, 0.2, coat); room.turned(s, 1.62, SPONGE.forth, 0.24, 0.12, 0.14, 0.2, coat);
      for (const hand of [1, -1]) room.turned(s + hand * 0.22, 0.86, SPONGE.forth, 0.1, 0.74, 0.12, 0.2, { ...coat, color: scale(coat.color, 0.86) });
    }
  }
  room.box((GAP_SPONGE[0] + GAP_SPONGE[1]) / 2, 2.72, SPONGE.forth, 5.4, 0.1, 0.14, tone("#6f8286"), "");
  for (const s of [-1.7, 3.7]) room.box(s, 2.72, SPONGE.forth, 0.1, 1.28, 0.1, tone("#6f8286"), "");
  for (let i = 0; i < 6; i++) room.put(schoolDesk(), -4.6 + (i % 2) * 1.9, 0, 24 + Math.floor(i / 2) * 1.05 - 0.2 + (i > 3 ? 3.6 : 0), 0.05 * i, [1, 1, 0.6]);

  // Forty desks, in what is left of their rows; each is where one bumps into it.
  DESKS.forEach(({ side, forth, row, column }) => {
    room.put(schoolDesk(), side, 0, forth, ((row + column) % 3) * 0.04 - 0.04, [1.24, 1.05, 0.86]);
    room.box(side - 0.2, 0.8, forth + 0.1, 0.3, 0.03, 0.4, tone(["#9a4a40", "#3f6a86", "#6f8a5a"][(row + column) % 3]!), "b");
  });
  room.put(blackboard(1.45), 5.8, 0.4, to - 0.24, PI);
  pages(room, [right + 0.4, left - 0.4], [from + 0.4, to - 0.4], 0.012, 34, 712);
  // Paper chains from wall to wall, and drawings in a row.
  for (let i = 0; i < 9; i++) room.box(left - 0.02, 1.5 + (i % 2) * 0.3, 35.4 + i * 1.15, 0.02, 0.5, 0.7, tone(["#c9bf9a", "#8fb0b0", "#b98a72"][i % 3]!), "");
  for (const forth of [34.8, 42.4]) for (let i = 0; i < 26; i++) {
    const k = i / 26;
    room.box(right + 0.2 + k * 13.6, 3.55 - sin(k * PI) * 0.7, forth, 0.4, 0.09, 0.03, tone(["#c05a4a", "#d9a848", "#4f8aa0", "#5a9a68"][i % 4]!), "");
  }
  ceiling(room, [right, left], [from, to], 4);
  lamp(room, 1, 4, 18.4, "#ffc884", 1.5, 7); lamp(room, 4.6, 4, 26.4, "#ffc884", 1.6, 8); lamp(room, 1, 4, 36.4, "#ffd9a0", 1.6, 8); lamp(room, 4.6, 4, 43, "#ffc884", 1.7, 8);
  // The stair up to the laboratory.
  room.steps([-0.8, 2.8], [to, 55], [0, LAB_Y], stone("#98a094"), stone("#6d7a72"));
  room.wall("forth", -0.95, [46.3, 55], [0, 7], INNER, [[49.4, 50.8, 3.2, 5]]); room.wall("forth", 2.95, [46.3, 55], [0, 7], INNER);
  room.window("forth", -0.95, [49.4, 50.8, 3.2, 5], pane("white"), FRAME);
  room.mesh.bar([2.7, 1.1, 46.4], [2.7, LAB_Y + 1.1, 55], 0.045, WOOD, 6);
  ceiling(room, [-0.8, 2.8], [46.3, 55], 7);
  room.lamp(0, 4.4, 50.4, WHITE, 1.6, 7); room.lamp(1, 5.6, 54, "#a8e8c8", 1.4, 6);
}

function lab(room: Room): void {
  const { right, left, from, to } = LAB;
  const y = LAB_Y;
  room.floor([right, left], [from, to], y + 0.012, [0.7, 0.7], [stone("#8f9a90"), stone("#4f6460")], 721, { bond: false, vary: 0.2 });
  const holes: Hole[] = [57, 61, 65].map((a) => [a, a + 2.4, y + 1.1, y + 3]);
  room.wall("side", from - 0.15, [right - 0.3, left + 0.3], [y, 7.4], INNER, [[-0.8, 2.8, y, 6.2]]); room.wall("side", to + 0.15, [right - 0.3, left + 0.3], [y, 7.4], INNER);
  room.wall("forth", right - 0.15, [from, to], [y, 7.4], INNER, holes); room.wall("forth", left + 0.15, [from, to], [y, 7.4], INNER, [[61.2, 64.8, y, 6.4]]);
  holes.forEach((hole) => {
    room.window("forth", right - 0.15, hole, pane("white"), FRAME, 3, 2);
    beam(room, right, hole[0] + 1.2, y + 0.026, 2.6, 2, 1);
  });
  room.lamp(right + 1.4, y + 2.4, 60, WHITE, 1.9, 7.5); room.lamp(right + 1.4, y + 2.4, 66.4, WHITE, 1.6, 7);
  BENCHES_LAB.forEach(({ side, forth, hw, hd }, i) => {
    room.box(side, y, forth, hw * 2 - 0.16, 0.86, hd * 2 - 0.16, long("#5a4632")); room.box(side, y + 0.86, forth, hw * 2, 0.09, hd * 2, stone("#53686a"), "");
    // Burners and glass, and in one of them something is still boiling.
    for (let k = 0; k < 4; k++) room.put(jar(["#4fc7a8", "#d9a040", "#7f6ad0", "#58a8d8"][(k + i) % 4]!, 0.8, 0.2 + (k % 3) * 0.1, 0.07 + (k % 2) * 0.04), side - hw + 0.35 + k * 0.68, y + 0.95, forth + (k % 2) * 0.24 - 0.12);
    room.mesh.wire([[side - hw + 0.4, y + 1.4, forth], [side - 0.4, y + 1.7, forth], [side + 0.3, y + 1.3, forth]], 0.02, tone("#a9c8c4"), 5);
  });
  // Cupboards of jars along the end wall, shelf over shelf.
  for (const s of [-4.4, -1.8, 5.6]) {
    room.box(s, y, to - 0.24, 2.2, 0.8, 0.4, WOOD); room.box(s, y + 2.7, to - 0.24, 2.3, 0.1, 0.44, WOOD, "");
    for (const [k, lift] of [0.8, 1.45, 2.08].entries()) {
      room.box(s, y + lift, to - 0.22, 2.2, 0.05, 0.36, WOOD, "");
      for (let i = 0; i < 6; i++) room.put(jar(["#b9c46a", "#d0b070", "#8ac4b0", "#c88a6a"][(i * 3 + k) % 4]!, 0.55, 0.3 + ((i * 7 + k) % 3) * 0.07, 0.1), s - 0.9 + i * 0.36, y + lift + 0.05, to - 0.22);
    }
    for (const e of [-1.1, 1.1]) room.box(s + e, y + 0.8, to - 0.22, 0.06, 1.9, 0.4, WOOD, "");
  }
  // A chart of an eye, as large as a door.
  room.box(left - 0.02, y + 1, 58, 0.03, 1.8, 2.4, tone("#c9c2a0"), "");
  room.mesh.bar([left - 0.04, y + 1.9, 57.2], [left - 0.05, y + 1.9, 58.8], 0.03, tone("#4a3a30"), 4);
  for (const [r, color] of [[0.62, "#8aa8a8"], [0.4, "#3f6a78"], [0.18, "#1b2428"]] as const) room.box(left - 0.045 - (0.7 - r) * 0.03, y + 1.9 - r / 2, 58, 0.02, r, r, tone(color), "");
  ceiling(room, [right, left], [from, to], 7.4);
  lamp(room, 0, 7.4, 60, "#c8f4c8", 1.9, 8); lamp(room, 3, 7.4, 66.6, "#ffc884", 1.7, 7);
  // A passage, half a stair, up to the map.
  room.steps([61.3, 64.7], [6.95, 16], [y, HIGH], stone("#98a094"), stone("#6d7a72"), "side", y - 0.2);
  for (const forth of [61.15, 64.85]) room.wall("side", forth, [7.3, 15.7], [y, 11], INNER, forth > 63 ? [[10.4, 12.2, 7.4, 9.6]] : []);
  room.window("side", 64.85, [10.4, 12.2, 7.4, 9.6], pane("white"), FRAME);
  room.lamp(11.4, 8, 63.4, WHITE, 1.8, 7); room.lamp(8, 6, 63, "#ffc884", 1.3, 6);
}

/** The river bends through the room of the map, painted and painted again; it is never wiped. */
function river(room: Room): void {
  const next = random(731);
  const paints = ["#2f7fd0", "#2468b8", "#4a9ae0", "#1f58a4"] as const;
  const strip = (lane: number, wide: number, color: string, y: number, glow: number): void => {
    for (let i = 0; i < RIVER.length - 1; i++) {
      const [[as, af], [bs, bf]] = [RIVER[i]!, RIVER[i + 1]!];
      const far = Math.hypot(bs - as, bf - af);
      const [ds, df] = [(bs - as) / far, (bf - af) / far];
      const count = Math.round(far / 0.9);
      const at = (k: number, off: number): Vec3 => [as + ds * k * far + df * off, y, af + df * k * far - ds * off];
      for (let k = 0; k < count; k++) {
        const sway = sin((k + i * 5) * 1.3 + lane * 2) * 0.05;
        const look: Look = { ...shine(color, glow), color: scale(hex(color), 0.8 + next() * 0.4), id: room.mesh.freshId() };
        room.mesh.quad(at(k / count, lane - wide / 2 + sway), at((k + 1) / count, lane - wide / 2 - sway), at((k + 1) / count, lane + wide / 2 - sway), at(k / count, lane + wide / 2 + sway), look, [0, 1, 0]);
      }
    }
  };
  for (const [side, forth] of RIVER.slice(1)) room.mesh.lathe(side, HIGH + 0.03, forth, [[RIVER_HALF + 0.2, -0.3], [RIVER_HALF + 0.2, 0], [0, 0]], tone("#2468b8"), 20);
  strip(0, RIVER_HALF * 2 + 0.24, "#c9b98a", HIGH + 0.018, 0);
  for (let i = 0; i < 7; i++) strip(-RIVER_HALF + 0.19 + i * 0.385, 0.42, paints[(i * 3) % 4]!, HIGH + 0.034 + (i % 2) * 0.004, 0.32);
  strip(-0.5, 0.08, "#a8d8f4", HIGH + 0.046, 0.7); strip(0.62, 0.06, "#a8d8f4", HIGH + 0.046, 0.7);
  // Its body goes deep down, so that it stands like a wall in the holes beside it.
  for (let i = 0; i < RIVER.length - 1; i++) {
    const [[as, af], [bs, bf]] = [RIVER[i]!, RIVER[i + 1]!];
    room.turned((as + bs) / 2, HIGH - 2.2, (af + bf) / 2, RIVER_HALF * 2, 2.2, Math.hypot(bs - as, bf - af), Math.atan2(bs - as, bf - af), long("#1d4a80"));
  }
}

function map(room: Room): void {
  const { right, left, from, to } = MAP;
  const [low, high] = [HIGH - 1, 11.5];
  const windows: Hole[] = [56.2, 60.6, 65, 68.8].map((a) => [a, a + 2.4, HIGH + 1, HIGH + 3.8]);
  room.wall("forth", right - 0.15, [from, to], [low, high], INNER, [[61.2, 64.8, low, 9.6]]); room.wall("forth", left + 0.15, [from, to], [low, high], INNER, windows);
  room.wall("side", to + 0.15, [right - 0.3, left + 0.3], [low, high], INNER); room.wall("side", from - 0.15, [right - 0.3, left + 0.3], [low, high], INNER, [[24.4, 27.6, low, 9.8]]);
  windows.forEach((hole, i) => {
    room.window("forth", left + 0.15, hole, pane("white"), FRAME, 3, 4);
    if (i % 2 === 0) room.lamp(left - 1.8, HIGH + 3.2, hole[0] + 1.2, WHITE, 2.6, 10);
  });
  // What lies under the map when it is gone: a pale depth with the laths of the floor below.
  room.box((right + left) / 2, HIGH - 5, (from + to) / 2, 17, 0.1, 17, shine("#aab8b8", 0.24), "b");
  for (let f = from + 1; f < to; f += 2.1) room.box((right + left) / 2, HIGH - 1.6, f, 17, 0.24, 0.16, tone("#8f9890"), "");
  for (const s of [right + 0.02, left - 0.02]) room.box(s, HIGH - 5, (from + to) / 2, 0.05, 4.1, 17, tone("#96a29e"), "");
  for (const f of [from + 0.02, to - 0.02]) room.box((right + left) / 2, HIGH - 5, f, 17, 4.1, 0.05, tone("#96a29e"), "");
  river(room);
  // Compass, blackboard, and a globe as tall as a man; it stands in the corner, off the floor that goes.
  room.box(20.4, HIGH + 1.1, to - 0.03, 5, 2, 0.06, long("#20473d"), ""); for (const lift of [1, 3.1]) room.box(20.4, HIGH + lift, to - 0.06, 5.2, 0.12, 0.12, WOOD, "");
  for (let i = 0; i < 5; i++) room.box(18.8 + i * 0.75, HIGH + 1.7 + (i % 3) * 0.36, to - 0.07, 0.5, 0.03, 0.02, tone("#c9d6c8"), "");
  const [gs, gf] = [31.7, 70.6];
  room.mesh.lathe(gs, HIGH, gf, [[0.5, 0], [0.5, 0.08], [0.1, 0.16], [0.08, 0.5]], WOOD, 12);
  const ball = Array.from({ length: 11 }, (_, i) => [sin((i / 10) * PI) * 0.92, 1.45 - cos((i / 10) * PI) * 0.92] as const);
  room.mesh.lathe(gs, HIGH, gf, ball, tone("#3f7fa8"), 20);
  for (const [a, h, r, color] of [[0.4, 1.5, 0.5, "#6f9a58"], [2.2, 1.3, 0.44, "#c49a52"], [3.9, 1.8, 0.36, "#8a6aa0"], [5.2, 1.2, 0.4, "#6f9a58"]] as const) room.turned(gs + sin(a) * 0.76, HIGH + h - r / 2, gf + cos(a) * 0.76, r, r, 0.24, a, tone(color));
  room.mesh.wire(Array.from({ length: 13 }, (_, i): Vec3 => [gs + sin((i / 12) * PI) * 1.04, HIGH + 1.45 - cos((i / 12) * PI) * 1.04, gf]), 0.04, tone("#a8823c"), 5);
  // Rolled-up maps lean at the wall.
  for (let i = 0; i < 5; i++) room.mesh.bar([right + 0.2, HIGH, 57 + i * 0.3], [right + 0.12, HIGH + 1.7 + (i % 3) * 0.2, 57.1 + i * 0.32], 0.07, tone(i % 2 ? "#c9bf9a" : "#a98f66"), 7);
  ceiling(room, [right, left], [from, to], high, 3.4);
  lamp(room, 20, high, 66, "#ffd9a0", 1.7, 9, 1.6); lamp(room, 26, high, 59, "#ffd9a0", 1.7, 9, 1.6);
}

function long_(room: Room): void {
  const { right, left, from, to } = LONG;
  room.boards([right, left], [from, to + 0.1], HIGH + 0.012, "#86694a", 741);
  const holes: Hole[] = WINDOWS_LONG.map((f) => [f - 1.5, f + 1.5, HIGH + 0.6, HIGH + 3.7]);
  room.wall("forth", right - 0.15, [from, to], [HIGH, 11], INNER); room.wall("forth", left + 0.15, [from, to], [HIGH, 11], INNER, holes);
  holes.forEach((hole, i) => {
    // On its left stands the light: white, and so strong that everything here has a long shadow.
    room.window("forth", left + 0.15, hole, shine("#e8f6fc", 1.9), FRAME, 3, 4);
    room.lamp(left - 0.7, HIGH + 2.2, WINDOWS_LONG[i]!, "#e6f4ff", 2.8, 7.5, 1.4);
    beam(room, left, WINDOWS_LONG[i]!, HIGH + 0.028, 5.4, 2.8, -1, 0.12);
    // Opposite hang the classes of forty years, and in none of the pictures is there a face.
    room.box(right + 0.03, HIGH + 1.3, WINDOWS_LONG[i]!, 0.05, 1.1, 1.7, tone("#3a2c20"), ""); room.box(right + 0.06, HIGH + 1.4, WINDOWS_LONG[i]!, 0.03, 0.9, 1.5, tone("#b9b79c"), "");
    for (let k = 0; k < 5; k++) { room.box(right + 0.08, HIGH + 1.5, WINDOWS_LONG[i]! - 0.56 + k * 0.28, 0.02, 0.36, 0.2, tone("#5f6f70"), ""); room.box(right + 0.085, HIGH + 1.88, WINDOWS_LONG[i]! - 0.56 + k * 0.28, 0.02, 0.15, 0.13, tone("#d2d2c4"), ""); }
  });
  for (const f of [40.3, 44.9, 49.5]) room.box(right + 0.25, HIGH, f, 0.4, 0.45, 1.6, WOOD);
  ceiling(room, [right, left], [from, to], 11);
}

function third(room: Room): void {
  const { right, left, from, to } = THIRD;
  room.boards([right, left], [from, to], HIGH + 0.012, "#7d5f42", 751);
  room.boards([left, 34], [27.4, 30.6], HIGH + 0.01, "#7d5f42", 752);
  room.wall("side", to + 0.1, [right - 0.3, left + 0.3], [HIGH, 11], INNER, [[24.4, 27.6, HIGH, 9.8]]);
  room.wall("side", from - 0.15, [right - 0.3, left + 0.3], [HIGH, 11], INNER, [[27.2, 30.2, HIGH + 1.1, HIGH + 3.2]]);
  room.window("side", from - 0.15, [27.2, 30.2, HIGH + 1.1, HIGH + 3.2], pane("dark"), FRAME, 4, 2);
  room.wall("forth", right - 0.15, [from, to], [HIGH, 11], INNER); room.wall("forth", left + 0.15, [from, to], [HIGH, 11], INNER, [[27.4, 30.6, HIGH, 9.6]]);
  room.put(blackboard(1.45), 25.6, HIGH + 0.4, from + 0.2, 0);
  room.put(teacherTable(), 23.4, HIGH, 25.2, PI, [1.2, 1, 0.8]);
  for (const [side, forth] of [[29.6, 33.4], [22.6, 31.6], [22.6, 33.8]] as const) room.put(schoolDesk(), side, HIGH, forth, PI, [1.2, 1, 0.84]);
  // The teacher's chair is pushed back, and a cup stands there still.
  chair(room, 25.2, HIGH, 24.4, 2.1);
  room.mesh.lathe(23.7, HIGH + 0.8, 25.1, [[0.05, 0], [0.06, 0.1], [0.05, 0.1]], tone("#c8cfc4"), 8);
  room.put(jar("#ffb765", 1.6, 0.24, 0.08), 23, HIGH + 0.8, 25.3);
  pages(room, [right + 0.6, left - 0.6], [from + 0.6, to - 0.6], HIGH + 0.012, 14, 753);
  ceiling(room, [right, left], [from, to], 11);
  room.lamp(23.4, HIGH + 1.9, 25.6, "#ffb765", 2.6, 8, 0.7); lamp(room, 28, 11, 31, "#ffc884", 1.7, 9, 1.2);
}
function chair(room: Room, side: number, y: number, forth: number, turn: number): void {
  const mesh = new PaintMesh();
  const wood: Look = { ...long("#8a6238"), id: mesh.freshId() };
  mesh.box(0, 0.44, 0, 0.44, 0.05, 0.42, wood, ""); mesh.box(0, 0.72, -0.2, 0.42, 0.24, 0.04, wood, "");
  for (const a of [-0.19, 0.19]) { mesh.box(a, 0, 0.18, 0.05, 0.44, 0.05, wood); mesh.box(a, 0, -0.19, 0.05, 0.98, 0.05, wood); }
  room.put(mesh, side, y, forth, turn);
}

function roof(room: Room): void {
  const { right, left, from, to } = ROOF;
  room.floor([right, left], [from, to], HIGH + 0.012, [1.25, 1.25], [stone("#6f7a78"), stone("#7c8478"), stone("#616f72")], 761, { vary: 0.3 });
  const rail: WallLook = { body: skin("#75705a", Skin.plaster), cap: stone("#9aa498") };
  room.wall("forth", right - 0.05, [from, to], [HIGH - 0.4, HIGH + 1], rail, [[27.4, 30.6, HIGH - 0.4, HIGH + 1]]); room.wall("side", to + 0.05, [right, left], [HIGH - 0.4, HIGH + 1], rail); room.wall("forth", left + 0.05, [from, to], [HIGH - 0.4, HIGH + 1], rail); room.wall("side", from - 0.05, [right, left], [HIGH - 0.4, HIGH + 1], rail, [[42.4, 45.6, HIGH - 0.4, HIGH + 1]]);
  // The walls below it, down to the ground.
  room.wall("side", from + 0.2, [right, left], [0, HIGH - 0.05], WALLS, [36, 40, 47, 51].map((a) => [a, a + 1.4, 3.4, 5.6] as const)); room.wall("forth", left - 0.2, [from, to], [0, HIGH - 0.05], WALLS);
  for (const a of [36, 40, 47, 51]) room.window("side", from + 0.2, [a, a + 1.4, 3.4, 5.6], pane(a === 47 ? "warm" : "dark"), FRAME, 2, 3);
  room.box(33.9, HIGH, 29, 0.24, 3, 3.9, skin(CLAY, Skin.plaster), "bew"); room.box(33.98, HIGH + 2.6, 29, 0.5, 0.2, 3.7, stone("#98a094"), "");
  for (const { side, forth } of TANKS) {
    room.mesh.lathe(side, HIGH + TANK.low, forth, [[0, 0], [TANK.r - 0.06, 0.02], [TANK.r - 0.06, TANK.high - TANK.low - 0.1], [0.3, TANK.high - TANK.low + 0.16], [0, TANK.high - TANK.low + 0.2]], tone("#4f7a80"), 18);
    for (const lift of [0.3, 1.1]) room.mesh.lathe(side, HIGH + TANK.low + lift, forth, [[TANK.r - 0.04, 0], [TANK.r - 0.04, 0.09]], tone("#7fa09c"), 18);
    for (const [a, b] of [[1, 1], [1, -1], [-1, 1], [-1, -1]] as const) { room.box(side + a * 1.05, HIGH, forth + b * 1.05, 0.14, TANK.low, 0.14, tone("#3f5558")); room.mesh.bar([side + a * 1.05, HIGH + 1.4, forth + b * 1.05], [side - a * 0.2, HIGH + TANK.low, forth + b * 1.05], 0.03, tone("#3f5558"), 4); }
    room.mesh.wire([[side + 1.2, HIGH + TANK.low + 0.2, forth], [side + 1.9, HIGH + 1.2, forth + 0.4], [side + 1.9, HIGH + 0.06, forth + 0.4]], 0.05, tone("#6d8a88"), 6);
  }
  for (const { side, forth, hw, hd } of PARAPETS) { room.box(side, HIGH, forth, hw * 2, 0.66, hd * 2, skin("#7d4d42", Skin.brick)); room.box(side, HIGH + 0.66, forth, hw * 2 + 0.1, 0.09, hd * 2 + 0.12, stone("#9aa498"), ""); }
  for (const { side, forth } of PEGS) peg(room, side, HIGH, forth);
  // Dishes, a pigeon house, crates of last year's books.
  for (const [side, forth, r] of [[53, 20, 0.7], [35.4, 38.8, 0.6], [52.8, 38.6, 0.8]] as const) dish(room.mesh, side, HIGH, forth, r);
  room.box(36, HIGH, 19.6, 1.6, 1.9, 1.4, WOOD); for (let i = 0; i < 6; i++) room.box(35.5 + (i % 3) * 0.5, HIGH + 0.5 + Math.floor(i / 3) * 0.7, 20.32, 0.24, 0.34, 0.04, tone("#1f2a2c"), "");
  room.box(36, HIGH + 1.9, 19.6, 1.9, 0.12, 1.7, long("#8a4f40"), "");
  // The bell of the school, high on its frame, over the place where the stair begins.
  for (const s of [47, 49]) room.box(s, HIGH, 18.6, 0.16, 3.4, 0.16, DARK);
  room.box(48, HIGH + 3.3, 18.6, 2.5, 0.16, 0.2, DARK, "");
  room.mesh.lathe(48, HIGH + 2.3, 18.6, [[0.5, 0], [0.5, 0.08], [0.34, 0.34], [0.28, 0.7], [0.1, 0.92], [0, 0.94]], tone("#a8823c"), 14);
  room.lamp(44, HIGH + 3.4, 29, "#b4d2dc", 2, 14); room.lamp(39, HIGH + 2, 22.4, "#9fe0d0", 1.4, 8, 0.4); room.lamp(48, HIGH + 2.2, 20.4, "#ffc884", 2.4, 8, 0.7); room.lamp(50, HIGH + 3, 37, "#a8cdd8", 1.4, 9); room.lamp(35, HIGH + 2.2, 29, "#ffc884", 1.7, 6, 0.5);
}

function hall(room: Room): void {
  const { right, left, from, to } = HALL;
  const y = HALL_Y;
  room.floor([right, left], [from, to], y + 0.012, [0.9, 0.9], [stone("#a19c84"), stone("#3f5653")], 771, { bond: false, vary: 0.18 });
  room.floor([17.3, 20.7], [-0.4, from], y + 0.012, [0.85, 0.8], [stone("#98a094"), stone("#87928a")], 772);
  const holes: Hole[] = [[6, 8, y + 1.2, 5.2], [10.6, 12.6, y + 1.2, 5.2]];
  room.wall("forth", right - 0.15, [from, to], [y, 6], INNER, holes); holes.forEach((hole) => room.window("forth", right - 0.15, hole, pane("white"), FRAME, 3, 4));
  room.wall("side", to + 0.15, [right - 0.3, left + 0.3], [y, 6], INNER); room.wall("forth", left + 0.15, [from, to], [y, 6], INNER, [[11.7, 15.1, y, 5.4]]);
  room.wall("side", from - 0.15, [right - 0.3, left + 0.3], [y, 6], INNER, [[17.3, 20.7, y, 4.2]]);
  for (const s of [17.2, 20.8]) room.wall("forth", s, [0, 1.8], [y, 6], INNER);
  for (const [side, forth] of [[15.4, 10], [21.8, 6.6]] as const) {
    room.mesh.lathe(side, y, forth, [[0.56, 0], [0.56, 0.2], [0.42, 0.3], [0.36, 2.6], [0.36, 3.9], [0.54, 4.2], [0.6, 4.6]], stone("#a9a48c"), 16);
    room.mesh.lathe(side, y + 0.3, forth, [[0.43, 0], [0.41, 0.9]], skin(SAGE, Skin.plaster), 16);
  }
  // A board of honour with forty gold lines, one of them empty; and a clock that says five to twelve here as well.
  room.box(18.6, y + 1.3, to - 0.04, 3.6, 2.3, 0.08, DARK, ""); for (let i = 0; i < 12; i++) if (i !== 7) room.box(17.7 + (i % 2) * 1.75, y + 1.55 + Math.floor(i / 2) * 0.3, to - 0.09, 1.3, 0.07, 0.02, tone("#c09a4c"), "");
  for (const [side, forth] of [[12.4, 4], [24.6, 9.4]] as const) room.box(side, y, forth, 0.5, 0.45, 1.7, WOOD);
  room.put(hanging("#ffc884", 0.9), 18.6, 6, 9); room.put(hanging("#ffc884", 0.6), 19, 6, 3.4);
  ceiling(room, [right, left], [from, to], 6);
  room.lamp(18.6, 4.6, 9, "#ffc884", 2.2, 9, 0.7); room.lamp(19, 4.6, 3.6, "#ffd9a0", 1.8, 6, 0.4); room.lamp(right + 1.4, 3.8, 9.4, WHITE, 2, 8); room.lamp(23.6, 4, 13.4, "#cfe8f0", 1.6, 7);
}

/** What stands in every room and is painted again each time: pails of blue on their hooks, and buckets with a wet sponge. */
function pails(room: Room): void {
  for (const { x, z, y } of BLUES) {
    const { side, forth } = inFrame(SCHOOL, { x, z });
    room.box(side, y + 2.75, forth, 0.5, 0.06, 0.06, tone("#3f5558"), "");
    room.mesh.lathe(side, y + 0.02, forth, [[1.15, 0], [0.7, 0.012], [0, 0.014]], { ...shine("#2f66d8", 0.5) }, 20);
  }
  for (const { x, z, y } of BUCKETS_WET) {
    const { side, forth } = inFrame(SCHOOL, { x, z });
    room.mesh.lathe(side, y + 0.016, forth, [[0.95, 0], [0, 0.01]], shine("#dfe6e2", 0.35), 18);
    room.put(pail("#e8ece4", 0.3), side + 0.3, y, forth, 0.4);
    room.box(side + 0.26, y + 0.28, forth + 0.05, 0.26, 0.14, 0.2, tone("#d8c894"));
  }
}

export function schoolSet(set: Set_): void {
  const room = new Room(set, SCHOOL);
  register(room); classes(room); lab(room); map(room); long_(room); third(room); roof(room); hall(room); pails(room);
  room.done({ least: 1.1, area: 1.6 });
}
