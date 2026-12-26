import { LAMPS, LEFT } from "../../../src/levels/places/bridge-plan";
import { FINE_STROKES, hex, type Look, random, type Vec3 } from "../../../src/ui/campaign/town/mesh";
import { between, P, plus, strut, tones } from "./bridge-iron";
import type { Site } from "./bridge-road";

/** What the town left behind on the promenade when the river came: a kiosk, a tea cart, a wall of sandbags, a boat on dry land, and the flags of its last feast. */

const paint = ({ mesh }: Site, color: string, more: Partial<Look> = {}): Look => ({ color: hex(color), id: mesh.freshId(), map: FINE_STROKES, ...more });

function kiosk(site: Site): void {
  const { mesh, stuff } = site;
  const { x, z, hw, hd } = LEFT.kiosk;
  const wood = tones(mesh, hex("#2f6f70"), { map: FINE_STROKES }, 0.14);
  const [front, back] = [x + hw, x - hw];
  mesh.box(x, 0, z, hw * 2, 0.16, hd * 2, stuff.stone(1), "b");
  // Boards all round; its front opens over a counter.
  for (let i = 0; i < 9; i++) {
    const at = z - hd + (i + 0.5) * ((hd * 2) / 9);
    mesh.box(back + 0.05, 0.16, at, 0.08, 2.2, (hd * 2) / 9 - 0.02, wood(i), "b");
    mesh.box(front - 0.05, 0.16, at, 0.08, 0.82, (hd * 2) / 9 - 0.02, wood(i + 9), "b");
  }
  for (const s of [-1, 1]) for (let i = 0; i < 6; i++) mesh.box(back + 0.1 + (i + 0.5) * 0.24, 0.16, z + s * (hd - 0.05), 0.22, 2.2, 0.08, wood(i + s * 5 + 20), "b");
  mesh.box(x, 0.3, z, hw * 1.6, 1.9, hd * 1.7, paint(site, "#16292f"), "b");
  mesh.box(front + 0.02, 0.98, z, 0.42, 0.07, hd * 2 + 0.06, stuff.plank(2), "");
  for (const s of [-1, 1]) mesh.box(front - 0.02, 0.16, z + s * (hd - 0.04), 0.12, 2.2, 0.12, wood(40 + s), "b");
  // The shutter has come down on one side only.
  for (let i = 0; i < 7; i++) {
    const [y, lean] = [2.2 - i * 0.12, i * 0.035];
    strut(mesh, [front, y, z - hd + 0.12], [front, y - lean * 2.2, z + hd - 0.12], 0.05, 0.105, stuff.iron(i), [1, 0, 0]);
  }
  // Newspapers of that night, still on their strings, and one lot blown down.
  const papers = ["#d8d2ba", "#b9a98a", "#c9c7b4", "#a96a4c", "#7fa39c"];
  for (let i = 0; i < 7; i++) mesh.turnedBox(front + 0.05, 1.05, z - 1.05 + i * 0.34, 0.2, 0.035 + (i % 3) * 0.05, 0.26, i * 0.7, paint(site, papers[i % 5]!));
  mesh.wire([[front + 0.03, 0.86, z - hd + 0.1], [front + 0.03, 0.82, z], [front + 0.03, 0.86, z + hd - 0.1]], 0.01, stuff.dark(1), 3);
  for (let i = 0; i < 6; i++) {
    if (i === 3) continue;
    const at = z - 1.02 + i * 0.4;
    const cloth = paint(site, papers[(i * 2) % 5]!, { sway: ([, y]) => Math.max(0, 0.84 - y) * 0.12 });
    mesh.quad([front + 0.045, 0.42, at + 0.14], [front + 0.045, 0.42, at - 0.14], [front + 0.045, 0.84, at - 0.14], [front + 0.045, 0.84, at + 0.14], cloth, [1, 0, 0]);
    for (let k = 0; k < 3; k++) mesh.box(front + 0.05, 0.5 + k * 0.08, at, 0.006, 0.025, 0.2, stuff.dark(k), "");
  }
  // A roof with a scalloped edge, and a board with the name of a paper that nobody prints any more.
  mesh.box(x + 0.05, 2.36, z, hw * 2 + 0.44, 0.09, hd * 2 + 0.4, wood(3), "");
  mesh.box(x + 0.05, 2.45, z, hw * 2 + 0.1, 0.12, hd * 2 + 0.05, stuff.iron(3), "b");
  mesh.lathe(x, 2.57, z, [[0.5, 0], [0.34, 0.14], [0.12, 0.22], [0.08, 0.46], [0, 0.5]], stuff.lit(1), 8);
  for (let i = 0; i < 13; i++) mesh.box(front + 0.25, 2.2, z - hd - 0.12 + i * 0.236, 0.04, 0.18, 0.2, wood(i * 3 + 1), "");
  mesh.box(front + 0.2, 2.5, z, 0.06, 0.42, 1.9, paint(site, "#cdbf94"), "");
  const next = random(12);
  for (let u = -0.78; u < 0.8; u += 0.2) mesh.box(front + 0.235, 2.58 + next() * 0.05, z + u, 0.02, 0.24 - next() * 0.09, 0.05 + next() * 0.07, paint(site, "#7a2f2a"), "");
  // Its awning hangs from one end, and beats.
  for (let i = 0; i < 6; i++) {
    const cloth = paint(site, i % 2 ? "#b8b194" : "#8f3d35", { sway: ([, y]) => Math.max(0, 2.3 - y) * 0.16 });
    const [a, b] = [z - 1.1 + i * 0.32, z - 1.1 + (i + 1) * 0.32];
    const fall = (u: number): number => 2.02 - ((u - z + 1.1) / 1.92) ** 2 * 0.75;
    mesh.twoSided([front + 0.12, 2.32, a], [front + 0.12, 2.32, b], [front + 0.72 - i * 0.04, fall(b), b + 0.05], [front + 0.76 - i * 0.04, fall(a), a + 0.05], cloth);
  }
  site.shades.push({ x, z, hw, hd, high: 2.4 });
}

