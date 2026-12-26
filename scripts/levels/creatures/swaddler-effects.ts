import { Euler, Matrix4, Quaternion, Vector3 } from "three";
import { SWADDLER } from "../../../src/levels/foes/swaddler";
import { ahead } from "../../../src/levels/world";
import { blend, hex, norm, PaintMesh, type Rgb, type Vec3 } from "../../../src/ui/campaign/town/mesh";
import { smooth } from "../../arena/creatures/rig";
import type { Thing } from "../things";
import { timing } from "./swaddler-rig";
import { dice } from "./swaddler-wood";
import { cone, paint, TURN, voiced } from "./terror-kit";

/** What the Attic-Swaddler leaves in the air: the dust of its moths, which hangs and sinks, and the smoke of a bundle that smoulders. */

/** A skin round a line: `at` says where its middle is, how wide it is there and what colour, `k` 0 to 1 along it. */
function skin(rows: number, sides: number, at: (k: number, a: number) => { middle: Vec3; wide: number; flat: number; color: Rgb }): PaintMesh {
  const mesh = new PaintMesh();
  const id = mesh.freshId();
  const corner = (r: number, s: number): void => {
    const a = ((s % sides) / sides) * TURN;
    const { middle, wide, flat, color } = at(r / rows, a);
    const off: Vec3 = [Math.sin(a) * wide, 0.55 * wide * Math.cos(a + 1), Math.cos(a) * wide * flat];
    mesh.vertex([middle[0] + off[0], middle[1] + off[1], middle[2] + off[2]], norm([off[0], off[1] + 1e-4, off[2]]), { ...paint("#000000"), id, color });
  };
  for (let r = 0; r < rows; r++) for (let s = 0; s < sides; s++) for (const [row, side] of [[r, s], [r, s + 1], [r + 1, s], [r, s + 1], [r + 1, s + 1], [r + 1, s]] as const) corner(row, side);
  return mesh;
}
const [SOOT, HAZE, CREST] = [hex("#565363"), hex("#7d7a8a"), hex("#aba8b4")];
/** A curl of smoke, one metre high. */
const wisp = (): PaintMesh => skin(12, 5, (k, a) => {
  const [turn, out] = [k * 6, 0.03 + 0.24 * k ** 1.4];
  const lit = 0.5 + 0.5 * Math.sin(a + k * 5);
  return { middle: [Math.sin(turn) * out, k - 0.4 * Math.max(0, k - 0.74), Math.cos(turn) * out - 0.03], wide: 0.055 * Math.sin(Math.PI * k ** 0.7) ** 0.8, flat: 0.6, color: blend(blend(SOOT, HAZE, lit), CREST, k * 0.6 * lit) };
});
const [FUR, FUR_LIGHT] = [hex("#6f675f"), hex("#a79d8f")];
/** A drift of dust, a metre long: a cloud with three humps, flat underneath, that thins out at both ends. */
const veil = (): PaintMesh => skin(10, 6, (k, a) => ({
  middle: [(k - 0.5) * 1, 0.07 * Math.sin(k * 5), 0.1 * Math.sin(k * 4.4)], wide: 0.17 * Math.sin(Math.PI * k) ** 0.6 * (0.8 + 0.28 * Math.sin(k * 18 - 1)), flat: 0.9, color: blend(FUR, FUR_LIGHT, 0.5 + 0.5 * Math.cos(a - 5.3)),
}));
/** One scale of a wing. */
const scale = (): PaintMesh => skin(2, 4, (k, a) => ({ middle: [0, k - 0.5, 0], wide: 0.4 * Math.sin(Math.PI * k), flat: 0.25, color: a < 2 ? FUR_LIGHT : FUR }));

const [place, spin, size, at] = [new Matrix4(), new Quaternion(), new Vector3(), new Vector3()];
const put = (thing: Thing, x: number, y: number, z: number, turn: Vec3, big: Vec3): void => thing.put(place.compose(at.set(x, y, z), spin.setFromEuler(new Euler(...turn, "YXZ")), size.set(...big)));

