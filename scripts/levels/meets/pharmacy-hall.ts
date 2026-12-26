import * as THREE from "three";
import { CALL } from "../../../src/levels/meets/pharmacy";
import { ROUND } from "../../../src/levels/places/pharmacy-rules";
import { hex, type Rgb } from "../../../src/ui/campaign/town/mesh";
import type { TownView } from "../../../src/ui/campaign/town/view";
import { setSky, type Sky } from "../mood";
import type { Kit, Thing } from "../things";
import { blows, held, mix, smooth } from "./camera";
import { HITS } from "./pharmacy-cameras";
import { FIRST, waveAt } from "./pharmacy-wave";
import { cornicePiece, counterPiece, CROWN, crownPiece, drawerSpot, DRAWERS, smallDrawer } from "./pharmacy-models";
import { odd } from "../../arena/midnight/scene-strokes";

/** The round hall in the scene: its lamps go out and burn red, its drawers open, and its air changes colour. */

const TAU = Math.PI * 2;
/** The wall has turned by so much when the last beat of the fight before is over. */
export const TURNED = ROUND.turns;
const STEP = TAU / ROUND.pieces;
/** The piece of the wall with the way in has no drawers. */
const DOOR = ROUND.pieces / 2;

// ---------- Lamps ----------

/** One lamp after another goes out, the farthest first, and that over the counter last. */
export const lampOut = (k: number): number => mix(CALL.lamps[0], CALL.lamps[1], k);
/** In the same order they come on again once he has landed, from him who has come towards the man: the last one as he has his own eyes back. */
const lampOn = (k: number): number => mix(CALL.lands + 0.1, CALL.ends - 0.16, k);
/** A tube that comes on stutters once: 0..1. */
export const relit = (t: number, k: number): number => {
  const since = t - lampOn(k);
  return since < 0 ? 0 : since < 0.05 ? 0.8 : since < 0.09 ? 0.25 : 1;
};
/** How much a lamp gives whose turn is at `k`, 0..1 of the way. It flares up before it dies. */
const burns = (t: number, k: number): number => {
  const out = lampOut(k);
  return t < out ? 1 + 0.5 * smooth(out - 0.09, out - 0.02, t) : Math.max(0, 1 - (t - out) / 0.06) + relit(t, k);
};
/** Red light out of the counter, from the burst until the lamps are back. */
const embersAt = (t: number): number =>
  t < CALL.bursts ? 0 : mix(0.35, 1, smooth(CALL.bursts, CALL.clench, t) ** 2) * (0.75 + 1.1 * blows(t, HITS, 6)) * (1 - 0.3 * smooth(CALL.fists[1], CALL.over, t)) * (1 - smooth(CALL.back + 0.1, CALL.ends - 0.05, t));

