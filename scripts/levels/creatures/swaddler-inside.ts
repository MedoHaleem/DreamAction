import { blend, hex, type PaintMesh, type Rgb, Skin, type Vec3 } from "../../../src/ui/campaign/town/mesh";
import { lerp, type Part } from "../../arena/creatures/rig";
import { piece } from "./opera-chamber";
import { away, BODY, DEEP, HEAD, hole, LIGHT, lump, MUSLIN, on, PALE, SHADE, slit, type Strip, under, wind } from "./swaddler-cloth";
import { FLAME, MOTHS } from "./swaddler-rig";
import { dice, type Dot, face, four, strand, tint } from "./swaddler-wood";
import { place, SIDES, T, TURN } from "./terror-kit";

/** What the Attic-Swaddler carries within: ribs and a flame that burns behind them; its face, the wrong way up; and the moths that the flame drew. */

const [PIT, WARM, BONE, BONE_LIT] = [hex("#190d0a"), hex("#4b2716"), hex("#a08c72"), hex("#e2cfac")];
const GLINT = hex("#c9cfd6");
const [CORE, HOT, LOW] = [hex("#ffd980"), hex("#ffb02e"), hex("#d9821f")];

export function breast(list: Part[]): void {
  const chest = piece(list, "chest"), glow = piece(list, "chest", "weak"), flame = piece(list, "flame", "weak");
  // The hollow behind the hole: a bowl, dark at its rim, and in its depth the light of the flame.
  const rim = Array.from({ length: 14 }, (_, i): Vec3 => {
    const a = (i / 14) * TURN;
    const y = 1.155 + 0.262 * Math.sin(a);
    return on(BODY, y, Math.asin(Math.min(0.9, (Math.cos(a) * 0.235) / 0.285)), -0.004);
  });
  const deep = (k: number, z: number): Vec3[] => rim.map(([x, y, far]) => [x * k, lerp(1.12, y, k), lerp(z, far, k ** 6)]);
  const rings = [rim, deep(0.88, 0.0), deep(0.6, -0.075), deep(0.22, -0.095)];
  const colors = [[DEEP, WARM], [WARM, tint(WARM, 0.8)]] as const;
  rim.forEach((_, i) => {
    const j = (i + 1) % 14;
    for (let r = 0; r < 2; r++) four(chest, [rings[r]![i]!, r ? WARM : DEEP], [rings[r]![j]!, r ? WARM : DEEP], [rings[r + 1]![j]!, colors[r]![1]], [rings[r + 1]![i]!, colors[r]![1]], [-rim[i]![0], (1.14 - rim[i]![1]) * 1.2, 0.12]);
    four(chest, [rings[2]![i]!, tint(WARM, 0.8)], [rings[2]![j]!, tint(WARM, 0.8)], [rings[3]![j]!, tint(LOW, 0.85)], [rings[3]![i]!, tint(LOW, 0.85)], [0, 0, 1]);
    face(glow, [rings[3]![i]!, tint(T.amber.color, 0.5)], [rings[3]![j]!, tint(T.amber.color, 0.42)], [[0, 1.12, -0.1], tint(T.amber.color, 0.62)], [0, 0, 1]);
  });
  // The cloth is turned in at the edge of the hole.
  const lip = (y: number, s: number, out: number, k = 1): Vec3 => on(BODY, y, s * Math.asin(Math.min(0.95, (hole(y) * k) / 0.29)), out);
  for (const s of SIDES) for (let i = 0; i < 8; i++) {
    // Below, the strip that runs slantwise lies over it.
    const [y, h] = [i, i + 1].map((k) => lerp(s > 0 ? 1.06 : 0.955, 1.372, k / 8)) as [number, number];
    four(chest, [lip(y, s, 0.02, 1.03), PALE], [lip(h, s, 0.02, 1.03), LIGHT], [lip(h, s, -0.022, 0.965), WARM], [lip(y, s, -0.022, 0.965), WARM], [-s, 0, 0.4], Skin.awning);
  }
  // Ribs: they come round from the back and end in the cloth, five on each side, none like its twin.
  for (const s of SIDES) for (let i = 0; i < 5; i++) {
    const y = 1.305 - i * 0.071 + 0.014 * s * dice(i, 3);
    const wide = 0.2 - 0.03 * Math.abs(i - 2.4) ** 1.3;
    const line = [[0.97, 0.035, 0.03], [0.98, 0.02, 0.115], [0.8, 0, 0.178], [0.56, -0.02, 0.2], [0.36 - 0.1 * dice(i, s), -0.038 + 0.02 * dice(i, 9), 0.192]].map(([x, up, z]): Vec3 => [s * x! * wide, y + up!, z! + 0.004]);
    strand(chest, line, 0.0135, BONE_LIT, BONE, 3);
  }
  // The flame itself: a tongue with a bright heart, a little of it licking away to the side.
  const tongue = (mesh: PaintMesh, [x, y, z]: Vec3, high: number, wide: number, bend: number, colors: readonly [Rgb, Rgb, Rgb]): void => {
    const rows = [[0, 0.25], [0.1, 0.74], [0.27, 1], [0.46, 0.8], [0.66, 0.46], [0.84, 0.2], [1, 0]] as const;
    const dot = (r: number, i: number): Dot => {
      const [k, w] = rows[r]!;
      const a = (i / 7) * TURN;
      const front = 0.5 + 0.5 * Math.cos(a);
      return [[x + bend * Math.sin(k * 4.4) * k + Math.sin(a) * wide * w, y + k * high, z + Math.cos(a) * wide * w * 0.8], blend(blend(colors[1], colors[0], front ** 3 * Math.max(0, 1 - Math.abs(k - 0.3) * 2.6)), colors[2], Math.max(1 - front - 0.35, (k - 0.42) * 1.7, 0))];
    };
    for (let r = 0; r < 6; r++) for (let i = 0; i < 7; i++) { const a = ((i + 0.5) / 7) * TURN; four(mesh, dot(r, i), dot(r, (i + 1) % 7), dot(r + 1, (i + 1) % 7), dot(r + 1, i), away(a, r < 2 ? -0.5 : 0.3)); }
  };
  tongue(flame, [0, FLAME[1] - 0.035, FLAME[2]], 0.225, 0.044, 0.02, [CORE, HOT, T.amber.color]);
  for (const s of SIDES) tongue(flame, [s * 0.034, FLAME[1] - 0.02, FLAME[2] - 0.022], s > 0 ? 0.15 : 0.11, 0.027, s * 0.024, [T.amber.color, T.amber.color, LOW]);
  // From behind it is seen through a tear.
  slit(chest, BODY, Array.from({ length: 8 }, (_, i) => { const a = (i / 8) * TURN; return [Math.PI + Math.cos(a) * 0.36, 1.13 + Math.sin(a) * 0.056 * (1 + 0.3 * Math.sin(a * 3)) + Math.cos(a) * 0.045]; }), 0.024, tint(LOW, 0.1), glow, T.amber.color);
  // Two of its ribs and a thread of cloth lie across it.
  for (const [a, lean] of [[-0.15, 0.03], [0.09, -0.02]] as const) strand(chest, [-0.085, -0.03, 0.03, 0.085].map((y, i) => on(BODY, 1.13 + y - a * 0.12, Math.PI + a + lean * (i - 1.5), i % 3 ? 0.03 : 0.012)), 0.0095, BONE_LIT, BONE, 4);
}

