import { blend, FINE_STROKES, hex, type PaintMesh, type Rgb, scale, Skin, type Vec3 } from "../../../src/ui/campaign/town/mesh";
import { facet, smooth } from "../../arena/creatures/rig";
import { place, SIDES, TURN } from "./terror-kit";
import { chance, flesh, HEAD, hide, hill, LINEN, shadeOf } from "./warder-bones";

/** The face of the Night-Nurse: a doll's, of matt, warm china with wide dark holes for eyes, cracked at the temple. It lies on its side, its crown to her left. */

const looks = place(HEAD, [0.15, 0.08, -Math.PI / 2 + 0.08]);
const lookAt = (x: number, y: number, z: number): Vec3 => { const [a, b] = [looks(0, 0, 0), looks(x, y, z)]; return [b[0] - a[0], b[1] - a[1], b[2] - a[2]]; };
/** The upper edge of her mask bows towards the crown. */
const bow = (x: number): number => 0.14 * Math.max(0, 1 - (x / 0.85) ** 2);

/** How far she stands out at a place, -1 to 1 across and from chin to crown: brow, sockets, nose, cheeks, mouth and chin. */
function relief(x: number, y: number): number {
  const side = Math.abs(x);
  const dome = 0.1 * Math.sqrt(Math.max(0, 1 - x * x * 0.9)) * Math.sqrt(Math.max(0, 1 - y * y * 0.74));
  const bridge = smooth(0.46, -0.16, y) * smooth(-0.37, -0.2, y);
  const nose = 0.034 * bridge * hill(x, 0, 0.115 + 0.055 * smooth(0.05, -0.22, y)) + 0.01 * hill(side, 0.17, 0.07) * hill(y, -0.21, 0.08);
  const sockets = -0.021 * hill(side, 0.4, 0.21) * hill(y, 0.16, 0.13) - 0.01 * hill(side, 0.17, 0.07) * hill(y, 0.12, 0.14) + 0.009 * hill(side, 0.41, 0.15) * hill(y, 0.16, 0.08);
  const brow = 0.008 * hill(side, 0.36, 0.26) * hill(y, 0.4, 0.09);
  const cheeks = 0.011 * hill(side, 0.55, 0.22) * hill(y, -0.12, 0.17) - 0.009 * hill(side, 0.5, 0.16) * hill(y, -0.5, 0.17);
  const mouth = 0.013 * hill(x, 0, 0.27) * hill(y, -0.56, 0.17) - 0.006 * hill(x, 0, 0.05) * hill(y, -0.4, 0.06) - 0.007 * hill(x, 0, 0.26) * hill(y, -0.74, 0.05) + 0.015 * hill(x, 0, 0.23) * hill(y, -0.92, 0.12);
  return dome + nose + sockets + brow + cheeks + mouth;
}
const on = (x: number, y: number, out = 0): Vec3 => looks(x * 0.141, y * 0.16 - 0.008, relief(x, y) + 0.02 + out);

/** An almond about her eye, `k` times as large, a little lower at the nose; its upper half is the higher one. */
const EYE = { x: 0.41, y: 0.165, wide: 0.27 } as const;
const almond = (s: number, k: number, out: number, lid = 0): Vec3[] => Array.from({ length: 11 }, (_, i): Vec3 => {
  const [c, n] = [Math.cos((i / 10) * TURN), Math.sin((i / 10) * TURN)];
  const up = Math.sign(n) * Math.abs(n) ** 1.3 * (n > 0 ? 0.165 : 0.135) * k;
  return on(s * EYE.x + c * EYE.wide * k, EYE.y + 0.028 * c * s + up, out + lid * Math.max(0, n));
});

