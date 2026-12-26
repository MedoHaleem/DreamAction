import { FINE_STROKES, hex, LONG_STROKES, type Look, PaintMesh, scale, Skin, type Vec3 } from "../../../src/ui/campaign/town/mesh";
import type { TownScene } from "../../../src/ui/campaign/town/kit";
import { GREEN, IRON, sceneOf } from "./street-kit";

/** The school beside the yard: two storeys of tall equal windows, a clock that has stopped, a bell, and one classroom where somebody left the light on. */

const fine = (color: string, glow = 0): Look => ({ color: hex(color), map: FINE_STROKES, ...(glow && { glow }) });
const [WALL, DADO, TRIM, FRAME, GLASS] = ["#8d8461", "#3d5f58", "#98a094", "#4e6a62", "#1c3440"] as const;
const [LOW, HIGH, TOP] = [0.95, 4.75, 7.9] as const;
/** Metres from one window to the next. */
const BAY = 2.6;

/** Its front lies in z = 0 and looks along +z; `long` metres from x = 0. The door is in the bay `middle`. */
export function school(long: number, middle: number): TownScene {
  const mesh = new PaintMesh();
  const scene = sceneOf(mesh);
  const deep = 7;
  const wall: Look = { color: hex(WALL), skin: Skin.plaster };
  const trim: Look = { color: hex(TRIM), skin: Skin.stone, map: FINE_STROKES };
  mesh.box(long / 2, 0, -deep / 2, long, TOP, deep, wall);
  mesh.box(long / 2, 0, 0.012, long, 0.82, 0.05, { color: hex(DADO), skin: Skin.plaster });
  mesh.box(long / 2, 0.82, 0.02, long, 0.07, 0.07, trim);
  mesh.box(long / 2, 4.05, 0.04, long, 0.24, 0.14, trim);
  mesh.box(long / 2, TOP - 0.05, 0.08, long + 0.2, 0.3, 0.3, trim);
  mesh.box(long / 2, TOP + 0.25, -0.1, long, 0.5, 0.24, wall);
  mesh.box(long / 2, TOP + 0.75, -0.1, long + 0.1, 0.1, 0.36, trim);
  const count = Math.floor(long / BAY);
  const first = (long - (count - 1) * BAY) / 2;
  const at = (bay: number): number => first + bay * BAY;
  for (let i = 0; i <= count; i++) mesh.box(at(i) - BAY / 2, 0, 0.03, 0.34, TOP, 0.1, { ...wall, color: scale(wall.color, 1.12) }, "tb");
  const lit = (bay: number, up: boolean): boolean => up && (bay === middle + 2 || bay === middle + 3);
  for (let i = 0; i < count; i++) for (const up of [false, true]) {
    if (i === middle && !up) continue;
    window_(mesh, at(i), up ? HIGH : LOW, lit(i, up), !up, (i * 7 + (up ? 3 : 0)) % 5);
  }
  // In the light stand chairs that somebody has put up on the desks, and a globe.
  const dark: Look = { ...fine("#2a1d14"), id: mesh.freshId() };
  for (const [bay, shift] of [[middle + 2, -0.18], [middle + 3, 0.2]] as const) {
    const [x, y] = [at(bay) + shift, HIGH + 0.02];
    const slab = (dx: number, dy: number, w: number, h: number): void => mesh.quad([x + dx - w / 2, y + dy, 0.052], [x + dx + w / 2, y + dy, 0.052], [x + dx + w / 2, y + dy + h, 0.052], [x + dx - w / 2, y + dy + h, 0.052], dark, [0, 0, 1]);
    slab(0, 0, 0.94, 0.2);
    slab(-0.14, 0.5, 0.42, 0.07);
    for (const dx of [-0.32, 0.03]) slab(dx, 0.5, 0.05, 0.42);
    slab(0.05, 0.2, 0.05, 0.34);
  }
  portal(scene, at(middle));
  gable(scene, at(middle));
  // Pipes for the rain, a lamp over the door, and a board with notices nobody has taken down.
  for (const x of [at(1) + BAY / 2, at(count - 2) - BAY / 2]) {
    mesh.bar([x, 0.1, 0.13], [x, TOP, 0.13], 0.055, { ...IRON, id: mesh.freshId() }, 6);
    for (const y of [1.6, 3.6, 5.8]) mesh.box(x, y, 0.1, 0.2, 0.05, 0.14, trim);
  }
  const x = at(middle) + BAY * 0.95;
  mesh.box(x, 1.25, 0.06, 0.9, 1.1, 0.06, { color: hex("#5b3f2a"), skin: Skin.wood });
  for (const [dx, dy, w, h, color] of [[-0.24, 0.62, 0.3, 0.36, "#b9b7a2"], [0.16, 0.7, 0.34, 0.24, "#8fb0a8"], [-0.2, 0.14, 0.24, 0.34, "#a8875c"], [0.18, 0.2, 0.28, 0.38, "#b9b7a2"]] as const) mesh.box(x + dx, 1.25 + dy, 0.095, w, h, 0.012, fine(color), "b");
  return scene;
}

