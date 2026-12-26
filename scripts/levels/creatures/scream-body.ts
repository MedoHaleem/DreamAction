import { blend, FINE_STROKES, hex, type Look, type PaintMesh, scale, Skin, type Vec3 } from "../../../src/ui/campaign/town/mesh";
import { piece } from "./opera-chamber";
import { robe } from "./scream-robe";
import { curve, sheet, strand } from "./sculpt";
import { loft, type Part, smooth } from "../../arena/creatures/rig";

/** The cut edge of each lock catches a thinner, brighter stroke than its body. */
const paint = (color: string, skin: Look["skin"] = Skin.wood): Look => ({ color: hex(color), skin, map: FINE_STROKES });
const [ink, shade, dusk, wood, violet, lavender] = ["#130e22", "#23152f", "#372442", "#523459", "#755481", "#a386b4"].map((s) => paint(s));
const [gilt, brass, bronze] = [paint("#d9bf8f"), paint("#9c7749"), paint("#563629")];
const lilac = paint("#afa5ce", Skin.plaster);
const ember = paint("#ff4a22");

// Darker than the skin by far, so that the face is what one sees first.
const [night, aubergine, heather, sheen] = ["#0f0716", "#28142f", "#4c2c58", "#8d6da0"].map((s) => paint(s));
const hair = [aubergine, heather, aubergine, heather, night, night, aubergine, night];
const curl = [heather, sheen, aubergine, heather, aubergine, night, night, aubergine];
const silk = [lilac, lavender, violet, dusk, wood, shade, dusk, wood];
const gold = [brass, gilt, brass, bronze, ink, bronze, shade, bronze];

/** A sculpted stroke. Keys give the centre, half breadth and relief. The breadth follows the curve in the front elevation. */
type Key = readonly [x: number, y: number, z: number, wide: number, deep: number];
function stroke(mesh: PaintMesh, line: readonly Key[], colors: readonly Look[], steps = 2, depthScale = 1): void {
  const count = (line.length - 1) * steps;
  const rows: Vec3[][] = [];
  for (let i = 0; i <= count; i++) {
    const j = Math.min(line.length - 2, Math.floor(i / steps));
    const a = line[Math.max(0, j - 1)], b = line[j], c = line[j + 1], d = line[Math.min(line.length - 1, j + 2)];
    const t = i / steps - j;
    const mid = (k: number) => b[k] + 0.5 * t * (c[k] - a[k] + t * (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k] + t * (3 * (b[k] - c[k]) - a[k] + d[k])));
    const dx = (1 - t) * (c[0] - a[0]) + t * (d[0] - b[0]);
    const dy = (1 - t) * (c[1] - a[1]) + t * (d[1] - b[1]);
    const wide = Math.max(0.001, mid(3)) / Math.hypot(dx, dy), deep = Math.max(0.001, mid(4)) * depthScale;
    const x = mid(0), y = mid(1), z = mid(2);
    rows.push(colors.map((_, n): Vec3 => {
      const angle = n * 2 * Math.PI / colors.length;
      const r = Math.cos(angle) * wide;
      return [x - dy * r, y + dx * r, z + deep * Math.sin(angle)];
    }));
  }
  loft(mesh, rows, (_, side) => colors[side]);
}

/** The same stroke as a curved strand, for all that is near the face: its colours run into each other round it. */
function sweep(mesh: PaintMesh, line: readonly Key[], colors: readonly Look[], steps = 3, depthScale = 1): void {
  const count = colors.length;
  strand(mesh, curve(line, steps).map(([x, y, z, wide, deep]) => [x!, y!, z!, wide!, deep! * depthScale]), () => [0, 0, 1], (along, round) => {
    const at = round * count, from = Math.floor(at) % count;
    const color = blend(colors[from]!.color, colors[(from + 1) % count]!.color, smooth(0.15, 0.85, at - Math.floor(at)));
    // Every other edge lies in a groove, which runs the length of the lock and closes towards its tip.
    return scale(color, Math.round(round * 10) % 2 ? 0.42 + 0.4 * along : 1.25);
  }, 10);
}

