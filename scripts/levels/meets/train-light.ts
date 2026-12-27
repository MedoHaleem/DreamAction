import * as THREE from "three";
import { FURNACE as T } from "../../../src/levels/meets/train";
import type { World } from "../../../src/levels/world";
import type { TownView } from "../../../src/ui/campaign/town/view";
import { createDome, type Dome } from "../../arena/midnight/scene-dome";
import { bakeField, type Field, type Glim, glim, type Mood, setField } from "../mood";
import type { Kit } from "../things";
import { held, mix, smooth, track } from "./camera";

/** What lights the scene: the breath of the fire behind its doors, the air that goes from violet to white heat, and the smoke that the train runs into. */

/** How bright the furnace is: 0 dead, 1 as bright as behind closed doors it can be, above that it stands open. */
export const breathAt = (t: number): number => {
  if (t < T.bursts) return track(t, [0, 1.35], [T.shuts - 0.3, 1.35], [T.shuts, 0.12], [T.whistles, 0.3], [T.swallows, 0.3], [T.swallows + 0.5, 1], [T.breathes, 0.5], [T.breathes + 0.6, 1.1], [T.eyes + 0.75, 0.04], [T.grips, 0.12], [T.grips + 0.15, 0.4], [T.other, 0.7], [T.bursts, 1.35]);
  return mix(3, 2.4, smooth(0, 0.6, t - T.bursts));
};
/** How dark the sea of clouds lies: the brighter the one fire, the darker everything else. */
const darkAt = (t: number): number => {
  if (t < T.shuts) return 0;
  if (t < T.country) return 0.3 * smooth(T.shuts, T.whistles, t);
  if (t < T.swallows) return 0.62;
  if (t < T.breathes) return 0.35;
  if (t < T.grips) return mix(0.35, 0.85, smooth(T.eyes, T.eyes + 0.8, t));
  if (t < T.looms) return 0.3;
  if (t < T.comes) return 0.9;
  return t < T.faces ? 0.6 : 0.6 * (1 - smooth(T.ends - 1, T.ends - 0.1, t));
};
/** What the level does with its own gratings, its fire and its clouds meanwhile. */
export function fireboxAt({ meet }: World): { open: number; blazes: number; dark: number; still: boolean; alone: boolean } | null {
  if (!meet) return null;
  const { t } = meet;
  // He takes the fire with him: behind him the gratings are shut, and it only smoulders.
  if (t >= T.faces) return { open: 0, blazes: 0, dark: darkAt(t), still: false, alone: false };
  return { open: 1, blazes: t < T.shuts ? 0 : t < T.bursts ? 0.5 + 0.55 * breathAt(t) : 1.15, dark: darkAt(t), still: (t >= T.eyes && t < T.grips) || (t >= T.looms && t < T.comes), alone: t >= T.looms && t < T.comes };
}

// ---------- The air ----------

