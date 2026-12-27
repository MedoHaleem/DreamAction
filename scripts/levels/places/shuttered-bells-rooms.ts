import { BANKS, BELLS, CHIMNEY, COLUMNS_THREE, FRAMES, HEAP, HORSES, LAID, LANES, MADE, RING, SLEEPERS, SWEEP } from "../../../src/levels/places/shuttered-bells";
import { Y } from "../../../src/levels/places/shuttered-plan";
import { hex, type Look, type Rgb, type Vec3 } from "../../../src/ui/campaign/town/mesh";
import { COAT, coat, hat, portal } from "./shuttered-doors";
import { EMBER, face, fine, type Frame, frameAt, GOLD, knob, ROOM, scale, sconce, type Site, Skin, throwLight, TONE, vary } from "./shuttered-kit";
import { patch } from "./shuttered-landmarks";
import { upper } from "./shuttered-lung-rooms";
import { disc, hoop, planeOf } from "./stairwell-kit";

/** Night 3, second round: bedsteads for railings, a chimney of them, forty people, a roundabout of doors, his own bed, and the great bell. */

const { PI, sin, cos } = Math;
const [N, E, S, W] = [0, PI / 2, PI, -PI / 2];
const y = Y.well;
const above = (x: number, up: number, z: number): ReturnType<typeof planeOf> => ({ ...planeOf([x, up, z], [1, 0, 0], [0, 0, 1]), n: [0, -1, 0] });
const ground = (x: number, z: number, up = 0.008): ReturnType<typeof planeOf> => planeOf([x, y + up, z], [1, 0, 0], [0, 0, -1]);

/** The end of a bed, on end: two posts, two rails and bars between them. Its zero is the middle of its foot. */
export function bedEnd(f: Frame, wide: number, high: number, look: Look, knobs?: Look, lean = 0): void {
  const p = (x: number, up: number): Vec3 => [x + lean * up, up, 0];
  for (const s of [-1, 1]) {
    f.bar(p((s * wide) / 2, 0), p((s * wide) / 2, high), 0.045, look, 5);
    if (knobs) f.bar(p((s * wide) / 2, high), p((s * wide) / 2, high + 0.13), 0.075, knobs, 6);
  }
  for (const k of [0.3, 0.92]) f.bar(p(-wide / 2, high * k), p(wide / 2, high * k), 0.032, look, 4);
  for (let i = 1; i < 5; i++) f.bar(p(-wide / 2 + (i * wide) / 5, high * 0.3), p(-wide / 2 + (i * wide) / 5, high * 0.92), 0.016, look, 3);
}

