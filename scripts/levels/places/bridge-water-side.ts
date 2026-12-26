import { HUB, SPAN } from "../../../src/levels/places/bridge-plan";
import { bush } from "../../../src/ui/campaign/town/kit";
import { Euler, Matrix4, Quaternion, Vector3 } from "three";
import { blend, FINE_STROKES, hex, type Look, PaintMesh, random, scale, Skin, STRIDE, type Vec3 } from "../../../src/ui/campaign/town/mesh";
import { glim } from "../mood";
import { between, girder, laced, lanternHead, P, palm, pier, planks, plus, railing, strut, type Stuff, stuffOf } from "./bridge-iron";
import { house } from "./bridge-houses";
import { flat, type Site, wear } from "./bridge-road";

/** Parts 4 to 6 of the Storm Bridge, as far as they stand still: the pier of the swinging span, the keeper's hut, the sunken deck and the far bank. */

const Z = HUB.z;
export const SUNK = -2.1;
export const DRY = -1.3;
export const FAR = -1;

/** The round pier on which the span turns, with its ring of rollers. */
function turntable({ mesh, stuff }: Site): void {
  const { x, z } = HUB;
  for (let i = 0; i < 4; i++) {
    const y = -3.9 + i * 0.62;
    const r = 6.1 - (i % 2) * 0.05;
    mesh.lathe(x, y, z, [[r, 0], [r, 0.59], [r - 0.3, 0.59]], { ...(i < 3 ? { ...stuff.stoneDark(i), color: blend(P.stoneDark, P.moss, 0.35) } : stuff.stone(i)), map: FINE_STROKES }, 36);
  }
  mesh.lathe(x, -1.42, z, [[6.4, 0], [6.4, 0.2], [4, 0.2]], { ...stuff.stoneLit(1), map: FINE_STROKES }, 36);
  mesh.lathe(x, -1.22, z, [[5.9, 0], [5.9, 0.12], [5, 0.12]], stuff.lit(1), 36);
  for (let i = 0; i < 20; i++) {
    const a = (i / 20) * Math.PI * 2;
    mesh.bar([x + Math.sin(a) * 5, -0.95, z + Math.cos(a) * 5], [x + Math.sin(a) * 5.75, -0.95, z + Math.cos(a) * 5.75], 0.16, stuff.dark(i), 8);
  }
  // Piles that keep ships off it, where neither its arms nor its legs pass.
  for (const [a, r] of [[2.2, 11], [2.58, 11.2], [5.34, 11], [5.72, 11.2]] as const) for (const [dx, dz] of [[0, 0], [0.55, 0.2], [0.2, 0.6]] as const) {
    const [px, pz] = [x + Math.sin(a) * r + dx, z + Math.cos(a) * r + dz];
    mesh.bar([px, -4, pz], [px - dx * 0.3, -0.55 - dx * 0.4, pz - dz * 0.3], 0.24, stuff.plank(Math.round(a * 7 + dx * 9)), 8);
  }
}

/** The yard behind the span, with the keeper's hut across it. */
export const HUT = { x0: 14, x1: 19.5, half: 2.2, door: 0.85, high: 2.8 } as const;
function yard(site: Site): void {
  const { mesh, stuff } = site;
  const [half, x1, n] = [4.5, 21.5, 12];
  const end = (z: number): number => HUB.x + Math.sqrt((SPAN.rim + 0.05) ** 2 - (z - Z) ** 2);
  for (let i = 0; i < n; i++) {
    const [a, b] = [Z - half + (2 * half * i) / n, Z - half + (2 * half * (i + 1)) / n];
    mesh.quad([end(b), 0, b], [x1, 0, b], [x1, 0, a], [end(a), 0, a], stuff.road(1), [0, 1, 0]);
    mesh.quad([end(b), 0.02, b], [end(b) + 0.34, 0.02, b], [end(a) + 0.34, 0.02, a], [end(a), 0.02, a], stuff.lit(i), [0, 1, 0]);
    mesh.quad([end(a), -0.8, a], [end(b), -0.8, b], [end(b), 0.02, b], [end(a), 0.02, a], stuff.iron(i));
  }
  for (const s of [-1, 1]) {
    const z = Z + s * half;
    girder(mesh, [12, -0.52, z + s * 0.12], [x1, -0.52, z + s * 0.12], 0.34, 0.95, stuff.iron, s);
    for (let x = 13; x < x1; x += 1) mesh.box(x, -0.94, z + s * 0.24, 0.07, 0.84, 0.05, stuff.lit(x), "b");
    railing(site.edge.mesh, site.edge.stuff, [12.1, 0, z], [x1, 0, z], { seed: 40 + s });
    railing(site.edge.mesh, site.edge.stuff, [16.7, 0, z], [16.7, 0, Z + s * HUT.half], { seed: 44 + s, every: 1.1 });
  }
  wear(site, 12.9, 21, Z - 4, Z + 4, 0, { cracks: 4, seed: 12 });
  pier(mesh, stuff, 17, Z, -1.05, 4.2, 1.2, "z", 2);
  hut(site);
  // Rope, crates and a boat-hook along the railing.
  for (const [x, z, r] of [[13.2, Z + 3.7, 0.36], [20.6, Z - 3.8, 0.4]] as const) for (let i = 0; i < 4; i++) mesh.lathe(x, i * 0.075, z, [[r - 0.12, 0.02], [r, 0], [r + 0.03, 0.04], [r, 0.08], [r - 0.12, 0.06]], { color: scale(P.rope, 0.85 + (i % 2) * 0.25), id: mesh.freshId(), map: FINE_STROKES }, 12);
  for (const [x, y, z, w, turn] of [[20.4, 0, Z + 3.6, 0.7, 0.2], [20.9, 0, Z + 2.8, 0.55, 0.7], [20.5, 0.6, Z + 3.5, 0.5, 0.5]] as const) crate(mesh, stuff, x, y, z, w, turn);
}
function crate(mesh: PaintMesh, stuff: Stuff, x: number, y: number, z: number, w: number, turn: number): void {
  mesh.turnedBox(x, y, z, w * 0.94, w * 0.84, w * 0.94, turn, stuff.plank(3));
  const [c, s] = [Math.cos(turn), Math.sin(turn)];
  for (const h of [0, 0.38, 0.72]) mesh.turnedBox(x, y + w * h, z, w, w * 0.14, w, turn, stuff.plank(Math.round(h * 9)));
  for (const [dx, dz] of [[-1, -1], [1, -1], [1, 1], [-1, 1]] as const) mesh.turnedBox(x + ((dx * c + dz * s) * w) / 2, y, z + ((dz * c - dx * s) * w) / 2, 0.06, w * 0.86, 0.06, turn, stuff.plank(5));
}

