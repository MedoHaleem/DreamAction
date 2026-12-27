import { hex, type Look, type Rgb, Skin, type Vec3 } from "../../../src/ui/campaign/town/mesh";
import { BOOTH, CLUTTER, LINE, MACHINE, RACK, ROPE, ROWS } from "../../../src/levels/places/pharmacy-rules";
import { PASSAGEWAY } from "../../../src/levels/places/pharmacy-scales";
import { glim } from "../mood";
import { type Fitter, fine, type Frame, frame, type Range, shaded, TINT } from "./pharmacy-kit";

/** Street, shop and waiting hall: all that stands still between the kerb and the gate below the number. */

const HALF = Math.PI / 2;
const NIGHT = {
  brick: hex("#7d5f55"), ochre: hex("#b0976f"), blue: hex("#4f6aa6"), stone: hex("#7f87a4"), wood: hex("#54402f"), shutter: hex("#3f7a6b"), shutterBlue: hex("#3d6a9c"), metal: hex("#56648a"),
  dark: hex("#1a2448"), lit: hex("#ffc566"), warm: hex("#ff9d3c"), door: hex("#2c5a4b"),
};

// ---------- The street ----------

function windowOf(at: Fitter, f: Frame, u: number, y: number, wide: number, high: number, shut: Rgb, lit: number): void {
  at.panel(f, [u - wide / 2, u + wide / 2], [y, y + high], 0.02, lit > 0 ? fine(at.next() < 0.7 ? NIGHT.lit : NIGHT.warm, { glow: lit }) : fine(NIGHT.dark));
  at.border(f, [u - wide / 2, u + wide / 2], [y, y + high], [0, 0.09], 0.09, fine(NIGHT.stone));
  at.slab(f, [u - 0.03, u + 0.03], [y, y + high], [0.02, 0.07], fine(NIGHT.wood), "ku");
  at.slab(f, [u - wide / 2, u + wide / 2], [y + high * 0.62, y + high * 0.62 + 0.05], [0.02, 0.07], fine(NIGHT.wood), "k");
  // Wooden shutters, folded open beside it or closed.
  const look = fine(shut);
  for (const side of [-1, 1] as const) {
    const shutIt = lit === 0 && at.next() < 0.5;
    const [a, b] = shutIt ? [side < 0 ? u - wide / 2 : u + 0.02, side < 0 ? u - 0.02 : u + wide / 2] : [u + side * (wide / 2 + 0.11) + (side < 0 ? -wide / 2 : 0), u + side * (wide / 2 + 0.11) + (side < 0 ? 0 : wide / 2)];
    at.slab(f, [a!, b!], [y - 0.02, y + high + 0.02], [0.05, 0.11], look, "k");
    for (let k = 0.12; k < high - 0.08; k += 0.17) at.slab(f, [a! + 0.06, b! - 0.06], [y + k, y + k + 0.05], [0.11, 0.135], fine(shaded(shut, 1.3)), "k");
  }
}
function house(at: Fitter, f: Frame, wide: number, high: number, wall: Rgb, skin: Look["skin"], shut: Rgb): void {
  const { mesh } = at;
  const half = wide / 2;
  at.panel(f, [-half, half], [0, high], 0, { color: wall, ...(skin !== undefined && { skin }), id: mesh.freshId() });
  at.slab(f, [-half, half], [0, 0.5], [0, 0.06], fine(shaded(NIGHT.stone, 0.7)), "ku");
  at.slab(f, [-half, half], [3.25, 3.45], [0, 0.16], fine(NIGHT.stone), "k");
  at.slab(f, [-half - 0.05, half + 0.05], [high - 0.32, high], [0, 0.34], fine(NIGHT.stone), "k");
  at.slab(f, [-half, half], [high - 0.5, high - 0.32], [0, 0.18], fine(shaded(NIGHT.stone, 0.75)), "k");
  const bays = Math.max(1, Math.round(wide / 2.9));
  const step = wide / bays;
  for (let i = 0; i < bays; i++) {
    const u = -half + (i + 0.5) * step;
    if (i % 2 === 0) {
      // A shop that went home long ago: its rolling shutter, and the box it rolls into.
      at.border(f, [u - 1.02, u + 1.02], [0, 2.55], [0, 0.14], 0.14, fine(shaded(NIGHT.stone, 0.8)), false);
      at.slab(f, [u - 1.02, u + 1.02], [2.3, 2.55], [0, 0.22], fine(NIGHT.metal), "k");
      for (let y = 0; y < 2.28; y += 0.152) at.slab(f, [u - 1.02, u + 1.02], [y, y + 0.13], [0, 0.05], fine(shaded(shut, 0.8 + 0.3 * at.next())), "ku");
      at.slab(f, [u - 0.12, u + 0.12], [0.12, 0.2], [0.05, 0.1], fine(NIGHT.metal), "k");
    } else {
      at.slab(f, [u - 0.55, u + 0.55], [0, 2.25], [0, 0.05], fine(NIGHT.wood), "ku");
      at.border(f, [u - 0.55, u + 0.55], [0, 2.25], [0, 0.13], 0.12, fine(NIGHT.stone), false);
      for (const [a, b] of [[-0.47, -0.05], [0.05, 0.47]] as const) for (const [c, d] of [[0.2, 0.95], [1.1, 2.05]] as const) at.slab(f, [u + a, u + b], [c, d], [0.05, 0.08], fine(shaded(NIGHT.wood, 1.35)), "k");
      at.slab(f, [u - 0.75, u + 0.75], [0, 0.1], [0, 0.35], fine(NIGHT.stone), "ku");
    }
    for (let y = 4.1; y + 1.9 < high; y += 2.9) windowOf(at, f, u, y, 0.95, 1.5, shut, at.next() < 0.3 ? 0.9 + at.next() * 0.5 : 0);
  }
  // A box that drips, and the pipe down the corner.
  const u = -half + step + 0.05;
  at.slab(f, [u - 0.42, u + 0.42], [3.62, 4.16], [0.06, 0.4], fine(shaded(NIGHT.stone, 1.25)), "k");
  at.panel(f, [u - 0.34, u + 0.12], [3.69, 4.09], 0.405, fine(shaded(NIGHT.metal, 0.7)));
  mesh.bar(f.at(half - 0.22, 0.1, 0.09), f.at(half - 0.22, high - 0.4, 0.09), 0.055, fine(NIGHT.metal), 6);
}
/** A lamp on an arm that a wall holds. */
function wallLamp(at: Fitter, f: Frame, u: number, y: number): void {
  const { mesh } = at;
  mesh.wire([f.at(u, y, 0), f.at(u, y + 0.34, 0.3), f.at(u, y + 0.38, 0.75), f.at(u, y + 0.22, 1)], 0.028, fine(TINT.ink), 5);
  const [x, , z] = f.at(u, 0, 1);
  mesh.lathe(x, y - 0.04, z, [[0.2, 0], [0.15, 0.08], [0.05, 0.24], [0, 0.26]], fine(TINT.ink), 8);
  mesh.lathe(x, y - 0.13, z, [[0, 0], [0.07, 0.03], [0.08, 0.1]], fine(hex("#ffd98a"), { glow: 3 }), 7);
  at.halos.push({ at: [x, y - 0.06, z], size: 0.85, color: hex("#ffc25a") });
  at.lamps.push(glim(x, y - 0.15, z, "#ffc070", 1.15, 9));
  at.tubes.push({ x, z, hw: 0.2, hd: 0.2, color: hex("#ffc25a") });
}
export function street(at: Fitter): void {
  const { mesh } = at;
  const [left, right] = [(z: number): Frame => frame(7, z, -HALF), (z: number): Frame => frame(-7, z, HALF)];
  house(at, left(-5.2), 10.4, 9.6, NIGHT.ochre, Skin.plaster, NIGHT.shutter);
  house(at, right(-5.2), 10.4, 11.2, NIGHT.brick, Skin.brick, NIGHT.shutterBlue);
  house(at, left(-16.6), 12.4, 11.6, NIGHT.blue, Skin.plaster, NIGHT.shutterBlue);
  house(at, right(-17), 13.2, 8.8, NIGHT.ochre, Skin.plaster, NIGHT.shutter);
  house(at, frame(0, -24, 0), 15, 12.4, NIGHT.brick, Skin.brick, NIGHT.shutter);
  wallLamp(at, left(-5.2), -1.2, 3.62);
  wallLamp(at, right(-5.2), 2.4, 3.62);
  wallLamp(at, left(-16.6), 0, 3.62);
  // Kerb, a drain, and what the shopkeepers left at the walls.
  mesh.box(0, 0, -3.72, 14, 0.045, 0.24, { color: hex("#8b90a8"), skin: Skin.stone });
  mesh.box(-1.9, 0, -4.05, 0.7, 0.012, 0.36, fine(hex("#1c2340")));
  for (let i = 0; i < 6; i++) mesh.box(-2.17 + i * 0.11, 0.012, -4.05, 0.05, 0.012, 0.3, fine(NIGHT.metal));
  for (const [x, y, z, w, h, turn] of [[6.5, 0, -8.9, 0.62, 0.5, 0.2], [6.52, 0.5, -8.86, 0.55, 0.42, -0.15], [6.55, 0, -8.15, 0.5, 0.42, 0.4], [-6.5, 0, -1.2, 0.66, 0.5, 0.1], [-6.55, 0, -0.5, 0.5, 0.36, -0.2]] as const) crate(at, [x, y, z], w, h, turn, NIGHT.wood);
  front(at);
}
/** A slatted wooden crate. */
export function crate(at: Fitter, [x, y, z]: Vec3, wide: number, high: number, turn: number, wood: Rgb): void {
  const f = frame(x, z, turn, y);
  const half = wide / 2;
  at.slab(f, [-half + 0.03, half - 0.03], [0.02, high - 0.03], [-half + 0.03, half - 0.03], fine(shaded(wood, 0.45)), "u");
  for (let i = 0; i < 4; i++) {
    const own = frame(x + Math.sin(turn + i * HALF) * (half - 0.02), z + Math.cos(turn + i * HALF) * (half - 0.02), turn + i * HALF, y);
    for (let k = 0; k < 3; k++) at.slab(own, [-half, half], [(k * high) / 3 + 0.02, ((k + 1) * high) / 3 - 0.02], [-0.01, 0.022], fine(shaded(wood, 0.85 + at.next() * 0.5)), "k");
    at.slab(own, [half - 0.07, half + 0.02], [0, high], [-0.02, 0.045], fine(shaded(wood, 1.2)));
  }
}