/** Bedsteads side by side as railings, and behind them on one side a wall of lit frosted glass: their shadows lie across the whole floor. */
function alley(site: Site): void {
  const { mesh, next } = site;
  for (const { x, z, hd } of FRAMES) {
    const count = 5;
    for (let i = 0; i < count; i++) {
      const at = z - hd + ((i + 0.5) * hd * 2) / count;
      const tone = vary(next, [hex("#c9c4b4"), hex("#8fa39a"), hex("#b06a4a")][i % 3]!, 0.12);
      bedEnd(frameAt(mesh, x, y, at, E), (hd * 2) / count - 0.12, 2.35 + next() * 0.3, fine(tone, { id: mesh.freshId() }), fine(TONE.brass));
    }
  }
  const south = frameAt(mesh, 0, y, -30.97, N);
  for (let x = -51; x < -22; x += 3.6) {
    south.sheet([[x, 0.6, 0.02], [x + 2.9, 0.6, 0.02], [x + 2.9, 4.0, 0.02], [x, 4.0, 0.02]], [0, 0, 1], { color: hex("#ffeeb8"), glow: 1.5 });
    for (const a of [0, 1.45, 2.9]) south.box(x + a, 0.55, 0.06, 0.1, 3.5, 0.1, fine(TONE.wood));
    south.box(x + 1.45, 2.4, 0.06, 2.9, 0.1, 0.1, fine(TONE.wood));
    throwLight(site, [x + 1.45, y + 2.2, -28.8], "#ffe8a8", 1.5, 12, 5);
    // The shadows of the bars, long and slanting.
    for (let i = 0; i < 7; i++) {
      const a = x + i * 0.46;
      face(mesh, [[a, y + 0.006, -30.6], [a + 0.13, y + 0.006, -30.6], [a + 2.7, y + 0.006, -19], [a + 2.2, y + 0.006, -19]], [0, 1, 0], { color: hex("#2e221e"), id: 65 });
    }
  }
  // Somebody stands behind the third pane.
  south.sheet([[-43.3, 0.62, 0.03], [-42.5, 0.62, 0.03], [-42.6, 2.0, 0.03], [-43.2, 2.0, 0.03]], [0, 0, 1], { color: hex("#4a3a2a"), glow: 0.2 });
  disc(mesh, planeOf(south.at(-42.9, 2.2, 0.031), [1, 0, 0], [0, 1, 0]), 0, 0.22, 0, { color: hex("#4a3a2a"), glow: 0.2 }, 12);
  // The bell rope runs along the wall, from hook to hook.
  let from: Vec3 = [-13.6, y + 3.2, -13.2];
  for (const to of [[-14.2, y + 3.0, -30.6], [-22, y + 3.6, -17.3], [-30, y + 3.4, -17.2], [-38, y + 3.6, -17.2], [-46, y + 3.4, -17.2], [-55, y + 3.6, -20]] as const) {
    if (to[0] !== -14.2) mesh.wire([from, [(from[0] + to[0]) / 2, Math.min(from[1], to[1]) - 0.45, (from[2] + to[2]) / 2], [...to]], 0.03, fine(hex("#d8b050"), { glow: 0.35 }), 5);
    knob(mesh, [...to], 0.09, fine(TONE.brass));
    from = [...to];
  }
}
/** What he reads before it: a plate, a rope, and the landing behind bars. */
function nightBell(site: Site): void {
  const { mesh, next } = site;
  portal(site, -18, y, -12.25, S);
  const f = frameAt(mesh, -14.6, y, -11.97, N);
  f.box(0, 1.5, 0.05, 1.5, 0.95, 0.07, fine(hex("#c89a44"), { glow: 0.25 }), { bevel: 0.03 });
  for (let r = 0; r < 4; r++) f.box((next() - 0.5) * 0.1, 2.22 - r * 0.17, 0.095, 1.05 - (r % 2) * 0.35, 0.06, 0.012, { color: TONE.soot });
  for (const x of [-0.4, 0, 0.4]) disc(mesh, planeOf(f.at(x, 1.3, 0.04), f.way(1, 0, 0), f.way(0, 1, 0)), 0, 0.11, 0, fine(GOLD, { glow: 0.9 }), 12);
  throwLight(site, f.at(0, 1.9, 1.2), "#ffd890", 1.4, 7, 4);
  throwLight(site, [-18, y + 2.8, -22], "#ffe0a0", 1.2, 11, 5);
  for (const [x, z, turn] of [[-14.05, -20, W], [-21.95, -14.6, E]] as const) sconce(site, x, y + 2.05, z, turn, { power: 1 });
}

/** The first bell hangs in a chimney that somebody has built of beds. */
function chimney(site: Site): void {
  const { mesh, next } = site;
  const high = y + 8;
  upper(site, [-73, -53, -34, -13], y + ROOM, high, hex("#1c2e54"), hex("#0e1830"));
  const [cx, cz] = [BELLS[0]!.x, BELLS[0]!.z];
  for (const post of CHIMNEY) for (let k = 0; k < 5; k++) {
    const f = frameAt(mesh, post.x, y + k * 1.62, post.z, k * 0.8 + next() * 0.4);
    bedEnd(f, 1.15, 1.7, fine(vary(next, hex("#9fb0cc"), 0.15), { id: mesh.freshId() }), fine(TONE.brass), (next() - 0.5) * 0.1);
    bedEnd(frameAt(mesh, post.x, y + k * 1.62, post.z, k * 0.8 + 1.6), 1.0, 1.6, fine(vary(next, hex("#7f90b0"), 0.15)));
  }
  // From post to post beds lie across, higher and higher round.
  for (let i = 0; i < 9; i++) {
    const turn = i % 4;
    const up = y + 2.6 + i * 0.62;
    const [dx, dz] = [[0, -3], [3, 0], [0, 3], [-3, 0]][turn] as [number, number];
    const [w, d] = turn % 2 ? [0.95, 5] : [5, 0.95];
    mesh.box(cx + dx, up, cz + dz, w, 0.07, d, fine(hex("#8fa0c0")), "");
    mesh.box(cx + dx, up + 0.07, cz + dz, w * 0.94, 0.2, d * 0.94, { color: vary(next, hex("#d8dce4"), 0.08) }, "");
  }
  disc(mesh, above(cx, high - 0.02, cz), 0, 2.5, 0, { color: hex("#dceaff"), glow: 1.9 }, 26);
  for (let k = 0; k < 3; k++) disc(mesh, ground(cx, cz, 0.008 + k * 0.003), 0, 3.2 - k * 0.9, 0, { color: scale(hex("#8fb0e8"), 0.7 + k * 0.14), glow: 0.22 + k * 0.1, id: 63 + (k % 2) }, 26);
  throwLight(site, [cx, y + 5.6, cz], "#cfe0ff", 1.9, 12, 5);
  throwLight(site, [cx, y + 1.6, cz], "#b8d0ff", 2.2, 13, 5);
  for (const [x, z] of [[-70.6, -31], [-55.6, -16], [-70.6, -16], [-55.6, -31]] as const) throwLight(site, [x, y + 2.6, z], "#7f9ae0", 1.1, 10, 5);
  portal(site, -63, y, -12.75, N);
}