export const effects = voiced({
  who: "swaddler", timing,
  cues: {
    walk: [[0.01, "step", 0.55, 0.6], [0.13, "boss-creak", 0.3, 1.1], [0.26, "stone", 0.35, 1.4]], idle: [[0.95, "clock-tick", 0.3, 0.7], [1.1, "clock-tick", 0.3, 0.75], [1.25, "clock-tick", 0.3, 0.7], [1.75, "boss-creak", 0.35, 1.6]],
    rise: [[0, "rise", 0.9, 0.7], [0.2, "clock-tick", 0.6, 0.6], [0.8, "boss-creak", 0.8, 0.7]],
    windup: [[0.03, "boss-creak", 0.9, 0.65], [0.27, "stone", 0.5, 1.2], [0.38, "stone", 0.5, 1.1], [0.5, "stone", 0.55, 1.2], [0.62, "boss-strings", 0.7, 0.6]],
    swing: [[0, "slash", 1.1, 0.55], [0.15, "pursuer-slam", 0.9, 1], [0.17, "blanket-end", 0.9, 0.7]], rest: [[0.12, "boss-creak", 0.5, 0.9], [0.6, "boss-creak", 0.4, 1], [0.92, "stone", 0.35, 1.3], [1.2, "boss-creak", 0.3, 1.1]],
    broken: [[0.28, "boss-slump", 0.9, 1.1], [0.62, "collapse-burst", 0.6, 1.4], [0.74, "stone", 0.9, 0.8], [2.0, "boss-creak", 0.9, 0.7], [2.45, "boss-strings", 0.6, 0.7]],
    death: [[0.1, "boss-snap", 0.8, 1], [0.38, "boss-slump", 0.8, 1.1], [0.6, "collapse-burst", 0.6, 1.2]],
  },
  breaks: [[0, "boss-snap", 1.1, 0.8], [0, "fizzle", 0.9, 0.8]],
  draws: [SWADDLER.dust.kind],
  warns: (quick, foe, done) => cone(quick, foe, SWADDLER.reach, SWADDLER.half, done),
  more: (kit) => {
    const [smoke, dust, scales] = [kit.thing(wisp(), 40), kit.thing(veil(), 60), kit.thing(scale(), 90)];
    return {
      show({ w, clock }) {
        for (const thing of [smoke, dust, scales]) thing.clear();
        for (const zone of w.zones) {
          if (zone.kind !== SWADDLER.dust.kind) continue;
          // It hangs in the air, sinks, and does no harm.
          const end = zone.warn + zone.lasts;
          const there = smooth(0, 0.35, zone.t) * smooth(end, end - 1, zone.t);
          if (there < 0.02) continue;
          const [r, sunk] = [zone.r ?? 1.1, smooth(0.3, end, zone.t)];
          for (let i = 0; i < 11; i++) {
            const a = i * 2.4 + clock * 0.22 * (i % 2 ? 1 : -1);
            const far = r * Math.sqrt((i + 0.5) / 11) * 0.86 * smooth(-0.1, 0.4, zone.t);
            const high = 0.25 + ((i * 0.37) % 1) * 1.15 * (1 - 0.6 * sunk) + 0.05 * Math.sin(clock * 1.3 + i);
            const long = (0.45 + 0.35 * dice(i, 2)) * (0.5 + 0.5 * there);
            put(dust, zone.x + Math.sin(a) * far, zone.y + high, zone.z + Math.cos(a) * far, [0.15 * Math.sin(clock + i), a + 1.57, 0.2 * Math.sin(clock * 0.8 + i * 2)], [long, there * (0.5 + 0.6 * dice(i, 3)), there * 0.8]);
          }
          for (let i = 0; i < 18; i++) {
            const a = i * 1.7 - clock * 0.5 * (i % 2 ? 1 : -1);
            const far = r * Math.sqrt(dice(i, 4));
            const big = 0.075 * there * (0.6 + dice(i, 6));
            put(scales, zone.x + Math.sin(a) * far, zone.y + 0.12 + dice(i, 5) * 1.5 * (1 - 0.75 * sunk) + 0.06 * Math.sin(clock * 2 + i), zone.z + Math.cos(a) * far, [clock * 1.4 + i, i, clock + i * 2], [big, big * 1.3, big]);
          }
        }
        for (const foe of w.foes) {
          const down: number | null = foe.who === "swaddler" ? foe.own.down : null;
          if (down === null || down > 2.6) continue;
          const thick = smooth(0.15, 0.5, down) * smooth(2.6, 2, down);
          for (let i = 0; i < 6; i++) {
            const run = down * 0.55 + dice(i, 7);
            const k = run - Math.floor(run);
            const from = ahead(foe, SWADDLER.bundle.ahead + 0.12 * Math.sin(i * 2), 0.9 * (dice(i, 8) - 0.5) - 0.05, 0.36 + k * 0.75);
            const wide = Math.sin(Math.PI * Math.min(1, k * 1.08)) * thick;
            put(smoke, from.x, from.y, from.z, [0, i * 2 + down * 1.6, 0.12 * Math.sin(i)], [wide * (0.6 + 0.8 * k), 0.35 + 0.65 * k, wide * (0.6 + 0.8 * k)]);
          }
        }
        for (const thing of [smoke, dust, scales]) thing.show();
      },
    };
  },
});