/** The shop's face: two tall windows, a door between them, its name, and the green cross that is never switched off. */
function front(at: Fitter): void {
  const { mesh } = at;
  const f = frame(0, 0, Math.PI);
  const [frameLook, brass] = [fine(NIGHT.door), fine(hex("#8a7a4c"))];
  const wall: Look = { color: hex("#9fb3a2"), skin: Skin.plaster, id: mesh.freshId() };
  // The wall around the opening for the windows.
  for (const s of [-1, 1] as const) at.slab(f, s < 0 ? [-7.2, -4.62] : [4.62, 7.2], [0, 3.05], [-0.35, 0], wall, "u");
  at.slab(f, [-7.2, 7.2], [3.05, 10.2], [-0.35, 0], wall, "t");
  at.slab(f, [-7.2, 7.2], [9.9, 10.25], [-0.35, 0.4], fine(NIGHT.stone));
  at.slab(f, [-7.2, 7.2], [9.7, 9.9], [0, 0.2], fine(shaded(NIGHT.stone, 0.75)), "k");
  at.slab(f, [-7, 7], [4.5, 4.66], [0, 0.14], fine(NIGHT.stone), "k");
  for (const s of [-1, 1] as const) {
    const [a, b] = s < 0 ? [-4.62, -0.92] : [0.92, 4.62];
    // Below the window a panelled base, above it a row of small panes.
    at.slab(f, [a!, b!], [0, 0.52], [-0.35, 0.06], frameLook, "u");
    for (let i = 0; i < 4; i++) at.slab(f, [a! + 0.16 + i * 0.9, a! + 0.16 + i * 0.9 + 0.68], [0.12, 0.42], [0.06, 0.085], fine(shaded(NIGHT.door, 1.5)), "k");
    at.slab(f, [a! - 0.02, b! + 0.02], [0.52, 0.6], [-0.35, 0.16], fine(shaded(NIGHT.door, 1.7)));
    at.slab(f, [a!, b!], [2.5, 2.58], [-0.22, 0.05], frameLook);
    at.slab(f, [a!, b!], [2.97, 3.05], [-0.35, 0.05], frameLook);
    for (let i = 0; i <= 4; i++) {
      const u = a! + (i * (b! - a!)) / 4;
      const thick = i === 0 || i === 4 ? 0.09 : i === 2 ? 0.05 : 0;
      if (thick) at.slab(f, [Math.max(a!, u - thick), Math.min(b!, u + thick)], [0.6, 2.97], [-0.2, 0.05], frameLook);
      else at.slab(f, [u - 0.025, u + 0.025], [2.58, 2.97], [-0.18, 0.02], frameLook);
    }
    // Light on the panes, in long slanting strokes.
    for (const [u, y, long] of [[0.35, 1.2, 0.9], [0.52, 1.05, 1.25], [2.35, 1.5, 0.7], [2.5, 1.25, 1.05]] as const) {
      mesh.quad(f.at(a! + u, y, 0.02), f.at(a! + u + 0.05, y, 0.02), f.at(a! + u + 0.05 + long * 0.42, y + long, 0.02), f.at(a! + u + long * 0.42, y + long, 0.02), fine(hex("#a9dcc8"), { glow: 0.7 }));
    }
    // What is on show: pyramids of boxes and three great bottles, lit from below.
    at.slab(f, [a! + 0.1, b! - 0.1], [0.6, 0.64], [-0.9, -0.35], fine(TINT.wallPale));
    for (let row = 0; row < 4; row++) for (let i = 0; i < 4 - row; i++) at.box(f, [(a! + b!) / 2 - 0.62 + row * 0.155 + i * 0.31, (a! + b!) / 2 - 0.62 + row * 0.155 + i * 0.31 + 0.29], 0.64 + row * 0.24, 0.23, [-0.72, -0.5]);
    for (const [u, color] of [[0.55, "#2f8f76"], [3.1, "#8c3c2a"], [s < 0 ? 0.95 : 2.7, "#2c6d9e"]] as const) at.bottle(f.at(a! + u, 0.64, -0.58), 0.14, 0.72, hex(color), TINT.cream, { glow: 0.55 });
    at.lamps.push(glim((s * -2.7), 2.2, 0.8, "#bdeed9", 0.8, 6.5));
  }
  // The door case; the leaf itself moves.
  at.border(f, [-0.86, 0.86], [0, 2.4], [-0.35, 0.09], 0.1, fine(shaded(NIGHT.door, 1.5)), false);
  at.slab(f, [-0.96, 0.96], [2.5, 3.05], [-0.3, 0.02], frameLook);
  at.sign(f, 0, 2.58, 0.03, 1.5, 0.36, "مفتوح ٢٤ ساعة", "#0f3a2d", "#c8f7df", 0.7);
  at.slab(f, [-0.95, 0.95], [0, 0.03], [0, 0.55], fine(NIGHT.stone));
  // The name over it all.
  at.slab(f, [-4.85, 4.85], [3.2, 4.26], [0, 0.2], fine(hex("#1f5c48")));
  at.border(f, [-4.78, 4.78], [3.27, 4.19], [0.2, 0.26], 0.07, fine(hex("#79d9b0"), { glow: 1.5 }));
  at.sign(f, 0.5, 3.36, 0.22, 7.2, 0.74, "صيدلية الشفاء", "#1f5c48", "#e9fff2", 0.75);
  cross(at, frame(4.15, -0.2, Math.PI), 3.73, 0.3, 0.06);
  // A cross on an arm, for the whole street.
  const arm = frame(-5.55, -0.02, Math.PI);
  mesh.bar(arm.at(0, 6.35, 0), arm.at(0, 6.35, 1.1), 0.04, fine(TINT.ink), 5);
  mesh.bar(arm.at(0, 7.1, 0), arm.at(0, 6.4, 1), 0.025, fine(TINT.ink), 5);
  for (const h of [HALF, -HALF]) cross(at, frame(-5.55, -0.72, h), 5.55, 0.72, 0.09);
  at.lamps.push(glim(-5.4, 5, -1.6, "#5fe0a4", 1, 9));
  // Floors above, asleep.
  for (const u of [-5.1, -1.75, 1.75, 5.1]) windowOf(at, f, u, 5.35, 1.05, 1.65, NIGHT.shutter, u === 1.75 ? 1.2 : 0);
  for (const u of [-5.1, -1.75, 1.75]) windowOf(at, f, u, 7.75, 1.05, 1.5, NIGHT.shutter, 0);
  // A balcony with washing nobody took in.
  at.slab(f, [-3.1, -0.4], [4.86, 5], [0, 1], fine(NIGHT.stone));
  for (let u = -3.05; u <= -0.4; u += 0.19) mesh.bar(f.at(u, 5, 0.96), f.at(u, 5.92, 0.96), 0.016, fine(TINT.ink), 4);
  at.slab(f, [-3.1, -0.4], [5.9, 5.96], [0.92, 1], fine(TINT.ink));
  for (const [u, w, color] of [[-2.8, 0.5, "#cfd6e2"], [-2.15, 0.62, "#8f4f49"], [-1.4, 0.45, "#cfd6e2"]] as const) mesh.twoSided(f.at(u, 5.1, 1.03), f.at(u + w, 5.14, 1.04), f.at(u + w, 5.9, 1.02), f.at(u, 5.9, 1.02), fine(hex(color), { sway: () => 0.03 }));
  // Brass plate, letter box, and the list of who has been waiting.
  at.slab(f, [-5.25, -4.85], [1.35, 1.65], [0, 0.03], brass, "k");
  at.slab(f, [4.95, 5.75], [1.05, 2.1], [0, 0.05], fine(TINT.ink), "k");
  for (let i = 0; i < 7; i++) at.panel(f, [5.03, 5.03 + 0.3 + at.next() * 0.34], [1.18 + i * 0.12, 1.2 + i * 0.12], 0.055, fine(TINT.paper));
}
/** A cross of light. */
export function cross(at: Fitter, f: Frame, y: number, r: number, deep: number, color = TINT.tube, glow = 2.2): void {
  const k = r * 0.36;
  const dark = fine(TINT.ink);
  at.slab(f, [-r - 0.05, r + 0.05], [y - k - 0.05, y + k + 0.05], [0, deep], dark);
  at.slab(f, [-k - 0.05, k + 0.05], [y - r - 0.05, y + r + 0.05], [0, deep * 0.99], dark);
  const lit = fine([color[0] * 0.55, color[1], color[2] * 0.75], { glow });
  at.panel(f, [-r, r], [y - k, y + k], deep + 0.012, lit);
  at.panel(f, [-k, k], [y - r, y + r], deep + 0.014, lit);
  // Rings within, as on every pharmacy of the city.
  at.panel(f, [-r * 0.68, r * 0.68], [y - k * 0.34, y + k * 0.34], deep + 0.018, fine(shaded(TINT.board, 0.8)));
  at.panel(f, [-k * 0.34, k * 0.34], [y - r * 0.68, y + r * 0.68], deep + 0.019, fine(shaded(TINT.board, 0.8)));
}