function window_(mesh: PaintMesh, x: number, y: number, lit: boolean, barred: boolean, kind: number): void {
  const [w, h] = [1.24, 2.35];
  const glass: Look = lit ? { color: hex("#ffc46a"), glow: 0.95, map: FINE_STROKES } : fine(GLASS);
  mesh.quad([x - w / 2, y, 0.035], [x + w / 2, y, 0.035], [x + w / 2, y + h, 0.035], [x - w / 2, y + h, 0.035], glass, [0, 0, 1]);
  const frame: Look = { ...fine(FRAME), id: mesh.freshId() };
  for (const dx of [-w / 2, 0, w / 2]) mesh.box(x + dx, y, 0.06, dx ? 0.1 : 0.06, h, 0.07, frame);
  for (const dy of [0, h * 0.36, h * 0.72, h - 0.08]) mesh.box(x, y + dy, 0.06, w, 0.06, 0.06, frame);
  mesh.box(x, y - 0.13, 0.09, w + 0.3, 0.12, 0.2, { color: hex(TRIM), skin: Skin.stone, map: FINE_STROKES });
  mesh.box(x, y + h, 0.05, w + 0.24, 0.16, 0.12, { color: hex(TRIM), skin: Skin.stone, map: FINE_STROKES });
  if (barred) for (let i = 1; i < 6; i++) mesh.bar([x - w / 2 + (w * i) / 6, y, 0.115], [x - w / 2 + (w * i) / 6, y + h, 0.115], 0.014, { ...IRON, id: frame.id! }, 4);
  if (lit) return;
  // A blind half down, a pane gone and mended with cardboard, or paper stars stuck on from inside.
  const flat = (x0: number, y0: number, x1: number, y1: number, look: Look): void => mesh.quad([x + x0, y + y0, 0.045], [x + x1, y + y0, 0.045], [x + x1, y + y1, 0.045], [x + x0, y + y1, 0.045], look, [0, 0, 1]);
  if (kind === 0) flat(-w / 2, h * 0.5, w / 2, h, fine("#6f7a66"));
  if (kind === 1) flat(0.02, h * 0.38, w / 2, h * 0.7, fine("#8a6d48"));
  if (kind === 3) for (const [dx, dy, color] of [[-0.35, 1.1, "#b89a4c"], [0.3, 1.5, "#a8584a"], [0.22, 0.5, "#6f9fa0"]] as const) for (const turn of [0, 1]) {
    const [a, r] = [turn * Math.PI, 0.13];
    const p = (k: number): Vec3 => [x + dx + Math.sin(a + (k * Math.PI * 2) / 3) * r, y + dy + Math.cos(a + (k * Math.PI * 2) / 3) * r, 0.047];
    mesh.tri(p(0), p(2), p(1), [0, 0, 1], [0, 0, 1], [0, 0, 1], fine(color));
  }
}

