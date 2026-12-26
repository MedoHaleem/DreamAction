import { Matrix4, Quaternion, Vector3 } from "three";
import { blend, hex, norm, PaintMesh, type Rgb, type Vec3 } from "../../../src/ui/campaign/town/mesh";
import { smooth } from "../../arena/creatures/rig";
import type { Kit } from "../things";
import { paint, T, TURN } from "./terror-kit";

/** What leaves the Formalin-Totem: steam, murk, splinters of glass and what stings, each modelled as a stroke of paint, never as a box. */

type Point = { p: Vec3; middle: Vec3; color: Rgb; glow: number };
/** A skin over `rows` rounds of points. Pieces with one id run into each other without a line between them. */
function skin(mesh: PaintMesh, rows: number, sides: number, at: (v: number, a: number) => Point, id = mesh.freshId()): void {
  const corner = (r: number, s: number): void => {
    const { p, middle, color, glow } = at(r / rows, ((s % sides) / sides) * TURN);
    mesh.vertex(p, norm([p[0] - middle[0], p[1] - middle[1] + 1e-4, p[2] - middle[2]]), { ...paint("#000000"), id, color, glow });
  };
  for (let r = 0; r < rows; r++) for (let s = 0; s < sides; s++) for (const [row, side] of [[r, s], [r, s + 1], [r + 1, s], [r, s + 1], [r + 1, s + 1], [r + 1, s]] as const) corner(row, side);
}
/** Steam shines by itself a little, or the night would turn it into blue stones. */
const [DULL, STEAM, BRIGHT] = [hex("#6d7f74"), hex("#b3bfa4"), hex("#f2f3e0")];
const HAZY = 0.8;

/** Heaps of steam that have rolled into one another, half a metre wide. */
function puff(): PaintMesh {
  const mesh = new PaintMesh();
  const id = mesh.freshId();
  for (const [x, y, z, r] of [[0, 0, 0, 0.27], [0.2, 0.07, 0.05, 0.2], [-0.21, 0.12, 0.07, 0.16], [0.04, 0.25, -0.05, 0.17], [-0.08, 0.4, 0.02, 0.09]] as const) skin(mesh, 5, 7, (v, a) => {
    const far = Math.sin(v * Math.PI) ** 0.85 * r * (1 + 0.13 * Math.sin(a * 3 + r * 20 + v * 5)) + 0.003;
    const up = y - r * 0.85 * Math.cos(v * Math.PI);
    return { middle: [x, y, z], p: [x + Math.sin(a + v) * far, up, z + Math.cos(a + v) * far], color: blend(blend(DULL, STEAM, smooth(-0.25, 0.1, up)), BRIGHT, smooth(0.08, 0.42, up + 0.05 * Math.sin(a * 2))), glow: HAZY };
  }, id);
  return mesh;
}
/** One curl of steam, a metre high: it winds as it rises and is thin at both ends. */
function wisp(): PaintMesh {
  const mesh = new PaintMesh();
  skin(mesh, 12, 5, (v, a) => {
    const [turn, swing] = [v * 5.6, 0.03 + 0.2 * v ** 1.4];
    const middle: Vec3 = [Math.sin(turn) * swing, v, Math.cos(turn) * swing - 0.03];
    const wide = 0.085 * Math.sin(Math.PI * v ** 0.75) ** 0.8 * (1 + 0.2 * Math.sin(v * 15 + a)) + 0.002;
    return { middle, p: [middle[0] + Math.sin(a) * wide, middle[1] + 0.3 * wide * Math.cos(a + 1), middle[2] + Math.cos(a) * wide * 0.65], color: blend(STEAM, BRIGHT, smooth(-0.3, 0.9, Math.sin(a + v * 5))), glow: HAZY };
  });
  return mesh;
}
/** A drop that flies along its +y: round in front and drawn out behind. */
const drop = (dark: string, light: string, glow: number, drawn = 1.7) => (): PaintMesh => {
  const mesh = new PaintMesh();
  skin(mesh, 5, 6, (v, a) => {
    const wide = 0.42 * Math.sin(Math.PI * v ** drawn) ** 0.75 + 0.004;
    return { middle: [0, 0.2, 0], p: [Math.sin(a) * wide, v - 0.5, Math.cos(a) * wide], color: blend(hex(dark), hex(light), smooth(-0.2, 0.9, Math.cos(a - 0.6)) * smooth(0.2, 0.8, v)), glow };
  });
  return mesh;
};
/** A splinter of glass: three-sided, with one bright face. */
function shard(): PaintMesh {
  const mesh = new PaintMesh();
  skin(mesh, 2, 3, (v, a) => {
    const wide = Math.sin(v * Math.PI) * 0.3 + 0.003;
    return { middle: [0, 0, 0], p: [Math.sin(a) * wide, v - 0.5, Math.cos(a) * wide * 0.3], color: a < 2 ? hex("#e4ecdc") : hex("#6f7f76"), glow: 0.4 };
  });
  return mesh;
}
/** A ring about a place on the floor, of radius 1, laid with a brush: here broad, there thin, and running dry where it ends. */
const ring = (color: Rgb, glow: number, wide: number) => (): PaintMesh => {
  const mesh = new PaintMesh();
  const look = { ...paint("#000000"), color, glow };
  const n = 36;
  const at = (i: number, k: number): Vec3 => {
    const a = (i / n) * TURN * 0.985;
    const broad = wide * (0.6 + 0.3 * Math.sin(a * 3 + 1) + 0.2 * Math.sin(a * 7)) * Math.min(1, 0.25 + 4 * Math.sin((i / n) * Math.PI));
    const r = 1 - 0.5 * wide + 0.02 * Math.sin(a * 5) + k * broad;
    return [Math.sin(a) * r, 0.012, Math.cos(a) * r];
  };
  for (let i = 0; i < n; i++) mesh.quad(at(i, 0.5), at(i + 1, 0.5), at(i + 1, -0.5), at(i, -0.5), look, [0, 1, 0]);
  return mesh;
};