function hut(site: Site): void {
  const { mesh, stuff } = site;
  const { x0, x1, half, door, high } = HUT;
  const [xm, long] = [(x0 + x1) / 2, x1 - x0];
  // Boards outside, painted once, and paper inside, where it is warm.
  const board = (n: number): Look => ({ color: scale(hex("#6f9488"), 0.82 + ((n * 3) % 5) * 0.08), id: 60 + (n % 5), map: FINE_STROKES, skin: Skin.wood });
  const inner: Look = { color: hex("#8f9a80"), skin: Skin.plaster, id: mesh.freshId() };
  const trim: Look = { color: hex("#d5cba8"), id: mesh.freshId(), map: FINE_STROKES };
  const side = (z: number, out: 1 | -1, from: number, to: number, y0: number, y1: number): void => {
    for (let y = y0, i = 0; y < y1 - 0.02; y += 0.2, i++) strut(mesh, [from, y + 0.1, z + out * 0.05], [to, y + 0.1, z + out * 0.05], 0.05, Math.min(0.215, y1 - y + 0.015), board(i + Math.round(y * 3)));
    const [a, b] = out > 0 ? [to, from] : [from, to];
    mesh.quad([a, y0, z - out * 0.06], [b, y0, z - out * 0.06], [b, y1, z - out * 0.06], [a, y1, z - out * 0.06], inner);
  };
  const wall = (x: number, out: 1 | -1, from: number, to: number, y0: number, y1: number): void => {
    for (let y = y0, i = 0; y < y1 - 0.02; y += 0.2, i++) strut(mesh, [x + out * 0.05, y + 0.1, from], [x + out * 0.05, y + 0.1, to], 0.05, Math.min(0.215, y1 - y + 0.015), board(i + 2 + Math.round(y * 3)));
    const [a, b] = out > 0 ? [from, to] : [to, from];
    mesh.quad([x - out * 0.06, y0, a], [x - out * 0.06, y0, b], [x - out * 0.06, y1, b], [x - out * 0.06, y1, a], inner);
  };
  side(Z - half, -1, x0, x1, 0, high);
  side(Z + half, 1, x0, x1, 0, 0.95);
  side(Z + half, 1, x0, x1, 2.1, high);
  for (const [x, out] of [[x0, -1], [x1, 1]] as const) {
    wall(x, out, Z - half, Z - door, 0, high);
    wall(x, out, Z + door, Z + half, 0, high);
    wall(x, out, Z - door, Z + door, 2.15, high);
    // The frame of the doorway, and the door he came in by, hooked back. The other one moves.
    for (const s of [-1, 1]) mesh.box(x, 0, Z + s * (door + 0.03), 0.26, 2.2, 0.08, trim, "b");
    mesh.box(x, 2.12, Z, 0.26, 0.1, door * 2 + 0.24, trim, "");
    mesh.box(x + out * 0.05, 0, Z, 0.4, 0.03, door * 2, stuff.plank(2), "b");
    if (out > 0) continue;
    for (let i = 0; i < 4; i++) mesh.box(x + out * 0.13, 0.06, Z - door - 0.2 - i * 0.24, 0.05, 2, 0.225, { color: scale(hex("#4d8a86"), 0.85 + (i % 2) * 0.25), id: 66 + i, map: FINE_STROKES }, "");
    for (const y of [0.35, 1.6]) mesh.box(x + out * 0.165, y, Z - door - 0.56, 0.03, 0.12, 0.94, { color: hex("#3a6b69"), id: mesh.freshId(), map: FINE_STROKES }, "");
  }
  for (const [x, z] of [[x0, -half], [x0, half], [x1, -half], [x1, half]] as const) mesh.box(x, 0, Z + z, 0.2, high, 0.2, trim, "b");
  // A long window to the right, as far as the river can be watched.
  for (let i = 0; i <= 5; i++) mesh.box(x0 + (long * i) / 5, 0.95, Z + half, 0.07, 1.15, 0.12, trim, "");
  for (const y of [0.92, 1.52, 2.08]) mesh.box(xm, y, Z + half, long, y === 1.52 ? 0.04 : 0.08, y === 0.92 ? 0.3 : 0.1, trim, "");
  // Floor, ceiling, and a roof of tin that the rain drums on.
  for (let i = 0; i < 14; i++) mesh.box(xm, 0, Z - half + 0.16 + i * 0.313, long - 0.1, 0.014, 0.29, { color: scale(hex("#9a7653"), 0.82 + ((i * 5) % 4) * 0.12), id: 70 + (i % 4), map: FINE_STROKES }, "b");
  mesh.quad([x0, high, Z - half], [x1, high, Z - half], [x1, high, Z + half], [x0, high, Z + half], { color: hex("#8c6c4a"), skin: Skin.wood, id: mesh.freshId() }, [0, -1, 0]);
  for (let x = x0 + 0.7; x < x1; x += 1.35) mesh.box(x, high - 0.14, Z, 0.12, 0.14, half * 2 - 0.34, { color: hex("#6b4f38"), id: mesh.freshId(), map: FINE_STROKES }, "t");
  // Slanted boards in the corners and under the ceiling: the light of the lamps ends a hand's breadth before a wall, and left a black edge there.
  const slant = (a: Vec3, b: Vec3, c: Vec3, d: Vec3, look: Look): void => {
    const [u, v] = [new Vector3(...b).sub(new Vector3(...a)), new Vector3(...c).sub(new Vector3(...a))];
    if (u.cross(v).dot(new Vector3(xm - a[0], 1.4 - a[1], Z - a[2])) > 0) mesh.quad(a, b, c, d, look);
    else mesh.quad(d, c, b, a, look);
  };
  const [ix, iz, leg] = [long / 2 - 0.05, half - 0.05, 0.3];
  for (const s of [-1, 1]) {
    slant([x0, high - leg, Z + s * iz], [x1, high - leg, Z + s * iz], [x1, high, Z + s * (iz - leg)], [x0, high, Z + s * (iz - leg)], trim);
    slant([xm + s * ix, high - leg, Z - half], [xm + s * ix, high - leg, Z + half], [xm + s * (ix - leg), high, Z + half], [xm + s * (ix - leg), high, Z - half], trim);
    for (const e of [-1, 1]) {
      const [near, far]: [Vec3, Vec3] = [[xm + s * ix, 0, Z + e * (iz - leg)], [xm + s * (ix - leg), 0, Z + e * iz]];
      slant(near, far, [far[0], high, far[2]], [near[0], high, near[2]], inner);
    }
  }
  const [eave, ridge, over] = [high - 0.02, high + 1.25, 0.42];
  const tin = (n: number): Look => ({ color: scale(hex("#6f8c8c"), 0.78 + ((n * 7) % 5) * 0.1), id: 75 + (n % 5), map: FINE_STROKES });
  const sheets = 9;
  for (let i = 0; i < sheets; i++) {
    const [a, b] = [x0 - over + ((long + over * 2) * i) / sheets, x0 - over + ((long + over * 2) * (i + 1)) / sheets];
    for (const s of [-1, 1]) {
      const [low, top]: [Vec3, Vec3] = [[a, eave - 0.16, Z + s * (half + over)], [a, ridge, Z]];
      const [low2, top2]: [Vec3, Vec3] = [[b, eave - 0.16, Z + s * (half + over)], [b, ridge, Z]];
      if (s > 0) mesh.quad(low, low2, top2, top, tin(i));
      else mesh.quad(low2, low, top, top2, tin(i + 2));
      mesh.quad(...((s > 0 ? [top, top2, low2, low] : [top2, top, low, low2]) as [Vec3, Vec3, Vec3, Vec3]), { color: hex("#4a4038"), id: 80 });
      strut(mesh, [a, eave - 0.13, Z + s * (half + over)], [a, ridge + 0.03, Z], 0.06, 0.05, tin(i + 1));
    }
  }
  strut(mesh, [x0 - over, ridge + 0.02, Z], [x1 + over, ridge + 0.02, Z], 0.3, 0.07, tin(3));
  for (const [x, out] of [[x0, -1], [x1, 1]] as const) for (let i = 0; i < 6; i++) {
    const [y, w] = [high + i * 0.2, half * (1 - i / 6.2)];
    strut(mesh, [x + out * 0.05, y + 0.1, Z - w], [x + out * 0.05, y + 0.1, Z + w], 0.05, 0.215, board(i));
  }
  mesh.lathe(15, high + 0.5, Z - 1.35, [[0.11, 0], [0.11, 1.35], [0.2, 1.4], [0.2, 1.46], [0, 1.66]], stuff.dark(1), 8);

  // What he left: a bed, a stove that is still warm, the tide tables, a coat.
  const bed = Z - half + 0.5;
  mesh.box(15.3, 0.28, bed, 1.9, 0.08, 0.76, stuff.plank(1), "");
  for (const x of [14.38, 16.22]) for (const z of [bed - 0.34, bed + 0.34]) mesh.box(x, 0, z, 0.06, x < 15 ? 0.8 : 0.55, 0.06, stuff.dark(1), "b");
  mesh.box(15.3, 0.36, bed, 1.84, 0.12, 0.72, { color: hex("#c9bb98"), id: mesh.freshId(), map: FINE_STROKES }, "b");
  mesh.box(15.62, 0.47, bed, 1.2, 0.05, 0.76, { color: hex("#94473c"), id: mesh.freshId(), map: FINE_STROKES }, "b");
  for (let i = 0; i < 3; i++) mesh.box(15.3 + i * 0.32, 0.475, bed, 0.07, 0.05, 0.765, { color: hex("#d3a75d"), id: mesh.freshId(), map: FINE_STROKES }, "b");
  mesh.box(14.62, 0.47, bed, 0.36, 0.1, 0.5, { color: hex("#e0d7bd"), id: mesh.freshId(), map: FINE_STROKES }, "b");
  const stove = { x: 17.35, z: Z - half + 0.42 };
  mesh.box(stove.x, 0.14, stove.z, 0.56, 0.6, 0.46, stuff.dark(2), "");
  mesh.box(stove.x, 0.74, stove.z, 0.64, 0.05, 0.54, stuff.iron(1), "");
  for (const x of [-0.22, 0.22]) for (const z of [-0.17, 0.17]) mesh.box(stove.x + x, 0, stove.z + z, 0.05, 0.14, 0.05, stuff.dark(1), "b");
  mesh.box(stove.x, 0.3, stove.z + 0.235, 0.26, 0.2, 0.02, { color: hex("#ff9d4a"), glow: 1.5, id: mesh.freshId(), map: FINE_STROKES }, "b");
  for (const x of [-0.07, 0, 0.07]) mesh.box(stove.x + x, 0.3, stove.z + 0.25, 0.02, 0.2, 0.015, stuff.dark(1), "b");
  mesh.lathe(stove.x - 0.05, 0.79, stove.z, [[0.06, 0], [0.13, 0.03], [0.13, 0.12], [0.06, 0.2], [0.02, 0.24]], { color: hex("#5f8f93"), id: mesh.freshId(), map: FINE_STROKES }, 9);
  mesh.wire([[stove.x + 0.16, 0.78, stove.z - 0.1], [stove.x + 0.16, 2.1, stove.z - 0.1], [15.2, 2.5, stove.z - 0.1], [15, high, Z - 1.35]], 0.06, stuff.dark(3), 7);
  // The desk under the window.
  const desk = Z + half - 0.4;
  mesh.box(18, 0.72, desk, 1.6, 0.05, 0.62, stuff.plank(4), "");
  for (const x of [17.28, 18.72]) mesh.box(x, 0, desk, 0.06, 0.72, 0.5, stuff.plank(2), "tb");
  mesh.turnedBox(17.8, 0.77, desk, 0.44, 0.025, 0.3, 0.15, { color: hex("#efe4c4"), id: mesh.freshId(), map: FINE_STROKES });
  mesh.turnedBox(18.34, 0.77, desk + 0.1, 0.18, 0.05, 0.24, -0.3, { color: hex("#7a3d35"), id: mesh.freshId(), map: FINE_STROKES });
  mesh.lathe(18.55, 0.77, desk - 0.05, [[0.035, 0], [0.045, 0.1]], { color: hex("#d9d2b8"), id: mesh.freshId(), map: FINE_STROKES }, 8);
  mesh.box(18, 0, desk - 0.62, 0.38, 0.44, 0.36, stuff.plank(5), "b");
  // Tide tables, a clock that has stopped, a shelf, a coat and a ring for whoever falls.
  const back = Z - half + 0.075;
  for (const [x, y, w, h, color] of [[18.5, 1.3, 0.5, 0.66, "#e4d9b5"], [18.98, 1.42, 0.3, 0.42, "#a9c0b4"], [15.2, 1.35, 0.7, 0.46, "#6f93a0"]] as const) {
    mesh.box(x, y, back, w + 0.05, h + 0.05, 0.02, stuff.plank(1), "");
    mesh.quad([x - w / 2, y + 0.025, back + 0.02], [x + w / 2, y + 0.025, back + 0.02], [x + w / 2, y + h, back + 0.02], [x - w / 2, y + h, back + 0.02], { color: hex(color), id: mesh.freshId(), map: FINE_STROKES });
  }
  for (let i = 0; i < 6; i++) mesh.box(18.5, 1.4 + i * 0.085, back + 0.022, 0.38, 0.015, 0.01, { color: hex("#4a5a5c"), id: 88 }, "");
  mesh.box(16.35, 1.85, back + 0.1, 0.9, 0.03, 0.2, stuff.plank(3), "");
  for (const [dx, h, color] of [[-0.35, 0.2, "#5d8f7f"], [-0.2, 0.15, "#b9854a"], [-0.02, 0.22, "#8f4f42"], [0.17, 0.12, "#cfc6a4"], [0.34, 0.18, "#567b8a"]] as const) mesh.lathe(16.35 + dx, 1.88, back + 0.1, [[0.055, 0], [0.055, h * 0.75], [0.03, h * 0.85], [0.03, h], [0, h]], { color: hex(color), id: mesh.freshId(), map: FINE_STROKES }, 8);
  const coat: Look = { color: hex("#b8923c"), id: mesh.freshId(), map: FINE_STROKES };
  mesh.box(19.36, 1.72, Z + 1.35, 0.06, 0.05, 0.3, stuff.dark(1), "");
  mesh.box(19.32, 0.78, Z + 1.35, 0.14, 0.95, 0.46, coat, "");
  for (const s of [-1, 1]) strut(mesh, [19.3, 1.66, Z + 1.35 + s * 0.24], [19.3, 0.95, Z + 1.35 + s * 0.32], 0.12, 0.13, { ...coat, color: scale(coat.color, 0.8), id: mesh.freshId() }, [1, 0, 0]);
  for (let i = 0; i < 12; i++) {
    const at = (k: number): Vec3 => [14.12, 1.55 + Math.sin((k / 12) * Math.PI * 2) * 0.3, Z + 1.55 + Math.cos((k / 12) * Math.PI * 2) * 0.3];
    mesh.bar(at(i), at(i + 1), 0.07, { color: i % 3 ? hex("#e0d4b4") : hex("#a4493a"), id: 90 + (i % 3 ? 0 : 1), map: FINE_STROKES }, 6);
  }
  // The lantern he left burning swings, and is drawn by what moves.
  site.lamps.push(glim(16.7, 2.1, Z, "#ffb878", 0.5, 5), glim(17.35, 0.6, Z - 1.2, "#ff8a40", 0.75, 2.6));
  for (const x of [x0 - 1.4, x1 + 1.4]) site.lamps.push(glim(x, 1.9, Z, "#ffb765", 0.42, 4));
  for (const s of [-1, 1]) site.shades.push({ x: x0, z: Z + s * 1.53, hw: 0.08, hd: 0.67 }, { x: x1, z: Z + s * 1.53, hw: 0.08, hd: 0.67 });
  site.shades.push({ x: xm, z: Z - half, hw: long / 2, hd: 0.08 }, { x: xm, z: Z + half, hw: long / 2, hd: 0.08, high: 0.9 });
}

