import type { FloorBox, WallBox } from "../../../src/levels/ground";
import { ATTIC } from "../../../src/levels/places/shuttered-attic";
import { ENGINE_Y } from "../../../src/levels/places/shuttered-lung";
import { CISTERN, floors, GAPS, GRATE, LIFT, RIM, SHAFT, walls, Y } from "../../../src/levels/places/shuttered-plan";
import { hex, type Look, type PaintMesh, type Rgb, type Vec3 } from "../../../src/ui/campaign/town/mesh";
import { besideAt, face, floorsAt, type Four, mixTone, rail, ROOM, scale, type Site, Skin, TONE, vary, wallAt } from "./shuttered-kit";
import { stone } from "./stairwell-kit";

/**
 * The shell of the expanded ×4 house, drawn from the plan itself: what he walks on, the walls of the rooms, and the shaft.
 * Bone and slate below, Prussian ink above, parameterized directly from `shuttered-plan.ts`.
 */

type Flat = readonly [x: number, z: number];

// ---------- Rooms ----------

interface Style {
  dado: Rgb;
  paper: Rgb;
  /** Every other strip of paper. */
  other: Rgb;
  dadoSkin?: Look["skin"];
  skin?: Look["skin"];
  board: "planks" | "flags" | "tiles" | "carpet";
  floor: Rgb;
  /** The second colour of tiles or of a carpet, and how wide a tile is. */
  second?: Rgb;
  wide?: number;
  /** How high the lower part of the wall goes, and how high the paper. Left out: a skirting, panels as high as a table, paper to the lamps. */
  cut?: readonly [low: number, high: number];
  /** What the wall is above that, where the dark is not the ink of the house. */
  above?: Rgb;
  /** The paper is in stripes, so many to a panel. */
  stripes?: number;
  /** The ceiling and its rafters. */
  top?: Rgb;
}
const STYLES = {
  entry: { dado: hex("#24433c"), paper: TONE.lime, other: TONE.bone, skin: Skin.plaster, board: "tiles", floor: hex("#b9b6aa"), second: hex("#2a2c36"), wide: 0.94, cut: [1.45, 2.9] },
  cloister: { dado: hex("#4d6078"), paper: hex("#66798e"), other: hex("#5b6e85"), dadoSkin: Skin.stone, skin: Skin.stone, board: "flags", floor: hex("#69788a"), cut: [0.5, 3.5], above: hex("#24344e") },
  loft: { dado: hex("#6b5a45"), paper: hex("#6b5a45"), other: hex("#54463a"), dadoSkin: Skin.wood, skin: Skin.wood, board: "planks", floor: hex("#7d6a50"), cut: [0.21, 4.6], top: hex("#2c2a30") },
  playroom: { dado: hex("#c9bfae"), paper: hex("#a8626a"), other: hex("#9a5760"), board: "planks", floor: hex("#8a7a6c"), cut: [0.9, 3.3], above: hex("#23305a"), top: hex("#1b2850") },
  optician: { dado: hex("#1f3f46"), paper: hex("#2f6266"), other: hex("#2a585e"), board: "tiles", floor: hex("#6d8a88"), second: hex("#20363c"), wide: 1.4, cut: [0.7, 3.4], above: hex("#142c38") },
  arsenic: { dado: hex("#3a3428"), paper: hex("#55703f"), other: hex("#4a6338"), board: "planks", floor: hex("#6a5c44"), cut: [0.75, 3.7], above: hex("#24381f") },
  velvet: { dado: hex("#3a1c28"), paper: hex("#6b2a3c"), other: hex("#5c2434"), board: "carpet", floor: hex("#5a3a44"), second: hex("#a68a72"), wide: 2.4, cut: [0.6, 3.5], above: hex("#2a1424") },
  pantry: { dado: hex("#c2c8c6"), paper: hex("#c2c8c6"), other: hex("#b4bcbd"), board: "tiles", floor: hex("#a1634a"), second: hex("#7d4a3c"), wide: 0.7, cut: [2.1, 2.3], above: hex("#33506e") },
  baths: { dado: hex("#c4d0d2"), paper: hex("#c4d0d2"), other: hex("#b2c2c6"), board: "tiles", floor: hex("#9fb4bb"), second: hex("#7f98a4"), wide: 1.1, cut: [2.7, 2.9], above: hex("#3e5a70"), top: hex("#22364a") },
  hotel: { dado: hex("#33211d"), paper: hex("#80683c"), other: hex("#735c34"), board: "carpet", floor: hex("#4a2228"), second: hex("#8a6c3c"), wide: 1.5, cut: [0.95, 3.2], stripes: 4, above: hex("#241a2a") },
  glasshouse: { dado: hex("#2b3f35"), paper: hex("#5d7f72"), other: hex("#527366"), board: "tiles", floor: hex("#7d8a78"), second: hex("#4f6154"), wide: 1.6, cut: [0.6, 3.9], above: hex("#1c3330"), top: hex("#16302e") },
  sick: { dado: hex("#a9b8b0"), paper: hex("#c3c4b8"), other: hex("#b8bbb0"), board: "tiles", floor: hex("#aab0a8"), second: hex("#8d9a96"), wide: 1.2, cut: [1.7, 2.9] },
  cradle: { dado: hex("#8b7f9c"), paper: hex("#c0ab6c"), other: hex("#b39f63"), board: "planks", floor: hex("#77695c"), cut: [0.9, 3.0], above: hex("#2c2a4a"), top: hex("#22244a") },
  // The second night.
  palms: { dado: hex("#27402f"), paper: hex("#4f7a64"), other: hex("#456e5a"), board: "tiles", floor: hex("#8c7a58"), second: hex("#3f5a4a"), wide: 1.5, cut: [0.5, 1.4], above: hex("#6f9aa0"), top: hex("#33555c") },
  darkroom: { dado: hex("#1a0d12"), paper: hex("#3a141a"), other: hex("#321117"), board: "planks", floor: hex("#3c2226"), cut: [1.0, 3.0], above: hex("#120a14"), top: hex("#160a12") },
  snuffed: { dado: hex("#1b2230"), paper: hex("#222c3e"), other: hex("#1e2737"), dadoSkin: Skin.stone, skin: Skin.stone, board: "flags", floor: hex("#4a5260"), cut: [0.4, 3.0] },
  keys: { dado: hex("#5a4a2a"), paper: hex("#2a3f72"), other: hex("#243764"), dadoSkin: Skin.stone, skin: Skin.stone, board: "flags", floor: hex("#8f8468"), cut: [0.8, 3.9], above: hex("#141f46"), top: hex("#10183a") },
  locks: { dado: hex("#c8bfa8"), paper: hex("#d6cfbb"), other: hex("#cbc3ae"), board: "tiles", floor: hex("#ddd8ca"), second: hex("#15161d"), wide: 1.9, cut: [0.3, 4.2] },
  confess: { dado: hex("#2c1a34"), paper: hex("#6a4a86"), other: hex("#5e4178"), dadoSkin: Skin.stone, skin: Skin.stone, board: "flags", floor: hex("#6a5c74"), cut: [1.2, 3.8], above: hex("#241436"), top: hex("#1c1030") },
  robes: { dado: hex("#b89c5c"), paper: hex("#e2dac6"), other: hex("#d6ceb8"), board: "carpet", floor: hex("#6e2434"), second: hex("#b89c5c"), wide: 2, cut: [1.1, 3.8], above: hex("#6a5a44"), top: hex("#4a3c34") },
  ears: { dado: hex("#4a2c1c"), paper: hex("#1f5a4c"), other: hex("#1a5044"), board: "carpet", floor: hex("#223c3a"), second: hex("#b08a48"), wide: 1.3, cut: [1.0, 3.6], stripes: 2, above: hex("#0e2a26") },
  gallery: { dado: hex("#2a1a24"), paper: hex("#5c2a34"), other: hex("#52242e"), board: "planks", floor: hex("#54403e"), cut: [1.0, 3.0], above: hex("#2c0f18"), top: hex("#4a141a") },
  theatre: { dado: hex("#3a2a20"), paper: hex("#5a6a70"), other: hex("#50606a"), board: "planks", floor: hex("#5e4a38"), cut: [1.2, 3.2] },
  jars: { dado: hex("#2c2a20"), paper: hex("#8a8a4a"), other: hex("#7e7e42"), board: "planks", floor: hex("#5a4a34"), cut: [0.6, 3.6], above: hex("#2a2e16"), top: hex("#22260f") },
  tubs: { dado: hex("#e2e6e2"), paper: hex("#e2e6e2"), other: hex("#d4dad8"), board: "tiles", floor: hex("#d8dcd6"), second: hex("#a8b8ba"), wide: 0.9, cut: [2.0, 2.2], above: hex("#9fb0ae"), top: hex("#5a6c70") },
  plunge: { dado: hex("#174a78"), paper: hex("#2a6aa0"), other: hex("#235f94"), board: "tiles", floor: hex("#2c6ea2"), second: hex("#1d5080"), wide: 1, cut: [1.6, 4.2], above: hex("#0d2a50"), top: hex("#0b2244") },
  needles: { dado: hex("#7c3c24"), paper: hex("#a85a38"), other: hex("#9a5032"), board: "tiles", floor: hex("#b08a6c"), second: hex("#6e4632"), wide: 0.8, cut: [0.4, 3.6], above: hex("#3a1c14"), top: hex("#2e1610") },
  drain: { dado: hex("#2c4438"), paper: hex("#5c7c5e"), other: hex("#527256"), dadoSkin: Skin.brick, skin: Skin.brick, board: "tiles", floor: hex("#66786a"), second: hex("#3e5248"), wide: 1.2, cut: [1.3, 3.0], above: hex("#1c2e26"), top: hex("#18281f") },
  wrong: { dado: hex("#0f1a2e"), paper: hex("#3c4450"), other: hex("#353d49"), board: "planks", floor: hex("#1b2944"), cut: [1.9, 2.9], above: hex("#c3c4b8"), top: hex("#aab0a8") },
  office: { dado: hex("#3e2a1c"), paper: hex("#8c7038"), other: hex("#806632"), board: "planks", floor: hex("#6a4e32"), cut: [1.2, 3.4], above: hex("#2e2414"), top: hex("#261c10") },
  boots: { dado: hex("#3a3c34"), paper: hex("#b0923a"), other: hex("#a28634"), board: "flags", floor: hex("#6c6a60"), cut: [1.0, 3.0], above: hex("#33301c"), top: hex("#26241a") },
  // The third.
  throat: { dado: hex("#6a2a30"), paper: hex("#c06a62"), other: hex("#b05c56"), dadoSkin: Skin.brick, skin: Skin.brick, board: "flags", floor: hex("#8a4a48"), cut: [0.5, 3.7], above: hex("#6a2228"), top: hex("#5a1c24") },
  drift: { dado: hex("#e8e4d8"), paper: hex("#6fb0e0"), other: hex("#67a8d8"), board: "planks", floor: hex("#c8b48c"), cut: [0.8, 4.3], above: hex("#5a98cc"), top: hex("#4a86bc") },
  hung: { dado: hex("#0c1018"), paper: hex("#141a26"), other: hex("#111620"), dadoSkin: Skin.stone, skin: Skin.stone, board: "planks", floor: hex("#4a4c54"), cut: [0.3, 3.0], above: hex("#080a12"), top: hex("#080a12") },
  engine: { dado: hex("#5a3a1c"), paper: hex("#8a6234"), other: hex("#7e582e"), board: "flags", floor: hex("#5a5248"), cut: [1.5, 3.6], above: hex("#2a1c10"), top: hex("#2a1c10") },
  hush: { dado: hex("#b8b8b4"), paper: hex("#cfcfca"), other: hex("#c8c8c3"), board: "planks", floor: hex("#4c4c4e"), cut: [0.3, 4.3], above: hex("#c0c0bb"), top: hex("#9a9a96") },
  cinder: { dado: hex("#1c1b20"), paper: hex("#34323a"), other: hex("#2e2c34"), dadoSkin: Skin.brick, skin: Skin.brick, board: "flags", floor: hex("#a5a29e"), cut: [1.2, 4.3], above: hex("#24232a") },
  frames: { dado: hex("#3a2c26"), paper: hex("#7c5c48"), other: hex("#725440"), dadoSkin: Skin.plaster, skin: Skin.plaster, board: "planks", floor: hex("#5a463c"), cut: [0.4, 4.0], above: hex("#2a1e1c"), top: hex("#2a1e1c") },
  one: { dado: hex("#16223e"), paper: hex("#28406e"), other: hex("#243a64"), dadoSkin: Skin.stone, skin: Skin.stone, board: "flags", floor: hex("#4a5e88"), cut: [0.8, 4.2], above: hex("#1c2e54") },
  asleep: { dado: hex("#16342c"), paper: hex("#8a9a78"), other: hex("#80906e"), board: "tiles", floor: hex("#1f4a3e"), second: hex("#173a31"), wide: 1.6, cut: [1.3, 3.2], above: hex("#22322a"), top: hex("#1a2822") },
  ring: { dado: hex("#b03a48"), paper: hex("#f0dcae"), other: hex("#ecd6a4"), board: "tiles", floor: hex("#e4c67c"), second: hex("#c0485a"), wide: 2, cut: [0.8, 4.2], stripes: 3, top: hex("#5a2434") },
  bones: { dado: hex("#7a7464"), paper: hex("#d4ccb4"), other: hex("#c8bfa6"), dadoSkin: Skin.stone, skin: Skin.stone, board: "flags", floor: hex("#b0a890"), cut: [0.5, 4.3], above: hex("#b4ab94") },
  ticking: { dado: hex("#5a3c30"), paper: hex("#a88468"), other: hex("#9c7a60"), board: "carpet", floor: hex("#d8d0bc"), second: hex("#5a78a8"), wide: 0.8, cut: [0.4, 3.8], above: hex("#4a342c"), top: hex("#3a2824") },
  bell: { dado: hex("#14122a"), paper: hex("#2c2858"), other: hex("#28244e"), dadoSkin: Skin.stone, skin: Skin.stone, board: "tiles", floor: hex("#1e1c38"), second: hex("#b8904a"), wide: 2.4, cut: [0.7, 4.2], above: hex("#1e1b40") },
  bars: { dado: hex("#120a0e"), paper: hex("#2a1418"), other: hex("#241115"), dadoSkin: Skin.brick, skin: Skin.brick, board: "flags", floor: hex("#4a2c2c"), cut: [0.4, 3.6], above: hex("#10080c"), top: hex("#10080c") },
  bearers: { dado: hex("#4a4c50"), paper: hex("#7c7e80"), other: hex("#747678"), dadoSkin: Skin.stone, skin: Skin.plaster, board: "flags", floor: hex("#56585c"), cut: [1.1, 3.0], above: hex("#2c2e34"), top: hex("#26282e") },
  hall: { dado: mixTone(TONE.plum, TONE.slate, 0.35), paper: TONE.lime, other: TONE.bone, skin: Skin.plaster, board: "planks", floor: TONE.board },
  parlour: { dado: hex("#3b2220"), paper: hex("#8a4238"), other: hex("#7c3a32"), board: "planks", floor: hex("#6f4a38"), cut: [1.0, 3.2] },
  paper: { dado: TONE.slate, paper: TONE.paper, other: TONE.paperDark, board: "planks", floor: mixTone(TONE.board, TONE.slate, 0.4) },
  chapel: { dado: hex("#4a2026"), paper: hex("#b8925a"), other: hex("#a88350"), dadoSkin: Skin.stone, skin: Skin.stone, board: "flags", floor: hex("#8a5f4a"), cut: [0.9, 3.6], above: hex("#3a141c"), top: hex("#2a1018") },
  rim: { dado: hex("#2a1a1c"), paper: hex("#7a3422"), other: hex("#6c2c1e"), dadoSkin: Skin.brick, skin: Skin.brick, board: "flags", floor: hex("#6a5650"), cut: [0.6, 3.2], above: hex("#2a1012"), top: hex("#2a1210") },
  forge: { dado: hex("#22242e"), paper: hex("#4a4650"), other: hex("#403c48"), dadoSkin: Skin.brick, skin: Skin.brick, board: "flags", floor: hex("#5a5058"), cut: [1.6, 3.8], above: hex("#1c1418"), top: hex("#241618") },
  choir: { dado: hex("#3a0f1c"), paper: hex("#a02a3a"), other: hex("#902434"), board: "carpet", floor: hex("#5a1a2a"), second: hex("#d8b04a"), wide: 1.5, cut: [0.5, 4.2], top: hex("#2a0e18") },
  flue: { dado: TONE.brick, paper: mixTone(TONE.brick, TONE.lime, 0.45), other: mixTone(TONE.brick, TONE.lime, 0.3), dadoSkin: Skin.brick, skin: Skin.brick, board: "flags", floor: scale(TONE.flag, 0.92) },
  linen: { dado: hex("#a8c0d4"), paper: hex("#f0f4f6"), other: hex("#e2eaee"), board: "tiles", floor: hex("#e4ecf0"), second: hex("#b4c8d6"), wide: 1.1, cut: [0.9, 4.0], above: hex("#8fa8bc"), top: hex("#5a7084") },
  well: { dado: hex("#2c4a38"), paper: hex("#5f8a64"), other: hex("#567e5c"), dadoSkin: Skin.stone, skin: Skin.stone, board: "flags", floor: hex("#64786a"), cut: [0.8, 3.4], above: hex("#16302a"), top: hex("#12281f") },
  yard: { dado: TONE.damp, paper: mixTone(TONE.brick, TONE.damp, 0.5), other: TONE.brick, dadoSkin: Skin.stone, skin: Skin.brick, board: "flags", floor: TONE.flag },
  corridor: { dado: scale(TONE.bone, 0.86), paper: scale(TONE.inkLit, 1.5), other: scale(TONE.inkLit, 1.85), board: "planks", floor: mixTone(TONE.board, TONE.wood, 0.4) },
  wash: { dado: hex("#8d5648"), paper: hex("#8d5648"), other: hex("#7e4c40"), dadoSkin: Skin.brick, skin: Skin.brick, board: "flags", floor: mixTone(TONE.flag, TONE.damp, 0.3), cut: [0.21, 2.6] },
  boiler: { dado: TONE.brickDark, paper: mixTone(TONE.brick, TONE.patch, 0.5), other: mixTone(TONE.brick, TONE.patch, 0.3), dadoSkin: Skin.brick, skin: Skin.brick, board: "flags", floor: scale(TONE.flag, 0.72) },
  cistern: { dado: TONE.damp, paper: TONE.lime, other: scale(TONE.lime, 0.9), dadoSkin: Skin.brick, skin: Skin.brick, board: "flags", floor: scale(TONE.damp, 0.8) },
} as const satisfies Record<string, Style>;

