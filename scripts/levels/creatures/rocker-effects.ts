import { Matrix4, Quaternion, Vector3 } from "three";
import { ROCKER, rocker } from "../../../src/levels/foes/rocker";
import { hex, PaintMesh, type Vec3 } from "../../../src/ui/campaign/town/mesh";
import { lerp, smooth } from "../../arena/creatures/rig";
import { hookShape, pipe } from "./rocker-shape";
import { lane, mix, type Timing, TURN, voiced } from "./terror-kit";

/** What is heard of the Cradle-Spider, and its hook on a line of hair. */

export const timing: Timing = { tune: rocker.tune, gait: "skitter", strike: "cast", gather: 0.45, hits: ROCKER.casts, broken: ROCKER.flipped, round: 0.36 };

/** The hook as it flies, along +z with its crook about the middle: glowing while it hurts, bare steel when it is drawn back. */
function flying(hurts: boolean): PaintMesh {
  const [mesh, head] = [new PaintMesh(), new PaintMesh()];
  const paint = mesh.vertex.bind(mesh);
  head.vertex = (at, normal, look) => paint(at, normal, hurts ? { ...look, glow: 1.3 } : { ...look, color: hex("#6f6a74") });
  hookShape(mesh, head, [0, 0.03, -0.5]);
  return mesh;
}
/** A metre of the line: two strands of hair twisted about one another, and a thin one that has come loose. Its ends fit on one another. */
const [PIECES, PIECE] = [16, 0.45];
function strand(): PaintMesh {
  const mesh = new PaintMesh();
  const [dark, light] = [hex("#6d543c"), hex("#c9a883")];
  for (const [turn, far, r] of [[0, 0.01, 0.01], [0.5, 0.01, 0.01], [0.25, 0.026, 0.003]] as const) {
    const line = Array.from({ length: 9 }, (_, i): Vec3 => { const a = (i / 8 + turn) * TURN; return [Math.cos(a) * far, Math.sin(a) * far, i / 8]; });
    pipe(mesh, line, line.map(() => r), (_, n) => mix(dark, light, Math.max(0, 0.35 + 0.65 * n[1])), 4);
  }
  return mesh;
}
const [FORTH, spun, about, full] = [new Vector3(0, 0, 1), new Quaternion(), new Quaternion(), new Vector3()];
/** Laid from a place along `way`, rolled about it, and `long` times as long. */
const laid = (at: Vec3, way: Vector3, roll: number, long = 1): Matrix4 =>
  new Matrix4().compose(new Vector3(...at), spun.setFromUnitVectors(FORTH, way).multiply(about.setFromAxisAngle(FORTH, roll)), full.set(1, 1, long));

export const effects = voiced({
  who: "rocker", timing,
  cues: {
    skitter: [[0.03, "clock-tick", 0.4, 1.45], [0.12, "clock-tick", 0.32, 1.6], [0.21, "clock-tick", 0.4, 1.4], [0.3, "clock-tick", 0.32, 1.55]], idle: [[0.4, "boss-creak", 0.2, 1.7], [1.9, "teeth-chatter", 0.18, 1.6]],
    rise: [[0, "rise", 0.7, 1.1], [0.5, "clock-tick", 0.6, 1.3], [0.62, "clock-tick", 0.6, 1.5]], windup: [[0, "teeth-chatter", 1, 1.55], [0.12, "boss-creak", 0.5, 1.6], [0.46, "blanket-cast", 0.6, 1.4]],
    cast: [[0.02, "slash", 1, 1.35], [0.08, "boss-strings", 0.6, 1.5]], broken: [[0.3, "boss-creak", 0.8, 1.2], [0.88, "boss-creak", 0.7, 1.3], [1.46, "boss-creak", 0.6, 1.25], [2.1, "clock-tick", 0.6, 1.3], [2.25, "clock-tick", 0.6, 1.4]],
  },
  breaks: [[0, "teeth-chatter", 1, 1.2], [0, "stone", 0.8, 1.2], [0.0, "boss-snap", 0.8, 1.3]],
  draws: [ROCKER.hook],
  // The hook flies on for as long as this, but he is hardly ever farther off than its ring.
  warns: (quick, foe, done) => lane(quick, foe, ROCKER.speed * 0.8, 0.3, done),
  more: (kit) => {
    const [hot, cold, hair] = [kit.thing(flying(true), 4), kit.thing(flying(false), 4), kit.thing(strand(), 4 * PIECES)];
    /** The line runs back after its hook is gone, from where that ended. */
    const lines = new Map<number, { by: number; end: Vec3; t: number; along: Vector3 }>();
    return {
      show({ w, k, dt, hero, clock }) {
        for (const thing of [hot, cold, hair]) thing.clear();
        for (const line of lines.values()) line.t += dt;
        for (const { id, by, kind, x, y, z, was, vx, vy, vz } of w.bolts) {
          if (kind !== ROCKER.hook) continue;
          const end: Vec3 = [lerp(was.x, x, k), lerp(was.y, y, k), lerp(was.z, z, k)];
          lines.set(id, { by, end, t: 0, along: new Vector3(vx, vy, vz).normalize() });
          hot.put(laid(end, lines.get(id)!.along, clock * 9));
        }
        for (const [id, line] of lines) {
          const foe = w.foes.find((one) => one.id === line.by);
          const back = smooth(0.05, 0.32, line.t);
          if (!foe || back >= 1) {
            lines.delete(id);
            continue;
          }
          // Whom it has caught hangs on it while he is pulled.
          if (line.t > 0 && Math.hypot(line.end[0] - hero.x, line.end[2] - hero.z) < 1.3) line.end = [hero.x, hero.y + 1, hero.z];
          const from: Vec3 = [lerp(foe.was.x, foe.x, k) + Math.sin(foe.heading) * 0.36, foe.y + 1.02, lerp(foe.was.z, foe.z, k) + Math.cos(foe.heading) * 0.36];
          const to = mix(line.end, from, back);
          // On its way back it can hurt nobody, and so it has gone cold.
          if (line.t > 0) cold.put(laid(to, line.along, 0));
          // Waves run along it from the throw, and it goes slack as it is drawn in.
          const wide = 0.07 * Math.min(1, Math.hypot(to[0] - from[0], to[2] - from[2]) / 2) * (1 - back);
          // It is twisted as tightly when it is short as when it is long.
          const count = Math.min(PIECES, Math.max(3, Math.round(Math.hypot(to[0] - from[0], to[2] - from[2]) / PIECE)));
          const point = (i: number): Vec3 => {
            const s = i / count;
            const loose = Math.sin(s * Math.PI);
            const [x, y, z] = mix(from, mix(to, [to[0] - line.along.x * 0.42, to[1] - line.along.y * 0.42, to[2] - line.along.z * 0.42], line.t > 0 ? 0 : 1), s);
            const across = wide * loose * Math.cos(s * 11 - clock * 31);
            return [x + line.along.z * across, y + loose * (wide * Math.sin(s * 13 - clock * 34) - 0.34 * back * (1 - back) * 3), z - line.along.x * across];
          };
          for (let i = 0; i < count; i++) {
            const [a, b] = [point(i), point(i + 1)];
            const way = new Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
            const long = way.length();
            if (long > 1e-3) hair.put(laid(a, way.divideScalar(long), 0, long));
          }
        }
        for (const thing of [hot, cold, hair]) thing.show();
      },
    };
  },
});
