import { HUSH, masque } from "../../../src/levels/foes/masque";
import { type Look, type PaintMesh, type Vec3 } from "../../../src/ui/campaign/town/mesh";
import { type Bone, type Creature, facet, lerp, loft, type Part, ring, smooth, through } from "../../arena/creatures/rig";
import type { Effects } from "../things";
import { acts, face as medal, piece, SIDES, TURN as TAU } from "./opera-chamber";
import { C, jewel } from "./opera-pit";

const { tune } = masque;
const bones: Bone[] = [
  { name: "face", at: [0, 0.73, 0] }, { name: "jaw", parent: "face", at: [0, 0.48, 0] },
  { name: "moon", parent: "face", at: [0, 0.94, 0] },
];
for (const s of SIDES) {
  bones.push({ name: `cord${s}`, parent: "face", at: [s * 0.49, 0.72, -0.05] });
  bones.push({ name: `silk${s}`, parent: `cord${s}`, at: [s * 0.49, 0.31, -0.05] });
}

// Height, half width, centre depth, depth at the temple and back of the lacquer shell.
const rows = [
  [0.25, 0.08, 0.17, 0.1, 0.05], [0.34, 0.21, 0.23, 0.04, -0.02], [0.43, 0.31, 0.233, -0.01, -0.085],
  [0.46, 0.33, 0.231, -0.01, -0.09], [0.54, 0.38, 0.247, -0.02, -0.105], [0.62, 0.42, 0.26, -0.02, -0.11],
  [0.72, 0.45, 0.235, -0.02, -0.119], [0.81, 0.46, 0.25, -0.015, -0.12], [0.91, 0.445, 0.22, -0.02, -0.115],
  [1.01, 0.39, 0.19, -0.015, -0.1], [1.08, 0.23, 0.14, 0, -0.07],
] as const;

/** Decorations follow the bowed cheeks rather than lying on a plane in front. */
function surface(x: number, y: number, raise: number): Vec3 {
  const i = rows.findIndex(([h]) => h >= y);
  const a = rows[Math.max(0, i - 1)]!, b = rows[i]!;
  const k = (y - a[0]) / (b[0] - a[0] || 1);
  const w = lerp(a[1], b[1], k), centre = lerp(a[2], b[2], k);
  return [x, y, centre + (lerp(a[3], b[3], k) - centre) * (x / w) ** 2 + raise];
}

type Point = readonly [x: number, y: number];
function stripe(mesh: PaintMesh, path: readonly Point[], r: number, look: Look, raise = 0.009): void {
  mesh.wire(path.map(([x, y]) => surface(x, y, raise)), r, look, 5);
}

function crown(mesh: PaintMesh): void {
  // Two tapered horns of one crescent. The right one is broken short.
  for (const s of SIDES) {
    const sweep = [
      [0, 1.003, 0.075], [0.21, 1.01, 0.085], [0.36, 1.043, 0.093], [0.449, 1.1, 0.082],
      [0.488, 1.183, 0.054], [0.487, s > 0 ? 1.302 : 1.206, 0.026], [s > 0 ? 0.44 : 0.46, s > 0 ? 1.4 : 1.243, 0.002],
    ] as const;
    const edge = (side: number, z: number) => sweep.map(([x, y, half], i): Vec3 => {
      const a = Math.min(Math.PI / 2, i * i * 0.075);
      return [s * (x + side * half * Math.sin(a)), y - side * half * Math.cos(a), z];
    });
    const outer = edge(1, 0.08), inner = edge(-1, 0.08), back = edge(1, -0.105), inside = edge(-1, -0.105);
    for (let i = 0; i < sweep.length - 1; i++) {
      mesh.twoSided(outer[i]!, outer[i + 1]!, inner[i + 1]!, inner[i]!, C.brass);
      mesh.twoSided(back[i]!, back[i + 1]!, inside[i + 1]!, inside[i]!, C.violet);
      mesh.twoSided(inner[i]!, inner[i + 1]!, inside[i + 1]!, inside[i]!, C.bronze);
      mesh.twoSided(outer[i]!, outer[i + 1]!, back[i + 1]!, back[i]!, C.plum);
    }
    mesh.wire(inner.slice(0, 6), 0.012, C.polish);
    mesh.wire(edge(0, 0.085).slice(0, 6), 0.019, C.wine, 6);
    medal(mesh, s * 0.436, 1.092, [[0.06, 0.056], [0.108, 0.048], [0.118, 0.025]], C.red, 8);
  }
}

