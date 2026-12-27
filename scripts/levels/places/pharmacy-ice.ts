import { DUCT, WATCHED } from "../../../src/levels/places/pharmacy-watched";
import { hex, type Vec3 } from "../../../src/ui/campaign/town/mesh";
import { glim } from "../mood";
import { type Fitter, fine, frame, shaded, TINT } from "./pharmacy-kit";
import { HALF, shell, sideOf } from "./pharmacy-rooms";

/** The rooms of the shelves that do not like to be watched, and the duct of ice that leads to the cold room. All that stands still. */

const DULL = hex("#5f8580");
/** A shelf that can be seen from both sides, from x to x and z to z. */
function between(at: Fitter, [x0, x1, z0, z1]: readonly [number, number, number, number], high: number): void {
  const alongX = x1 - x0 > z1 - z0;
  const [x, z] = [(x0 + x1) / 2, (z0 + z1) / 2];
  const [long, deep] = alongX ? [x1 - x0, (z1 - z0) / 2] : [z1 - z0, (x1 - x0) / 2];
  for (const s of [-1, 1] as const) at.shelf(frame(x, z, alongX ? (s > 0 ? 0 : Math.PI) : s * HALF), { u: [-long / 2, long / 2], y: [0.12, high], deep, pitch: 0.66, bay: 1.3, kind: s > 0 ? "mixed" : "big", full: 0.92 });
}
export function watchedRooms(at: Fitter): void {
  const { mesh } = at;
  const { x0, x1, z0, z1, high, first, second } = WATCHED;
  const box = [x0, x1, z0, z1] as const;
  shell(at, box, { x0: [[141, 144]], x1: [[155.4, 158.6]] }, { high: 5.6, paint: DULL, crosses: ["x1"] });
  between(at, [x0, -31.3, ...first], high);
  between(at, [-27.8, x1, ...first], high);
  between(at, [...second, first[1], 152.3], high);
  between(at, [...second, 155.7, z1], high);
  // Eyes cut out of paper, as they hang in shops against thieves; here somebody has crossed them all out.
  for (const [side, p, y] of [["z0", -33, 2.3], ["z0", -25, 2.3], ["x0", 151, 2.4], ["z1", -32, 2.4], ["z1", -22, 2.4], ["x1", 150, 2.4]] as const) {
    const { f, range } = sideOf(box, side);
    const u = range(p, p)[0];
    at.slab(f, [u - 0.7, u + 0.7], [y, y + 0.9], [0, 0.05], fine(TINT.paper), "k");
    for (let i = -5; i < 5; i++) for (const s of [-1, 1]) {
      const h = (k: number): number => Math.cos((k / 5) * HALF) * 0.27 * s;
      mesh.bar(f.at(u + i * 0.1, y + 0.45 + h(i), 0.06), f.at(u + (i + 1) * 0.1, y + 0.45 + h(i + 1), 0.06), 0.022, fine(TINT.ink), 4);
    }
    at.slab(f, [u - 0.12, u + 0.12], [y + 0.33, y + 0.57], [0.05, 0.065], fine(TINT.ink), "k");
    mesh.bar(f.at(u - 0.62, y + 0.1, 0.07), f.at(u + 0.62, y + 0.8, 0.07), 0.03, fine(hex("#a4553f")), 4);
  }
  // Trolleys to go round.
  for (const [a, b, c, d] of [[-33.4, -31.8, 152.6, 153.6], [-22.6, -21, 151.2, 152.4], [-22, -20.6, 143, 144.4]] as const) {
    for (const y of [0.24, 0.98]) mesh.box((a + b) / 2, y, (c + d) / 2, b - a, 0.05, d - c, fine(TINT.steelPale), "");
    for (const x of [a + 0.05, b - 0.05]) for (const z of [c + 0.05, d - 0.05]) mesh.bar([x, 0.05, z], [x, 1.1, z], 0.026, fine(TINT.steel), 5);
    for (let i = 0; i < 9; i++) at.tumbled([at.between(a + 0.2, b - 0.2), i % 2 ? 0.38 : 1.1, at.between(c + 0.2, d - 0.2)], [at.between(0.2, 0.36), 0.18, at.between(0.16, 0.28)], [0, at.next() * 6, 0]);
  }
  // On the floor the scratches of what has gone to and fro.
  for (let i = 0; i < 12; i++) {
    mesh.box(-29.5 + at.between(-1.6, 5), 0, at.between(147.25, 147.95), at.between(0.8, 2.6), 0.005, 0.025, fine(TINT.steelPale));
    mesh.box(at.between(-27.35, -26.65), 0, 153.4 + at.between(-3.4, 1.4), 0.025, 0.005, at.between(0.8, 2.4), fine(TINT.steelPale));
  }
  for (const [x, z, power] of [[-29.6, 144, 0.95], [-21, 144.6, 0.6], [-31.6, 151.4, 0.9], [-31, 156.6, 0.7], [-22, 154.6, 0.95], [-20.6, 150, 0.6]] as const) at.tube(x, 4.7, z, 2.3, { across: true, power, radius: 6.6, hang: 0.9 });
}

