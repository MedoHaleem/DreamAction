import { cross, norm, PaintMesh, type Rgb, scale, type Vec3 } from "../../../src/ui/campaign/town/mesh";
import { along, CROSS, frame, minus, STRING } from "./marionette-bones";
import { C, cloud, limb, type Row, soften, tone, turned, WORLD } from "./marionette-forms";
import { facet, loft, type Part } from "./rig";

/** The brass cross that everything hangs from, and one string. Seen from below against the sky, so it needs some light of its own. */

const OWN = 0.4;

/** A spiral of brass wire, lying flat; `thin` is only its underside. */
function scroll(mesh: PaintMesh, middle: Vec3, wide: number, from: number, way: 1 | -1, wire: number, thin: boolean): void {
  const steps = thin ? 9 : 7;
  const points = Array.from({ length: steps + 1 }, (_, k): Vec3 => {
    const [a, r] = [from + way * (k / steps) * Math.PI * (thin ? 2.9 : 2.3), wide * (1 - (k / steps) * 0.78)];
    return [middle[0] + Math.sin(a) * r, middle[1], middle[2] + Math.cos(a) * r];
  });
  const rings = points.map((p, k): Vec3[] => {
    const d = norm(minus(points[Math.min(k + 1, steps)]!, points[Math.max(k - 1, 0)]!));
    const out = norm(cross([0, 1, 0], d));
    const w = wire * (1 - (k / steps) * 0.45);
    // A ridge below, flat above.
    return thin ? [along(p, out, w), along(p, out, -w)] : [along(p, out, w), along(along(p, out, 0), [0, -1, 0], w * 1.4), along(p, out, -w)].reverse();
  });
  if (!thin) {
    loft(mesh, rings, (r) => ({ color: r % 3 ? C.gleam : C.brass, glow: OWN + 0.15 }));
    return;
  }
  for (let k = 0; k < steps; k++) {
    const [[a, b], [c, d]] = [rings[k] as [Vec3, Vec3], rings[k + 1] as [Vec3, Vec3]];
    facet(mesh, a, b, d, { color: C.gleam, glow: 0.75 });
    facet(mesh, a, d, c, { color: C.gleam, glow: 0.75 });
  }
}

