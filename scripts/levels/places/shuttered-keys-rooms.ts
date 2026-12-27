import { BASIN, BOXES, CHAPEL_OF_KEYS, DARK_ROOM, DEVELOPERS, EARS, HALL_OF_LOCKS, KEYS, PALM_BEDS, PALMS, PLATES, RACKS, VESTMENTS } from "../../../src/levels/places/shuttered-keys";
import { Y } from "../../../src/levels/places/shuttered-plan";
import { hex, type Look, type PaintMesh, type Rgb, type Vec3 } from "../../../src/ui/campaign/town/mesh";
import { chair, coat, roomDoor } from "./shuttered-doors";
import { drape, face, fine, type Frame, frameAt, GOLD, knob, ROOM, scale, sconce, type Site, Skin, throwLight, TONE, vary } from "./shuttered-kit";
import { patch } from "./shuttered-landmarks";
import { runner, waxCandles } from "./shuttered-rooms";
import { disc, hoop, planeOf } from "./stairwell-kit";

/** Night 2, east and south of the conservatory: each room has a colour, a light and one large thing of its own. */

const { PI, sin, cos } = Math;
const [N, E, S, W] = [0, PI / 2, PI, -PI / 2];
const y = Y.ward;
const at = (site: Site, x: number, z: number, turn: number, power = 1, radius = 10, low: number = y): void => sconce(site, x, low + 2.05, z, turn, { power, radius });
const plane = (f: Frame, x: number, up: number, out: number): ReturnType<typeof planeOf> => planeOf(f.at(x, up, out), f.way(1, 0, 0), f.way(0, 1, 0));

/** A palm that died standing: a trunk of rings, and leaves that hang down it like wet hair. */
function palm(site: Site, x: number, z: number, high: number, lean: number): void {
  const { mesh, next } = site;
  const bark = hex("#6a5238");
  const n = 11;
  const p = (k: number): Vec3 => [x + lean * k * k, y + 0.6 + high * k, z + sin(k * 2) * 0.2];
  for (let i = 0; i < n; i++) mesh.bar(p(i / n), p((i + 1) / n), 0.34 - 0.13 * (i / n) + (i % 2) * 0.05, { color: vary(next, i % 2 ? bark : scale(bark, 0.75), 0.1), skin: Skin.wood }, 9);
  const top = p(1);
  for (let i = 0; i < 15; i++) {
    const a = (i / 15) * PI * 2 + next() * 0.3;
    const long = 2.1 + next() * 1.2;
    const id = mesh.freshId();
    const q = (k: number): Vec3 => [top[0] + sin(a) * long * k * 0.85, top[1] + 0.35 * sin(k * PI * 0.7) - long * 0.72 * k * k, top[2] + cos(a) * long * k * 0.85];
    const tone = vary(next, i % 3 ? hex("#8a7a44") : hex("#5c6a3c"), 0.2);
    for (let j = 0; j < 5; j++) {
      const [a0, a1] = [q(j / 5), q((j + 1) / 5)];
      const w = 0.3 * sin(((j + 0.8) / 6) * PI);
      const side: Vec3 = [cos(a) * w, -0.12, -sin(a) * w];
      for (const s of [-1, 1]) {
        const out: Vec3 = [side[0] * s, side[1], side[2] * s];
        for (const n of [1, -1]) face(mesh, [a0, a1, [a1[0] + out[0], a1[1] + out[1], a1[2] + out[2]], [a0[0] + out[0], a0[1] + out[1], a0[2] + out[2]]], [0, n, 0], { color: scale(tone, s > 0 ? 1.1 : 0.8), id });
      }
    }
  }
}