/** Two leaves of a green door under a stone arch, with the name of the place above it. */
function portal({ mesh, signs }: TownScene, x: number): void {
  const stone: Look = { color: hex("#a3a18c"), skin: Skin.stone, map: FINE_STROKES };
  const [w, h] = [1.9, 2.5];
  mesh.quad([x - w / 2, 0, 0.036], [x + w / 2, 0, 0.036], [x + w / 2, h, 0.036], [x - w / 2, h, 0.036], fine("#101d22"), [0, 0, 1]);
  for (const hand of [-1, 1]) {
    mesh.box(x + (hand * w) / 4, 0.06, 0.06, w / 2 - 0.04, h - 0.1, 0.05, { color: hex("#2f6b58"), skin: Skin.wood });
    for (const [y, tall] of [[0.24, 0.8], [1.2, 1.06]] as const) mesh.box(x + (hand * w) / 4, y, 0.09, w / 2 - 0.26, tall, 0.025, { color: hex("#244f45"), skin: Skin.wood });
    mesh.lathe(x + hand * 0.12, 1.12, 0.12, [[0, 0], [0.05, 0.03], [0, 0.07]], fine("#b58f45"), 7);
    mesh.box(x + hand * (w / 2 + 0.16), 0, 0.07, 0.3, h + 0.1, 0.16, stone);
    mesh.box(x + hand * (w / 2 + 0.16), 0, 0.075, 0.4, 0.28, 0.18, stone);
  }
  // The arch over it, stone by stone, and a fan of glass.
  const [cy, r0, r1] = [h + 0.05, w / 2, w / 2 + 0.32];
  const spot = (a: number, r: number, z: number): Vec3 => [x + Math.cos(a) * r, cy + Math.sin(a) * r * 0.72, z];
  for (let i = 0; i < 9; i++) {
    const [a, b] = [(i / 9) * Math.PI + 0.015, ((i + 1) / 9) * Math.PI - 0.015];
    mesh.quad(spot(a, r0, 0.15), spot(a, r1, 0.15), spot(b, r1, 0.15), spot(b, r0, 0.15), { ...stone, color: scale(stone.color, 0.85 + ((i * 5) % 3) * 0.12) }, [0, 0, 1]);
    mesh.quad(spot(a, r1, 0.15), spot(a, r1, 0), spot(b, r1, 0), spot(b, r1, 0.15), stone);
    mesh.tri([x, cy, 0.04], spot(a, r0, 0.04), spot(b, r0, 0.04), [0, 0, 1], [0, 0, 1], [0, 0, 1], fine("#274852"));
    mesh.bar([x, cy, 0.06], spot(b, r0, 0.06), 0.018, fine(FRAME), 4);
  }
  mesh.box(x, 3.72, 0.1, 3.3, 0.62, 0.06, fine("#26483f"));
  signs.push({ text: "مدرسة النيل", corners: [[x - 1.6, 3.75, 0.14], [x + 1.6, 3.75, 0.14], [x + 1.6, 4.31, 0.14], [x - 1.6, 4.31, 0.14]], paper: "#26483f", ink: "#d8d2b0", glow: 0.12 });
}

/** The gable in the middle, with the clock, and the bell that rings the end of every lesson. */
function gable({ mesh, halos }: TownScene, x: number): void {
  const wall: Look = { color: hex(WALL), skin: Skin.plaster };
  const trim: Look = { color: hex(TRIM), skin: Skin.stone, map: FINE_STROKES };
  mesh.box(x, TOP, -0.3, 4.4, 2.1, 0.8, wall);
  mesh.box(x, TOP + 2.1, -0.3, 4.8, 0.18, 1, trim);
  mesh.box(x, TOP + 2.28, -0.3, 3, 0.4, 0.8, wall);
  mesh.box(x, TOP + 2.68, -0.3, 3.3, 0.14, 0.95, trim);
  const [y, z, r] = [TOP + 1.12, 0.12, 0.74];
  const face: Look = { color: hex("#d6e4c8"), glow: 0.5, map: FINE_STROKES, id: mesh.freshId() };
  const spot = (a: number, far: number, out: number): Vec3 => [x + Math.sin(a) * far, y + Math.cos(a) * far, z + out];
  const steps = 20;
  for (let i = 0; i < steps; i++) {
    const [a, b] = [(i / steps) * Math.PI * 2, ((i + 1) / steps) * Math.PI * 2];
    mesh.tri([x, y, z], spot(b, r, 0), spot(a, r, 0), [0, 0, 1], [0, 0, 1], [0, 0, 1], face);
    mesh.quad(spot(a, r, 0.05), spot(b, r, 0.05), spot(b, r + 0.14, 0.05), spot(a, r + 0.14, 0.05), trim, [0, 0, 1]);
  }
  const ink = { ...fine("#1b2a2c"), id: mesh.freshId() };
  for (let i = 0; i < 12; i++) mesh.bar(spot((i / 12) * Math.PI * 2, r * (i % 3 ? 0.84 : 0.74), 0.03), spot((i / 12) * Math.PI * 2, r * 0.94, 0.03), i % 3 ? 0.016 : 0.026, ink, 4);
  // Five to twelve, and it has been that for years.
  mesh.bar(spot(0, 0, 0.05), spot(-0.04, r * 0.5, 0.05), 0.034, ink, 4);
  mesh.bar(spot(0, 0, 0.06), spot(-Math.PI / 6, r * 0.78, 0.06), 0.024, ink, 4);
  halos.push({ at: [x, y, z + 0.3], size: 0.5, color: hex(GREEN), sway: 0 });
  // The bell hangs from an iron arm beside the clock, its rope down along the wall.
  const iron: Look = { ...IRON, id: mesh.freshId() };
  const [bx, by] = [x - 1.62, TOP + 0.95];
  mesh.wire([[bx, by + 0.85, 0.1], [bx, by + 0.9, 0.5], [bx, by + 0.62, 0.52]], 0.035, iron, 5);
  mesh.lathe(bx, by, 0.52, [[0.3, 0], [0.31, 0.05], [0.21, 0.2], [0.17, 0.46], [0.08, 0.6], [0, 0.63]], fine("#a8823c"), 12);
  mesh.lathe(bx, by - 0.1, 0.52, [[0, 0], [0.06, 0.05], [0, 0.14]], fine("#4a3a22"), 7);
  mesh.wire([[bx, by - 0.05, 0.52], [bx + 0.03, 5, 0.32], [bx, 2.6, 0.2], [bx + 0.05, 1.5, 0.2]], 0.014, { color: hex("#8a7a58"), map: LONG_STROKES }, 3);
}