type Air = readonly [second: number, air: string, below: string, above: string, moon: string];
/** The level's own colours at this place; the scene leaves them and comes back to them. */
const OWN = ["#5a2f5c", "#6b3452", "#5c4f86", "#8a7ab8"] as const;
/** Each list begins on a cut. */
const AIRS: readonly (readonly Air[])[] = [
  [[0, ...OWN], [T.shuts - 0.4, "#7a3a44", "#8a4038", "#6a4a74", "#e08a5c"], [T.shuts - 0.02, "#8a4040", "#9c4634", "#70496c", "#f0905a"], [T.shuts + 0.02, "#141634", "#1a1c40", "#282c5c", "#5c66b0"], [T.whistles, "#20204a", "#282752", "#3c3e7c", "#6e74bc"], [T.country, "#32275a", "#3c2f62", "#4f4a90", "#837cc4"]],
  [[T.country, "#0c1030", "#10143a", "#1c2456", "#4c5aa8"], [T.swallows, "#0c0e2a", "#121434", "#1c2250", "#465098"]],
  [[T.swallows, "#1e1840", "#2d2250", "#3a3674", "#6a62ae"], [T.breathes, "#241636", "#35214a", "#38316a", "#6158a4"], [T.eyes, "#1c1430", "#2c1e46", "#30295e", "#5a529c"], [T.grips, "#0e0a1e", "#1a1230", "#221d46", "#443e7c"]],
  [[T.grips, "#1a1230", "#2a1d44", "#352f66", "#6058a0"], [T.bursts, "#2c1530", "#4a2440", "#40306a", "#6a58a0"]],
  [[T.bursts, "#a84428", "#b84e2c", "#74406a", "#ffc98a"], [T.bursts + 0.14, "#64283a", "#7c3638", "#54366c", "#ff9c5c"], [T.bursts + 0.5, "#7c2e34", "#8e3c38", "#5e3a70", "#ff9c5c"], [T.looms, "#5c2440", "#6c3044", "#4c3a78", "#ff8a50"]],
  // The picture that everything leads to: nothing in it but fire, and what stands before it.
  [[T.looms, "#030102", "#0a050a", "#07050e", "#0c0812"], [T.comes, "#030102", "#0a050a", "#07050e", "#0c0812"]],
  [[T.comes, "#38141e", "#2c1220", "#241838", "#3c2a58"], [T.over, "#4a1c2e", "#4a2236", "#352a5c", "#7a4c5e"]],
  [[T.over, "#3c1c46", "#4e2a50", "#443a7c", "#d87850"], [T.faces, "#3c1c46", "#4e2a50", "#443a7c", "#d87850"]],
  [[T.faces, "#200e2c", "#261430", "#28214e", "#4a3c70"], [T.roars, "#180a22", "#1e1028", "#201a42", "#3c3060"], [T.roars + 0.1, "#8a3a34", "#a04a38", "#6a4c80", "#ffb070"], [T.roars + 0.8, "#6a2e44", "#7c3a48", "#5a467e", "#e89070"], [T.ends, ...OWN]],
];
const parts = (color: string): number[] => [1, 3, 5].map((i) => parseInt(color.slice(i, i + 2), 16));
function airAt(t: number): Partial<Omit<Mood, "sky">> {
  const keys = AIRS.filter((list) => list[0]![0] <= t).at(-1) ?? AIRS[0]!;
  const next = keys.findIndex(([at]) => at > t);
  const [a, b] = next > 0 ? [keys[next - 1]!, keys[next]!] : [keys.at(-1)!, keys.at(-1)!];
  const k = a === b ? 1 : smooth(a[0], b[0], t);
  const [air, below, above, moon] = ([1, 2, 3, 4] as const).map((i) => `#${parts(a[i]).map((v, n) => Math.round(mix(v, parts(b[i])[n]!, k)).toString(16).padStart(2, "0")).join("")}`) as [string, string, string, string];
  // From the burst on what lights him comes out of the furnace, until the night has him back.
  const out = t < T.bursts ? 0 : t < T.faces ? 1 : 0;
  // From high up one has to see as far as the river.
  const far = t >= T.country && t < T.swallows;
  // Before the burning wall everything drowns in the dark, near and far.
  const only = t >= T.looms && t < T.comes;
  return { air, below, above, moon, from: [mix(0.55, 0.12, out), mix(0.72, 0.42, out), mix(-0.42, 0.9, out)], haze: only ? { clear: 30, each: 0.3, most: 1 } : { clear: far ? 150 : 26, each: far ? 0.0022 : 0.0062, most: far ? 0.6 : 0.8 } };
}

// ---------- The light on the plates ----------