// ---------- The sunken deck ----------

function slope(site: Site, x0: number, x1: number, y0: number, y1: number, half: number, seed: number): void {
  const { mesh, stuff } = site;
  const n = 5;
  const y = (x: number): number => y0 + ((y1 - y0) * (x - x0)) / (x1 - x0);
  for (let i = 0; i < n; i++) {
    // Slabs of the road, with dark seams where they have parted.
    const [a, b] = [x0 + ((x1 - x0) * i) / n, x0 + ((x1 - x0) * (i + 1)) / n];
    mesh.quad([a, y(a) + 0.005, Z + half], [b - 0.05, y(b - 0.05) + 0.005, Z + half], [b - 0.05, y(b - 0.05) + 0.005, Z - half], [a, y(a) + 0.005, Z - half], stuff.road(i + seed));
    mesh.quad([b - 0.05, y(b - 0.05) - 0.01, Z + half], [b, y(b) - 0.01, Z + half], [b, y(b) - 0.01, Z - half], [b - 0.05, y(b - 0.05) - 0.01, Z - half], stuff.dark(1));
    if (i % 2 === 0) mesh.quad([a + 0.2, y(a + 0.2) + 0.018, Z + 0.09], [a + 0.9, y(a + 0.9) + 0.018, Z + 0.09], [a + 0.9, y(a + 0.9) + 0.018, Z - 0.09], [a + 0.2, y(a + 0.2) + 0.018, Z - 0.09], { color: P.mark, id: mesh.freshId(), map: FINE_STROKES });
    for (const s of [-1, 1]) mesh.twoSided([a, y(a) - 0.6, Z + s * half], [b, y(b) - 0.6, Z + s * half], [b, y(b), Z + s * half], [a, y(a), Z + s * half], stuff.stoneDark(i));
  }
}