interface Layer {
  x: number;
  y: number;
  z: number;
  radius: number;
  color: Rgb;
  power(t: number): number;
}
const around = (i: number, r: number): { x: number; z: number } => {
  const a = ((i + 0.5) / 8) * TAU;
  return { x: Math.sin(a) * r, z: ROUND.z + Math.cos(a) * r };
};
const stands = { x: 0, z: 176 };
const LAYERS: readonly Layer[] = [
  { x: 0, y: 6.2, z: ROUND.z, radius: 13, color: hex("#b6ecd4"), power: (t) => (t < CALL.back ? 1.3 * burns(t, 1) * (1 - 0.6 * smooth(CALL.lamps[0], CALL.rings[1], t)) : 1.3 * relit(t, 0.45)) },
  // While the others go out, this one shines on the bell alone.
  { x: 0, y: 5.5, z: 178.9, radius: 3.4, color: hex("#fff0c8"), power: (t) => 1.7 * smooth(CALL.lamps[0], CALL.rings[1], t) * (t < lampOut(1) ? 1 : 0) },
  // North first, so that the dark comes towards him.
  ...Array.from({ length: 8 }, (_, i): Layer => ({ ...around(i, 9.6), y: 5.2, radius: 8, color: hex(i % 2 ? "#a9e2cb" : "#9ad2be"), power: (t) => 0.6 * burns(t, [0, 0.3, 0.6, 0.85, 0.85, 0.6, 0.3, 0][i]!) })),
  // What is left to him: a small gold light of his own.
  { ...stands, y: 2.6, radius: 4.2, color: hex("#ffc45e"), power: (t) => (t < CALL.bursts ? 1.5 * smooth(CALL.lamps[1] - 0.2, CALL.lamps[1] + 0.5, t) : 0.65 * (1 - smooth(CALL.back, CALL.ends - 0.05, t))) },
  // The paper is so white that it lights the dome.
  { x: 0, y: 8, z: 180, radius: 14, color: hex("#8fc4ff"), power: (t) => 0.85 * smooth(CALL.drawers[2], CALL.above, t) * (1 - 0.8 * smooth(CALL.stops, CALL.still, t)) * (1 - smooth(CALL.bursts, CALL.bursts + 0.15, t)) },
  // The open drawers shine on the floor before them, where the wave is.
  { x: Math.sin(FIRST - 0.6) * 11, y: 2.6, z: ROUND.z + Math.cos(FIRST - 0.6) * 11, radius: 9, color: hex("#ffcf7a"), power: (t) => 1.1 * smooth(CALL.drawers[2], CALL.drawers[2] + 0.4, t) * (1 - smooth(CALL.above, CALL.above + 0.6, t)) },
  { x: Math.sin(FIRST - 1.9) * 11, y: 2.6, z: ROUND.z + Math.cos(FIRST - 1.9) * 11, radius: 9, color: hex("#ffcf7a"), power: (t) => 1.1 * smooth(CALL.drawers[2] + 0.6, CALL.drawers[2] + 1.1, t) * (1 - smooth(CALL.above, CALL.above + 0.6, t)) },
  { x: 0, y: 2.2, z: ROUND.z, radius: 14, color: hex("#ff3c1c"), power: (t) => (t < CALL.back ? (t < CALL.clench ? 2.4 : 1.1) * embersAt(t) : 0) },
  { x: 0, y: 2.2, z: 188.9, radius: 9, color: hex("#ff4a22"), power: (t) => (t < CALL.back ? 0 : 1.6 * embersAt(t)) },
  // Cold light from behind, that keeps their edges from the red.
  { x: -10, y: 7, z: 176, radius: 11, color: hex("#5c86ff"), power: (t) => 0.45 * smooth(CALL.bursts, CALL.bursts + 0.3, t) * (1 - smooth(CALL.back, CALL.ends - 0.05, t)) },
];
const [WIDE, CELL] = [44, 0.72];
/** Lamplight for the hall alone, worked out anew for every picture: a map as `bakeField` makes it. */
function createLight(view: TownView): { show(t: number): void; hide(): void } {
  const { shared } = view;
  const [x0, z0] = [-WIDE * CELL * 0.5, ROUND.z - WIDE * CELL * 0.5];
  const cells = WIDE * WIDE;
  const shares = LAYERS.map(({ x, z, radius }) => Float32Array.from({ length: cells }, (_, k) => {
    const [dx, dz] = [x0 + ((k % WIDE) + 0.5) * CELL - x, z0 + (Math.floor(k / WIDE) + 0.5) * CELL - z];
    const edge = Math.max(0, 1 - (dx * dx + dz * dz) / (radius * radius));
    return (edge * edge) / (1 + (dx * dx + dz * dz) * 0.09);
  }));
  const [light, toward] = [0, 1].map(() => {
    const made = new THREE.DataTexture(new Uint16Array(cells * 4), WIDE, WIDE, THREE.RGBAFormat, THREE.HalfFloatType);
    made.minFilter = made.magFilter = THREE.LinearFilter;
    return made;
  }) as [THREE.DataTexture, THREE.DataTexture];
  const [half, field] = [THREE.DataUtils.toHalfFloat, new THREE.Vector4(x0, z0, 1 / (WIDE * CELL), 1 / (WIDE * CELL))];
  let was: { lamp: unknown; toward: unknown; field: THREE.Vector4 } | null = null;
  const lay = (t: number): void => {
    const [a, b] = [light.image.data as unknown as Uint16Array, toward.image.data as unknown as Uint16Array];
    const powers = LAYERS.map((layer) => Math.max(0, layer.power(t)));
    const on = LAYERS.map((_, i) => i).filter((i) => powers[i]! > 0.001);
    for (let k = 0; k < cells; k++) {
      let [red, green, blue, sum, high, sx, sz] = [0, 0, 0, 0, 0, 0, 0];
      const [x, z] = [x0 + ((k % WIDE) + 0.5) * CELL, z0 + (Math.floor(k / WIDE) + 0.5) * CELL];
      for (const i of on) {
        const much = shares[i]![k]! * powers[i]!;
        if (much <= 0) continue;
        const { color } = LAYERS[i]!;
        red += color[0] * much;
        green += color[1] * much;
        blue += color[2] * much;
        sum += much;
        high += LAYERS[i]!.y * much;
        sx += (LAYERS[i]!.x - x) * much;
        sz += (LAYERS[i]!.z - z) * much;
      }
      const o = k * 4;
      a[o] = half(red / 4);
      a[o + 1] = half(green / 4);
      a[o + 2] = half(blue / 4);
      a[o + 3] = half((sum > 0 ? high / sum : 3) / 8);
      b[o] = half(held((sum > 0 ? sx / sum : 0) / 24 + 0.5));
      b[o + 1] = half(held((sum > 0 ? sz / sum : 0) / 24 + 0.5));
      b[o + 2] = b[o + 3] = half(1);
    }
    light.needsUpdate = toward.needsUpdate = true;
  };
  lay(0);
  return {
    show(t) {
      const uField = shared.uField!.value as THREE.Vector4;
      was ??= { lamp: shared.tLamp!.value, toward: shared.tLampDir!.value, field: uField.clone() };
      lay(t);
      shared.tLamp!.value = light;
      shared.tLampDir!.value = toward;
      uField.copy(field);
    },
    hide() {
      if (!was) return;
      shared.tLamp!.value = was.lamp;
      shared.tLampDir!.value = was.toward;
      (shared.uField!.value as THREE.Vector4).copy(was.field);
      was = null;
    },
  };
}

