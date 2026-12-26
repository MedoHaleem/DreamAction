import { MIDNIGHT } from "../../../src/arena/waves";
import cinzel from "../../../src/assets/fonts/cinzel-latin-700.woff2?url";
import { held, smooth, soft } from "./scene-cameras";

/** The black bars and the name of what has come, laid over the picture in the letters of the game's headings. */

const { strikes: S, opens, rises, lands, ends } = MIDNIGHT;
/** Which part of the picture's height each bar takes, so that what is left is 2.39 wide in a picture of 16 to 9. */
export const BAR = 0.128;
export const barsAt = (t: number): number => soft(0.05, 0.75, t) * (1 - soft(ends - 0.5, ends, t));
/** In the held breath they draw together, and the twelfth stroke knocks them apart. How much of a bar comes on top. */
export const squeezeAt = (t: number): number => (t < opens ? 0.62 * soft(S[10] + 0.1, opens - 0.04, t) : -0.42 * Math.exp(-(t - opens) * 6));
/** The flash of the twelfth stroke, and a weaker one as it lands, 0..1. */
export const flashAt = (t: number): number => (t < opens ? 0 : 0.9 * Math.exp(-(t - opens) * 10) + (t < lands ? 0 : 0.3 * Math.exp(-(t - lands) * 14)));
/** The name is hauled up on its strings to where the bar with its health hangs, 0..1, and out of the fight's way. */
export const hauledAt = (t: number): number => {
  const k = held((t - (ends - 0.36)) / 0.34);
  return k <= 0 ? 0 : 1 + 2.1 * (k - 1) ** 3 + 1.1 * (k - 1) ** 2;
};
/** The letters come as it throws up its head and looks, one after the other; then they stand. `TITLE.fades` is how long they last into the fight. */
export const TITLE = { from: rises + 2.76, word: "THE MARIONETTE", stands: 0.7, fades: 1 } as const;
export const titleAt = (t: number): number => (t < TITLE.from ? 0 : held((t - TITLE.from) / 0.45));

const STYLE = `
[data-midnight] { position: fixed; inset: 0; overflow: hidden; pointer-events: none; }
[data-midnight] > i { position: absolute; left: 0; right: 0; height: ${BAR * 100}%; background: #05040d; }
[data-midnight] > i:nth-child(1) { top: 0; transform-origin: top; }
[data-midnight] > i:nth-child(2) { bottom: 0; transform-origin: bottom; }
[data-midnight] > u { position: absolute; inset: 0; opacity: 0; mix-blend-mode: screen; will-change: opacity; background: radial-gradient(circle at 50% 46%, #fff1cf 0 7%, #ff7a3c 26%, #a0122a 58%, #2a0418); }
[data-midnight] > b { position: absolute; left: 0; right: 0; top: 73%; display: flex; justify-content: center; white-space: pre; font: 700 clamp(26px, 4.9vw, 92px)/1.1 Cinzel, Georgia, "Times New Roman", serif; color: #ffe9d2; text-shadow: 0 0 26px #c01a34, 0 0 5px #7d0f22, 0 3px 3px #05040d, 0 0 60px #05040d; }
[data-midnight] > b span { display: inline-block; letter-spacing: 0.12em; will-change: transform, opacity; }
[data-midnight] > b::after { content: ""; position: absolute; top: 112%; width: min(46vw, 760px); height: 2px; background: linear-gradient(to right, #c01a3400, #e8324a, #c01a3400); transform: scaleX(var(--line, 0)); }
/* Above the bars, or the flash would light them. */
[data-midnight] > i { z-index: 1; }
[data-midnight] > b { z-index: 2; transform-origin: 50% 0; will-change: transform, opacity; }`;

/** Letters and flash are there from the first picture on, too faint to see: drawing them only when they are due stopped the picture for a tenth of a second. */
const UNSEEN = 0.002;