function sunken(site: Site): void {
  const { mesh, stuff } = site;
  slope(site, 21.5, 27, 0, SUNK, 4.5, 2);
  for (const s of [-1, 1]) railing(site.edge.mesh, site.edge.stuff, [21.5, 0, Z + s * 4.5], [27, SUNK, Z + s * 4.7], { seed: 50 + s, gone: s > 0 ? [[0.35, 0.7]] : [] });
  slope(site, 48, 51, SUNK, FAR, 5, 3);
  // Of its railings only the upper half looks out of the river.
  railing(site.edge.mesh, site.edge.stuff, [27, SUNK, Z - 5], [48, SUNK, Z - 5], { seed: 53, high: 1.2, gone: [[0.28, 0.42], [0.72, 0.8]], plain: true });
  railing(site.edge.mesh, site.edge.stuff, [27, SUNK, Z + 5], [48, SUNK, Z + 5], { seed: 54, high: 1.2, gone: [[0.1, 0.2], [0.5, 0.66]], plain: true });
  bus(site);
  raft(site);
  bow(site);
  lorry(site);
  cab(site);
  // Two lamps still burn, though they lean, as if they were looking for something in the water.
  for (const [x, s, lean] of [[30.6, 1, 0.8], [44.6, -1, -0.5]] as const) {
    const z = Z + s * 5.7;
    const [foot, top]: [Vec3, Vec3] = [[x, -2.6, z], [x + lean, 2.4, z - s * 0.35]];
    mesh.bar(foot, top, 0.07, stuff.iron(1), 7);
    mesh.wire([top, [top[0] + lean * 0.15, 2.9, z - s * 0.9], [top[0] + lean * 0.12, 2.92, z - s * 1.7]], 0.045, stuff.iron(2), 5);
    const light: Vec3 = [top[0] + lean * 0.12, 2.8, z - s * 1.8];
    strut(mesh, [light[0], 2.93, light[2] - 0.3], [light[0], 2.9, light[2] + 0.3], 0.26, 0.1, stuff.dark(1));
    strut(mesh, [light[0], 2.84, light[2] - 0.22], [light[0], 2.82, light[2] + 0.22], 0.2, 0.05, { color: P.lampHot, glow: 2.6, id: mesh.freshId(), map: FINE_STROKES });
    site.lamps.push(glim(light[0], 2.7, light[2], "#ffc070", 0.8, 9));
    site.halos.push({ at: light, size: 0.8 });
  }
  // Wrecks beyond the railing, a mast, a buoy.
  const [hull, deck] = [{ color: hex("#7d4b3c"), id: mesh.freshId(), skin: Skin.wood }, stuff.plank(3)] as const;
  for (const [cx, cz, turn, up] of [[36, Z - 10.5, 0.5, 0.5], [45.5, Z + 11, -0.9, 0.35]] as const) {
    const at = (a: number, w: number, y: number): Vec3 => [cx + Math.sin(turn) * a + Math.cos(turn) * w, -2 + y + (a + 3) * up * 0.28, cz + Math.cos(turn) * a - Math.sin(turn) * w];
    const ribs = [[-3, 0.7], [-1.4, 1.15], [0.6, 1.2], [2.2, 0.8], [3.4, 0.05]] as const;
    for (let i = 0; i < 4; i++) for (const s of [-1, 1]) {
      const [[a, w], [b, v]] = [ribs[i]!, ribs[i + 1]!];
      mesh.twoSided(at(a, s * w * 0.6, -0.6), at(b, s * v * 0.6, -0.6), at(b, s * v, 0.9), at(a, s * w, 0.9), hull);
      if (i < 3) mesh.twoSided(at(a, -w * 0.9, 0.6), at(a, w * 0.9, 0.6), at(b, v * 0.9, 0.6), at(b, -v * 0.9, 0.6), deck);
      strut(mesh, at(a, s * w, 0.92), at(b, s * v, 0.92), 0.12, 0.1, stuff.lit(i));
    }
    mesh.bar(at(0, 0, 0.4), at(0.8, 0.5, 4.4), 0.08, stuff.plank(1), 6);
    mesh.wire([at(0.8, 0.5, 4.3), at(2.2, 0.3, 2), at(3.4, 0, 0.9)], 0.02, stuff.dark(1), 3);
  }
}
/** The first island: a town bus on its side. Its flank is the floor. */
function bus({ mesh, stuff }: Site): void {
  const [x0, x1, z0, z1] = [29.5, 34, Z - 2.5, Z + 0.5];
  const [xm, zm, w, d] = [(x0 + x1) / 2, (z0 + z1) / 2, x1 - x0, z1 - z0];
  const coat: Look = { color: hex("#b0553c"), id: mesh.freshId(), skin: Skin.plaster };
  mesh.box(xm, -3.2, zm, w, 3.2 + DRY, d, coat, "b");
  // Seen from above: roof towards his way, wheels on the river's side, and between them the row of windows.
  const across = (from: number): number => z1 - from;
  mesh.box(xm, DRY, across(0.32), w - 0.06, 0.008, 0.6, { color: hex("#d7c7a2"), id: mesh.freshId(), skin: Skin.plaster }, "b");
  for (let i = 0; i < 5; i++) {
    mesh.box(x0 + 0.5 + i * 0.88, DRY, across(1.08), 0.76, 0.012, 0.78, stuff.iron(i), "b");
    // In two of them there is still light, as if its last journey went on below.
    const pane: Look = i === 1 || i === 3 ? { color: hex("#c08a48"), glow: 0.5 } : { color: i === 2 ? hex("#1b3138") : hex("#4d7d80") };
    mesh.box(x0 + 0.5 + i * 0.88, DRY + 0.004, across(1.08), 0.64, 0.014, 0.66, { ...pane, id: mesh.freshId(), map: FINE_STROKES }, "b");
  }
  mesh.box(xm, DRY, across(1.72), w, 0.02, 0.07, stuff.lit(1), "b");
  mesh.box(xm, DRY, across(2.75), w, 0.02, 0.07, stuff.lit(2), "b");
  for (const x of [x0 + 0.9, x1 - 0.95]) mesh.box(x, DRY, across(2.7), 0.95, 0.012, 0.56, stuff.dark(1), "b");
  for (const [x, a] of [[x0 + 1.9, 2.2], [x1 - 1.5, 2.3], [x0 + 0.6, 2]] as const) mesh.turnedBox(x, DRY, across(a), 0.5, 0.012, 0.22, 0.4, stuff.rust(x * 3));
  // Its edges, and what its back shows above the water: a bumper, two dead lights, a number.
  for (const z of [z0, z1]) mesh.box(xm, DRY - 0.07, z, w + 0.05, 0.075, 0.07, stuff.lit(1), "");
  for (const x of [x0, x1]) mesh.box(x, DRY - 0.07, zm, 0.07, 0.075, d + 0.05, stuff.lit(3), "");
  mesh.box(x0 - 0.08, DRY - 0.42, zm - 0.9, 0.14, 0.3, 0.16, stuff.dark(2), "");
  for (const [z, color] of [[zm + 0.9, "#7a2f2a"], [zm - 0.3, "#d9d2b8"]] as const) mesh.box(x0 - 0.03, DRY - 0.27, z, 0.05, 0.17, 0.44, { color: hex(color), id: mesh.freshId(), map: FINE_STROKES }, "");
  // The front axle, torn off and thrown against its floor, with both wheels still on it.
  const [low, top]: [Vec3, Vec3] = [[30.25, -1.75, z0 - 1.15], [31.5, -0.62, z0 - 0.62]];
  mesh.bar(low, top, 0.075, stuff.rust(1), 8);
  mesh.lathe((low[0] + top[0]) / 2, (low[1] + top[1]) / 2 - 0.16, (low[2] + top[2]) / 2, [[0, 0], [0.17, 0.05], [0.21, 0.17], [0.15, 0.3], [0, 0.33]], stuff.iron(2), 9);
  for (const [k, out] of [[0, -1], [1, 1]] as const) {
    const at = (metres: number): Vec3 => between(low, top, k + (out * metres) / 1.77);
    mesh.bar(at(-0.13), at(0.13), 0.47, { ...stuff.dark(1), id: mesh.freshId() }, 14);
    for (const side of [-1, 1]) {
      mesh.bar(at(side * 0.12), at(side * 0.145), 0.27, stuff.lit(2), 12);
      mesh.bar(at(side * 0.14), at(side * 0.2), 0.09, stuff.rust(3), 8);
    }
  }
  strut(mesh, [30.6, -2, z0 - 0.35], [32.1, -0.95, z0 - 0.3], 0.1, 0.16, stuff.rust(2));
  // The mirror on its bent arm still looks back.
  mesh.wire([[x1 + 0.02, DRY - 0.1, z0 + 0.4], [x1 + 0.3, DRY + 0.4, z0 + 0.25], [x1 + 0.2, DRY + 0.86, z0 + 0.05]], 0.025, stuff.dark(1), 5);
  mesh.turnedBox(x1 + 0.2, DRY + 0.72, z0 + 0.02, 0.3, 0.46, 0.07, -0.9, stuff.dark(2));
  mesh.turnedBox(x1 + 0.17, DRY + 0.75, z0 + 0.06, 0.25, 0.4, 0.05, -0.9, { color: hex("#8fb9ae"), glow: 0.35, id: mesh.freshId(), map: FINE_STROKES });
}
/** The second: the raft of a ferry that came loose. */
function raft({ mesh, stuff }: Site): void {
  const [x0, x1, z0, z1] = [36.5, 40, Z + 0.4, Z + 3.7];
  planks(mesh, stuff, x0, x1, z0, z1, DRY + 0.018, "z", { wide: 0.29, thick: 0.1, seed: 5 });
  for (const z of [z0 + 0.15, z1 - 0.15]) mesh.box((x0 + x1) / 2, DRY - 0.4, z, x1 - x0 + 0.3, 0.3, 0.3, stuff.plank(1), "");
  for (const x of [x0 + 0.5, (x0 + x1) / 2, x1 - 0.5]) mesh.bar([x, DRY - 0.55, z0 - 0.1], [x, DRY - 0.55, z1 + 0.1], 0.34, stuff.rust(x), 10);
  for (const [x, z] of [[x0 - 0.02, z1 + 0.05], [x1 + 0.02, z1 + 0.05]] as const) mesh.lathe(x, DRY - 0.2, z, [[0.11, 0], [0.11, 0.75], [0.16, 0.8], [0, 0.88]], stuff.plank(3), 8);
  mesh.wire([[x0, DRY + 0.5, z1 + 0.05], [(x0 + x1) / 2, DRY + 0.24, z1 + 0.12], [x1, DRY + 0.5, z1 + 0.05]], 0.03, { color: P.rope, id: mesh.freshId() }, 5);
}
/** What the raft was cut from: the bow of a barge, broken off and stuck in the deck, with a lantern on what is left of its mast. */
function bow(site: Site): void {
  const { mesh, stuff } = site;
  const z = Z + 4.55;
  // Its ribs from the break to the stem: along x, how high the rail stands, how far its sides bulge.
  const ribs = [[37.05, -0.62, 0.34], [37.7, -0.42, 0.36], [38.4, -0.1, 0.34], [39.1, 0.24, 0.27], [39.7, 0.52, 0.15], [40.15, 0.68, 0.02]] as const;
  const rows = 5;
  const at = (i: number, k: number, side: number): Vec3 => {
    const [x, rail, wide] = ribs[i]!;
    const m = k / rows;
    return [x + (i / 5) * 0.42 * m, -2.1 + (rail + 2.1) * m, z + side * wide * (0.35 + 0.65 * Math.sin(m * 1.75))];
  };
  const paint = [stuff.plank(1), stuff.plank(4), { color: hex("#8d4a35"), id: mesh.freshId(), map: FINE_STROKES }, { color: hex("#2f7d7c"), id: mesh.freshId(), map: FINE_STROKES }, { color: hex("#d6cba6"), id: mesh.freshId(), map: FINE_STROKES }] as const;
  for (let i = 0; i < 5; i++) for (const side of [-1, 1]) {
    for (let k = 0; k < rows; k++) {
      // Where it broke, planks are missing.
      if (i === 0 && (k === 2 || (k === 4 && side < 0))) continue;
      mesh.twoSided(at(i, k, side), at(i + 1, k, side), at(i + 1, k + 1, side), at(i, k + 1, side), paint[k]!);
    }
    strut(mesh, at(i, rows, side), at(i + 1, rows, side), 0.13, 0.11, stuff.lit(i));
  }
  for (const [i, more] of [[0, 0.34], [1, 0.2]] as const) for (const side of [-1, 1]) strut(mesh, at(i, 1, side), plus(at(i, rows, side), [0, more, 0]), 0.09, 0.11, stuff.plank(i + 5), [0, 0, 1]);
  strut(mesh, [39.95, -2.1, z], [40.72, 0.95, z], 0.15, 0.2, stuff.plank(6), [0, 0, 1]);
  // The eye that fishermen paint there, so that the boat sees where it goes.
  const eye: Vec3 = plus(between(at(3, 4, -1), at(4, 4, -1), 0.45), [0, -0.12, -0.03]);
  for (const [r, color] of [[0.21, "#e6dfc6"], [0.12, "#2b5f8a"], [0.055, "#12222a"]] as const) mesh.bar(plus(eye, [0, 0, -0.012]), plus(eye, [0.012, 0, -0.03 - (0.21 - r) * 0.2]), r, { color: hex(color), id: mesh.freshId(), map: FINE_STROKES }, 12);
  // The mast.
  const [foot, top]: [Vec3, Vec3] = [[37.75, -1.9, z], [37.3, 1.45, z - 0.1]];
  mesh.bar(foot, top, 0.085, stuff.plank(3), 8);
  mesh.bar(top, plus(top, [0.02, 0.22, 0.05]), 0.045, stuff.plank(6), 5);
  strut(mesh, plus(top, [0, -0.35, 0]), plus(top, [0.1, -0.2, -0.95]), 0.07, 0.07, stuff.plank(2));
  mesh.wire([plus(top, [0, -0.05, 0]), [39, 0.35, z - 0.12], [40.65, 0.9, z]], 0.018, stuff.dark(1), 3);
  mesh.wire([plus(top, [0.1, -0.2, -0.85]), plus(top, [0.1, -0.5, -0.85])], 0.012, stuff.dark(1), 3);
  const light: Vec3 = plus(top, [0.1, -0.68, -0.85]);
  lanternHead(mesh, ...light, 0.4, 2.8);
  site.halos.push({ at: light, size: 0.7 });
  site.lamps.push(glim(38, 0.8, light[2] - 0.6, "#ffbe70", 0.62, 5.2));
  // A torn sail that the storm has wound round it.
  const cloth: Look = { color: hex("#a9a487"), id: mesh.freshId(), map: FINE_STROKES, sway: ([, y]) => 0.05 + Math.max(0, y) * 0.05 };
  for (let i = 0; i < 4; i++) {
    const p = (a: number, b: number): Vec3 => [37.35 - a * 0.34 - b * 0.1, 1.2 - a * 0.16 - b * 0.42 - 0.1 * Math.sin(a * 2 + b), z - 0.02 + 0.08 * Math.sin(a * 2.2 + b)];
    mesh.twoSided(p(i, 0), p(i + 1, 0), p(i + 1, i === 3 ? 0.7 : 1.4 - i * 0.25), p(i, 1.4 - Math.max(0, i - 1) * 0.25), cloth);
  }
}
/** The third: a lorry, sunk to the roof of its box. */
function lorry({ mesh, stuff }: Site): void {
  const [x0, x1, z0, z1] = [42, 46, Z - 3.2, Z - 0.2];
  const [xm, zm] = [(x0 + x1) / 2, (z0 + z1) / 2];
  mesh.box(xm, -3.2, zm, x1 - x0, 3.2 + DRY, z1 - z0, { color: hex("#5f8a72"), id: mesh.freshId(), skin: Skin.plaster }, "b");
  // Ribs down its sides, as far as they are out of the water.
  for (let i = 0; i <= 7; i++) for (const z of [z0 - 0.02, z1 + 0.02]) mesh.box(x0 + 0.12 + i * 0.537, DRY - 0.5, z, 0.07, 0.45, 0.06, stuff.iron(i), "");
  for (let i = 0; i < 6; i++) mesh.box(x0 - 0.02, DRY - 0.5, z0 + 0.25 + i * 0.5, 0.06, 0.45, 0.07, stuff.iron(i), "");
  for (let i = 0; i < 7; i++) mesh.box(x0 + 0.3 + i * 0.567, DRY, zm, 0.12, 0.022, z1 - z0 - 0.14, { color: hex(i % 2 ? "#7ba489" : "#4d7462"), id: 95 + (i % 2), map: FINE_STROKES }, "b");
  for (const z of [z0 + 0.05, z1 - 0.05]) mesh.box(xm, DRY - 0.06, z, x1 - x0 + 0.06, 0.09, 0.14, stuff.lit(1), "");
  for (const x of [x0 + 0.03, x1 - 0.03]) mesh.box(x, DRY - 0.06, zm, 0.12, 0.09, z1 - z0, stuff.lit(2), "");
}
/** Its cab, torn off and standing on its tail, with one headlight that nobody has switched off. */
function cab(site: Site): void {
  const own = new PaintMesh();
  const stuff = stuffOf(own);
  const coat: Look = { color: hex("#b5762f"), id: own.freshId(), map: FINE_STROKES };
  const deep: Look = { color: hex("#7c4d24"), id: own.freshId(), map: FINE_STROKES };
  const glass: Look = { color: hex("#264a52"), id: own.freshId(), map: FINE_STROKES };
  // Around its own floor, looking along +z.
  own.box(0, 0.1, -0.55, 1.7, 0.75, 1, coat, "");
  own.box(0, 0.85, -0.6, 1.62, 0.62, 0.86, coat, "");
  own.box(0, 1.47, -0.58, 1.74, 0.09, 1.04, deep, "");
  own.box(0, 0.93, -0.165, 1.4, 0.46, 0.03, glass, "");
  own.box(0, 0.9, -0.15, 0.06, 0.52, 0.05, deep, "");
  for (const s of [-1, 1]) own.box(s * 0.82, 0.93, -0.55, 0.03, 0.44, 0.56, glass, "");
  // The bonnet narrows to its grille.
  own.box(0, 0.12, 0.35, 1.12, 0.72, 0.85, coat, "");
  own.box(0, 0.84, 0.35, 0.98, 0.07, 0.8, deep, "");
  own.box(0, 0.16, 0.79, 0.86, 0.62, 0.06, stuff.dark(1), "");
  for (let i = 0; i < 6; i++) own.box(-0.34 + i * 0.136, 0.2, 0.83, 0.05, 0.54, 0.03, stuff.lit(i), "");
  own.box(0, -0.02, 0.9, 1.85, 0.17, 0.12, stuff.lit(2), "");
  for (const s of [-1, 1]) {
    for (let i = 0; i < 6; i++) {
      const [a, b] = [(i / 6) * 2.6, ((i + 1) / 6) * 2.6];
      strut(own, [s * 0.76, 0.12 + Math.sin(a) * 0.5, 0.36 + Math.cos(a) * 0.5], [s * 0.76, 0.12 + Math.sin(b) * 0.5, 0.36 + Math.cos(b) * 0.5], 0.36, 0.06, deep, [1, 0, 0]);
    }
    own.bar([s * 0.64, 0.05, 0.36], [s * 0.9, 0.05, 0.36], 0.4, { ...stuff.dark(2), id: own.freshId() }, 14);
    own.bar([s * 0.9, 0.05, 0.36], [s * 0.915, 0.05, 0.36], 0.22, stuff.lit(1), 10);
    own.bar([s * 0.66, 0.66, 0.62], [s * 0.66, 0.66, 0.86], 0.17, stuff.iron(1), 12);
    own.bar([s * 0.66, 0.66, 0.85], [s * 0.66, 0.66, 0.885], 0.145, s < 0 ? { color: P.lampHot, glow: 2.8, id: own.freshId(), map: FINE_STROKES } : { color: hex("#2d4a4c"), id: own.freshId(), map: FINE_STROKES }, 12);
    own.box(s * 0.86, 0.6, -0.3, 0.05, 0.05, 0.2, stuff.lit(1), "");
  }
  const [x, z, turn] = [47.1, Z - 2.7, -0.5];
  const place = new Matrix4().compose(new Vector3(x, -2.05, z), new Quaternion().setFromEuler(new Euler(-0.5, turn, 0.07, "YXZ")), new Vector3(1.05, 1.05, 1.05));
  const { data } = own;
  const [p, n] = [new Vector3(), new Vector3()];
  for (let i = 0; i < data.length; i += STRIDE) {
    p.set(data[i]!, data[i + 1]!, data[i + 2]!).applyMatrix4(place);
    n.set(data[i + 3]!, data[i + 4]!, data[i + 5]!).transformDirection(place);
    site.mesh.data.push(p.x, p.y, p.z, n.x, n.y, n.z, ...data.slice(i + 6, i + STRIDE));
  }
  const light = new Vector3(-0.66, 0.66, 0.95).applyMatrix4(place);
  site.halos.push({ at: [light.x, light.y, light.z], size: 0.8 });
  site.lamps.push(glim(light.x - 0.7, 0.4, light.z + 1.3, "#ffd394", 0.42, 6));
}

