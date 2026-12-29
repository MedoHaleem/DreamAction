import cinzel from "../../../src/assets/fonts/cinzel-latin-700.woff2?url";
import { held, smooth, soft } from "./camera";

/** The black bars, the flashes and the name of what has come, laid over the picture. */

/** Which part of the picture's height each bar takes, so that what is left is 2.39 wide in a picture of 16 to 9. */
const BAR = 0.128;
export interface TitleLook {
  word: string;
  /** The second at which its letters begin to come. */
  from: number;
  /** Letters, their shine, and the line under them; and what the flashes are made of, from the middle outwards. */
  color: string;
  shine: string;
  line: string;
  flash?: string;
  /** From the top of the picture, in hundredths; 73 when left out. */
  top?: number;
  /** One letter on its way in: `k` 0..1 since its own turn, `i` of `count`, `t` since `from`. Without it they drop in from above. */
  letter?(k: number, i: number, count: number, t: number): { opacity: number; transform: string; filter?: string };
  /** Seconds between two letters, from the middle outwards, or from left to right. */
  waits?: number;
  order?: "middle" | "left";
  /** Seconds that one letter takes. */
  takes?: number;
}
export interface Curtain {
  /** How much of a bar comes on top at `t`, as a share: above 0 they draw together. */
  squeeze?(t: number): number;
  /** 0..1 */
  flash?(t: number): number;
  /** The whole picture goes towards black, 0..1. */
  black?(t: number): number;
}
/** How long the name stands under the boss's bar once the fight is on, and how long it takes to fade. */
export const NAME = { stands: 0.7, fades: 1 } as const;
/** On its way to the bar, 0..1, and a little over. */
const hauledAt = (t: number, ends: number): number => {
  const k = held((t - (ends - 0.36)) / 0.34);
  return k <= 0 ? 0 : 1 + 2.1 * (k - 1) ** 3 + 1.1 * (k - 1) ** 2;
};
const STYLE = `
[data-meet] { position: fixed; inset: 0; overflow: hidden; pointer-events: none; }
[data-meet] > i { position: absolute; left: 0; right: 0; height: ${BAR * 100}%; background: #05040d; z-index: 1; }
[data-meet] > i:nth-child(1) { top: 0; transform-origin: top; }
[data-meet] > i:nth-child(2) { bottom: 0; transform-origin: bottom; }
[data-meet] > :is(u, s) { position: absolute; inset: 0; opacity: 0; will-change: opacity; }
[data-meet] > u { mix-blend-mode: screen; background: var(--flash); }
[data-meet] > s { background: #05040d; }
[data-meet] > b { position: absolute; left: 0; right: 0; top: var(--top); display: flex; justify-content: center; white-space: pre; font: 700 clamp(26px, 4.9vw, 92px)/1.1 Cinzel, Georgia, "Times New Roman", serif; color: var(--color); text-shadow: 0 0 26px var(--shine), 0 0 5px var(--shine), 0 3px 3px #05040d, 0 0 60px #05040d; z-index: 2; transform-origin: 50% 0; will-change: transform, opacity; }
[data-meet] > b span { display: inline-block; letter-spacing: 0.12em; will-change: transform, opacity; }
[data-meet] > b::after { content: ""; position: absolute; top: 112%; width: min(46vw, 760px); height: 2px; background: linear-gradient(to right, #0000, var(--rule), #0000); transform: scaleX(var(--line, 0)); }`;
/** There from the first picture on, too faint to see: drawing it only when it is due would stop the picture for a moment. */
const UNSEEN = 0.002;

