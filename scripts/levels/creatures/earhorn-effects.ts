import { Euler, Matrix4, Quaternion, Vector3 } from "three";
import { EARHORN, earhorn } from "../../../src/levels/foes/earhorn";
import { PaintMesh, scale, type Vec3 } from "../../../src/ui/campaign/town/mesh";
import { lerp, smooth } from "../../arena/creatures/rig";
import { TAPS } from "./earhorn-acts";
import { luck, timing, TIP } from "./earhorn-rig";
import { lane, T, TURN, tube, voiced } from "./terror-kit";

/** The Eavesdropper, apart from its body: its song as rings one can see, its own cry when it comes back, the hiss of the wax, and its sounds. */

/** One note, a metre in radius: the ring that hurts, swelling and thinning as a string does, and two echoes drawn along behind it. */
function note(): PaintMesh {
  const mesh = new PaintMesh();
  for (const [r, z, thick, glow, waves] of [[1, 0, 0.062, 1.7, 0], [0.8, -0.42, 0.034, 1.1, 0.035], [0.58, -0.8, 0.02, 0.7, 0.05]] as const) {
    const n = waves ? 60 : 36, at = (i: number): number => (i / n) * TURN;
    const line = Array.from({ length: n + 1 }, (_, i): Vec3 => { const a = at(i), out = r * (1 + waves * Math.sin(a * 6)); return [Math.sin(a) * out, Math.cos(a) * out, z + waves * 1.6 * Math.cos(a * 6)]; });
    tube(mesh, line, line.map((_, i) => thick * (0.72 + 0.4 * Math.sin(at(i) * 4 + r * 3))), { ...T.ember, glow }, 5);
  }
  return mesh;
}
/** A wave over the floor, a metre in radius and one high: it trembles like a plucked string laid in a ring, and nowhere is it cut off. */
function wave(): PaintMesh {
  const mesh = new PaintMesh(), n = 108;
  const line = Array.from({ length: n + 1 }, (_, i): Vec3 => {
    const a = (i / n) * TURN, y = 0.5 + 0.34 * Math.sin(a * 11) * (0.6 + 0.4 * Math.sin(a * 3)) + 0.14 * Math.sin(a * 5 + 2);
    return [Math.sin(a), y, Math.cos(a)];
  });
  tube(mesh, line, line.map((_, i) => 0.0085 + 0.0045 * Math.sin((i / n) * TURN * 7)), { ...T.linenLight, glow: 0.9 }, 5);
  return mesh;
}
/** A soft ring, a metre in radius, thicker on one side, as a smoker blows them: steam off the hot wax, or the floor where the cane struck. It lies flat. */
function ring(): PaintMesh {
  const mesh = new PaintMesh(), n = 20;
  const line = Array.from({ length: n + 1 }, (_, i): Vec3 => { const a = (i / n) * TURN, r = 1 + 0.07 * Math.sin(a * 3); return [Math.sin(a) * r, 0.12 * Math.sin(a * 2), Math.cos(a) * r]; });
  tube(mesh, line, line.map((_, i) => 0.2 + 0.09 * Math.sin((i / n) * TURN)), { ...T.linenLight, color: scale(T.linenLight.color, 0.8), glow: 0.15 }, 6);
  return mesh;
}
const PUFFS = 4;

