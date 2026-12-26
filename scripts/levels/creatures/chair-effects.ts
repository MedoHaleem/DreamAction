import { Euler, Matrix4, Quaternion, Vector3 } from "three";
import type { V3 } from "../../../src/arena/banisher";
import { BREAKS, CANE, CHAIRS, type ChairOwn, HOME, LEGS, PAINTED, SCRAPE, SIT, SLEEVES, SPILL } from "../../../src/levels/foes/chair";
import { footing } from "../../../src/levels/ground";
import { ahead, type Bolt, type Foe, type World, type Zone } from "../../../src/levels/world";
import { hex, norm, PaintMesh, scale as shade, type Vec3 } from "../../../src/ui/campaign/town/mesh";
import { facet, lerp, loft, Rig, smooth } from "../../arena/creatures/rig";
import type { Effects } from "../things";
import { pose, tells, UNFOLDS } from "./chair-acts";
import { MORE_BONES } from "./chair-more";
import { bentwood, BONES, C, tube, WRIST } from "./chair-shape";

/** What the Empty Chair throws and lays on the floor: splinters of its cane, its own shadow, dust, and small chairs that shut like traps. */

const EMBER = hex("#ff4a22");
const DUST = hex("#8d8577");
const STONE = hex("#8f8a9c");
const CRACK = hex("#1d1a35");
/** Turpentine: thin, pale and greenish; and the paint that it does not get off the sitter. */
const [SPIRIT, SHEEN, WET] = [hex("#7fa79a"), hex("#c9dccb"), hex("#2f6fc4")];
type V3At = Readonly<{ x: number; y: number; z: number }>;
const TAU = Math.PI * 2;

// ---------- Models ----------

/** One long sliver along +z: its front half is the ember of whatever hurts, its rear half the dark cane it was torn from. */
function splinter(): PaintMesh {
  const mesh = new PaintMesh();
  const [a, b, c]: Vec3[] = [[0.045, 0, 0.12], [-0.03, 0.035, 0.05], [-0.02, -0.035, 0.0]];
  const [tip, end]: Vec3[] = [[0, 0, 0.62], [0.01, 0.01, -0.5]];
  for (const [p, q] of [[a!, b!], [b!, c!], [c!, a!]] as const) {
    facet(mesh, p, q, tip!, { color: EMBER, glow: 1 });
    facet(mesh, q, p, end!, { color: shade(C.cane, 0.3) });
  }
  return mesh;
}
/** A small coffee-house chair without its back: seat, four bent legs, a ring between them. It looks along +z; the hinge is at its rear edge. */
const HINGE: Vec3 = [0, 0.78, -0.4];
function smallSeat(): PaintMesh {
  const mesh = new PaintMesh();
  const round = (y: number, r: number): Vec3[] => Array.from({ length: 12 }, (_, i): Vec3 => [Math.sin((i / 12) * TAU) * r, y, Math.cos((i / 12) * TAU) * r]);
  loft(mesh, [round(0.68, 0.4), round(0.7, 0.47), round(0.79, 0.47), round(0.81, 0.42)], bentwood(7), "both");
  for (const [x, z] of [[1, 1], [-1, 1], [1, -1], [-1, -1]] as const) {
    const line: Vec3[] = [[0.3 * x, 0.7, 0.3 * z], [0.35 * x, 0.52, 0.35 * z], [0.46 * x, 0.3, 0.46 * z], [0.44 * x, 0.12, 0.44 * z], [0.52 * x, 0, 0.52 * z]];
    tube(mesh, line, [0.045, 0.045, 0.042, 0.036, 0.022], norm([z, 0, -x]), bentwood(9 + x + 2 * z), 6);
  }
  tube(mesh, Array.from({ length: 13 }, (_, i): Vec3 => [Math.sin((i / 12) * TAU) * 0.38, 0.45, Math.cos((i / 12) * TAU) * 0.38]), Array.from({ length: 13 }, () => 0.025), [0, 1, 0], bentwood(13), 5, "none");
  return mesh;
}
/** Its back, modelled with the hinge at 0, 0, 0: a hoop with teeth of broken cane that look forward. */
function smallBack(): PaintMesh {
  const mesh = new PaintMesh();
  const half: Vec3[] = [[0.3, 0, 0], [0.33, 0.3, -0.03], [0.37, 0.6, -0.06], [0.33, 0.86, -0.08], [0.2, 1.0, -0.09], [0, 1.05, -0.09]];
  const line = [...half, ...half.slice(0, -1).reverse().map(([x, y, z]): Vec3 => [-x, y, z])];
  tube(mesh, line, line.map(() => 0.042), norm([0, 0.08, 1]), bentwood(17), 6);
  tube(mesh, [[-0.31, 0.16, -0.015], [0, 0.16, -0.01], [0.31, 0.16, -0.015]], [0.03, 0.03, 0.03], [0, 0, 1], bentwood(19), 5);
  const web = [[-0.29, 0.18], [0.29, 0.18], [0.34, 0.6], [0.29, 0.84], [0, 1.0], [-0.29, 0.84], [-0.34, 0.6]] as const;
  web.forEach(([x, y], i) => {
    const [p, q] = web[(i + 1) % web.length]!;
    facet(mesh, [x, y, -0.03 - y * 0.05], [p, q, -0.03 - q * 0.05], [0, 0.55, -0.055], { color: shade(C.cane, i % 2 ? 0.9 : 1.05) });
    facet(mesh, [p, q, -0.035 - q * 0.05], [x, y, -0.035 - y * 0.05], [0, 0.55, -0.06], { color: shade(C.cane, 0.55) });
  });
  for (const [x, y] of [[-0.2, 0.34], [0.02, 0.3], [0.21, 0.38], [-0.24, 0.66], [0.0, 0.62], [0.23, 0.7], [-0.1, 0.88], [0.11, 0.87]] as const) {
    const tip: Vec3 = [x, y - 0.04, 0.2];
    const foot: Vec3[] = [[x - 0.05, y - 0.03, -0.05], [x + 0.05, y - 0.03, -0.05], [x, y + 0.06, -0.05]];
    foot.forEach((p, i) => facet(mesh, p, foot[(i + 1) % 3]!, tip, { color: C.straw }));
  }
  return mesh;
}
/** Its shadow while it is in the air: a round seat with four bent legs, one metre from the middle to a foot. */
function shadowOf(): PaintMesh {
  const mesh = new PaintMesh();
  const dark = { color: hex("#0c0a18") };
  const at = (a: number, r: number): Vec3 => [Math.sin(a) * r, 0, Math.cos(a) * r];
  for (let i = 0; i < 16; i++) facet(mesh, at((i / 16) * TAU, 0.42), at(((i + 1) / 16) * TAU, 0.42), [0, 0, 0], dark);
  for (let i = 0; i < 4; i++) {
    const a = TAU / 8 + (i / 4) * TAU;
    const line = [[0.38, 0.0, 0.1], [0.58, 0.16, 0.09], [0.76, 0.2, 0.075], [0.88, 0.08, 0.055], [1.02, 0.0, 0.02]] as const;
    line.slice(1).forEach(([r, turn, w], n) => {
      const [q, u, x] = line[n]!;
      const [p0, p1, q0, q1] = [at(a + u + x / q, q), at(a + u - x / q, q), at(a + turn + w / r, r), at(a + turn - w / r, r)];
      facet(mesh, p1, q1, q0, dark);
      facet(mesh, p1, q0, p0, dark);
    });
  }
  return mesh;
}

