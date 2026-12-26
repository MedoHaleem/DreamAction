import { chance, TAU } from "./blanket-pose";

/**
 * Calming twilight-indigo & warm stitched-gold edge overlay for Weighted Blanket.
 * Leaves the entire center of the viewport 100% transparent so aiming stays crystal clear.
 */
export interface BlanketFrame {
  /** Overall warmth strength in [0, 1]; 0 hides the layer completely. */
  show(much: number): void;
  dispose(): void;
}

const INDIGO = ["#151b4d", "#1d2768", "#273580", "#1a205c", "#303d94"] as const;
const GOLD = ["#ffe49a", "#f5c252", "#e29a34"] as const;

function buildOverlaySvg(): string {
  const at = (turn: number, inset: number): [number, number] => {
    const [s, c] = [Math.sin(turn), -Math.cos(turn)];
    const r = 1 / (Math.abs(s) ** 10 + Math.abs(c) ** 10) ** 0.1;
    return [800 + s * r * (800 - inset), 450 + c * r * (450 - inset)];
  };

  // Soft quilted twilight-indigo brushstrokes hugging the outer frame edge.
  const indigoStrokes = Array.from({ length: 76 }, (_, i) => {
    const turn = ((i + chance(i, 101) * 0.7) / 76) * TAU;
    const inset = 12 + 30 * chance(i, 102);
    const [x, y] = at(turn, inset);
    const [px, py] = at(turn - 0.025, inset);
    const [qx, qy] = at(turn + 0.025, inset);
    const ang = Math.atan2(qy - py, qx - px) + (chance(i, 103) - 0.5) * 0.14;
    const long = 52 + 64 * chance(i, 104);
    const [dx, dy] = [Math.cos(ang) * long, Math.sin(ang) * long];
    const color = INDIGO[i % INDIGO.length]!;
    const width = 9 + 11 * chance(i, 105);
    return `<path d="M${(x - dx * 0.5).toFixed(1)} ${(y - dy * 0.5).toFixed(1)}Q${x.toFixed(1)} ${(y + 6).toFixed(1)} ${(x + dx * 0.5).toFixed(1)} ${(y + dy * 0.5).toFixed(1)}" stroke="${color}" stroke-width="${width.toFixed(1)}" stroke-opacity="0.46"/>`;
  }).join("");

  // Golden running-stitch dashes tracing the inner quilt border.
  const stitches = Array.from({ length: 64 }, (_, i) => {
    const turn = ((i + 0.5) / 64) * TAU;
    const inset = 22 + 12 * chance(i, 111);
    const [x, y] = at(turn, inset);
    const [px, py] = at(turn - 0.015, inset);
    const [qx, qy] = at(turn + 0.015, inset);
    const ang = Math.atan2(qy - py, qx - px);
    const long = 22 + 16 * chance(i, 112);
    const [dx, dy] = [Math.cos(ang) * long, Math.sin(ang) * long];
    const color = GOLD[i % GOLD.length]!;
    return `<path d="M${(x - dx * 0.5).toFixed(1)} ${(y - dy * 0.5).toFixed(1)}L${(x + dx * 0.5).toFixed(1)} ${(y + dy * 0.5).toFixed(1)}" stroke="${color}" stroke-width="${(2.6 + 1.8 * chance(i, 113)).toFixed(1)}" stroke-opacity="0.62"/>`;
  }).join("");

  // Four subtle 4-point star-knots tucked into the outer corners.
  const corners = [0.25, 0.75, 1.25, 1.75].map((q) => {
    const [x, y] = at(q * Math.PI, 36);
    const big = 14;
    const w = 2.2;
    return `<path d="M${x.toFixed(1)} ${(y - big).toFixed(1)}L${(x + w).toFixed(1)} ${(y - w).toFixed(1)}L${(x + big).toFixed(1)} ${y.toFixed(1)}L${(x + w).toFixed(1)} ${(y + w).toFixed(1)}L${x.toFixed(1)} ${(y + big).toFixed(1)}L${(x - w).toFixed(1)} ${(y + w).toFixed(1)}L${(x - big).toFixed(1)} ${y.toFixed(1)}L${(x - w).toFixed(1)} ${(y - w).toFixed(1)}Z" fill="#ffe6a0" fill-opacity="0.72" stroke="none"/>`;
  }).join("");

  return `<svg viewBox="0 0 1600 900" preserveAspectRatio="none" style="position:absolute;inset:0;width:100%;height:100%" fill="none" stroke-linecap="round">${indigoStrokes}${stitches}${corners}</svg>`;
}

export function createBlanketFrame(root: HTMLElement): BlanketFrame {
  const doc = root.ownerDocument ?? document;
  const layer = doc.createElement("div");
  layer.dataset.part = "blanket";
  // Center remains 100% transparent (#0000 through 62%) so aiming stays unobstructed.
  layer.style.cssText =
    "position:fixed;inset:0;pointer-events:none;opacity:0;visibility:hidden;" +
    "background:radial-gradient(ellipse at center,#0000 62%,#1b226038 84%,#d99c3c5c 100%)";
  layer.innerHTML = buildOverlaySvg();
  root.prepend(layer);
  let was = -1;
  return {
    show(much) {
      const clamped = Number.isFinite(much) ? Math.max(0, Math.min(1, much)) : 0;
      if (clamped === was) return;
      was = clamped;
      layer.style.visibility = clamped > 0 ? "visible" : "hidden";
      layer.style.opacity = clamped.toFixed(3);
    },
    dispose: () => layer.remove(),
  };
}