// ---------- The small shop ----------

export function shop(at: Fitter): void {
  const { mesh } = at;
  const [right, left] = [frame(-4.5, 4.6, HALF), frame(4.5, 4.6, -HALF)];
  const wallInk = { dado: 1.05, paint: hex("#a3bdb0"), tile: hex("#c9d8cd") };
  for (const f of [right, left]) at.wall(f, [-4.3, 4.3], [0, 3.35], wallInk);
  // Behind the front there is a ceiling, low enough to touch.
  mesh.quad([-4.5, 3.35, 0.3], [4.5, 3.35, 0.3], [4.5, 3.35, 9.05], [-4.5, 3.35, 9.05], { color: hex("#6f877b"), skin: Skin.plaster, id: mesh.freshId() });
  for (const z of [2.2, 4.6, 7]) mesh.box(0, 3.2, z, 9, 0.15, 0.2, fine(TINT.trim), "ew");
  at.wall(frame(0, 0.36, 0), [-4.5, -0.96], [2.97, 3.35], wallInk);
  at.wall(frame(0, 0.36, 0), [0.96, 4.5], [2.97, 3.35], wallInk);
  // His right: a cabinet as old as the shop, with what is left of the good stock.
  at.shelf(right, { u: [-3, 3], y: [0.1, 2.2], deep: 0.8, pitch: 0.5, top: true, kind: "mixed" });
  // His left: the counter with its lit case, the till, and the brown bottles behind it.
  at.shelf(left, { u: [-2.6, 2.6], y: [1.1, 3.0], deep: 0.36, pitch: 0.46, kind: "bottles", full: 0.97 });
  const desk = frame(2.2, 4.8, -HALF);
  at.slab(desk, [-1.8, 1.8], [0, 0.36], [-0.9, 0], fine(TINT.steelDark), "u");
  at.slab(desk, [-1.8, 1.8], [0.36, 1.02], [-0.9, -0.42], fine(TINT.board), "u");
  at.panel(desk, [-1.74, 1.74], [0.36, 1.02], -0.4, fine(TINT.tube, { glow: 0.95 }));
  at.slab(desk, [-1.86, 1.86], [1.02, 1.1], [-0.92, 0.05], fine(TINT.wallPale));
  for (const u of [-1.78, -0.6, 0.6, 1.78]) at.slab(desk, [u - 0.03, u + 0.03], [0.36, 1.02], [-0.05, 0], fine(TINT.steelPale));
  at.slab(desk, [-1.74, 1.74], [0.66, 0.685], [-0.4, -0.05], fine(TINT.steelPale));
  for (const y of [0.37, 0.69]) at.stock(desk, [-1.7, 1.7], y, 0.28, -0.06, { full: 0.8 });
  at.slab(desk, [0.85, 1.35], [1.1, 1.3], [-0.7, -0.25], fine(TINT.grey));
  at.slab(desk, [0.9, 1.3], [1.3, 1.55], [-0.62, -0.5], fine(TINT.steelDark));
  at.panel(desk, [0.95, 1.25], [1.35, 1.5], -0.495, fine(TINT.tube, { glow: 1.4 }));
  mesh.lathe(...desk.at(-1.3, 1.1, -0.45), [[0.12, 0], [0.14, 0.06], [0.14, 0.22], [0.08, 0.27], [0.08, 0.32], [0, 0.34]], fine(hex("#a35544")), 9);
  for (let i = 0; i < 3; i++) at.slab(frame(desk.at(-0.2, 0, -0.4)[0], desk.at(-0.2, 0, -0.4)[2], -HALF + 0.2 - i * 0.12), [-0.2, 0.2], [1.1 + i * 0.02, 1.12 + i * 0.02], [-0.14, 0.14], fine(TINT.paper));
  // A scale for people, an eye chart and a calendar that stopped.
  const poster = (f: Frame, u: number, y: number, w: number, h: number, color: string): void => {
    at.slab(f, [u - w / 2 - 0.03, u + w / 2 + 0.03], [y - 0.03, y + h + 0.03], [0, 0.025], fine(TINT.trim), "k");
    at.panel(f, [u - w / 2, u + w / 2], [y, y + h], 0.03, fine(hex(color)));
  };
  poster(right, 3.7, 1.35, 0.62, 1.15, "#dfe7d6");
  for (let i = 0; i < 6; i++) for (let k = 0; k <= i; k++) at.panel(right, [3.7 - (i * 0.045) + k * 0.09 - 0.03, 3.7 - (i * 0.045) + k * 0.09 + 0.03], [2.32 - i * 0.16, 2.4 - i * 0.16], 0.036, fine(TINT.ink));
  at.tube(-1.4, 3.05, 3.4, 1.6, { power: 0.55, radius: 6, hang: 0 });
  at.tube(-1.4, 3.05, 6.6, 1.6, { power: 0.55, radius: 6, hang: 0 });
  // One warm lamp still burns over the counter.
  mesh.bar([2.6, 3.35, 4.8], [2.6, 2.62, 4.8], 0.012, fine(TINT.ink), 4);
  mesh.lathe(2.6, 2.34, 4.8, [[0.24, 0], [0.13, 0.15], [0.04, 0.27], [0, 0.29]], fine(hex("#2f6b56")), 10);
  mesh.lathe(2.6, 2.26, 4.8, [[0, 0], [0.06, 0.02], [0.08, 0.08], [0.04, 0.14]], fine(hex("#ffdf9a"), { glow: 3 }), 7);
  at.lamps.push(glim(2.5, 2.3, 4.8, "#ffc878", 0.55, 4.5));
  // Behind the wall that slides, the dark it slides into.
  for (const s of [-1, 1] as const) {
    at.slab(frame(s * 7, 8.86, 0), [-2.5, 2.5], [0, 7.6], [-0.05, 0], fine(TINT.deep), "k");
    at.shade(s < 0 ? [-9.4, -4.5] : [4.5, 9.4], [8.7, 9]);
  }
  at.slab(frame(0, 9.4, 0), [-9.4, 9.4], [5.4, 9], [-0.6, 0.35], { color: TINT.wall, skin: Skin.plaster });
  at.shade([-4.8, -4.5], [0.3, 9]);
  at.shade([4.5, 4.8], [0.3, 9]);
}