const LEVELS = 14;
const MOST = 3;
const BOUNDS = [-14, 14, 244, 310] as const;
/** Firelight over the tender, worked out beforehand for each brightness of the furnace. */
const bakeFires = (): Field[] => Array.from({ length: LEVELS }, (_, i) => {
  const power = (i / (LEVELS - 1)) * MOST;
  const fire = power < 1 ? "#ff5a24" : power < 2 ? "#ff7a36" : "#ff9a4e";
  return bakeField([
    glim(0, 1.3, 278.2, fire, 1.15 * power, 9 + 4 * Math.min(2, power)), glim(0, 1.6, 271, fire, 0.4 * power, 13), glim(0, 1.8, 264, "#6a5cc0", 0.42 * Math.min(1, 0.3 + power), 12), glim(0, 3, 294, "#6a5cc0", 0.35, 14),
    glim(-4.5, 1.4, 271, "#7a6ad0", 0.3, 7), glim(4.5, 1.4, 271, "#7a6ad0", 0.3, 7),
  ], [], BOUNDS);
});
/** The burning wall alone: everything before it is black, with a bright edge. */
const bakeWall = (): Field => bakeField([glim(0, 2.4, 282.5, "#ff8a3c", 1.5, 30), glim(0, 2, 274, "#ff7a34", 0.35, 12)], [], BOUNDS);
/** From above: the fire of the train runs over the hills on both sides of the line. */
const bakeCountry = (): Field => bakeField(Array.from({ length: 9 }, (_, i) => glim(0, 2, 300 - 17 * i, i < 3 ? "#ff9a40" : "#ff5a24", 1.7 - 0.14 * i, 24)), [], [-48, 48, 128, 338]);
/** The same, seen from so far that nobody has a face: only what is behind them burns. */
const bakeBlack = (): Field => bakeField([glim(0, 3, 294, "#ff6a28", 0.8, 13)], [], BOUNDS);
/** What falls on whoever stands before them both. */
const bakeFront = (): Field => bakeField([glim(0.6, 1.6, 270.6, "#ff8a40", 2.4, 11), glim(0, 2, 275, "#ff6a28", 1, 14)], [], BOUNDS);
/** And the fire in his own belly, that lights the plates before him, for each step of his roar. */
const ROARS = (k: number): Glim[] => {
  const power = k * 2.4;
  return [glim(0, 1.3, 272.6, "#ff7a34", 1.2 * power, 12), glim(0, 1, 268, "#ff6a2c", 0.6 * power, 12), glim(0, 2.2, 280.4, "#ff6a30", 0.6, 9), glim(-4.4, 1.6, 272, "#8a78e0", 0.3, 8), glim(4.4, 1.6, 272, "#8a78e0", 0.3, 8), glim(0, 2, 264, "#6a5cc0", 0.5, 12)];
};
const bakeRoars = (): Field[] => Array.from({ length: LEVELS }, (_, i) => bakeField(ROARS(i / (LEVELS - 1)), [], BOUNDS));
/** The furnace with its mouth open, before it is shut: it reddens the whole car. */
const GLARE = [glim(0, 1.4, 277.8, "#ff7430", 2.2, 15), glim(0, 1.6, 269, "#ff6a2c", 1.1, 14), glim(0, 1.8, 260, "#ff6428", 0.55, 13)];
const WAY = 9;
/** From the fire in his belly to the lamps of the level, in small steps: both are laid on the grid of the level's own field. */
function bakeWay({ lamp, toward, uField, uStorey }: Field, lamps: readonly Glim[], steps: number): Field[] {
  const { width, height } = lamp.image as { width: number; height: number };
  const [x0, z0, each, count] = [uField.x, uField.y, uStorey.y, uStorey.z];
  const fire = bakeField(lamps, [], [x0, x0 + 1 / uField.z, z0, z0 + 1 / uField.w], { from: uStorey.x, each, count });
  const { fromHalfFloat, toHalfFloat } = THREE.DataUtils;
  const between = (from: THREE.DataTexture, to: THREE.DataTexture, k: number): THREE.DataTexture => {
    const [a, b] = [from.image.data as Uint16Array, to.image.data as Uint16Array];
    const data = b.slice();
    for (let i = 0; i < data.length; i++) if (a[i] !== b[i]) data[i] = toHalfFloat(mix(fromHalfFloat(a[i]!), fromHalfFloat(b[i]!), k));
    const made = new THREE.DataTexture(data, width, height, THREE.RGBAFormat, THREE.HalfFloatType);
    made.minFilter = made.magFilter = THREE.LinearFilter;
    made.needsUpdate = true;
    return made;
  };
  if ((fire.lamp.image.data as Uint16Array).length !== (lamp.image.data as Uint16Array).length) return [];
  return Array.from({ length: steps }, (_, i) => ({ lamp: between(fire.lamp, lamp, i / steps), toward: between(fire.toward, toward, i / steps), uField, uStorey }));
}
const roarAt = (t: number): number => track(t, [T.faces, 0.3], [T.roars - 0.1, 0.05], [T.roars + 0.06, 1], [T.roars + 0.8, 0.8]);
const uniform = <V>({ shared }: TownView, name: string): THREE.IUniform<V> => shared[name] as THREE.IUniform<V>;