/** A roof of glass with the moon on it; panes are missing, and lie about. */
function palmHouse(site: Site): void {
  const { mesh, next } = site;
  const { x0, x1, z0, z1 } = PALMS;
  const mid = (x0 + x1) / 2;
  const iron = fine(hex("#1f3a38"), { id: mesh.freshId() });
  const top = (x: number): number => y + ROOM - 0.12 - Math.abs(x - mid) * 0.13;
  const [nx, nz] = [10, 14];
  for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) {
    const [a, b] = [x0 + ((x1 - x0) * i) / nx, x0 + ((x1 - x0) * (i + 1)) / nx];
    const [c, d] = [z0 + ((z1 - z0) * j) / nz, z0 + ((z1 - z0) * (j + 1)) / nz];
    const gone = next() < 0.13;
    const near = Math.hypot((a + b) / 2 - 54, (c + d) / 2 - 11) / 15;
    face(mesh, [[a, top(a), c], [b, top(b), c], [b, top(b), d], [a, top(a), d]], [0, -1, 0], gone ? { color: hex("#0a1836"), id: 24 } : { color: vary(next, hex("#9cd0d8"), 0.2), glow: Math.max(0.25, 1.05 - near * 0.7), id: 25 + ((i + j) % 2) });
  }
  for (let i = 0; i <= nx; i++) mesh.bar([x0 + ((x1 - x0) * i) / nx, top(x0 + ((x1 - x0) * i) / nx) - 0.04, z0], [x0 + ((x1 - x0) * i) / nx, top(x0 + ((x1 - x0) * i) / nx) - 0.04, z1], 0.04, iron, 4);
  for (let j = 0; j <= nz; j++) for (const [a, b] of [[x0, mid], [mid, x1]] as const) mesh.bar([a, top(a) - 0.06, z0 + ((z1 - z0) * j) / nz], [b, top(b) - 0.06, z0 + ((z1 - z0) * j) / nz], j % 2 ? 0.035 : 0.08, iron, 4);
  for (const { x, z, hw, hd, low, high } of PALM_BEDS) {
    mesh.box(x, low, z, hw * 2, high - low - 0.06, hd * 2, { color: hex("#7a8a7c"), skin: Skin.stone }, "");
    mesh.box(x, high - 0.09, z, hw * 2 + 0.16, 0.09, hd * 2 + 0.16, { color: hex("#a5b3a0"), skin: Skin.stone }, "");
    mesh.box(x, high, z, hw * 2 - 0.3, 0.02, hd * 2 - 0.3, { color: hex("#2a221c") }, "");
    mesh.standsAt(x, z, hw, hd, 0.5, 0.5);
    for (let i = 0; i < 26; i++) {
      const [dx, dz, h] = [(next() - 0.5) * hw * 1.7, (next() - 0.5) * hd * 1.8, 0.4 + next() * 0.9];
      mesh.bar([x + dx, high, z + dz], [x + dx + (next() - 0.5) * 0.5, high + h, z + dz + (next() - 0.5) * 0.5], 0.02, fine(vary(next, hex("#8a7a44"), 0.25)), 3);
    }
  }
  palm(site, 53.6, 12.4, 3.0, 0.7);
  palm(site, 53.8, 17.2, 2.4, -0.8);
  palm(site, 60.4, 14.2, 3.1, -0.6);
  palm(site, 60.6, 22.6, 2.6, 0.6);
  for (let i = 0; i < 40; i++) mesh.lathe(x0 + 1 + next() * (x1 - x0 - 2), y + 0.01, z0 + 1 + next() * (z1 - z0 - 2), [[0.06 + next() * 0.12, 0], [0, 0.03]], fine(hex("#bfe6ea"), { glow: 0.5 }), 3);
  for (const [x, z, power] of [[50, 8, 1.3], [57, 12, 1.5], [57, 24, 1.3], [50, 22, 1.2], [64, 6, 1.4], [64, 18, 1.1]] as const) throwLight(site, [x, y + 3.2, z], "#a8dde0", power, 12, 5);
  patch(site, 47.2, y, 20, E, 3, 0, 5, 4, hex("#8fd0d0"));
  at(site, 66.95, 1.9, W, 1.2, 9);
  at(site, 66.95, 10.2, W, 1.2, 9);
}