export const effects = voiced({
  who: "earhorn", timing,
  cues: {
    walk: [[0.02, "step", 0.35, 0.75], [0.24, "clock-tick", 0.45, 0.55]], idle: [[0.2, "sight-in", 0.12, 1.5], [1.5, "boss-creak", 0.15, 2.2]],
    rise: [[0, "rise", 0.7, 1], [0.28, "clock-tick", 0.9, 0.5], [0.75, "boss-creak", 0.5, 1.5]],
    windup: [...TAPS.flatMap((at) => [[at, "clock-tick", 1.1, 0.55], [at, "stone", 0.45, 1.5]] as const), [0.5, "sight-in", 0.7, 0.9], [0.6, "phone-ring", 0.25, 0.6]],
    play: EARHORN.plays.map((at, i) => [at, "phone-blast", 0.85, 1.25 - 0.12 * i] as const), rest: [[0.12, "fizzle", 0.6, 1.3], [0.55, "clock-tick", 0.4, 1.4]],
    broken: [[0.3, "teeth-chatter", 0.4, 1.6], [0.95, "teeth-chatter", 0.4, 1.4], [1.7, "fizzle", 0.5, 0.9]], death: [[0.35, "mirror-bounce", 0.5, 0.6], [0.55, "clock-tick", 0.8, 0.5]],
  },
  breaks: [[0, "meet-scream", 0.35, 1.5], [0, "phone-blast", 1.1, 0.7]],
  draws: [EARHORN.ring],
  warns: (quick, foe, done) => lane(quick, foe, earhorn.tune.near, 0.42, done),
  more: ({ thing }) => {
    const [notes, waves, rings] = [thing(note(), 24), thing(wave(), 30), thing(ring(), 6 * PUFFS + 12)];
    const [place, turn, at, size] = [new Matrix4(), new Quaternion(), new Vector3(), new Vector3()];
    const set = (x: number, y: number, z: number, [a, b, c]: Vec3, [w, h, d]: Vec3): Matrix4 => place.compose(at.set(x, y, z), turn.setFromEuler(new Euler(a, b, c, "YXZ")), size.set(w, h, d));
    return {
      show({ w, k }) {
        notes.clear();
        waves.clear();
        rings.clear();
        for (const bolt of w.bolts) if (bolt.kind === EARHORN.ring) {
          const { was } = bolt;
          // As wide as it hurts, and it hums: the echoes spread out behind it as it gets on its way.
          const r = bolt.r * smooth(-0.12, 0.16, bolt.t) * (1 + 0.05 * Math.sin(bolt.t * 44));
          notes.put(set(lerp(was.x, bolt.x, k), lerp(was.y, bolt.y, k), lerp(was.z, bolt.z, k), [-Math.atan2(bolt.vy, Math.hypot(bolt.vx, bolt.vz)), Math.atan2(bolt.vx, bolt.vz), bolt.t * 3], [r, r, bolt.r * (0.3 + 1.2 * smooth(0, 0.35, bolt.t))]));
        }
        for (const foe of w.foes) {
          if (foe.who !== "earhorn") continue;
          const { act, t } = earhorn.doing(foe, w);
          if (t === null) continue;
          const [sin, cos] = [Math.sin(foe.heading), Math.cos(foe.heading)];
          const spot = (x: number, z: number): [number, number] => [foe.x + x * cos + z * sin, foe.z - x * sin + z * cos];
          // Where its cane strikes, the floor rings.
          if (act === "windup") for (const tap of TAPS) {
            const since = (t - tap) / 0.36, [x, z] = spot(TIP[0], TIP[2]);
            if (since > 0 && since < 1) rings.put(set(x, foe.y + 0.02, z, [0, tap * 9, 0], [0.06 + 0.42 * since ** 0.6, 0.14 * (1 - since), 0.06 + 0.42 * since ** 0.6]));
          }
          // Its own cry comes back to it: how far that carries. It hurts its own kind and not him, and so it is not red.
          if (act === "broken") for (const [late, high] of [[0, 0.9], [0.07, 0.75], [0.14, 0.6], [0.24, 0.45]] as const) {
            const out = (t - late) / 0.5;
            if (out <= 0 || out >= 1) continue;
            const r = 0.3 + (EARHORN.feedback.r - 0.3) * (1 - (1 - out) ** 1.7);
            waves.put(set(foe.x, foe.y + 0.03, foe.z, [0, late * 13 + foe.id, 0], [r, high * smooth(0, 0.1, out) * (1 - out) ** 0.8, r]));
          }
          // The wax has run hot: steam goes up out of the horn as it winds back, and after it broke.
          const hot = act === "rest" ? t - 0.1 : act === "broken" ? t - 0.75 : -1;
          for (let i = 0; hot > 0 && i < PUFFS; i++) {
            const life = (hot - i * 0.24) / 0.8;
            if (life <= 0 || life >= 1) continue;
            // It leaves the mouth of the horn, goes up, widens and is gone.
            const [x, z] = spot(0.1 * (luck(i, 3) - 0.5) + 0.05 * Math.sin(life * 5 + i), 0.95 + 0.4 * life), wide = (0.05 + 0.13 * life) * smooth(0, 0.15, life) * smooth(1, 0.7, life);
            rings.put(set(x, foe.y + 1.4 + 1.0 * life ** 0.8, z, [0.5 * (1 - life) + 0.15 * Math.sin(i * 2), i * 2.4 + life * 2, 0.2 * Math.cos(i + life * 4)], [wide, wide * (1 - 0.5 * life), wide]));
          }
        }
        notes.show();
        waves.show();
        rings.show();
      },
    };
  },
});
