import { PaintMesh, type Vec3 } from "../../../src/ui/campaign/town/mesh";
import { type Bone, loft, type Part, ring } from "../../arena/creatures/rig";
import { knob, paint, SIDES, T, tube, TURN } from "./terror-kit";

export const iron = paint("#403d45");
const edge = paint("#796c60");
const oxide = paint("#55392e");
const patina = paint("#96704b");
const smoked = paint("#d67624");
const bright = paint("#ffcb58");

export function part(list: Part[], bone: string, lit: Part["lit"] = "plain"): PaintMesh {
  const mesh = new PaintMesh();
  list.push({ bone, lit, mesh });
  return mesh;
}

/** The same hot glass survives both shells. Only the glass is a target. */
export function lantern(list: Part[], bone: string, [x, y, z]: Vec3, depth: number): void {
  const metal = part(list, bone);
  const glass = part(list, bone, "weak");
  const profile = [[-0.25, 0.105], [-0.17, 0.19], [-0.04, 0.233], [0.085, 0.22], [0.19, 0.17], [0.25, 0.09]] as const;
  loft(glass, profile.map(([h, r]) => ring([x, y + h, z], r, r * depth, 12)), (i, j) =>
    i === 0 || i === 4 ? smoked : (j + 1) % 3 === 0 ? T.amber : bright);
  for (const s of SIDES) {
    const at = y + s * 0.25;
    metal.lathe(x, at, z, [[0.08, -0.035], [0.155, -0.02], [0.155, 0.02], [0.08, 0.035]], patina, 8);
  }
  for (let i = 0; i < 6; i++) {
    const a = ((i + 0.5) / 6) * TURN;
    tube(metal, profile.map(([h, r]) => [x + Math.sin(a) * (r + 0.009), y + h, z + Math.cos(a) * (r * depth + 0.009)]), [0.018, 0.014, 0.012, 0.012, 0.014, 0.018], T.bronze, 4);
  }
}

export const stilts = SIDES.flatMap((s) => SIDES.map((d) => ({
  s, d, upper: `post${s}:${d}`, lower: `stilt${s}:${d}`,
  hip: [s * 0.9, 1.7, 1.32 * d - 0.1] as Vec3, knee: [s * 1.55, 1.11, d * 1.87] as Vec3,
  foot: [s * 1.25, 0.05, d * 2.14] as Vec3,
})));
export const locks = [
  { name: "piece-left", at: [1.02, 1.8, -0.1] }, { name: "piece-right", at: [-1.02, 1.8, -0.1] },
  { name: "piece-foot", at: [0, 1.62, -1.55] },
] as const;
export const bedBones: Bone[] = [
  { name: "bed", at: [0, 1.7, -0.1] }, { name: "arch", parent: "bed", at: [0, 1.8, 1.26] },
  { name: "heart", parent: "arch", at: [0, 3.52, 1.08] }, { name: "linen", parent: "bed", at: [0, 1.8, 0] },
  ...locks.map((lock) => ({ ...lock, parent: "bed" })),
  ...SIDES.map((s) => ({ name: `bars${s}`, parent: "arch", at: [0.9 * s, 1.8, 1.26] as Vec3 })),
  ...stilts.flatMap(({ upper, lower, hip, knee, foot }) => [
    { name: upper, parent: "bed", at: hip }, { name: lower, parent: upper, at: knee },
    { name: `sole${lower}`, parent: lower, at: foot },
    { name: `drape${upper}`, parent: "bed", at: [hip[0], 4.33, hip[2]] as Vec3 },
  ]),
];

function latch(list: Part[], { name, at: [x, y, z] }: typeof locks[number]): void {
  const body = part(list, name);
  const face = part(list, name, "weak");
  const here = (u: number, v: number, out: number): Vec3 => x ? [x + Math.sign(x) * out, y + v, z + u] : [u, y + v, z - out];
  const plate = (m: PaintMesh, w: number, h: number, d: number, away: number, look: typeof iron): void => {
    const [a, b, c] = here(0, -h / 2, away);
    m.box(a, b, c, x ? d : w, h, x ? w : d, look, "");
  };
  body.wire([here(-0.08, 0, 0), here(-0.08, 0.18, 0), here(-0.045, 0.22, 0), here(0.045, 0.22, 0), here(0.08, 0.18, 0), here(0.08, 0, 0)], 0.025, patina, 5);
  plate(body, 0.27, 0.25, 0.17, -0.03, T.bronze);
  plate(body, 0.246, 0.23, 0.12, 0.016, T.brass);
  plate(face, 0.195, 0.178, 0.024, 0.08, T.amber);
  body.bar(here(0, 0.021, 0.092), here(0, 0.021, 0.1), 0.035, T.black, 7);
  body.box(...here(0, -0.047, 0.105), 0.032, 0.082, 0.032, T.black, "");
}