/** The rooms round the ward, by where they lie. */
function secondNight(x: number, y: number, z: number): Style | undefined {
  if (x > 44.2) {
    if (x > 67.3) return z > -13 ? STYLES.darkroom : STYLES.snuffed;
    return z > 0.5 ? STYLES.palms : STYLES.keys;
  }
  if (z < 3.8 && x > -23) {
    if (z < -17.6 && x > 34.2) return x < 42 ? STYLES.keys : STYLES.snuffed;
    if (z < -17.6 && x > 11.8) return STYLES.locks;
    if (z < -19.8) return STYLES.confess;
    if (x < 2.2 && z < 0.5) return STYLES.robes;
    return z < 1.6 || x > 27.6 ? STYLES.ears : undefined;
  }
  if (x < -46.4) {
    if (z > 82.8) return STYLES.drain;
    if (z > 45) return STYLES.wrong;
    return z > 21 ? STYLES.office : z < -3.8 ? STYLES.boots : undefined;
  }
  if (z < 1.7) return x < -30 ? STYLES.boots : undefined;
  if (z > 85.8) return x > 9 ? STYLES.tubs : x > -20.3 ? STYLES.plunge : STYLES.needles;
  if (x > 18.8 && z > 61.5) return STYLES.jars;
  if (z > 58.4) return STYLES.theatre;
  if (z > 26.4 && x < -29.8 && z < 45.2) return STYLES.entry;
  if (z > 51.6 && x > -25.4 && y > Y.ward - 1) return STYLES.gallery;
  return z > 45 && x < -25 ? STYLES.entry : undefined;
}
/** The two rounds of the third night: one behind the foundry, one behind the well court. */
function thirdNight(x: number, y: number, z: number): Style | undefined {
  if (y > Y.linen - 0.9) {
    if (x < -26 && y < Y.linen + 1.1) return STYLES.ticking;
    if (y > Y.foundry + 0.6 || y < ENGINE_Y - 0.6) return undefined;
    if (z < 15.9 && x < 39.6 && x > 32.4 && z > -9.2) return STYLES.throat;
    if (z < -8.5 && x > 28 && x < 51.6) return STYLES.drift;
    if (x > 51 && z < 3.4) return STYLES.hung;
    if (x > 76 && z < 44.6) return STYLES.engine;
    if (x > 66.2) return STYLES.hush;
    return x > 42.2 ? STYLES.cinder : undefined;
  }
  if (y < Y.well - 0.6) return undefined;
  if (z < -12.2) return x > -53.2 ? STYLES.frames : STYLES.one;
  if (x < -28.2 && z < 64.2) return z < 20.2 ? STYLES.asleep : z < 42.2 ? STYLES.ring : STYLES.entry;
  if (z > 60.2) return x < -45.9 ? STYLES.bones : x < -26.2 ? STYLES.ticking : STYLES.bell;
  return z > 52.3 ? STYLES.bars : z > 20.2 && x < -17 ? STYLES.bearers : undefined;
}
export function styleAt(x: number, y: number, z: number): Style {
  const third = y < Y.foundry + 1 ? thirdNight(x, y, z) : undefined;
  if (third) return third;
  if (y > ATTIC - 0.6 && x > -44) return z < -8 && x > -7.2 ? STYLES.playroom : STYLES.loft;
  if (y > -1 && (x < -42.2 || (z < 1.5 && x < -7))) return STYLES.corridor;
  if (y > Y.top - 3) return x < -16 ? (z < 26.2 ? STYLES.cloister : STYLES.hall) : z < 1.8 ? STYLES.entry : x > 16 ? STYLES.parlour : STYLES.hall;
  if (y > Y.paper - 3.5) {
    if (x > 44.3 || (x > 42.2 && z > 42 && z < 51)) return STYLES.hotel;
    if (z < -5.2) return x > 14 ? STYLES.hotel : STYLES.boiler;
    if (z < 3 && x < 14.2) return STYLES.boiler;
    if (z < 36) return x > 18 ? STYLES.baths : z < 20 ? STYLES.wash : STYLES.paper;
    if (x > 24) return z < 52 ? STYLES.pantry : STYLES.velvet;
    return x < -16 ? (z > 47.8 ? STYLES.optician : STYLES.hall) : z > 51.8 ? STYLES.arsenic : STYLES.paper;
  }
  const second = y > Y.ward - 3.2 ? secondNight(x, y, z) : undefined;
  if (second) return second;
  if (y > Y.ward - 4) return z > 26.2 ? STYLES.hall : x > 24 ? STYLES.glasshouse : x < -24 ? STYLES.cradle : STYLES.sick;
  if (y > Y.flue - 2.5) return z > 48 ? STYLES.rim : STYLES.flue;
  if (y > Y.chapel - 1.5) return STYLES.chapel;
  if (y > Y.foundry - 2) return STYLES.forge;
  if (y > Y.linen - 1) return STYLES.linen;
  if (y > Y.well - 4) return x > -12.1 && z > 6.3 ? STYLES.choir : STYLES.well;
  return y > Y.court - 3 ? STYLES.yard : STYLES.cistern;
}

