import { CISTERN_MEETS as T } from "../../../src/levels/meets/rooftops";
import { createStrokes } from "../../arena/midnight/scene-strokes";
import { blows, held, smooth, track } from "./camera";
import type { Meet } from "./meet";
import { CUTS, POSTER, shot, stare } from "./rooftops-cameras";
import { createDrops } from "./rooftops-drops";
import { type Eye, setEye } from "./rooftops-eye";
import { hangMoon, type Moon } from "./rooftops-moon";
import { layPool } from "./rooftops-pool";
import { poolAt, water } from "./rooftops-water";
import { waveAt } from "./rooftops-falls";
import { raiseWave } from "./rooftops-wave";

/**
 * The Cistern: the roof has a heart, and it beats in drops; the roof has an eye, and it looks up. The drops hang still, the puddle
 * knows it first, and then the tower that he took for a tower gets up before the moon.
 */

const C = CUTS;

/** Shut as long as it is a tower. It opens before the moon, looks for him, and has him. */
function eyeAt(t: number): Eye | null {
  if (t < T.first) return null;
  const found = smooth(T.finds - 0.12, T.finds + 0.06, t);
  const [aside, up] = [track(t, [C.face, 0], [C.face + 0.16, 0.95], [C.face + 0.3, 0.95], [C.face + 0.42, -0.9]), track(t, [C.face, 0.5], [C.face + 0.3, -0.2], [T.finds - 0.12, 0.3])];
  const blinks = 0.8 * smooth(T.ends - 0.72, T.ends - 0.6, t) * (1 - smooth(T.ends - 0.52, T.ends - 0.38, t));
  return {
    shut: Math.max(smooth(T.first + 0.05, T.first + 0.4, t) * (1 - smooth(T.top - 0.12, T.top + 0.06, t)), blinks),
    much: smooth(C.stamps - 0.01, C.stamps, t) * (1 - smooth(T.ends - 0.55, T.ends - 0.1, t)),
    looks: [aside * (1 - found) + 0.1 * found, up * (1 - found) - 0.22 * found], narrow: 0.25 + 0.75 * found - 0.5 * smooth(T.finds + 0.25, T.finds + 0.6, t), man: smooth(T.finds, T.finds + 0.14, t) * (1 - smooth(T.ends - 0.74, T.ends - 0.64, t)),
  };
}
/** Behind the tower, as wide as three of it: until its body stands before the middle, and puts it out. */
function moonAt(t: number): Moon | null {
  if (t < C.moon || t >= C.stamps) return null;
  const [x, y, z] = [14.6 - POSTER[0], 8.3 - POSTER[1], 177 - POSTER[2]];
  const [flat, far] = [Math.hypot(x, z), Math.hypot(x, y, z)];
  return { heading: Math.atan2(x, z), up: Math.atan2(y, flat), wide: Math.atan(4.3 / far), out: smooth(T.moon + 0.25, T.top, t) };
}

/** The water in the letters: how high it stands, and how it still rocks. */
function fills(letters: readonly HTMLElement[], t: number): void {
  const middle = (letters.length - 1) / 2;
  letters.forEach((one, i) => {
    const since = t - T.name - 0.1 - 0.018 * Math.abs(i - middle);
    const level = 100 * track(since, [0, 0], [0.5, 0.86], [0.75, 0.74], [1, 1.2]);
    const tilt = 13 * Math.sin(since * 11 + i * 0.7) * Math.exp(-held(since) * 2.2) * smooth(0, 0.1, since);
    one.style.backgroundImage = `linear-gradient(${tilt.toFixed(1)}deg, #b3142c 0%, #ff5a34 ${(level * 0.55).toFixed(1)}%, #ffd9a8 ${(level - 5).toFixed(1)}%, #fff ${level.toFixed(1)}%, #1a0a2a55 ${(level + 1).toFixed(1)}%)`;
  });
}

export const meet: Meet = {
  plan: {
    cuts: Object.values(CUTS), shot, stare, score: "meet-cistern",
    title: {
      word: "THE CISTERN", from: T.name, color: "#0000", shine: "#c01a34", line: "#ff5a34", waits: 0.018, takes: 0.22,
      flash: "radial-gradient(ellipse at 50% 40%, #ffe3c0 0 8%, #ff4a26 38%, #5a0a2a88 75%, #0000)",
      // Empty glass at first; the water comes into it from below.
      letter: (k) => ({ opacity: smooth(0, 0.6, k), transform: `translateY(${(0.35 * (1 - k) ** 3).toFixed(3)}em)` }),
    },
    curtain: {
      flash: (t) => Math.max(0.42 * blows(t, [[T.stamps, 1]], 13), 0.5 * blows(t, [[T.sees, 0.7], [T.feet[3], 0.5]], 10)),
      squeeze: (t) => 0.32 * smooth(T.hangs, T.hangs + 0.3, t) * (1 - smooth(T.wakes, T.wakes + 0.1, t)),
      black: (t) => 0.55 * blows(t, [[T.wakes, 1]], 9),
    },
  },
  create(kit) {
    const { view, root, quick } = kit;
    const { strokes, show } = createStrokes(view);
    const [drops, moon, pool, eye, wave] = [createDrops(view), hangMoon(view), layPool(view), setEye(view), raiseWave(view)];
    let letters: HTMLElement[] | null = null;
    const glass = (): HTMLElement[] => {
      const name = root.querySelector<HTMLElement>("[data-meet] > b")!;
      Object.assign(name.style, { textShadow: "none", filter: "drop-shadow(0 0 9px #a01030) drop-shadow(0 3px 2px #05040d)" });
      const all = [...name.querySelectorAll<HTMLElement>("span")];
      for (const { style } of all) Object.assign(style, { backgroundClip: "text", webkitBackgroundClip: "text", webkitTextStroke: "0.022em #ffb08a" });
      return all;
    };
    return {
      show({ t }) {
        fills((letters ??= glass()), t);
        strokes.clear();
        drops.clear();
        water({ t, strokes, drops, quick });
        show();
        drops.show();
        pool.show(poolAt(t));
        moon.show(moonAt(t));
        eye.show(t, eyeAt(t));
        wave.show(waveAt(t));
        // Before the moon they are ink.
        if (moonAt(t)) return kit.mood?.({ air: "#1c0614", above: "#050209", below: "#050209", moon: "#050209" }, 1);
        // Colder and stiller until the drops hang; then the moon has the night.
        const [cold, red] = [smooth(1, 6, t) * (1 - smooth(T.mirror, T.mirror + 0.5, t)), smooth(T.mirror, T.mirror + 0.5, t) * (1 - smooth(T.ends - 0.9, T.ends - 0.1, t))];
        if (cold > 0) kit.mood?.({ air: "#0f2a5c", above: "#33508e", below: "#26346a", moon: "#7fa4e6" }, 0.8 * cold);
        if (red > 0) kit.mood?.({ air: "#4a1038", above: "#5a3266", below: "#6a2440", moon: "#ff7a5a", from: [0.2, 0.55, 0.8] }, 0.85 * red);
      },
      hide() {
        strokes.clear();
        drops.clear();
        show();
        drops.show();
        pool.show(null);
        moon.show(null);
        eye.show(0, null);
        wave.show(null);
      },
    };
  },
};