/** One lock as a sheaf of strands. They lie close at the root, cross a little on the way and leave the tip one after another. */
function wisps(mesh: PaintMesh, line: readonly Key[], colors: readonly Look[], steps = 3): void {
  const points = curve(line, steps);
  const seed = line[0]![0] * 37 + line[0]![1] * 61;
  for (let n = 0; n < 5; n++) {
    const side = (n - 2) / 2, luck = Math.sin(seed + n * 2.4);
    const shorter = 1 - 0.13 * Math.abs(side) - 0.05 * luck;
    const strands = points.map((p, i) => {
      const [a, b] = [points[Math.max(0, i - 1)]!, points[Math.min(points.length - 1, i + 1)]!];
      const [dx, dy] = [b[0]! - a[0]!, b[1]! - a[1]!];
      const long = Math.hypot(dx, dy) || 1;
      const t = i / (points.length - 1) / shorter;
      const out = side * p[3]! * (0.72 + 0.14 * Math.sin(t * 5 + luck * 3)) + side * 0.045 * smooth(0.5, 1, t);
      const wide = p[3]! * (0.4 + 0.06 * luck) * smooth(1.02, 0.7, t) * (0.3 + 0.7 * smooth(0, 0.3, t));
      return [p[0]! - (dy / long) * out, p[1]! + (dx / long) * out, p[2]! + p[4]! * (0.75 - 0.6 * side * side + 0.2 * luck), wide, Math.min(p[4]! * 0.5, wide * 1.1)];
    }).filter((_, i) => i / (points.length - 1) <= shorter + 0.5 / points.length);
    // Those nearer to the light's side carry the bright edge of the lock.
    const [base, edge, deep] = [colors[n < 2 ? 0 : 2]!.color, colors[1]!.color, colors[5]!.color];
    strand(mesh, strands, () => [0, 0, 1], (along, round) => {
      const top = Math.sin(round * Math.PI * 2 - 0.5);
      return blend(blend(deep, base, smooth(-0.5, 0.35, top)), edge, (0.55 + 0.35 * luck) * smooth(0.3, 1, top) * smooth(0, 0.3, along));
    }, 5);
  }
}

/** Three independent curls of silver glass. Their light edges run above, across and below the setting, never over the stone. */
export const trails: readonly (readonly Key[])[] = [
  [[-0.4,3.13,0.23,0.015,0.05],[-0.33,3.19,0.48,0.061,0.055],[0,3.13,0.68,0.049,0.06],[0.31,3.06,0.64,0.067,0.08],[0.57,3.14,0.46,0.12,0.13],[0.57,3.32,0.28,0.09,0.09],[0.41,3.38,0.19,0.017,0.06]],
  [[0.36,3.03,0.14,0.042,0.07],[0.39,2.83,0.48,0.06,0.08],[0.22,2.7,0.76,0.073,0.08],[-0.17,2.54,0.98,0.072,0.065],[-0.58,2.21,1.02,0.09,0.09],[-0.88,2.21,0.94,0.11,0.1],[-1.25,2.47,0.88,0.13,0.12],[-1.55,2.6,0.72,0.093,0.09],[-1.72,2.81,0.5,0.051,0.062],[-1.86,2.85,0.31,0.003,0.01]],
  [[-0.35,3.01,0.21,0.02,0.07],[-0.59,3.19,0.43,0.081,0.095],[-0.86,3.05,0.62,0.129,0.14],[-0.87,2.74,0.75,0.136,0.15],[-0.57,2.52,0.81,0.122,0.1],[-0.08,2.57,0.76,0.07,0.08],[0.2,2.51,0.89,0.069,0.08],[0.53,2.27,0.98,0.096,0.1],[0.86,2.29,0.91,0.086,0.09],[1.23,2.58,0.82,0.11,0.1],[1.53,2.63,0.68,0.08,0.085],[1.8,2.83,0.43,0.002,0.01]],
];

/** The shoulders, and all that stands on them, lift like wings; what is near the middle stays with the chest. */
const wings: Part["bend"] = ([x]) => ({ bone: x > 0 ? "wingL" : "wingR", share: smooth(0.45, 1.25, Math.abs(x)) });