// ---------- Air ----------

interface Air {
  air: string;
  haze: readonly [clear: number, each: number, most: number];
  below: string;
  above: string;
  moon: string;
}
/** Dark blue while the paper flies, a night sky as it stands still, wine red as it becomes somebody. */
const DARK: Air = { air: "#1c4468", haze: [12, 0.014, 0.5], below: "#22395c", above: "#31578c", moon: "#5580b8" };
const HUSH: Air = { air: "#10204e", haze: [4, 0.09, 0.9], below: "#0d1838", above: "#1c2f66", moon: "#33539a" };
const WINE: Air = { air: "#2a0a1c", haze: [9, 0.03, 0.6], below: "#1c0e1e", above: "#0e1a2c", moon: "#22304e" };
/** Over the held breath the glass is black, for the slips to hang before it. */
const NIGHT: Sky = { low: "#0b1434", high: "#060a1e", pale: "#152450", dark: "#040716", whirls: 0.35, whirl: "#1d3568", stars: 0, star: "#ffffff", moon: null };
/** And red as a fire far away for him to stand against. */
const BLAZE: Sky = { low: "#c8280f", high: "#5a0a12", pale: "#ff5a26", dark: "#2c050c", whirls: 0.7, whirl: "#ff4a1e", stars: 0, star: "#ffffff", moon: null };
function bakeSky(view: TownView, sky: Sky): { value: unknown }["value"] {
  const { tSky } = view.shared;
  const was = tSky!.value;
  setSky(view, sky);
  const night = tSky!.value;
  tSky!.value = was;
  return night;
}
/** How much of each there is. What is missing to 1 is the level's own. */
export function airAt(t: number): { dark: number; hush: number; wine: number } {
  const wine = smooth(CALL.bursts - 0.01, CALL.bursts + 0.1, t) * (1 - smooth(CALL.back + 0.1, CALL.ends - 0.04, t));
  const hush = smooth(CALL.stops, CALL.still, t) * (t < CALL.bursts ? 1 : 0);
  const dark = mix(smooth(CALL.lamps[0], CALL.rings[1], t), smooth(CALL.lamps[0], CALL.lamps[1] + 0.1, t), 0.4) * (1 - hush) * (t < CALL.bursts ? 1 : 0);
  return { dark, hush, wine };
}
function paintAir({ shared }: TownView, t: number): void {
  const { dark, hush, wine } = airAt(t);
  const rest = 1 - dark - hush - wine;
  const lay = (name: string, pick: (air: Air) => readonly number[]): void => {
    const v = shared[name]!.value as THREE.Vector3;
    const [a, b, c] = [DARK, HUSH, WINE].map(pick) as [readonly number[], readonly number[], readonly number[]];
    v.fromArray(v.toArray().map((own, i) => own * rest + a[i]! * dark + b[i]! * hush + c[i]! * wine));
  };
  lay("uAirTint", ({ air }) => hex(air));
  lay("uAirHow", ({ haze }) => haze);
  lay("uBelow", ({ below }) => hex(below));
  lay("uAbove", ({ above }) => hex(above));
  lay("uMoonlight", ({ moon }) => hex(moon));
}

