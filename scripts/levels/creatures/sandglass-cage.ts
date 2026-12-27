import { blend, hex, type Look, PaintMesh, type Rgb, scale, type Vec3 } from "../../../src/ui/campaign/town/mesh";
import { lerp, loft, type Part, ring } from "../../arena/creatures/rig";
import { rounds, skinned } from "./formalin-paint";
import { BULBS, type Bulb, DEEP, EIGHT, GLASS, glassAt, levelsOf, NECK, tipsOf, TWIST } from "./sandglass-rig";
import { paint, SIDES, TURN } from "./terror-kit";

/** The body of the Sandglass: its plates and columns, the glass between them, and the sand in it. */

export const BRASS = {
  dark: paint("#3e2a14"), low: paint("#5c4122"), mid: paint("#7c5a30"), light: paint("#9f7a43"), edge: paint("#c8a468"), hollow: paint("#1d130c"),
} as const;
const WALL = { deep: hex("#33413e"), mid: hex("#5c706a"), pale: hex("#9db3a9"), edge: hex("#c4d8cd"), shine: hex("#eef7ea") } as const;
const SAND = { top: hex("#ffc562"), light: hex("#ffb43c"), mid: hex("#f7a127"), low: hex("#d97f16") } as const;

export function piece(list: Part[], bone: string, lit: Part["lit"] = "plain", bend?: Part["bend"]): PaintMesh {
  const mesh = new PaintMesh();
  list.push({ bone, lit, mesh, ...(bend && { bend }) });
  return mesh;
}
/** A round thing about an upright line, lowest ring first: [up, radius]. */
export const turned = (mesh: PaintMesh, x: number, z: number, rows: readonly (readonly [number, number])[], look: Look | ((ring: number, side: number) => Look), sides: number, twist = 0): void =>
  loft(mesh, rows.map(([y, r]) => ring([x, y, z], r, r, sides, twist)), look);
/** The sheen of turned metal: broad lights and shades that pass into one another on the way round. */
const SHEEN = [BRASS.low, BRASS.mid, BRASS.mid, BRASS.light, BRASS.edge, BRASS.light, BRASS.mid, BRASS.mid, BRASS.low, BRASS.mid];
const worn = (i: number, seed = 0): Look => SHEEN[(i + seed) % SHEEN.length]!;

export function plates(list: Part[]): void {
  const mesh = piece(list, "body");
  // Rounds where something stands on them, so that the dark of that corner does not spread over all of a plate; and a groove on the top.
  const plate = (rows: readonly (readonly [number, number])[], rim: number, seed: number): void => turned(mesh, 0, 0, rows, (r, i) => (r === rim ? worn(i, seed) : Math.abs(r - rim) === 1 ? (i % 3 ? BRASS.edge : BRASS.light) : rows[r]![0] === 1.697 ? BRASS.low : (i + seed) % 10 === 3 || (i + seed) % 10 === 4 ? BRASS.light : BRASS.mid), 20);
  plate([[0.793, 0.1], [0.793, 0.282], [0.802, 0.29], [0.838, 0.29], [0.846, 0.283], [0.846, 0.19]], 2, 1);
  plate([[1.634, 0.19], [1.634, 0.283], [1.642, 0.29], [1.69, 0.29], [1.7, 0.282], [1.7, 0.238], [1.697, 0.232], [1.697, 0.204], [1.7, 0.198], [1.7, 0.06]], 2, 4);
  // The dark collars that hold the glass.
  for (const [y0, y1] of [[0.846, 0.907], [1.577, 1.636]] as const) turned(mesh, 0, 0, [[y0, 0.18], [y0 + 0.006, 0.184], [y1 - 0.006, 0.184], [y1, 0.18]], (r, i) => (r === 1 ? (i % 5 === 1 ? BRASS.mid : BRASS.low) : i % 2 ? BRASS.mid : BRASS.low), 16);
  const rows = [[0.846, 0.026], [0.88, 0.018], [1, 0.018], [1.13, 0.026], [1.2, 0.029], [1.216, 0.017], [1.23, 0.028], [1.246, 0.031], [1.262, 0.028], [1.276, 0.017], [1.29, 0.029], [1.35, 0.026], [1.5, 0.017], [1.58, 0.019], [1.634, 0.028]] as const;
  for (const x of SIDES) for (const z of SIDES) turned(mesh, x * 0.19, z * 0.19, rows, (r, i) => (r >= 5 && r <= 8 ? (i % 2 ? BRASS.edge : BRASS.light) : r === 4 || r === 9 ? BRASS.low : [BRASS.light, BRASS.mid, BRASS.low, BRASS.mid, BRASS.light, BRASS.edge][i]!), 6, 0.3);
}