/** One stretch of wall over one stretch of floor: skirting, panels, a rail, paper, and above that the ink. */
function panel(site: Site, a: Flat, b: Flat, n: Flat, ya: number, yb: number, high: number, odd: boolean): void {
  const { mesh, next } = site;
  const style = styleAt((a[0] + b[0]) / 2 + n[0] * 0.5, (ya + yb) / 2, (a[1] + b[1]) / 2 + n[1] * 0.5);
  const tall = high === Infinity ? ROOM : high;
  const p = ([x, z]: Flat, y: number, up: number, out = 0): Vec3 => [x + n[0] * out, y + up, z + n[1] * out];
  const band = (from: number, to: number, look: Look, out = 0): void => {
    if (to > tall) to = tall;
    if (to - from < 0.01) return;
    face(mesh, [p(a, ya, from, out), p(b, yb, from, out), p(b, yb, to, out), p(a, ya, to, out)], [n[0], 0, n[1]], look);
    if (out > 0.005) face(mesh, [p(a, ya, to, out), p(b, yb, to, out), p(b, yb, to), p(a, ya, to)], [0, 1, 0], { ...look, color: scale(look.color, 1.2) });
  };
  const wood: Look = { color: TONE.skirt, id: 31 };
  const [low, top] = style.cut ?? [1.02, 2.5];
  const above = style.above ?? TONE.ink;
  band(0, 0.2, wood, 0.035);
  band(0.2, low, { color: vary(next, style.dado, 0.07), skin: style.dadoSkin ?? Skin.wood, id: odd ? 57 : 143 });
  band(low, low + 0.08, { ...wood, color: scale(TONE.skirt, 1.35) }, 0.04);
  band(low + 0.08, top, { color: vary(next, odd ? style.other : style.paper, 0.05), skin: style.skin ?? Skin.plain, id: odd ? 91 : 201 });
  if (style.stripes) for (let i = 0; i < style.stripes; i++) {
    const [k0, k1] = [(i + 0.22) / style.stripes, (i + 0.62) / style.stripes];
    const q = (k: number, up: number): Vec3 => p([a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k], ya + (yb - ya) * k, up, 0.006);
    face(mesh, [q(k0, low + 0.1), q(k1, low + 0.1), q(k1, Math.min(tall, top)), q(k0, Math.min(tall, top))], [n[0], 0, n[1]], { color: scale(style.dado, 1.15), id: 92 });
  }
  band(top, top + 0.1, { ...wood, color: scale(TONE.skirt, 1.1) }, 0.045);
  // Above the lamps everything drops into the dark.
  band(top + 0.1, top + 0.9, { color: mixTone(style.above ?? TONE.inkLit, style.paper, 0.12), skin: style.skin ?? Skin.plaster, id: 17 });
  band(top + 0.9, tall, { color: style.above ? scale(above, 0.8) : TONE.ink, skin: Skin.plaster, id: 17 });
  // Narrow styles between the panels.
  if (style.dadoSkin === undefined && odd) {
    const w = 0.09 / (Math.hypot(b[0] - a[0], b[1] - a[1]) || 1);
    const c: Flat = [a[0] + (b[0] - a[0]) * w, a[1] + (b[1] - a[1]) * w];
    const yc = ya + (yb - ya) * w;
    face(mesh, [p(a, ya, 0.2, 0.025), p(c, yc, 0.2, 0.025), p(c, yc, low, 0.025), p(a, ya, low, 0.025)], [n[0], 0, n[1]], { color: scale(style.dado, 1.18), id: 31 });
  }
}