// ---------- Drawers ----------

interface Drawer {
  /** Its heading from the middle of the hall, and its place on the wall. */
  a: number;
  at: readonly [number, number, number];
  opens: number;
  far: number;
  /** It has been creeping open for a while when it leaps out. */
  creeps?: boolean;
}
export const ALL_DRAWERS: readonly Drawer[] = (() => {
  const list: Drawer[] = [];
  for (let piece = 0; piece < ROUND.pieces; piece++) {
    if (piece === DOOR) continue;
    const own = piece * STEP + TURNED;
    for (let row = 0; row < DRAWERS.rows; row++) for (let column = 0; column < DRAWERS.columns; column++) {
      const [u, y] = drawerSpot(column, row);
      const a = own - Math.atan2(u, ROUND.r);
      const n = list.length;
      list.push({
        a, at: [Math.sin(own) * ROUND.r - Math.cos(own) * u, y, ROUND.z + Math.cos(own) * ROUND.r + Math.sin(own) * u],
        opens: waveAt(a) + 0.02 * row + 0.07 * odd(n, 41), far: 0.45 + 0.5 * odd(n, 42),
      });
    }
  }
  // Two open before all others, where the lens waits for them.
  const near = (a: number, y: number): Drawer => list.reduce((best, one) => {
    const gap = ({ a: b, at }: Drawer): number => Math.abs(Math.atan2(Math.sin(a - b), Math.cos(a - b))) * ROUND.r + Math.abs(at[1] - y);
    return gap(one) < gap(best) ? one : best;
  });
  Object.assign(near(FIRST, 2.4), { opens: CALL.drawers[0], far: 0.5, creeps: true });
  Object.assign(near(FIRST + 0.13, 3), { opens: CALL.drawers[1], far: 0.46 });
  return list;
})();
/** How far round from the wall behind him who has come, 0..1: in this order lamps come on and drawers shut. */
export const roundTo = (x: number, z: number): number => Math.abs(Math.atan2(x, z - ROUND.z)) / Math.PI;
/** They shut again as the lamp over them comes on. */
const shuts = (t: number, i: number): number => {
  const { at: [x, , z] } = ALL_DRAWERS[i]!;
  const on = lampOn(0.85 * roundTo(x, z)) - 0.05 + 0.1 * odd(i, 43);
  return 1 - smooth(on, on + 0.12, t);
};
function drawerOut(i: number, t: number): number {
  const { opens, far, creeps } = ALL_DRAWERS[i]!;
  const since = t - opens;
  if (since <= 0) return creeps ? 0.3 * smooth(opens - 0.36, opens + 0.06, t) : 0;
  const jolt = since < 0.6 ? 0.16 * Math.exp(-since * 9) * Math.sin(since * 34) : 0;
  const slam = t > CALL.slams ? 0.24 * Math.exp(-(t - CALL.slams) * 5) * Math.sin((t - CALL.slams) * 40 + i) : 0;
  return Math.max(0, far * (held(since / 0.11) ** 0.6 + jolt + slam) * shuts(t, i));
}

