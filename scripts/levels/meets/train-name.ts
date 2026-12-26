import { FURNACE as T } from "../../../src/levels/meets/train";
import { mix, smooth } from "./camera";
import type { Curtain, TitleLook } from "./title";

/** The name comes out of the open belly: all of it at once, white-hot, and it cools from its ends to the middle. */

export const TITLE: TitleLook = {
  word: "THE STOKER", from: T.names, color: "#e9d9d2", shine: "#ff4a22", line: "#ff7a2c", waits: 0, takes: 1,
  flash: "radial-gradient(circle at 50% 58%, #fffdf2 0 42%, #fff0c4 62%, #ffcf78 88%)",
  letter(k, i, count, t) {
    const out = Math.abs(i - (count - 1) / 2) / count;
    const heat = 1 - smooth(0.12 + 0.25 * (0.5 - out), 0.95, t);
    // White first, then orange, and iron at last.
    const [white, red] = [smooth(0.6, 1, heat), Math.sin(Math.PI * Math.min(1, heat * 1.06)) ** 0.8];
    // It comes down too large and stops dead; the metal shivers after the blow.
    const falls = smooth(0, 0.07, t);
    const rings = Math.exp(-t * 11) * Math.sin(t * 95 + i * 2) * 0.05;
    return {
      opacity: k <= 0 ? 0 : smooth(0, 0.03, t),
      transform: `translateY(${rings.toFixed(3)}em) scale(${mix(1.9, 1, falls).toFixed(3)})`,
      filter: heat > 0.01 ? `sepia(${red.toFixed(2)}) saturate(${(1 + 4 * red).toFixed(2)}) hue-rotate(${(-22 * red).toFixed(1)}deg) brightness(${(1 + 0.5 * white).toFixed(2)}) drop-shadow(0 0 ${(16 * heat).toFixed(1)}px #ff6a24)` : "",
    };
  },
};
export const CURTAIN: Curtain = {
  // In the held breath the bars draw together, as the eyes do; the burst knocks them apart.
  squeeze: (t) => 0.6 * smooth(T.eyes, T.finds + 0.3, t) * (1 - 1.25 * smooth(T.grips - 0.01, T.grips, t)) * (t < T.bursts ? 1 : 0) - 0.3 * (t < T.bursts ? 0 : Math.exp(-(t - T.bursts) * 5)),
  flash: (t) => (t < T.bursts ? 0 : 0.96 * Math.exp(-Math.max(0, t - T.bursts - 0.03) * 75)) + (t < T.names ? 0 : 0.3 * Math.exp(-(t - T.names) * 12)),
};
