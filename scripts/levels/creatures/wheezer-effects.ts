import { Matrix4, Quaternion, Vector3 } from "three";
import { FOES } from "../../../src/levels/foes";
import { WHEEZER, wheezer } from "../../../src/levels/foes/wheezer";
import { ahead } from "../../../src/levels/world";
import { blend, hex, norm, PaintMesh, type Rgb, type Vec3 } from "../../../src/ui/campaign/town/mesh";
import { createHerd } from "../../arena/creatures/herd";
import { type Moment, smooth } from "../../arena/creatures/rig";
import type { Kit, Thing } from "../things";
import { cone, mix, paint, T, TURN, voiced } from "./terror-kit";
import { BANGS, thrown, timing } from "./wheezer-acts";
import { rod } from "./wheezer-kit";

/** What goes in and out of the Mouth-Bellows: the air he borrows, the ash he coughs up, and the smoke of his bangs. */

/** Like a thing of the page, but without the dark line round it: air and smoke have no edge. */
function edgeless(kit: Kit, mesh: PaintMesh, most: number): Pick<Thing, "clear" | "put" | "show"> {
  const still: Moment = { act: "idle", t: 0, time: 0, seed: 0, way: 0, speed: { ahead: 0, left: 0 } };
  const herd = createHerd(kit.view, {
    name: "wheezer-air", height: 1, shadow: 0, bones: [{ name: "all", at: [0, 0, 0] }], parts: () => [{ bone: "all", mesh, thick: 0 }], acts: { idle: { seconds: 1, loops: true } },
    pose: () => {}, glow: () => ({ weak: 1, threat: 1, gone: 0 }),
  }, most);
  return { clear: herd.clear, put: (at) => herd.put(at, still), show: herd.show };
}

/** Smoke as a painter lays it, 1 m to its rim: many thin strokes that wind outwards round one middle, each of its own grey. */
function curl(dark: string, light: string): PaintMesh {
  const mesh = new PaintMesh();
  const [low, high] = [hex(dark), hex(light)];
  for (let n = 0; n < 9; n++) {
    const [far, from, long, tilt] = [0.2 + 0.092 * n, n * 2.4, 2.5 - 0.13 * n, 0.5 * Math.sin(n * 2.1)];
    const line = Array.from({ length: 7 }, (_, i): number[] => {
      const k = i / 6, a = from + k * long, r = far * (0.86 + 0.24 * k) + 0.03 * Math.sin(k * 7 + n);
      const thick = (0.062 + 0.02 * Math.sin(n * 1.7)) * Math.sin(Math.PI * k) ** 0.6 + 0.003;
      return [Math.cos(a) * r, Math.sin(a) * r * 0.82, tilt * Math.sin(a) * r + 0.12 * Math.sin(n * 4.4), thick, thick * 1.5];
    });
    const own = 0.1 + 0.14 * ((n * 3) % 6);
    rod(mesh, line, (_, up, along) => blend(low, high, Math.max(0, Math.min(1, own + 0.25 * up[1] + 0.14 * Math.sin(along * 13 + n)))), 3);
  }
  return mesh;
}
/** A flake of burnt paper, 1 m long: bent, torn at its edge, and glowing along the tear as long as it is hot. */
function flake(hot: boolean): PaintMesh {
  const mesh = new PaintMesh();
  const [coal, grey] = [hex("#231d21"), hex("#5c5152")];
  const [columns, rows] = [5, 3];
  const point = (c: number, r: number): Vec3 => {
    const [u, v] = [(c / columns) * 2 - 1, (r / rows) * 2 - 1];
    const torn = 1 + 0.16 * Math.sin(c * 2.7 + r * 1.9) * Math.max(Math.abs(u), Math.abs(v)) ** 2;
    return [u * 0.5 * torn, 0.24 * (u * u + 0.5 * v) - 0.08 * Math.sin(u * 3 + v * 2), v * 0.34 * torn * (1 - 0.45 * u * u)];
  };
  const rim = (c: number, r: number): number => (c === 0 || r === 0 || c === columns || r === rows ? 1 : 0);
  for (let c = 0; c < columns; c++) for (let r = 0; r < rows; r++) {
    const ring = [[c, r], [c, r + 1], [c + 1, r + 1], [c + 1, r]] as const;
    for (const side of [1, -1]) for (const three of [[0, 1, 2], [0, 2, 3]] as const) for (const i of side > 0 ? three : [...three].reverse()) {
      const [x, y] = ring[i]!, [px, py, pz] = point(x, y), edge = rim(x, y);
      const color: Rgb = hot && edge ? T.ember.color : blend(coal, grey, edge ? 0.7 : 0.15 + 0.3 * ((x * 3 + y) % 2));
      mesh.vertex([px, py - (side > 0 ? 0 : 0.015), pz], norm([-px * 0.9 * side, side, -0.35 * side]), { ...T.dark, color, id: 7, glow: hot && edge ? 1.5 : 0 });
    }
  }
  return mesh;
}
/** A streak of air, 1 m along z: a bent hair-line, thin at both ends. */
function streak(): PaintMesh {
  const mesh = new PaintMesh();
  const color = paint("#a9bcc2").color;
  rod(mesh, Array.from({ length: 7 }, (_, i): number[] => { const k = i / 6; return [0.05 * Math.sin(k * 5), 0.09 * Math.sin(k * Math.PI), k - 0.5, 0.5 * Math.sin(Math.PI * k) ** 0.8 + 0.01, 0.2 * Math.sin(Math.PI * k) + 0.01]; }), () => color, 4, { ends: "both" });
  for (let i = 11; i < mesh.data.length; i += 14) mesh.data[i] = 0.5;
  return mesh;
}