/** Forty beds with forty red blankets. The only light burns low under them. */
function ward(site: Site): void {
  const { mesh, next } = site;
  SLEEPERS.forEach(({ x, z, out }, i) => {
    const f = frameAt(mesh, x, y, z, out > 0 ? E : W);
    const iron = fine(hex("#d0d4cc"), { id: mesh.freshId() });
    bedEnd(frameAt(mesh, x - out * 1.02, y, z, E), 0.95, 1.15, iron);
    bedEnd(frameAt(mesh, x + out * 1.02, y, z, E), 0.95, 0.8, iron);
    f.box(0, 0.3, 0, 0.94, 0.08, 2.0, iron);
    f.box(0, 0.38, 0, 0.9, 0.18, 1.96, { color: vary(next, hex("#e8e6da"), 0.05) });
    f.box(0, 0.56, -0.78, 0.7, 0.12, 0.34, { color: hex("#f4f2e8") });
    // Turned to the wall, all of them.
    mesh.lathe(...f.at((next() - 0.5) * 0.14, 0.6, -0.72), [[0.1, 0], [0.16, 0.08], [0.15, 0.2], [0, 0.27]], { color: vary(next, [hex("#2a2420"), hex("#5a5450"), hex("#8a8478")][i % 3]!, 0.2) }, 8);
    if (i % 2 === 0) {
      f.box(0, 0.05, 0.3, 0.3, 0.12, 0.3, fine(hex("#ffb060"), { glow: 2 }));
      if (i % 4 === 0) throwLight(site, [x + out * 1.2, y + 0.4, z], "#ffa050", 1.15, 6.5, 4);
    }
    mesh.standsAt(x, z, 1.1, 0.6, 0.4, 0.4);
    f.box(0.62, 1.3, -1.2, 0.3, 0.2, 0.02, fine(hex("#e8e0c8")));
  });
  for (const z of [-7, 4, 15]) throwLight(site, [-62, y + 1.4, z], "#ffb878", 1.3, 10, 5);
  // A night nurse's clock at the far end. It has stopped at the held second.
  const f = frameAt(mesh, -55.4, y, 19.97, S);
  disc(mesh, planeOf(f.at(0, 3.2, 0.05), f.way(1, 0, 0), f.way(0, 1, 0)), 0, 0.62, 0, { color: hex("#d8ffd0"), glow: 1.4 }, 22);
  throwLight(site, f.at(0, 3, 1.4), "#a8f0b0", 1.3, 9, 5);
}