/** The sides of a wall of the rules, wherever there is a room before them. */
function skin(site: Site, wall: WallBox): void {
  const [c, s] = [Math.cos(wall.turn ?? 0), Math.sin(wall.turn ?? 0)];
  const at = (x: number, z: number): Flat => [wall.x + x * c + z * s, wall.z - x * s + z * c];
  const way = (x: number, z: number): Flat => [x * c + z * s, -x * s + z * c];
  const { hw, hd, low, high } = wall;
  const sides: readonly (readonly [Flat, Flat, Flat])[] = [
    [at(-hw, hd), at(hw, hd), way(0, 1)],
    [at(hw, -hd), at(-hw, -hd), way(0, -1)],
    [at(hw, hd), at(hw, -hd), way(1, 0)],
    [at(-hw, -hd), at(-hw, hd), way(-1, 0)],
  ];
  for (const [a, b, n] of sides) {
    const long = Math.hypot(b[0] - a[0], b[1] - a[1]);
    const count = Math.max(1, Math.round(long / 2.0));
    const on = (k: number, out = 0): Flat => [a[0] + (b[0] - a[0]) * k + n[0] * out, a[1] + (b[1] - a[1]) * k + n[1] * out];
    for (let i = 0; i < count; i++) {
      const mid = on((i + 0.5) / count, 0.32);
      for (const y of floorsAt(mid[0], mid[1])) {
        // Behind the catwalk the wall is that of the ward.
        if (Math.abs(y - Y.catwalk) < 0.05) continue;
        const from = Math.max(0, low - y);
        if (y > high - 0.4 || y + ROOM < low + 0.2 || wallAt(mid[0], Math.max(y, low) + 0.8, mid[1])) continue;
        const hair = 0.012 / long;
        const [e, f] = [on(i / count + hair, 0.32), on((i + 1) / count - hair, 0.32)];
        const [ya, yb] = [besideAt(e[0], e[1], y), besideAt(f[0], f[1], y)];
        if (from > 0.3) {
          face(
            site.mesh,
            [[on(i / count)[0], low, on(i / count)[1]], [on((i + 1) / count)[0], low, on((i + 1) / count)[1]], [on((i + 1) / count)[0], Math.min(high, yb + ROOM), on((i + 1) / count)[1]], [on(i / count)[0], Math.min(high, ya + ROOM), on(i / count)[1]]],
            [n[0], 0, n[1]],
            { color: TONE.inkLit, skin: Skin.plaster },
          );
          continue;
        }
        panel(site, on(i / count), on((i + 1) / count), n, ya, yb, Math.min(high - y, y < Y.court - 2 ? CISTERN.high : ROOM), i % 2 === 0);
      }
    }
  }
}

