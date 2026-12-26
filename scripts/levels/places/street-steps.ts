import { ALLEY, BASIN, FENCE, FOUNTAIN, type Frame, put, SHEETS, SLANTS, STAIR, STEPS, STOOP, STREET, YARD } from "../../../src/levels/places/street-plan";
import { blend, FINE_STROKES, hex, LONG_STROKES, type Look, PaintMesh, random, scale, Skin, type Vec3 } from "../../../src/ui/campaign/town/mesh";
import type { Line } from "./street-canvas";
import { cable, ground, inPlace, IRON, mover, movedTo, round, type Set_, sceneOf, settle } from "./street-kit";

/** Whatever goes up or down on the erased street: the basin of its fountain, the laundry stair, and the stoop that is drawn with chalk. */

/** Ground that is laid, stone by stone, over its own dark joints: `size` across and along the stretch, every other row shifted when it is `bond`. */
export function laid(set: Set_, frame: Frame, [s0, s1]: readonly [number, number], [f0, f1]: readonly [number, number], y: number, size: readonly [number, number], color: string, seed: number, { bond = true, gap = 0.02, vary = 0.3 } = {}): void {
  const next = random(seed);
  const base = hex(color);
  const kinds = [base, blend(base, hex("#8d8670"), 0.35), blend(base, hex("#55706e"), 0.4)] as const;
  ground(set, frame, [s0, s1], [f0, f1], y, { color: scale(base, 0.42), skin: Skin.stone, map: FINE_STROKES });
  const at = (side: number, forth: number): Vec3 => {
    const { x, z } = put(frame, side, forth);
    return [x, y + 0.003, z];
  };
  const [rows, columns] = [Math.max(1, Math.round((f1 - f0) / size[1])), Math.max(1, Math.round((s1 - s0) / size[0]))];
  const [d, w] = [(f1 - f0) / rows, (s1 - s0) / columns];
  for (let k = 0; k < rows; k++) {
    const shift = bond && k % 2 ? 0.5 : 0;
    for (let i = 0; i < columns + (shift ? 1 : 0); i++) {
      const [a, b] = [Math.max(s0, s0 + (i - shift) * w) + gap, Math.min(s1, s0 + (i + 1 - shift) * w) - gap];
      const [p, q] = [f0 + k * d + gap, f0 + (k + 1) * d - gap];
      if (b - a < 0.05) continue;
      // Corners are worn round, and no two alike.
      const jog = (): number => (next() - 0.5) * gap;
      set.mesh.quad(at(a + jog(), q + jog()), at(b + jog(), q + jog()), at(b + jog(), p + jog()), at(a + jog(), p + jog()), { color: scale(kinds[Math.floor(next() * 3)]!, 1 - vary / 2 + next() * vary), skin: Skin.stone, map: FINE_STROKES, id: 1 + ((i * 37 + k * 89 + seed) % 253) }, [0, 1, 0]);
    }
  }
}