/** A blackboard on wheels, with what was left on it: half a sum, a chair, and a line rubbed out with a sleeve. */
export function blackboard(half: number): PaintMesh {
  const mesh = new PaintMesh();
  const wood: Look = { color: hex("#8a6238"), map: FINE_STROKES, id: mesh.freshId() };
  mesh.box(0, 0.42, 0, half * 2 - 0.16, 1.62, 0.05, { color: hex("#20473d"), map: LONG_STROKES });
  for (const y of [0.34, 2.02]) mesh.box(0, y, 0, half * 2, 0.11, 0.1, wood);
  mesh.box(0, 0.42, 0.09, half * 1.7, 0.04, 0.14, wood);
  for (const hand of [-1, 1]) {
    mesh.box(hand * (half - 0.05), 0.12, 0, 0.1, 2.01, 0.1, wood);
    mesh.box(hand * (half - 0.05), 0.12, 0, 0.12, 0.1, 0.62, wood, "");
    for (const z of [-0.27, 0.27]) mesh.lathe(hand * (half - 0.05), 0, z, [[0, 0], [0.07, 0.01], [0.075, 0.09], [0, 0.12]], fine("#26343a"), 8);
  }
  const chalk = (points: readonly (readonly [number, number])[], wide = 0.024, color = "#c9d6c8"): void => {
    const look = { ...fine(color), id: mesh.freshId() };
    points.slice(1).forEach((to, i) => {
      const [[x0, y0], [x1, y1]] = [points[i]!, to];
      const far = Math.hypot(x1 - x0, y1 - y0) || 1;
      const [nx, ny] = [(-(y1 - y0) / far) * wide, ((x1 - x0) / far) * wide];
      // It is read from the front, where +x lies on the left.
      mesh.twoSided([x0 - nx, y0 - ny, 0.032], [x1 - nx, y1 - ny, 0.032], [x1 + nx, y1 + ny, 0.032], [x0 + nx, y0 + ny, 0.032], look);
    });
  };
  // Tallies, crossed in fives, down to where the chalk broke.
  for (let row = 0; row < 3; row++) for (let i = 0; i < (row === 2 ? 3 : 5); i++) {
    const [x, y] = [-1.18 + i * 0.1, 1.6 - row * 0.4];
    if (i < 4) chalk([[x, y], [x + 0.02, y + 0.26]], 0.013);
    else chalk([[x - 0.42, y + 0.02], [x - 0.02, y + 0.24]], 0.013);
  }
  // The chair, larger than anything else on the board.
  chalk([[-0.2, 0.62], [-0.16, 1.14], [-0.12, 1.86], [0.34, 1.88], [0.4, 1.16], [0.44, 0.6]]);
  chalk([[-0.18, 1.14], [0.42, 1.16], [0.62, 1.02], [0.02, 0.98], [-0.18, 1.14]]);
  chalk([[0.02, 0.98], [0.02, 0.5]]);
  chalk([[0.62, 1.02], [0.64, 0.52]]);
  for (const y of [1.4, 1.62]) chalk([[-0.13, y], [0.36, y + 0.02]], 0.016);
  chalk([[0.86, 1.7], [1.24, 1.72]], 0.02, "#d9c06a");
  chalk([[0.86, 1.44], [1.18, 1.46]], 0.02, "#d9c06a");
  for (const [x, y] of [[0.94, 1.08], [1.06, 1.02], [0.98, 0.9]] as const) chalk([[x - 0.14, y], [x + 0.16, y + 0.05]], 0.06, "#4e7568");
  // The cloth hangs over its edge.
  mesh.twoSided([-0.95, 0.5, 0.17], [-0.62, 0.5, 0.17], [-0.6, 0.08, 0.19], [-0.92, 0.14, 0.18], fine("#a9a48c"));
  return mesh;
}