/** A tea cart that the wind has thrown on its side: one wheel stands in the air. */
function cart(site: Site): void {
  const { mesh, stuff } = site;
  const { x, z, hw, hd } = LEFT.cart;
  const wood = tones(mesh, hex("#a8662f"), { map: FINE_STROKES }, 0.16);
  // Its floor stands upright now, towards him, with the wheels on it; its open side lies towards the river.
  mesh.box(x - 0.35, 0, z, 0.09, 0.94, hd * 2, wood(1), "b");
  for (let i = 0; i < 5; i++) mesh.box(x - 0.3, 0.04 + i * 0.18, z, 0.03, 0.15, hd * 2 - 0.1, wood(i + 2), "");
  mesh.box(x + 0.15, 0, z, 0.95, 0.07, hd * 2, wood(9), "b");
  mesh.box(x + 0.12, 0.84, z, 0.9, 0.07, hd * 2, wood(4), "");
  for (const s of [-1, 1]) mesh.box(x + 0.12, 0.07, z + s * (hd - 0.05), 0.86, 0.77, 0.07, wood(6 + s), "");
  mesh.box(x + 0.1, 0.4, z, 0.8, 0.05, hd * 1.8, wood(12), "");
  mesh.box(x + 0.58, 0.86, z, 0.05, 0.1, hd * 2 + 0.06, paint(site, "#2f7d7c"), "");
  for (const side of [-1, 1]) {
    // Flat against its floor, the upper one still higher than the cart.
    const middle: Vec3 = [x - 0.55, side < 0 ? 0.42 : 0.62, z + side * 0.42];
    const rim = (a: number, r: number): Vec3 => [middle[0] + 0.05 * Math.sin(a), middle[1] + Math.sin(a) * r, middle[2] + Math.cos(a) * r];
    for (let i = 0; i < 16; i++) strut(mesh, rim((i / 16) * 6.283, 0.38), rim(((i + 1) / 16) * 6.283, 0.38), 0.05, 0.05, stuff.dark(i % 3), [1, 0, 0]);
    for (let i = 0; i < 8; i++) strut(mesh, middle, rim((i / 8) * 6.283, 0.37), 0.03, 0.03, wood(i + 15), [1, 0, 0]);
    mesh.bar(plus(middle, [0.2, 0, 0]), plus(middle, [-0.06, 0, 0]), 0.06, stuff.iron(1), 8);
  }
  // The urn has rolled against the planter; a few glasses did not break.
  const urn: Vec3 = [x + 0.25, 0.27, z];
  mesh.bar(plus(urn, [-0.1, 0, -0.32]), plus(urn, [0.12, 0.02, 0.2]), 0.2, paint(site, "#b98a45"), 12);
  mesh.bar(plus(urn, [0.12, 0.02, 0.2]), plus(urn, [0.16, 0.02, 0.32]), 0.12, paint(site, "#d9b26a"), 10);
  mesh.bar(plus(urn, [-0.12, 0, -0.32]), plus(urn, [-0.14, 0, -0.38]), 0.23, paint(site, "#8a6330"), 12);
  for (const [dx, dz] of [[-0.35, 0.5], [-0.1, 0.58], [-0.42, -0.45]] as const) mesh.lathe(x - dx, 0.44, z + dz, [[0.04, 0], [0.03, 0.05], [0.045, 0.11]], paint(site, "#8fc0b8"), 7);
  // Its canopy: two poles and a torn cloth that beats over the stones.
  const [from, to]: [Vec3, Vec3] = [[x + 0.5, 0.86, z - hd + 0.1], [x + 0.5, 0.86, z + hd - 0.1]];
  strut(mesh, from, plus(from, [0.2, 0.75, -0.1]), 0.04, 0.04, wood(5));
  strut(mesh, to, plus(to, [0.15, 0.4, 0.15]), 0.04, 0.04, wood(6));
  for (let i = 0; i < 6; i++) {
    const cloth = paint(site, i % 2 ? "#c9bf9c" : "#2e7f86", { sway: ([px]) => 0.02 + Math.max(0, px - x - 0.5) * 0.14 });
    const [p, q] = [between(plus(from, [0.2, 0.75, -0.1]), plus(to, [0.15, 0.4, 0.15]), i / 6), between(plus(from, [0.2, 0.75, -0.1]), plus(to, [0.15, 0.4, 0.15]), (i + 1) / 6)];
    const long = (k: number): number => 0.62 + 0.2 * Math.sin(k * 2.4);
    mesh.twoSided(p, q, plus(q, [long(i + 1), -0.22, 0.12]), plus(p, [long(i), -0.22, 0.12]), cloth);
  }
  site.shades.push({ x, z, hw, hd, high: 0.9 });
}