const STONE: Look = { color: hex("#8b9c96"), skin: Skin.stone, map: FINE_STROKES };
/** A bare road under everything, with a hole where the basin of the fountain lies. */
export function roadOf(set: Set_, look: Look): void {
  const inner = ([[1, 1], [1, -1], [-1, -1], [-1, 1]] as const).map(([side, along]): Vec3 => {
    const { x, z } = put(STREET, side * BASIN.edge, 65 + along * BASIN.edge);
    return [x, 0, z];
  });
  const outer: Vec3[] = [[130, 0, 240], [130, 0, -45], [-60, 0, -45], [-60, 0, 240]];
  // From each side of the hole to a side of the world, in strips: what is out of sight is not drawn.
  const mix = (a: Vec3, b: Vec3, k: number): Vec3 => [a[0] + (b[0] - a[0]) * k, 0, a[2] + (b[2] - a[2]) * k];
  const named: Look = { ...look, id: set.mesh.freshId() };
  for (let i = 0; i < 4; i++) {
    const k = (i + 1) % 4;
    for (const [p, q] of [[0, 0.06], [0.06, 0.2], [0.2, 0.5], [0.5, 1]] as const) for (let n = 0; n < 4; n++) {
      const at = (far: number, along: number): Vec3 => mix(mix(inner[i]!, inner[k]!, along / 4), mix(outer[i]!, outer[k]!, along / 4), far);
      set.mesh.quad(at(q, n), at(q, n + 1), at(p, n + 1), at(p, n), named, [0, 1, 0]);
    }
  }
}
/** The basin: four slopes laid in courses, each with a lighter way down its middle, and a floor around the dry fountain. */
export function basinOf(set: Set_): void {
  const { deep, flat, edge } = BASIN;
  const next = random(811);
  const [low, y] = [hex("#7d9090"), (far: number): number => -deep + (deep * (far - flat)) / (edge - flat)];
  const long = Math.hypot(edge - flat, deep);
  for (let i = 0; i < 4; i++) {
    const { at, way } = mover({ ...FOUNTAIN, heading: STREET.turn + (i * Math.PI) / 2 });
    const up = way([0, (edge - flat) / long, -deep / long]);
    const slab = (a: number, b: number, p: number, q: number, lift: number, look: Look): void => {
      const spot = (u: number, far: number): Vec3 => at([Math.max(-far, Math.min(far, u)), y(far) + lift, far]);
      set.mesh.quad(spot(a, q), spot(b, q), spot(b, p), spot(a, p), look, up);
    };
    slab(-edge, edge, flat, edge, 0.004, { color: scale(low, 0.42), skin: Skin.stone, map: FINE_STROKES });
    const courses = 6;
    for (let k = 0; k < courses; k++) {
      const [p, q] = [flat + ((edge - flat) * k) / courses + 0.012, flat + ((edge - flat) * (k + 1)) / courses - 0.012];
      const wide = 1.08;
      for (let u = -Math.ceil(q / wide) * wide - (k % 2 ? wide / 2 : 0); u < q; u += wide) {
        const [a, b] = [Math.max(-q, u + 0.014), Math.min(q, u + wide - 0.014)];
        if (b - a < 0.06) continue;
        const middle = Math.abs((a + b) / 2) < 1.7;
        const tone = middle ? hex("#b4c4ba") : blend(low, hex(next() < 0.5 ? "#9aa698" : "#6f8c88"), 0.4);
        slab(a, b, p, q, 0.012, { color: scale(tone, 0.84 + next() * 0.28), skin: Skin.stone, map: FINE_STROKES, id: 1 + ((Math.round(u * 37) + k * 89 + i * 61 + 9000) % 253) });
      }
    }
    // The kerb around it, a little lighter than the square, so that its rim is seen from afar.
    for (let u = -edge - 0.36; u < edge - 0.1; u += 1.06) {
      const [a, b] = [u + 0.012, Math.min(edge, u + 1.06) - 0.012];
      set.mesh.quad(at([a, 0.034, edge + 0.36]), at([b, 0.034, edge + 0.36]), at([b, 0.034, edge]), at([a, 0.034, edge]), { ...STONE, color: scale(hex("#a9b8ae"), 0.86 + next() * 0.24), id: set.mesh.freshId() }, [0, 1, 0]);
    }
  }
  laid(set, STREET, [-flat, flat], [65 - flat, 65 + flat], -deep + 0.004, [0.93, 0.93], "#7c918f", 812, { gap: 0.02, vary: 0.24 });
  const { x, z } = FOUNTAIN;
  round(set, x, z, [2.3, 2.75], -deep + 0.016, { color: hex("#a2b7b0"), skin: Skin.paving }, 0, Math.PI * 2, 24);
}

/** Low steps along a slope of the rules, so many that none stands off from it by more than a finger. */
function flight(mesh: PaintMesh, [a, b]: readonly [number, number], [from, to]: readonly [number, number], y: number, rise: number, looks: { tread: Look; side: Look }): void {
  const count = Math.round(Math.abs(rise) / 0.095);
  const each = (to - from) / count;
  for (let i = 0; i < count; i++) {
    const [z0, z1, high] = [from + i * each, from + (i + 1) * each, y + (rise * (i + 0.5)) / count];
    // The edge of each step catches the light.
    mesh.quad([a, high, z1], [b, high, z1], [b, high, z0], [a, high, z0], { ...looks.tread, color: scale(looks.tread.color, 0.9 + ((i * 7) % 4) * 0.06), id: mesh.freshId() }, [0, 1, 0]);
    const [z, below] = [rise > 0 ? z0 : z1, Math.max(0, high - Math.abs(rise) / count - 0.001)];
    const face: Look = { ...looks.side, color: scale(looks.side.color, 1.15), id: mesh.freshId() };
    if (rise > 0) mesh.quad([b, below, z], [a, below, z], [a, high, z], [b, high, z], face, [0, 0, -1]);
    else mesh.quad([a, below, z], [b, below, z], [b, high, z], [a, high, z], face, [0, 0, 1]);
    mesh.quad([b, 0, z1], [b, 0, z0], [b, high, z0], [b, high, z1], looks.side, [1, 0, 0]);
    mesh.quad([a, 0, z0], [a, 0, z1], [a, high, z1], [a, high, z0], looks.side, [-1, 0, 0]);
  }
}