function parts(): Part[] {
  const list: Part[] = [];
  const face = piece(list, "face"), jaw = piece(list, "jaw"), hot = piece(list, "face", "threat");
  const profile = rows.map(([y, w, , edge, back]) => {
    const row = Array.from({ length: 17 }, (_, i) => surface(w * (i / 8 - 1), y, 0));
    for (let i = 1; i < 8; i++) {
      const x = 1 - i / 4;
      row.push([w * x, y, back + (edge - back) * x * x]);
    }
    return row;
  });
  const porcelain = (_: number, i: number) => i >= 16 ? C.plum : i <= 1 || i >= 14 ? C.parchment : C.ivory;
  loft(jaw, profile.slice(0, 3), porcelain);
  loft(face, profile.slice(3), porcelain);
  // The lining stretches from the fixed cheek rim to the moving jaw, closing the back too.
  const lining = piece(list, "face");
  list[list.length - 1]!.bend = ([, y]) => ({ bone: "jaw", share: y < 0.445 ? 1 : 0 });
  loft(lining, profile.slice(2, 4), (i, j) => j >= 6 && j <= 9 ? C.ink : porcelain(i, j), "none");
  stripe(hot, [[-0.123, 0.444], [-0.066, 0.442], [0, 0.44], [0.066, 0.442], [0.123, 0.444]], 0.011, C.fire);
  stripe(face, [[-0.19, 0.48], [-0.09, 0.46], [-0.051, 0.477], [0, 0.467], [0.051, 0.477], [0.09, 0.46], [0.19, 0.48]], 0.019, C.wine);
  stripe(jaw, [[-0.18, 0.422], [-0.09, 0.409], [0, 0.397], [0.09, 0.409], [0.18, 0.422]], 0.023, C.red);
  const tip: Vec3 = [0, 0.562, 0.35];
  for (const s of SIDES) {
    const wing = surface(s * 0.083, 0.546, 0.006), bridge = surface(0, 0.795, 0.008), base = surface(0, 0.516, 0.008);
    facet(face, tip, s > 0 ? wing : bridge, s > 0 ? bridge : wing, s > 0 ? C.ivory : C.parchment);
    facet(face, tip, s > 0 ? base : wing, s > 0 ? wing : base, C.parchment);
    // Painted almond-shaped voids with one burning slit in each.
    for (let i = 0; i < 12; i++) {
      const eye = (j: number, sign: number): Vec3 => {
        const k = j / 12;
        return surface(s * (0.057 + 0.341 * k), 0.68 + 0.077 * k + sign * Math.sin(Math.PI * k) * 0.084, 0.013);
      };
      const a = s > 0 ? i : i + 1, b = s > 0 ? i + 1 : i;
      face.quad(eye(a, -1), eye(b, -1), eye(b, 1), eye(a, 1), C.ink, [0, 0, 1]);
      face.bar(eye(i, 1), eye(i + 1, 1), 0.013, C.wine);
    }
    stripe(hot, [[s * 0.181, 0.699], [s * 0.21, 0.702], [s * 0.23, 0.715], [s * 0.269, 0.729]], 0.015, C.fire, 0.022);
    stripe(face, [[s * 0.082, 0.793], [s * 0.176, 0.853], [s * 0.248, 0.876], [s * 0.333, 0.864], [s * 0.409, 0.83]], 0.021, C.ink);
    stripe(face, [[s * 0.205, 0.636], [s * 0.211, 0.583], [s * 0.209, 0.515]], 0.014, C.wine);
    const x = s * 0.49;
    medal(face, x, 0.774, [[-0.13, 0.044], [-0.09, 0.08], [0.02, 0.073], [0.05, 0.052]], C.brass, 10);
    medal(face, x, 0.774, [[0.049, 0.043], [0.065, 0.023]], C.wine, 8);
    const cord = piece(list, `cord${s}`), silk = piece(list, `silk${s}`);
    cord.bar([x, 0.737, -0.05], [x, 0.304, -0.05], 0.018, C.bronze);
    for (const y of [0.329, 0.608, 0.68]) cord.lathe(x, y, -0.05, [[0.014, -0.045], [0.04, 0], [0.014, 0.045]], C.brass, 8);
    silk.lathe(x, 0, -0.05, [[0.044, 0.242], [0.071, 0.251], [0.062, 0.302], [0.026, 0.335]], C.brass, 12);
    const fringe = [[0, 0.1], [0.059, 0.091], [0.174, 0.063], [0.226, 0.064], [0.261, 0.044]] as const;
    loft(silk, fringe.map(([h, r]) => ring([x, h, -0.05], r, r * 1.24, 16)), (i, j) => i === 0 ? C.velvet : j % 2 ? C.red : C.wine);
  }
  stripe(face, [[-0.336, 1.027], [-0.228, 0.927], [-0.262, 0.899], [-0.194, 0.801], [-0.259, 0.742]], 0.01, C.ink);
  stripe(face, [[-0.228, 0.927], [-0.16, 0.913], [-0.113, 0.855]], 0.005, C.bronze);
  stripe(face, [[0.387, 0.678], [0.301, 0.62], [0.337, 0.589], [0.238, 0.541], [0.258, 0.463]], 0.01, C.ink);
  stripe(face, [[0.301, 0.62], [0.241, 0.6], [0.192, 0.557]], 0.006, C.bronze);
  stripe(jaw, [[0.25, 0.429], [0.12, 0.394], [0.157, 0.359], [0.063, 0.329]], 0.009, C.ink);
  crown(piece(list, "moon"));
  jewel(list, "face", face, 0.937, 0.225, 0.095, 4);
  return list;
}