/** Black walls, one red lamp, trays in which something comes up, and pictures on lines. */
function darkRoom(site: Site): void {
  const { mesh, next } = site;
  const { x0, x1, z1 } = DARK_ROOM;
  const red = hex("#ff3a24");
  for (const { x, z, hw, hd, low, high } of DEVELOPERS) {
    mesh.box(x, low + 0.72, z, hw * 2, 0.1, hd * 2, fine(TONE.wood), "");
    for (const s of [-1, 1]) for (const t of [-1, 1]) mesh.box(x + s * (hw - 0.1), low, z + t * (hd - 0.1), 0.1, 0.72, 0.1, fine(TONE.soot), "");
    const n = Math.round(hw * 1.2);
    for (let i = 0; i < n; i++) {
      const tx = x + ((i + 0.5) / n - 0.5) * hw * 1.9;
      mesh.box(tx, high - 0.13, z, 0.95, 0.13, hd * 1.4, fine(hex("#8a8f96")), "");
      mesh.box(tx, high - 0.02, z, 0.85, 0.03, hd * 1.25, fine(scale(red, 0.55), { glow: 0.55 }), "");
      mesh.box(tx + 0.1, high + 0.012, z, 0.42, 0.012, 0.3, fine(hex("#e8d8cc"), { glow: 0.4 }), "");
    }
    mesh.standsAt(x, z, hw, hd, 0.5, 0.5);
  }
  // The camera of the house: a box on a stand as high as the room, its lens on whoever comes in.
  const f = frameAt(mesh, 84.2, y, 6, W);
  const black = fine(hex("#241a20"), { id: mesh.freshId() });
  for (const [dx, dz] of [[-1.1, 0.7], [1.1, 0.7], [0, -1.1]] as const) f.bar([dx, 0, dz], [0, 1.7, 0], 0.08, fine(TONE.woodLit), 6);
  f.box(0, 1.6, -0.5, 1.9, 1.9, 0.8, black, { bevel: 0.05 });
  for (let i = 0; i < 6; i++) f.box(0, 1.72 + i * 0.03, 0.05 + i * 0.16, 1.55 - i * 0.07, 1.65 - i * 0.07, 0.1, fine(i % 2 ? hex("#5a2028") : hex("#35151c")));
  f.box(0, 1.95, 1.05, 1.2, 1.2, 0.14, fine(TONE.brass), { bevel: 0.04 });
  const lens = plane(f, 0, 2.55, 1.14);
  hoop(mesh, lens, 0.3, 0.46, 0, 0.3, fine(TONE.brass), 24, { bevel: 0.03 });
  disc(mesh, lens, 0, 0.32, 0.16, { color: hex("#ff6a48"), glow: 1.5 }, 22);
  disc(mesh, lens, 0, 0.12, 0.18, { color: hex("#fff0dc"), glow: 2 }, 12, 0, PI * 2, -0.1, 0.12);
  drape(mesh, f, -1.05, 1.05, 3.6, 1.1, { color: hex("#1a1218") }, { folds: 5, next });
  mesh.standsAt(84.2, 6, 0.8, 0.9, 0.5, 0.5);
  throwLight(site, f.at(0, 2.5, 2.2), "#ff4a30", 1.7, 12, 5);
  // Lines, with what has been taken so far: rooms he knows, and in each a dark figure.
  for (const z of [3, -2.4, 7.6]) {
    mesh.wire([[x0 + 0.2, y + 2.9, z], [77, y + 2.7, z], [x1 - 0.2, y + 2.9, z]], 0.012, fine(TONE.linenDark), 3);
    for (let i = 0; i < 13; i++) {
      const g = frameAt(mesh, x0 + 1.2 + i * 1.28, y + 2.1 + Math.abs(i - 6) * 0.025, z, (next() - 0.5) * 0.4);
      const paper = fine(vary(next, hex("#c88a7c"), 0.1), { glow: 0.22 });
      g.box(0, 0, 0, 0.5, 0.62, 0.012, paper);
      for (const s of [-1, 1]) {
        g.box(0, 0.1, s * 0.012, 0.4, 0.44, 0.004, fine(hex("#54242a")));
        g.box((next() - 0.5) * 0.2, 0.1, s * 0.016, 0.07, 0.26, 0.004, fine(hex("#140a10")));
      }
    }
  }
  // The plates on their stands: grey until the lamps go out.
  for (const { plate, turn } of PLATES) {
    const g = frameAt(mesh, plate.x, y, plate.z, turn);
    for (const s of [-1, 1]) g.box(s * 0.72, 0, 0, 0.09, 3.0, 0.12, fine(TONE.wood));
    g.box(0, 1.35, 0, 1.4, 1.5, 0.07, fine(hex("#4a4048")), { bevel: 0.02 });
    mesh.standsAt(plate.x, plate.z, 0.7, 0.2, 0.4, 0.5, turn);
  }
  for (const [x, z, turn] of [[x0 + 0.05, -6, E], [x1 - 0.05, -9, W], [71, z1 - 0.05, S], [79, z1 - 0.05, S], [x1 - 0.05, 1, W], [x0 + 0.05, 1.8, E]] as const) {
    const g = frameAt(mesh, x, y + 2.5, z, turn);
    g.box(0, -0.2, 0.1, 0.34, 0.44, 0.2, fine(TONE.soot), { bevel: 0.03 });
    g.box(0, -0.13, 0.2, 0.25, 0.3, 0.05, fine(red, { glow: 1.6 }));
    throwLight(site, g.at(0, 0, 0.8), "#ff4028", 1.35, 12, 5);
  }
  for (const [x, z] of [[73, 4], [81, -2], [77, -9]] as const) throwLight(site, [x, y + 3, z], "#ff5038", 0.7, 11, 5);
}