/** The laundry stair on his left in the court, and the slanting walls in the corners across from it. */
export function stairOf(set: Set_): void {
  const { inner, outer, from, to, ends, high, drop } = STAIR;
  laid(set, ALLEY, [4.95, outer + 0.15], [7.9, from + 0.1], 0.0145, [0.62, 0.62], "#6a746c", 814);
  const mesh = new PaintMesh();
  const [plaster, cap]: [Look, Look] = [{ color: hex("#6f8480"), skin: Skin.plaster, id: mesh.freshId() }, { ...STONE, color: hex("#a3aea2") }];
  const tread: Look = { color: hex("#9aa59a"), skin: Skin.stone, map: FINE_STROKES };
  flight(mesh, [inner - 0.15, outer + 0.12], [from, to], 0, high, { tread, side: plaster });
  // The landing: slabs on a wall of brick, with a dark arch where the coal used to lie.
  const [middle, deep] = [(to + ends) / 2, ends - to];
  mesh.box((drop + outer) / 2 + 0.06, 0, middle + 0.05, outer - drop + 0.12, high - 0.12, deep + 0.1, { color: hex("#7a5a50"), skin: Skin.brick }, "tb");
  mesh.box((drop + outer) / 2 + 0.04, high - 0.12, middle + 0.05, outer - drop + 0.16, 0.12, deep + 0.1, { ...cap, id: mesh.freshId() }, "bt");
  for (let i = 0; i < 4; i++) for (let k = 0; k < 3; k++) {
    const [w, d] = [(outer - drop + 0.16) / 4, (deep + 0.1) / 3];
    const [x, z] = [drop - 0.04 + i * w, to + k * d];
    mesh.quad([x + 0.012, high, z + d - 0.012], [x + w - 0.012, high, z + d - 0.012], [x + w - 0.012, high, z + 0.012], [x + 0.012, high, z + 0.012], { ...tread, color: scale(tread.color, 0.86 + ((i * 5 + k * 3) % 4) * 0.08), id: mesh.freshId() }, [0, 1, 0]);
  }
  mesh.quad([drop - 0.005, 0, middle - 0.7], [drop - 0.005, 0, middle + 0.7], [drop - 0.005, 1.15, middle + 0.5], [drop - 0.005, 1.15, middle - 0.5], { color: hex("#1b272c"), map: FINE_STROKES }, [-1, 0, 0]);
  // A wall beside the steps that grows with them.
  for (const [z, hd, tall] of [[12.3, 1.2, 1], [14.5, 1.1, 1.7]] as const) {
    mesh.box(inner - 0.3, 0, z, 0.36, tall - 0.08, hd * 2, { ...plaster, id: mesh.freshId() }, "tb");
    mesh.box(inner - 0.3, tall - 0.08, z, 0.44, 0.08, hd * 2 + 0.06, { ...cap, id: mesh.freshId() });
  }
  // Where the washing is hung out: a door, a basket, and pegs on a string.
  mesh.box(outer + 0.09, high, 17.6, 0.08, 2.1, 1, { color: hex("#35695f"), skin: Skin.wood }, "be");
  mesh.box(outer + 0.07, high + 2.1, 17.6, 0.14, 0.14, 1.3, { ...cap, id: mesh.freshId() }, "e");
  // Posts for the lines that used to end at a house.
  for (const sheet of SHEETS.slice(2)) mesh.bar([drop + 0.2, 0, sheet.forth], [drop + 0.2, 2.75, sheet.forth], 0.05, IRON, 6);
  for (const { side, forth, turn, hw, hd, high: tall } of SLANTS) {
    const wall = new PaintMesh();
    wall.box(0, 0, 0, hw * 2, tall - 0.1, hd * 2, { color: hex("#8fa09a"), skin: Skin.plaster }, "tb");
    wall.box(0, 0, 0, hw * 2 + 0.02, 0.9, hd * 2 + 0.03, { color: hex("#4f8088"), skin: Skin.paving }, "b");
    wall.box(0, tall - 0.1, 0, hw * 2 + 0.06, 0.1, hd * 2 + 0.08, { ...cap, id: wall.freshId() });
    settle(set, sceneOf(wall), { ...put(ALLEY, side, forth), heading: turn });
  }
  settle(set, sceneOf(mesh), inPlace(ALLEY, 0, 0));
  const line = (forth: number, side: number, y: number): void => {
    const [a, b] = [put(ALLEY, side, forth), put(ALLEY, -4.6, forth)];
    cable(set, [a.x, y, a.z], [b.x, 2.62, b.z], 0.12, 0.016);
  };
  line(SHEETS[1]!.forth, outer + 0.1, 2.9);
  for (const sheet of SHEETS.slice(2)) line(sheet.forth, drop + 0.2, 2.66);
}