export function frame(list: Part[]): void {
  const bed = part(list, "bed");
  for (const { s, d, upper, lower, hip, knee, foot } of stilts) {
    const [x, , z] = hip;
    const top = part(list, upper);
    tube(top, [hip, [x, 1.48, z], [s * 0.96, 1.4, z + d * 0.06], knee], [0.08, 0.053, 0.046, 0.062], iron, 7);
    knob(top, knee, [0.109, 0.102, 0.105], iron, 8);
    top.bar([s * 1.63, 1.11, knee[2]], [s * 1.65, 1.11, knee[2]], 0.058, patina, 8);
    const shin = part(list, lower);
    tube(shin, [knee, [1.48 * s, 0.98, d * 1.9], [1.1 * s, 0.48, d * 1.98], [s * 1.09, 0.37, d * 2], foot], [0.067, 0.049, 0.04, 0.045, 0.046], (i, j) => j === 1 ? edge : i === 3 ? oxide : iron, 7);
    part(list, `sole${lower}`).lathe(foot[0], 0, foot[2], [[0.06, 0], [0.06, 0.035], [0.05, 0.095]], iron, 8);
    bed.bar([x, 1.58, z], [x, 4.66, z], 0.045, iron, 8);
    for (const h of [1.6, 1.78, 2.27, 4.32, 4.57]) {
      bed.lathe(x, h, z, [[0.044, -0.044], [0.078, 0], [0.044, 0.044]], h === 4.57 ? patina : edge, 5);
    }
    knob(bed, [x, 4.71, z], [0.096, 0.09, 0.096], patina, 8);
  }
  for (const s of SIDES) {
    for (const h of [1.62, 1.75, 4.31]) {
      bed.box(s * 0.9, h, -0.1, 0.102, h === 1.62 ? 0.14 : 0.06, 2.8, h === 1.62 ? oxide : iron, "");
      bed.box(0, h, 1.35 * s - 0.1, 1.8, h === 1.62 ? 0.14 : 0.06, 0.1, h === 1.62 ? oxide : iron, "");
    }
    for (let i = 0; i < 4; i++) {
      const x = s * (0.12 + 0.205 * i), z = -0.1 + (i - 1.5) * 0.27 + s * 0.54;
      bed.wire(Array.from({ length: 10 }, (_, j) => [x + 0.052 * Math.cos(j * 2.1), 1.805 - 0.04 * j, z + 0.05 * Math.sin(j * 2.1)]), 0.012, edge, 3);
    }
  }
  for (let i = -4; i <= 4; i++) bed.box(0, 1.663, -0.1 + i * 0.292, 1.8, 0.064, 0.117, T.woodDark, "");
  bed.bar([-0.9, 2.28, -1.45], [0.9, 2.28, -1.45], 0.033, edge, 6);
  for (let i = -5; i <= 5; i++) bed.bar([0.15 * i, 1.79, -1.45], [0.15 * i, 2.29, -1.45], 0.018, iron);
  const arch = part(list, "arch");
  const crest = (x: number) => 3.16 + 0.38 * Math.sqrt(Math.max(0, 1 - (x / 0.9) ** 2));
  for (const h of [0, -0.09]) arch.wire(Array.from({ length: 17 }, (_, j) => {
    const x = (j - 8) * 0.1125;
    return [x, crest(x) + h, 1.26];
  }), h ? 0.014 : 0.033, h ? patina : iron);
  for (const s of SIDES) {
    const bars = part(list, `bars${s}`);
    for (let j = 1; j <= 4; j++) {
      const x = j * s * 0.19;
      bars.wire([[x, 1.78, 1.26], [x, 2.16, 1.26], [x + s * 0.09, 2.49, 1.26], [x + s * 0.08, 2.78, 1.26], [x, 3.11, 1.26], [x, crest(x), 1.26]], 0.021, iron);
    }
    bars.wire(Array.from({ length: 13 }, (_, i) => [s * (0.27 + 0.008 * i * Math.cos(i * 0.59)), 2.92 + 0.014 * i * Math.sin(i * 0.59), 1.265]), 0.012, patina);
  }
  arch.wire([[0, 3.54, 1.26], [0, 3.52, 1.08], [0, 2.87, 1.08]], 0.018, T.bronze);
  lantern(list, "heart", [0, 2.62, 1.08], 0.76);
  locks.forEach((lock) => latch(list, lock));
}