/** A roundabout: a striped tent, bulbs, and where the horses were three doors. */
function roundabout(site: Site): void {
  const { mesh, next } = site;
  const { x, z, r } = RING;
  const out = r + 2.3;
  const n = 24;
  const p = (a: number, k: number, up: number): Vec3 => [x + sin(a) * k, y + up, z + cos(a) * k];
  for (let i = 0; i < n; i++) {
    const [a, b] = [(i / n) * PI * 2, ((i + 1) / n) * PI * 2];
    const mid = (a + b) / 2;
    const cloth: Look = { color: i % 2 ? hex("#e03a4c") : hex("#fff4dc"), glow: 0.22, id: 41 + (i % 2) };
    face(mesh, [p(a, out, 3.5), p(b, out, 3.5), p(b, 0.5, 4.5), p(a, 0.5, 4.5)], [0, -1, 0], cloth);
    for (const side of [1, -1]) {
      face(mesh, [p(a, out, 3.5), p(b, out, 3.5), p(b, out, 3.05), p(a, out, 3.05)], [side * sin(mid), 0, side * cos(mid)], cloth);
      face(mesh, [p(a, out, 3.05), p(b, out, 3.05), p(mid, out, 2.82), p(mid, out, 2.82)], [side * sin(mid), 0, side * cos(mid)], cloth);
    }
    mesh.lathe(...p(a, out + 0.05, 3.42), [[0, 0], [0.09, 0.05], [0.09, 0.13], [0, 0.19]], { color: hex("#ffe08a"), glow: 2.4 }, 7);
    disc(mesh, ground(x, z), r - 1.1, r + 1.1, 0, { color: i % 2 ? hex("#c0384a") : hex("#f4e2b4"), id: 66 + (i % 2) }, 3, a, b);
  }
  hoop(mesh, ground(x, z), r + 1.05, r + 1.25, 0, 0.05, fine(TONE.brass), 40);
  disc(mesh, ground(x, z, 0.012), 0, 1.0, 0, fine(GOLD, { glow: 0.5 }), 20);
  mesh.bar([x, y + 2.7, z], [x, y + ROOM, z], 0.1, fine(TONE.brass), 8);
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * PI * 2 + 0.52;
    mesh.bar(p(a, out - 0.1, 0), p(a, out - 0.1, 3.4), 0.07, fine(i % 2 ? hex("#ffe6a0") : hex("#e04a58")), 7);
    throwLight(site, p(a, out - 1, 2.6), "#ffdc90", 1.35, 9, 5);
  }
  // Wooden horses, taken off it and turned to the wall.
  for (const { x: hx, z: hz, west } of HORSES) {
    const f = frameAt(mesh, hx, y, hz, west ? W : E);
    const paint = { color: vary(next, hex("#f0e8d8"), 0.06) };
    f.box(0, 0.75, -0.3, 0.42, 0.5, 1.2, paint, { bevel: 0.1 });
    f.bar([0, 1.15, 0.2], [0, 1.75, 0.45], 0.17, paint, 7);
    f.box(0, 1.6, 0.6, 0.24, 0.28, 0.5, paint, { bevel: 0.06 });
    for (const s of [-1, 1]) for (const k of [-0.75, 0.15]) f.bar([s * 0.15, 0.8, k], [s * 0.17, 0.05, k + 0.12], 0.06, paint, 5);
    f.box(0, 1.24, -0.3, 0.46, 0.06, 0.5, fine(hex("#c02a3c")));
    f.bar([0, 0, -0.3], [0, 3.4, -0.3], 0.035, fine(TONE.brass), 6);
  }
  portal(site, -63, y, 42.25, N);
}

