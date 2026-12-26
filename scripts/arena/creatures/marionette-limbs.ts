import { blend, PaintMesh, type Rgb, type Vec3 } from "../../../src/ui/campaign/town/mesh";
import { along, ANKLE, BENT, ELBOW, FINGERS, type Frame, frame, HAND, KNUCKLES, put, SHOULDER, THUMB, WRIST } from "./marionette-bones";
import { ball, C, CHINA, glazed, grain, limb, rivet, type Row, SILVER, soften, tarnished, tone, turned, wood, WORLD } from "./marionette-forms";
import { lerp, loft, type Part } from "./rig";

/** What the Marionette has twice, as it is on its left: legs, arms and hands. Wood that was carved, silver that was turned. */

const RIM = blend(C.silver, C.bright, 0.5);
const [cut, crack] = [{ color: C.grain }, { color: C.crack }];

export function limbs(): Part[] {
  const parts: Part[] = [];
  const add = (bone: string, draw: (mesh: PaintMesh) => void, finish: (mesh: PaintMesh) => PaintMesh = (mesh) => mesh, lit?: Part["lit"]): void => {
    const mesh = new PaintMesh();
    draw(mesh);
    parts.push({ bone, mesh: finish(mesh), ...(lit && { lit }) });
  };
  /** Metal is round and stained, wood keeps the edges of the knife. */
  const metal = (seed: number) => (mesh: PaintMesh): PaintMesh => soften(tone(mesh, (p, c) => (c[2] > 0.6 ? c : tarnished(seed)(p, c))));
  const front: Vec3 = [0, 0, 1];

  // Leg: a wooden thigh, a knee of three discs with a cap before it, a shin with plates, an ankle, a wooden shoe.
  const thigh: Row[] = [[1.3, 0.197, 0.035, 0.085, 0.085], [1.36, 0.197, 0.04, 0.1, 0.1], [1.6, 0.197, 0.05, 0.106, 0.11], [1.85, 0.19, 0.05, 0.1, 0.11], [1.98, 0.185, 0.04, 0.08, 0.09]];
  add("thigh", (mesh) => {
    limb(mesh, WORLD, thigh, wood(31), { ends: "last" });
    grain(mesh, WORLD, thigh, [[0, 1.5, 1.93, 0.011], [1, 1.42, 1.8, 0.009], [2, 1.5, 1.9, 0.01], [6, 1.45, 1.86, 0.01], [7, 1.55, 1.95, 0.009], [4, 1.45, 1.9, 0.011]], cut);
  });
  const greave: Row[] = [[1.315, 0.198, 0.06, 0.092, 0.1], [1.38, 0.198, 0.062, 0.085, 0.106], [1.52, 0.198, 0.075, 0.04, 0.1]];
  add("thigh", (mesh) => {
    limb(mesh, WORLD, greave, SILVER, { high: 0.07, rim: RIM });
    turned(mesh, [0.2, 1.22, 0.02], [1, 0, 0], [[-0.107, 0.055], [-0.086, 0.092], [-0.056, 0.098], [-0.054, 0.076], [0.054, 0.076], [0.056, 0.098], [0.086, 0.092], [0.107, 0.055]], (r) => ({ color: r === 1 || r === 5 ? RIM : r === 3 ? C.iron : C.silver }), 10);
    for (const w of [1, -1]) rivet(mesh, [0.2 + w * 0.107, 1.22, 0.02], [w, 0, 0], 0.034, { color: C.bright }, 6);
  }, metal(33));

  const shin: Row[] = [[0.345, 0.184, -0.055, 0.072, 0.07], [0.55, 0.19, -0.05, 0.078, 0.08], [0.7, 0.195, -0.05, 0.092, 0.092], [0.86, 0.2, -0.055, 0.1, 0.108], [1.0, 0.2, -0.04, 0.1, 0.1], [1.12, 0.2, -0.02, 0.085, 0.085]];
  const plate: Row[] = [[0.335, 0.184, -0.005, 0.045, 0.042], [0.55, 0.188, 0.015, 0.05, 0.047], [0.8, 0.195, 0.045, 0.062, 0.055], [1.0, 0.2, 0.06, 0.075, 0.062], [1.09, 0.2, 0.06, 0.07, 0.06]];
  add("shin", (mesh) => {
    limb(mesh, WORLD, shin, wood(35), { ends: "last" });
    grain(mesh, WORLD, shin, [[2, 0.4, 0.72, 0.008], [6, 0.4, 0.75, 0.008], [3, 0.5, 0.95, 0.01], [5, 0.45, 0.9, 0.01], [4, 0.6, 1.0, 0.01]], cut);
  });
  add("shin", (mesh) => {
    limb(mesh, WORLD, [[1.115, 0.2, 0.075, 0.05, 0.06], [1.17, 0.2, 0.085, 0.056, 0.075], [1.24, 0.2, 0.09, 0.056, 0.082], [1.315, 0.2, 0.075, 0.048, 0.06]], SILVER, { rim: RIM });
    // The long plate in front, and one at each side.
    limb(mesh, WORLD, plate, SILVER, { sides: 6, high: 0.03, rim: RIM });
    for (const w of [1, -1]) limb(mesh, WORLD, [[0.72, 0.198 + w * 0.092, -0.005, 0.012, 0.03], [0.85, 0.2 + w * 0.105, 0.0, 0.018, 0.06], [1.0, 0.2 + w * 0.104, 0.02, 0.02, 0.062], [1.1, 0.2 + w * 0.085, 0.03, 0.018, 0.04]], SILVER, { sides: 6, low: 0.03, rim: RIM });
    grain(mesh, WORLD, plate, [[0, 0.62, 0.92, 0.009], [1, 0.78, 0.97, 0.008]], crack, 6);
    for (const w of [1, -1]) rivet(mesh, [0.2 + w * 0.05, 1.02, 0.118], front, 0.014);
  }, metal(36));
  add("foot", (mesh) => {
    turned(mesh, ANKLE, [1, 0, 0], [[-0.09, 0.05], [-0.06, 0.077], [-0.04, 0.052], [0.04, 0.052], [0.06, 0.077], [0.09, 0.05]], (r) => ({ color: r === 2 ? C.iron : C.silver }), 9);
    rivet(mesh, [ANKLE[0] + 0.09, ANKLE[1], ANKLE[2]], [1, 0, 0], 0.03, { color: C.bright }, 6);
  }, metal(39));
  add("foot", (mesh) => {
    // The sole seen from above, from the toe over the outside to the heel and back; the toes are turned out a little.
    const sole = [[0.255, 0.355], [0.325, 0.33], [0.355, 0.24], [0.325, 0.1], [0.275, -0.06], [0.262, -0.155], [0.19, -0.175], [0.11, -0.155], [0.095, -0.04], [0.12, 0.1], [0.145, 0.24], [0.185, 0.33]] as const;
    const at = (y: number, k: number, from: number, long: number): Vec3[] => sole.map(([x, z]): Vec3 => [lerp(0.2 + z * 0.12, x, k), y, from + (z - from) * long]);
    const flat = at(0, 0.94, 0, 0.985).map(([x, y, z]): Vec3 => [x, z > 0.27 ? y + (z - 0.27) * 0.2 : y, z]);
    loft(mesh, [flat, at(0.05, 1, 0, 1), at(0.105, 0.88, -0.05, 0.92), at(0.15, 0.73, -0.09, 0.62), at(0.25, 0.55, -0.075, 0.34)], (r, i) => (r === 0 ? { color: C.grain } : wood(40)(r, i)));
  });

  const upper = frame(ELBOW, SHOULDER);
  add("arm", (mesh) => {
    ball(mesh, SHOULDER, 0.12, SILVER, 10, 6, upper.y);
    rivet(mesh, along(SHOULDER, [0.84, 0.5, 0.18], 0.112), [0.85, 0.5, 0.18], 0.032, { color: C.bright }, 6);
    limb(mesh, upper, [[0.33, 0, 0, 0.083, 0.089], [0.46, 0, 0, 0.09, 0.096], [0.505, 0, 0, 0.075, 0.08]], SILVER, { low: -0.07, rim: RIM });
    limb(mesh, upper, [[0.045, 0, 0, 0.074, 0.079], [0.12, 0, 0, 0.077, 0.085]], SILVER, { high: 0.05, rim: RIM });
    turned(mesh, ELBOW, upper.x, [[-0.085, 0.04], [-0.068, 0.068], [-0.03, 0.074], [-0.026, 0.056], [0.026, 0.056], [0.03, 0.074], [0.068, 0.068], [0.085, 0.04]], (r) => ({ color: r === 3 ? C.iron : C.silver }), 9);
    rivet(mesh, along(ELBOW, upper.x, 0.085), upper.x, 0.026, { color: C.bright }, 6);
  }, metal(51));
  const bough: Row[] = [[0.05, 0, 0, 0.058, 0.062], [0.12, 0, 0, 0.066, 0.075], [0.45, 0, 0, 0.075, 0.08], [0.5, 0, 0, 0.066, 0.07]];
  add("arm", (mesh) => {
    limb(mesh, upper, bough, wood(52), { ends: "none" });
    grain(mesh, upper, bough, [[0, 0.13, 0.36, 0.008], [1, 0.1, 0.3, 0.007], [7, 0.14, 0.38, 0.007], [2, 0.12, 0.36, 0.008], [5, 0.12, 0.36, 0.009]], cut);
  });
  const lower = frame(WRIST, ELBOW);
  const rod: Row[] = [[0.03, 0, 0, 0.05, 0.052], [0.2, 0, 0, 0.055, 0.06], [0.42, 0, 0, 0.064, 0.068], [0.52, 0, 0, 0.055, 0.058]];
  add("fore", (mesh) => {
    limb(mesh, lower, rod, wood(56), { ends: "none" });
    grain(mesh, lower, rod, [[0, 0.18, 0.36, 0.007], [1, 0.16, 0.34, 0.006], [7, 0.16, 0.38, 0.006], [3, 0.16, 0.36, 0.007]], cut);
  });
  const [guard, cuff]: [Row[], Row[]] = [[[0.29, 0, 0, 0.074, 0.078], [0.42, 0, 0, 0.09, 0.094], [0.55, 0.008, 0, 0.1, 0.098]], [[0.02, 0, 0, 0.066, 0.066], [0.09, 0, 0, 0.066, 0.068], [0.22, 0, 0, 0.066, 0.07]]];
  add("fore", (mesh) => {
    limb(mesh, lower, guard, SILVER, { low: 0.09, high: 0.05, ends: "last", rim: RIM });
    limb(mesh, lower, cuff, SILVER, { high: 0.1, ends: "first", rim: RIM });
    grain(mesh, lower, guard, [[0, 0.4, 0.52, 0.008], [6, 0.36, 0.5, 0.008]], crack);
    rivet(mesh, put(lower, [0, 0.47, 0.098]), lower.z, 0.013);
  }, metal(57));

  const china = (mesh: PaintMesh): PaintMesh => soften(tone(mesh, (p, c) => (c === C.crack ? c : glazed(p, c))), 65);
  /** Darker at its joints, so that each member is seen by itself. */
  const jointed = (f: Frame, long: number) => (mesh: PaintMesh): PaintMesh => soften(tone(mesh, (p, c): Rgb => {
    const y = (p[0] - f.o[0]) * f.y[0] + (p[1] - f.o[1]) * f.y[1] + (p[2] - f.o[2]) * f.y[2];
    return blend(glazed(p, c), C.hollow, y > long - 0.012 || y < 0.008 ? 0.55 : 0);
  }), 65);
  const palm: Row[] = [[-0.232, -0.002, 0, 0.026, 0.086], [-0.205, 0, 0, 0.038, 0.092], [-0.11, 0, 0.002, 0.042, 0.084], [-0.05, 0, 0, 0.042, 0.062], [-0.03, 0, 0, 0.036, 0.046]];
  add("hand", (mesh) => ball(mesh, WRIST, 0.048, { color: C.iron }, 8, 5), (mesh) => soften(mesh, 80));
  add("hand", (mesh) => limb(mesh, HAND, palm, CHINA), china);
  // Cracks across its back.
  add("hand", (mesh) => grain(mesh, HAND, palm, [[2, -0.19, -0.07, 0.006], [1, -0.17, -0.09, 0.005], [3, -0.2, -0.12, 0.005], [6, -0.18, -0.08, 0.006]], crack));

  /** Three members, each bent a little further towards the palm; a claw of ember at the end. */
  const finger = (bones: readonly [string, string, string], base: Vec3, way: Vec3, long: readonly number[], thick: number): void => {
    let from = base;
    long.forEach((piece, k) => {
      const bend = Math.atan2(-way[0], -way[1]) + BENT[k]!;
      const flat = Math.hypot(way[0], way[1]);
      const to: Vec3 = along(from, [-Math.sin(bend) * flat, -Math.cos(bend) * flat, way[2]], piece / Math.hypot(...way));
      const f = frame(put(HAND, to), put(HAND, from), HAND.z);
      const [a, b] = [thick * (1.04 - k * 0.1), thick * (0.84 - k * 0.1)];
      const tip = k === 2;
      add(bones[k]!, (mesh) => limb(mesh, f, [[tip ? piece * 0.42 : 0.003, 0, 0, b, b], [piece * 0.7, 0, 0, a * 0.96, a * 0.96], [piece - 0.003, 0, 0, a, a]], CHINA, { sides: 5, ends: tip ? "none" : "first" }), jointed(f, piece));
      if (tip) add(bones[k]!, (mesh) => limb(mesh, f, [[-0.008, 0, 0, b * 0.3, b * 0.3], [piece * 0.42, 0, 0, b, b]], { color: C.ember }, { sides: 5, ends: "first" }), (mesh) => soften(mesh, 80), "threat");
      from = to;
    });
  };
  FINGERS.forEach(({ z, long }, i) => {
    const [a, b] = i < 2 ? ["finger0", "finger1"] : ["finger2", "finger3"];
    finger([a!, b!, b!], [0, -KNUCKLES, z], [0, -1, z * 1.4], long, 0.022);
  });
  finger(["finger4", "finger4", "finger4"], THUMB.base, [-0.15, -0.9, 0.22], THUMB.long, 0.025);
  return parts;
}
