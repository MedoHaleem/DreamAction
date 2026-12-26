import { DEG } from "../../../src/levels/places/stairwell-plan";
import { FINE_STROKES, hex, type Look, scale, Skin, type Vec3 } from "../../../src/ui/campaign/town/mesh";
import { disc, face, frameAt, hoop, mixTone, numerals, planeOf, type Site, stroke } from "./stairwell-kit";

/** What one sees from the windows: the town asleep on both banks of the river, hills, and the night. */

export const GROUND = -46;
const place = (far: number, deg: number, y = GROUND): Vec3 => [Math.sin(deg * DEG) * far, y, Math.cos(deg * DEG) * far];
/** The river comes out of the hills at the left, bends towards the tower and goes off to the right. */
export const RIVER: { line: readonly Vec3[]; wide: number } = {
  line: [place(360, -62), place(262, -44), place(205, -27), place(174, -10), place(170, 8), place(190, 26), place(242, 42), place(360, 56)].map(([x, , z]): Vec3 => [x, GROUND + 0.3, z]), wide: 48,
};
export const LAMPS: readonly Vec3[] = [-44, -37, -31, -25, -19, -13, -7, -1, 6, 13, 20, 26, 32, 38].map((deg, i) => {
  // They stand on the far bank.
  const [a, b] = [[294, 266, 243, 227, 215, 206, 201, 198, 198, 205, 217, 235, 258, 288][i]!, deg];
  return place(a, b, GROUND + 3);
});

const farFromRiver = (x: number, z: number): number => {
  let best = Infinity;
  const { line } = RIVER;
  for (let i = 0; i < line.length - 1; i++) {
    const [[ax, , az], [bx, , bz]] = [line[i]!, line[i + 1]!];
    const [dx, dz] = [bx - ax, bz - az];
    const k = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz)));
    best = Math.min(best, Math.hypot(x - ax - dx * k, z - az - dz * k));
  }
  return best;
};