// ---------- Floors and ceilings ----------

/** A corner of a floor box, told in shares of its half sizes, and its height there. */
function cornerOf(f: FloorBox, kx: number, kz: number): Vec3 {
  const [c, s] = [Math.cos(f.turn ?? 0), Math.sin(f.turn ?? 0)];
  const [x, z] = [kx * f.hw, kz * f.hd];
  return [f.x + x * c + z * s, f.y + ((f.rise ?? 0) * (kz + 1)) / 2, f.z - x * s + z * c];
}
const down = (p: Vec3, by: number): Vec3 => [p[0], p[1] - by, p[2]];

function boards(site: Site, f: FloorBox, style: Style): void {
  if (style.board === "tiles" || style.board === "carpet") return pattern(site, f, style);
  const { mesh, next } = site;
  const [wide, deep] = [f.hw * 2, f.hd * 2];
  const flags = style.board === "flags";
  // Planks lie across the way of a ramp, and along a gallery.
  const across = f.rise !== undefined || deep < wide ? "x" : "z";
  const [long, rows] = across === "x" ? [wide, deep] : [deep, wide];
  const n = Math.max(1, Math.round(rows / (flags ? 1.65 : 0.72)));
  const ids = [mesh.freshId(), mesh.freshId(), mesh.freshId()];
  for (let r = 0; r < n; r++) {
    const pieces = Math.max(1, Math.round(long / (flags ? 2.2 : 4.8)));
    const cuts = [0, ...Array.from({ length: pieces - 1 }, (_, i) => (i + 1 + ((r % 2) - 0.5) * 0.5 + (next() - 0.5) * 0.12) / pieces), 1];
    for (let i = 0; i < cuts.length - 1; i++) {
      const at = (along: number, over: number): Vec3 => (across === "x" ? cornerOf(f, along * 2 - 1, over * 2 - 1) : cornerOf(f, over * 2 - 1, along * 2 - 1));
      const four: Four = [at(cuts[i]!, r / n), at(cuts[i + 1]!, r / n), at(cuts[i + 1]!, (r + 1) / n), at(cuts[i]!, (r + 1) / n)];
      const worn = vary(next, style.floor, flags ? 0.13 : 0.16);
      face(mesh, four, [0, 1, 0], { color: worn, id: ids[(i + r) % 3]!, skin: flags ? Skin.stone : Skin.wood });
      // The joint, a finger wide, a shade darker.
      const thin = (flags ? 0.032 : 0.022) / (rows / n);
      const lift = (p: Vec3): Vec3 => [p[0], p[1] + 0.004, p[2]];
      face(mesh, [lift(at(cuts[i]!, r / n)), lift(at(cuts[i + 1]!, r / n)), lift(at(cuts[i + 1]!, (r + thin) / n)), lift(at(cuts[i]!, (r + thin) / n))], [0, 1, 0], { color: scale(style.floor, 0.42), id: 9 });
    }
  }
}