/** A key as long as an arm: a ring, a shaft, two teeth. */
export function longKey(mesh: PaintMesh, look: Look, long = 1): void {
  mesh.bar([0, 0, 0], [0, -0.52 * long, 0], 0.03, look, 5);
  for (let i = 0; i < 8; i++) {
    const [a, b] = [(i / 8) * PI * 2, ((i + 1) / 8) * PI * 2];
    mesh.bar([sin(a) * 0.13, 0.13 + cos(a) * 0.13, 0], [sin(b) * 0.13, 0.13 + cos(b) * 0.13, 0], 0.024, look, 4);
  }
  for (const h of [-0.36, -0.48]) mesh.box(0.08, h * long, 0, 0.13, 0.055, 0.03, look, "");
}

/** Blue as a night, and at its end a window in the shape of a keyhole, with gold behind it. */
function chapelOfKeys(site: Site): void {
  const { mesh, next } = site;
  const { x0, z0, z1 } = CHAPEL_OF_KEYS;
  const f = frameAt(mesh, x0 + 0.02, KEYS, -33.4, E);
  const glass = plane(f, 0, 2.95, 0.04);
  for (let i = 0; i < 20; i++) disc(mesh, glass, 0, 1.0, 0, { color: vary(next, hex("#ffc648"), 0.25), glow: 1.5, id: 31 + (i % 3) }, 3, (i / 20) * PI * 2, ((i + 0.92) / 20) * PI * 2);
  for (let i = 0; i < 5; i++) f.sheet([[-0.32 - i * 0.1, 2.05 - i * 0.36, 0.045], [0.32 + i * 0.1, 2.05 - i * 0.36, 0.045], [0.42 + i * 0.1, 1.72 - i * 0.36, 0.045], [-0.42 - i * 0.1, 1.72 - i * 0.36, 0.045]], [0, 0, 1], { color: vary(next, hex("#ffb83c"), 0.2), glow: 1.4, id: 34 + (i % 2) });
  hoop(mesh, glass, 0.98, 1.22, 0, 0.2, { color: hex("#c9b98a"), skin: Skin.stone }, 30, { bevel: 0.03 });
  throwLight(site, f.at(0, 2.4, 1.8), "#ffc860", 2.1, 16, 6);
  patch(site, x0 + 0.1, KEYS, -33.4, E, 1.6, 0.6, 9, 6, hex("#ffcf70"));
  // Racks through which one sees: rails and hooks, all of them full.
  const brass = [hex("#a8843c"), hex("#8a6a34"), hex("#6f7480")];
  for (const { x, z, hw, hd, low, high } of RACKS) {
    const along = hw > hd;
    const g = frameAt(mesh, x, low, z, along ? 0 : PI / 2);
    const half = Math.max(hw, hd);
    const tall = high - low;
    for (const s of [-1, 1]) g.box(s * half, 0, 0, 0.16, tall, 0.3, fine(hex("#4a3a24")), { bevel: 0.02 });
    for (let r = 0; r < 4; r++) {
      const h = 0.95 + r * 0.78;
      g.box(0, h, 0, half * 2, 0.07, 0.1, fine(hex("#5c4a2c")));
      for (let i = 0; i < half * 4; i++) {
        if (next() < 0.16) continue;
        const kx = -half + 0.3 + i * 0.5;
        const look = fine(vary(next, brass[(i * 7 + r) % 3]!, 0.2));
        g.box(kx, h - 0.42, 0.07, 0.045, 0.34, 0.03, look);
        g.box(kx, h - 0.13, 0.07, 0.17, 0.13, 0.03, look);
        g.box(kx + 0.05, h - 0.42, 0.07, 0.1, 0.05, 0.03, look);
      }
    }
    mesh.standsAt(x, z, hw, hd, 0.4, 0.5);
  }
  for (const [x, z, turn, power] of [[50, z1 - 0.05, S, 1.1], [64, z1 - 0.05, S, 1.1], [48, z0 + 0.05, N, 1], [66, z0 + 0.05, N, 1], [x0 + 0.05, -22, E, 1.1]] as const) at(site, x, z, turn, power, 11, KEYS);
  for (const [x, z] of [[52, -28], [60, -24], [64, -30], [48, -34]] as const) throwLight(site, [x, KEYS + 3, z], "#8fb0ff", 0.9, 11, 5);
  runner(mesh, [70, KEYS, -28], [63, KEYS, -28], 1.7, hex("#7a5a24"));
}

