import { OPEN_WAGON, TANKS } from "../../../src/levels/places/train-line";
import { FINE_STROKES, type Vec3 } from "../../../src/ui/campaign/town/mesh";
import { type Brush, deco, INK, look } from "./train-brush";
import { CAR, gangway, plankFloor, SIDES, underframe } from "./train-cars";
import { suitcase, trunk } from "./train-furniture";

/** The open wagon: nothing on it but boards, worn lanes and what somebody lashed down along its edges. */
export function openWagon(b: Brush): void {
  const [z0, z1] = OPEN_WAGON;
  const [zc, long] = [(z0 + z1) / 2, z1 - z0];
  plankFloor(b, z0, z1, CAR.in, INK.planks, INK.planksDeep);
  // Three lanes in worn paint, as wide as the arms that sweep them: he has seen them on the roofs.
  const worn = look("#b3a38e", 0, { map: FINE_STROKES });
  for (const x of [-1.3, 1.3]) for (let i = 0; i < 15; i++) b.box(x + 0.02 * Math.sin(i * 3), 0.002, z0 + 0.9 + i * 1.45, 0.08, 0.008, 0.6 + 0.25 * Math.abs(Math.sin(i * 1.9)), worn, "b");
  for (const x of [-2.6, 0, 2.6]) for (let i = 0; i < 4; i++) for (const s of SIDES) b.in({ x: x + s * 0.2, y: 0.003, z: z0 + 3 + i * 5.2, turn: s * -0.7 }).box(0, 0, 0, 0.62, 0.008, 0.07, worn, "b");
  for (const s of SIDES) {
    b.box(s * 4.1, CAR.sill, zc, 0.22, 0.46, long, INK.bodyDeep);
    b.box(s * 4.1, 0.13, zc, 0.3, 0.06, long, INK.edge);
    const f = b.in({ x: s * 4.22, y: -0.1, z: zc, turn: (s * Math.PI) / 2 });
    for (let i = 0; i < 6; i++) deco(f.in({ x: -long / 2 + ((i + 0.5) * long) / 6 }), 3, 0.32, INK.giltDark, i % 2 ? 1 : 2, 0.035);
    // Stakes, as high as his belt, with a rope from one to the next that nobody has drawn tight.
    for (let i = 0; i <= 8; i++) {
      const z = z0 + 0.3 + (i * (long - 0.6)) / 8;
      b.slab(s * 4.1, 0.16, z, 0.13, 0.74, 0.16, 0.03, INK.wood, INK.woodLight);
      b.box(s * 4.1, 0.84, z, 0.17, 0.05, 0.2, INK.iron);
      if (i < 8) b.wire(Array.from({ length: 7 }, (_, k): Vec3 => [s * 4.1, 0.8 - 0.2 * Math.sin((k / 6) * Math.PI), z + (k * (long - 0.6)) / 48]), 0.028, INK.curtainLight, 5);
    }
    for (let i = 0; i < 4; i++) b.wire([[s * 3.9, 0.02, z0 + 2 + i * 5.6], [s * 3.8, 0.1, z0 + 2 + i * 5.6], [s * 3.7, 0.02, z0 + 2 + i * 5.6]], 0.025, INK.steel, 5);
  }
  // Outside the rope hangs what fell from other trains; it does not stand in his way.
  for (const [s, z, kind] of [[1, z0 + 4.4, 0], [-1, z0 + 9, 1], [1, z0 + 15.2, 2]] as const) {
    const f = b.in({ x: s * 4.42, z, turn: Math.PI / 2 });
    if (kind === 2) trunk(f.in({ y: -0.42 }), 0.9, 0.46, 0.3, 1);
    else suitcase(f.in({ y: -0.3, roll: 0.12 }), 0.66, 0.44, 0.2, kind + 1);
  }
  gangway(b, z1, TANKS.top[0] + 0.1, 1.4, 0.004);
  underframe(b, z0, z1);
}
