import * as THREE from "three";
import type { V3 } from "../../../src/arena/banisher";
import { UNCOUPLED as T } from "../../../src/levels/meets/train";
import type { World } from "../../../src/levels/world";
import type { TownView } from "../../../src/ui/campaign/town/view";
import { createDome, type Dome } from "../../arena/midnight/scene-dome";
import { bursts, fireOf, lot, spread } from "../creatures/stoker-fire";
import { bakeField, type Field, glim, type Mood, setField } from "../mood";
import type { Kit } from "../things";
import { held, mix, smooth, track } from "./camera";

/** Lighting, furnace mood, dome smoke, and airborne sparks/steam for the second-stage Stoker cutscene. */

const OWN = ["#5a2f5c", "#6b3452", "#5c4f86", "#8a7ab8"] as const;
type AirKey = readonly [second: number, air: string, below: string, above: string, moon: string];

const AIRS: readonly (readonly AirKey[])[] = [
  [[0, ...OWN], [T.split, "#7a3038", "#8e3e36", "#5e3e72", "#e88a56"]],
  [[T.split, "#341428", "#481c30", "#3a2858", "#9a5c68"], [T.bursts - 0.04, "#240e24", "#341428", "#2d204a", "#78485a"], [T.bursts + 0.06, "#b84e24", "#c85c28", "#7e4664", "#ffd48a"], [T.wings, "#6e2836", "#823438", "#563468", "#ff9e5c"]],
  [[T.wings, "#4c1d32", "#5e2838", "#443066", "#d87a52"], [T.him, "#582436", "#6c303a", "#4e3870", "#ea8e5c"]],
  [[T.him, "#3e1c3e", "#522846", "#463a78", "#d87854"], [T.core, "#361838", "#462240", "#3e326a", "#be6a54"]],
  [[T.core, "#1c0d24", "#28142c", "#261e46", "#5a4478"], [T.ignite, "#3c1a24", "#54262c", "#3a2856", "#e4924c"], [T.wheels, "#2e1428", "#421e30", "#342652", "#ba7052"]],
  [[T.wheels, "#3a1626", "#4e202c", "#382858", "#b26a58"], [T.slams + 0.08, "#8c382c", "#a44632", "#623c6c", "#ffa862"], [T.weapons, "#542236", "#682c3c", "#483468", "#d88058"]],
  [[T.weapons, "#32142c", "#441e36", "#3a2c60", "#a66468"], [T.roars, "#261028", "#341830", "#2f2454", "#7e506c"]],
  [[T.roars, "#1a0a22", "#24102a", "#221c44", "#463668"], [T.blasts, "#12071a", "#1a0c22", "#1a1438", "#382a58"], [T.blasts + 0.08, "#a84428", "#be542e", "#724676", "#ffc878"], [T.names + 0.4, "#743040", "#863c44", "#5e467c", "#ee9468"], [T.ends, ...OWN]],
];

const parseRgb = (color: string): number[] => [1, 3, 5].map((i) => parseInt(color.slice(i, i + 2), 16));
function airAt(t: number): Partial<Omit<Mood, "sky">> {
  const keys = AIRS.filter((list) => list[0]![0] <= t).at(-1) ?? AIRS[0]!;
  const next = keys.findIndex(([at]) => at > t);
  const [a, b] = next > 0 ? [keys[next - 1]!, keys[next]!] : [keys.at(-1)!, keys.at(-1)!];
  const k = a === b ? 1 : smooth(a[0], b[0], t);
  const [air, below, above, moon] = ([1, 2, 3, 4] as const).map(
    (i) => `#${parseRgb(a[i]).map((v, n) => Math.round(mix(v, parseRgb(b[i])[n]!, k)).toString(16).padStart(2, "0")).join("")}`,
  ) as [string, string, string, string];
  const out = t >= T.bursts && t < T.ends - 0.7 ? 1 : 0;
  return {
    air,
    below,
    above,
    moon,
    from: [mix(0.55, 0.14, out), mix(0.72, 0.44, out), mix(-0.42, 0.88, out)],
    haze: { clear: 24, each: 0.0068, most: 0.82 },
  };
}

/** Keeps the locomotive firebox roaring wide open behind The Uncoupled Engine throughout the second cutscene. */
export function secondFireboxAt({ meet }: World): { open: number; blazes: number; dark: number; still: boolean; alone: boolean } | null {
  if (!meet || meet.plan.beat !== "stoker-second") return null;
  const { t } = meet;
  const surge = track(t, [0, 0.9], [T.bursts, 1.55], [T.core, 0.85], [T.ignite, 1.25], [T.slams, 1.35], [T.blasts, 1.7], [T.ends, 1.0]);
  const dark = track(t, [0, 0.35], [T.bursts, 0.5], [T.core, 0.75], [T.roars, 0.68], [T.blasts, 0.45], [T.ends, 0]);
  return { open: 1, blazes: surge, dark, still: false, alone: false };
}

const BOUNDS = [-14, 14, 244, 310] as const;
const LEVELS = 10;
const bakePulseFields = (): Field[] =>
  Array.from({ length: LEVELS }, (_, i) => {
    const p = 0.45 + (i / (LEVELS - 1)) * 2.1;
    return bakeField(
      [
        glim(0, 2.6, 273.6, "#ffb038", 1.15 * p, 12),
        glim(0, 1.4, 278.4, "#ff5a22", 1.25 * p, 13),
        glim(0, 1.3, 267.5, "#ff7a30", 0.55 * p, 12),
        glim(-4.2, 1.8, 272, "#7e6ad0", 0.35, 9),
        glim(4.2, 1.8, 272, "#7e6ad0", 0.35, 9),
      ],
      [],
      BOUNDS,
    );
  });