/** Tiles in two colours, or a carpet from wall to wall with lozenges in it. They lie on the metres of the house, so that rooms side by side agree. */
function pattern({ mesh, next }: Site, f: FloorBox, style: Style): void {
  const [each, second] = [style.wide ?? 1, style.second ?? scale(style.floor, 0.7)];
  const cornerAt = (kx: number, kz: number): Vec3 => cornerOf(f, kx, kz);
  const [nx, nz] = [Math.max(1, Math.round((f.hw * 2) / each)), Math.max(1, Math.round((f.hd * 2) / each))];
  const ids = [mesh.freshId(), mesh.freshId()];
  if (style.board === "carpet") {
    face(mesh, [cornerAt(-1, -1), cornerAt(1, -1), cornerAt(1, 1), cornerAt(-1, 1)], [0, 1, 0], { color: style.floor, id: ids[0]! });
    for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) {
      const at = (dx: number, dz: number): Vec3 => {
        const [x, y, z] = cornerAt(((i + 0.5 + dx) / nx) * 2 - 1, ((j + 0.5 + dz) / nz) * 2 - 1);
        return [x, y + 0.004, z];
      };
      const r = (i + j) % 2 ? 0.17 : 0.3;
      face(mesh, [at(0, -r), at(r, 0), at(0, r), at(-r, 0)], [0, 1, 0], { color: vary(next, (i + j) % 2 ? second : scale(style.floor, 0.68), 0.08), id: ids[1]! });
    }
    return;
  }
  for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) {
    const at = (kx: number, kz: number): Vec3 => cornerAt(((i + kx) / nx) * 2 - 1, ((j + kz) / nz) * 2 - 1);
    const odd = (Math.round((f.x - f.hw) / each) + i + Math.round((f.z - f.hd) / each) + j) % 2 !== 0;
    face(mesh, [at(0, 0), at(1, 0), at(1, 1), at(0, 1)], [0, 1, 0], { color: vary(next, odd ? second : style.floor, 0.09), skin: Skin.stone, id: ids[odd ? 1 : 0]! });
  }
}

/** Where the roof has gone: one sees the sky, and it rains in. */
export const HOLES: readonly { x0: number; x1: number; z0: number; z1: number }[] = [{ x0: -42, x1: -36.4, z0: 5.6, z1: 11.4 }, { x0: 18.4, x1: 24.4, z0: 6.8, z1: 12.4 }];

function ceiling(site: Site, f: FloorBox, style: Style): void {
  const { mesh } = site;
  const hole = f.y === ATTIC && !f.rise ? HOLES.find(({ x0, x1, z0, z1 }) => x0 > f.x - f.hw && x1 < f.x + f.hw && z0 > f.z - f.hd && z1 < f.z + f.hd) : undefined;
  if (hole) {
    const [x0, x1, z0, z1, y] = [f.x - f.hw, f.x + f.hw, f.z - f.hd, f.z + f.hd, f.y + ROOM];
    const lid: Look = { color: style.top ?? TONE.ink, skin: Skin.wood, id: 23 };
    for (const [a, b, c, d] of [[x0, hole.x0, z0, z1], [hole.x1, x1, z0, z1], [hole.x0, hole.x1, z0, hole.z0], [hole.x0, hole.x1, hole.z1, z1]] as const) face(mesh, [[a, y, c], [b, y, c], [b, y, d], [a, y, d]], [0, -1, 0], lid);
    // Rafters run on over it, but for those that have broken off.
    for (let z = z0 + 0.4, i = 0; z < z1; z += 1.9, i++) {
      const cut = z > hole.z0 - 0.1 && z < hole.z1 + 0.1 && i % 3 !== 0;
      const beam: Look = { color: scale(style.dado, 0.6), skin: Skin.wood, id: 44 };
      for (const [a, b] of cut ? [[x0, hole.x0 + 0.5 + (i % 2) * 0.7], [hole.x1 - 0.4, x1]] as const : [[x0, x1]] as const) mesh.box((a + b) / 2, y - 0.26, z, b - a, 0.26, 0.18, beam, "");
    }
    return;
  }
  const up = (kx: number, kz: number, by = ROOM): Vec3 => down(cornerOf(f, kx, kz), -by);
  face(mesh, [up(-1, -1), up(1, -1), up(1, 1), up(-1, 1)], [0, -1, 0], { color: style.top ?? TONE.ink, skin: Skin.wood, id: 23 });
  // Rafters, the short way across, spaced every 2.0 m.
  const across = f.rise !== undefined || f.hd * 2 >= f.hw * 2;
  const n = Math.max(1, Math.round((across ? f.hd * 2 : f.hw * 2) / 2.0));
  for (let i = 0; i <= n; i++) {
    const k = -1 + (2 * i) / n;
    const half = 0.09 / (across ? f.hd : f.hw);
    const p = (e: number, side: number, by: number): Vec3 => (across ? up(e, Math.max(-1, Math.min(1, k + side * half)), by) : up(Math.max(-1, Math.min(1, k + side * half)), e, by));
    const look: Look = { color: style.top ? scale(style.top, 1.5) : scale(TONE.inkLit, 0.85), id: 44 };
    face(mesh, [p(-1, -1, ROOM - 0.24), p(1, -1, ROOM - 0.24), p(1, 1, ROOM - 0.24), p(-1, 1, ROOM - 0.24)], [0, -1, 0], look);
    for (const side of [-1, 1]) face(mesh, [p(-1, side, ROOM - 0.24), p(1, side, ROOM - 0.24), p(1, side, ROOM), p(-1, side, ROOM)], across ? [0, 0, side] : [side, 0, 0], look);
  }
}

// ---------- The shaft ----------