/** Numbers of all who were asked to wait, scratched one below the other. */
function scratches(at: Fitter, x: number, z0: number, z1: number, heading: number, y: number): void {
  const f = frame(x, (z0 + z1) / 2, heading, y);
  const half = (z1 - z0) / 2;
  const pale = fine(hex("#eefaff"), { glow: 0.35 });
  for (let u = -half + 0.3; u < half - 0.4; u += at.between(0.42, 0.6)) for (let k = 0; k < 8; k++) {
    if (at.next() < 0.24) continue;
    const up = 0.45 + k * 0.28 + at.between(-0.03, 0.03);
    const n = 2 + Math.floor(at.next() * 4);
    for (let i = 0; i < Math.min(n, 4); i++) at.mesh.quad(f.at(u + i * 0.06, up, 0.012), f.at(u + i * 0.06 + 0.014, up, 0.012), f.at(u + i * 0.06 + 0.024, up + 0.17, 0.012), f.at(u + i * 0.06 + 0.01, up + 0.17, 0.012), pale);
    if (n === 5) at.mesh.quad(f.at(u - 0.03, up + 0.03, 0.014), f.at(u + 0.22, up + 0.13, 0.014), f.at(u + 0.22, up + 0.145, 0.014), f.at(u - 0.03, up + 0.045, 0.014), pale);
  }
}
export function iceDuct(at: Fitter): void {
  const { mesh } = at;
  const { y, x0, x1, z0, z1, to } = DUCT;
  const ice = { paint: hex("#7fb0bc"), tile: hex("#a8d2da"), trim: TINT.icePale, dado: 0.5 } as const;
  shell(at, [-17, x0, 155.4, 158.6], { x0: [[155.4, 158.6]], x1: [[155.4, 158.6]] }, { y: -1, high: 4.4, ...ice, without: ["x0", "x1"] });
  const box = [x0, x1, z0, z1] as const;
  shell(at, box, { x0: [[155.4, 158.6]], x1: [[z0, 147]] }, { y, high: 4, door: 3.4, ...ice });
  shell(at, [x1, to, z0, 147], { x0: [[z0, 147]], x1: [[z0, 147]] }, { y, high: 4, ...ice, without: ["x0", "x1"] });
  scratches(at, x1, 148, 158.4, -HALF, y);
  scratches(at, x0, 146, 155, HALF, y);
  // The last one is his, and it is fresh.
  const his = frame((x0 + x1) / 2, z0, 0, y);
  for (const [a, b, c, d] of [[-0.5, 1.2, -0.5, 1.9], [-0.5, 1.9, -0.14, 1.9], [-0.14, 1.9, -0.14, 1.55], [-0.14, 1.55, -0.5, 1.55], [0.14, 1.2, 0.5, 1.9], [0.14, 1.9, 0.5, 1.9]] as const) mesh.bar(his.at(a, b, 0.02), his.at(c, d, 0.02), 0.022, fine(hex("#ffd08a"), { glow: 1.6 }), 4);
  at.lamps.push(glim(-12.1, 0.6, z0 + 0.8, "#ffd08a", 0.7, 3.4));
  // The pipe that was warm at the other end, frozen fast; ice hangs from it, and drifts lie in the corners.
  const pipe: readonly Vec3[] = [[-16.8, 2.5, 158.2], [x0 + 0.4, 2.3, 158.2], [x0 + 0.4, 2.3, 144.2], [to, 2.3, 144.2]];
  at.pipe(pipe, 0.15, TINT.ice);
  const hang = (a: Vec3, b: Vec3, n: number): void => {
    for (let i = 0; i < n; i++) {
      const k = at.next();
      const long = at.between(0.16, 0.7);
      mesh.lathe(a[0] + (b[0] - a[0]) * k, a[1] - 0.1 - long, a[2] + (b[2] - a[2]) * k, [[0, 0], [at.between(0.03, 0.07), long]], fine(at.next() < 0.5 ? TINT.icePale : TINT.ice, { glow: 0.15 }), 5);
    }
  };
  for (let i = 1; i < pipe.length; i++) hang(pipe[i - 1]!, pipe[i]!, 22);
  hang([x1 - 0.2, 3.05, 147.4], [x1 - 0.2, 3.05, 158.2], 34);
  for (let i = 0; i < 26; i++) {
    const [z, side] = [at.between(147.6, 155), i % 2];
    mesh.lathe(side ? x1 - 0.1 : x0 + 0.1, y, z, [[at.between(0.25, 0.6), 0], [at.between(0.1, 0.24), 0.14], [0, at.between(0.18, 0.34)]], fine(shaded(TINT.icePale, at.between(0.75, 1))), 8);
  }
  for (const z of [156.6, 151.6, 146.4]) at.tube(-12.1, 2.7, z, 1.9, { cold: true, power: 0.72, radius: 5.4, hang: 0.2 });
  at.tube(-7.8, 2.7, 145.4, 1.9, { cold: true, across: true, power: 0.7, radius: 5, hang: 0.2 });
}
