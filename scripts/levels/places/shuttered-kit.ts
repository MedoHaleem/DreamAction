import { type Floor, footing, type Ground, isClear } from "../../../src/levels/ground";
import { floors, ROOM, walls } from "../../../src/levels/places/shuttered-plan";
import { FINE_STROKES, hex, type Look, type PaintMesh, type Rgb, scale, Skin, type Vec3 } from "../../../src/ui/campaign/town/mesh";
import { glim } from "../mood";
import { face, type Four, type Frame, frameAt, type Lights, mixTone, type Site } from "./stairwell-kit";

/** What everything in the Shuttered House is built from: bone and slate below, ink above, iron, old linen and gaslight. */

export const TONE = {
  bone: hex("#b9b4a6"), lime: hex("#a9aba6"), slate: hex("#757a80"), flag: hex("#a09d94"), damp: hex("#59666f"), skirt: hex("#3d3a44"),
  ink: hex("#0d1626"), inkLit: hex("#1a2a44"), brick: hex("#54505a"), brickDark: hex("#2b303f"), patch: hex("#5f4f4c"),
  paper: hex("#8d9296"), paperDark: hex("#6d7682"), board: hex("#7d7468"), boardDark: hex("#4b4849"), wood: hex("#4a3a38"), woodLit: hex("#75604f"),
  iron: hex("#2b303c"), ironLit: hex("#59627a"), brass: hex("#8d7348"), linen: hex("#c9c8c0"), linenDark: hex("#8f959b"), mourning: hex("#2a2436"), soot: hex("#17161c"),
  flame: hex("#ffe6b4"), glass: hex("#dfe6d8"), skin: hex("#c8bba4"), plum: hex("#473848"),
} as const;
export const [EMBER, AMBER, GOLD] = [hex("#ff4a22"), hex("#ffb02e"), hex("#ffd36a")];
export const fine = (color: Rgb, more: Partial<Look> = {}): Look => ({ color, map: FINE_STROKES, ...more });
export const vary = (next: () => number, color: Rgb, much = 0.14): Rgb => scale(color, 1 + (next() - 0.5) * 2 * much);

const STILL: Ground = { floors: floors.filter(({ mover }: Floor) => mover === undefined), walls: [], movers: {}, off: new Set() };
/** All the floors over one another at a place, from the lowest up. */
export function floorsAt(x: number, z: number, low = -50, high = 9): number[] {
  const list: number[] = [];
  for (let y = high; ;) {
    const under = footing(STILL, { x, y, z }, 0);
    if (!under || under.y < low) return list.reverse();
    list.push(under.y);
    y = under.y - 0.3;
  }
}
/** The height of the floor there that is nearest to one that is known beside it. */
export const besideAt = (x: number, z: number, y: number): number => {
  const list = floorsAt(x, z);
  const best = list.reduce((a, b) => (Math.abs(b - y) < Math.abs(a - y) ? b : a), 999);
  return Math.abs(best - y) < 0.9 ? best : y;
};
export const wallAt = (x: number, y: number, z: number): boolean => walls.some((wall) => wall.shape === "box" && !wall.mover && !wall.id && !wall.see && (wall.tag === undefined || wall.high - wall.low > 4) && y > wall.low && y < wall.high && Math.abs(turned(wall, x, z)[0]) < wall.hw - 0.01 && Math.abs(turned(wall, x, z)[1]) < wall.hd - 0.01);
const turned = (wall: { x: number; z: number; turn?: number }, x: number, z: number): [number, number] => {
  const [c, s] = [Math.cos(wall.turn ?? 0), Math.sin(wall.turn ?? 0)];
  return [(x - wall.x) * c - (z - wall.z) * s, (x - wall.x) * s + (z - wall.z) * c];
};

// ---------- Light ----------

export const STOREYS = { from: -50, each: 2.8, count: 22 } as const;
const SOLID: Ground = { floors: STILL.floors, walls: walls.filter(({ see, id, mover }) => !see && !id && !mover), movers: {}, off: new Set() };
/** Lamps that burn under glass as well: they alone are left when the house breathes out. */
export interface Hooded extends Lights {
  hooded: Lights["lamps"];
  /** Where the open flames stand: they move, and go out. */
  flames: Vec3[];
}
/** A light, in each storey of the light's map that it reaches. */
export function throwLight(to: Lights, [x, y, z]: Vec3, color: string, power: number, radius: number, reach = 5): void {
  const { from, each, count } = STOREYS;
  const own = floorsAt(x, z);
  const low = Math.max(-99, ...own.filter((f) => f <= y));
  const high = Math.min(99, ...own.filter((f) => f > y));
  for (let n = 0; n < count; n++) {
    const [bottom, top] = [from + n * each + 0.01, from + (n + 1) * each - 0.01];
    const near = Math.max(bottom, Math.min(top, y));
    const gap = Math.abs(near - y);
    if (gap > reach || top < low - 0.4 || bottom > high - 0.5) continue;
    to.lamps.push(glim(x, near, z, color, (power * 0.72 * (1 - (gap / reach) ** 2) ** 1.5) / (1 + 0.055 * gap * gap), radius));
  }
}
export const seesLight = (a: Vec3, b: Vec3): boolean => isClear(SOLID, a, b);
export const HOOD_HALO = "#ffe9c4";
export const GAS = "#ffd9a6";