/** White, black tiles, and doors on every wall, each with a lock of another kind. One keyhole is as high as he is. */
function hallOfLocks(site: Site): void {
  const { mesh, next } = site;
  const { x0, x1, z0, z1 } = HALL_OF_LOCKS;
  const tones = ["#7a2e2a", "#2a4a6a", "#3a5a3a", "#6a5030", "#4a2a4a", "#24262e"].map(hex);
  const list: (readonly [number, number, number])[] = [];
  for (const x of [14.6, 18, 27.6, 31]) list.push([x, z0 + 0.03, N], [x, z1 - 0.03, S]);
  list.push([x1 - 0.03, -34, W], [x1 - 0.03, -21.6, W], [x0 + 0.03, -21.4, E]);
  list.forEach(([x, z, turn], i) => {
    roomDoor(site, x, y, z, turn, { number: 0, handle: i % 2 === 0, leaf: tones[i % 6]! });
    const f = frameAt(mesh, x, y, z, turn);
    for (let k = 0; k < 1 + (i % 4); k++) knob(mesh, f.at(-0.3 + (k % 2) * 0.24, 1.05 + k * 0.22, 0.12), 0.055, fine(TONE.brass));
  });
  // The large one: light behind it, and now and then none.
  const f = frameAt(mesh, x0 + 0.03, y, -34.2, E);
  f.box(0, 0.15, 0.06, 2.7, 4.1, 0.12, fine(hex("#8d7348")), { bevel: 0.06 });
  const p = plane(f, 0, 2.75, 0.14);
  disc(mesh, p, 0, 0.72, 0, { color: hex("#fff3d0"), glow: 2 }, 26);
  f.sheet([[-0.62, 0.55, 0.14], [0.62, 0.55, 0.14], [0.3, 2.5, 0.14], [-0.3, 2.5, 0.14]], [0, 0, 1], { color: hex("#fff3d0"), glow: 2 });
  hoop(mesh, p, 0.72, 0.86, 0, 0.07, fine(hex("#4a3a24")), 26);
  throwLight(site, f.at(0, 2.2, 2), "#fff0cc", 1.9, 15, 6);
  patch(site, x0 + 0.1, y, -34.2, E, 1.3, 0.4, 10, 1, hex("#fff0cc"));
  for (const [x, z, turn] of [[23, z0 + 0.05, N], [23, z1 - 0.05, S], [x1 - 0.05, -24.4, W]] as const) at(site, x, z, turn, 1.25, 12);
  for (const x of [17, 28]) throwLight(site, [x, y + 3.2, -27], "#fff6e6", 1.1, 12, 5);
  // Keys that did not fit lie in a heap.
  for (let i = 0; i < 70; i++) {
    const [r, a] = [next() * 1.3, next() * 7];
    mesh.turnedBox(23 + sin(a) * r, y + (1.3 - r) * 0.3 * next(), -27.6 + cos(a) * r, 0.05, 0.04, 0.42, next() * 6, fine(vary(next, i % 3 ? TONE.brass : TONE.ironLit, 0.25)));
  }
}

