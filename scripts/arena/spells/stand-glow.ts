import { chance } from "./stand-pose";

/**
 * Subtle warm golden starlight pulse around the screen edges when Stand Tall erupts.
 * Keeps the centre completely clear for aiming, and hides cleanly whenever inactive.
 */
export interface StandPulse {
  /** 0 is hidden; up to ~0.85 at shockwave peak. */
  show(much: number): void;
  dispose(): void;
}

const EDGE_STROKES = 72;

export function createStandPulse(root: HTMLElement): StandPulse {
  const paths = Array.from({ length: EDGE_STROKES }, (_, i) => {
    const turn = ((i + chance(i, 101)) / EDGE_STROKES) * Math.PI * 2;
    const [s, c] = [Math.sin(turn), -Math.cos(turn)];
    // Superellipse perimeter so strokes frame the viewport edges without crowding the centre.
    const r = (1 / (Math.abs(s) ** 4 + Math.abs(c) ** 4) ** 0.25) * (0.94 + 0.1 * chance(i, 102));
    const [x, y] = [800 + s * r * 800, 450 + c * r * 450];
    // Radiate slightly inward with a painterly curve, like a shield flash at the glass rim.
    const long = 55 + 85 * chance(i, 103);
    const [tx, ty] = [-c * long, s * long];
    const color = i % 7 === 0 ? "#a992ff" : ["#ffe484", "#ffc242", "#fff2bd"][i % 3]!;
    return `<path d="M${(x - tx / 2).toFixed(0)} ${(y - ty / 2).toFixed(0)}q${(tx / 2 + s * 16).toFixed(0)} ${(ty / 2 + c * 16).toFixed(0)} ${(tx - s * 12).toFixed(0)} ${(ty - c * 12).toFixed(0)}" stroke="${color}" stroke-width="${(3 + 8 * chance(i, 104)).toFixed(0)}"/>`;
  }).join("");
  const layer = root.ownerDocument.createElement("div");
  layer.dataset.part = "stand";
  layer.style.cssText =
    "position:fixed;inset:0;pointer-events:none;opacity:0;visibility:hidden;background:radial-gradient(ellipse at center,#0000 66%,#ffbe4233 88%,#ffe17d73 100%)";
  layer.innerHTML = `<svg viewBox="0 0 1600 900" preserveAspectRatio="none" style="width:100%;height:100%" fill="none" stroke-linecap="round" stroke-opacity=".58">${paths}</svg>`;
  // Under HUD counters and cards.
  root.prepend(layer);
  let was = -1;
  return {
    show(much) {
      const clamped = Number.isFinite(much) ? Math.max(0, Math.min(1, much)) : 0;
      const shown = clamped > 0.001 ? clamped : 0;
      if (shown === was) return;
      was = shown;
      layer.style.visibility = shown > 0 ? "visible" : "hidden";
      layer.style.opacity = shown.toFixed(3);
      layer.style.transform = `scale(${(1.09 - 0.09 * shown).toFixed(3)})`;
    },
    dispose: () => layer.remove(),
  };
}