// ---------- The far bank ----------

function gateYard(site: Site): void {
  const { mesh, stuff } = site;
  const [x0, x1, half] = [51, 65.6, 5.5];
  for (let x = x0; x < x1 - 0.1; x += 3.65) flat(mesh, x, x + 3.61, Z - half + 0.6, Z + half - 0.6, FAR, stuff.road(x));
  flat(mesh, x0, x1, Z - half, Z + half, FAR - 0.012, stuff.dark(1));
  for (const s of [-1, 1]) {
    const z = Z + s * half;
    for (let x = x0; x < x1 - 0.5; x += 1.46) mesh.box(x + 0.73, FAR, z - s * 0.3, 1.43, 0.03, 0.58, stuff.kerb(x), "b");
    railing(site.edge.mesh, site.edge.stuff, [x0, FAR, z], [x1, FAR, z], { seed: 60 + s, gone: s > 0 ? [[0.42, 0.55]] : [] });
    girder(mesh, [x0, FAR - 0.5, z + s * 0.12], [x1, FAR - 0.5, z + s * 0.12], 0.34, 0.9, stuff.iron, s);
    const [lx, ly, lz]: Vec3 = [57.6, FAR, Z + s * 6.4];
    // Lamps with their arm over the yard.
    mesh.lathe(lx, ly - 0.6, lz, [[0.2, 0], [0.2, 0.6], [0.12, 0.75], [0.07, 2]], stuff.dark(2), 8);
    mesh.wire([[lx, ly + 1.2, lz], [lx, ly + 5, lz], [lx, ly + 5.5, lz - s * 0.5], [lx, ly + 5.55, lz - s * 2]], 0.05, stuff.iron(2), 6);
    strut(mesh, [lx, ly + 5.55, lz - s * 1.8], [lx, ly + 5.5, lz - s * 2.6], 0.3, 0.12, stuff.dark(1));
    strut(mesh, [lx, ly + 5.46, lz - s * 1.95], [lx, ly + 5.42, lz - s * 2.5], 0.22, 0.05, { color: P.lampHot, glow: 2.6, id: mesh.freshId(), map: FINE_STROKES });
    site.halos.push({ at: [lx, ly + 5.35, lz - s * 2.25], size: 0.9 });
    site.lamps.push(glim(lx, ly + 5.3, lz - s * 2.25, "#ffc070", 0.95, 10));
  }
  wear(site, 51.5, 63.5, Z - 4.6, Z + 4.6, FAR, { cracks: 8, patches: 3, seed: 21 });
  for (const x of [53, 63.5, 70, 78, 86, 92]) pier(mesh, stuff, x, Z, FAR - 0.95, x > 68 ? 6.4 : 5, 0.8, "z", Math.round(x));
  // The frame of the harbour gate; what jams it is drawn elsewhere.
  for (const s of [-1, 1]) {
    laced(site.edge.mesh, [66.1, FAR - 0.6, Z + s * 6.05], [66.1, 5.4, Z + s * 5.7], 0.5, 0.6, site.edge.stuff.iron, s + 1, [0, 0, 1]);
    laced(site.edge.mesh, [68.4, FAR - 0.6, Z + s * 6.05], [66.5, 4.6, Z + s * 5.75], 0.3, 0.34, site.edge.stuff.lit, s, [0, 0, 1]);
    railing(site.edge.mesh, site.edge.stuff, [65.85, FAR, Z + s * 5.4], [65.85, FAR, Z + s * 3.6], { seed: 66 + s, every: 0.9, high: 1.9 });
    railing(site.edge.mesh, site.edge.stuff, [65.7, FAR, Z + s * 3.6], [66.4, FAR, Z + s * 3.6], { seed: 68 + s, every: 0.7 });
    // Weights that once lifted it.
    mesh.wire([[66.1, 5.6, Z + s * 5.3], [66.1, 3.2, Z + s * 5.3]], 0.03, stuff.dark(1), 4);
    mesh.box(66.1, 2.5, Z + s * 5.25, 0.5, 0.9, 0.6, stuff.rust(s + 2), "");
    mesh.bar([65.9, 5.75, Z + s * 5.3], [66.3, 5.75, Z + s * 5.3], 0.42, stuff.lit(1), 14);
  }
  laced(mesh, [66.1, 5.3, Z - 5.9], [66.1, 5.3, Z + 5.9], 0.5, 0.9, stuff.iron, 2);
  for (const z of [-3.9, 3.9]) strut(mesh, [66.1, 3.6, Z + Math.sign(z) * 5.7], [66.1, 5, Z + z], 0.2, 0.2, stuff.lit(1), [1, 0, 0]);
}

