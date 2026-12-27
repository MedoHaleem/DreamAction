import { clamp } from "../../src/levels/world";

/**
 * Words that stand on the glass for a moment: a line that is said, the name of a part. They stay for as long as they take
 * to read by somebody who is busy with something else, and only seconds in which they can be read count.
 */

const [COMES, GOES] = [0.35, 0.8];
/** Seconds that a text stands there: the longer it is, the longer. */
export const readingTime = (text: string): number => clamp(3.5 + text.length * 0.085, 6, 12);

export interface Toast {
  /** Takes the place of what is there. */
  show(html: string): void;
  hide(): void;
  step(dt: number): void;
  isOn(): boolean;
  /** Whether it has stood long enough to be missed by nobody. */
  isRead(): boolean;
}
export function createToast(at: HTMLElement): Toast {
  let [t, lasts] = [0, 0];
  const draw = (): void => {
    const [come, go] = [clamp(t / COMES, 0, 1), clamp((lasts - t) / GOES, 0, 1)];
    at.style.opacity = String(Math.min(come, go));
    at.style.translate = `0 ${((1 - come) * 12 - (1 - go) * 8).toFixed(1)}px`;
  };
  return {
    show(html) {
      at.innerHTML = html;
      [t, lasts] = [0, readingTime(at.textContent ?? "")];
      draw();
    },
    hide() {
      [t, lasts] = [0, 0];
      draw();
    },
    step(dt) {
      if (t >= lasts) return;
      t = Math.min(lasts, t + dt);
      draw();
    },
    isOn: () => t < lasts,
    isRead: () => t >= lasts * 0.6,
  };
}