function confessionRow(site: Site): void {
  const { mesh, next } = site;
  const wood = hex("#3a2028");
  for (const { x, z, heading } of BOXES) {
    const f = frameAt(mesh, x, y, z, heading);
    f.box(0, 0, -0.1, 2.5, 0.22, 1.7, fine(scale(wood, 0.7)), { bevel: 0.03 });
    for (const s of [-1.15, -0.32, 0.32, 1.15]) f.box(s, 0.2, 0.6, 0.15, 2.35, 0.2, fine(wood), { bevel: 0.02 });
    f.box(0, 0.2, -0.6, 2.4, 2.4, 0.5, fine(scale(wood, 0.45)));
    f.box(0, 2.5, 0, 2.7, 0.22, 1.85, fine(scale(wood, 1.3)), { bevel: 0.05 });
    // Two gables and a cross that points down.
    for (const s of [-1, 1]) f.box(s * 0.62, 2.82, 0.55, 1.5, 0.14, 0.3, fine(wood), { tilt: -s * 0.55 });
    f.box(0, 2.9, 0.75, 0.09, 0.9, 0.06, fine(GOLD, { glow: 0.35 }));
    f.box(0, 3.0, 0.75, 0.48, 0.09, 0.06, fine(GOLD, { glow: 0.35 }));
    for (const s of [-1, 1]) for (let i = 0; i < 4; i++) f.box(s * 0.74, 0.75 + i * 0.4, 0.5, 0.62, 0.05, 0.05, fine(TONE.brass));
    mesh.standsAt(x, z, 1.2, 0.8, 0.5, 0.5);
  }
  // Three steps of candles, all of them for the same person.
  const c = frameAt(mesh, -15.9, y, -28.4, E);
  for (let k = 0; k < 4; k++) {
    c.box(0, k * 0.5, 1.7 - k * 0.42, 5.4, 0.5, 0.44, { color: scale(hex("#8a7a96"), 0.8 + k * 0.1), skin: Skin.stone }, { bevel: 0.03 });
    waxCandles(site, ...c.at(-1.9, k * 0.5 + 0.5, 1.7 - k * 0.42), 5, 0.75);
    waxCandles(site, ...c.at(0, k * 0.5 + 0.5, 1.7 - k * 0.42), 5, 0.75);
    waxCandles(site, ...c.at(1.9, k * 0.5 + 0.5, 1.7 - k * 0.42), 5, 0.75);
  }
  throwLight(site, c.at(0, 2.8, 2.8), "#ffb25c", 2.2, 15, 6);
  const rose = plane(c, 0, 3.3, 0.06);
  for (let i = 0; i < 12; i++) disc(mesh, rose, 0.35, 1.02, 0, { color: i % 2 ? hex("#c06aff") : hex("#5a7aff"), glow: 1.2 }, 3, (i / 12) * PI * 2, ((i + 0.85) / 12) * PI * 2);
  for (const [x, z, turn] of [[11.95, -23, W], [11.95, -34, W], [1.6, -20.05, S], [-2, -36.95, N]] as const) at(site, x, z, turn, 1, 10);
  for (const [x, z] of [[7, -28], [0, -28], [-8, -25]] as const) throwLight(site, [x, y + 3.1, z], "#c49aff", 1.05, 12, 5);
  runner(mesh, [11, y, -28], [-12, y, -28], 2.2, hex("#3c1c4c"));
  for (let i = 0; i < 6; i++) chair(site, frameAt(mesh, 9.4 - i * 1.1, y, -30.8 + next() * 0.3, S));
}

