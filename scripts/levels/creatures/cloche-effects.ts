import { Euler, Matrix4, Quaternion, Vector3 } from "three";
import { CLOCHE, cloche } from "../../../src/levels/foes/cloche";
import { FOES } from "../../../src/levels/foes";
import { ahead, floorAt, type Foe, leadOn } from "../../../src/levels/world";
import { hex, type Look, PaintMesh, type Vec3 } from "../../../src/ui/campaign/town/mesh";
import { lerp, loft, smooth } from "../../arena/creatures/rig";
import type { Thing } from "../things";
import { timing } from "./cloche-acts";
import { leapLane, paint, T, TURN, voiced } from "./terror-kit";

/** What the Silver-Cloche throws, how it sounds, and where it is about to hurt. */

const { glob } = CLOCHE;
/** Ember through and through, darker where it has cooled: never another hue, for this hurts him. */
const HEAT = ["#8f1f12", "#c12f16", "#e63e1c", "#ff4a22", "#ff5a30"].map(hex);
const hot = (warm: number): Look => ({ ...T.ember, color: HEAT[Math.max(0, Math.min(4, Math.round(warm)))]!, glow: 0.75 + 0.18 * warm });

/** A dollop of burning fat, as wide as it hurts: lumpy, hottest in front, drawn out behind into a tail that cools. */
function dollop(): PaintMesh {
  const mesh = new PaintMesh();
  const sides = 11;
  const rows = ([[-0.42, 0.006], [-0.3, 0.028], [-0.19, 0.066], [-0.09, 0.118], [0, 0.152], [0.08, 0.146], [0.14, 0.096], [0.172, 0.02]] as const).map(([z, r], n) => Array.from({ length: sides }, (_, i): Vec3 => {
    const a = (i / sides) * TURN, k = 1 + 0.11 * Math.sin(a * 2 + n * 0.9) + 0.07 * Math.sin(a * 3 - n * 1.3);
    return [Math.cos(a) * r * k + 0.02 * Math.sin(n * 1.1), Math.sin(a) * r * k + 0.025 * Math.sin(n * 1.7), z];
  }));
  loft(mesh, rows, (r, i) => hot(r * 0.72 + 0.7 * Math.sin((i / sides) * TURN * 2 + r * 0.8)));
  return mesh;
}
/** A drop that flies after it; also what splashes up as it lands. */
function drop(): PaintMesh {
  const mesh = new PaintMesh();
  loft(mesh, ([[-1.3, 0.03], [-0.3, 0.55], [0.25, 0.8], [0.8, 0.3]] as const).map(([z, r]) => Array.from({ length: 6 }, (_, i): Vec3 => [Math.cos((i / 6) * TURN) * r, Math.sin((i / 6) * TURN) * r, z])), (r) => hot(2 + r));
  return mesh;
}
/** The edge of a puddle, 1 m in radius: where fat will come down. Uneven like a splash, not a drawn circle. */
function puddle(): PaintMesh {
  const mesh = new PaintMesh();
  const row = (wide: number, y: number): Vec3[] => Array.from({ length: 30 }, (_, i): Vec3 => {
    const a = (i / 30) * TURN, r = wide + 0.035 * Math.sin(a * 3 + 1) + 0.02 * Math.sin(a * 5 + 2);
    return [Math.sin(a) * r, y, Math.cos(a) * r];
  });
  loft(mesh, [row(1, 0), row(0.92, 0.05), row(0.86, 0)], hot(3.4), "none");
  return mesh;
}
/** A curl of steam or dust, 1 m long, thin at both ends. */
function wisp(color: string): PaintMesh {
  const mesh = new PaintMesh();
  loft(mesh, Array.from({ length: 12 }, (_, n) => Array.from({ length: 5 }, (_, i): Vec3 => {
    const k = n / 11, r = 0.004 + 0.085 * Math.sin(Math.PI * k) ** 1.3, a = (i / 5) * TURN;
    return [0.17 * Math.sin(k * 8.5) * (0.4 + k) + Math.sin(a) * r, k, 0.12 * Math.cos(k * 6.3) + Math.cos(a) * r * 0.7];
  })), { ...paint(color), glow: 0.75 });
  return mesh;
}
interface Splash { x: number; y: number; z: number; floor: number; t: number; seed: number }

