import { random } from "../../../src/ui/campaign/town/mesh";

/**
 * Lucid Sight at the edges of the screen: a frame of violet strokes, and golden ones on it that go out clockwise with the hand
 * on the floor, so that he knows how much is left with the eye behind him. Nothing in it flashes, and the middle stays free.
 */
export interface Frame {
  /** How slow the world is, 0..1, and how much of the spell is left, 0..1. */
  show(slow: number, left: number, upgraded?: boolean): void;
  dispose(): void;
}

const { abs, atan2, cos, floor, hypot, PI, sin } = Math;
const VIOLET = ["#1a1046", "#26145c", "#341c74", "#4a2a94", "#12304f", "#20124e"];
const GOLD = ["#ffe9a0", "#ffd75e", "#ffb63a"];
/** How many steps the gold takes to go out: each one paints the layer anew. */
const STEPS = 180;

/** Paths on a sheet of 1600 by 900. A place is an angle from the top, clockwise, and how far it lies in from the edge. */
function strokes(): { violet: string; gold: string } {
  const next = random(5);
  const at = (turn: number, inset: number): [number, number] => {
    const [s, c] = [sin(turn), -cos(turn)];
    // Nearly a rectangle, with round corners.
    const r = 1 / (abs(s) ** 12 + abs(c) ** 12) ** (1 / 12);
    return [800 + s * r * (800 - inset), 450 + c * r * (450 - inset)];
  };
  /** A brush stroke along the edge, pointed at both ends and bent the way the edge bends. */
  const along = (turn: number, inset: number, long: number, half: number, lean: number): string => {
    const [[x, y], [px, py], [qx, qy]] = [at(turn, inset), at(turn - 0.02, inset), at(turn + 0.02, inset)];
    const way = atan2(qy - py, qx - px) + lean;
    const [c, s] = [cos(way), sin(way)];
    const p = (u: number, v: number): string => `${(x + c * u - s * v).toFixed(1)} ${(y + s * u + c * v).toFixed(1)}`;
    const sag = long * 0.06;
    return `M${p(-long, sag)}C${p(-long * 0.4, -half * 1.3)} ${p(long * 0.35, -half * 1.4)} ${p(long, sag)}C${p(long * 0.3, half)} ${p(-long * 0.45, half * 1.2)} ${p(-long, sag)}Z`;
  };
  /** Even steps along the edge would crowd at the sides, where an angle covers less of it. */
  const places = (count: number): number[] => {
    const fine = Array.from({ length: 1441 }, (_, i) => at((i / 1440) * PI * 2, 0));
    const way = [0];
    for (let i = 1; i <= 1440; i++) way.push(way[i - 1]! + hypot(fine[i]![0] - fine[i - 1]![0], fine[i]![1] - fine[i - 1]![1]));
    return Array.from({ length: count }, (_, i) => (way.findIndex((v) => v >= ((i + 0.2 + next() * 0.6) / count) * way[1440]!) / 1440) * PI * 2);
  };
  /** 1 in a corner, 0 in the middle of a side. */
  const corner = (turn: number): number => {
    const [x, y] = at(turn, 0);
    return (abs(x - 800) / 800) ** 5 * (abs(y - 450) / 450) ** 5;
  };
  const violet = [{ count: 90, deep: 10, half: 13, shade: 0.5 }, { count: 84, deep: 27, half: 7, shade: 0.36 }, { count: 70, deep: 48, half: 3, shade: 0.3 }].map(({ count, deep, half, shade }) =>
    places(count).map((turn) => {
      const k = corner(turn);
      return `<path d="${along(turn, (deep * (0.25 + 0.75 * next())) * (1 + 1.1 * k), (60 + 80 * next()) * (1 - 0.35 * k), half * (0.7 + 0.6 * next()) * (1 + 0.8 * k), (next() - 0.5) * 0.12 - (deep > 20 ? 0.09 : 0.02))}" fill="${VIOLET[floor(next() * 6)]}" opacity="${(shade * (0.75 + 0.5 * next())).toFixed(2)}"/>`;
    }).join("")).join("");
  const hairs = places(92).map((turn) => `<path d="${along(turn, 8 + 26 * next() * (1 + corner(turn)), 26 + 34 * next(), 1.1 + 1.3 * next(), (next() - 0.5) * 0.14)}" fill="${GOLD[floor(next() * 3)]}" opacity="${(0.55 + 0.35 * next()).toFixed(2)}"/>`).join("");
  // The hours are small stars of four points. None at the top, where the time of the fight is written.
  const stars = Array.from({ length: 11 }, (_, i) => {
    const [x, y] = at(((i + 1) / 12) * PI * 2, 24);
    const big = i % 3 === 2 ? 17 : 11;
    const w = big * 0.13;
    return `<path d="M${x} ${y - big}L${x + w} ${y - w}L${x + big} ${y}L${x + w} ${y + w}L${x} ${y + big}L${x - w} ${y + w}L${x - big} ${y}L${x - w} ${y - w}Z" fill="#ffe9a0" opacity=".9"/>`;
  }).join("");
  return { violet, gold: hairs + stars };
}

export function createFrame(root: HTMLElement): Frame {
  const { violet, gold } = strokes();
  const sheet = (inside: string): string => `<svg viewBox="0 0 1600 900" preserveAspectRatio="none" style="position:absolute;inset:0;width:100%;height:100%">${inside}</svg>`;
  const layer = document.createElement("div");
  layer.dataset.part = "sight";
  layer.style.cssText = "position:fixed;inset:0;pointer-events:none;opacity:0;visibility:hidden;background:radial-gradient(ellipse at center,#0000 62%,#1c0f4a3d 84%,#140a3c94 100%)";
  layer.innerHTML = sheet(violet);
  const ring = document.createElement("div");
  ring.style.cssText = "position:absolute;inset:0";
  ring.innerHTML = sheet(gold);
  layer.append(ring);
  // Under the health and the cards.
  root.prepend(layer);
  const baseBg = "radial-gradient(ellipse at center,#0000 62%,#1c0f4a3d 84%,#140a3c94 100%)";
  const zenithBg = "radial-gradient(ellipse at center,#0000 54%,#1b0d5266 78%,#241264b8 92%,#ffb83852 100%)";
  let [was, step, wasUp] = [0, -1, false];
  return {
    show(slow, left, upgraded = false) {
      if (slow <= 0 && was <= 0) return;
      was = slow;
      if (upgraded !== wasUp) {
        wasUp = upgraded;
        layer.style.background = upgraded ? zenithBg : baseBg;
      }
      layer.style.visibility = slow > 0 ? "visible" : "hidden";
      layer.style.opacity = slow.toFixed(3);
      const now = floor((1 - left) * STEPS);
      if (now === step) return;
      step = now;
      const gone = (now / STEPS) * 104 - 4;
      ring.style.maskImage = `conic-gradient(#0000 ${gone.toFixed(2)}%, #000 ${(gone + 4).toFixed(2)}%)`;
    },
    dispose: () => layer.remove(),
  };
}