function landing(site: Site): void {
  const { mesh, stuff } = site;
  const [x0, x1, half] = [69, 93, 7];
  planks(mesh, stuff, x0, x1, Z - half, Z + half, FAR + 0.018, "z", { wide: 0.46, thick: 0.12, seed: 9 });
  // Iron straps across the planks, and a white line for the ferry's gangway.
  for (const z of [-4.6, 0, 4.6]) mesh.box((x0 + x1) / 2, FAR + 0.012, Z + z, x1 - x0, 0.016, 0.16, stuff.dark(z + 5), "b");
  for (const s of [-1, 1]) {
    girder(mesh, [x0, FAR - 0.42, Z + s * (half + 0.16)], [x1 + 0.3, FAR - 0.42, Z + s * (half + 0.16)], 0.3, 0.76, stuff.iron, s);
    for (let x = x0 + 0.4; x < x1; x += 2.3) {
      mesh.box(x + 0.75, FAR - 0.1, Z + s * (half + 0.17), 1.7, 0.26, 0.24, stuff.plank(x * 3), "b");
      mesh.bar([x, -4, Z + s * (half + 0.45)], [x, FAR + 0.35 + ((x * 7) % 3) * 0.12, Z + s * (half + 0.45)], 0.19, stuff.plank(x), 8);
      mesh.lathe(x, FAR + 0.1, Z + s * (half + 0.45), [[0.22, 0], [0.22, 0.07]], stuff.dark(x), 8);
    }
  }
  girder(mesh, [x1 + 0.16, FAR - 0.42, Z - half], [x1 + 0.16, FAR - 0.42, Z + half], 0.3, 0.76, stuff.iron, 2);
  for (let z = -half + 0.6; z < half; z += 2.3) mesh.box(x1 + 0.17, FAR - 0.1, Z + z + 0.6, 0.24, 0.26, 1.7, stuff.plank(z * 3), "b");
  for (const s of [-1, 1]) {
    girder(mesh, [x0 - 0.12, FAR - 0.42, Z + s * 3.6], [x0 - 0.12, FAR - 0.42, Z + s * half], 0.3, 0.76, stuff.iron, 1);
    mesh.box(x0 - 0.1, FAR - 0.1, Z + s * 5.3, 0.24, 0.26, 3.3, stuff.plank(s + 2), "b");
  }
  // Bollards: cast iron, as thick as a man, with turns of rope.
  for (const [x, z] of [[75, -4.4], [75.5, 4.6], [86.8, -1.9], [88, 2.4]] as const) {
    mesh.lathe(x, FAR, Z + z, [[0.62, 0], [0.62, 0.1], [0.5, 0.16], [0.42, 0.3], [0.4, 1.05], [0.52, 1.2], [0.56, 1.34], [0.46, 1.5], [0, 1.58]], stuff.iron(Math.round(x)), 14);
    for (const [y, r] of [[0.42, 0.47], [0.53, 0.48], [0.64, 0.465]] as const) mesh.lathe(x, FAR + y, Z + z, [[r - 0.06, 0], [r, 0.03], [r, 0.08], [r - 0.06, 0.11]], { color: scale(P.rope, 0.8 + r), id: mesh.freshId(), map: FINE_STROKES }, 14);
    for (let i = 0; i < 6; i++) mesh.box(x + Math.sin(i * 1.047) * 0.55, FAR + 0.1, Z + z + Math.cos(i * 1.047) * 0.55, 0.09, 0.04, 0.09, stuff.lit(i), "b");
    site.shades.push({ x, z: Z + z, hw: 0.42, hd: 0.42, high: 0.4 });
  }
  // Four masts at its corners, their lanterns swinging in the wind.
  for (const x of [70.6, 91.6]) for (const s of [-1, 1]) {
    const z = Z + s * (half + 3.1);
    mesh.bar([x, -4, z], [x, 4.6, z], 0.13, stuff.plank(x + s), 8);
    strut(mesh, [x, 4.2, z + s * 0.2], [x, 4.35, z - s * 2.6], 0.1, 0.12, stuff.plank(2));
    strut(mesh, [x, 3.5, z], [x, 4.25, z - s * 1.4], 0.07, 0.08, stuff.plank(4));
    mesh.wire([[x, 4.3, z - s * 2.4], [x, 3.95, z - s * 2.4]], 0.014, stuff.dark(1), 3);
    lanternHead(mesh, x, 3.68, z - s * 2.4, 0.52, 2.8);
    site.halos.push({ at: [x, 3.66, z - s * 2.4], size: 0.95 });
    site.lamps.push(glim(x, 3.6, z - s * 2.4, "#ffbe70", 1.05, 12));
  }
  // Two low ones in the middle, on posts at the edge: whatever rises there out of the river is lit from below, and they do not stand before its face.
  for (const s of [-1, 1]) {
    const [x, z] = [84, Z + s * (half + 0.3)];
    mesh.bar([x, -4, z], [x, -0.1, z], 0.13, stuff.plank(s + 3), 8);
    mesh.box(x, -0.1, z, 0.4, 0.07, 0.4, stuff.dark(1), "");
    lanternHead(mesh, x, 0.24, z, 0.46, 2.6);
    site.halos.push({ at: [x, 0.24, z], size: 0.7 });
    site.lamps.push(glim(x, 0.5, z, "#ffbe70", 1.25, 10));
  }
}