export const loose = /^(silk|cord)/;
export const creature: Creature = {
  name: "masque", height: 1.4, shadow: 0.5, parts, bones, acts: acts(tune, "drift", 1.8, "seal", 1),
  pose(rig, act, t, { time, seed, speed }) {
    const beat = time * 2.65 + seed;
    const inhale = act === "windup" ? through([[0, 0], [0.12, -0.22], [0.52, 1], [0.68, 1], [0.8, -0.55]], t)
      : act === "seal" ? through([[0, -0.55], [0.12, -0.79], [0.38, 0]], t) : 0;
    const droop = act === "rest" ? smooth(0, 0.42, t) * smooth(tune.rest, 1.13, t) : 0;
    const hit = act === "flinch" || act === "stagger" ? Math.sin(smooth(0, act === "flinch" ? tune.flinch : tune.stagger, t) * Math.PI) : 0;
    const gone = act === "death" ? smooth(0, 0.87, t) : 0;
    const birth = act === "rise" ? 1 - smooth(0, tune.rise, t) : 0;
    rig.move("face", 0, 0.033 * Math.cos(beat) + 0.15 * inhale - 0.42 * gone - 1.53 * birth, -0.06 * inhale);
    rig.turn("face", -0.33 * inhale + 0.25 * droop + hit * 0.29, 0.06 * Math.sin(beat) + 2.9 * birth, 0.058 * Math.cos(beat) - 0.29 * hit + 1.47 * gone);
    rig.turn("jaw", 0.038 + 0.027 * Math.sin(beat * 2) + 0.83 * Math.max(0, inhale) + 0.41 * droop + gone);
    rig.turn("moon", -0.16 * hit + 0.08 * inhale + 0.62 * gone);
    for (const s of SIDES) {
      const drag = speed.ahead * 0.11, trail = -0.12 * speed.left;
      rig.turn(`cord${s}`, drag + 0.105 * Math.sin(beat + s) + 0.39 * inhale, 0, trail + s * (0.13 + 0.82 * inhale + 0.09 * Math.sin(beat)));
      rig.turn(`silk${s}`, drag * 0.3 + 0.13 * Math.sin(beat - 0.7 + s), 0, s * (0.22 * Math.cos(beat + 1) - 0.53 * inhale));
    }
  },
  glow(act, t) {
    const threat = act === "windup" ? 0.66 + smooth(0, 0.66, t) * 1.4 : act === "seal" ? 2 * smooth(tune.lunge, 0, t) : 0.06;
    return { weak: act === "rest" || act === "stagger" ? 1.85 : 1.21, threat, gone: act === "death" ? smooth(0.14, 1, t) : 0 };
  },
};

/** A pair of bars closes across the mouth of each seal. */
export const effects: Effects = ({ quick, sound, burst }) => ({
  draws: [HUSH],
  show({ w }) {
    for (const zone of w.zones) {
      if (zone.kind !== HUSH) continue;
      const { x, y, z, t, warn, lasts } = zone;
      const at: Vec3 = [x, y + 0.039, z];
      const r = zone.r!, fill = smooth(0, warn, t), hot = t < warn ? 0.9 : 1.55;
      quick.hoop(at, r, 0.074, C.fire.color, hot, 24);
      quick.hoop(at, r * (0.34 + fill * 0.56), 0.12, C.fire.color, hot, 16, 0, TAU * (1 - Math.max(0, t - warn) / lasts));
      for (const s of SIDES) quick.box([x, y + 0.046, z + s * (1 - fill) * 0.52], [1.38, 0.039, 0.09], C.fire.color, hot, [0, s * 0.71, 0]);
    }
  },
  happen(e) {
    if (e.kind === "windup" && e.who === "masque") {
      sound("boss-strings", e, 0.87, 1.35);
      return true;
    }
    if (e.kind === "zone" && e.zone === HUSH) {
      sound("boss-snare", e, 0.78, 1.3);
      burst([e.x, e.y + 0.08, e.z], 13, C.fire.color, 3, 0.055);
      return true;
    }
  },
});