/** The vestibule of his first step, narrower. The bed is made. */
function madeUp(site: Site): void {
  const { mesh, next } = site;
  const f = frameAt(mesh, MADE.x, y, MADE.z, 0);
  const brass = fine(hex("#c89a44"), { id: mesh.freshId() });
  bedEnd(frameAt(mesh, MADE.x, y, MADE.z - 1.25, 0), 1.6, 1.6, brass, brass);
  bedEnd(frameAt(mesh, MADE.x, y, MADE.z + 1.25, 0), 1.6, 0.95, brass, brass);
  f.box(0, 0.34, 0, 1.55, 0.1, 2.45, brass);
  f.box(0, 0.44, 0, 1.5, 0.3, 2.4, { color: hex("#fbf8ee") }, { bevel: 0.06 });
  for (const s of [-1, 1]) f.box(s * 0.36, 0.72, -0.88, 0.6, 0.17, 0.42, { color: hex("#fffdf4") }, { bevel: 0.05 });
  // The hollow in the pillow has a brim.
  mesh.lathe(...f.at(0.36, 0.892, -0.88), [[0.2, 0], [0.19, 0.004], [0.1, 0.002], [0, 0]], { color: hex("#a8a496") }, 14);
  f.box(0, 0.72, 0.5, 1.6, 0.1, 1.5, { color: COAT }, { bevel: 0.03 });
  f.box(0.3, 0.8, -0.2, 0.95, 0.09, 0.4, { color: hex("#fffdf4") }, { bevel: 0.03, tilt: 0.1 });
  for (const s of [-1, 1]) face(mesh, [f.at(s * 0.79, 0.76, -0.2), f.at(s * 0.79, 0.76, 1.22), f.at(s * 0.82, 0.12, 1.22), f.at(s * 0.82, 0.12, -0.2)], [s, 0, 0], { color: scale(COAT, 0.8) });
  mesh.standsAt(MADE.x, MADE.z, 1, 1.4, 0.5, 0.5);
  throwLight(site, f.at(0.6, 2.2, 0), "#ffdc9a", 2.4, 10, 5);
  // The coat, on its hook, and it has been brushed. His hat is still on his head, and hangs beside it.
  const w = frameAt(mesh, -65.95, y, 55.6, E);
  w.box(0, 2.1, 0.05, 1.4, 0.14, 0.06, fine(TONE.wood));
  for (const x of [-0.45, 0.45]) knob(mesh, w.at(x, 2.12, 0.12), 0.05, fine(TONE.brass));
  coat(site, frameAt(mesh, ...w.at(-0.45, 2.06, 0.22), E), COAT, 1.35);
  hat(site, ...w.at(0.45, 2.05, 0.2), 2);
  for (const [x, z, turn] of [[-65.95, 46.5, E], [-60.05, 50, W], [-60.05, 58.4, W], [-65.95, 61.6, E]] as const) sconce(site, x, y + 2.05, z, turn, { power: 0.8, radius: 8 });
  for (let i = 0; i < 12; i++) mesh.turnedBox(-61.8 + (i % 2 ? 0.15 : -0.15), y + 0.004, 44 + i * 0.62, 0.12, 0.006, 0.26, 0, { color: vary(next, hex("#6a6a66"), 0.1) });
}

/** Bed ends thrown on a heap: as high as wanted, as wide as it is deep. */
export function heapOf(site: Site, f: Frame, wide: number, deep: number, high: number, count: number, tone: Rgb): void {
  const { mesh, next } = site;
  for (let i = 0; i < count; i++) {
    const k = i / count;
    const taper = 1 - k * 0.45;
    const [x, z] = [(next() - 0.5) * wide * taper, (next() - 0.5) * deep * taper];
    const at = f.at(x, k * (high - 1), z);
    bedEnd(frameAt(mesh, ...at, next() * PI * 2), 1 + next() * 0.4, 1.1 + next() * 0.5, fine(vary(next, scale(tone, 0.8 + k * 0.4), 0.18), { id: mesh.freshId() }), i % 3 ? undefined : fine(TONE.brass), (next() - 0.5) * 0.9);
    if (i % 4 === 0) mesh.turnedBox(...f.at(x * 0.8, k * (high - 0.8), z * 0.8), 1.7, 0.16, 0.8, next() * 3, { color: vary(next, hex("#e6dcc2"), 0.12) });
  }
}
function ossuary(site: Site): void {
  const { mesh, next } = site;
  upper(site, [-74, -46, 64.5, 103], y + ROOM, y + 7, hex("#b4ab94"), hex("#4a4638"));
  const ivory = hex("#e8dfc4");
  heapOf(site, frameAt(mesh, HEAP.x, y, HEAP.z, 0), HEAP.hw * 2, HEAP.hd * 2, 6.8, 170, ivory);
  for (let k = 0; k < 9; k++) for (let i = 0; i < 6; i++) mesh.turnedBox(HEAP.x + (next() - 0.5) * 0.5, y + k * 0.5, HEAP.z - HEAP.hd + 1.2 + i * 1.72, 2.3 - k * 0.12, 0.44, 2.5, (next() - 0.5) * 0.3, { color: vary(next, [hex("#e2d8bc"), hex("#c8bc9c"), hex("#d8c8b4")][(i + k) % 3]!, 0.08) });
  // Along the walls they lie as high as a man can throw them.
  for (const { x, z, hw, hd, high } of LAID) heapOf(site, frameAt(mesh, x, y, z, 0), hw * 1.8, hd * 1.95, high, Math.round((hw + hd) * 7), scale(ivory, 0.8));
  // Skulls of brass: the knobs that came off, sorted by size.
  for (let i = 0; i < 60; i++) knob(mesh, [-52.6 + (i % 12) * 0.3, y + 0.1 + Math.floor(i / 12) * 0.2, 65.1 + (i % 2) * 0.12], 0.11, fine(vary(next, TONE.brass, 0.3)), 6);
  for (const [x, z] of [[-67, 70], [-66, 84], [-56, 88], [-54, 97], [-69, 95], [-50, 73]] as const) throwLight(site, [x, y + 3, z], "#ffd68a", 2.1, 12, 6);
  throwLight(site, [-61, y + 5.8, 84], "#ffe0a8", 2.0, 16, 6);
  portal(site, -45.75, y, 94, E);
}