/** Where the gate stands, how high its hinges are above the water, and how wide one of its leaves is. */
export const GATE = { x: 105.8, y: -0.6, wide: 3.3 } as const;
/** The other bank: a wall, two towers, and between them the gate that he has been walking towards all night. */
function farBank(site: Site): void {
  const { mesh, stuff } = site;
  const x = 105;
  const next = random(41);
  mesh.box(x + 20, -4, Z, 40, 3.3, 130, stuff.stoneDark(2), "b");
  flat(mesh, x, x + 40, Z - 65, Z + 65, -0.68, { color: P.paving, skin: Skin.paving, id: mesh.freshId() });
  // Rocks that the river gnaws at.
  for (let i = 0; i < 46; i++) {
    const z = Z - 60 + i * 2.65 + next() * 1.4;
    const r = 0.8 + next() * 1.3;
    mesh.lathe(x - 0.4 - next() * 1.6, -2.4, z, [[r, 0], [r * 0.9, r * 0.55], [r * 0.45, r * (0.9 + next() * 0.3)], [0, r * 1.15]], { ...stuff.stoneDark(i), map: FINE_STROKES }, 6);
  }
  for (const s of [-1, 1]) for (let i = 0; i < 16; i++) mesh.box(x + 1.4, -0.7, Z + s * (8.8 + i * 3.4), 1.1, 3 - (i % 3 === 2 ? 0.7 : 0), 3.34, stuff.stone(i * 2 + s), "b");
  for (const s of [-1, 1]) for (let i = 0; i < 16; i++) mesh.box(x + 1.4, i % 3 === 2 ? 1.6 : 2.3, Z + s * (8.8 + i * 3.4), 1.36, 0.22, 3.4, stuff.stoneLit(i), "b");
  for (const s of [-1, 1]) {
    const z = Z + s * 5;
    mesh.box(x + 1.4, -1.6, z, 4, 1.2, 4.2, stuff.stoneLit(1), "b");
    for (let i = 0; i < 12; i++) mesh.box(x + 1.4, -0.4 + i * 0.86, z, 3.3 - (i % 2) * 0.1, 0.83, 3.4 - (i % 2) * 0.1, stuff.stone(i * 3 + s), "b");
    for (let i = 0; i < 6; i++) for (const e of [-1, 1]) mesh.box(x - 0.24, -0.4 + i * 1.72, z + e * 1.45, 0.3, 0.8, 0.7, stuff.stoneLit(i + e), "b");
    mesh.box(x + 1.4, 9.9, z, 4, 0.4, 4.1, stuff.stoneLit(2), "");
    for (const [dx, dz] of [[-1.5, -1.6], [-1.5, 0], [-1.5, 1.6], [1.5, -1.6], [1.5, 1.6]] as const) mesh.box(x + 1.4 + dx, 10.3, z + dz, 0.8, 0.9, 0.9, stuff.stone(dz * 3), "b");
    // A lit slit, and the great lamp on the tower's head.
    mesh.box(x - 0.24, 5.2, z, 0.1, 2, 0.46, { color: P.window, glow: 1.6, id: mesh.freshId() }, "");
    mesh.box(x - 0.3, 5.05, z, 0.2, 0.16, 0.9, stuff.stoneLit(3), "");
    mesh.lathe(x + 1.4, 10.3, z, [[0.8, 0], [0.7, 0.5], [0.3, 0.7], [0.2, 1.4]], stuff.dark(1), 10);
    mesh.lathe(x + 1.4, 11.7, z, [[0.12, 0], [0.75, 0.3], [0.85, 0.9], [0.5, 1.5], [0, 1.7]], { color: P.lampHot, glow: 2.8, id: mesh.freshId(), map: FINE_STROKES }, 12);
    site.halos.push({ at: [x + 0.6, 12.5, z], size: 2.6 });
    site.lamps.push(glim(x - 2, 5, z, "#ffc070", 1.6, 12));
  }
  // The arch and its two iron leaves, with light behind them.
  const arch = (r: number, a: number, dx: number): Vec3 => [x + dx, 6 + Math.sin(a) * r * 0.8, Z + Math.cos(a) * r];
  for (let i = 0; i < 12; i++) {
    const [a, b] = [(i / 12) * Math.PI, ((i + 1) / 12) * Math.PI];
    const look = stuff.stoneLit(i);
    mesh.quad(arch(3.3, a, 0), arch(3.3, b, 0), arch(4.3, b, 0), arch(4.3, a, 0), look, [-1, 0, 0]);
    mesh.twoSided(arch(3.3, a, 0), arch(3.3, a, 2), arch(3.3, b, 2), arch(3.3, b, 0), look);
  }
  mesh.box(x + 1.4, 8.9, Z, 2.6, 1.4, 7, stuff.stone(4), "");
  // Storm light stands behind the bars, so that whatever leans across them is seen against it.
  const glow: Look = { color: hex("#93c8b8"), glow: 0.95, id: mesh.freshId() };
  mesh.quad([x + 6, -0.6, Z - 7], [x + 6, -0.6, Z + 7], [x + 6, 9, Z + 7], [x + 6, 9, Z - 7], glow, [-1, 0, 0]);
  // Steps down to the water, palms, and the town behind.
  for (let i = 0; i < 4; i++) mesh.box(x - 0.6 - i * 0.6, -0.95 - i * 0.28, Z, 0.7, 0.3, 6.4 + i * 0.5, stuff.stoneLit(i), "b");
  for (const [dx, dz, high] of [[5, 14, 8], [4, -13, 9], [8, 23, 7], [7, -24, 8.5], [6, 36, 8], [5, -38, 7.4]] as const) palm(mesh, x + dx, -0.7, Z + dz, high, [-0.3, -0.9], Math.abs(dz));
  for (let i = 0; i < 9; i++) bush(mesh, [x + 3 + next() * 2, 0, Z + (i % 2 ? 1 : -1) * (9 + i * 3)], 0.9, 60, next);
  for (let i = 0; i < 11; i++) {
    const z = Z - 56 + i * 11.2;
    if (Math.abs(z - Z) < 8) continue;
    // On both sides of the gate only sheds, so that the serpent has the sky behind it.
    const low = Math.abs(z - Z) < 32;
    const [high, wide, front] = [low ? 3.2 + next() * 0.9 : 9 + next() * 11, 9 + next() * 2, x + 15 + next() * 5];
    house(mesh, { at: [front, -0.7, z], faces: "-x", wide, high, deep: 10, tone: blend(hex("#44686c"), hex("#867560"), next()), seed: i + 11, shed: low });
  }
}