/** Its face, as it would be if somebody lay under the cloth: two hollows of unlike size, and a mouth above them, for it hangs head down. */
export function head(list: Part[]): void {
  const mesh = piece(list, "head");
  under(mesh, HEAD, [0.8, 0.7, 0.58, 0.46, 0.38], 9);
  const strips: Strip[] = [
    { y: 0.38, tilt: 0.02, high: 0.075, parts: 10, tone: 0.4 }, { y: 0.425, tilt: 0.03, turn: 4.4, high: 0.08, parts: 12, tone: 0.8 }, { y: 0.485, tilt: 0.035, high: 0.09, parts: 13, tone: 0.5 },
    { y: 0.62, tilt: 0.045, turn: 4.4, high: 0.1, parts: 13, tone: 0.45, up: true }, { y: 0.565, tilt: 0.04, high: 0.085, parts: 13, tone: 0.9, up: true, out: 0.018 }, { y: 0.695, tilt: 0.04, high: 0.09, parts: 12, tone: 0.7, up: true }, { y: 0.755, tilt: 0.02, turn: 5, high: 0.075, parts: 11, tone: 0.4, up: true },
  ];
  const crown = Array.from({ length: 8 }, (_, i): Dot => [on(HEAD, 0.362, (i / 8) * TURN, 0.004), MUSLIN]);
  crown.forEach((p, i) => face(mesh, p, crown[(i + 1) % 8]!, [[0, 0.345, 0], SHADE], [0, -1, 0], Skin.awning));
  strips.forEach((strip, i) => wind(mesh, HEAD, strip, i + 50));
  // A leaf-shaped hole, drawn out to one side as if the cloth were pulled.
  const leaf = (a: number, y: number, wide: number, high: number, lean: number, n = 9): [number, number][] => Array.from({ length: n }, (_, i) => {
    const t = (i / n) * TURN;
    const [u, v] = [Math.cos(t), Math.sin(t) * Math.abs(Math.sin(t)) ** 0.3];
    return [a + u * wide, y + v * high + u * lean + 0.012 * u * u];
  });
  slit(mesh, HEAD, leaf(-0.44, 0.487, 0.29, 0.036, 0.015), 0.026, PIT);
  slit(mesh, HEAD, leaf(0.43, 0.5, 0.21, 0.027, -0.012), 0.024, PIT);
  // Deep in each something wet catches the light.
  for (const [a, y, r] of [[-0.4, 0.483, 0.0085], [0.4, 0.499, 0.0065]] as const) lump(mesh, on(HEAD, y, a, 0.012), [r, r, r], GLINT, GLINT);
  slit(mesh, HEAD, leaf(0.04, 0.65, 0.23, 0.04, -0.008), 0.028, PIT);
  // What is left of its nose lies between them.
  lump(mesh, on(HEAD, 0.553, -0.01, 0.006), [0.02, 0.034, 0.026], LIGHT, SHADE);
}