/** The same number for the same flake in every picture. */
const some = (i: number, n: number): number => { const v = Math.sin(i * 127.1 + n * 311.7) * 43758.5453; return v - Math.floor(v); };
/** Four of his seams that smoke, as [aside, up, ahead], and where it blows from there. */
const SEAMS: readonly (readonly [at: Vec3, way: Vec3])[] = [[[-0.4, 1.5, -0.1], [-0.8, 0.5, 0]], [[0.4, 1.55, 0], [0.8, 0.45, 0.1]], [[0.15, 1.7, -0.45], [0.3, 0.9, -0.8]], [[-0.1, 1.95, -0.2], [0, 1.2, -0.2]]];

export const effects = voiced({
  who: "wheezer", timing,
  cues: {
    // Both crutches, his weight on their joints, then one boot after the other. Alone: the gasp, and a crutch set down anew.
    walk: [[0.01, "stone", 0.45, 1.5], [0.03, "clock-tick", 0.4, 0.6], [0.12, "boss-creak", 0.3, 0.8], [0.29, "step", 0.4, 0.8], [0.33, "step", 0.3, 0.7]], idle: [[0.92, "wave", 0.28, 1.6], [2.18, "clock-tick", 0.25, 0.6]],
    rise: [[0, "rise", 0.8, 0.75], [0.3, "stone", 0.6, 1.3], [0.7, "boss-creak", 0.7, 0.8], [1.1, "step", 0.6, 0.7]],
    windup: [[0, "wave", 1.1, 0.55], [0.1, "boss-creak", 0.7, 0.7], [0.4, "clock-tick", 0.5, 0.6], [0.5, "clock-tick", 0.5, 0.55], [0.72, "boss-strings", 0.6, 0.7]],
    cough: [[0.07, "toy-burst", 1, 0.55], [0.08, "wave", 0.9, 1.5]], rest: [[0.12, "fizzle", 0.5, 0.7], [0.5, "wave", 0.35, 1.5], [0.88, "wave", 0.28, 1.4]],
    broken: [[0.5, "toy-burst", 0.8, 0.75], [0.95, "toy-burst", 0.7, 0.85], [1.45, "boss-creak", 0.7, 0.7]],
  },
  breaks: [[0, "toy-burst", 1.1, 0.65], [0, "fizzle", 0.9, 0.6]],
  warns: (quick, foe, done) => cone(quick, foe, WHEEZER.reach, WHEEZER.half, done),
  more: (kit) => {
    const [smoke, soot, hot, cold, air] = [edgeless(kit, curl("#453d47", "#a89f9f"), 72), edgeless(kit, curl("#2a2329", "#75696b"), 64), kit.thing(flake(true), 120), kit.thing(flake(false), 120), edgeless(kit, streak(), 48)];
    const all = [smoke, soot, hot, cold, air];
    const [place, turn, spun, size, at, way, FORWARD, UP] = [new Matrix4(), new Quaternion(), new Quaternion(), new Vector3(), new Vector3(), new Vector3(), new Vector3(0, 0, 1), new Vector3(0, 1, 0)];
    const put = (thing: Pick<Thing, "put">, [x, y, z]: Vec3, big: Vec3): void => thing.put(place.compose(at.set(x, y, z), turn, size.set(...big)));
    return {
      show({ w, hero }) {
        for (const thing of all) thing.clear();
        for (const foe of w.foes) {
          if (foe.who !== "wheezer") continue;
          const { act, t } = FOES.wheezer.doing(foe, w);
          if (t === null) continue;
          if (act === "windup" && t < 0.8) {
            // What he draws in: streaks of air from about you, bending into his mouth, which rises as he swells.
            const mouth = ahead(foe, 0.75 - 0.25 * smooth(0.2, 0.7, t), -0.22, 1.5 + 0.35 * smooth(0.2, 0.7, t));
            if (Math.hypot(hero.x - mouth.x, hero.z - mouth.z) < WHEEZER.far) for (let i = 0; i < 28; i++) {
              const run = t * 1.9 + some(i, 1);
              const k = (run - Math.floor(run)) ** 1.6;
              const from: Vec3 = [hero.x + (some(i, 2) - 0.5) * 2.6, hero.y + 0.2 + some(i, 3) * 2, hero.z + (some(i, 4) - 0.5) * 2.6];
              const to: Vec3 = [mouth.x, mouth.y, mouth.z];
              const wide = 0.026 * smooth(0, 0.15, t) * smooth(0.8, 0.62, t) * Math.sin(Math.PI * Math.min(1, k + 0.1)) ** 0.5;
              if (!(wide > 0.002)) continue;
              way.set(to[0] - from[0], to[1] - from[1], to[2] - from[2]);
              const long = way.length() * (0.13 + 0.2 * k);
              turn.setFromUnitVectors(FORWARD, way.normalize()).multiply(spun.setFromAxisAngle(FORWARD, i * 2.4));
              const [x, y, z] = mix(from, to, Math.min(1, k + 0.06));
              put(air, [x, y + 0.3 * Math.sin(Math.PI * k) * (some(i, 5) - 0.3), z], [wide, wide, long]);
            }
          }
          const since = act === "cough" ? t - WHEEZER.coughs : act === "rest" ? t + wheezer.tune.lunge - WHEEZER.coughs : -1;
          if (since >= 0 && since < 1.1) {
            const shot = 1 - Math.exp(-since * 7);
            // The cloud rolls out as far as it hurts, and has thinned out when it no longer does.
            for (let i = 0; i < 30; i++) {
              const k = (i + 0.5) / 30;
              const far = 1.25 + (WHEEZER.reach - 1.65) * k * shot;
              const spot = ahead({ ...foe, heading: foe.heading + (some(i, 6) * 1.7 - 0.85) * WHEEZER.half * smooth(0, 0.25, k) }, far, 0, 1.4 - 0.45 * k * shot + 0.35 * since + (some(i, 7) - 0.5) * 0.5 * k);
              const big = (0.2 + 0.5 * k) * smooth(-0.02, 0.12, since) * smooth(0.62 + 0.2 * some(i, 8), 0.16, since);
              if (big < 0.01) continue;
              turn.setFromAxisAngle(UP, foe.heading + some(i, 9) * TURN).multiply(spun.setFromAxisAngle(FORWARD, i * 1.7 - since * (3 + 3 * some(i, 5))));
              put(soot, [spot.x, spot.y, spot.z], [big, big, big]);
            }
            for (let i = 0; i < 64; i++) {
              const far = 0.8 + (WHEEZER.reach - 0.6) * (0.22 + 0.78 * some(i, 1)) * shot;
              const side = (some(i, 2) * 2 - 1) * WHEEZER.half;
              // It tumbles while it flies, and sways down like a leaf.
              const sway = 0.12 * Math.sin(since * 6 + i) * smooth(0.2, 0.6, since);
              const spot = ahead({ ...foe, heading: foe.heading + side }, far, sway, Math.max(0.03, 1.45 + (some(i, 3) - 0.5) * 0.34 * far - since * since * 1.5));
              const big = (0.08 + 0.13 * some(i, 4)) * smooth(0, 0.05, since) * smooth(1.1, 0.7, since);
              if (big < 0.01) continue;
              turn.setFromAxisAngle(way.set(some(i, 5) - 0.5, some(i, 6) - 0.2, some(i, 7) - 0.5).normalize(), i + shot * 6 + since * 2);
              put(i % 3 && since < 0.22 + 0.2 * some(i, 8) ? hot : cold, [spot.x, spot.y, spot.z], [big, big, big]);
            }
          }
          if (act === "broken") {
            // Every bang throws smoke out of his seams; what is left of it trails up.
            const back = thrown(t);
            for (const [n, [bang]] of BANGS.entries()) for (let i = 0; i < 20; i++) {
              const old = t - bang - 0.1 * some(i, n + 3) - (i > 11 ? 0.05 * (i - 11) : 0), lasts = 0.75 + 0.4 * some(i, 1);
              if (old < 0 || old > lasts) continue;
              const [[x, y, z], [wx, wy, wz]] = SEAMS[(i + n) % 4]!;
              const k = old / lasts, far = (1 - Math.exp(-old * 5)) * (0.5 + 0.7 * some(i, 2));
              const spot = ahead(foe, z + wz * far - back, x + wx * far + 0.1 * Math.sin(old * 5 + i), y + wy * far + 0.35 * old);
              const big = (0.14 + 0.42 * k ** 0.6) * smooth(0, 0.1, k) * smooth(1, 0.55, k);
              if (big < 0.01) continue;
              turn.setFromAxisAngle(UP, i * 2.4 + foe.heading).multiply(spun.setFromAxisAngle(FORWARD, i + old * 3));
              put(i % 3 ? smoke : soot, [spot.x, spot.y, spot.z], [big, big, big]);
            }
          }
        }
        for (const thing of all) thing.show();
      },
    };
  },
});