/** White and gold, a row of vestments without anybody in them, and a mirror as high as the wall. */
function robingRoom(site: Site): void {
  const { mesh, next } = site;
  const { x, z, hd } = VESTMENTS;
  for (const s of [-1, 1]) mesh.bar([x, y, z + s * hd], [x, y + 2.15, z + s * hd], 0.06, fine(TONE.brass), 7);
  mesh.bar([x, y + 2.12, z - hd], [x, y + 2.12, z + hd], 0.045, fine(TONE.brass), 6);
  const tones: Rgb[] = [hex("#f0ead8"), hex("#b8952c"), hex("#8a2434"), hex("#f0ead8"), hex("#3a2a5a")];
  for (let i = 0; i < 12; i++) coat(site, frameAt(mesh, x, y + 2.0, z - hd + 0.5 + i * 0.64, E + (next() - 0.5) * 0.3), vary(next, tones[i % 5]!, 0.06), 1.5);
  mesh.standsAt(x, z, 0.5, hd, 0.4, 0.5);
  // The mirror: the room behind him, the open door, the candles. A pale floor, and nobody on it.
  const f = frameAt(mesh, 1.95, y, -15.4, W);
  f.box(0, 0.1, 0.06, 3.4, 4.2, 0.14, fine(hex("#c9a24c")), { bevel: 0.06 });
  f.box(0, 0.32, 0.12, 2.9, 3.72, 0.03, fine(hex("#cfe0e6"), { glow: 0.75 }));
  f.sheet([[-1.42, 0.34, 0.14], [1.42, 0.34, 0.14], [0.75, 1.35, 0.14], [-0.75, 1.35, 0.14]], [0, 0, 1], { color: hex("#7a3a48"), glow: 0.5 });
  f.box(0, 1.35, 0.14, 1.5, 1.7, 0.01, fine(hex("#efe6cc"), { glow: 0.7 }));
  f.box(0.1, 1.35, 0.15, 0.56, 1.2, 0.01, fine(hex("#20222e")));
  for (const s of [-1, 1]) for (let i = 0; i < 3; i++) f.box(s * (0.95 + i * 0.14), 1.2 + i * 0.05, 0.15, 0.05, 0.3, 0.01, fine(hex("#ffd98a"), { glow: 1.8 }));
  throwLight(site, f.at(0, 2.4, 1.6), "#e8f0ec", 1.5, 11, 5);
  const b = BASIN;
  mesh.lathe(b.x, y, b.z, [[0.42, 0], [0.3, 0.1], [0.16, 0.3], [0.2, 0.7], [0.55, 0.9], [0.55, 1.0], [0.44, 0.94], [0, 0.88]], { color: hex("#f2ede0"), skin: Skin.stone }, 18);
  mesh.lathe(b.x, y + 0.92, b.z, [[0.45, 0], [0, 0.005]], { color: hex("#1a2436"), glow: 0.1 }, 16);
  for (const [cx, cz] of [[-18.6, -18.2], [-18.6, -1.6], [0.7, -18.4]] as const) waxCandles(site, cx, y, cz, 7, 0.4);
  for (const [lx, lz, turn, power] of [[-19.95, -14, E, 1.2], [-19.95, -5, E, 1.2], [-6, -0.05, S, 1.2]] as const) at(site, lx, lz, turn, power, 11);
  for (const [lx, lz] of [[-9, -14], [-8, -5]] as const) throwLight(site, [lx, y + 3.2, lz], "#fff0d4", 1.25, 12, 5);
}

