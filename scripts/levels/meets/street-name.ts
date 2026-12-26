import { held, smooth } from "./camera";
import type { Curtain, TitleLook } from "./title";
import { CHAIR as T } from "./street-way";

/** The name is brushed over the picture: a broad blue stroke goes across, and each letter comes out of it as the brush passes. */

const WAITS = 0.042;
const COUNT = 15;
/** One letter: pulled open from its left edge, thick and wet at first. */
const brushed = (k: number): { opacity: number; transform: string; filter: string } => {
  const on = 1 - (1 - k) ** 3;
  return { opacity: smooth(0, 0.3, k), transform: `translateX(${(-0.42 * (1 - on)).toFixed(3)}em) skewX(${(-26 * (1 - on)).toFixed(2)}deg) scale(${(0.12 + 0.88 * on).toFixed(3)}, ${(1.24 - 0.24 * on).toFixed(3)})`, filter: k < 1 ? `blur(${(5 * (1 - on)).toFixed(2)}px)` : "" };
};
export const TITLE: TitleLook = { word: "THE EMPTY CHAIR", from: T.name, color: "#fff1c9", shine: "#16246e", line: "#f0c04a", letter: brushed, waits: WAITS, order: "left", takes: 0.3, flash: "radial-gradient(circle at 50% 50%, #fffaf0 0 30%, #fff2cf 60%, #ffe7ae)" };
export const CURTAIN: Curtain = {
  // In the held breath they draw together, and each blow knocks them apart.
  squeeze: (t) => 0.3 * smooth(T.eyes, T.wakes, t) * (1 - smooth(T.drives[0], T.drives[0] + 0.08, t)),
  // Two pictures of it, too thin for a veil.
  flash: (t) => (t < T.lands ? 0 : 0.16 * smooth(0.04, 0, t - T.lands)),
};

const HAIRS = 26;
const NS = "http://www.w3.org/2000/svg";
/** The stroke of paint behind the letters, of as many hairs as a brush needs to look like one. */
export function createSwath(root: HTMLElement): { show(t: number | null): void } {
  const box = document.createElementNS(NS, "svg");
  box.setAttribute("viewBox", "0 0 1000 100");
  box.setAttribute("preserveAspectRatio", "none");
  box.setAttribute("aria-hidden", "true");
  Object.assign(box.style, { position: "fixed", left: "15%", width: "70%", top: "70.5%", height: "15%", pointerEvents: "none", display: "none", overflow: "visible" });
  const odd = (i: number, more: number): number => Math.abs(Math.sin(i * 127.1 + more * 311.7) * 43758.5453) % 1;
  const hairs = Array.from({ length: HAIRS }, (_, i) => {
    const hair = document.createElementNS(NS, "path");
    const y = 8 + (84 * i) / (HAIRS - 1);
    const [from, to] = [10 + 46 * odd(i, 1), 940 + 60 * odd(i, 2)];
    hair.setAttribute("d", `M${from} ${y + 9} C ${from + 260} ${y - 7 + 5 * odd(i, 3)}, ${to - 340} ${y + 7}, ${to} ${y - 8 + 6 * odd(i, 4)}`);
    hair.setAttribute("pathLength", "1");
    hair.setAttribute("fill", "none");
    hair.setAttribute("stroke", ["#101b5a", "#16246e", "#1b2f86", "#0d1648", "#22409a"][Math.floor(odd(i, 5) * 5)]!);
    hair.setAttribute("stroke-width", String(3.4 + 3.4 * odd(i, 6)));
    hair.setAttribute("stroke-opacity", String(0.72 + 0.26 * odd(i, 7)));
    hair.setAttribute("stroke-dasharray", "1 2");
    box.append(hair);
    return { hair, late: 0.1 * odd(i, 8) };
  });
  root.insertBefore(box, root.querySelector("[data-meet]") ?? root.querySelector('[data-part="veil"]'));
  let shown = false;
  return {
    show(t) {
      const on = t !== null && t > T.name - 0.12 && t < T.ends - 0.3;
      if (on !== shown) box.style.display = on ? "" : "none";
      shown = on;
      if (!on) return;
      const goes = held((t! - (T.name - 0.1)) / (WAITS * COUNT + 0.12));
      // It dries up and is gone before the name is carried to its bar.
      const dries = smooth(T.ends - 0.85, T.ends - 0.34, t!);
      for (const { hair, late } of hairs) hair.setAttribute("stroke-dashoffset", String(1 - held((goes - late) / 0.9) + (dries > 0 ? -held(dries * 1.15 - late) : 0)));
    },
  };
}
