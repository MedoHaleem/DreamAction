import { Euler, Matrix4, Quaternion, Vector3 } from "three";
import { MOURNER, mourner } from "../../../src/levels/foes/mourner";
import { PaintMesh, type Vec3 } from "../../../src/ui/campaign/town/mesh";
import { smooth } from "../../arena/creatures/rig";
import { timing } from "./mourner-acts";
import { drip, odd } from "./mourner-cloth";
import { T, TURN, voiced } from "./terror-kit";

/** The Bell-Shroud, apart from the body: its toll made visible, the threads it sheds, and its sounds. */

/** One wave of the toll, a metre in radius: a thin ribbon leaning outwards, its crest trembling like the bronze. */
function wave(): PaintMesh {
  const mesh = new PaintMesh();
  const around = 120;
  // It shines of itself, for it is what hurts.
  const look = { ...T.ember, glow: 1.1 };
  const on = (i: number, r: number, y: number): Vec3 => [Math.sin((i / around) * TURN) * r, y, Math.cos((i / around) * TURN) * r];
  const up: Vec3 = [0, 1, 0];
  const crest = (i: number): number => { const a = (i / around) * TURN; return 0.42 + 0.26 * Math.sin(a * 17) + 0.18 * Math.sin(a * 29 + 1) + 0.14 * Math.sin(a * 7 + 2); };
  for (let i = 0; i < around; i++) {
    const [p, q] = [on(i, 1, 0), on(i + 1, 1, 0)];
    const [l, r] = [on(i, 1.006, crest(i)), on(i + 1, 1.006, crest(i + 1))];
    // Seen from within and from without.
    for (const [a, b, c] of [[p, q, l], [q, r, l]] as const) {
      mesh.tri(a, b, c, up, up, up, look);
      mesh.tri(c, b, a, up, up, up, look);
    }
  }
  return mesh;
}
/** A scrap of wet velvet, torn off. */
function scrap(): PaintMesh {
  const mesh = new PaintMesh();
  drip(mesh, [-0.045, 0.06, 0], [0.05, 0.075, 0.01], [0.012, -0.1, 0.03], 0.5, 3);
  return mesh;
}

/** How high a wave of the toll still stands, `k` 0 to 1 on its way out. */
const stands = (k: number): number => smooth(0, 0.12, k) * (1 - k) ** 0.7;
const WAVES = 3;
const SCRAPS = 14;

export const effects = voiced({
  who: "mourner", timing,
  cues: {
    drift: [[0.05, "clock-bell", 0.26, 0.5]], idle: [[0.6, "clock-bell", 0.14, 0.5]],
    rise: [[0, "blanket-cast", 0.8, 0.6], [0.9, "clock-bell", 0.5, 0.55]],
    windup: [[0.02, "blanket-end", 0.6, 0.6], [0.4, "boss-creak", 0.9, 1.4], [0.44, "teeth-chatter", 0.4, 0.8], [0.6, "blanket-cast", 0.9, 0.75]],
    dirge: [[0.08, "clock-bell", 1.1, 0.62], [0.1, "meet-toll", 0.7, 0.8], [0.12, "wave", 0.6, 0.8]], rest: [[0.15, "clock-bell", 0.45, 0.6], [0.7, "blanket-end", 0.6, 0.65]],
    broken: [[0.36, "clock-bell", 0.8, 0.85], [0.38, "stone", 1, 0.7], [0.7, "clock-tick", 0.6, 0.5], [1.2, "blanket-end", 0.6, 0.8], [1.85, "blanket-cast", 0.7, 0.7]],
  },
  breaks: [[0, "mirror-bounce", 1, 0.55], [0, "weak", 0.9, 0.8], [0.0, "blanket-end", 1, 0.8]],
  // It reaches all who see it, whichever way they stand to it.
  warns(quick, { x, y, z }, done) {
    const on: [number, number, number] = [x, y - MOURNER.hangs + 0.05, z];
    quick.hoop(on, MOURNER.reach, 0.05 + 0.05 * done, T.ember.color, 0.6 + done, 30);
    if (done > 0.05) quick.hoop(on, MOURNER.reach * done, 0.1, T.ember.color, 0.5 + 0.8 * done, 26);
  },
  more: ({ thing }) => {
    const [waves, scraps] = [thing(wave(), 4 * WAVES), thing(scrap(), 6 * SCRAPS)];
    const [place, turn, at, size] = [new Matrix4(), new Quaternion(), new Vector3(), new Vector3()];
    const fly = (x: number, y: number, z: number, big: number, a: number, b: number): void => void (big > 0.02 && scraps.put(place.compose(at.set(x, y, z), turn.setFromEuler(new Euler(a, b, 0.7 * Math.sin(a * 1.3))), size.setScalar(big))));
    return {
      show({ w, clock }) {
        waves.clear();
        scraps.clear();
        for (const foe of w.foes) {
          if (foe.who !== "mourner") continue;
          const { act, t } = mourner.doing(foe, w);
          if (t === null) continue;
          // The toll, seen: waves on their way out from the bell, breast-high and lower.
          for (let i = 0; act === timing.strike && i < WAVES; i++) {
            const k = (t - MOURNER.rings) / 0.3 - i * 0.15;
            if (k <= 0 || k >= 1) continue;
            const r = 0.4 + (MOURNER.reach - 0.4) * k;
            waves.put(place.compose(at.set(foe.x, foe.y + 0.75 - 0.2 * i, foe.z), turn.setFromEuler(new Euler(0, i * 1.3 + foe.id, 0)), size.set(r, (0.3 - 0.06 * i) * stands(k), r)));
          }
          // Where it falls in a heap, rags fly up from under it and sink again.
          const since = act === "broken" ? t - 0.36 : -1;
          for (let i = 0; since > 0 && since < 1.3 && i < SCRAPS; i++) {
            const [a, fast] = [i * 2.4 + foe.id, 0.9 + 1.1 * odd(i)];
            const far = 0.55 + fast * (1 - Math.exp(-2.2 * since)) * 0.55;
            const y = Math.max(0.03, 0.15 + (1.5 + 1.4 * odd(i + 9)) * since * Math.exp(-1.3 * since) - 0.75 * since * since);
            const still = y > 0.031 ? 1 : 0;
            fly(foe.x + Math.sin(a) * far, foe.y + y, foe.z + Math.cos(a) * far, (0.6 + 0.8 * odd(i + 4)) * smooth(1.3, 0.8, since), still * since * (4 + 3 * odd(i)), a + since * 2);
          }
          // Wherever it goes it loses a thread now and then.
          for (let i = 0; act !== "broken" && act !== "rise" && i < 3; i++) {
            const life = clock * 0.45 + i / 3 + foe.id * 0.37;
            const [k, one] = [life % 1, Math.floor(life) * 3 + i];
            const a = foe.heading + Math.PI + 2.4 * (odd(one) - 0.5);
            const far = 0.62 + 0.2 * Math.sin(k * 5 + one);
            fly(foe.x + Math.sin(a) * far, foe.y + 0.3 - 0.55 * k, foe.z + Math.cos(a) * far, 0.7 * smooth(0, 0.15, k) * smooth(1, 0.8, k), 1.1 * Math.sin(k * 9 + one), a + k * 3);
          }
        }
        waves.show();
        scraps.show();
      },
    };
  },
});