/** A paving stone, thirty centimetres wide, worn round on top. */
function sett(): PaintMesh {
  const mesh = new PaintMesh();
  const row = (y: number, r: number): Vec3[] => [[-r, y, -r * 0.8], [-r, y, r * 0.8], [r * 0.95, y, r * 0.85], [r, y, -r * 0.75]];
  loft(mesh, [row(-0.12, 0.12), row(0.05, 0.155), row(0.11, 0.11)], (n, i) => ({ color: shade(STONE, 0.7 + n * 0.16 + (i % 2) * 0.08) }), "both");
  return mesh;
}

/** The wave in which it runs outwards: a ring one metre wide and one high at its crest, made larger as it goes. */
function swell(): PaintMesh {
  const mesh = new PaintMesh();
  const count = 56;
  const row = (far: number, up: number, wild: number): Vec3[] => Array.from({ length: count }, (_, i): Vec3 => {
    const a = (i / count) * TAU;
    const odd = Math.sin((i / count) * TAU * 13) * 0.55 + Math.sin((i / count) * TAU * 7 + 1) * 0.45;
    return [Math.sin(a) * (far + odd * wild * 0.05), up * (1 + odd * wild * 0.5), Math.cos(a) * (far + odd * wild * 0.05)];
  });
  const rows = [row(0.8, 0.01, 0), row(0.9, 0.22, 0.4), row(0.965, 0.72, 0.8), row(1.01, 0.9, 1), row(0.985, 0.5, 0.6), row(1.0, 0.01, 0.6)];
  const paint = [shade(SPIRIT, 0.8), SPIRIT, SHEEN, shade(SHEEN, 1.15), shade(SPIRIT, 0.65)];
  rows.slice(1).forEach((to, n) => {
    const from = rows[n]!;
    for (let i = 0; i < count; i++) {
      const j = (i + 1) % count;
      const look = { color: shade(paint[n]!, 0.92 + 0.16 * ((i * 5 + n) % 3) / 2) };
      facet(mesh, from[i]!, to[j]!, from[j]!, look);
      facet(mesh, from[i]!, to[i]!, to[j]!, look);
    }
  });
  return mesh;
}
/** What stays of it on the ground: a pool with a wavy edge, two metres long, and the light of the sky in it. */
function pool(): PaintMesh {
  const mesh = new PaintMesh();
  const edge = (size: number, up: number): Vec3[] => Array.from({ length: 18 }, (_, i): Vec3 => {
    const a = (i / 18) * TAU;
    const far = size * (1 + 0.16 * Math.sin(a * 3 + 1) + 0.1 * Math.sin(a * 5));
    return [Math.sin(a) * far * 0.62, up, Math.cos(a) * far];
  });
  for (const [size, up, color] of [[1, 0, shade(SPIRIT, 0.62)], [0.86, 0.004, shade(SPIRIT, 0.86)]] as const) {
    const ring = edge(size, up);
    ring.forEach((p, i) => facet(mesh, p, ring[(i + 1) % ring.length]!, [0, up, 0], { color }));
  }
  for (const [x, z, long] of [[-0.18, 0.25, 0.42], [0.12, -0.3, 0.3], [0.2, 0.3, 0.2]] as const) {
    facet(mesh, [x - 0.05, 0.008, z], [x + 0.05, 0.008, z], [x + 0.02, 0.008, z + long], { color: SHEEN });
    facet(mesh, [x + 0.05, 0.008, z], [x - 0.05, 0.008, z], [x - 0.02, 0.008, z - long], { color: SHEEN });
  }
  return mesh;
}

