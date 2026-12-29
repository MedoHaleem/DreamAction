import sizes from "./art/art.json";

/**
 * What the candles and the ammunition on the glass share: the paintings, a sheet to draw on, a flame that lives,
 * and pieces that fly. `scripts/build-hud-art.mjs` paints them and `scripts/cut-hud-art.py` cuts them out.
 */

export type ArtName = keyof typeof sizes;
export type Pen = CanvasRenderingContext2D;
export const TAU = Math.PI * 2;

const files = import.meta.glob<string>("./art/*.webp", { eager: true, query: "?url", import: "default" });
export interface Art {
  image: HTMLImageElement;
  /** Width over height. */
  wide: number;
}
export type Gallery = Readonly<Record<ArtName, Art>>;
export async function openGallery(): Promise<Gallery> {
  const all = await Promise.all((Object.keys(sizes) as ArtName[]).map(async (name) => {
    const image = new Image();
    image.src = files[`./art/${name}.webp`]!;
    await image.decode();
    return [name, { image, wide: image.naturalWidth / image.naturalHeight }] as const;
  }));
  return Object.fromEntries(all) as Record<ArtName, Art>;
}

/** Copies of the paintings at the size they are shown, because scaling a big one down in every picture is slow and looks rough. */
export function createPrints(gallery: Gallery, dense: number): (name: ArtName, high: number, tint?: string) => HTMLCanvasElement {
  const made = new Map<string, HTMLCanvasElement>();
  return (name, high, tint) => {
    const key = `${name} ${high} ${tint ?? ""}`;
    let print = made.get(key);
    if (!print) {
      const { image, wide } = gallery[name];
      let from: HTMLImageElement | HTMLCanvasElement = image;
      const [w, h] = [Math.max(1, Math.round(high * wide * dense)), Math.max(1, Math.round(high * dense))];
      // By halves: one big step would skip most of the brush strokes.
      for (let tall = image.naturalHeight / 2; tall > h * 1.2; tall /= 2) from = draw(from, Math.round(tall * wide), Math.round(tall));
      print = draw(from, w, h);
      if (tint) {
        const pen = print.getContext("2d")!;
        pen.globalCompositeOperation = "source-atop";
        pen.fillStyle = tint;
        pen.fillRect(0, 0, w, h);
      }
      made.set(key, print);
    }
    return print;
  };
}
function draw(from: CanvasImageSource, w: number, h: number): HTMLCanvasElement {
  const sheet = document.createElement("canvas");
  [sheet.width, sheet.height] = [w, h];
  const pen = sheet.getContext("2d")!;
  pen.imageSmoothingQuality = "high";
  pen.drawImage(from, 0, 0, w, h);
  return sheet;
}

/** A sheet of so many CSS pixels over `host`, which takes no clicks. */
export function createSheet(host: HTMLElement, w: number, h: number, place: string): { pen: Pen; dense: number; clear(): void } {
  const canvas = document.createElement("canvas");
  // Drawn as fine as it is shown, also where the page shows it larger.
  const dense = Math.min(3, Math.max(1, window.devicePixelRatio || 1) * Math.max(1, (host as { currentCSSZoom?: number }).currentCSSZoom ?? 1));
  [canvas.width, canvas.height] = [Math.round(w * dense), Math.round(h * dense)];
  // The pages stretch every canvas over the whole window.
  canvas.style.cssText = `position:absolute;inset:auto;width:${w}px;height:${h}px;pointer-events:none;${place}`;
  host.append(canvas);
  const pen = canvas.getContext("2d")!;
  return {
    pen, dense,
    clear() {
      pen.setTransform(dense, 0, 0, dense, 0, 0);
      pen.globalAlpha = 1;
      pen.globalCompositeOperation = "source-over";
      pen.clearRect(0, 0, w, h);
    },
  };
}

const halos = new Map<string, HTMLCanvasElement>();
/** Light around a point, added to whatever is under it. */
export function halo(pen: Pen, x: number, y: number, r: number, color: string, strong: number): void {
  if (strong <= 0.01 || r <= 0) return;
  let disc = halos.get(color);
  if (!disc) {
    disc = document.createElement("canvas");
    disc.width = disc.height = 64;
    const ink = disc.getContext("2d")!;
    const fade = ink.createRadialGradient(32, 32, 0, 32, 32, 32);
    fade.addColorStop(0, color);
    fade.addColorStop(0.35, `${color}66`);
    fade.addColorStop(1, `${color}00`);
    ink.fillStyle = fade;
    ink.fillRect(0, 0, 64, 64);
    halos.set(color, disc);
  }
  pen.save();
  pen.globalCompositeOperation = "lighter";
  pen.globalAlpha = Math.min(1, strong);
  pen.drawImage(disc, x - r, y - r, r * 2, r * 2);
  pen.restore();
}

/** Two sines that never meet again: a restless number between -1 and 1. */
export const restless = (t: number, seed: number): number => Math.sin(t * 6.1 + seed * 5.3) * 0.6 + Math.sin(t * 14.7 + seed * 11.9) * 0.4;

const SLICES = 18;
/** The painted flame, standing on (x, y): cut in slices that sway more the higher they are. `lean` is in heights of the flame. */
export function flame(pen: Pen, print: HTMLCanvasElement, x: number, y: number, high: number, t: number, seed: number, lean = 0): void {
  if (high < 0.5) return;
  const tall = high * (1 + 0.09 * restless(t, seed + 3));
  const wide = (tall * print.width) / print.height * (1 + 0.06 * restless(t * 1.3, seed + 7));
  const [cut, step] = [print.height / SLICES, tall / SLICES];
  for (let i = 0; i < SLICES; i++) {
    const up = 1 - (i + 0.5) / SLICES;
    const sway = up ** 1.6 * tall * (lean + 0.1 * Math.sin(t * 9 - up * 5 + seed * 4) + 0.05 * Math.sin(t * 21 - up * 9 + seed));
    pen.drawImage(print, 0, i * cut, print.width, cut, x - wide / 2 + sway, y - tall + i * step, wide, step + 0.6);
  }
}