/** The smoke stands before the sky, and has the engine in its middle. */
const domeAt = (t: number): Dome | null => {
  // High above the smoke there is only the night.
  if (t < T.whistles || (t >= T.country && t < T.swallows)) return null;
  const since = (at: number): number => Math.max(0, t - at);
  const ring = (at: number, much: number): [number, number] => [since(at) * 1.3, t < at ? 0 : much * Math.exp(-since(at) * 2.2)];
  const looms = t >= T.looms && t < T.comes;
  return {
    much: t < T.country ? 0.03 : 1.05, turned: 0.09 * t + 0.25 * smooth(T.bursts, T.ends, t),
    red: t < T.bursts ? 0.14 + 0.14 * breathAt(t) : track(t, [T.bursts, 1.15], [T.looms, 0.75], [T.faces, 0.42], [T.roars, 0.35], [T.roars + 0.1, 1], [T.roars + 0.9, 0.6]), blown: smooth(T.ends - 0.95, T.ends - 0.1, t),
    rings: t < T.lands ? [...ring(T.swallows, 0.5), ...ring(T.bursts, 1.3)] : [...ring(T.lands, 0.9), ...ring(T.roars, 1.3)],
    dark: looms ? 0.42 : t < T.bursts ? track(t, [T.swallows, 0.95], [T.breathes, 0.9], [T.eyes, 0.8], [T.eyes + 0.8, 0.34], [T.grips, 0.34], [T.grips + 0.1, 0.7]) : track(t, [T.bursts, 1.05], [T.bursts + 0.12, 0.72], [T.looms, 0.85], [T.comes, 0.8], [T.faces, 0.8], [T.roars, 0.65], [T.roars + 0.08, 1.15], [T.roars + 0.8, 1]),
    closes: 0.45 * smooth(T.eyes, T.eyes + 0.8, t) * (t < T.grips ? 1 : 0),
  };
};

export function createLight(kit: Kit): { show(t: number): void; hide(): void } {
  const { view } = kit;
  const dome = createDome(view, { cold: ["#080616", "#1b1538", "#352a6a", "#6a58ae", "#b0a0dc"], hot: ["#1a0506", "#54120c", "#b03a16", "#f58a2c", "#ffd98a"], heading: 0, up: 0.1 });
  const [fires, country, black, wall, front, roars] = [bakeFires(), bakeCountry(), bakeBlack(), bakeWall(), bakeFront(), bakeRoars()];
  const now = (): Field => ({ lamp: uniform<THREE.DataTexture>(view, "tLamp").value, toward: uniform<THREE.DataTexture>(view, "tLampDir").value, uField: uniform<THREE.Vector4>(view, "uField").value.clone(), uStorey: uniform<THREE.Vector4>(view, "uStorey").value.clone() });
  // When this is made the lamps of the level already burn.
  const [way, flares] = [bakeWay(now(), ROARS(0.8), WAY), bakeWay(now(), GLARE, WAY)];
  let own: Field | null = null;
  const back = (): void => {
    if (!own) return;
    setField(view, own);
    own = null;
  };
  const step = (list: readonly Field[], k: number): Field => list[Math.round(held(k) * (list.length - 1))]!;
  return {
    show(t) {
      kit.mood?.(airAt(t), 1);
      dome.show(domeAt(t));
      // Its fire flares up as if somebody blew on it; and the lamps of the level go out with the clang of the doors.
      const blown = t < T.shuts ? smooth(0.12, T.shuts - 0.3, t) : 1;
      if (blown <= 0) return back();
      own ??= now();
      if (t < T.shuts) return void (flares.length && setField(view, flares[Math.max(0, WAY - 1 - Math.floor(blown * WAY))]!));
      const home = held((t - (T.ends - 0.8)) / 0.76);
      if (home >= 1) return back();
      setField(view, home > 0 && way.length ? way[Math.floor(home * way.length)]! : t >= T.faces ? step(roars, roarAt(t)) : t >= T.over ? front : t >= T.comes ? wall : t >= T.looms ? black : t >= T.country && t < T.swallows ? country : step(fires, breathAt(t) / MOST));
    },
    hide() {
      back();
      dome.show(null);
    },
  };
}