const [WING, WING_DARK, FUR] = [hex("#b3a285"), hex("#6d5a42"), hex("#4f4030")];
export function moths(list: Part[]): void {
  MOTHS.forEach(([, [x, y, z], turn], i) => {
    const mesh = piece(list, `moth${i}`);
    const at = place([x, y, z], [0.3, turn, turn * 0.6], 1.25 + 0.3 * dice(i));
    strand(mesh, [at(0, -0.034, 0.008), at(0, -0.01, 0.014), at(0, 0.026, 0.012)], 0.0085, FUR, WING, 4);
    for (const s of SIDES) {
      const fore = [[0, 0.02, 0.01], [0.045, 0.085, 0.034], [0.092, 0.098, 0.044], [0.086, 0.05, 0.042], [0.05, 0.012, 0.026]] as const;
      const hind = [[0, 0.006, 0.009], [0.055, 0.012, 0.027], [0.066, -0.026, 0.03], [0.036, -0.058, 0.022], [0.012, -0.026, 0.01]] as const;
      for (const wing of [fore, hind]) for (let n = 1; n < 4; n++) for (const way of [1, -1]) {
        const dot = (k: number): Dot => [at(s * wing[k]![0], wing[k]![1], wing[k]![2] + way * 0.0008), k === 0 ? WING_DARK : k === 2 ? tint(WING, 1.2) : blend(WING, WING_DARK, 0.6 * dice(k, wing === fore ? 1 : 2))];
        const [p, q] = [at(0, 0, 0), at(0, 0, way)];
        face(mesh, dot(0), dot(n), dot(n + 1), [q[0] - p[0], q[1] - p[1], q[2] - p[2]], Skin.plaster);
      }
    }
  });
}
