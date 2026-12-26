import { Skin, type Vec3 } from "../../../src/ui/campaign/town/mesh";
import { loft, type Part, ring } from "../../arena/creatures/rig";
import { iron, part, stilts } from "./sleeper-iron";
import { paint, sheet, SIDES, T, tube } from "./terror-kit";

const velvet = ["#22222d", "#44404a", "#514c55", "#302f3a"].map((c) => paint(c, Skin.awning));
const flax = paint("#8b7058", Skin.awning);
const ticking = paint("#d2c7ad", Skin.awning);
const crease = paint("#aba192", Skin.awning);
const chalk = paint("#ede4cf", Skin.awning);

export function canopy(list: Part[]): void {
  const roof = part(list, "bed");
  roof.box(0, 4.31, 0, 1.89, 0.038, 2.92, velvet[0]!, "");
  for (const s of SIDES) for (const end of [true, false]) {
    const swags = end ? 4 : 6;
    const rows = [0, 0.47, 1].map((drop) => Array.from({ length: swags * 4 + 1 }, (_, i): Vec3 => {
      const u = i / (swags * 2) - 1;
      const bow = Math.abs(Math.sin(i * Math.PI / 4));
      const wave = 0.021 * Math.cos(i * 2.5) + drop * bow * 0.053;
      const h = 4.34 - drop * (0.29 + bow * 0.235 + Math.sin(13 * u) * 0.022);
      return end ? [u * 0.945, h, s * (1.445 + wave)] : [s * (0.927 + wave), h, u * 1.445];
    }));
    sheet(roof, rows, (r, i) => velvet[(i + r) % 4]!);
    for (let i = 0; i < rows[2]!.length - 1; i++) {
      const a = rows[2]![i]!, b = rows[2]![i + 1]!;
      roof.twoSided(a, b, [b[0], b[1] - 0.016, b[2]], [a[0], a[1] - 0.016, a[2]], T.bronze);
    }
  }
  for (const { s, d, hip: [x, , z], upper } of stilts) {
    const curtain = part(list, `drape${upper}`);
    const rows = [[4.34, 0.41], [3.72, 0.31], [3, 0.118], [2.9, 0.128], [2.11, 0.26]].map(([h, w], row) =>
      Array.from({ length: 9 }, (_, i): Vec3 => {
        const fold = ((i % 2) * 2 - 1) * w! * 0.09;
        const u = i / 8;
        return [x + s * (0.098 - w! * u + fold), h! + (row === 4 ? 0.08 * Math.sin(i * 5 + s) : 0.055 * u), z + d * (0.09 - w! * (1 - u) + fold)];
      }));
    sheet(curtain, rows, (_, i) => velvet[i % 4]!);
    curtain.lathe(x + s * 0.035, 2.97, z + d * 0.03, [[0.1, -0.038], [0.115, -0.027], [0.115, 0.02], [0.105, 0.034]], T.bronze, 7);
    curtain.wire([[x, 2.99, z], [x - s * 0.12, 2.84, z], [x - s * 0.115, 2.67, z + 0.04]], 0.016, T.brass);
  }
}

/** A single surface for the cover and its bindings. Cross sections include the two dropped hems. */
export function bedding(list: Part[]): void {
  const mattress = part(list, "bed");
  mattress.box(0, 1.8, -0.22, 1.76, 0.24, 2.4, ticking, "");
  mattress.box(0, 1.795, 0.935, 1.74, 0.4, 0.048, ticking, "");
  for (const s of SIDES) {
    const x = 0.405 * s;
    loft(mattress, [[2.03, 0.3, 0.21], [2.135, 0.446, 0.264], [2.24, 0.43, 0.25], [2.32, 0.22, 0.145]].map(([h, w, d]) =>
      ring([x, h!, 0.695], w!, d!, 8).map(([u, v, z]): Vec3 => [u, v + (z - 0.695) * 0.34, z])), ticking);
  }
  const cloth = part(list, "linen");
  const section = (z: number, lift: number): Vec3[] => {
    const hump = 0.17 + 0.382 * Math.exp(-(((z + 0.2) / 0.56) ** 2)) + 0.23 * Math.exp(-(((z - 0.68) / 0.19) ** 2));
    const edge = 0.892 + Math.sin(z * 18) * 0.022;
    const points: Vec3[] = [];
    for (let i = -6; i <= 6; i++) {
      const u = i / 6;
      const ripple = 0.035 * Math.sin(17 * u + 4 * z) + 0.016 * Math.cos(26 * z + i);
      const y = 2.06 + hump * (1 - Math.abs(u) ** 1.55) + ripple;
      points.push([u * (edge + lift), y + lift, z]);
    }
    points.unshift([-edge - lift, 1.79 + 0.045 * Math.cos(12 * z), z]);
    points.push([edge + lift, 1.795 + 0.04 * Math.sin(15 * z), z]);
    return points;
  };
  const rows = Array.from({ length: 25 }, (_, i) => section(0.95 - 0.095 * i, 0));
  for (let j = 0; j < rows.length - 1; j++) {
    const a = rows[j]!, b = rows[j + 1]!;
    for (let i = 0; i < a.length - 1; i++) cloth.quad(a[i]!, a[i + 1]!, b[i + 1]!, b[i]!, (i + j) % 7 === 0 ? crease : ticking);
  }
  for (const s of SIDES) {
    const row = rows[s > 0 ? 0 : 24]!;
    for (let i = 1; i <= 12; i++) {
      const a = row[i]!, b = row[i + 1]!;
      cloth.twoSided(a, b, [b[0], 1.81, b[2] + 0.048 * s], [a[0], 1.81, a[2] + 0.048 * s], i % 3 ? ticking : crease);
    }
  }
  for (let j = 0; j < 13; j++) {
    const z = 0.95 - j * 0.19;
    const row = section(z, 0.019);
    for (let i = 0; i < row.length - 1; i++) {
      const a = row[i]!, b = row[i + 1]!;
      cloth.quad([a[0], a[1], z + 0.023], [b[0], b[1], z + 0.023], [b[0], b[1], z - 0.023], [a[0], a[1], z - 0.023], flax);
    }
    for (const s of SIDES) mattress.box(s * 0.92, 1.735, z, 0.06, 0.095, 0.074, iron, "");
  }
  // The raised fingertips are ticking too, not another set of exposed hands.
  for (const s of SIDES) for (const z of [0.475, -0.095, -0.855]) {
    const palm = (u: number, v: number, relief: number): Vec3 => [s * (0.902 - 0.55 * v + relief), 2.025 + v, z + u];
    tube(cloth, [palm(0, -0.07, -0.055), palm(0, 0.012, 0.02), palm(0, 0.112, 0.032)], [0.045, 0.085, 0.082], ticking, 6, 0.84);
    for (let i = -2; i <= 2; i++) {
      const h = 0.237 - 0.015 * i * i;
      const base = palm(i * 0.031, 0.079, 0.04), tip = palm(i * 0.046, h, 0.015);
      cloth.bar(base, tip, 0.021, chalk, 4);
    }
  }
}