/** The low wall across the yard, whitewashed long ago. */
export function fenceOf(set: Set_): void {
  const { forth, from, to, high } = FENCE;
  const mesh = new PaintMesh();
  const [long, middle] = [to - from, (from + to) / 2];
  mesh.box(middle, 0, forth, long, high - 0.09, 0.24, { color: hex("#8d9a90"), skin: Skin.plaster }, "tb");
  mesh.box(middle, 0, forth, long, 0.3, 0.27, { color: hex("#3f5c5c"), skin: Skin.plaster }, "b");
  mesh.box(middle, high - 0.09, forth, long + 0.04, 0.09, 0.32, { ...STONE, color: hex("#a3b0a4") });
  for (let i = 0; i <= 6; i++) mesh.box(from + 0.16 + ((long - 0.32) * i) / 6, 0, forth, 0.32, high + 0.05, 0.34, { color: hex("#7c8c86"), skin: Skin.stone, map: FINE_STROKES });
  settle(set, sceneOf(mesh), inPlace(YARD, 0, 0));
}

/** The pieces of the stoop, one for each of `STEPS`, as they stand in the world: stone as chalk would have it. */
export function stoopPieces(): PaintMesh[] {
  const tread: Look = { color: hex("#aebbb0"), skin: Skin.stone, map: LONG_STROKES };
  const side: Look = { color: hex("#5f7a7c"), skin: Skin.stone, map: LONG_STROKES };
  return STEPS.map(({ a, b, from, to, y, rise }) => {
    const mesh = new PaintMesh();
    if (rise) flight(mesh, [a, b], [from, to], y, rise, { tread, side: { ...side, id: mesh.freshId() } });
    else {
      mesh.box((a + b) / 2, 0, (from + to) / 2, b - a, y - 0.1, to - from, side, "tbe");
      mesh.box((a + b) / 2, y - 0.1, (from + to) / 2, b - a + 0.08, 0.1, to - from, { ...tread, id: mesh.freshId() }, "te");
      for (let i = 0; i < 3; i++) for (let k = 0; k < 4; k++) {
        const [w, d] = [(b - a) / 3, (to - from) / 4];
        const [x, z] = [a + i * w, from + k * d];
        mesh.quad([x + 0.015, y, z + d - 0.015], [x + w - 0.015, y, z + d - 0.015], [x + w - 0.015, y, z + 0.015], [x + 0.015, y, z + 0.015], { ...tread, color: scale(tread.color, 0.88 + ((i * 5 + k * 3) % 4) * 0.07), id: mesh.freshId() }, [0, 1, 0]);
      }
    }
    return movedTo(mesh, inPlace(YARD, 0, 0));
  });
}
const CHALK = [0.86, 0.92, 0.88] as const;
const yard = (side: number, y: number, forth: number): Vec3 => {
  const { x, z } = put(YARD, side, forth);
  return [x, y, z];
};
/** Where the stoop is going to stand, drawn on the ground: `share` of it, from the near end on. */
export function stoopPlan(share: number): Line[] {
  const [near, far] = [STEPS[0]!.from, STEPS.at(-1)!.to];
  const up = near + (far - near) * share;
  const line = (a: readonly [number, number], b: readonly [number, number]): Line[] => {
    // It is drawn along the yard, so whatever lies beyond the hand is not there yet.
    if (a[1] >= up) return [];
    const k = b[1] > up ? (up - a[1]) / (b[1] - a[1]) : 1;
    return [{ a: yard(a[0], 0.036, a[1]), b: yard(a[0] + (b[0] - a[0]) * k, 0.036, a[1] + (b[1] - a[1]) * k), flat: true, wide: 0.055, color: CHALK }];
  };
  return STEPS.flatMap(({ a, b, from, to, rise }) => {
    const count = rise ? 7 : 1;
    return [...line([a, from], [a, to]), ...line([b, from], [b, to]), ...Array.from({ length: count }, (_, i) => line([a, from + ((to - from) * i) / count], [b, from + ((to - from) * i) / count + 0.02])).flat()];
  });
}
/** The chalk that stays on the edges of a piece once it stands. */
export function stoopEdges(i: number): Line[] {
  const { a, b, from, to, y, rise } = STEPS[i]!;
  const top = rise ? y + rise : y;
  const lines: [Vec3, Vec3, boolean][] = [
    [yard(a, y + 0.03, from), yard(a, top + 0.03, to), true],
    // A line that stands quite upright has no side to it.
    [yard(a - 0.02, 0.05, to), yard(a - 0.02, top, to - 0.04), false],
  ];
  if (rise) lines.push([yard(b - 0.02, y + 0.03, from), yard(b - 0.02, top + 0.03, to), true]);
  else for (const z of [from + 0.03, to - 0.03]) lines.push([yard(a, y + 0.03, z), yard(b, y + 0.03, z), true]);
  return lines.map(([from_, to_, flat]) => ({ a: from_, b: to_, flat, wide: 0.05, color: CHALK }));
}
export const STOOP_MIDDLE = put(YARD, (STOOP.inner + STOOP.outer) / 2, 10);