/** A hill of mattresses, and brass plates with names on both sides. */
function hill(site: Site): void {
  const { mesh, next } = site;
  for (let i = 0; i < 40; i++) {
    const x = -45.2 + (i / 40) * 18.4;
    const up = 2.6 * (1 - Math.abs(x + 36) / 10);
    mesh.turnedBox(x, y + up - 0.12, 91.9 + next() * 4.2, 2.1, 0.16, 0.95, (next() - 0.5) * 0.8, { color: vary(next, [hex("#e4dcc8"), hex("#b8c4d8"), hex("#d8b8a8")][i % 3]!, 0.08) });
  }
  // More of them along both walls, layer upon layer up to the roof, and bed ends caught between them.
  const slope = (x: number): number => y + 2.6 * (1 - Math.abs(x + 36) / 10);
  const cloth = [hex("#e4dcc8"), hex("#b8c4d8"), hex("#d8b8a8"), hex("#c4b48c")];
  for (const bank of BANKS) {
    const s = bank.z < 94 ? 1 : -1;
    for (let i = 0; i < 9; i++) {
      const x = -43.5 + i * 1.88;
      const layers = 11 + Math.floor(next() * 9);
      for (let k = 0; k < layers; k++) {
        const deep = 0.98 - (k / layers) * 0.42;
        mesh.turnedBox(x + (next() - 0.5) * 0.5, slope(x) - 0.2 + k * 0.215, bank.z - s * 0.45 + (s * deep) / 2 + (next() - 0.5) * 0.12, 1.95, 0.2, deep, (next() - 0.5) * 0.16, { color: vary(next, cloth[(i * 2 + k) % 4]!, 0.1), id: 81 + ((i + k) % 3) });
      }
      if (i % 2) bedEnd(frameAt(mesh, x + 0.7, slope(x + 0.7) + 1.5 + next(), bank.z + s * 0.1, 0.5 * s + next()), 1.1, 1.4, fine(vary(next, hex("#e8dfc4"), 0.12), { id: mesh.freshId() }), fine(TONE.brass), (next() - 0.5) * 0.8);
    }
  }
  for (const [z, turn] of [[92.02, N], [95.98, S]] as const) for (let i = 0; i < 9; i++) {
    const x = -43.5 + i * 1.88;
    const f = frameAt(mesh, x, slope(x) + 1.05, z, turn);
    f.box(0, 0, 0.03, 0.62, 0.24, 0.03, fine(hex("#d8aa50"), { glow: 0.45 }), { bevel: 0.01 });
    for (const k of [0.13, 0.06]) f.box(0, k, 0.05, 0.4 - k, 0.025, 0.006, { color: TONE.soot });
  }
  // A beam on each side, where wall and roof meet.
  for (const z of [91.1, 96.9]) for (const s of [-1, 1]) mesh.bar([-36 + s * 10, y + ROOM - 0.1, z], [-36, y + ROOM + 2.5, z], 0.3, { color: hex("#3a2824"), skin: Skin.wood }, 6);
  for (const x of [-43, -36, -29]) throwLight(site, [x, y + 3.4, 94], "#ffd890", 1.4, 9, 5);
}

