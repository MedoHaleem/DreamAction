import { CALL } from "../../../src/levels/meets/pharmacy";
import type { TitleLook } from "./title";
import { held, smooth } from "./camera";

/**
 * His name comes as on a label. First hers is typed, as it stood on the slip: MARIAM. Its last letter is struck out and
 * another one typed over it, and it is somebody else's: the one he wears on his face. That is who he is.
 */

const HERS = "MARIAM";
const WRONG = "N";
/** Seconds: when hers is typed, when its last letter is struck out, when the wrong one falls on it, and when his name begins. */
const TYPES = { hers: CALL.over - 0.12, each: 0.04, struck: CALL.over + 0.22, wrong: CALL.over + 0.36, name: CALL.over + 0.56, key: 0.04 } as const;

export const title: TitleLook = {
  word: "THE WRONG NAME", from: TYPES.name, color: "#fff3dc", shine: "#b01228", line: "#e8324a", order: "left", waits: TYPES.key, takes: 0.09, top: 76,
  flash: "radial-gradient(ellipse at 45% 50%, #ffffff 0 34%, #fff1dc 58%, #ffd9b0 100%)",
  // A key strikes it onto the paper: at once, too hard, and never quite straight.
  letter(k, i) {
    const lean = Math.sin(i * 7.3 + 1) * 2.6;
    return { opacity: k > 0 ? 1 : 0, transform: `translateY(${(Math.sin(i * 4.1) * 0.045 - 0.22 * (1 - k)).toFixed(3)}em) rotate(${lean.toFixed(2)}deg) scale(${(1 + 0.5 * (1 - k) ** 2).toFixed(3)})` };
  },
};

const STYLE = `
[data-wrong] { position: fixed; left: 17%; top: 62.5%; display: none; pointer-events: none; z-index: 1; }
[data-wrong] > b { position: relative; padding: 0.02em 0.9em 0 0.5em; white-space: pre; font: 700 clamp(16px, 2.9vw, 54px)/1.25 Cinzel, Georgia, serif; letter-spacing: 0.14em; color: #39324c; background: #f5ecd2; box-shadow: 0 0.12em 0.5em #1a0510cc, inset 0 0 0.6em #c9b78a; }
[data-wrong] span { display: inline-block; position: relative; }
[data-wrong] em { position: absolute; left: 0.5em; top: -0.36em; font-style: normal; font-size: 1.7em; line-height: 1; letter-spacing: 0; color: #d8141c; text-shadow: 0 0 0.12em #f5ecd2, 0 0 0.05em #f5ecd2; }
[data-wrong] svg { position: absolute; left: -14%; top: 4%; width: 112%; height: 92%; overflow: visible; }
[data-wrong] path { fill: none; stroke: #d8141c; stroke-linecap: round; stroke-width: 5; vector-effect: non-scaling-stroke; }`;
export function createWrong(root: HTMLElement): { show(t: number | null): void } {
  const box = document.createElement("div");
  box.dataset.wrong = "";
  box.ariaHidden = "true";
  const cross = `<svg viewBox="0 0 100 100" preserveAspectRatio="none"><path d="M4 84 C 30 62 64 34 98 12" pathLength="1" stroke-dasharray="1.2" stroke-dashoffset="1.2"/></svg><em>${WRONG}</em>`;
  box.innerHTML = `<b>${[...HERS].map((one, i) => `<span>${one}${i === HERS.length - 1 ? cross : ""}</span>`).join("")}</b><style>${STYLE}</style>`;
  root.insertBefore(box, root.querySelector('[data-part="veil"]'));
  const [letters, line, wrong, word] = [[...box.querySelectorAll("span")], box.querySelector("path")!, box.querySelector("em")!, box.querySelector("b")!];
  const typed = (one: HTMLElement, k: number, lean: number): void => {
    one.style.opacity = k > 0 ? "1" : "0";
    one.style.transform = `translateY(${(-0.2 * (1 - k)).toFixed(3)}em) rotate(${lean.toFixed(1)}deg) scale(${(1 + 0.5 * (1 - k) ** 2).toFixed(3)})`;
  };
  return {
    show(t) {
      const there = t !== null && t >= TYPES.hers && t < CALL.ends - 0.35;
      box.style.display = there ? "flex" : "none";
      if (!there) return;
      letters.forEach((one, i) => typed(one, held((t - TYPES.hers - i * TYPES.each) / 0.08), Math.sin(i * 5.3) * 2));
      line.style.strokeDashoffset = (1.2 * (1 - held((t - TYPES.struck) / 0.1))).toFixed(3);
      typed(wrong, held((t - TYPES.wrong) / 0.09), 7);
      // The strip jumps under that key, and lies askew.
      const hit = smooth(TYPES.wrong, TYPES.wrong + 0.1, t);
      word.style.transform = `rotate(${(-1.6 * hit).toFixed(2)}deg)`;
      word.style.opacity = (1 - smooth(CALL.ends - 0.6, CALL.ends - 0.38, t)).toFixed(3);
    },
  };
}