export function createTitle(root: HTMLElement, look: TitleLook, ends: number, { squeeze = () => 0, flash = () => 0, black = () => 0 }: Curtain = {}): { show(t: number | null): void; reaches(t: number): boolean } {
  const box = document.createElement("div");
  box.dataset.meet = "";
  box.ariaHidden = "true";
  box.innerHTML = `<i></i><i></i><u></u><s></s><b>${[...look.word.toUpperCase()].map((one) => `<span>${one}</span>`).join("")}</b><style>${STYLE}</style>`;
  const flashes = look.flash ?? `radial-gradient(circle at 50% 46%, #fff1cf 0 7%, ${look.line} 40%, #0000)`;
  for (const [name, value] of Object.entries({ "--color": look.color, "--shine": look.shine, "--rule": look.line, "--flash": flashes, "--top": `${look.top ?? 73}%` })) box.style.setProperty(name, value);
  root.insertBefore(box, root.querySelector('[data-part="veil"]'));
  const face = new FontFace("Cinzel", `url(${cinzel})`, { weight: "700" });
  void face.load().then(() => document.fonts.add(face), () => {});
  const [top, bottom] = box.querySelectorAll("i") as unknown as [HTMLElement, HTMLElement];
  const [light, dark, name] = [box.querySelector("u")!, box.querySelector("s")!, box.querySelector("b")!];
  // Who has asked for less movement gets a glimmer instead.
  const isGentle = (): boolean => root.hasAttribute("data-gentle");
  const letters = [...name.children] as HTMLElement[];
  const { waits = 0.02, order = "middle", takes = 0.24 } = look;
  let last: number | null = null;
  let leaving: Animation | null = null;
  const put = (t: number): void => {
    const bars = soft(0.05, 0.6, t) * (1 - soft(ends - 0.5, ends, t));
    top.style.transform = bottom.style.transform = `scaleY(${(bars * Math.max(0, 1 + squeeze(t))).toFixed(4)})`;
    light.style.opacity = Math.max(UNSEEN, held(flash(t)) * (isGentle() ? 0.2 : 1)).toFixed(4);
    dark.style.opacity = held(black(t)).toFixed(4);
    const up = hauledAt(t, ends);
    name.style.transform = `translateY(calc(${up.toFixed(4)} * (74px * var(--hud, 1) - ${look.top ?? 73}vh))) scale(${(1 - 0.52 * up).toFixed(4)})`;
    // On its way it goes past the face, and is only a breath there.
    name.style.opacity = (1 - 0.88 * Math.sin(Math.PI * held(up)) ** 0.7).toFixed(3);
    letters.forEach((one, i) => {
      const k = held((t - look.from - waits * (order === "left" ? i : Math.abs(i - (letters.length - 1) / 2))) / takes);
      const falls = 1 - (1 - k) ** 3;
      const own = look.letter?.(k, i, letters.length, t - look.from) ?? { opacity: smooth(0, 0.5, k), transform: `translateY(${(-0.9 * (1 - falls)).toFixed(3)}em) scale(${(1.35 - 0.35 * falls).toFixed(3)})` };
      one.style.opacity = String(Math.max(UNSEEN, own.opacity));
      one.style.transform = own.transform;
      one.style.filter = own.filter ?? "";
    });
    name.style.setProperty("--line", String(smooth(look.from + 0.2, look.from + 0.55, t)));
  };
  /** Whether the name stands under the boss's bar when the scene leaves off at `t`. */
  const reaches = (t: number): boolean => t >= ends - 0.1;
  put(0);
  // Drawn once behind the title page, unseen, so that the browser has done all of it before it is due.
  setTimeout(() => {
    if (last === null && !leaving) box.style.display = "none";
  }, 900);
  return {
    reaches,
    show(t) {
      if (t === null) {
        if (last === null) return;
        const stood = reaches(last);
        last = null;
        put(ends);
        if (!stood) return void (box.style.display = "none");
        leaving = name.animate([{ opacity: 1 }, { opacity: 1, offset: NAME.stands / (NAME.stands + NAME.fades) }, { opacity: 0 }], { duration: (NAME.stands + NAME.fades) * 1000, easing: "ease-in", fill: "forwards" });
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
  };
}