export function vestments(parts: Part[]): void {
  robe(parts);
  const yoke = piece(parts, "bust", "sculpt", wings);
  for (const s of [-1, 1]) {
    // Carved epaulettes and their turned-back brass hems.
    sweep(yoke, [[s*0.45,2.53,0.06,0.2,0.46],[s*0.99,2.6,0.12,0.348,0.53],[s*1.45,2.54,0.13,0.322,0.49],[s*1.74,2.48,0.08,0.277,0.44],[s*1.97,2.56,0.09,0.14,0.22],[s*2.16,2.885,0.14,0.008,0.023]], curl);
    sweep(yoke, [[s*0.96,2.37,0.6,0.081,0.08],[s*1.32,2.32,0.68,0.087,0.1],[s*1.53,2.22,0.64,0.114,0.1],[s*1.75,2.27,0.57,0.12,0.1],[s*1.88,2.5,0.5,0.082,0.075],[s*1.79,2.63,0.54,0.069,0.065],[s*1.67,2.56,0.59,0.056,0.053],[s*1.71,2.46,0.65,0.018,0.026]], hair);
    sweep(yoke, [[s*0.34,2.44,0.67,0.026,0.03],[s*0.77,2.12,0.85,0.041,0.04],[s*1.25,2.19,0.77,0.05,0.06],[s*1.54,2.09,0.66,0.043,0.04],[s*1.76,2.13,0.47,0.044,0.05],[s*1.84,2.35,0.38,0.026,0.03]], gold);
    sweep(yoke, [[s*1.16,2.65,0.65,0.025,0.05],[s*1.39,2.52,0.83,0.05,0.046],[s*1.72,2.59,0.77,0.047,0.049],[s*1.86,2.81,0.54,0.047,0.053],[s*1.78,2.93,0.36,0.044,0.05],[s*1.72,2.85,0.4,0.006,0.01]], gold);
  }
  const bezel = piece(parts, "jewel");
  const stone = piece(parts, "jewel", "weak");
  const amber = [paint("#ffae29"), paint("#ff7e13"), paint("#ffe08a"), paint("#ffb02e")];
  const cut = (r: number, h: number, z: number): Vec3[] => Array.from({ length: 8 }, (_, i) => [Math.cos(i * Math.PI / 4) * r, 2.9 + Math.sin(i * Math.PI / 4) * h, z]);
  loft(bezel, [cut(0.146,0.205,0.43), cut(0.157,0.213,0.56), cut(0.129,0.182,0.674), cut(0.102,0.151,0.692)], (row, side) => row === 0 ? bronze : gold[side]);
  loft(stone, [cut(0.091,0.141,0.63), cut(0.105,0.154,0.706), cut(0.055,0.087,0.781), cut(0.028,0.041,0.81)], (row, side) => amber[(side + row) % 4]);
  trails.forEach((line, i) => {
    const trail = piece(parts, `trail${i}`, "sculpt", ([x]) => ({ bone: `tip${i}`, share: smooth(0.17, i === 0 ? 0.59 : 1.65, x * (i === 1 ? -1 : 1)) }));
    sweep(trail, line, silk, 4, 0.62);
  });
}