/** Black and gold, and rings in the floor round the place that it sweeps. */
function greatBell(site: Site): void {
  const { mesh } = site;
  const { x, z } = BELLS[2]!;
  upper(site, [-26, 9, 64, 99], y + ROOM, y + 7, hex("#1e1b40"), hex("#0c0a1c"));
  for (const r of [9.5, 11.5]) hoop(mesh, ground(x, z), r, r + 0.35, 0, 0.012, fine(GOLD, { glow: 0.5 }), 48);
  // The floor is worn blank where it goes over it.
  face(mesh, [[x - SWEEP.swings - 1.4, y + 0.02, z - 1.35], [x + SWEEP.swings + 1.4, y + 0.02, z - 1.35], [x + SWEEP.swings + 1.4, y + 0.02, z + 1.35], [x - SWEEP.swings - 1.4, y + 0.02, z + 1.35]], [0, 1, 0], { color: hex("#d8b060"), glow: 0.18, id: 67 });
  for (const s of [-1, 1]) for (let i = 0; i < 12; i++) mesh.turnedBox(x - 7.6 + i * 1.38, y + 0.024, z + s * 1.62, 0.7, 0.012, 0.16, 0.6, { color: EMBER, glow: 0.7 });
  for (const s of [-1, 1]) {
    mesh.bar([x, y + 6.6, z + s * 3.6], [x, y + 6.6, z], 0.26, fine(TONE.iron), 8);
    mesh.bar([x - 3, y + 6.95, z + s * 3.6], [x + 3, y + 6.95, z + s * 3.6], 0.3, fine(TONE.iron), 6);
  }
  for (const pier of COLUMNS_THREE) if (pier.shape === "post") {
    mesh.lathe(pier.x, y, pier.z, [[1.15, 0], [1.15, 0.3], [0.9, 0.42], [0.82, 3.6], [1.1, 4.2], [1.3, 7]], { color: hex("#4a4680"), skin: Skin.stone }, 14);
    hoop(mesh, planeOf([pier.x, y + 2, pier.z], [1, 0, 0], [0, 0, -1]), 0.84, 0.96, 0, 0.14, fine(GOLD, { glow: 0.3 }), 14);
    for (const s of [-1, 1]) sconce(site, pier.x, y + 2.3, pier.z + s * 0.86, s > 0 ? N : S, { power: 0.9, radius: 9 });
    mesh.standsAt(pier.x, pier.z, 1.3, 1.3, 0.5, 0.5);
  }
  throwLight(site, [x, y + 2, z], "#ffd070", 2.1, 13, 5);
  throwLight(site, [x, y + 5.4, z], "#ffd070", 1.6, 14, 5);
  for (const [a, b] of [[-23, 67], [6, 67], [6, 96], [-23, 96], [-9, 68], [-9, 96]] as const) throwLight(site, [a, y + 2.6, b], "#9a90ff", 1.1, 10, 5);
  portal(site, -4, y, 63.75, N);
}

/** Red from below, between bars. */
function bars(site: Site): void {
  const { mesh, next } = site;
  const iron = fine(hex("#1a1014"), { id: mesh.freshId() });
  for (let x = -11.85; x < 12; x += 0.34) mesh.bar([x, y, 51.97], [x, y + ROOM, 51.97], 0.034, iron, 5);
  for (const up of [0.9, 2.3, 3.7]) mesh.box(0, y + up, 51.97, 24, 0.07, 0.1, iron, "");
  for (let x = -10; x <= 10; x += 5) {
    throwLight(site, [x, y + 1.4, 53.2], "#ff3a22", 2.2, 10, 5);
    // The shadows of the bars run up the ceiling and away over the floor.
    for (let i = 0; i < 7; i++) {
      const a = x - 2.4 + i * 0.7;
      face(mesh, [[a, y + 0.01, 52.2], [a + 0.36, y + 0.01, 52.2], [a * 1.1 + 0.4, y + 0.01, 57.6], [a * 1.1, y + 0.01, 57.6]], [0, 1, 0], { color: hex("#d8301c"), glow: 0.4, id: 68 });
      face(mesh, [[a, y + ROOM - 0.26, 52.2], [a + 0.36, y + ROOM - 0.26, 52.2], [a * 1.1 + 0.4, y + ROOM - 0.26, 59.8], [a * 1.1, y + ROOM - 0.26, 59.8]], [0, -1, 0], { color: hex("#e83a20"), glow: 0.55, id: 68 });
    }
  }
  // Scratches on the wall behind: the days that others have stood here.
  const back = frameAt(mesh, 0, y, 59.97, S);
  for (let i = 0; i < 90; i++) back.box(-11 + (i % 30) * 0.72 + (i % 5) * 0.04, 1.2 + Math.floor(i / 30) * 0.5, 0.01, 0.025, 0.26 + next() * 0.06, 0.008, { color: hex("#d8c0a8") }, { tilt: i % 5 === 4 ? 0.9 : 0 });
  throwLight(site, [-21, y + 2.6, 56], "#ff8a5a", 1.0, 8, 5);
}