export const effects = voiced({
  who: "cloche", timing,
  cues: {
    scuttle: [[0.02, "clock-tick", 0.36, 1.35], [0.08, "clock-tick", 0.26, 1.6], [0.14, "clock-tick", 0.34, 1.4], [0.2, "clock-tick", 0.26, 1.55], [0.27, "mirror-bounce", 0.1, 1.6]], idle: [[1.3, "clock-tick", 0.25, 1.1]],
    rise: [[0, "rise", 0.6, 1.3], [0.38, "clock-tick", 0.5, 1.4], [0.5, "clock-tick", 0.4, 1.6], [0.74, "clock-bell", 0.5, 1.6]], windup: [[0, "wave", 0.5, 1.5], [0.06, "boss-creak", 0.4, 1.9], [0.27, "boss-snap", 0.8, 1.5], [0.36, "sight-in", 0.6, 1.2]],
    snap: [[0, "slash", 0.8, 1.5], [0.12, "teeth-bite", 1.1, 1], [0.13, "clock-bell", 0.6, 1.55]], spit: [[0.05, "fizzle", 0.9, 1.3], [0.08, "toy-shot", 0.7, 0.7]], rest: [[0.31, "clock-bell", 0.7, 1.6], [0.32, "mirror-bounce", 0.8, 0.9], [0.44, "clock-tick", 0.4, 1.3]],
    broken: [[0.17, "stone", 0.6, 1.5], [0.3, "mirror-bounce", 0.6, 1.3], [0.7, "mirror-bounce", 0.5, 1.1], [1.05, "mirror-bounce", 0.5, 0.95], [1.46, "clock-bell", 0.8, 1.25], [1.48, "stone", 0.6, 1.4], [1.66, "mirror-bounce", 0.3, 1.5], [2.13, "clock-tick", 0.7, 1]],
    death: [[0.02, "boss-snap", 0.8, 1.3], [0.3, "clock-bell", 0.9, 1.1], [0.36, "mirror-bounce", 0.6, 1], [0.5, "mirror-bounce", 0.6, 1.25], [0.52, "clock-bell", 0.6, 1.4], [0.66, "mirror-bounce", 0.4, 1.5]],
  },
  breaks: [[0, "clock-bell", 1, 1.35], [0, "mirror-bounce", 1, 0.8]],
  draws: [glob.kind],
  warns(quick, foe, done) {
    if (!(foe.own as { spits: boolean }).spits) leapLane(quick, foe, cloche.tune, done);
  },
  more: (kit) => {
    const { burst, sound } = kit;
    const [balls, drops, rings] = [kit.thing(dollop(), 24), kit.thing(drop(), 200), kit.thing(puddle(), 60)];
    const [steam, dust] = [kit.thing(wisp("#c9cbe0"), 60), kit.thing(wisp("#b9b3cf"), 80)];
    const all = [balls, drops, rings, steam, dust];
    const [place, way, spot, big] = [new Matrix4(), new Euler(0, 0, 0, "YXZ"), new Vector3(), new Vector3()];
    const turned = new Quaternion();
    /** One curl, lying or standing: `lean` is how far it is bent from upright towards where it goes. */
    const curl = (one: Thing, [x, y, z]: Vec3, a: number, lean: number, long: number, thick: number): void => one.put(place.compose(spot.set(x, y, z), turned.setFromEuler(way.set(lean, a, 0)), big.set(thick, long, thick)));
    const splashes: Splash[] = [];
    const splash = (at: Vec3, to: Vec3, size: number): void => drops.at(at[0], at[1], at[2], Math.atan2(to[0], to[2]), size);
    const marks = (x: number, y: number, z: number, near: number, seed: number): void => {
      rings.at(x, y + 0.03, z, seed, 0.44);
      if (near > 0.36) rings.at(x, y + 0.035, z, seed + 2, 0.44 * near);
    };
    const airs = (foe: Foe, act: string, t: number, clock: number): void => {
      // It sucks itself fast to the floor: dust is drawn in under its rim.
      if (act === "windup" && t < 0.3) for (let i = 0; i < 9; i++) {
        const k = (t * 3.2 + i * 0.37) % 1, a = i * 2.4 + k * 0.6, r = lerp(1.15, 0.45, k * k), size = Math.sin(Math.PI * k);
        curl(dust, [foe.x + Math.sin(a) * r, foe.y + 0.035, foe.z + Math.cos(a) * r], a, Math.PI / 2, 0.3 * size, 0.22 * size);
      }
      // What is hot under the lid steams as soon as the lid is up.
      const up = act === "windup" ? smooth(0.36, 0.5, t) : act === "spit" ? 1 : act === "snap" ? smooth(0.3, 0.05, t) : act === "rest" ? smooth(0.32, 0.1, t) : act === "broken" ? smooth(0.05, 0.25, t) * smooth(2.05, 1.8, t) : 0;
      if (up > 0.05) for (let i = 0; i < 4; i++) {
        const k = (clock * 1.15 + i * 0.25) % 1, a = foe.heading + i * 2.2, size = up * Math.sin(Math.PI * k);
        const { x, z } = ahead(foe, -0.12 - 0.12 * k, 0.24 * Math.sin(i * 2.1 + 0.8));
        curl(steam, [x, foe.y + 0.75 + 0.55 * k, z], a + clock * 0.7, 0.15 * Math.sin(i + clock), 0.42 * size, 0.5 * size);
      }
    };
    return {
      show({ w, k, clock, dt }) {
        for (const one of all) one.clear();
        for (const foe of w.foes) if (foe.who === "cloche") {
          const { act, t } = FOES.cloche.doing(foe, w);
          airs(foe, act, t ?? 0, clock);
        }
        // Where the three will come down, going along with him until they are thrown.
        for (const foe of w.foes as Foe<{ spits: boolean; down: number | null }>[]) {
          if (foe.who !== "cloche" || !foe.own.spits || foe.own.down !== null || !(foe.mood === "windup" || (foe.mood === "lunge" && !foe.struck)) || (foe.mood === "windup" && foe.t < 0.2)) continue;
          const to = leadOn(w, glob.seconds, 0.6);
          for (let i = 0; i < glob.count; i++) { const { x, z } = ahead({ ...to, heading: foe.heading }, 0, (i - (glob.count - 1) / 2) * glob.wide); marks(x, floorAt(w, to), z, 0, foe.id + i); }
        }
        for (const bolt of w.bolts) {
          if (bolt.kind !== glob.kind) continue;
          const at: Vec3 = [lerp(bolt.was.x, bolt.x, k), lerp(bolt.was.y, bolt.y, k), lerp(bolt.was.z, bolt.z, k)];
          const left = Math.max(0, glob.seconds - bolt.t);
          const lands = { x: bolt.x + bolt.vx * left, y: bolt.y, z: bolt.z + bolt.vz * left };
          marks(lands.x, floorAt(w, lands), lands.z, lerp(0.35, 1, 1 - left / glob.seconds), bolt.id);
          const beats = 1 + 0.08 * Math.sin(clock * 31 + bolt.id * 2);
          balls.put(place.compose(spot.set(...at), turned.setFromEuler(way.set(-Math.atan2(bolt.vy, Math.hypot(bolt.vx, bolt.vz)), Math.atan2(bolt.vx, bolt.vz), clock * 5 + bolt.id)), big.setScalar(beats)));
          for (let i = 1; i < 7; i++) {
            const [ago, side] = [0.028 * i + 0.008 * Math.sin(bolt.id + i * 2), 0.035 * Math.sin(bolt.id * 1.7 + i * 2.4)];
            splash([at[0] - bolt.vx * ago + side, at[1] - bolt.vy * ago - 0.5 * glob.weight * ago * ago + side * 0.6, at[2] - bolt.vz * ago], [bolt.vx, 0, bolt.vz], 0.062 - 0.0075 * i);
          }
        }
        // As it lands it flies apart in a crown, low and wide.
        for (let n = splashes.length - 1; n >= 0; n--) {
          const s = splashes[n]!;
          s.t += dt;
          if (s.t > 0.36) { splashes.splice(n, 1); continue; }
          rings.at(s.x, s.floor + 0.03, s.z, s.seed, 0.44 * (1 - (s.t / 0.36) ** 2));
          for (let i = 0; i < 9; i++) {
            const a = (i / 9) * TURN + s.seed, fast = 1.5 + 0.7 * Math.sin(i * 2.7 + s.seed);
            splash([s.x + Math.sin(a) * fast * s.t, Math.max(s.y + 0.02, s.y + 0.05 + (1.9 + 0.5 * Math.cos(i * 3.1)) * s.t - 6.5 * s.t * s.t), s.z + Math.cos(a) * fast * s.t], [Math.sin(a), 0, Math.cos(a)], 0.05 * (1 - s.t / 0.38));
          }
        }
        for (const one of all) one.show();
      },
      happen(event) {
        if (event.kind !== "bolt" || event.bolt !== glob.kind) return false;
        if (event.what === "thrown") return true;
        if (splashes.length < 9) splashes.push({ x: event.x, y: event.y, z: event.z, floor: event.y, t: 0, seed: (event.x * 7 + event.z * 3) % TURN });
        burst([event.x, event.y, event.z], 5, T.ember.color, 2.2, 0.03, 7);
        sound("fizzle", event, 0.6, 1.5);
        return true;
      },
    };
  },
});
