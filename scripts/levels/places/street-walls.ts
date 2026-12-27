import { hex, random, Skin } from "../../../src/ui/campaign/town/mesh";
import type { Look } from "../../../src/ui/campaign/town/mesh";
import { long, type Room, shine, skin, stone, tone } from "./street-rooms";

/** What makes a wall a neighbour's wall: windows, some still lit, shutters, pipes, wires, and places where the plaster has come off. */
export interface Lived {
  /** Height of the lowest sills, and how many rows stand above one another. */
  sill: number;
  rows?: number;
  /** Metres from one window to the next. */
  every?: number;
  /** The share of the windows behind which somebody is awake. */
  awake?: number;
  /** Width and height of a window. */
  size?: readonly [wide: number, high: number];
  /** Where there is a doorway, or something else on the wall already. */
  leaves?: readonly (readonly [from: number, to: number])[];
}
const PANES = ["#ffb765", "#ffcf8a", "#ffa552", "#a8e6d6"] as const;
const SHUTTERS = ["#3f6f6a", "#5a6f8a", "#7a5a50", "#4f7a55"] as const;

/** `at` is the middle of a wall 0.3 m thick, `facing` the side of it on which he stands: 1 towards more, -1 towards less. */
export function lived(room: Room, along: "side" | "forth", at: number, facing: 1 | -1, [from, to]: readonly [number, number], top: number, seed: number, { sill, rows = 1, every = 3.1, awake = 0.4, size: [wide, high] = [0.95, 1.35], leaves = [] }: Lived): void {
  const next = random(seed);
  const face = at + facing * 0.15;
  const bar = (u: number, y: number, off: number, w: number, h: number, thick: number, look: Look): void => {
    const out = face + facing * off;
    if (along === "side") room.box(u, y, out, w, h, thick, look, "");
    else room.box(out, y, u, thick, h, w, look, "");
  };
  const isFree = (a: number, b: number): boolean => a > from + 0.15 && b < to - 0.15 && !leaves.some(([p, q]) => b > p && a < q);
  const count = Math.max(1, Math.floor((to - from) / every));
  const step = (to - from) / count;
  for (let row = 0; row < rows; row++) for (let i = 0; i < count; i++) {
    const u = from + (i + 0.5) * step + (next() - 0.5) * 0.3;
    const y = sill + row * (high + 1.15);
    if (y + high + 0.2 > top || !isFree(u - wide, u + wide)) continue;
    const lit = next() < awake;
    const color = PANES[Math.floor(next() * PANES.length)]!;
    const frame: Look = { ...stone("#a4b0a4"), id: room.mesh.freshId() };
    bar(u, y, 0.02, wide, high, 0.05, { ...(lit ? shine(color, 1) : tone("#1d3138")), id: room.mesh.freshId() });
    for (const hand of [-1, 1]) bar(u + hand * (wide / 2 + 0.05), y - 0.05, 0.05, 0.1, high + 0.15, 0.12, frame);
    bar(u, y + high, 0.06, wide + 0.3, 0.12, 0.16, frame);
    bar(u, y - 0.12, 0.09, wide + 0.36, 0.12, 0.24, frame);
    bar(u, y, 0.05, 0.05, high, 0.05, frame);
    bar(u, y + high * 0.58, 0.05, wide, 0.05, 0.05, frame);
    const paint: Look = { ...long(SHUTTERS[Math.floor(next() * SHUTTERS.length)]!), id: room.mesh.freshId() };
    for (const hand of [-1, 1]) if (next() < 0.75) {
      bar(u + hand * (wide * 0.75 + 0.12), y, 0.05, wide / 2, high, 0.06, paint);
      for (let k = 0; k < 4; k++) bar(u + hand * (wide * 0.75 + 0.12), y + 0.14 + (k * high) / 4.3, 0.09, wide / 2 - 0.1, 0.07, 0.04, { ...paint, color: hex("#22383c") });
    }
    if (lit) {
      const spot = face + facing * 1;
      const [side, forth] = along === "side" ? [u, spot] : [spot, u];
      room.lamp(side, y + high / 2, forth, color, 1.15, 5);
    } else if (next() < 0.4) for (let k = 0; k < 3; k++) bar(u - 0.3 + k * 0.3, y - 0.02, 0.18, 0.2, 0.2 + next() * 0.2, 0.18, { ...tone(k % 2 ? "#4d7a52" : "#8a5a44"), id: room.mesh.freshId() });
  }
  // Bricks where the plaster is gone, or plaster where bricks were mended.
  for (let i = 0; i < count; i++) {
    const u = from + next() * (to - from);
    if (!isFree(u - 0.9, u + 0.9)) continue;
    const y = Math.max(0.1, sill - 1.3) + next() * 0.4;
    for (let k = 0; k < 7; k++) bar(u + (next() - 0.5) * 1.1, y + (k % 4) * 0.17, 0.01, 0.34, 0.15, 0.03, { ...skin(k % 3 ? "#84594c" : "#93705c", Skin.stone, 0.8 + next() * 0.4), id: room.mesh.freshId() });
  }
  const pipe: Look = { ...tone("#4f6a6e"), id: room.mesh.freshId() };
  for (let u = from + step; u < to - 0.4; u += step * 2) if (isFree(u - 0.15, u + 0.15)) {
    bar(u, sill - 1.4, 0.09, 0.11, top - sill + 1.4, 0.11, pipe);
    for (let y = sill - 1; y < top - 0.3; y += 1.6) bar(u, y, 0.08, 0.2, 0.07, 0.17, pipe);
  }
  bar((from + to) / 2, top - 0.32, 0.03, to - from, 0.1, 0.08, { ...stone("#87948c"), id: room.mesh.freshId() });
}