/** The outline of one bulb, lowest round first, `out` further out than the glass. */
const bulbRows = (bulb: Bulb, out: number, from = 0): Vec3[][] => {
  const rows = GLASS.filter(([h]) => h >= from).map(([h, r]) => [NECK + BULBS[bulb] * h, Math.max(0.004, r + out)] as const);
  return rounds(bulb === "up" ? rows : [...rows].reverse(), EIGHT, TWIST);
};
/**
 * Clear glass: only its far side is painted, seen from within, so that one looks into it from wherever one stands. A pale rim lies just
 * outside, where one looks along the thickness of the wall, and light runs down a few of its edges on the near side.
 */
export function glass(list: Part[]): void {
  const [wall, rim, light] = [piece(list, "glass", "crack"), piece(list, "glass", "crack"), piece(list, "glass", "crack")];
  for (const bulb of ["up", "low"] as const) {
    skinned(wall, bulbRows(bulb, -0.002), (r, i, [, y]) => {
      const far = Math.abs(y - NECK) / DEEP;
      return blend(blend(WALL.deep, WALL.mid, 0.25 + 0.55 * far), WALL.pale, 0.24 * (i % 2) + 0.12 * Math.sin(r * 2.1 + i));
    }, { inside: true, down: true });
    skinned(rim, bulbRows(bulb, 0.0045), (r, i) => blend(WALL.pale, WALL.edge, 0.4 + 0.3 * Math.sin(i * 1.9 + r)), { inside: true, down: true });
    // Its end, for whoever looks along it.
    skinned(wall, bulb === "up" ? rounds([[NECK + DEEP, 0.15], [NECK + DEEP, 0]], EIGHT, TWIST) : rounds([[NECK - DEEP, 0], [NECK - DEEP, 0.15]], EIGHT, TWIST), () => WALL.deep, { inside: true, down: true });
    for (let i = 0; i < EIGHT; i++) {
      const a = TWIST + (i / EIGHT) * TURN;
      const strong = [0.95, 0.4, 0.55, 0.35, 0.9, 0.4, 0.6, 0.35][i]!;
      const at = (h: number, off: number): Vec3 => {
        const r = glassAt(h) + 0.005;
        const b = a + off / Math.max(0.05, r);
        return [Math.sin(b) * r, NECK + BULBS[bulb] * h, Math.cos(b) * r];
      };
      const run = (hs: readonly number[], wide: number, shift: number): void => {
        const rows = hs.map((h, n) => { const w = wide * Math.sin(Math.PI * (0.12 + 0.76 * (n / (hs.length - 1)))); return [at(h, shift - w), at(h, shift + w)]; });
        skinned(light, bulb === "up" ? rows : [...rows].reverse(), (_, k) => blend(WALL.mid, WALL.shine, strong * (k ? 0.7 : 1)), { closed: false, down: true });
      };
      run([0.05, 0.1, 0.15, 0.21, 0.265], 0.0022 + 0.0022 * strong, 0);
      run([0.265, 0.3, 0.328], 0.002 + 0.0015 * strong, 0);
      // A broad gleam on two of its sides.
      if (i === 7 || i === 3) run([0.165, 0.2, 0.235, 0.255], 0.0085, 0.052);
    }
  }
}

/** The sand: every round of it hangs on a bone of its own, which slides along the glass and grows as wide as that is there. */
export function sand(list: Part[]): void {
  for (const bulb of ["up", "low"] as const) {
    const [levels, tips] = [levelsOf(bulb), tipsOf(bulb)];
    const every = [...levels.map(({ bone, y }) => ({ bone, y, tip: false })), ...tips.map(({ bone, y }) => ({ bone, y, tip: true }))];
    const mesh = piece(list, levels[0]!.bone, "weak", ([x, y, z]) => {
      const tip = Math.hypot(x, z) < 1e-5;
      return { bone: every.filter((one) => one.tip === tip).reduce((a, b) => (Math.abs(a.y - y) < Math.abs(b.y - y) ? a : b)).bone, share: 1 };
    });
    const up = [...levels].sort((a, b) => a.y - b.y);
    const rows = rounds([[up[0]!.y, 0], ...up.map(({ y, r }) => [y, r] as const), [up.at(-1)!.y, 0]], EIGHT, TWIST);
    // Which end is a surface depends on how it stands: both are pale.
    skinned(mesh, rows, (r, i): Rgb => (r <= 0 || r >= rows.length - 1 ? SAND.top : r === 1 || r === rows.length - 2 ? SAND.light : blend(blend(SAND.mid, SAND.low, 0.55 * ((i * 3) % 4 === 0 ? 1 : 0.2)), SAND.light, 0.25 * Math.sin(r * 1.7 + i * 2.3) ** 2)));
    const falls = piece(list, `thread-${bulb}`, "weak");
    const end = NECK + BULBS[bulb] * DEEP;
    const line = [[NECK, 0.0075], [lerp(NECK, end, 0.5), 0.006], [end, 0.0075]] as const;
    skinned(falls, rounds(bulb === "up" ? line : [...line].reverse(), 5), (r) => (r === 1 ? SAND.top : scale(SAND.top, 1.1)));
  }
}
