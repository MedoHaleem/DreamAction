import type { V3 } from "../../src/arena/banisher";
import type { Objective } from "../../src/levels/objective";
import { ease } from "../../src/ui/campaign/town/motion";

/** Alt shows the way: a mark over where he has to go, with the metres to it, and beside it what he has to do there. */

/** Seconds that it stays after the key was let go. */
export const STAYS = 6;
const FADES = 0.6;
/** Metres by which a place may move from one picture to the next and still be followed smoothly; further away is another place. */
const JUMPS = 25;
/** How far from the middle of the glass it may stand, as shares of half of it. Below are the cards, so it keeps higher there. */
const EDGE = { side: 0.9, top: 0.76, bottom: 0.42 } as const;

/** Where the mark stands, as shares of the glass; `points` is the way an arrow turns to a place out of sight, in radians, clockwise from the right. */
export interface Placed {
  x: number;
  y: number;
  points: number | null;
}
/** `ahead` is false for whatever lies behind the camera: that goes to the side it is nearer to. */
export function placeOn({ x, y, ahead }: { x: number; y: number; ahead: boolean }): Placed {
  let [right, down] = [x * 2 - 1, y * 2 - 1];
  if (!ahead) [right, down] = [right < 0 ? -9 : 9, 0];
  const over = Math.max(Math.abs(right) / EDGE.side, down < 0 ? -down / EDGE.top : down / EDGE.bottom);
  if (over <= 1) return { x, y, points: null };
  return { x: (right / over + 1) / 2, y: (down / over + 1) / 2, points: Math.atan2(down, right) };
}

export interface Waypoint {
  call(): void;
  hide(): void;
  /** After every picture. `dt` is 0 while he does not play. */
  show(objective: () => Objective | null, dt: number, held: boolean): void;
}
/** `project` says where a place of the world is on the glass, as shares of it. */
export function createWaypoint(mark: HTMLElement, words: HTMLElement, project: (at: V3) => { x: number; y: number; ahead: boolean }): Waypoint {
  const [arrow, metres] = [mark.querySelector("u")!, mark.querySelector("span")!];
  let left = 0;
  let at: V3 | null = null;
  const hide = (): void => {
    [left, at] = [0, null];
    mark.style.opacity = words.style.opacity = "0";
  };
  return {
    call: () => void (left = STAYS),
    hide,
    show(objective, dt, held) {
      if (left <= 0) return;
      left = held ? STAYS : left - dt;
      const now = left > 0 ? objective() : null;
      if (!now) return hide();
      const seen = String(Math.min(1, left / FADES));
      words.style.opacity = seen;
      if (words.textContent !== now.does) words.textContent = now.does;
      mark.style.opacity = now.at ? seen : "0";
      if (!now.at) return void (at = null);
      const to: V3 = [now.at.x, now.at.y, now.at.z];
      const from = at;
      at = from && Math.hypot(to[0] - from[0], to[1] - from[1], to[2] - from[2]) < JUMPS ? [ease(from[0], to[0], 0.08, dt), ease(from[1], to[1], 0.08, dt), ease(from[2], to[2], 0.08, dt)] : to;
      const { x, y, points } = placeOn(project(at));
      [mark.style.left, mark.style.top] = [`${(x * 100).toFixed(2)}%`, `${(y * 100).toFixed(2)}%`];
      mark.toggleAttribute("data-edge", points !== null);
      if (points !== null) arrow.style.rotate = `${points.toFixed(3)}rad`;
      metres.textContent = `${Math.round(now.far)} m`;
    },
  };
}