export const flame = (mesh: PaintMesh, x: number, y: number, z: number): void => mesh.lathe(x, y, z, [[0, 0], [0.034, 0.05], [0.022, 0.12], [0, 0.19]], fine(TONE.flame, { glow: 2.4 }), 6);
/** A gas lamp on a wall that looks along `turn`: a bracket, a cup and a flame, or the flame under a bell of glass. */
export function sconce(site: Site, x: number, y: number, z: number, turn: number, { hood = false, power = 1, radius = 9 } = {}): void {
  const { mesh } = site;
  const f = frameAt(mesh, x, y, z, turn);
  const iron = fine(TONE.iron, { id: mesh.freshId() });
  const brass = fine(TONE.brass, { id: mesh.freshId() });
  f.box(0, -0.24, 0.03, 0.15, 0.48, 0.06, iron, { bevel: 0.02 });
  f.bar([0, -0.14, 0.05], [0, -0.2, 0.2], 0.018, iron);
  f.bar([0, -0.2, 0.2], [0, -0.05, 0.29], 0.018, iron);
  const [cx, cy, cz] = f.at(0, -0.05, 0.29);
  mesh.lathe(cx, cy, cz, [[0.02, 0], [0.075, 0.05], [0.085, 0.08], [0.03, 0.08]], brass, 8);
  if (hood) flame(mesh, cx, cy + 0.09, cz);
  else (site as unknown as Hooded).flames.push([cx, cy + 0.09, cz]);
  if (hood) {
    // Ribs of iron around a bell, so that nobody takes it for any other lamp.
    mesh.lathe(cx, cy + 0.08, cz, [[0.13, 0], [0.16, 0.12], [0.13, 0.28], [0.05, 0.36]], fine(TONE.glass, { glow: 0.55 }), 10);
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2;
      mesh.wire([[0.14, 0.08], [0.175, 0.2], [0.145, 0.36], [0.04, 0.46]].map(([r, h]) => [cx + Math.sin(a) * r!, cy + h!, cz + Math.cos(a) * r!] as Vec3), 0.009, iron, 3);
    }
  }
  site.halos.push({ at: [cx, cy + 0.17, cz], size: hood ? 0.52 : 0.34, color: hex(hood ? HOOD_HALO : "#ff9d4a") });
  const lamps: Lights = { lamps: [], halos: site.halos };
  throwLight(lamps, f.at(0, 0.1, 0.5) as Vec3, GAS, power * (hood ? 1.15 : 1), radius);
  site.lamps.push(...lamps.lamps);
  if (hood) (site as unknown as Hooded).hooded.push(...lamps.lamps);
}

// ---------- Pieces ----------

/** A cloth that hangs in folds from a line, its lower edge uneven. Seen from both sides. */
export function drape(mesh: PaintMesh, f: Frame, x0: number, x1: number, top: number, low: number, look: Look, { folds = 6, deep = 0.09, torn = 0.12, next = (): number => 0.5 as number, rows = 4 } = {}): void {
  const n = folds * 2;
  const hem = Array.from({ length: n + 1 }, () => next() * torn);
  const p = (i: number, k: number): Vec3 => [x0 + ((x1 - x0) * i) / n, top + (low + hem[i]! * 1 - top) * k, (i % 2 ? 1 : -1) * deep * (0.45 + 0.55 * k)];
  const id = look.id ?? mesh.freshId();
  for (let i = 0; i < n; i++) for (let r = 0; r < rows; r++) {
    const four: readonly Vec3[] = [p(i, r / rows), p(i + 1, r / rows), p(i + 1, (r + 1) / rows), p(i, (r + 1) / rows)];
    // A finger thick: the ink around what moves would come through two sides that lie in one plane.
    const [front, back] = [0.012, -0.012].map((by) => four.map(([x, y, z]) => f.at(x, y, z + by)) as unknown as Four) as [Four, Four];
    const tone: Look = { ...look, id, color: scale(look.color, (i % 2 ? 1.1 : 0.86) * (1 - 0.12 * (r / rows))) };
    // Its folds do not turn from the light at all: with their true slant they would stand there in stripes. Their colour tells them.
    mesh.quad(front[3], front[2], front[1], front[0], tone, f.way(0, 0.12, 0.98));
    mesh.quad(back[0], back[1], back[2], back[3], { ...tone, color: scale(tone.color, 0.86) }, f.way(0, 0.12, -0.98));
  }
}
/** Brass stars, buttons and screws. */
export function knob(mesh: PaintMesh, [x, y, z]: Vec3, r: number, look: Look, sides = 7): void {
  mesh.lathe(x, y - r, z, [[0, 0], [r * 0.75, r * 0.3], [r, r], [r * 0.75, r * 1.7], [0, r * 2]], look, sides);
}
/** A railing of iron along a line on a floor that may slope. */
export function rail(mesh: PaintMesh, a: Vec3, b: Vec3, { high = 1.04, each = 0.48, look = fine(TONE.iron) } = {}): void {
  const long = Math.hypot(b[0] - a[0], b[2] - a[2]);
  const n = Math.max(1, Math.round(long / each));
  const id = mesh.freshId();
  const mine: Look = { ...look, id };
  const at = (k: number, up: number): Vec3 => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k + up, a[2] + (b[2] - a[2]) * k];
  mesh.bar(at(0, high), at(1, high), 0.036, { ...mine, color: scale(look.color, 1.7) }, 5);
  mesh.bar(at(0, 0.12), at(1, 0.12), 0.022, mine, 4);
  mesh.bar(at(0, high - 0.18), at(1, high - 0.18), 0.016, mine, 4);
  for (let i = 0; i <= n; i++) mesh.bar(at(i / n, 0), at(i / n, high), i % 6 ? 0.012 : 0.026, mine, i % 6 ? 3 : 5);
}
export { face, type Four, type Frame, frameAt, mixTone, ROOM, scale, type Site, Skin };
