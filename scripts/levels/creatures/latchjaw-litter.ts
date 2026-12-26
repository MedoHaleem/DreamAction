import { Euler, Matrix4, Quaternion, Vector3 } from "three";
import { FOES } from "../../../src/levels/foes";
import { ahead, type Foe } from "../../../src/levels/world";
import { hex, norm, PaintMesh, type Rgb, type Vec3 } from "../../../src/ui/campaign/town/mesh";
import { createHerd } from "../../arena/creatures/herd";
import { lerp, type Moment, smooth } from "../../arena/creatures/rig";
import type { Kit, Shown, Thing } from "../things";
import { KNOCKS, STEP, timing } from "./latchjaw-acts";
import { ASIDE } from "./latchjaw-shape";
import { drift } from "./motion";
import { paint, TURN } from "./terror-kit";

/** What comes off Latch-Jaw: cellar dust, shaken from its joints at every knock and step, and splinters of its door. */

type Drawn = Pick<Thing, "clear" | "put" | "show">;
/** Like a thing of the page, but without the dark line round it: dust has no edge. */
function edgeless(kit: Kit, mesh: PaintMesh, most: number): Drawn {
  const still: Moment = { act: "idle", t: 0, time: 0, seed: 0, way: 0, speed: { ahead: 0, left: 0 } };
  const herd = createHerd(kit.view, {
    name: "latchjaw-dust", height: 1, shadow: 0, bones: [{ name: "all", at: [0, 0, 0] }], parts: () => [{ bone: "all", mesh, thick: 0 }], acts: { idle: { seconds: 1, loops: true } },
    pose: () => {}, glow: () => ({ weak: 1, threat: 1, gone: 0 }),
  }, most);
  return { clear: herd.clear, put: (at) => herd.put(at, still), show: herd.show };
}
/** A curl of dust as a painter lays it, 1 m to its rim: one stroke of the brush that rolls in at its tail. */
function curl(from: string, to: string): PaintMesh {
  const mesh = new PaintMesh();
  const [dark, light] = [hex(from), hex(to)];
  const [rings, sides] = [9, 6];
  const spine = (k: number): Vec3 => { const a = 2.9 - k * TURN * 0.62; const far = 0.7 - 0.4 * k * k; return [Math.cos(a) * far * 1.2, Math.sin(a) * far * 0.55, (k - 0.5) * 0.25]; };
  const point = (r: number, i: number): readonly [Vec3, Vec3] => {
    const k = r / rings;
    const [c, a] = [spine(k), (i / sides) * TURN];
    const thick = 0.27 * Math.sin(Math.PI * Math.min(1, 0.12 + 0.88 * k) ** 0.6) * (1 + 0.2 * Math.sin(r * 2.1 + i * 1.7)) + 0.004;
    const out = norm([c[0], c[1], 0]);
    const n: Vec3 = norm([out[0] * Math.cos(a), out[1] * Math.cos(a), Math.sin(a)]);
    return [[c[0] + n[0] * thick, c[1] + n[1] * thick, c[2] + n[2] * thick * 0.5], n];
  };
  for (let r = 0; r < rings; r++) for (let i = 0; i < sides; i++) for (const [q, j] of [[r, i], [r, i + 1], [r + 1, i + 1], [r, i], [r + 1, i + 1], [r + 1, i]] as const) {
    const [p, n] = point(q, j);
    const k = Math.max(0, Math.min(1, 0.45 + 0.5 * n[1] + 0.12 * Math.sin(q * 1.9 + j)));
    mesh.vertex(p, n, { ...paint("#ffffff"), color: dark.map((v, c) => lerp(v, light[c]!, k)) as unknown as Rgb, id: 5 });
  }
  return mesh;
}
/** A splinter 1 m long: split, not sawn, so pointed at both ends, dark on the side that saw the cellar and pale where it tore. */
function splinter(): PaintMesh {
  const mesh = new PaintMesh();
  const looks = ["#3c2716", "#a37a4c", "#c79d68", "#6b4a2b"].map((color, id) => ({ ...paint(color), id }));
  const ring = (y: number, r: number, x: number): Vec3[] => [[-1, 0], [0, 0.6], [1, 0], [0, -0.6]].map(([a, b]) => [x + a! * r, y, b! * r]);
  const rows = [ring(-0.5, 0.004, 0.02), ring(-0.22, 0.05, 0), ring(0.1, 0.062, -0.012), ring(0.3, 0.03, -0.03), ring(0.5, 0.003, -0.012)];
  for (let r = 0; r < 4; r++) for (let i = 0; i < 4; i++) {
    const [a, b, c, d] = [rows[r]![i]!, rows[r]![(i + 1) % 4]!, rows[r + 1]![(i + 1) % 4]!, rows[r + 1]![i]!];
    const n = norm([[-0.6, 0, 1], [0.6, 0, 1], [0.6, 0, -1], [-0.6, 0, -1]][i] as unknown as Vec3);
    for (const p of [a, b, c, a, c, d]) mesh.vertex(p, n, looks[i]!);
  }
  return mesh;
}