// ---------- The waiting hall ----------

const [HALL0, HALL1, WIDE] = [9.75, 43.4, 9.1];
/** Seats of bent tin, screwed to one long bar. */
function chairs(at: Fitter, f: Frame, [u0, u1]: Range): void {
  const { mesh } = at;
  const n = Math.round((u1 - u0) / 0.75);
  const step = (u1 - u0) / n;
  const [tin, leg] = [fine(TINT.steel), fine(TINT.greyDark)];
  at.slab(f, [u0, u1], [0.36, 0.42], [0.32, 0.4], leg);
  for (let i = 0; i < n; i++) {
    const u = u0 + (i + 0.5) * step;
    at.slab(f, [u - 0.31, u + 0.31], [0.42, 0.47], [0.2, 0.74], tin);
    mesh.quad(f.at(u - 0.3, 0.52, 0.22), f.at(u + 0.3, 0.52, 0.22), f.at(u + 0.28, 0.96, 0.08), f.at(u - 0.28, 0.96, 0.08), fine(TINT.steelPale));
    mesh.quad(f.at(u + 0.3, 0.52, 0.19), f.at(u - 0.3, 0.52, 0.19), f.at(u - 0.28, 0.96, 0.05), f.at(u + 0.28, 0.96, 0.05), tin);
    if (i % 2 === 0) for (const o of [0.16, 0.62]) mesh.bar(f.at(u - step / 2 + 0.04, 0, o), f.at(u - step / 2 + 0.04, 0.4, 0.36), 0.022, leg, 4);
  }
}
/** Two windows beside the gate, each with its number, its lamp and somebody behind the milk glass who does not look up. */
function booth(at: Fitter, s: -1 | 1): void {
  const { mesh } = at;
  const { x0, x1, z } = BOOTH;
  const deep = HALL1 - z;
  const f = frame((s * (x0 + x1)) / 2, HALL1, Math.PI);
  const half = (x1 - x0) / 2;
  at.slab(f, [-half, half], [0, 1.04], [0, deep - 0.05], fine(TINT.board), "ku");
  at.slab(f, [-half, half], [0, 0.14], [0, deep - 0.02], fine(TINT.steelDark), "ku");
  at.slab(f, [-half - 0.04, half + 0.04], [1.04, 1.12], [0, deep], fine(TINT.wallPale), "k");
  for (let i = 0; i < 6; i++) at.slab(f, [-half + 0.12 + (i * (half * 2 - 0.12)) / 6, -half + ((i + 1) * (half * 2 - 0.12)) / 6], [0.24, 0.92], [deep - 0.05, deep - 0.03], fine(shaded(TINT.board, 1.22)), "k");
  at.slab(f, [-half - 0.04, half + 0.04], [2.62, 3.1], [0, deep - 0.1], fine(TINT.steelDark), "k");
  for (const [n, u] of [-half / 2, half / 2].entries()) {
    const w = half / 2 - 0.16;
    const shut = s > 0 && n === 1;
    // The glass, and behind it a light and a shape; one of the four is closed for ever.
    at.panel(f, [u - w, u + w], [1.12, 2.62], 0.14, shut ? fine(shaded(TINT.steel, 0.8)) : fine(hex("#8fe0bd"), { glow: 1.05 }));
    if (shut) for (let y = 1.16; y < 2.6; y += 0.13) at.slab(f, [u - w, u + w], [y, y + 0.1], [0.14, 0.18], fine(shaded(TINT.steel, 0.7 + at.next() * 0.3)), "k");
    else {
      const dark = fine(shaded(TINT.board, 0.62), { glow: 0.3, id: mesh.freshId() });
      const lean = n ? 0.14 : -0.2;
      const outline = [[-0.34, 1.12], [0.34, 1.12], [0.33, 1.46], [0.26, 1.62], [0.1, 1.7], [0.09, 1.78], [0.14, 1.88], [0.14, 2.02], [0.07, 2.12], [-0.07, 2.12], [-0.14, 2.02], [-0.14, 1.88], [-0.09, 1.78], [-0.1, 1.7], [-0.26, 1.62], [-0.33, 1.46]] as const;
      const out: Vec3 = [0, 0, -1];
      outline.forEach(([a, y], i) => {
        const [b, up] = outline[(i + 1) % outline.length]!;
        mesh.tri(f.at(u + lean, 1.5, 0.145), f.at(u + lean + a, y, 0.145), f.at(u + lean + b, up, 0.145), out, out, out, dark);
      });
      at.slab(f, [u - 0.24, u + 0.24], [1.12, 1.3], [0.15, 0.19], fine(TINT.ink), "k");
    }
    at.border(f, [u - w, u + w], [1.12, 2.62], [0.1, 0.24], 0.08, fine(TINT.steelPale), false);
    at.sign(f, u, 2.68, deep - 0.09, 0.72, 0.36, `${s < 0 ? n + 1 : n + 3}`, "#0e261f", shut ? "#6b7d74" : "#aef0cf", shut ? 0.1 : 1);
    // What lies on the sill: slips, a stamp, a bell that nobody answers.
    for (let i = 0; i < 3; i++) at.slab(f, [u - w + 0.1 + i * 0.05, u - w + 0.36 + i * 0.05], [1.12 + i * 0.012, 1.13 + i * 0.012], [0.32 + i * 0.03, 0.52 + i * 0.03], fine(TINT.paper));
    mesh.lathe(...f.at(u + w - 0.24, 1.12, 0.48), [[0.09, 0], [0.09, 0.02], [0.075, 0.06], [0.02, 0.095], [0.02, 0.12], [0, 0.125]], fine(hex("#8a7a4c")), 9);
    if (!shut) at.lamps.push(glim(...f.at(u, 2, 1.1), "#a8ecd0", 0.5, 4.5));
  }
  for (const u of [-half, 0, half]) at.slab(f, [u - 0.09, u + 0.09], [1.12, 2.62], [0, 0.3], fine(TINT.steel), "k");
}
/** A door with a pane of milk glass and a number, behind which nobody answers. */
function office(at: Fitter, f: Frame, u: number, number: string, lit: boolean): void {
  const [w, h] = [0.62, 2.35];
  at.slab(f, [u - w, u + w], [0, h], [0, 0.05], fine(TINT.board), "ku");
  at.border(f, [u - w, u + w], [0, h], [0, 0.12], 0.12, fine(TINT.steelPale), false);
  at.panel(f, [u - w + 0.16, u + w - 0.16], [1.15, h - 0.16], 0.055, lit ? fine(hex("#8fe0bd"), { glow: 0.95 }) : fine(shaded(TINT.glass, 0.8)));
  at.border(f, [u - w + 0.16, u + w - 0.16], [1.15, h - 0.16], [0.05, 0.075], 0.035, fine(TINT.trim));
  at.slab(f, [u - w + 0.16, u + w - 0.16], [0.18, 0.95], [0.05, 0.07], fine(shaded(TINT.board, 1.25)), "k");
  at.slab(f, [u + w - 0.13, u + w - 0.07], [1.0, 1.05], [0.05, 0.15], fine(TINT.grey));
  at.sign(f, u, h + 0.2, 0.03, 0.62, 0.36, number, "#17392e", "#d8efe2", lit ? 0.8 : 0.1);
  // Somebody stands behind the glass.
  if (lit) {
    at.panel(f, [u - 0.2, u + 0.16], [1.15, 1.62], 0.06, fine(shaded(TINT.board, 0.8), { glow: 0.5 }));
    at.panel(f, [u - 0.12, u + 0.08], [1.62, 1.9], 0.06, fine(shaded(TINT.board, 0.8), { glow: 0.5 }));
  }
}
export function hall(at: Fitter): void {
  const { mesh } = at;
  const [right, left] = [frame(-WIDE, 0, HALF), frame(WIDE, 0, -HALF)];
  // u runs against z on his right, and with it on his left.
  at.wall(right, [-HALL1, -HALL0], [0, 9]);
  // Low windows and a door for those who work here: behind them runs their passage.
  const [from, door] = [14, PASSAGEWAY.door];
  for (const u of [[HALL0, from], [33, door[0]], [door[1], HALL1]] as const) at.wall(left, u, [0, 9]);
  at.wall(left, [from, 33], [0, 1], { dado: 1.02 });
  at.wall(left, [from, 33], [2.14, 9]);
  at.wall(left, door, [3.2, 9]);
  at.border(left, door, [0, 3.2], [0, 0.1], 0.14, fine(TINT.steelPale), false);
  at.sign(left, 36, 3.42, 0.04, 2.3, 0.42, "للموظفين فقط · STAFF", "#8a3f2e", "#f0e6cf", 0.3);
  for (const s of [-1, 1] as const) at.wall(frame(s * 7, HALL0, 0), [-2.4, 2.4], [0, 9]);
  const back = frame(0, HALL1, Math.PI);
  at.wall(back, [-9.1, -1.9], [0, 9]);
  at.wall(back, [-1.9, 1.9], [3.6, 9]);
  // On his right there is a hole in it, high over the gate: the gallery goes through.
  at.wall(back, [5.2, 9.1], [0, 9]);
  at.wall(back, [1.9, 2.2], [0, 9]);
  at.wall(back, [2.2, 5.2], [0, 5.42]);
  at.wall(back, [2.2, 5.2], [8.1, 9]);
  at.border(back, [2.2, 5.2], [5.5, 8.1], [0, 0.1], 0.12, fine(TINT.steelPale), false);
  for (const s of [-1, 1] as const) {
    at.shade(s < 0 ? [-9.6, -9.1] : [9.1, 9.6], [9.5, 44]);
    at.shade(s < 0 ? [-9.4, -4.6] : [4.6, 9.4], [9.5, 9.75]);
    at.shade(s < 0 ? [-9.4, -1.9] : [1.9, 9.4], [43.4, 44]);
  }
  // His right: rooms for whoever is called, between flat pillars.
  for (const [i, z] of [12, 17.5, 23, 28.5, 34, 39.5].entries()) {
    office(at, right, -z, `${i + 1}`, i === 1 || i === 4);
    const pillar = z + 2.75;
    at.slab(right, [-pillar - 0.22, -pillar + 0.22], [0, 7.8], [0, 0.16], { color: TINT.wallPale, skin: Skin.plaster }, "k");
    at.slab(right, [-pillar - 0.28, -pillar + 0.28], [0, 0.35], [0, 0.22], fine(TINT.trim), "k");
  }
  // Between the pillars, what everybody here has read a thousand times.
  const notices = [["الرجاء الانتظار", "#47685c", "#dcebdf"], ["الهدوء · SILENCE", "#a4553f", "#f0e6cf"], ["رقم لكل مريض", "#dcebdf", "#2f4c42"], ["WAIT · انتظر", "#47685c", "#dcebdf"], ["لا أدوية بلا اسم", "#dcebdf", "#8a3f2e"]] as const;
  for (const [i, [text, paper, ink]] of notices.entries()) {
    const u = -(12 + i * 5.5);
    const y = 3.55 + (i % 2) * 0.35;
    at.border(right, [u - 1.35, u + 1.35], [y, y + 2.1], [0, 0.07], 0.09, fine(TINT.steelDark));
    at.panel(right, [u - 1.35, u + 1.35], [y, y + 2.1], 0.02, fine(hex(paper)));
    at.sign(right, u, y + 0.12, 0.035, 2.4, 0.56, text, paper, ink, 0.12);
    capsule(at, right, u, y + 1.36, 0.27, 0.62, i * 0.5 - 0.7, hex(ink), shaded(hex(ink), i % 2 ? 0.6 : 1.7));
  }
  // His left: stock up to the ceiling, over the heads of those who sit there.
  for (let i = 0; i < 6; i++) {
    if (i === 4) continue;
    const z = 11.2 + i * 5.3;
    at.shelf(left, { u: [z, z + 5.1], y: [2.35, 6.9], deep: 0.78, pitch: 0.75, bay: 1.7, kind: "big", full: 0.86 });
    at.slab(left, [z, z + 5.1], [2.16, 2.32], [0, 0.8], fine(TINT.steelDark));
    for (const u of [z + 0.3, z + 2.55, z + 4.8]) mesh.bar(left.at(u, 1.7, 0.02), left.at(u, 2.2, 0.62), 0.03, fine(TINT.steelDark), 4);
  }
  chairs(at, frame(-8, 0, HALF), [-29, -17.4]);
  chairs(at, frame(-8, 0, HALF), [-41, -35.4]);
  chairs(at, frame(8.1, 0, -HALF), [14, 33]);
  // Two rows back to back in the middle, and what people leave on them.
  for (const [z0, z1] of ROWS) {
    chairs(at, frame(-4.6, 0, HALF), [-z1, -z0]);
    chairs(at, frame(-4.6, 0, -HALF), [z0, z1]);
    mesh.box(-4.05, 0.47, z0 + 3.1, 0.3, 0.015, 0.42, fine(TINT.paper));
    mesh.box(-5.1, 0.47, z1 - 2.2, 0.32, 0.26, 0.4, fine(TINT.rust));
  }
  // The posts of the queue, right across: their bands move.
  for (const x of ROPE.posts) {
    mesh.lathe(x, 0, ROPE.z, [[0.19, 0], [0.19, 0.03], [0.05, 0.07], [0.035, 0.1], [0.035, 0.94], [0.06, 0.96], [0.06, 1], [0, 1.02]], fine(TINT.steelPale), 9);
  }
  for (const s of [-1, 1] as const) booth(at, s);
  // Where one stands in line, worn into the floor; and the rails of the shelf that comes between.
  const worn = fine(TINT.wallPale);
  for (let i = 0; i < LINE.count + 1; i++) {
    const z = LINE.z + (i - 0.5) * LINE.step;
    mesh.box(LINE.x, 0, z, 1.1, 0.006, 0.05, worn);
  }
  for (const x of [LINE.x - 0.75, LINE.x + 0.75]) mesh.box(x, 0, LINE.z + (LINE.count / 2 - 0.5) * LINE.step, 0.05, 0.006, LINE.count * LINE.step + 0.6, worn);
  const [rail0, rail1] = [RACK.from - RACK.hd - 0.3, RACK.to + RACK.hd + 0.3];
  for (const x of [RACK.x - 0.24, RACK.x + 0.24]) mesh.box(x, 0, (rail0 + rail1) / 2, 0.06, 0.022, rail1 - rail0, fine(TINT.greyDark));
  for (let z = rail0 + 0.3; z < rail1; z += 1.2) mesh.box(RACK.x, 0, z, 0.72, 0.012, 0.13, fine(TINT.steelDark));
  // The machine that gives out numbers.
  const post = frame(MACHINE.x, MACHINE.z, Math.PI);
  mesh.lathe(MACHINE.x, 0, MACHINE.z, [[0.21, 0], [0.21, 0.05], [0.06, 0.1], [0.06, 0.8]], fine(TINT.greyDark), 10);
  at.slab(post, [-0.17, 0.17], [0.76, 1.2], [-0.14, 0.12], fine(TINT.steelPale));
  at.panel(post, [-0.13, 0.13], [0.98, 1.14], 0.126, fine(TINT.tube, { glow: 2 }));
  at.slab(post, [-0.08, 0.08], [0.88, 0.92], [0.1, 0.135], fine(TINT.ink));
  mesh.twoSided(post.at(-0.05, 0.9, 0.13), post.at(0.05, 0.9, 0.13), post.at(0.05, 0.72, 0.2), post.at(-0.05, 0.72, 0.2), fine(TINT.paper, { glow: 0.5 }));
  for (let i = 0; i < 9; i++) mesh.box(MACHINE.x + at.between(-0.9, 0.7), 0.004, MACHINE.z + at.between(-0.5, 1.4), 0.09, 0.005, 0.13, fine(TINT.paper));
  // The board: a tin case on two chains. Its number moves.
  const board = frame(0, 43.1, Math.PI);
  at.slab(board, [-3.1, 3.1], [3.95, 6.65], [-0.16, 0.1], fine(TINT.ink));
  at.border(board, [-3, 3], [4.05, 6.55], [0.1, 0.18], 0.1, fine(TINT.steelPale));
  at.sign(board, 0, 5.92, 0.12, 5.2, 0.52, "يُخدم الآن · NOW SERVING", "#0e261f", "#aef0cf", 1);
  for (const u of [-2.6, 2.6]) mesh.bar(board.at(u, 6.7, 0), board.at(u, 8.4, 0), 0.03, fine(TINT.ink), 4);
  at.lamps.push(glim(0, 4.6, 42, "#b0ecd1", 0.95, 9));
  // Two clocks that do not agree, and have no hands to agree with.
  for (const [f, u] of [[right, -20.25], [frame(0, HALL1, Math.PI), -5.4]] as const) {
    for (let i = 0; i < 12; i++) {
      const [a, b] = [(i / 12) * Math.PI * 2, ((i + 1) / 12) * Math.PI * 2];
      const rim = (t: number, r: number, o: number): Vec3 => f.at(u + Math.sin(t) * r, 5.4 + Math.cos(t) * r, o);
      mesh.tri(f.at(u, 5.4, 0.09), rim(b, 0.62, 0.09), rim(a, 0.62, 0.09), [0, 0, 1], [0, 0, 1], [0, 0, 1], fine(TINT.paper, { glow: 0.45, id: 77 }));
      mesh.quad(rim(a, 0.7, 0.13), rim(a, 0.58, 0.13), rim(b, 0.58, 0.13), rim(b, 0.7, 0.13), fine(TINT.trim));
      mesh.bar(rim(a, 0.46, 0.1), rim(a, 0.56, 0.1), 0.018, fine(TINT.ink), 3);
    }
  }
  television(at);
  // Dead plants in the corners.
  for (const [x, z] of CLUTTER.filter(({ what }) => what === "plant").map((one) => [one.x, one.z] as const)) {
    mesh.lathe(x, 0, z, [[0.2, 0], [0.27, 0.42], [0.3, 0.42], [0.3, 0.5], [0.24, 0.5], [0, 0.46]], fine(TINT.rust), 9);
    for (let i = 0; i < 6; i++) {
      const a = i * 1.1 + z;
      mesh.wire([[x, 0.45, z], [x + Math.sin(a) * 0.12, 0.95 + 0.1 * (i % 3), z + Math.cos(a) * 0.12], [x + Math.sin(a) * 0.4, 1.1 + 0.16 * (i % 2), z + Math.cos(a) * 0.4], [x + Math.sin(a) * 0.52, 0.85, z + Math.cos(a) * 0.52]], 0.016, fine(hex("#5c6a4c")), 3);
    }
  }
  // Overhead: girders, tubes in two rows, bulbs on long cables.
  for (let z = 13.2; z < 43; z += 5.9) at.truss([-9.1, 8.2, z], [9.1, 8.2, z], 0.6);
  for (let i = 0; i < 6; i++) {
    const z = 12.6 + i * 5.7;
    at.tube(i === 5 ? -0.4 : -3.4, 6.1, z, 3.2, { power: 0.84, radius: 7.6, hang: 2 });
    if (i !== 3) at.tube(4.1, 6.1, z + 1.2, 3.2, { power: 0.7, radius: 7.6, hang: 2 });
  }
  for (const [x, z] of [[-5.3, 16.1], [6.9, 25], [-5.3, 27.9], [6.5, 36.7]] as const) at.pendant(x, 4.3, z, 3.9);
  at.pipe([[-8.8, 7.9, 9.8], [-8.8, 7.9, 36], [-8.8, 8.4, 36.4], [-8.8, 8.4, 43.4]], 0.13, TINT.board);
}
/** The picture of a tablet in two colours, tilted. */
function capsule(at: Fitter, f: Frame, u: number, y: number, r: number, half: number, tilt: number, a: Rgb, b: Rgb): void {
  const [c, s] = [Math.cos(tilt), Math.sin(tilt)];
  const p = (x: number, up: number): Vec3 => f.at(u + x * c - up * s, y + x * s + up * c, 0.03);
  const normal: Vec3 = [Math.sin(f.heading), 0, Math.cos(f.heading)];
  for (const [side, color] of [[1, a], [-1, b]] as const) {
    const look = fine(color, { id: at.mesh.freshId() });
    const rim = Array.from({ length: 9 }, (_, i) => -Math.PI / 2 + (i / 8) * Math.PI).map((t) => [side * (half - r + Math.cos(t) * r), side * Math.sin(t) * r] as const);
    const round = [[0, -side * r], ...rim, [0, side * r]] as const;
    for (let i = 0; i + 1 < round.length; i++) at.mesh.tri(p(0, 0), p(round[i]![0]!, round[i]![1]!), p(round[i + 1]![0]!, round[i + 1]![1]!), normal, normal, normal, look);
  }
}
/** High in a corner a television shows the queue, as it was. */
function television(at: Fitter): void {
  const f = frame(-8, 42.2, 2.3, 4.6);
  at.slab(f, [-0.55, 0.55], [-0.42, 0.42], [-0.7, 0], fine(TINT.ink));
  at.panel(f, [-0.46, 0.36], [-0.34, 0.34], 0.012, fine(hex("#7fc9ab"), { glow: 1.1 }));
  for (let i = 0; i < 4; i++) {
    at.panel(f, [-0.38 + i * 0.19, -0.26 + i * 0.19], [-0.34, 0 + i * 0.03], 0.016, fine(TINT.greyDark, { glow: 0.5 }));
    at.panel(f, [-0.36 + i * 0.19, -0.28 + i * 0.19], [i * 0.03, 0.1 + i * 0.03], 0.017, fine(TINT.greyDark, { glow: 0.5 }));
  }
  at.mesh.bar(f.at(0, 0.42, -0.4), f.at(0, 1.6, -0.4), 0.05, fine(TINT.ink), 5);
}