/** A tunnel: arches, two rows of orange lamps that run together at its end, and white lanes. */
function tunnel(site: Site): void {
  const { mesh } = site;
  const [x0, x1] = [-24.5, -17.5];
  portal(site, -21, y, 20.25, N);
  for (let z = 22; z < 52; z += 3.2) {
    for (const s of [-1, 1]) {
      const wall = s < 0 ? x0 : x1;
      let from: Vec3 = [wall - s * 0.1, y, z];
      for (let i = 1; i <= 6; i++) {
        const a = (i / 6) * (PI / 2);
        const to: Vec3 = [(x0 + x1) / 2 + s * 3.4 * cos(a) ** 0.7, y + 1.6 + 2.8 * sin(a), z];
        mesh.bar(from, to, 0.16, { color: hex("#3a3c42"), skin: Skin.stone }, 5);
        from = to;
      }
      mesh.box(wall - s * 0.12, y + 2.45, z + 1.6, 0.14, 0.34, 0.9, { color: hex("#ffa030"), glow: 2.6 }, "");
      throwLight(site, [wall - s * 1.1, y + 2.5, z + 1.6], "#ff9430", 0.95, 7, 4);
    }
  }
  // Side tunnels, bricked up to the knee: from out of each looks the end of a stretcher that waits its turn.
  for (const [i, z] of [28.4, 38, 47.6].entries()) for (const s of [-1, 1]) {
    const f = frameAt(mesh, s < 0 ? x0 : x1, y, z + 0.0, s < 0 ? E : W);
    const mouth = (half: number, high: number, off: number, look: Look): void => {
      const rim = Array.from({ length: 9 }, (_, k): Vec3 => [-half * cos((k / 8) * PI), high - half * 0.8 + half * 0.8 * sin((k / 8) * PI), off]);
      for (let k = 0; k < 8; k++) f.sheet([[rim[k]![0], 0.02, off], [rim[k + 1]![0], 0.02, off], rim[k + 1]!, rim[k]!], [0, 0, 1], look);
    };
    [["#3c3e46", 1.42, 2.36], ["#22242c", 1.2, 2.16], ["#5a3418", 0.86, 1.8], ["#1a1a20", 0.78, 1.72], ["#7a4416", 0.5, 1.36], ["#0c0c10", 0.44, 1.3]].forEach(([color, half, high], k) => mouth(half as number, high as number, 0.03 + k * 0.008, fine(hex(color as string), k === 2 || k === 4 ? { glow: 0.5 } : {})));
    const at = ((i * 2 + (s > 0 ? 1 : 0)) % 3) * 0.3 - 0.3;
    for (const a of [-1, 1]) {
      f.bar([at + a * 0.36, 0.8, 0.08], [at + a * 0.36, 0.8, 0.52], 0.035, fine(hex("#c8ccd0")), 5);
      f.bar([at + a * 0.34, 0.8, 0.4], [at + a * 0.34, 0.12, 0.4], 0.03, fine(hex("#c8ccd0")), 5);
    }
    f.box(at, 0.8, 0.24, 0.72, 0.08, 0.42, { color: hex("#e8e6dc") });
    // Two feet under the blanket.
    for (const a of [-1, 1]) f.box(at + a * 0.13, 0.88, 0.22, 0.2, 0.27, 0.3, { color: hex("#f6f4ea") }, { bevel: 0.08 });
  }
  for (const x of [LANES.x[0]! + 1.1, LANES.x[1]! + 1.1]) for (let z = 21; z < 52; z += 1.8) mesh.box(x, y, z + 0.5, 0.14, 0.012, 1.0, fine(hex("#f0ece0"), { glow: 0.25 }), "");
  for (const x of LANES.x) for (const s of [-1, 1]) mesh.box(x + s * 0.34, y, (LANES.z0 + LANES.z1) / 2, 0.05, 0.02, LANES.z1 - LANES.z0, fine(hex("#8f97a4")), "");
}

export function bellSide(site: Site): void {
  nightBell(site);
  alley(site);
  chimney(site);
  ward(site);
  roundabout(site);
  madeUp(site);
  ossuary(site);
  hill(site);
  greatBell(site);
  bars(site);
  tunnel(site);
  patch(site, -18, y, -12.6, S, 3.4, 0.3, 6, 5, hex("#ffe0a0"));
}