// ---------- In the picture ----------

export const effects: Effects = (kit) => {
  const { quick, burst, sound, shake } = kit;
  const [needles, seats, backs, shadow, setts] = [kit.thing(splinter(), 28), kit.thing(smallSeat(), 8), kit.thing(smallBack(), 8), kit.thing(shadowOf(), 2), kit.thing(sett(), 260)];
  const [swells, pools] = [kit.thing(swell(), 2), kit.thing(pool(), 60)];
  const things = [needles, seats, backs, shadow, setts, swells, pools];
  /** What it leaves on the ground for some seconds: stars of cracks, and the lines its feet have scraped. */
  let scars: { t: number; at: V3; r: number }[] = [];
  let trails: { t: number; from: V3; to: V3 }[] = [];
  /** Paving stones that are thrown up and fall back, each after its own delay. */
  let loose: { t: number; at: V3; size: number; high: number; turn: number }[] = [];
  /** The air that the sleeves drive before them as they close. */
  let gusts: { t: number; at: V3; heading: number }[] = [];
  /** What it has poured out: it runs outwards from its feet, lies there, and dries. */
  let spills: { t: number; at: V3 }[] = [];
  /** Its bones once more, to know where its cuffs are while something runs out of them. */
  const arms = new Rig([...BONES, ...MORE_BONES]);
  let painted = 0;
  const dragged = new Map<string, V3>();
  const heave = (w: World, { x, y, z }: V3At, far: number, high: number, wait = 0): void => {
    const count = Math.max(3, Math.round((TAU * far) / 1.05));
    for (let i = 0; i < count && loose.length < 250; i++) {
      const [a, odd] = [((i + (far % 1)) / count) * TAU, ((i * 7 + Math.round(far * 10)) % 5) / 5];
      const at: V3 = [x + Math.sin(a) * (far + odd * 0.3 - 0.15), y, z + Math.cos(a) * (far + odd * 0.3 - 0.15)];
      if (footing(w, { x: at[0], y: y + 0.3, z: at[2] }, 0.8)) loose.push({ t: -wait - odd * 0.04, at, size: 0.8 + odd * 0.7, high: high * (0.6 + odd * 0.7), turn: a * 5 + i });
    }
  };
  const [place, spin, spot, size] = [new Matrix4(), new Quaternion(), new Vector3(), new Vector3()];
  let later: { t: number; run: () => void }[] = [];
  const soon = (t: number, run: () => void): void => void later.push({ t, run });
  let thrown = -9;
  let crumbs = 0;
  let clock = 0;

  const showBolt = ({ x, y, z, was, vx, vy, vz, t }: Bolt, k: number): void => {
    const flat = Math.hypot(vx, vz);
    spin.setFromEuler(new Euler(-Math.atan2(vy, flat), Math.atan2(vx, vz), t * 14, "YXZ"));
    needles.put(place.compose(spot.set(lerp(was.x, x, k), lerp(was.y, y, k), lerp(was.z, z, k)), spin, size.set(1.25, 1.25, 1.25)));
    const long = Math.min(0.9, t * 6) / Math.hypot(flat, vy);
    quick.beam([x - vx * long, y - vy * long, z - vz * long], [x, y, z], 0.028, EMBER, 1.1);
  };

  /** The real edge of a round danger, and how much of its time has gone. */
  const round = ({ x, y, z, r = 1, t, warn }: Zone, count = 30): number => {
    const k = Math.min(1, t / Math.max(0.01, warn));
    const on = t >= warn;
    quick.hoop([x, y + 0.03, z], r, 0.08, EMBER, on ? 2 : 0.8 + k * 0.9, count);
    if (!on) quick.hoop([x, y + 0.025, z], r * k, 0.05, EMBER, 0.5 + k * 0.7, Math.ceil(count * 0.6));
    return k;
  };
  const showZone = (zone: Zone, w: World, eye: V3): void => {
    const { kind, x, y, z, r = 1, t, warn, lasts, turn = 0 } = zone;
    const on = t >= warn;
    if (kind === "chair-stab") {
      const k = round(zone, 22);
      // Cracks run in from the edge to where the point will be.
      for (let i = 0; i < 7; i++) {
        const a = (i / 7) * TAU + zone.id;
        const [from, to] = [r * 0.95, r * lerp(0.9, 0.08, k)];
        quick.beam([x + Math.sin(a) * from, y + 0.03, z + Math.cos(a) * from], [x + Math.sin(a + 0.25) * to, y + 0.03, z + Math.cos(a + 0.25) * to], 0.045, EMBER, 0.6 + k);
      }
    } else if (kind === "chair-sit") {
      round(zone, 36);
      // How far the dust will run.
      const far = SIT.ring.r + SIT.ring.fast * SIT.ring.lasts;
      quick.hoop([x, y + 0.02, z], far, 0.035, EMBER, 0.45, 40);
    } else if (kind === "chair-dust") {
      const k = Math.min(1, t / lasts);
      quick.hoop([x, y + 0.05, z], r, 0.12, EMBER, 1.7 - k * 0.7, 40);
    } else if (kind === "chair-clap") {
      const k = round(zone, 32);
      // Two lines on the floor close as the sleeves will.
      const foe = w.foes.find(({ id }) => id === zone.by);
      if (foe && !on) for (const side of [-1, 1]) for (let i = 1; i < 4; i++) {
        const off = lerp(1.1, 0.06, k ** 1.6);
        const a = foe.heading + side * off;
        // From its feet to the edge of the circle, and never beyond.
        const long = (SLEEVES.ahead * Math.cos(off) + Math.sqrt(Math.max(0, SLEEVES.r ** 2 - (SLEEVES.ahead * Math.sin(off)) ** 2))) / 3;
        const [back, far] = [long * (i - 0.92), long * i];
        quick.beam([foe.x + Math.sin(a) * back, y + 0.03, foe.z + Math.cos(a) * back], [foe.x + Math.sin(a) * far, y + 0.03, foe.z + Math.cos(a) * far], 0.07, EMBER, 0.6 + k);
      }
    } else if (kind === "chair-ram") {
      const [hw, hd] = [zone.hw ?? 1, zone.hd ?? 1];
      const k = Math.min(1, t / warn);
      const fade = on ? Math.max(0, 1 - (t - warn) / lasts) : 1;
      const [c, s] = [Math.cos(turn), Math.sin(turn)];
      const at = (lx: number, lz: number): V3 => [x + lx * c + lz * s, y + 0.03, z - lx * s + lz * c];
      for (const side of [-1, 1]) {
        quick.beam(at(side * hw, -hd), at(side * hw, hd), 0.07, EMBER, (0.8 + k) * fade);
        for (let i = 0; i < 6; i++) {
          const from = -hd + ((i + (t * 2.2) % 1) / 6) * hd * 2;
          if ((from + hd) / (hd * 2) < k) quick.beam(at(side * hw * 0.72, from - 0.45), at(0, from), 0.07, EMBER, (0.5 + k) * fade);
        }
      }
      quick.beam(at(-hw, hd), at(hw, hd), 0.07, EMBER, (0.8 + k) * fade);
    } else if (kind === "chair-spill") {
      // What hurts is the ground between two rings: one is safe close to it, and far from it.
      const near = zone.inner ?? 0;
      const k = Math.min(1, t / warn);
      for (const [far, count] of [[near, 26], [r, 52]] as const) quick.hoop([x, y + 0.03, z], far, 0.09, EMBER, on ? 2 : 0.8 + k * 0.9, count);
      if (!on) for (let i = 0; i < 26; i++) {
        // Drops of it feel their way outwards.
        const a = (i / 26) * TAU + (i % 2) * 0.05;
        const [from, to] = [near + 0.12, lerp(near + 0.2, r - 0.15, k * (i % 2 ? 0.86 : 1))];
        quick.beam([x + Math.sin(a) * from, y + 0.03, z + Math.cos(a) * from], [x + Math.sin(a) * to, y + 0.03, z + Math.cos(a) * to], i % 2 ? 0.035 : 0.06, EMBER, 0.35 + k * 0.8);
      }
    } else if (kind === "chair-stamp") {
      round(zone, 28);
    } else if (kind === "chair-snap") {
      // Only the next one that shuts is bright and fills; the others are thin lines, so that one sees where to go.
      const next = !on && !w.zones.some((other) => other.kind === kind && other.t < other.warn && other.warn - other.t < warn - t - 1e-6);
      if (on) quick.hoop([x, y + 0.035, z], r, 0.12, EMBER, 1.8 * smooth(lasts, 0.1, t - warn), 24);
      else if (next) {
        quick.hoop([x, y + 0.035, z], r, 0.12, EMBER, 1.8, 26);
        // It fills in its own turn: the first one in all its time, each other one from when the one before has shut.
        const turnOf = Math.min(CHAIRS.every, warn);
        const filled = warn <= CHAIRS.first + 1e-6 ? t / warn : 1 - (warn - t) / turnOf;
        quick.hoop([x, y + 0.03, z], r * Math.max(0.05, filled), 0.07, EMBER, 1.3, 16);
      } else quick.hoop([x, y + 0.025, z], r, 0.04, EMBER, 0.35, 20);
      // It comes up through the paving, opens as far as it can, and shuts.
      const after = t - warn;
      const up = smooth(0.05, 0.5, t) - (after > 0 ? smooth(0.2, lasts, after) : 0);
      const tense = smooth(warn - 0.5, warn - 0.1, t);
      const shut = after < -0.05 ? 0 : Math.min(1, (after + 0.05) / 0.07) ** 2;
      const shiver = on ? 0 : tense * Math.sin(t * 70) * 0.03;
      const hop = shut * 0.35;
      const [px, pz] = [x + Math.sin(turn) * hop, z + Math.cos(turn) * hop];
      const big = 1.12;
      // One that stands between him and the eye keeps down.
      const base = y - 2.2 * (1 - up) - 0.95 * smooth(3, 1.7, Math.hypot(px - eye[0], pz - eye[2])) + Math.sin(Math.min(1, Math.max(0, after + 0.05) / 0.2) * Math.PI) * 0.16;
      place.makeRotationY(turn + shiver).scale(size.set(big, big, big)).setPosition(px, base, pz);
      seats.put(place);
      const swing = lerp(lerp(0, -0.75, smooth(0.35, 0.6, t)) - tense * 0.25, 1.42, shut);
      const hinge = new Matrix4().makeTranslation(...(HINGE as [number, number, number])).multiply(new Matrix4().makeRotationX(swing));
      backs.put(place.multiply(hinge));
    }
  };

  /** Seven thin lines show where the splinters will go, and then seven more between them. */
  const showFan = (foe: Foe<ChairOwn>): void => {
    CANE.shots.forEach((second, n) => {
      const from = n ? CANE.shots[0]! : CANE.locks;
      if (foe.at < from || foe.at > second) return;
      const k = (foe.at - from) / (second - from);
      for (let i = 0; i < CANE.count; i++) {
        const way = foe.own.base + (i - (CANE.count - 1) / 2 + n * 0.5 * foe.own.side) * CANE.fan;
        const far = lerp(2.4, 11, smooth(0, 0.85, k));
        quick.beam([foe.x + Math.sin(way) * 1.9, foe.y + 0.03, foe.z + Math.cos(way) * 1.9], [foe.x + Math.sin(way) * far, foe.y + 0.03, foe.z + Math.cos(way) * far], 0.045, EMBER, 0.35 + k * 1.1);
      }
    });
  };

  /** Out of both cuffs, for as long as it lifts its arms; then all that is left at one blow. */
  const showPour = (foe: Foe<ChairOwn>): void => {
    const runs = smooth(0.5, 0.8, foe.at) * smooth(SPILL.at + 0.25, SPILL.at + 0.05, foe.at) + 0.5 * smooth(2.6, 2.7, foe.at) * smooth(3.5, 3.2, foe.at);
    if (runs < 0.05) return;
    arms.reset();
    pose(arms, "spill", foe.at, { act: "spill", t: foe.at, time: clock, seed: foe.id, way: 0, speed: { ahead: 0, left: 0 }, own: tells(foe) });
    for (const [side, bone] of [[1, "cuffL"], [-1, "cuffR"]] as const) {
      if (foe.at > 2.6 && side < 0) continue; // the other hangs down, empty
      const cuff = arms.point(bone, [WRIST[0] * side, WRIST[1] - 0.42, WRIST[2]]);
      const from = ahead(foe, cuff[2], cuff[0], cuff[1]);
      const middle = Math.hypot(from.x - foe.x, from.z - foe.z) || 1;
      const way = [(from.x - foe.x) / middle, (from.z - foe.z) / middle] as const;
      const high = from.y - foe.y;
      for (let i = 0; i < 5; i++) {
        // Threads of it fall in a bow; each wavers by itself.
        const [off, out] = [(i - 2) * 0.07 + Math.sin(clock * 17 + i * 2) * 0.03, 0.25 + 0.14 * i];
        const at = (k: number): V3 => [from.x + way[0] * out * k + way[1] * off, foe.y + high * (1 - k * k), from.z + way[1] * out * k - way[0] * off];
        for (let n = 0; n < 4; n++) quick.beam(at(n / 4), at((n + 1) / 4 + 0.02), (0.05 - i * 0.006) * runs, i % 2 ? SHEEN : SPIRIT, 0.25);
      }
      if (Math.sin(clock * 40 + side) > 0.2) burst([from.x + way[0] * 0.5, foe.y + 0.06, from.z + way[1] * 0.5], 1, SHEEN, 1.8, 0.05);
    }
  };
  /** A thin wave with a pale crest, then pools that draw together and dry. */
  const showSpills = (dt: number): void => {
    for (const one of spills) one.t += dt;
    spills = spills.filter(({ t }) => t < 4.6);
    for (const { t, at: [x, y, z] } of spills) {
      const edge = lerp(1.2, SPILL.r, Math.min(1, t / SPILL.lasts));
      const high = 0.75 * smooth(SPILL.lasts + 0.22, SPILL.lasts * 0.7, t);
      if (high > 0.02) swells.put(place.makeRotationY(x * 7).scale(size.set(edge, high, edge)).setPosition(x, y + 0.01, z));
      for (let i = 0; i < 24; i++) {
        const a = (i / 24) * TAU + Math.sin(i * 7.3) * 0.1;
        const far = lerp(SPILL.inner + 0.7, SPILL.r - 0.9, ((i * 7) % 24) / 23);
        const wide = (0.55 + 0.35 * Math.sin(i * 4.3) ** 2) * smooth(far - 0.8, far + 0.6, edge) * smooth(4.6, 2.2 + (i % 5) * 0.3, t);
        if (wide > 0.03) pools.put(place.makeRotationY(a).scale(size.set(wide, 1, wide * 1.3)).setPosition(x + Math.sin(a) * far, y + 0.014 + (i % 4) * 0.003, z + Math.cos(a) * far));
      }
    }
  };

  const drag = (foe: Foe<ChairOwn>): void => {
    for (const leg of LEGS) {
      const { x, z } = foe.own.feet[leg];
      const from = dragged.get(leg);
      const to: V3 = [x, foe.y + 0.02, z];
      if (from && Math.hypot(to[0] - from[0], to[2] - from[2]) < 0.35) continue;
      if (from) trails.push({ t: 0, from, to });
      if (from) burst([x, foe.y + 0.1, z], 2, DUST, 2.2, 0.07);
      dragged.set(leg, to);
    }
  };
  const showScars = (dt: number): void => {
    for (const one of [...scars, ...trails, ...loose, ...gusts]) one.t += dt;
    gusts = gusts.filter(({ t }) => t < 0.42);
    for (const { t, at: [x, y, z], heading } of gusts) {
      const [shut, thin] = [smooth(0, 0.1, t), smooth(0.42, 0.08, t)];
      for (const side of [-1, 1]) for (const [far, up] of [[1.7, 1.75], [2.35, 1.35], [2.9, 0.95]] as const) {
        const front = side * lerp(1.1, -0.12, shut);
        const back = front + side * 0.75 * thin;
        for (let i = 0; i < 5; i++) {
          const [a, b] = [heading + lerp(front, back, i / 5), heading + lerp(front, back, (i + 1) / 5)];
          quick.beam([x + Math.sin(a) * far, y + up, z + Math.cos(a) * far], [x + Math.sin(b) * far, y + up, z + Math.cos(b) * far], 0.085 * thin * (1 - i / 5), DUST, 0.75);
        }
      }
    }
    [scars, trails, loose] = [scars.filter(({ t }) => t < 5), trails.filter(({ t }) => t < 4), loose.filter(({ t }) => t < 0.55)];
    for (const { t, at: [x, y, z], r } of scars) {
      const thin = smooth(5, 3.5, t);
      for (let i = 0; i < 9; i++) {
        const a = (i / 9) * TAU + r * 9 + Math.sin(i * 5) * 0.2;
        const [mid, far] = [r * (0.4 + 0.15 * (i % 3)), r * (0.75 + 0.3 * ((i * 4) % 3))];
        const [p, q]: V3[] = [[x + Math.sin(a) * mid, y + 0.02, z + Math.cos(a) * mid], [x + Math.sin(a + 0.22) * far, y + 0.02, z + Math.cos(a + 0.22) * far]];
        quick.beam([x, y + 0.02, z], p!, (0.035 + r * 0.012) * thin, CRACK, 0.2);
        quick.beam(p!, q!, (0.022 + r * 0.008) * thin, CRACK, 0.2);
      }
    }
    for (const { t, from, to } of trails) quick.beam(from, to, 0.07 * smooth(4, 2.8, t), CRACK, 0.2);
    for (const { t, at: [x, y, z], size: big, high, turn } of loose) {
      if (t < 0) continue;
      const k = t / 0.55;
      spin.setFromEuler(new Euler(Math.sin(turn) * k * 2.4, turn, Math.cos(turn) * k * 2.4));
      const wide = big * smooth(0, 0.12, k) * smooth(1, 0.85, k);
      setts.put(place.compose(spot.set(x, y + Math.sin(k * Math.PI) * high, z), spin, size.set(wide, wide, wide)));
    }
  };

  return {
    draws: ["chair-splinter", "chair-stab", "chair-sit", "chair-dust", "chair-clap", "chair-ram", "chair-stamp", "chair-snap", "chair-spill"],
    show({ w, k, eye }) {
      const dt = Math.max(0, w.time - (clock || w.time));
      clock = w.time;
      for (const one of later) if ((one.t -= dt) <= 0) one.run();
      later = later.filter(({ t }) => t > 0);
      for (const thing of things) thing.clear();
      for (const bolt of w.bolts) if (bolt.kind === "chair-splinter") showBolt(bolt, k);
      for (const zone of w.zones) if (zone.kind.startsWith("chair-")) showZone(zone, w, eye);
      for (const foe of w.foes) {
        if (foe.who !== "chair") continue;
        const { aim } = foe.own as ChairOwn;
        const wet = (foe.own as ChairOwn).painted;
        // The paint strikes somebody whom nobody had seen, and then drips off him.
        if (wet > painted + 1) {
          for (const [up, much] of [[3.7, 16], [3, 22], [2.3, 14]] as const) {
            const at = ahead(foe, -0.2, 0, up);
            burst([at.x, at.y, at.z], much, WET, 4.2, 0.12);
          }
          sound("boss-hand", ahead(foe, 0), 1.2, 0.7);
        } else if (wet > 0 && Math.floor(wet * 7) !== Math.floor(painted * 7) && wet < PAINTED.seconds - 0.3) {
          const at = ahead(foe, 0.75, Math.sin(clock * 31) * 0.25, 1.9);
          burst([at.x, at.y, at.z], 1, WET, 0.5, 0.07);
        }
        painted = wet;
        if (foe.attack === "spill") showPour(foe as Foe<ChairOwn>);
        if (foe.attack === "scrape" && foe.at >= SCRAPE.rams && foe.at < SCRAPE.ends + 0.05) drag(foe as Foe<ChairOwn>);
        else dragged.clear();
        const { phase } = foe.own as ChairOwn;
        if (phase > 0 && (crumbs -= dt) <= 0) {
          // Worn as it is, it sheds straw, and in the end sparks.
          crumbs = phase > 1 ? 0.22 : 0.5;
          const at = ahead(foe, 0.1, Math.sin(clock * 37) * 0.3, foe.attack === "sit" ? 2 : 2.9);
          if (!(foe.attack === "sit" && foe.at > SIT.jumps && foe.at < SIT.lands)) burst([at.x, at.y, at.z], 1, phase > 1 && Math.sin(clock * 53) > 0 ? C.spark : C.straw, 0.8, 0.05);
        }
        if (foe.attack === "cane") showFan(foe as Foe<ChairOwn>);
        if (foe.attack === "sit" && aim && foe.at > SIT.jumps && foe.at < SIT.lands) shadow.at(aim.x, aim.y + 0.02, aim.z, foe.heading, lerp(0.7, 2.3, smooth(SIT.jumps, SIT.lands, foe.at)));
      }
      if (!w.foes.some(({ who }) => who === "chair")) painted = 0;
      showScars(dt);
      showSpills(dt);
      for (const thing of things) thing.show();
    },
    happen(event, w) {
      if (event.kind === "own") {
        if (event.what === "chair-foot") {
          sound("stone", event, event.loud ?? 0.6, 0.62);
          burst([event.x, event.y + 0.05, event.z], 2, DUST, 1.2, 0.06);
          return true;
        }
        if (event.what === "chair-breaks") {
          // The hoop bursts, and its cane flies in all directions.
          sound("boss-snap", event, 1.6, 0.8);
          sound("boss-up", event, 1.4, 0.8);
          const at: V3 = [event.x, event.y, event.z];
          burst(at, 34, C.straw, 6, 0.08);
          burst(at, 16, C.pale, 7, 0.11);
          const foe = w.foes.find(({ who, attack }) => who === "chair" && attack === BREAKS.act) as Foe<ChairOwn> | undefined;
          if (foe && foe.own.phase > 1) burst([foe.own.feet.FR.x, foe.y + 1.4, foe.own.feet.FR.z], 12, C.pale, 4, 0.08);
          heave(w, { x: event.x, y: event.y - 3.4, z: event.z }, 1.6, 0.5);
          shake(1.4);
          return true;
        }
        return;
      }
      if (event.kind === "bolt" && event.bolt === "chair-splinter") {
        if (event.what === "thrown") {
          // Seven leave at once, and are heard as one.
          if (clock - thrown > 0.2) sound("boss-strings", event, 1.2, 1.5);
          thrown = clock;
        } else {
          sound("stone", event, 0.45, 1.5);
          burst([event.x, event.y, event.z], 4, C.straw, 2.6, 0.05);
        }
        return true;
      }
      if (event.kind === "zone" && event.zone.startsWith("chair-")) {
        if (event.zone === "chair-snap") {
          sound("teeth-bite", event, 1.5, 0.62);
          sound("slash", event, 0.8, 0.7);
          burst([event.x, event.y + 0.6, event.z], 9, C.pale, 3.4, 0.07);
          shake(0.35);
        }
        return true;
      }
      if (event.kind === "rise" && event.who === "chair") {
        // The scene in which he meets it has stones, straw and sounds of its own.
        if (w.meet) return;
        const body = ahead(event, 0);
        soon(0.15, () => sound("boss-creak", body, 0.9, 1.3));
        // One leg after another unfolds and stamps, and at last all of its weight comes down.
        for (const leg of LEGS) soon(UNFOLDS[leg] + 0.3, () => {
          const foot = ahead(event, HOME[leg][1], HOME[leg][0]);
          sound("stone", foot, 1.3, 0.7);
          sound("boss-creak", foot, 1.1, 0.8 + UNFOLDS[leg] * 0.25);
          heave(w, foot, 0.35, 0.45);
          burst([foot.x, foot.y + 0.1, foot.z], 9, DUST, 3, 0.09);
          shake(0.45);
        });
        soon(2.3, () => sound("boss-sweep", body, 1.4, 0.75));
        soon(2.38, () => burst([body.x, body.y + 3, body.z], 26, DUST, 4.5, 0.09));
        soon(2.66, () => {
          sound("pursuer-slam", body, 1.3, 0.7);
          for (const far of [1.2, 2, 2.8]) heave(w, body, far, 0.5, far * 0.05);
          scars.push({ t: 0, at: [body.x, body.y, body.z], r: 1.5 });
          shake(1.4);
        });
        return;
      }
      if (event.kind === "fall" && event.who === "chair") {
        // Each leg that gives way knocks, the seat strikes the ground, and then the chair falls over.
        const ground = { x: event.x, y: event.y, z: event.z };
        for (const [second, name, loud, pace, much] of [[0.84, "stone", 1.1, 0.8, 5], [1.08, "stone", 1.1, 0.7, 5], [1.52, "pursuer-slam", 1.3, 0.8, 16], [2.0, "boss-land", 1.4, 1.1, 20], [2.28, "stone", 1.2, 0.6, 8]] as const) soon(second, () => {
          sound(name, ground, loud, pace);
          burst([ground.x, ground.y + 0.1, ground.z], much, DUST, 3.4, 0.1);
          shake(much * 0.06);
        });
        soon(3.32, () => {
          sound("boss-sweep", ground, 0.7, 0.6);
          burst([ground.x, ground.y + 0.6, ground.z], 6, DUST, 1.4, 0.08);
        });
        return;
      }
      if (event.kind !== "attack" || event.who !== "chair") return;
      const at = { x: event.x, y: event.y, z: event.z };
      if (!event.blow) {
        sound("boss-creak", at, 1.6, { stab: 1.15, sit: 0.75, sleeves: 0.95, scrape: 1.3, cane: 1.05, chairs: 0.85, spill: 0.7, breaks: 0.6 }[event.attack] ?? 1);
        if (event.attack === "sit") {
          soon(SIT.jumps, () => sound("boss-up", at, 1.5, 0.85));
          soon(SIT.jumps, () => burst([at.x, at.y + 0.1, at.z], 18, DUST, 4, 0.12));
          soon(4.3, () => sound("pursuer-step", at, 1.4, 0.8));
        }
        if (event.attack === "sleeves") soon(0.62, () => sound("boss-whirl", at, 0.5, 0.7));
        if (event.attack === "spill") {
          soon(0.55, () => sound("wave", at, 0.7, 1.7));
          soon(2.62, () => sound("wave", at, 0.3, 2.1));
        }
        if (event.attack === "scrape") soon(0.55, () => sound("teeth-chatter", at, 1.6, 0.65));
        if (event.attack === "chairs") {
          soon(1.1, () => sound("boss-tangled", at, 1.2, 0.8));
          // At the end it shakes out one cuff and then the other.
          for (const [second, side] of [[3.68, 1], [4.0, -1]] as const) soon(second, () => {
            const foe = w.foes.find(({ id }) => id === event.id);
            if (foe?.attack !== "chairs") return;
            const cuff: V3 = [foe.x + Math.cos(foe.heading) * 2 * side, foe.y + 1.1, foe.z - Math.sin(foe.heading) * 2 * side];
            burst(cuff, 7, DUST, 1.6, 0.08);
            sound("boss-sweep", { x: cuff[0], y: cuff[1], z: cuff[2] }, 0.5, 1.5);
          });
        }
        return true;
      }
      if (event.attack === "stab") {
        scars.push({ t: 0, at: [at.x, at.y, at.z], r: 0.75 + (at.x * 7 % 1) * 0.1 });
        heave(w, at, 0.45, 0.7);
        heave(w, at, 0.9, 0.35, 0.05);
        sound("pursuer-slam", at, 0.8, 1.5);
        sound("stone", at, 1.4, 0.8);
        burst([at.x, at.y + 0.1, at.z], 16, DUST, 4.5, 0.1);
        shake(0.6);
        return true;
      }
      if (event.attack === "sleeves") {
        sound("boss-sweep", at, 1.6, 0.9);
        sound("slash", at, 1.3, 0.55);
        burst([at.x, at.y + 0.2, at.z], 10, DUST, 3.6, 0.1);
        // Scraps and threads fly out of the cuffs.
        burst([at.x, at.y + 0.3, at.z], 12, C.worn, 3, 0.05);
        const foe = w.foes.find(({ id }) => id === event.id);
        if (foe) gusts.push({ t: 0, at: [foe.x, foe.y, foe.z], heading: foe.heading });
        shake(0.5);
        return true;
      }
      if (event.attack === "spill") {
        const foe = w.foes.find(({ id }) => id === event.id);
        if (foe) spills.push({ t: 0, at: [foe.x, foe.y, foe.z] });
        sound("wave", at, 1.5, 1.15);
        sound("boss-sweep", at, 1, 0.7);
        burst([at.x, at.y + 0.4, at.z], 26, SHEEN, 5, 0.08);
        shake(0.7);
        return true;
      }
      if (event.attack === "cane") {
        burst([at.x, at.y, at.z], 14, C.straw, 4, 0.06);
        shake(0.3);
        return true;
      }
      if (event.attack === "sit") scars.push({ t: 0, at: [at.x, at.y, at.z], r: 1.9 });
      if (event.attack === "chairs") scars.push({ t: 0, at: [at.x, at.y, at.z], r: 1.3 });
      if (event.attack === "chairs") for (const far of [0.7, 1.4]) heave(w, at, far, 0.6, far * 0.06);
      // The ring on the ground throws the paving up as it passes.
      if (event.attack === "sit") for (let far = SIT.ring.r; far < SIT.ring.r + SIT.ring.fast * SIT.ring.lasts; far += 0.55) heave(w, at, far, 0.55, (far - SIT.ring.r) / SIT.ring.fast);
      // It sits down, or stamps, or stops with all its weight: the page's own thump and dust are right for that.
      shake(event.attack === "sit" ? 2 : 1.1);
      return;
    },
  };
};