const [S0, S1, W0, W1] = [SHAFT.z - SHAFT.half, SHAFT.z + SHAFT.half, -SHAFT.half, SHAFT.half];
const { cut } = SHAFT;
/** The eight sides of the shaft, from the west side round by the north, each seen from inside. */
export const SIDES: readonly { a: Flat; b: Flat; n: Flat }[] = [
  { a: [W0, S0 + cut], b: [W0, S1 - cut], n: [1, 0] },
  { a: [W0, S1 - cut], b: [W0 + cut, S1], n: [Math.SQRT1_2, -Math.SQRT1_2] },
  { a: [W0 + cut, S1], b: [W1 - cut, S1], n: [0, -1] },
  { a: [W1 - cut, S1], b: [W1, S1 - cut], n: [-Math.SQRT1_2, -Math.SQRT1_2] },
  { a: [W1, S1 - cut], b: [W1, S0 + cut], n: [-1, 0] },
  { a: [W1, S0 + cut], b: [W1 - cut, S0], n: [-Math.SQRT1_2, Math.SQRT1_2] },
  { a: [W1 - cut, S0], b: [W0 + cut, S0], n: [0, 1] },
  { a: [W0 + cut, S0], b: [W0, S0 + cut], n: [Math.SQRT1_2, Math.SQRT1_2] },
];
/** Behind the broken places of the ash rim the shaft is open. */
const isGap = (x: number, z: number, y: number): boolean => z > S1 - 0.6 && Math.abs(y - Y.flue) < 0.1 && GAPS.some(({ from, to }) => x > from - 0.05 && x < to + 0.05);
/** Where the lift (`x: -6..6`) or the oculus bay (`x: 6.5..15`) opens through the shaft south face there is no railing. */
const isThrough = (x: number, y: number, z: number): boolean =>
  z < S0 + 0.6 && ((Math.abs(y - Y.well) < 0.6 && x > -LIFT.half - 0.1 && x < LIFT.half + 0.1) || (Math.abs(y - Y.linen) < 0.6 && x > 6.4 && x < 15.1));

function shaft(site: Site): void {
  const { mesh, next } = site;
  for (const { a, b, n } of SIDES) {
    const long = Math.hypot(b[0] - a[0], b[1] - a[1]);
    const count = Math.max(1, Math.round(long / 1.8));
    const on = (k: number, out = 0): Flat => [a[0] + (b[0] - a[0]) * k + n[0] * out, a[1] + (b[1] - a[1]) * k + n[1] * out];
    const toward: Vec3 = [n[0], 0, n[1]];
    for (let i = 0; i < count; i++) {
      const [k0, k1] = [i / count, (i + 1) / count];
      const [mid, e, f] = [on((k0 + k1) / 2, -0.4), on(k0 + 0.006, -0.4), on(k1 - 0.006, -0.4)];
      const open = floorsAt(mid[0], mid[1], Y.court + 0.5).map((y) => ({ low: [besideAt(e[0], e[1], y), besideAt(f[0], f[1], y)] as const, gap: false }));
      if (isGap(mid[0], mid[1] + 0.8, Y.flue)) open.push({ low: [Y.flue - 0.6, Y.flue - 0.6], gap: true });
      open.sort((p, q) => p.low[0] - q.low[0]);
      const p = (k: number, y: number, out = 0): Vec3 => [on(k, out)[0], y, on(k, out)[1]];
      const solid = (la: number, lb: number, ha: number, hb: number): void => {
        const tall = Math.min(ha - la, hb - lb);
        if (tall < 0.05) return;
        const rows = Math.max(1, Math.round(tall / 2.2));
        for (let r = 0; r < rows; r++) {
          const y = (la: number, ha: number, q: number): number => la + ((ha - la) * q) / rows;
          const high = (y(la, ha, r) - Y.court) / (SHAFT.high - Y.court);
          const tone = vary(next, mixTone(TONE.brick, TONE.brickDark, 0.25 + 0.5 * high), 0.1);
          face(mesh, [p(k0, y(la, ha, r)), p(k1, y(lb, hb, r)), p(k1, y(lb, hb, r + 1)), p(k0, y(la, ha, r + 1))], toward, { color: tone, skin: Skin.brick, id: 77 + (r % 2) });
        }
        // Around the courtyard the brick is limewashed as high as a man reaches with a brush, and damp at the foot.
        if (la === Y.court && tall > 2.8) {
          for (const [from, to, color] of [[0, 0.38, scale(TONE.damp, 0.9)], [0.38, 2.5, vary(next, TONE.bone, 0.09)]] as const) {
            face(mesh, [p(k0, la + from, 0.006), p(k1, lb + from, 0.006), p(k1, lb + to, 0.006), p(k0, la + to, 0.006)], toward, { color, skin: Skin.brick, id: 79 });
          }
        }
        // A window that has been bricked up from the inside, in every fourth stretch.
        if (tall > 2.9 && i % 4 === 1) {
          for (let base = Math.max(la, lb) + 0.75; base + 1.95 < Math.min(ha, hb) - 0.2; base += 4.2) {
            blind(mesh, next, (k, y, out) => p(k, y, out), k0, k1, base, toward);
          }
        }
      };
      let [la, lb]: [number, number] = [Y.court, Y.court];
      for (const { low: [ya, yb], gap } of open) {
        solid(la, lb, ya - 0.34, yb - 0.34);
        const edge: Look = { color: vary(next, TONE.bone, 0.08), skin: Skin.stone, id: 121 };
        const put = (u0: number, u1: number, out: number): void => {
          face(mesh, [p(k0, ya + u0, out), p(k1, yb + u0, out), p(k1, yb + u1, out), p(k0, ya + u1, out)], toward, edge);
          face(mesh, [p(k0, ya + u1, out), p(k1, yb + u1, out), p(k1, yb + u1, -0.05), p(k0, ya + u1, -0.05)], [0, 1, 0], { ...edge, color: scale(edge.color, 1.12) });
          face(mesh, [p(k0, ya + u0, out), p(k1, yb + u0, out), p(k1, yb + u0, 0), p(k0, ya + u0, 0)], [0, -1, 0], { ...edge, color: scale(edge.color, 0.5) });
        };
        if (!gap) {
          put(-0.34, 0.004, 0.13);
          if (!isThrough(mid[0], (ya + yb) / 2, mid[1])) rail(mesh, p(k0, ya, 0.05), p(k1, yb, 0.05));
        }
        const top = gap ? ROOM + 0.6 : ROOM;
        [la, lb] = [ya + top, yb + top];
        // The lintel over the opening.
        const lintel: Look = { color: scale(TONE.bone, 0.62), skin: Skin.stone, id: 122 };
        face(mesh, [p(k0, la, 0.08), p(k1, lb, 0.08), p(k1, lb + 0.3, 0.08), p(k0, la + 0.3, 0.08)], toward, lintel);
        face(mesh, [p(k0, la, 0.08), p(k1, lb, 0.08), p(k1, lb, -0.3), p(k0, la, -0.3)], [0, -1, 0], { ...lintel, color: scale(lintel.color, 0.6) });
      }
      solid(la, lb, SHAFT.high, SHAFT.high);
      // The parapet of the roof, against the sky.
      face(mesh, [p(k0, SHAFT.high, 0.18), p(k1, SHAFT.high, 0.18), p(k1, SHAFT.high + 0.5, 0.18), p(k0, SHAFT.high + 0.5, 0.18)], toward, { color: scale(TONE.bone, 0.7), skin: Skin.stone, id: 121 });
      face(mesh, [p(k0, SHAFT.high, 0.18), p(k1, SHAFT.high, 0.18), p(k1, SHAFT.high, 0), p(k0, SHAFT.high, 0)], [0, -1, 0], { color: TONE.brickDark, id: 121 });
    }
  }
}