/** A boat that the river has set down on the promenade. */
function boat(site: Site): void {
  const { mesh, stuff } = site;
  const { x, z, hd, turn = 0 } = LEFT.boat;
  const [n, rows] = [9, 5];
  const [cr, sr, ct, st] = [Math.cos(0.3), Math.sin(0.3), Math.cos(turn), Math.sin(turn)];
  /** From along, across and up in the boat to where that lies, heeled over towards the rail. */
  const put = (a: number, u: number, y: number): Vec3 => {
    const [side, up] = [u * cr - y * sr, 0.13 + u * sr + y * cr];
    return [x + 0.06 + side * ct + a * st, Math.max(0.01, up), z - side * st + a * ct];
  };
  const hull = (i: number, k: number, side: number, inside = 0): Vec3 => {
    const [t, m] = [i / n, k / rows];
    const wide = 0.6 * Math.sin(Math.PI * (0.1 + 0.8 * t)) ** 0.7 * (i === 0 || i === n ? 0.12 : 1) - inside;
    return put((t - 0.5) * hd * 1.94 * (0.94 + 0.06 * m), side * Math.max(0, wide) * Math.sin(m * 1.5), 0.58 * m ** 1.7 + (t - 0.5) ** 2 * 0.55 * m + inside * 0.6);
  };
  const coats = [paint(site, "#6d3a2e"), paint(site, "#8a4334"), paint(site, "#cfc5a2"), paint(site, "#2b7476"), paint(site, "#36898a")];
  const inner = tones(mesh, hex("#8b6a45"), { map: FINE_STROKES }, 0.2);
  for (const side of [-1, 1]) for (let i = 0; i < n; i++) {
    for (let k = 0; k < rows; k++) {
      // Where it met the railing.
      if (side > 0 && (i === 5 || i === 6) && k === 2) continue;
      mesh.twoSided(hull(i, k, side), hull(i + 1, k, side), hull(i + 1, k + 1, side), hull(i, k + 1, side), coats[k]!);
      mesh.twoSided(hull(i, k, side, 0.05), hull(i + 1, k, side, 0.05), hull(i + 1, k + 1, side, 0.05), hull(i, k + 1, side, 0.05), inner(i + k * 3));
    }
    strut(mesh, hull(i, rows, side), hull(i + 1, rows, side), 0.07, 0.07, stuff.plank(i + side));
    if (i > 0) strut(mesh, hull(i, 1, side, 0.07), hull(i, rows, side, 0.07), 0.04, 0.05, stuff.plank(i + 4), [0, 0, 1]);
  }
  for (const a of [-1.05, 0.1, 1.15]) strut(mesh, put(a, -0.5, 0.36), put(a, 0.5, 0.36), 0.26, 0.04, stuff.plank(Math.round(a * 3) + 5), [0, 0, 1]);
  for (const i of [0, n]) strut(mesh, hull(i, 0, 1), plus(hull(i, rows, 1), [0, 0.12, 0]), 0.07, 0.09, stuff.plank(2), [1, 0, 0]);
  // One oar is left, over the side, and a rope that nobody holds.
  const [grip, blade]: [Vec3, Vec3] = [put(-0.9, -0.3, 0.55), put(1.2, 0.62, 0.62)];
  strut(mesh, grip, blade, 0.045, 0.045, stuff.plank(7));
  strut(mesh, blade, plus(blade, [0.1, 0.02, 0.4]), 0.13, 0.03, paint(site, "#cfc5a2"));
  const tied = hull(0, rows, 1);
  mesh.wire([tied, [tied[0] + 0.2, 0.05, tied[2] - 0.3], [tied[0] + 0.75, 0.03, tied[2] - 0.75], [tied[0] + 0.45, 0.03, tied[2] - 1.2], [tied[0] + 1, 0.03, tied[2] - 1.35]], 0.022, paint(site, "#a99a72"), 5);
  site.shades.push({ x, z, hw: LEFT.boat.hw, hd, high: 0.7 });
}