const FORMS = {
  puff: [puff, 90], wisp: [wisp, 40], shard: [shard, 40], sting: [drop("#ff4a22", "#ff8a58", 1.4), 120], murk: [drop("#5f6b40", "#b9c083", 0.8, 1.15), 80],
  aim: [ring(T.ember.color, 1.4, 0.09), 12], blast: [ring(BRIGHT, 0.6, 0.16), 4],
} as const;
export type Form = keyof typeof FORMS;
interface Flying { what: Form; at: Vector3; fast: Vector3; t: number; lasts: number; size: number; falls: number; floor: number }
export type Steam = ReturnType<typeof createSteam>;

/** Draws them, and lets those that fly go on by themselves until they are gone. */
export function createSteam({ thing }: Kit) {
  const things = new Map((Object.keys(FORMS) as Form[]).map((name) => [name, { one: thing(FORMS[name][0](), FORMS[name][1]), count: 0 }]));
  const [place, spin, size, up, along] = [new Matrix4(), new Quaternion(), new Vector3(), new Vector3(0, 1, 0), new Vector3()];
  let flying: Flying[] = [];
  /** `way` is where its +y points; without it, it stands and is turned by `turn`. */
  const put = (what: Form, at: Vector3, [w, h, d]: Vec3, turn = 0, way?: Vector3): void => {
    const mine = things.get(what)!;
    // What has no thickness has no normals, and more than there is room for are left out.
    if (Math.min(w, h, d) < 0.004 || mine.count >= FORMS[what][1]) return;
    mine.count++;
    if (way && way.lengthSq() > 1e-6) spin.setFromUnitVectors(up, along.copy(way).normalize());
    else spin.setFromAxisAngle(up, turn);
    mine.one.put(place.compose(at, spin, size.set(w, h, d)));
  };
  return {
    put,
    begin(): void {
      for (const mine of things.values()) { mine.one.clear(); mine.count = 0; }
    },
    /** Throws `count` pieces outwards from a place. */
    throws(what: Form, [x, y, z]: Vec3, count: number, { fast = 2, rise = 2, big = 0.1, lasts = 0.7, falls = 9, r = 0.1, floor = y - 9 }: { fast?: number; rise?: number; big?: number; lasts?: number; falls?: number; r?: number; floor?: number } = {}): void {
      for (let i = 0; i < count; i++) {
        const luck = (n: number): number => (Math.sin((i + 1) * n + x * 7.1 + z * 3.3) * 4375.85 + 5000) % 1;
        const a = ((i + luck(12.9)) / count) * TURN;
        const out = fast * (0.5 + luck(78.2));
        flying.push({ what, at: new Vector3(x + Math.sin(a) * r, y, z + Math.cos(a) * r), fast: new Vector3(Math.sin(a) * out, rise * (0.5 + luck(37.7)), Math.cos(a) * out), t: 0, lasts: lasts * (0.7 + 0.6 * luck(5.3)), size: big * (0.6 + 0.8 * luck(9.7)), falls, floor });
      }
    },
    end(dt: number): void {
      for (const one of flying) {
        const k = (one.t += dt) / one.lasts;
        if (k >= 1) continue;
        // Steam is held back by the air and swells; a drop or a splinter is neither.
        const light = one.what === "puff" || one.what === "wisp";
        if (light) one.fast.multiplyScalar(Math.exp(-2.6 * dt));
        one.fast.y -= one.falls * dt;
        one.at.addScaledVector(one.fast, dt);
        if (one.at.y < one.floor) { one.at.y = one.floor; one.fast.set(0, 0, 0); }
        const s = one.size * (light ? smooth(0, 0.35, k) * (1 + k) * (1 - k * k) : 1 - k ** 3);
        const long = light ? s : s * (1 + 0.25 * Math.min(4, one.fast.length()));
        put(one.what, one.at, [s, long, s], one.t + one.size * 40, light ? undefined : one.fast);
      }
      flying = flying.filter(({ t, lasts }) => t < lasts);
      for (const { one } of things.values()) one.show();
    },
  };
}