/** Something that flies for a moment. `draw` gets how far its life has gone, 0..1, with the pen at its place and turned. */
export interface Piece {
  x: number;
  y: number;
  vx?: number;
  vy?: number;
  /** Pixels per second per second, downwards. */
  weight?: number;
  /** How much of its speed is left after a second. */
  drag?: number;
  turn?: number;
  spin?: number;
  /** Seconds before it shows. */
  wait?: number;
  lasts: number;
  /** When it begins. */
  start?(): void;
  draw(pen: Pen, k: number, t: number): void;
}
export interface Air {
  add(piece: Piece): void;
  show(pen: Pen, dt: number): void;
  clear(): void;
  readonly count: number;
}
/** More than this at once cannot be told apart, so the oldest go. */
const MOST = 240;
export function createAir(): Air {
  let pieces: (Piece & { t: number })[] = [];
  return {
    add: (piece) => void pieces.push({ ...piece, t: -(piece.wait ?? 0) }),
    clear: () => void (pieces = []),
    get count() {
      return pieces.length;
    },
    show(pen, dt) {
      if (pieces.length > MOST) pieces = pieces.slice(-MOST);
      for (const one of pieces) {
        const waits = one.t <= 0;
        one.t += dt;
        if (one.t < 0) continue;
        if (waits) one.start?.();
        const slows = (one.drag ?? 1) ** dt;
        one.vx = (one.vx ?? 0) * slows;
        one.vy = (one.vy ?? 0) * slows + (one.weight ?? 0) * dt;
        one.x += one.vx * dt;
        one.y += one.vy * dt;
        if (one.t >= one.lasts) continue;
        pen.save();
        pen.translate(one.x, one.y);
        pen.rotate((one.turn ?? 0) + (one.spin ?? 0) * one.t);
        one.draw(pen, one.t / one.lasts, one.t);
        pen.restore();
      }
      pieces = pieces.filter(({ t, lasts }) => t < lasts);
    },
  };
}

export const any = (from: number, to: number): number => from + Math.random() * (to - from);

/** Sparks: short brush strokes of light that point where they fly. */
export function sparks(air: Air, x: number, y: number, count: number, fast: number, colors: readonly string[], { up = 0, weight = 260, size = 1, lasts = 0.6 } = {}): void {
  for (let i = 0; i < count; i++) {
    const [a, v] = [any(0, TAU), fast * any(0.35, 1)];
    const color = colors[i % colors.length]!;
    air.add({
      x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - up, weight, drag: 0.25, lasts: lasts * any(0.6, 1.2),
      draw(pen, k) {
        pen.rotate(Math.atan2(this.vy ?? 0, this.vx ?? 0));
        pen.globalCompositeOperation = "lighter";
        pen.globalAlpha = 1 - k * k;
        pen.fillStyle = color;
        pen.beginPath();
        pen.ellipse(0, 0, size * (3.4 - k * 2), size * (1.1 - k * 0.7), 0, 0, TAU);
        pen.fill();
      },
    });
  }
}
/** A ring that runs outwards. */
export function ring(air: Air, x: number, y: number, from: number, to: number, color: string, { lasts = 0.4, thick = 3, wait = 0 } = {}): void {
  air.add({
    x, y, lasts, wait,
    draw(pen, k) {
      const far = 1 - (1 - k) ** 3;
      pen.globalCompositeOperation = "lighter";
      pen.globalAlpha = 1 - k;
      pen.strokeStyle = color;
      pen.lineWidth = thick * (1 - k) + 0.4;
      pen.beginPath();
      pen.arc(0, 0, from + (to - from) * far, 0, TAU);
      pen.stroke();
    },
  });
}
/** A ribbon of smoke that climbs from (x, y), wanders more the higher it gets, and thins out. */
export function smoke(air: Air, x: number, y: number, { size = 1, wait = 0, lasts = 1.8, color = "#c3cdea" } = {}): void {
  const [seed, hand] = [any(0, TAU), Math.random() < 0.5 ? -1 : 1];
  const STEPS = 22;
  air.add({
    x, y, wait, lasts: lasts * any(0.9, 1.1),
    draw(pen, k, t) {
      const top = size * 58 * (1 - (1 - Math.min(1, k * 1.35)) ** 2);
      // It lets go of the wick towards the end.
      const foot = top * Math.max(0, (k - 0.45) / 0.55) ** 1.5;
      const at = (h: number): number => hand * size * (Math.sin(h * 0.13 / size - t * 3.4 + seed) - Math.sin(seed - t * 3.4)) * (h / size) ** 1.2 * 0.085;
      pen.strokeStyle = color;
      pen.lineCap = "round";
      for (let i = 0; i < STEPS; i++) {
        const [a, b] = [i / STEPS, (i + 1) / STEPS];
        const [h0, h1] = [foot + (top - foot) * a, foot + (top - foot) * b];
        pen.globalAlpha = 0.42 * (1 - k) ** 0.8 * Math.sin(Math.PI * (0.12 + 0.88 * b)) ** 0.7;
        pen.lineWidth = size * (1.1 + 3.6 * b * (0.5 + k));
        pen.beginPath();
        pen.moveTo(at(h0), -h0);
        pen.lineTo(at(h1), -h1);
        pen.stroke();
      }
    },
  });
}