/** Brass ears grow out of green paper: horns, large as a door, in a row, and all of them turned to where he comes from. */
function listening(site: Site): void {
  const { mesh, next } = site;
  EARS.forEach((x, i) => {
    const f = frameAt(mesh, x, y, -10.98, N);
    const brass = fine(vary(next, hex("#c0923c"), 0.08), { id: mesh.freshId() });
    const r = 0.72 + (i % 3) * 0.16;
    const steps = 7;
    const mouth = (k: number, a: number): Vec3 => {
      const [out, wide] = [0.1 + 0.95 * k, 0.09 + (r - 0.09) * k ** 2.2];
      return f.at(-0.5 * k * k + sin(a) * wide, 2.2 + cos(a) * wide * 1.2, out);
    };
    for (let k = 0; k < steps; k++) for (let j = 0; j < 16; j++) {
      const [a, b] = [(j / 16) * PI * 2, ((j + 1) / 16) * PI * 2];
      const four = [mouth(k / steps, a), mouth(k / steps, b), mouth((k + 1) / steps, b), mouth((k + 1) / steps, a)] as const;
      const way = f.way(sin((a + b) / 2), cos((a + b) / 2), -0.4);
      face(mesh, four, way, { ...brass, color: scale(brass.color, j % 2 ? 0.86 : 1.06) });
      face(mesh, four, [-way[0], -way[1], -way[2]], { ...brass, color: scale(brass.color, 0.35 + 0.5 * (k / steps)) });
    }
    f.box(0, 1.75, 0.05, 0.6, 0.9, 0.1, fine(TONE.wood), { bevel: 0.03 });
  });
  for (const x of [7, 15, 23]) at(site, x, -6.05, S, 1.15, 10);
  at(site, 33.95, -6, W, 1.2, 11);
  at(site, 28.05, 0, E, 1.0, 9);
  for (const x of [11, 19, 27]) throwLight(site, [x, y + 3, -8.4], "#9fe8c0", 0.8, 10, 4);
  runner(mesh, [3, y, -8.4], [30, y, -8.4], 1.8, hex("#7a2a24"));
}

/** Between the conservatory and the ward: iron and glass, through which one has seen where one has to go. */
function glassWall({ mesh, next }: Site): void {
  const iron = fine(hex("#1f3a38"), { id: mesh.freshId() });
  const panes = (f: Frame, wide: number): void => {
    const n = Math.max(1, Math.round(wide / 1.25));
    for (let i = 0; i <= n; i++) f.box(-wide / 2 + (wide * i) / n, 0, 0, i % n ? 0.06 : 0.14, ROOM, 0.12, iron);
    for (const h of [0, 1.05, 2.5, 3.9, ROOM - 0.12]) f.box(0, h, 0, wide, h === 1.05 ? 0.1 : 0.06, 0.12, iron);
    // A few are blind with whitewash, and the rest so clean that one walks into them.
    for (let i = 0; i < n; i++) for (const [h, high] of [[0.1, 0.95], [2.56, 1.3]] as const) if (next() < 0.55) f.box(-wide / 2 + (wide * (i + 0.5)) / n, h, 0, wide / n - 0.1, high, 0.02, fine(vary(next, hex("#8fb0a4"), 0.12), { glow: 0.12 }));
  };
  panes(frameAt(mesh, 24, y, 14.5, PI / 2), 11);
  panes(frameAt(mesh, 24, y, 4.5, PI / 2), 1);
  panes(frameAt(mesh, 20, y, 20, 0), 8);
  panes(frameAt(mesh, 16, y, 23, PI / 2), 6);
}

function passages(site: Site): void {
  // Where the lamp goes on its rail: the rail, and hardly any light besides.
  const { mesh } = site;
  mesh.wire([[76, y + 3.4, -8], [76, y + 3.4, -13], [76, KEYS + 3.4, -24], [75.4, KEYS + 3.4, -27.4], [70, KEYS + 3.4, -28], [62, KEYS + 3.4, -29]], 0.045, fine(TONE.brass), 5);
  throwLight(site, [76, y + 1.6, -15], "#5a78b0", 0.5, 9, 4);
  throwLight(site, [75, KEYS + 1.6, -28], "#5a78b0", 0.55, 9, 4);
  at(site, 38, -26.05, S, 1.1, 9, -14.5);
}

export function chapelSide(site: Site): void {
  glassWall(site);
  palmHouse(site);
  darkRoom(site);
  passages(site);
  chapelOfKeys(site);
  hallOfLocks(site);
  confessionRow(site);
  robingRoom(site);
  listening(site);
}