/** Whether a place lies behind an eye: the china sinks back there. */
const inEye = (x: number, y: number): boolean => ((Math.abs(x) - EYE.x) / (EYE.wide * 1.1)) ** 2 + ((y - EYE.y) / 0.19) ** 2 < 1;
/** Warm in light and shade alike: the night paints it blue enough. */
const [SHADE, PORCELAIN, GRIME] = [hex("#5d4c3e"), hex("#f6ead2"), hex("#a08e76")];
const glaze = (k: number): Rgb => blend(SHADE, PORCELAIN, Math.min(1.05, k));
export function mask(mesh: PaintMesh): void {
  // Above -0.75 lies the band of her wimple, below it a dark gap, and then the china.
  const rows = [[1.0, 0.24], [0.9, 0.5], [0.78, 0.73], [0.745, 0.76], [0.6, 0.88], [0.42, 0.96], [0.27, 1], [0.13, 1], [0, 0.99], [-0.12, 0.965], [-0.21, 0.935], [-0.29, 0.9], [-0.4, 0.845], [-0.54, 0.76], [-0.72, 0.625], [-0.87, 0.47], [-1, 0.24]] as const;
  const across = [-1, -0.82, -0.62, -0.42, -0.24, -0.11, 0, 0.11, 0.24, 0.42, 0.62, 0.82, 1] as const;
  const at = (r: number, c: number): [number, number] => { const [y, wide] = rows[r]!; const x = across[c]! * wide; return [x, y + (r > 0 && r < 5 ? bow(x) * (r === 4 ? 0.55 : 1) : 0)]; };
  // All round, its edge goes down behind the roll of the wimple.
  const points = rows.map((_, r) => across.map((_x, c) => {
    const [x, y] = at(r, c);
    const edge = r === 0 ? -0.045 : r === rows.length - 1 ? -0.03 : Math.abs(across[c]!) === 1 ? -0.014 : 0;
    return on(x, y, edge || (r < 3 ? 0.011 : r === 3 ? -0.006 : inEye(x, y) ? -0.05 : 0));
  }));
  // Light from above her crown: dark in the sockets, down one side of the nose, under nose and lip, and round the rim.
  const shade = (x: number, y: number, edge: number): number => {
    const side = Math.abs(x);
    return 1.04 - 0.3 * smooth(0.72, 1, edge) - 0.34 * hill(side, 0.36, 0.27) * hill(y, 0.17, 0.2) - 0.4 * hill(x, -0.17, 0.07) * smooth(-0.32, -0.18, y) * smooth(0.36, 0.1, y) - 0.16 * hill(x, 0.17, 0.06) * smooth(-0.32, -0.18, y) * smooth(0.36, 0.1, y)
      - 0.42 * hill(side, 0.05, 0.14) * hill(y, -0.32, 0.05) - 0.24 * hill(x, 0, 0.2) * hill(y, -0.74, 0.05) - 0.16 * hill(side, 0.56, 0.18) * hill(y, -0.42, 0.2) + 0.07 * hill(x, 0, 0.06) * hill(y, -0.1, 0.2) - 0.14 * hill(y, -1, 0.14);
  };
  const tint = (r: number, c: number): Rgb => {
    if (r < 3) return shadeOf(LINEN, 0.92 - 0.3 * Math.abs(across[c]!) - (r === 2 ? 0.12 : 0) - 0.16 * chance(c));
    if (r === 3) return scale(LINEN[0]!, 0.5);
    const [x, y] = at(r, c);
    // Grime has settled along the wimple and below her eyes.
    const grime = 0.4 * smooth(0.8, 1, Math.abs(across[c]!)) * chance(c + r * 5) + 0.16 * hill(Math.abs(x), 0.5, 0.2) * hill(y, -0.14, 0.12);
    return blend(glaze(shade(x, y, Math.abs(across[c]!)) - 0.05 * chance(c * 7 + r * 3)), GRIME, grime);
  };
  hide(mesh, points, tint);
  for (const s of SIDES) {
    // A soft edge, and behind it nothing.
    const rings = [almond(s, 1.24, 0.0015), almond(s, 1.08, 0.003, 0.003), almond(s, 0.97, 0.001, 0.002), almond(s, 0.88, -0.004), almond(s, 0.02, -0.005)];
    const lid = (r: number, i: number): Rgb => { const n = Math.sin((i / 10) * TURN); return r === 0 ? glaze(0.74 - 0.12 * n) : r === 1 ? glaze(0.62 + 0.1 * n) : r === 2 ? hex("#241a15") : hex("#070504"); };
    // From outside inwards, against the clock: as a skin from its top down that would face backwards.
    hide(mesh, rings.map((one) => [...one].reverse()), (r, i) => lid(r, 10 - i));
  }
  lips(mesh);
  cracks(mesh);
}
/** Small, a little open, their corners drawn down: the upper one with its bow, a dark gap, the lower one full. */
function lips(mesh: PaintMesh): void {
  const across = [-0.21, -0.13, -0.05, 0, 0.05, 0.13, 0.21];
  const arc = (x: number): number => 1 - (x / 0.21) ** 2;
  const rows = [
    across.map((x) => on(x, -0.572 + 0.1 * arc(x) - 0.028 * hill(x, 0, 0.045), 0.0015)), across.map((x) => on(x, -0.575 + 0.05 * arc(x), 0.0015 + 0.0045 * arc(x))),
    across.map((x) => on(x, -0.582 + 0.006 * Math.cos(x * 30), 0.001)), across.map((x) => on(x, -0.592 - 0.065 * arc(x), 0.0015 + 0.0055 * arc(x))), across.map((x) => on(x, -0.59 - 0.115 * arc(x), 0.001)),
  ];
  const paints = ["#b09c86", "#6d5748", "#120c0a", "#8c7461", "#b8a58f"].map(hex);
  hide(mesh, rows, (r, i) => scale(paints[r]!, 1 - 0.25 * (Math.abs(i - 3) / 3)));
}
/** One hairline runs from a chip at her temple over her brow, one down her cheek. */
function cracks(mesh: PaintMesh): void {
  const dark = { color: hex("#7d6a58"), skin: Skin.plaster, map: FINE_STROKES };
  const line = (path: readonly (readonly [number, number])[], wide: number): void => {
    for (let i = 0; i + 1 < path.length; i++) {
      const [[x0, y0], [x1, y1]] = [path[i]!, path[i + 1]!];
      const l = Math.hypot(x1 - x0, y1 - y0);
      const [u, v] = [-(y1 - y0) / l, (x1 - x0) / l];
      const [w0, w1] = [0.62 * wide * (1 - i / path.length), wide * (1 - (i + 1) / path.length)];
      const [a, b, c, d] = [on(x0 - u * w0, y0 - v * w0, 0.0016), on(x1 - u * w1, y1 - v * w1, 0.0016), on(x1 + u * w1, y1 + v * w1, 0.0016), on(x0 + u * w0, y0 + v * w0, 0.0016)];
      facet(mesh, a, b, c, dark);
      facet(mesh, a, c, d, dark);
    }
  };
  const chip = [[-0.62, 0.46], [-0.7, 0.43], [-0.73, 0.35], [-0.67, 0.37], [-0.61, 0.33], [-0.57, 0.4]] as const;
  chip.forEach(([x, y], i) => { const [p, q] = chip[(i + 1) % chip.length]!; facet(mesh, on(-0.66, 0.4, 0.001), on(x, y, 0.0018), on(p, q, 0.0018), dark); });
  line([[-0.57, 0.42], [-0.42, 0.5], [-0.33, 0.46], [-0.18, 0.58]], 0.012);
  line([[-0.62, 0.36], [-0.72, 0.26], [-0.7, 0.1], [-0.6, -0.06], [-0.63, -0.2], [-0.52, -0.32]], 0.011);
}

/** The wimple about her face: a rolled edge, close at chin and cheek, lit within as far as her cheeks. It turns over with the face. */
export function coif(mesh: PaintMesh): void {
  const rows = [[-0.09, 0.11], [-0.03, 0.168], [0.035, 0.177], [0.056, 0.167], [0.05, 0.153], [0.018, 0.134]] as const;
  flesh(mesh, {
    points: rows.map(([z]) => looks(0, 0, z)), radii: rows.map(([, r]) => [r * 0.985, r * 1.02] as const), front: lookAt(1, 0, 0), sides: 14, closed: false, skin: Skin.awning,
    lies: (k, a) => 1 + 0.012 * Math.sin(a * 5 + 1) * smooth(0.9, 0.4, k),
    tint: (k, a) => (k > 0.9 ? scale(LINEN[0]!, 0.8) : shadeOf(LINEN, 0.8 + 0.2 * Math.sin(a * 5 + 1) - 0.3 * smooth(0.4, 0, k) + 0.12 * hill(k, 0.55, 0.12))),
  });
}
