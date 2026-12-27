import * as THREE from "three";
import { UNCOUPLED as T } from "../../../src/levels/meets/train";
import type { World } from "../../../src/levels/world";
import { hex, type Rgb } from "../../../src/ui/campaign/town/mesh";
import type { TownView } from "../../../src/ui/campaign/town/view";
import { createDome, type Dome } from "../../arena/midnight/scene-dome";
import { createStrokes, DUST, LIGHT, type V } from "../../arena/midnight/scene-strokes";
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

const [AMBER, EMBER, HOT, STEAM] = [hex("#ffb02e"), hex("#ff4a22"), hex("#ff8832"), hex("#c2cedf")] as [Rgb, Rgb, Rgb, Rgb];
const hash = (n: number): number => {
  const v = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return v - Math.floor(v);
};

export function createSecondVfx(kit: Kit): { show(t: number, clock: number): void; hide(): void } {
  const { view } = kit;
  const layer = createStrokes(view);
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
  const restore = (): void => {
    if (!saved) return;
    setField(view, saved);
    saved = null;
  };

  return {
    show(t, clock) {
      kit.mood?.(airAt(t), 1);
      dome.show(domeAt(t));
      const power = track(t, [0, 0.35], [T.split, 0.5], [T.bursts, 1.0], [T.him, 0.65], [T.ignite, 0.9], [T.slams, 0.92], [T.roars, 0.4], [T.blasts, 1.0], [T.ends, 0.25]);
      if (t >= T.ends - 0.55) {
        restore();
      } else {
        saved ??= snapshot();
        setField(view, fields[Math.round(held(power) * (fields.length - 1))]!);
      }

      // Dynamic painted air strokes: ember updrafts, blowout spark streaks, steam jets, and roaring blast trails.
      const s = layer.strokes;
      s.clear();
      const rushAmp = track(t, [0, 0.4], [T.bursts, 1.4], [T.him, 1.1], [T.core, 0.5], [T.slams, 1.0], [T.blasts, 1.6], [T.ends, 0.35]);
      for (let i = 0; i < 48; i++) {
        const speed = 0.65 + 0.75 * hash(i + 7);
        const k = (clock * speed + hash(i + 31)) % 1;
        const x = (hash(i + 13) - 0.5) * 9.5;
        const y = 0.35 + hash(i + 19) * 4.4 + 0.7 * k;
        const z = 278.5 - k * 19.5;
        const len = (0.45 + 0.95 * hash(i + 5)) * rushAmp;
        const dx = (hash(i) - 0.5) * 0.28;
        const hot = i % 3 !== 0;
        const a: V = [x, y, z];
        const b: V = [x + dx * 0.5, y + 0.1 + 0.08 * Math.sin(clock * 6 + i), z - len * 0.5];
        const c: V = [x + dx, y + 0.16, z - len];
        s.add(a, b, c, hot ? 0.042 : 0.028, hot ? (i % 2 ? HOT : EMBER) : STEAM, (hot ? 1.55 : 0.65) * Math.sin(k * Math.PI) * Math.min(1, rushAmp), i * 1.37, hot ? LIGHT : DUST);
      }

      // Radial amber blowout burst at T.bursts, T.ignite & T.blasts (painted curved light streaks radiating from chest core [0, 2.68, 274.5])
      for (const [at, col, amp] of [[T.bursts, AMBER, 1.0], [T.ignite, AMBER, 0.65], [T.blasts, HOT, 1.25]] as const) {
        const dt = t - at;
        if (dt < 0 || dt > 0.75) continue;
        const k = dt / 0.75;
        const fade = (1 - k) * amp;
        for (let i = 0; i < 24; i++) {
          const aAng = (i / 24) * Math.PI * 2 + at;
          const elev = (hash(i + 91) - 0.35) * 1.1;
          const r0 = 0.45 + k * 2.8;
          const r1 = r0 + 0.9 + 1.4 * (1 - k);
          const rm = (r0 + r1) * 0.5;
          const cx = Math.cos(aAng) * Math.cos(elev);
          const cy = Math.sin(elev);
          const cz = Math.sin(aAng) * Math.cos(elev);
          s.add(
            [cx * r0, 2.68 + cy * r0, 274.3 + cz * r0],
            [cx * rm, 2.68 + cy * rm + 0.14, 274.3 + cz * rm],
            [cx * r1, 2.68 + cy * r1, 274.3 + cz * r1],
            0.055 * fade,
            i % 3 === 0 ? EMBER : col,
            1.9 * fade,
            i * 2.13 + at,
            LIGHT,
          );
        }
      }
      layer.show();
    },
    hide() {
      restore();
      dome.show(null);
      layer.strokes.clear();
      layer.show();
    },
  };
}