/** A window with a stone frame and nothing behind it but rough brick. */
function blind(mesh: PaintMesh, next: () => number, p: (k: number, y: number, out?: number) => Vec3, k0: number, k1: number, base: number, toward: Vec3): void {
  const at = (u: number): number => k0 + (k1 - k0) * u;
  const quad = (u0: number, u1: number, y0: number, y1: number, out: number, look: Look): void =>
    face(mesh, [p(at(u0), base + y0, out), p(at(u1), base + y0, out), p(at(u1), base + y1, out), p(at(u0), base + y1, out)], toward, look);
  for (let r = 0; r < 4; r++) {
    quad(0.14, 0.86, r * 0.48, (r + 1) * 0.48, 0.012, { color: vary(next, TONE.patch, 0.22), skin: Skin.brick, id: 60 + (r % 3) });
  }
  const frame: Look = { color: scale(TONE.bone, 0.72), skin: Skin.stone, id: 121 };
  for (const [u0, u1, y0, y1, out] of [[0.04, 0.16, 0, 1.92, 0.07], [0.84, 0.96, 0, 1.92, 0.07], [0, 1, 1.92, 2.16, 0.1], [-0.02, 1.02, -0.16, 0, 0.16]] as const) {
    quad(u0, u1, y0, y1, out, frame);
    face(mesh, [p(at(u0), base + y1, out), p(at(u1), base + y1, out), p(at(u1), base + y1, 0), p(at(u0), base + y1, 0)], [0, 1, 0], { ...frame, color: scale(frame.color, 1.3) });
    face(mesh, [p(at(u0), base + y0, out), p(at(u1), base + y0, out), p(at(u1), base + y0, 0), p(at(u0), base + y0, 0)], [0, -1, 0], { ...frame, color: scale(frame.color, 0.4) });
  }
}

export function shell(site: Site): void {
  const { mesh } = site;
  for (const floor of floors) {
    if (floor.shape !== "box" || floor.mover || floor.id || floor.tag === "bay" || floor.tag === "catwalk" || floor.tag === "chute" || floor.tag === "hung-bed") continue;
    const style = styleAt(floor.x, floor.y, floor.z);
    if (floor.turn && !floor.rise) {
      // Only the triangle behind the cut: the rest lies in the rooms beside it.
      const sign = (v: number, about: number): 1 | -1 => (v > about ? 1 : -1);
      const [sx, sz] = [sign(floor.x, 0), sign(floor.z, SHAFT.z)];
      const [px, pz] = [sx * SHAFT.half, SHAFT.z + sz * SHAFT.half];
      const tri: Four = [[px, floor.y, pz], [px, floor.y, pz], [px, floor.y, pz - sz * cut], [px - sx * cut, floor.y, pz]];
      const look: Look = { color: style.floor, skin: style.board === "planks" ? Skin.wood : Skin.stone };
      const [one, two, three] = [tri[0], tri[2], tri[3]];
      const flip = sx * sz > 0;
      const put = (y: number, n: Vec3, how: Look, turn: boolean): void => {
        const q = [one, two, three].map((v) => [v[0], v[1] + y, v[2]] as Vec3) as [Vec3, Vec3, Vec3];
        if (turn) mesh.tri(q[0], q[1], q[2], n, n, n, how);
        else mesh.tri(q[0], q[2], q[1], n, n, n, how);
      };
      put(0, [0, 1, 0], look, flip);
      put(ROOM, [0, -1, 0], { color: TONE.ink, skin: Skin.wood, id: 23 }, !flip);
      continue;
    }
    boards(site, floor, style);
    if (floor.y > Y.court + 1 && floor.tag !== "tall") ceiling(site, floor, style);
  }
  for (const wall of walls) if (wall.shape === "box" && wall.tag === undefined && !wall.id && !wall.mover) skin(site, wall);
  shaft(site);
  // Behind the broken places of the ash rim: walls that go on down into the dark.
  for (const { from, to } of GAPS) {
    const [z0, z1, deep] = [S1, RIM.z1, Y.flue - 6.6];
    const dark: Look = { color: mixTone(TONE.brick, TONE.ink, 0.55), skin: Skin.brick };
    const style = STYLES.flue;
    face(mesh, [[from, deep, z1], [to, deep, z1], [to, Y.flue, z1], [from, Y.flue, z1]], [0, 0, -1], dark);
    // A little wider than the hole, behind the panels beside it, which end where they like.
    const [w0, w1, back] = [from - 1.1, to + 1.1, z1 + 0.02];
    face(mesh, [[w0, Y.flue, back], [w1, Y.flue, back], [w1, Y.flue + 2.5, back], [w0, Y.flue + 2.5, back]], [0, 0, -1], { color: scale(style.paper, 0.92), skin: Skin.brick });
    face(mesh, [[w0, Y.flue + 2.5, back], [w1, Y.flue + 2.5, back], [w1, Y.flue + ROOM + 0.6, back], [w0, Y.flue + ROOM + 0.6, back]], [0, 0, -1], { color: TONE.ink, skin: Skin.plaster, id: 17 });
    for (const [x, s] of [[from, 1], [to, -1]] as const) face(mesh, [[x, deep, z0], [x, deep, z1], [x, Y.flue - 0.02, z1], [x, Y.flue - 0.02, z0]], [s, 0, 0], dark);
    face(mesh, [[from, deep, z0], [to, deep, z0], [to, deep, z1], [from, deep, z1]], [0, 1, 0], { color: TONE.ink });
    face(mesh, [[from - 0.1, Y.flue + ROOM, z0], [to + 0.1, Y.flue + ROOM, z0], [to + 0.1, Y.flue + ROOM, z1], [from - 0.1, Y.flue + ROOM, z1]], [0, -1, 0], { color: TONE.ink, skin: Skin.wood, id: 23 });
  }
  // The edges of the spillway pit under the grate.
  for (const side of [-1, 1]) {
    face(mesh, [[side * GRATE.hw, Y.cistern, GRATE.z0], [side * GRATE.hw, Y.cistern, CISTERN.z0], [side * GRATE.hw, Y.court, CISTERN.z0], [side * GRATE.hw, Y.court, GRATE.z0]], [-side, 0, 0], { color: TONE.damp, skin: Skin.brick });
  }
}
export { STYLES, stone };