/** The tower of the town hall, near enough to be read: ten minutes to twelve. It stands in the middle of the louvre at which he stops. */
export const TOWN_CLOCK = { far: 64, deg: -9, y: -7.4, r: 3.9 } as const;
function townHall({ mesh, next }: Site): void {
  const { far, deg, y, r } = TOWN_CLOCK;
  const [x, , z] = place(far, deg);
  const f = frameAt(mesh, x, 0, z, deg * DEG);
  const wall = hex("#6f78a6");
  const pale = hex("#9aa4cc");
  const look = (tone: readonly [number, number, number], k = 1): Look => ({ color: scale(tone, k), skin: Skin.stone, glow: 0.3 });
  const w = r * 2 + 2;
  // Its shaft in courses, with buttresses, long windows and a belt below the dial.
  for (let low = GROUND; low < y - r - 1.4; low += 3.2) f.box(0, low, 0, w, Math.min(3.2, y - r - 1.4 - low), w, look(wall, 0.86 + next() * 0.22));
  for (const s of [-1, 1]) for (const t of [-1, 1]) f.box((s * w) / 2, GROUND, (t * w) / 2, 1.3, y + r + 1.8 - GROUND, 1.3, look(wall, 1.12), { bevel: 0.2 });
  for (const s of [-1, 0, 1]) f.sheet([[s * 2.4 - 0.5, y - r - 9, -w / 2 - 0.05], [s * 2.4 + 0.5, y - r - 9, -w / 2 - 0.05], [s * 2.4 + 0.5, y - r - 3.4, -w / 2 - 0.05], [s * 2.4 - 0.5, y - r - 3.4, -w / 2 - 0.05]], [0, 0, -1], { color: hex("#ffc566"), glow: 1.2 });
  f.box(0, y - r - 1.4, 0, w + 1.2, 0.8, w + 1.2, look(pale), { bevel: 0.2 });
  f.box(0, y - r - 0.6, 0, w, 2 * r + 1.4, w, look(wall, 0.8));
  f.box(0, y + r + 0.8, 0, w + 1.6, 0.9, w + 1.6, look(pale), { bevel: 0.25 });
  // A steep roof with four little ones at its corners, and a gilded point.
  const [low, high] = [y + r + 1.7, y + r + 15];
  const roof = look(hex("#3d4a86"));
  for (const [ax, az, bx, bz] of [[-1, -1, 1, -1], [1, -1, 1, 1], [1, 1, -1, 1], [-1, 1, -1, -1]] as const) {
    const e = w / 2 + 0.3;
    f.sheet([[ax * e, low, az * e], [bx * e, low, bz * e], [bx * e * 0.32, low + 6, bz * e * 0.32], [ax * e * 0.32, low + 6, az * e * 0.32]], [ax + bx, 0.6, az + bz], roof);
    f.sheet([[ax * e * 0.32, low + 6, az * e * 0.32], [bx * e * 0.32, low + 6, bz * e * 0.32], [0, high, 0], [0, high, 0]], [ax + bx, 0.4, az + bz], { ...roof, color: scale(roof.color, 1.25) });
    const [px, pz] = [ax * (w / 2 + 0.2), az * (w / 2 + 0.2)];
    f.box(px, low, pz, 1.7, 2, 1.7, look(pale, 0.9));
    for (const [cx, cz, dx, dz] of [[-1, -1, 1, -1], [1, -1, 1, 1], [1, 1, -1, 1], [-1, 1, -1, -1]] as const) f.sheet([[px + cx, low + 2, pz + cz], [px + dx, low + 2, pz + dz], [px, low + 5.4, pz], [px, low + 5.4, pz]], [cx + dx, 0.4, cz + dz], roof);
  }
  // The dial: lit from within, with its hands at ten minutes to twelve.
  const dial = planeOf(f.at(0, y, -w / 2 - 0.12), f.way(-1, 0, 0), [0, 1, 0]);
  hoop(mesh, dial, r - 0.15, r + 0.45, 0, 0.5, { color: hex("#b58a3c"), map: FINE_STROKES }, 32, { bevel: 0.15 });
  disc(mesh, dial, 0, r - 0.1, 0.04, { color: hex("#ffe6a8"), glow: 1.25 }, 32);
  disc(mesh, dial, r * 0.62, r * 0.66, 0.08, { color: hex("#8a6a3a") }, 32);
  numerals(mesh, dial, r * 0.81, r * 0.24, 0.09, { color: hex("#2a1d2c") }, 1.35);
  const ink: Look = { color: hex("#1d1626") };
  const hand_ = (turn: number, long: number, wide: number, out: number): void => stroke(mesh, dial, -Math.sin(turn) * 0.6, -Math.cos(turn) * 0.6, Math.sin(turn) * long, Math.cos(turn) * long, wide, out, ink, wide * 0.35);
  hand_((-10 / 60) * Math.PI * 2, r * 0.8, 0.42, 0.14);
  hand_((-10 / 720) * Math.PI * 2, r * 0.52, 0.62, 0.12);
}

