import { chance } from "./embrace-pose";

/** Gold strokes at the edges of the screen, for the moment the light of Embrace reaches him. The middle stays free. */
export interface Warmth {
  /** 0 is nothing. */
  show(much: number): void;
  dispose(): void;
}

const STROKES = 84;

export function createWarmth(root: HTMLElement): Warmth {
  const paths = Array.from({ length: STROKES }, (_, i) => {
    const turn = ((i + chance(i, 61)) / STROKES) * Math.PI * 2;
    const [s, c] = [Math.sin(turn), -Math.cos(turn)];
    // A rounded frame; an ellipse would come too near to the middle at the sides.
    const r = (1 / (Math.abs(s) ** 4 + Math.abs(c) ** 4) ** 0.25) * (0.93 + 0.12 * chance(i, 62));
    const [x, y] = [800 + s * r * 800, 450 + c * r * 450];
    // They run along the edge and bend inwards.
    const long = 60 + 90 * chance(i, 63);
    const [tx, ty] = [-c * long, s * long];
    const color = i % 6 === 0 ? "#a98cff" : ["#ffd75e", "#ffb63a", "#ffe9a8"][i % 3]!;
    return `<path d="M${(x - tx / 2).toFixed(0)} ${(y - ty / 2).toFixed(0)}q${(tx / 2 + s * 18).toFixed(0)} ${(ty / 2 + c * 18).toFixed(0)} ${(tx - s * 14).toFixed(0)} ${(ty - c * 14).toFixed(0)}" stroke="${color}" stroke-width="${(4 + 9 * chance(i, 64)).toFixed(0)}"/>`;
  }).join("");
  const layer = root.ownerDocument.createElement("div");
  layer.dataset.part = "embrace";
  layer.style.cssText = "position:fixed;inset:0;pointer-events:none;opacity:0;visibility:hidden;background:radial-gradient(ellipse at center,#0000 62%,#ffb63a40 86%,#ffd75e8c 100%)";
  layer.innerHTML = `<svg viewBox="0 0 1600 900" preserveAspectRatio="none" style="width:100%;height:100%" fill="none" stroke-linecap="round" stroke-opacity=".62">${paths}</svg>`;
  // Under the health and the cards.
  root.prepend(layer);
  let was = 0;
  return {
    show(much) {
      if (much === was) return;
      was = much;
      layer.style.visibility = much > 0 ? "visible" : "hidden";
      layer.style.opacity = much.toFixed(3);
      layer.style.transform = `scale(${(1.12 - 0.12 * much).toFixed(3)})`;
    },
    dispose: () => layer.remove(),
  };
}