/** Four curved arms with a round end each, scrolls between them and a boss in the middle. */
export function control(): Part {
  const mesh = new PaintMesh();
  const [brass, old] = [{ color: C.brass, glow: OWN }, { color: C.old, glow: OWN }];
  const arms = new PaintMesh();
  for (const [sx, sz] of [[1, 1], [-1, 1], [1, -1], [-1, -1]] as const) {
    // The front arms are a little longer than the back ones, and all of them curl upwards at the end.
    const long = sz > 0 ? 1 : 0.87;
    const path = [[0.08, 0.04, 0, 0.24, 0.06], [0.34, 0.24, 0.015, 0.125, 0.055], [0.66, 0.42, 0.0, 0.085, 0.052], [0.95, 0.56, 0.01, 0.105, 0.057], [1.16, 0.7, 0.04, 0.15, 0.06]].map(([x, z, y, w, t]) => ({ p: [CROSS[0] + sx * x! * long, CROSS[1] + y!, CROSS[2] + sz * z! * long] as Vec3, w: w!, t: t! }));
    loft(arms, path.map(({ p, w, t }, i): Vec3[] => {
      const d = norm(minus(path[Math.min(i + 1, 4)]!.p, path[Math.max(i - 1, 0)]!.p));
      const side = norm(cross([0, 1, 0], d));
      return [[1, 0], [0.72, 1], [-0.72, 1], [-1, 0], [-0.72, -1], [0.72, -1]].map(([a, b]): Vec3 => along([p[0], p[1] + b! * t, p[2]], side, a! * w));
    }), brass);
    const end = along(path[4]!.p, [sx * 0.8, 0, sz * 0.6], 0.04);
    turned(arms, end, [0, 1, 0], [[-0.085, 0.125], [-0.05, 0.162], [0.08, 0.155]], brass, 8);
    turned(arms, end, [0, 1, 0], [[-0.13, 0.035], [-0.105, 0.066], [-0.08, 0.05]], old, 7, "first");
    // Volutes that lean on the arm from both sides, and one on its underside.
    const root = path[1]!.p;
    scroll(mesh, [root[0] + sx * 0.12, root[1], root[2] - sz * 0.15], 0.12, sz > 0 ? 0 : Math.PI, (sx * sz) as 1 | -1, 0.026, false);
    scroll(mesh, [root[0] - sx * 0.16, root[1], root[2] + sz * 0.16], 0.1, sx > 0 ? Math.PI / 2 : -Math.PI / 2, (-sx * sz) as 1 | -1, 0.024, false);
    const under = path[2]!.p;
    scroll(mesh, [under[0] + sx * 0.12, under[1] - 0.064, under[2] + sz * 0.07], 0.088, sx > 0 ? 1 : -1, sx as 1 | -1, 0.016, true);
  }
  turned(arms, CROSS, [0, 1, 0], [[-0.15, 0.09], [-0.09, 0.14], [-0.085, 0.235], [0.075, 0.235], [0.13, 0.08]], brass, 12);
  turned(arms, along(CROSS, [0, -1, 0], 0.2), [0, 1, 0], [[-0.06, 0.02], [-0.04, 0.045], [0.02, 0.045]], old, 7, "first");
  // Polished where hands have held it, black in between.
  tone(arms, (p, c) => {
    const k = cloud(p, 11, 3);
    return k > 0.6 ? [0, 1, 2].map((i) => c[i]! + (C.gleam[i]! - c[i]!) * Math.min(1, (k - 0.6) * 3)) as unknown as Vec3 : scale(c, 0.55 + k * 0.75);
  });
  mesh.take(soften(arms, 40));
  // What it hangs from itself goes up into the clouds.
  for (const [sx, sz] of [[1, 1], [-1, 1], [1, -1], [-1, -1]] as const) {
    const k = sz > 0 ? 1 : 0.87;
    const foot: Vec3 = [CROSS[0] + sx * 1.18 * k, CROSS[1] + 0.12, CROSS[2] + sz * 0.72 * k];
    limb(mesh, frame(foot, [CROSS[0] + sx * 0.12, CROSS[1] + 6, CROSS[2]]), [[0, 0, 0, 0.009, 0.009], [5.9, 0, 0, 0.009, 0.009]], { color: C.string, glow: 1.1 }, { sides: 3, ends: "none" });
  }
  return { bone: "cross", mesh };
}

/**
 * A string hangs straight down from where it is tied; in the middle it follows the bone that sags. Beside most red ones
 * runs a pale one, as on the card, tied a hand's breadth away on the cross and to the same joint.
 */
export function thread(name: string, side: string, at: Vec3, slack: boolean): Part[] {
  const steps = slack ? 6 : 1;
  const bend = slack && { bend: ([, y]: Vec3) => {
    const k = (at[1] - y) / STRING;
    return { bone: `stringSag${name}${side}`, share: 4 * k * (1 - k) };
  } };
  const strand = (aside: number, back: number, thick: number, color: Rgb, glow: number): Part => {
    const mesh = new PaintMesh();
    limb(mesh, { ...WORLD, o: at }, Array.from({ length: steps + 1 }, (_, i): Row => [-STRING * (1 - i / steps), (aside * i) / steps, (back * i) / steps, thick, thick]), { color, glow }, { sides: 3, ends: "none" });
    // With three sides its corners are twice as far out as its faces.
    return { bone: `string${name}${side}`, lit: "thread", thick: thick * 2, mesh, ...bend };
  };
  const red = strand(0, 0, 0.0085, C.string, 1.3);
  const out = side === "R" ? -1 : 1;
  return name === "Shoulder" || name === "Elbow" ? [red] : [red, strand(out * 0.13, -0.06, 0.0045, C.silk, 1)];
}