/** Centres of the flame-shaped locks are taken directly from the front elevation. */
type Curl = readonly (readonly [x: number, y: number, width: number])[];
export function mane(parts: Part[]): void {
  const follows: Part["bend"] = ([, y]) => ({ bone: "head", share: smooth(2.96, 4.4, y) });
  const back = piece(parts, "bust", "sculpt", follows);
  // The mass of hair behind her, combed in strands from the crown down. Its front stays behind the neck.
  const mass = curve([[2.3,0.72,0.47],[2.62,1.29,0.51],[2.97,1.17,0.61],[3.26,1.03,0.6],[3.72,0.93,0.59],[4.03,0.87,0.61],[4.45,0.88,0.66],[4.75,0.83,0.62],[5.05,0.63,0.51],[5.22,0.33,0.3],[5.27,0.02,0.02]], 2);
  const comb = (angle: number, y: number): number => {
    const k = 13 * angle / Math.PI + 0.5 * Math.sin(1.7 * y + 2 * angle) + 0.25 * Math.sin(3 * angle);
    return Math.sqrt(Math.sin(Math.PI * k) ** 2 + 0.02) * (0.75 + 0.25 * Math.sin(5 * angle + 1.3));
  };
  const turns = Array.from({ length: 80 }, (_, n) => (n / 80) * Math.PI * 2);
  sheet(back, mass.map(([y, w, d], i) => turns.map((angle): Vec3 => {
    const groove = 0.13 * (1 - comb(angle, y!)) * smooth(0, 0.4, w!);
    // The strands leave the lower edge one after another.
    const tip = i === 0 ? 0.13 * Math.sin(angle * 9) + 0.07 * Math.sin(angle * 23) : 0;
    return [(w! - groove) * Math.sin(angle), y! + tip, Math.min(-0.04, -0.4 + (d! - groove) * Math.cos(angle))];
  })), (i, n) => {
    const up = comb(turns[n]!, mass[i]![0]!);
    return blend(blend(night.color, aubergine.color, smooth(0.2, 0.6, up)), heather.color, 0.8 * smooth(0.6, 1, up));
  });
  const crown = piece(parts, "hair", "sculpt", ([x]) => ({ bone: x > 0 ? "hairL" : "hairR", share: smooth(0.2, 0.95, Math.abs(x)) }));
  const flames = piece(parts, "bust", "sculpt", wings);
  const lock = (mesh: PaintMesh, z: number, path: Curl, colors = curl, steps = 3) => {
    const line = path.map(([x,y,w]): Key => [(x - 512) * 0.0059, (983 - y) * 0.0059, z, w * 0.0059, w * 0.008]);
    if (colors === curl || colors === hair) wisps(mesh, line, colors, steps);
    else sweep(mesh, line, colors, steps);
  };
  lock(crown,-0.29,[[536,164,49],[483,119,36],[435,112,28],[424,86,16],[451,65,8],[458,48,1]],hair);
  lock(crown,-0.18,[[540,156,28],[544,119,26],[509,90,21],[487,65,15],[506,48,7],[516,34,0.2]]);
  lock(crown,-0.34,[[544,184,35],[597,155,40],[643,132,29],[664,105,16],[668,79,9],[653,57,1]],hair);
  lock(crown,-0.15,[[507,141,19],[467,111,26],[412,119,30],[378,191,37],[336,210,34],[301,181,31],[300,117,21],[329,79,10],[336,47,1]]);
  lock(crown,-0.08,[[435,154,21],[414,213,36],[381,254,32],[326,263,28],[296,241,14],[287,213,4]],hair);
  lock(crown,0.005,[[421,176,8],[377,225,15],[330,232,17],[284,206,17],[272,147,9],[246,125,1]]);
  lock(crown,-0.26,[[357,204,25],[337,178,18],[339,131,14],[367,108,1]],hair);
  lock(crown,-0.16,[[554,161,30],[591,196,33],[609,256,30],[652,230,33],[672,202,13],[688,168,1]],hair);
  lock(crown,-0.06,[[579,166,16],[593,126,18],[617,76,1]]);
  lock(crown,-0.23,[[611,219,29],[665,236,42],[720,210,31],[738,151,23],[753,109,15],[794,91,1]],hair);
  lock(crown,0.025,[[633,310,12],[665,260,27],[719,236,25],[766,194,13],[785,134,1]]);
  lock(crown,-0.1,[[606,372,20],[632,360,30],[671,340,33],[707,297,29],[767,269,27],[800,208,16],[828,176,1]],hair);
  lock(crown,0.115,[[684,270,5],[715,252,7],[761,228,6],[789,188,2]],gold);
  lock(back,-0.14,[[455,445,31],[386,415,44],[350,368,39],[328,300,21],[313,294,2]],hair);
  lock(back,0.005,[[386,453,24],[314,443,37],[266,408,32],[253,356,15],[222,342,1]]);
  lock(flames,0.29,[[376,496,18],[309,501,24],[256,493,19],[224,476,13],[214,446,9],[204,430,5],[192,428,1]],hair);
  lock(flames,0.42,[[336,493,8],[301,484,10],[266,481,7],[249,462,3],[255,451,1]],curl);
  lock(flames,0.19,[[437,450,7],[402,427,16],[381,397,17],[330,397,21],[301,365,19],[279,304,19],[223,292,16],[195,257,7],[205,217,1]],gold);
  lock(back,-0.09,[[589,436,34],[659,396,40],[710,414,35],[747,384,23],[742,334,14],[765,313,1]],hair);
  lock(flames,0.15,[[598,507,19],[642,451,16],[689,427,20],[701,384,16],[690,334,16],[717,303,12],[782,277,3]],gold);
  lock(flames,0.09,[[669,535,28],[714,488,44],[782,452,35],[800,398,19],[788,362,8],[802,342,1]],hair);
  lock(flames,0.33,[[581,522,25],[641,521,29],[690,460,25],[759,426,25],[778,365,18],[815,320,13],[827,264,1]],silk);
  lock(flames,0.45,[[596,546,9],[650,537,13],[699,475,16],[743,447,14],[791,419,9],[801,383,1]],silk);
  lock(flames,0.36,[[678,565,3],[727,510,12],[791,495,13],[824,464,10],[822,423,2]],gold);
  const spark = piece(parts, "hair", "threat");
  for (const s of [-1, 1]) {
    // The hair at the temples runs into the mass on the back, behind the ears.
    wisps(back, [[s*0.3,5.0,-0.22,0.08,0.16],[s*0.5,4.86,-0.13,0.13,0.23],[s*0.7,4.29,-0.07,0.1,0.14],[s*0.79,3.84,-0.11,0.121,0.17],[s*0.65,3.52,0.03,0.14,0.18],[s*0.45,3.11,0.086,0.03,0.088]], curl);
    stroke(spark, [[s*0.73,4.47,0.046,0.003,0.01],[s*0.88,4.34,0.105,0.018,0.02],[s*1.06,4.32,0.091,0.013,0.02],[s*1.21,4.45,0.072,0.004,0.014]], [ember, ember, bronze, bronze]);
  }
}
