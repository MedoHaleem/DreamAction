import { VALVE } from "../../../src/levels/foes/stoker";
import type { PaintMesh, Vec3 } from "../../../src/ui/campaign/town/mesh";
import { beam, hull, iron, plain, plus, rim, rings, rivet, tube } from "./stoker-forge";

/** The Side Draft Valves on the flanks of the boiler, in front of its arms: amber glass in a cage of iron, each on a bone of its own, so that it goes when it is shot off. */

const { turn, up } = VALVE;
/** Away from the boiler on its left side, and to the side of that. */
const OUT: Vec3 = [Math.sin(turn), 0, Math.cos(turn)];
const ASIDE: Vec3 = [Math.cos(turn), 0, -Math.sin(turn)];
const at = (out: number, aside = 0, high = 0): Vec3 => plus(plus([0, up + high, 0], OUT, out), ASIDE, aside);

export const VALVE_JOINT: Vec3 = at(0.74);

/** What stays on the boiler: a pipe torn off short, black inside. */
export function stump(mesh: PaintMesh): void {
  hull(mesh, [...rings(at(0.68), at(0.8), [{ k: 0, w: 0.15 }, { k: 0.8, w: 0.14 }, { k: 1, w: 0.12 }], { sides: 9, hint: [0, 1, 0] }), ...rings(at(0.8), at(0.76), [{ k: 0, w: 0.09 }], { sides: 9, hint: [0, 1, 0] })], iron({ light: -0.12, rust: 0.7, seed: 61 }), "none");
  hull(mesh, rings(at(0.775), at(0.76), [{ k: 0, w: 0.1 }], { sides: 9, hint: [0, 1, 0] }), plain("#08080a"), "last");
}

/** The valve itself: its neck, the glass, and three bars and a wheel over that. */
export function sideDraft(mesh: PaintMesh, glass: PaintMesh): void {
  const round = { sides: 12, hint: [0, 1, 0] as Vec3 };
  tube(mesh, at(0.74), at(0.9), [{ k: 0, w: 0.165 }, { k: 0.45, w: 0.165 }, { k: 0.5, w: 0.215 }, { k: 1, w: 0.215 }], iron({ light: 0.04, rust: 0.4, seed: 62 }), { ...round, ends: "none" });
  hull(mesh, rings(at(0.9), at(0.901), [{ k: 0, w: 0.215 }, { k: 1, w: 0.165 }], round), rim(63), "none");
  hull(glass, rings(at(0.89), at(1.0), [{ k: 0, w: 0.168 }, { k: 0.45, w: 0.15 }, { k: 0.85, w: 0.09 }, { k: 1, w: 0.03 }], round), plain("#ffb02e"), "last");
  for (let i = 0; i < 3; i++) {
    const a = Math.PI / 2 + (i / 3) * Math.PI * 2;
    const [x, y] = [Math.cos(a), Math.sin(a)];
    beam(mesh, at(0.89, x * 0.19, y * 0.19), at(1.0, x * 0.1, y * 0.1), 0.017, 0.017, rim(64 + i), OUT);
    beam(mesh, at(1.0, x * 0.1, y * 0.1), at(1.03, 0, 0), 0.017, 0.017, rim(67 + i), [0, 1, 0]);
    rivet(mesh, at(0.902, Math.cos(a + 1) * 0.19, Math.sin(a + 1) * 0.19), OUT, 0.02);
  }
}