/** What they thought would keep the river out. */
function bags(site: Site): void {
  const { mesh } = site;
  const { x, z, hw, hd } = LEFT.bags;
  const sack = tones(mesh, hex("#8c8263"), { map: FINE_STROKES }, 0.2);
  const next = random(5);
  for (let row = 0; row < 4; row++) {
    const across = row < 2 ? 3 : 4 - row;
    const long = hd * 2 - row * 0.3;
    const n = Math.round(long / 0.56);
    for (let i = 0; i < n; i++) for (let k = 0; k < across; k++) {
      const [mx, my] = [x + (k - (across - 1) / 2) * 0.32 + (next() - 0.5) * 0.04, 0.11 + row * 0.165];
      const mz = z - long / 2 + (i + 0.5) * (long / n) + (next() - 0.5) * 0.06;
      const [lean, look] = [(next() - 0.5) * 0.06, sack(row * 9 + i * 3 + k)];
      // A sack: thick in its middle, tied at one end.
      const at = (m: number): Vec3 => [mx + lean * m, my, mz + m];
      mesh.bar(at(-0.27), at(-0.2), 0.1, look, 9);
      mesh.bar(at(-0.21), at(0.19), 0.15, look, 9);
      mesh.bar(at(0.18), at(0.24), 0.09, look, 9);
      mesh.bar(at(0.23), at(0.29), 0.05, look, 6);
    }
  }
  site.shades.push({ x, z, hw, hd, high: 0.65 });
}