const uniform = <V>({ shared }: TownView, name: string): THREE.IUniform<V> => shared[name] as THREE.IUniform<V>;

const domeAt = (t: number): Dome | null => {
  const since = (at: number): number => Math.max(0, t - at);
  const ring = (at: number, amp: number): [number, number] => [since(at) * 1.4, t < at ? 0 : amp * Math.exp(-since(at) * 2.3)];
  return {
    much: 1.0,
    turned: 0.14 * t + 0.3 * smooth(T.bursts, T.ends, t),
    red: track(t, [0, 0.42], [T.bursts, 1.25], [T.him, 0.75], [T.core, 0.55], [T.ignite, 0.95], [T.slams, 1.1], [T.roars, 0.6], [T.blasts, 1.35], [T.ends, 0.5]),
    blown: smooth(T.ends - 0.95, T.ends - 0.08, t),
    rings: t < T.slams ? [...ring(T.bursts, 1.4), ...ring(T.ignite, 0.8)] : [...ring(T.slams, 1.0), ...ring(T.blasts, 1.45)],
    dark: track(t, [0, 0.85], [T.bursts, 0.95], [T.core, 0.55], [T.roars, 0.72], [T.blasts, 1.15], [T.ends, 0.9]),
    closes: 0.35 * smooth(T.core, T.ignite, t) * (t < T.wheels ? 1 : 0),
  };
};

/** Where its furnace breaks open, and when: how many metres it throws, and how many pieces. */
const CHEST: V3 = [0, 2.68, 274.3];
const BLOWS = [[T.bursts, 2.4, 60], [T.ignite, 1.5, 34], [T.blasts, 3, 76]] as const;

export function createSecondVfx(kit: Kit): { show(t: number, dt: number): void; hide(): void } {
  const { view } = kit;
  const fire = fireOf(kit);
  const dome = createDome(view, {
    cold: ["#090718", "#1f183d", "#3a2e72", "#705eb8", "#b4a4de"],
    hot: ["#1e0506", "#5e140c", "#be4016", "#ff962c", "#ffe28a"],
    heading: 0,
    up: 0.12,
  });
  const fields = bakePulseFields();
  const snapshot = (): Field => ({
    lamp: uniform<THREE.DataTexture>(view, "tLamp").value,
    toward: uniform<THREE.DataTexture>(view, "tLampDir").value,
    uField: uniform<THREE.Vector4>(view, "uField").value.clone(),
    uStorey: uniform<THREE.Vector4>(view, "uStorey").value.clone(),
  });
  let saved: Field | null = null;
  let before = -1;
  /** What the open firebox behind it drives over the tender: embers, tongues of flame low over the floor, and steam. */
  const air = (t: number, dt: number): void => {
    const rush = track(t, [0, 0.4], [T.bursts, 1.4], [T.him, 1.1], [T.core, 0.5], [T.slams, 1.0], [T.blasts, 1.6], [T.ends, 0.35]);
    const from = (): V3 => [spread(4.75), 0.35 + Math.random() * 4.4, 278.5 - Math.random() * 17];
    for (let i = lot(70 * rush, dt); i > 0; i--) fire.spark.add(from(), [spread(0.8), 1.4 + Math.random() * 2, -(7 + Math.random() * 8) * rush], 0.35 + Math.random() * 0.4, 0.07 + Math.random() * 0.06);
    for (let i = lot(12 * rush, dt); i > 0; i--) fire.steam.add(from(), [spread(0.4), 0.2, -4 * rush], 0.9 + Math.random() * 0.5, 0.9 + Math.random() * 0.8, Math.random() * 6, 0.45);
    for (let i = lot(60 * rush, dt); i > 0; i--) fire.jet.add([spread(3.4), 0.3 + Math.random() * 0.7, 278.5 - Math.random() * 2], [spread(1), 1.2, -(4 + Math.random() * 4) * rush], 0.3 + Math.random() * 0.2, 0.3 + Math.random() * 0.35, Math.random() * 6, 0.9);
  };
  const restore = (): void => {
    if (!saved) return;
    setField(view, saved);
    saved = null;
  };

  return {
    show(t, dt) {
      kit.mood?.(airAt(t), 1);
      dome.show(domeAt(t));
      const power = track(t, [0, 0.35], [T.split, 0.5], [T.bursts, 1.0], [T.him, 0.65], [T.ignite, 0.9], [T.slams, 0.92], [T.roars, 0.4], [T.blasts, 1.0], [T.ends, 0.25]);
      if (t >= T.ends - 0.55) {
        restore();
      } else {
        saved ??= snapshot();
        setField(view, fields[Math.round(held(power) * (fields.length - 1))]!);
      }

      if (dt > 0) air(t, dt);
      if (t < before) before = -1;
      for (const [at, far, count] of BLOWS) if (before < at && t >= at) {
        bursts(fire, CHEST, far, count);
        for (let i = count >> 1; i > 0; i--) fire.steam.add(CHEST, [spread(5), 0.5 + Math.random() * 2, spread(5)], 0.7 + Math.random() * 0.5, 1.2 + Math.random(), Math.random() * 6);
      }
      before = t;
    },
    hide() {
      restore();
      dome.show(null);
      before = -1;
    },
  };
}