/** One bit of it; `t` below 0 waits for its moment. */
interface Bit { falls?: boolean; at: [number, number, number]; way: [number, number, number]; t: number; lasts: number; size: number; seed: number; floor: number }
/** The same number for the same bit in every picture. */
const some = (i: number, n: number): number => { const v = Math.sin(i * 127.1 + n * 311.7) * 43758.5453; return v - Math.floor(v); };

export function litter(kit: Kit): Partial<Shown> {
  const [dusty, grainy, woody] = [edgeless(kit, curl("#7f7ba6", "#9b96ba"), 120), edgeless(kit, curl("#4a3d38", "#7d6a5c"), 120), kit.thing(splinter(), 80)];
  const [m, spot, big, turn, bent] = [new Matrix4(), new Vector3(), new Vector3(), new Quaternion(), new Euler()];
  let [dust, wood]: Bit[][] = [[], []];
  /** How far each has gone, as the page counts it for the legs. */
  const trod = new Map<number, number>();
  let count = 0;
  type From = Pick<Foe, "x" | "y" | "z" | "heading">;
  /** Dust from a place on it: aside, up and ahead; `out` is how fast it goes, from the middle outwards. */
  const puffs = (foe: From, many: number, place: (i: number) => Vec3, out: number, size: number, wait = 0, falls = false): void => {
    for (let i = 0; i < many && dust.length < 116; i++) {
      const [seed, [x, y, z]] = [++count, place(i)];
      const [dx0, dz0] = [0.24 * (some(seed, 6) - 0.5), 0.2 * (some(seed, 7) - 0.5)];
      const [p, q] = [ahead(foe, z + dz0, x + dx0, y), ahead(foe, (z + dz0) * 1.4, (x + dx0) * 1.4, y)];
      const [dx, dz] = [q.x - p.x, q.z - p.z];
      const long = Math.hypot(dx, dz) || 1;
      const fast = out * (0.6 + 0.8 * some(seed, 1));
      dust.push({ falls, at: [p.x, p.y, p.z], way: [(dx / long) * fast, falls ? -0.5 - 0.7 * some(seed, 2) : 0.08 + 0.3 * some(seed, 2) ** 2, (dz / long) * fast], t: -wait - 0.06 * some(seed, 3), lasts: 0.55 + 0.5 * some(seed, 4), size: size * (0.45 + 1.1 * some(seed, 5) ** 1.5), seed, floor: foe.y });
    }
  };
  const splinters = (foe: From, many: number, [x, y, z]: Vec3, fast: number, wait = 0): void => {
    for (let i = 0; i < many && wood.length < 76; i++) {
      const seed = ++count;
      const p = ahead(foe, z, x + ASIDE + (some(seed, 1) - 0.5) * 0.3, y + (some(seed, 2) - 0.5) * 1.3);
      const a = foe.heading + (some(seed, 3) - 0.5) * 2.6;
      const v = fast * (0.5 + 0.8 * some(seed, 4));
      wood.push({ at: [p.x, p.y, p.z], way: [Math.sin(a) * v, fast * (0.3 + 0.6 * some(seed, 5)), Math.cos(a) * v], t: -wait, lasts: 1.3 + 0.8 * some(seed, 6), size: 0.1 + 0.16 * some(seed, 7), seed, floor: foe.y });
    }
  };
  const sill = (i: number): Vec3 => [(i % 2 ? 1 : -1) * (0.35 + 0.4 * some(i, 8)) + ASIDE, 0.06, 0.2];
  const lintel = (i: number): Vec3 => [(some(i + count, 9) - 0.5) * 1.3 + ASIDE, 1.99, 0.19];
  const post = (x: number) => (i: number): Vec3 => [x + ASIDE, 0.04, 0.16 - 0.1 * i];
  /** All round it as it lies on its back. */
  const about = (i: number): Vec3 => { const a = i * 2.39996; return [Math.sin(a) * 0.85, 0.07, -1 + Math.cos(a) * 1.25]; };
  /** What each act shakes loose, and when. */
  const shaken = (foe: Foe, act: string, now: (at: number) => boolean): void => {
    if (act === "windup") {
      for (const at of KNOCKS) if (now(at)) { puffs(foe, 9, lintel, 0.1, 0.06, 0, true); puffs(foe, 4, sill, 0.7, 0.1); }
      if (now(0.4)) { splinters(foe, 7, [0.25, 1.1, 0.25], 2); puffs(foe, 10, lintel, 0.1, 0.06, 0, true); puffs(foe, 4, sill, 1, 0.12); }
    } else if (act === "grab" && now(0.28)) puffs(foe, 22, sill, 1.7, 0.16);
    else if (act === "rest" && now(0.47)) { puffs(foe, 10, lintel, 0.1, 0.06, 0, true); puffs(foe, 12, sill, 0.9, 0.13); }
    else if (act === "broken") {
      for (const at of [0.26, 1.0, 1.7]) if (now(at)) { splinters(foe, 3, [0.3, 1.1, 0.25], 1.5); puffs(foe, 10, lintel, 0.1, 0.06, 0, true); puffs(foe, 6, sill, 0.9, 0.12); }
    }
  };
  return {
    show({ w, dt, eye }) {
      dusty.clear();
      grainy.clear();
      woody.clear();
      for (const foe of w.foes) {
        if (foe.who !== "latchjaw") continue;
        const { act, t } = FOES.latchjaw.doing(foe, w);
        if (t !== null && dt > 0) shaken(foe, act, (at) => t >= at && t - dt < at);
        // Where a post comes down, the floor smokes a little.
        const was = trod.get(foe.id) ?? 0;
        const far = was + Math.hypot(foe.pace.ahead, foe.pace.left) * dt;
        const steps = Math.floor(far / STEP);
        if (act === timing.gait && steps !== Math.floor(was / STEP)) puffs(foe, 4, post(steps % 2 ? -0.72 : 0.72), 0.5, 0.1, 0.04);
        trod.set(foe.id, far);
      }
      dust = dust.filter((one) => (one.t += dt) < one.lasts);
      for (const { at: [x, y, z], way: [vx, vy, vz], t, lasts, size, seed, falls } of dust) {
        if (t <= 0) continue;
        // It bursts out, is held by the air, and rolls up while it thins out.
        const [k, far] = [t / lasts, (1 - Math.exp(-4 * t)) / 4];
        const s = size * (falls ? 1 : 0.55) * (0.5 + 1.5 * k ** 0.6) * smooth(0, 0.12, k) * smooth(1, 0.45, k);
        if (s < 0.004) continue;
        // A stroke shows its broad side. What trickles from the lintel is drawn out as it falls.
        turn.setFromEuler(bent.set(falls ? 0 : -0.3 * some(seed, 8), Math.atan2(eye[0] - x, eye[2] - z) + some(seed, 9) - 0.5, falls ? 0 : 0.5 * Math.sin(seed) - 0.7 * t, "YXZ"));
        (falls ? grainy : dusty).put(m.compose(spot.set(x + vx * far * 2.2, y + vy * t - (falls ? 1.6 * t * t : -s * 0.25), z + vz * far * 2.2), turn, falls ? big.set(s * 0.14, s * (0.7 + 2.2 * k), s * 0.14) : big.set(s * 1.3, s * 0.9, s * 1.3)));
      }
      wood = wood.filter((one) => (one.t += dt) < one.lasts);
      for (const one of wood) {
        const { at, way, t, lasts, size, seed, floor } = one;
        if (t <= 0) continue;
        const lies = at[1] <= floor + 0.03;
        if (!lies) { way[1] -= 9 * dt; for (const n of [0, 1, 2] as const) at[n] += way[n] * dt; at[1] = Math.max(floor + 0.02, at[1]); }
        const s = size * smooth(lasts, lasts - 0.35, t);
        const spins = lies ? 0 : t * (7 + 6 * some(seed, 8));
        turn.setFromEuler(lies ? bent.set(Math.PI / 2, seed, 0, "YXZ") : bent.set(seed + spins, seed + 0.3 * drift(t, seed, 1), 0.4 * spins, "YXZ"));
        woody.put(m.compose(spot.set(...at), turn, big.set(s, s, s)));
      }
      dusty.show();
      grainy.show();
      woody.show();
    },
    happen(event) {
      if (event.kind === "own" && event.what === "latchjaw breaks") splinters({ ...event, y: event.y - 1.1, heading: some(++count, 1) * TURN }, 12, [0, 1.1, 0], 2.6);
      else if (event.kind === "fall" && event.who === "latchjaw") { puffs(event, 60, about, 2.4, 0.2, 0.62); splinters(event, 8, [0.2, 0.8, -0.8], 2.2, 0.62); puffs(event, 8, about, 1, 0.13, 0.8); trod.delete(event.id); }
      else if (event.kind === "rise" && event.who === "latchjaw") { puffs(event, 16, about, 0.8, 0.15, 0.05); puffs(event, 10, sill, 1, 0.13, 0.98); }
    },
  };
}