/** Flags from lamp to lamp; one string has torn, and lies over the stones. */
function flags(site: Site): void {
  const { mesh, stuff } = site;
  const colors = ["#9c4a3c", "#c4b78c", "#3c8482", "#b07a36", "#5b6f9a"];
  const next = random(41);
  for (const side of [-1, 1]) {
    const row = LAMPS.filter(({ x }) => Math.sign(x) === side);
    row.slice(1).forEach((to, i) => {
      const from = row[i]!;
      const torn = side > 0 && i === 1;
      const at = (k: number): Vec3 => torn
        ? [from.x - 0.1 - 1.2 * Math.max(0, k - 0.42) - 0.15 * Math.sin(k * 9), Math.max(0.045, 3.5 * (1 - k / 0.42)), from.z + 0.1 + k * 4.6]
        : [from.x, 3.5 - Math.sin(k * Math.PI) * (0.62 + 0.2 * i), from.z + (to.z - from.z) * k];
      const n = 16;
      mesh.wire(Array.from({ length: n + 1 }, (_, k) => at(k / n)), 0.012, stuff.dark(1), 3);
      for (let k = 1; k < n; k++) {
        if (next() < 0.16) continue;
        const [a, b] = [at((k - 0.3) / n), at((k + 0.3) / n)];
        const lies = (a[1] + b[1]) / 2 < 0.35;
        const middle = between(a, b, 0.5);
        const tip: Vec3 = lies ? plus(middle, [-0.34, 0, 0.1]) : plus(middle, [-0.14, -0.36, 0.05]);
        mesh.tri(a, b, tip, [side, 0.2, 0], [side, 0.2, 0], [side, 0.2, 0], paint(site, colors[k % 5]!, lies ? {} : { sway: ([, y]) => Math.max(0, middle[1] - y) * 0.34 }));
        mesh.tri(b, a, tip, [-side, 0.2, 0], [-side, 0.2, 0], [-side, 0.2, 0], paint(site, colors[k % 5]!, lies ? {} : { sway: ([, y]) => Math.max(0, middle[1] - y) * 0.34 }));
      }
    });
  }
  // A notice on the barrier's post side: closed, long ago.
  const [x, z] = [3.7, 32.9];
  for (const s of [-1, 1]) strut(mesh, [x + s * 0.4, 0, z + 0.12], [x + s * 0.32, 1.35, z], 0.06, 0.05, stuff.plank(s + 3));
  mesh.box(x, 0.66, z - 0.02, 1.02, 0.6, 0.04, paint(site, "#c9bd95"), "");
  mesh.box(x, 1.02, z - 0.045, 0.94, 0.16, 0.02, paint(site, "#8f2f28"), "");
  for (const [y, wide] of [[0.88, 0.8], [0.76, 0.6]] as const) mesh.box(x - 0.05, y, z - 0.045, wide, 0.05, 0.02, { color: P.ironDark, id: mesh.freshId(), map: FINE_STROKES }, "");
}

export function buildQuay(site: Site): void {
  kiosk(site);
  cart(site);
  boat(site);
  bags(site);
  flags(site);
}