/** Straight ahead behind the span: what is left of the old bridge's other half. Nobody goes there. */
function ruin({ mesh, stuff }: Site): void {
  const x = -3;
  for (const [i, z] of [141, 153, 165, 177].entries()) {
    pier(mesh, stuff, x, z, -0.9, 4.6, 1.3, "x", i);
    if (i === 3) break;
    const drop = i === 0 ? -1.7 : 0;
    for (const s of [-1, 1]) {
      const [a, b]: [Vec3, Vec3] = [[x + s * 4.6, -0.2 + drop, z], [x + s * 4.6, -0.2, z + 12]];
      girder(mesh, a, b, 0.4, 0.9, stuff.iron, i);
      const up = (p: Vec3, h: number): Vec3 => [p[0] - s * 0.5, p[1] + h, p[2]];
      if (i > 0 || s > 0) girder(mesh, up(a, i ? 6.2 : 4.4), up(b, 6.2), 0.4, 0.5, stuff.iron, i + 1);
      for (let k = i ? 0 : 1; k <= 3; k++) {
        const [p, q] = [between(a, b, k / 3), between(a, b, Math.min(1, (k + 1) / 3))];
        girder(mesh, p, up(p, 6), 0.3, 0.3, stuff.iron, k, [0, 0, 1]);
        if (k < 3) girder(mesh, k % 2 ? up(p, 6) : p, k % 2 ? q : up(q, 6), 0.24, 0.26, stuff.rust, k, [1, 0, 0]);
      }
    }
    mesh.quad([x - 4.6, 0, z + 12], [x + 4.6, 0, z + 12], [x + 4.6, drop, z], [x - 4.6, drop, z], stuff.road(i));
    laced(mesh, [x - 4.1, 5.9, z + 8], [x + 4.1, 5.9, z + 8], 0.3, 0.7, stuff.iron, i);
    laced(mesh, [x - 4.1, 5.9, z + 12], [x + 4.1, 5.9, z + 12], 0.3, 0.7, stuff.iron, i);
  }
}

export function buildWaterSide(site: Site): void {
  turntable(site);
  yard(site);
  sunken(site);
  gateYard(site);
  landing(site);
  farBank(site);
  ruin(site);
}
/** Where stone or iron stands in the river, for the foam around it. */
export const IN_THE_RIVER: readonly (readonly [x: number, z: number, hw: number, hd: number])[] = [
  [0, 4.5, 7.3, 8.8], [0, 23.5, 5.3, 10.6], [0, 37, 5.6, 1.1], [0, 54, 5.6, 1.1], [0, 69.6, 5.4, 1.1], [0.6, 86.4, 1.2, 0.8], [0, 96, 5.4, 1.1], [0, Z, 5.6, 5.6],
  [17, Z, 1.2, 5], [31.75, Z - 1, 2.25, 1.5], [38.25, Z + 2.05, 1.8, 1.7], [44, Z - 1.7, 2, 1.5], [38.6, Z + 4.55, 1.5, 0.3], [47.1, Z - 2.7, 0.8, 0.7], [81, Z, 12.2, 7.2], [105, Z, 1.2, 60],
];