export function createHall(kit: Kit): { show(t: number, eye: readonly number[], looks: readonly number[]): void; hide(): void } {
  const { view } = kit;
  const [light, night, blaze] = [createLight(view), bakeSky(view, NIGHT), bakeSky(view, BLAZE)];
  const kinds = [0, 1, 2].map((i) => kit.thing(smallDrawer(81 + i), 230));
  const covers = [false, true].map((burning) => [kit.thing(crownPiece(burning), CROWN.pieces), kit.thing(cornicePiece(burning), ROUND.pieces), kit.thing(counterPiece(burning), 8)] as const);
  const things: Thing[] = [...kinds, ...covers.flat()];
  const [at, move, room] = [new THREE.Matrix4(), new THREE.Matrix4(), new THREE.Vector3()];
  return {
    show(t, eye, looks) {
      light.show(t);
      paintAir(view, t);
      // The level lays its own sky anew for every picture.
      if (t >= CALL.still && t < CALL.back) view.shared.tSky!.value = t < CALL.bursts ? night : blaze;
      for (const one of things) one.clear();
      const way = new THREE.Vector3(looks[0]! - eye[0]!, looks[1]! - eye[1]!, looks[2]! - eye[2]!).normalize();
      ALL_DRAWERS.forEach(({ at: [x, y, z] }, i) => {
        const out = drawerOut(i, t);
        if (out < 0.02) return;
        // Nothing behind the lens is worked out.
        const [dx, dy, dz] = [x - eye[0]!, y - eye[1]!, z - eye[2]!];
        if ((dx * way.x + dy * way.y + dz * way.z) / Math.hypot(dx, dy, dz) < 0.42) return;
        const piece = Math.round((Math.atan2(x, z - ROUND.z) - TURNED) / STEP) * STEP + TURNED;
        kinds[i % 3]!.put(at.makeRotationY(piece + Math.PI).setPosition(x, y, z).multiply(move.makeTranslation(0, 0, 0.045 + out)));
      });
      // Tubes that are out are dark, and those that burn for him are red.
      const red = t >= CALL.bursts;
      // The panels of the counter jump out of their frames under every blow.
      const jump = 1 + 0.045 * blows(t, HITS, 9) * Math.abs(Math.sin(t * 38));
      const cover = (kind: 0 | 1 | 2, count: number, outAt: (i: number) => number, on: (i: number) => number): void => {
        for (let i = 0; i < count; i++) if (t >= outAt(i) && relit(t, on(i)) < 0.5) covers[red ? 1 : 0]![kind].put(at.makeRotationY(((i + (kind === 2 ? 0.5 : 0)) / count) * TAU).scale(room.set(kind === 2 ? jump : 1, 1, kind === 2 ? jump : 1)).setPosition(0, 0, ROUND.z));
      };
      cover(0, CROWN.pieces, (i) => lampOut(0.86 + 0.14 * (i / CROWN.pieces)), (i) => 0.3 + 0.25 * (i / CROWN.pieces));
      cover(1, ROUND.pieces, (i) => lampOut(0.85 * (1 - Math.abs(1 - (2 * i) / ROUND.pieces))), (i) => 0.85 * (1 - Math.abs(1 - (2 * i) / ROUND.pieces)));
      cover(2, 8, () => lampOut(1) + 0.12, (i) => 0.25 + 0.3 * (1 - Math.abs(1 - (2 * i + 1) / 8)));
      for (const one of things) one.show();
    },
    hide() {
      light.hide();
      for (const one of things) {
        one.clear();
        one.show();
      }
    },
  };
}