export interface Titles {
  show(t: number | null): void;
  dispose(): void;
}
export function createTitles(root: HTMLElement): Titles {
  const box = document.createElement("div");
  box.dataset.midnight = "";
  box.ariaHidden = "true";
  box.innerHTML = `<style>${STYLE}</style><i></i><i></i><u></u><b>${[...TITLE.word].map((one) => `<span>${one}</span>`).join("")}</b>`;
  // The style is a child as well: it goes to the end, so that the bars come first.
  box.append(box.firstElementChild!);
  root.insertBefore(box, root.querySelector('[data-part="veil"]'));
  const face = new FontFace("Cinzel", `url(${cinzel})`, { weight: "700" });
  void face.load().then(() => document.fonts.add(face), () => {});
  const [top, bottom] = box.querySelectorAll("i") as unknown as [HTMLElement, HTMLElement];
  const name = box.querySelector("b")!;
  const flash = box.querySelector("u")!;
  // Who has asked for less movement gets a glimmer instead.
  const gentle = matchMedia("(prefers-reduced-motion: reduce)");
  const letters = [...name.children] as HTMLElement[];
  let last: number | null = null;
  let leaving: Animation | null = null;
  const letter = (one: HTMLElement, i: number, t: number): void => {
    // From the middle outwards, each dropping in as if let down on a string.
    const waits = 0.02 * Math.abs(i - (letters.length - 1) / 2);
    const k = held((t - TITLE.from - waits) / 0.24);
    const falls = 1 - (1 - k) ** 3;
    one.style.opacity = String(Math.max(UNSEEN, smooth(0, 0.5, k)));
    // They drift apart a little; each is a picture of its own, so that none has to be drawn again.
    const apart = 0.05 * held((t - TITLE.from) / 2.5) * (i - (letters.length - 1) / 2);
    one.style.transform = `translate(${apart.toFixed(4)}em, ${(-0.9 * (1 - falls)).toFixed(3)}em) scale(${(1.35 - 0.35 * falls).toFixed(3)})`;
  };
  const put = (t: number): void => {
    const high = (barsAt(t) * (1 + squeezeAt(t))).toFixed(4);
    top.style.transform = bottom.style.transform = `scaleY(${high})`;
    flash.style.opacity = Math.max(UNSEEN, flashAt(t) * (gentle.matches ? 0.2 : 1)).toFixed(4);
    const up = hauledAt(t);
    // From 73% of the height to just under the health bar.
    name.style.transform = `translateY(calc(${up.toFixed(4)} * (74px - 73vh))) scale(${(1 - 0.52 * up).toFixed(4)})`;
    // On its way it goes past the face, and is only a breath there.
    name.style.opacity = (1 - 0.88 * Math.sin(Math.PI * held(up)) ** 0.7).toFixed(3);
    letters.forEach((one, i) => letter(one, i, t));
    name.style.setProperty("--line", String(smooth(TITLE.from + 0.2, TITLE.from + 0.55, t)));
  };
  put(0);
  // Drawn once behind the title page, unseen, so that the browser has done all of it before the bell.
  const warmed = setTimeout(() => {
    if (last === null && !leaving) box.style.display = "none";
  }, 900);
  return {
    show(t) {
      if (t === null) {
        if (last === null) return;
        const stood = last >= ends - 0.1;
        last = null;
        put(ends);
        if (!stood) {
          box.style.display = "none";
          return;
        }
        // The scene is over and the fight has begun: the name stands a moment longer under its health.
        leaving = name.animate(
          [{ opacity: 1 }, { opacity: 1, offset: TITLE.stands / (TITLE.stands + TITLE.fades) }, { opacity: 0 }],
          { duration: (TITLE.stands + TITLE.fades) * 1000, easing: "ease-in", fill: "forwards" },
        );
        leaving.onfinish = () => {
          box.style.display = "none";
          leaving = null;
        };
        return;
      }
      if (last === null) {
        leaving?.cancel();
        leaving = null;
        box.style.display = "";
      }
      last = t;
      put(t);
    },
    dispose() {
      clearTimeout(warmed);
      leaving?.cancel();
      box.remove();
    },
  };
}