export function outside(site: Site): void {
  const { mesh, next } = site;
  const ground = hex("#33486f");
  for (let ring = 0; ring < 8; ring++) {
    const [a, b] = [[17, 40, 65, 95, 130, 175, 230, 300, 420][ring]!, [40, 65, 95, 130, 175, 230, 300, 420][ring]!];
    for (let deg = 0; deg < 360; deg += 15) face(mesh, [place(a, deg), place(b, deg), place(b, deg + 15), place(a, deg + 15)], [0, 1, 0], { color: scale(mixTone(ground, hex("#3d5a5a"), next() * 0.5), 0.75 + next() * 0.4), skin: Skin.foliage, glow: 0.12, id: mesh.freshId() });
  }
  // Hills, three rows of them, each paler than the one before.
  for (const [far, high, tone] of [[250, 20, "#33507e"], [310, 34, "#4a6da6"], [390, 52, "#6c92c4"]] as const) {
    const look: Look = { color: hex(tone), skin: Skin.foliage, glow: 0.22, id: mesh.freshId() };
    const up = (deg: number): number => GROUND + high * (0.45 + 0.3 * Math.sin(deg * DEG * 3 + far) + 0.22 * Math.sin(deg * DEG * 7 + far * 2) + 0.1 * Math.sin(deg * DEG * 19));
    // Lonely farms with a light.
    for (let i = 0; i < 26; i++) {
      const [deg, k] = [next() * 360, 0.25 + next() * 0.55];
      const [x, , z] = place(far + 30 * k - 3, deg);
      const y = GROUND + (up(Math.floor(deg / 4) * 4) - GROUND) * k;
      const f = frameAt(mesh, x, y, z, deg * DEG);
      f.box(0, 0, 0, 5, 3, 4, { color: scale(hex("#7c84ae"), 0.8), skin: Skin.plaster });
      f.sheet([[-3, 3, -2.4], [3, 3, -2.4], [3, 5.4, 0], [-3, 5.4, 0]], [0, 1, -1], { color: hex("#46507e"), skin: Skin.stone });
      f.sheet([[-0.9, 0.8, -2.1], [0.9, 0.8, -2.1], [0.9, 2.5, -2.1], [-0.9, 2.5, -2.1]], [0, 0, -1], { color: hex("#ffc566"), glow: 2.4 });
    }
    for (let deg = 0; deg < 360; deg += 4) face(mesh, [place(far, deg), place(far, deg + 4), place(far + 30, deg + 4, up(deg + 4)), place(far + 30, deg, up(deg))], place(-1, deg, 0.6), look);
  }
  const plaster = ["#8d86a8", "#7c84ae", "#a4929a", "#77809c", "#9a94b4"].map(hex);
  const tiles = ["#5a3f56", "#46507e", "#6b4a4c", "#3d4a78"].map(hex);
  const lit = hex("#ffc566");
  let houses = 0;
  for (let i = 0; i < 1500 && houses < 250; i++) {
    const [far, deg] = [105 + next() ** 0.75 * 165, -74 + next() * 134];
    const [x, , z] = place(far, deg);
    if (farFromRiver(x, z) < 31) continue;
    houses++;
    const [w, d, h, r] = [5 + next() * 5, 5 + next() * 4, 4 + next() * 6 * (1 - far / 500), 2 + next() * 2.4];
    // They look at the river or at one another, but never quite.
    const f = frameAt(mesh, x, GROUND, z, deg * DEG + (next() - 0.5) * 1.1 + (next() < 0.5 ? Math.PI / 2 : 0));
    const wall: Look = { color: scale(plaster[Math.floor(next() * 5)]!, 0.75 + next() * 0.3), skin: Skin.plaster, glow: 0.26 };
    const roof: Look = { color: scale(tiles[Math.floor(next() * 4)]!, 0.9 + next() * 0.5), skin: Skin.stone, glow: 0.3, id: mesh.freshId() };
    f.box(0, 0, 0, w, h, d, wall, { skip: "01" });
    const [e, ridge] = [0.5, h + r];
    for (const s of [-1, 1]) {
      f.sheet([[-w / 2 - e, h - 0.3, s * (d / 2 + e)], [w / 2 + e, h - 0.3, s * (d / 2 + e)], [w / 2 + e, ridge, 0], [-w / 2 - e, ridge, 0]], [0, 1, s], roof);
      f.sheet([[s * w / 2, h, -d / 2], [s * w / 2, h, d / 2], [s * w / 2, ridge - 0.2, 0], [s * w / 2, ridge - 0.2, 0]], [s, 0, 0], wall);
    }
    if (next() < 0.5) f.box(w * 0.25, h, d * 0.18, 0.9, r + 1, 0.9, { color: hex("#6a5a70"), skin: Skin.brick }, { skip: "0" });
    for (const [sx, sz] of [[0, 1], [0, -1], [1, 0], [-1, 0]] as const) {
      for (let u = -1; u <= 1; u++) {
        if (next() < 0.55) continue;
        const [side, y] = [(sx ? d : w) * 0.3 * u, 1.2 + next() * Math.max(0.2, h - 3)];
        const [ax, az] = [sx * (w / 2 + 0.05) + (sz ? side : 0), sz * (d / 2 + 0.05) + (sx ? side : 0)];
        const [ux, uz] = [sz ? 0.55 : 0, sx ? 0.55 : 0];
        f.sheet([[ax - ux, y, az - uz], [ax + ux, y, az + uz], [ax + ux, y + 1.6, az + uz], [ax - ux, y + 1.6, az - uz]], [sx, 0, sz], { color: lit, glow: 1.1 + next() * 1.1, id: mesh.freshId() });
      }
    }
  }
  // Quays with lamps, a bridge, and a church whose clock says that it is not yet midnight.
  for (const [x, y, z] of LAMPS) {
    mesh.bar([x, GROUND, z], [x, y, z], 0.14, { color: hex("#2a3152") }, 4);
    mesh.box(x, y, z, 1, 1.2, 1, { color: hex("#ffd98a"), glow: 3 });
    site.halos.push({ at: [x, y + 0.6, z], size: 4.6, color: hex("#ffb84e") });
  }
  const [bx, , bz] = place(172, 13);
  const bridge = frameAt(mesh, bx, GROUND, bz, 13 * DEG);
  for (let i = -4; i < 4; i++) {
    const z = (i + 0.5) * 7;
    const arch = 3.4 - Math.abs(i + 0.5) * 0.35;
    bridge.box(0, arch, z, 5, 1.5, 7, { color: hex("#7d7f9c"), skin: Skin.stone }, { bevel: 0.15 });
    bridge.box(0, 0, i * 7, 5.4, arch, 1.7, { color: hex("#6a6c8c"), skin: Skin.stone });
  }
  const [cx, , cz] = place(238, -24);
  const church = frameAt(mesh, cx, GROUND, cz, -24 * DEG);
  const grey: Look = { color: hex("#8186ae"), skin: Skin.stone };
  church.box(9, 0, 2, 20, 11, 10, grey);
  church.sheet([[-1, 11, -3.4], [19.5, 11, -3.4], [19.5, 17.5, 2], [-1, 17.5, 2]], [0, 1, -1], { color: hex("#3d4a78"), skin: Skin.stone });
  church.box(-3, 0, 0, 8, 27, 8, grey);
  for (const [ax, az, dx, dz] of [[-1, -1, 1, -1], [1, -1, 1, 1], [1, 1, -1, 1], [-1, 1, -1, -1]] as const) {
    church.sheet([[-3 + ax * 4.5, 27, az * 4.5], [-3 + dx * 4.5, 27, dz * 4.5], [-3, 49, 0], [-3, 49, 0]], [ax + dx, 0.4, az + dz], { color: hex("#46528a"), skin: Skin.stone });
  }
  const dial = planeOf(church.at(-3, 21.5, -4.08), church.way(-1, 0, 0), [0, 1, 0]);
  disc(mesh, dial, 0, 2.7, 0.02, { color: hex("#ffe7ae"), glow: 1.5 }, 20);
  hoop(mesh, dial, 2.6, 3.1, 0, 0.2, { color: hex("#3a3a5a") }, 20);
  stroke(mesh, dial, 0, 0, -0.75, 1.3, 0.42, 0.06, { color: hex("#1d1626") });
  stroke(mesh, dial, 0, 0, -1.6, 1.75, 0.26, 0.08, { color: hex("#1d1626") });
  for (let i = 0; i < 3; i++) church.sheet([[4 + i * 5, 3, -3.08], [6 + i * 5, 3, -3.08], [5.6 + i * 5, 8.5, -3.08], [4.4 + i * 5, 8.5, -3.08]], [0, 0, -1], { color: lit, glow: 1.3 });
  townHall(site);
  // Tall dark trees along the banks, like flames.
  for (let i = 0; i < 60; i++) {
    const [far, deg] = [110 + next() * 150, -70 + next() * 125];
    const [x, , z] = place(far, deg);
    if (farFromRiver(x, z) < 28) continue;
    const high = 7 + next() * 9;
    mesh.lathe(x, GROUND, z, [[0.5, 0], [1.7, high * 0.18], [1.35, high * 0.5], [0.5, high * 0.85], [0, high]], { color: scale(hex("#1f3f4a"), 0.8 + next() * 0.6), skin: Skin.foliage, map: 201 }, 6);
  }
}
