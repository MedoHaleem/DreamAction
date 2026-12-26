import { UPGRADES } from "../../../src/arena/upgrades";
import type { WeaponName } from "../../../src/arena/weapons";
import { type Air, any, createAir, createPrints, createSheet, flame, type Gallery, halo, type Pen, restless, ring, smoke, sparks, TAU } from "./glass";
import { arrives, createRack, follow, type Held } from "./rounds";

/**
 * What is left in the weapon, as the rounds themselves: every weapon has its own, and its own way to fire one.
 *
 * Lamplighter: lantern cartridges whose panes burst. Crescent: shells that throw their moon. Telescope: one long star-lens
 * round that lets its star go as a ray. Nightlight: bulbs on a wire that pop into falling stars. Favorite Toy: clockwork
 * bombs that wind up, leap and burst into gears. Mirror: prism shards that break in their claws.
 */

export interface Ammo {
  show(held: Held, dt: number): void;
}

/** One round's place: the middle of its foot, or of its cap for a bulb, how high it is, and how it leans. */
interface Slot {
  x: number;
  y: number;
  high: number;
  lean: number;
}
interface Stage {
  pen: Pen;
  air: Air;
  clock: number;
  gallery: Gallery;
  print: ReturnType<typeof createPrints>;
}
interface Kind {
  slots(most: number): Slot[];
  /** Where it shines, from the foot's middle, in heights: up is negative. And how far, and in which colour. */
  glow: { x: number; y: number; r: number; color: string };
  /** What lives in a whole one, drawn over it, the pen standing on its foot. */
  idle?(on: Stage, high: number, i: number): void;
  /** Pieces that leave when it is fired. (x, y) is where it shines. */
  fire(on: Stage, x: number, y: number, slot: Slot): void;
  /** How the fired one moves, `t` seconds after: shifted, turned and stretched. The whole one shows for `keeps` seconds more. */
  kick?(t: number, i: number): { x?: number; y?: number; turn?: number; tall?: number };
  keeps?: number;
  /** Draws the whole one otherwise than as it was painted. */
  draw?(on: Stage, print: HTMLCanvasElement, w: number, h: number, i: number, fired: number | null): void;
}

/** `EDGE` is what the sheet has beyond the rounds, up to the edge of the window. */
const [WIDE, HIGH, FOOT, EDGE] = [392, 270, 246, 28] as const;
const FIRE = ["#fff3c4", "#ffd75e", "#ff9a2e"] as const;
const row = (most: number, step: number, high: number, lean = 0): Slot[] =>
  Array.from({ length: most }, (_, i) => ({ x: WIDE - EDGE - step / 2 - (most - 1 - i) * step, y: FOOT, high, lean: lean * (i - (most - 1) / 2) }));
/** A spring that has been struck: 1 at first, then to and fro, then still. */
const spring = (t: number, fast: number, soft: number): number => Math.exp(-t * soft) * Math.cos(t * fast);

/** The bulbs hang on wires, `ROW` on each. */
const ROW = 12;
const sag = (k: number): number => 4 * k * (1 - k) * 7;
const wires = (most: number): { step: number; high: number; rise: number; rows: number } => ({ step: 22, high: most > 24 ? 25 : 29, rise: most > 24 ? 31 : 38, rows: Math.ceil(most / ROW) });
const swing = (clock: number, line: number): number => Math.sin(clock * 1.4 + line * 1.9) * 1.6;

const KINDS: Readonly<Record<WeaponName, Kind>> = {
  lamplighter: {
    // With two of them, a rank for each.
    slots: (most) => (most > 6 ? [...row(most / 2, 34, 54).map((slot) => ({ ...slot, y: slot.y - 57 })), ...row(most / 2, 34, 54)] : row(most, 40, 74)),
    glow: { x: 0, y: -0.61, r: 0.42, color: "#ff9a2e" },
    fire({ air, print, clock }, x, y, { high }) {
      const tongue = print("flame-1", 60);
      air.add({ x, y: y + high * 0.12, lasts: 0.42, draw: (pen, k) => {
        pen.globalAlpha = 1 - k ** 3;
        flame(pen, tongue, 0, 0, high * (0.5 + 1.15 * Math.sin(Math.min(1, k * 1.5) * Math.PI * 0.5)) * (1 - k * 0.4), clock + k * 0.8, x);
      } });
      air.add({ x, y, lasts: 0.22, draw: (pen, k) => halo(pen, 0, 0, high * (0.7 + k * 0.6), "#ffd75e", 1 - k) });
      sparks(air, x, y, 14, 190, FIRE, { up: 90 });
      // The panes.
      for (let n = 0; n < 6; n++) splinter(air, x + any(-6, 6), y + any(-6, 6), any(4, 8), n % 2 ? "#ffb347" : "#ffe3a0", 150);
      smoke(air, x, y - 4, { wait: 0.22, size: 1.3 });
    },
    // The casing leaps, turns over once and drops back into its place.
    kick(t) {
      const k = Math.min(1, t / 0.46);
      return { y: -Math.sin(k * Math.PI) * 26 + (k === 1 ? spring(t - 0.46, 40, 14) * 2 : 0), turn: k * TAU };
    },
  },

  crescent: {
    slots: (most) => (most > 2 ? row(most, 50, 88, 0.03) : row(most, 62, 100, 0.06)),
    glow: { x: -0.01, y: -0.86, r: 0.34, color: "#ffc23c" },
    idle({ pen, clock }, high, i) {
      twinkle(pen, -high * 0.13, -high * 0.93, high * 0.1 * Math.max(0, restless(clock * 0.5, i)), clock);
    },
    fire({ air }, x, y) {
      // The moon opens into a blade and flies up.
      for (const [wait, color, wide] of [[0, "#ffe9b0", 1], [0.045, "#ffb52e", 1.25], [0.09, "#6f8cff", 1.5]] as const) {
        air.add({ x, y, vy: -330, drag: 0.09, wait, lasts: 0.42, draw(pen, k) {
          const r = (14 + 62 * (1 - (1 - k) ** 3)) * wide;
          pen.globalCompositeOperation = "lighter";
          pen.globalAlpha = (1 - k) ** 1.4;
          pen.fillStyle = color;
          pen.beginPath();
          pen.arc(0, r * 0.55, r, -Math.PI * 0.92, -Math.PI * 0.08);
          pen.arc(0, r * 0.55 + r * 0.32, r * 1.02, -Math.PI * 0.13, -Math.PI * 0.87, true);
          pen.fill();
        } });
      }
      sparks(air, x, y, 22, 240, ["#fff6dc", "#ffd75e", "#a8bcff"], { up: 130, size: 1.2 });
      for (const side of [-7, 7]) smoke(air, x + side, y + 16, { wait: 0.1, size: 2, lasts: 1.7 });
    },
    kick: (t) => ({ y: 12 * spring(t, 26, 9), tall: 1 - 0.16 * spring(t, 26, 9), turn: 0.09 * spring(t, 19, 7) }),
  },

  telescope: {
    // It lies on its side and looks at the crosshair.
    slots: () => [{ x: WIDE - EDGE - 2, y: FOOT - 34, high: 236, lean: -Math.PI / 2 }],
    glow: { x: -0.01, y: -0.925, r: 0.2, color: "#8ee6ff" },
    idle({ pen, clock }, high) {
      twinkle(pen, -high * 0.005, -high * 0.925, high * (0.11 + 0.035 * restless(clock * 0.7, 2)), clock * 0.5, "#c8f4ff");
    },
    fire({ air }, x, y) {
      air.add({ x, y, lasts: 0.6, draw(pen, k) {
        // The ray, which thins out from both sides.
        pen.globalCompositeOperation = "lighter";
        for (const [thick, color, strong] of [[34, "#2f7fd0", 0.35], [15, "#8ee6ff", 0.7], [5, "#ffffff", 1]] as const) {
          const high = thick * (1 - k) ** 2.2;
          const ray = pen.createLinearGradient(0, 0, -x, 0);
          ray.addColorStop(0, color);
          ray.addColorStop(1, `${color}00`);
          pen.globalAlpha = strong * (1 - k);
          pen.fillStyle = ray;
          pen.beginPath();
          pen.moveTo(4, -high / 2);
          pen.lineTo(-x, -high * 0.16);
          pen.lineTo(-x, high * 0.16);
          pen.lineTo(4, high / 2);
          pen.fill();
        }
        halo(pen, 0, 0, 70 * (1 - k * 0.5), "#8ee6ff", 1 - k);
      } });
      for (let n = 0; n < 4; n++) ring(air, x - n * 22, y, 5, 40 - n * 6, "#8ee6ff", { wait: n * 0.045, lasts: 0.5, thick: 3.4 });
      sparks(air, x, y, 24, 260, ["#ffffff", "#8ee6ff", "#ffe27a"], { weight: 40, size: 1.1, lasts: 0.8 });
      constellation(air, x, y);
      smoke(air, x, y, { wait: 0.35, size: 1.6, lasts: 1.6 });
    },
    kick: (t) => ({ x: 15 * spring(t, 15, 6), turn: 0.05 * spring(t, 22, 7) }),
  },

  nightlight: {
    slots(most) {
      const { step, high, rise, rows } = wires(most);
      return Array.from({ length: most }, (_, i) => {
        const [line, n] = [Math.floor(i / ROW), i % ROW];
        return { x: WIDE - EDGE - step / 2 - (ROW - 1 - n) * step, y: FOOT - high - 7 - (rows - 1 - line) * rise + sag((n + 0.5) / ROW), high, lean: 0 };
      });
    },
    glow: { x: 0, y: 0.64, r: 0.72, color: "#ffab3d" },
    fire({ air }, x, y) {
      // It leaves as a falling star, the wrong way up.
      const [vx, vy] = [any(-150, -60), any(-330, -240)];
      air.add({ x, y, vx, vy, weight: 160, lasts: 0.55, draw(pen, k) {
        pen.rotate(Math.atan2(this.vy ?? 0, this.vx ?? 0));
        pen.globalCompositeOperation = "lighter";
        pen.globalAlpha = 1 - k * k;
        const tail = pen.createLinearGradient(3, 0, -34, 0);
        tail.addColorStop(0, "#fff6dc");
        tail.addColorStop(0.3, "#ffb347");
        tail.addColorStop(1, "#ff7a2e00");
        pen.fillStyle = tail;
        pen.beginPath();
        pen.moveTo(3, 0);
        pen.quadraticCurveTo(0, -3.4, -34 * Math.min(1, k * 6), 0);
        pen.quadraticCurveTo(0, 3.4, 3, 0);
        pen.fill();
        halo(pen, 0, 0, 9, "#fff3c4", 0.9 * (1 - k));
      } });
      air.add({ x, y, lasts: 0.16, draw: (pen, k) => halo(pen, 0, 0, 22, "#fff3c4", 1 - k) });
      for (let n = 0; n < 3; n++) splinter(air, x, y, any(2, 4), "#ffd9a0", 90);
    },
    kick: (t, i) => ({ turn: 0.7 * spring(t, 17, 4.5) * (i % 2 ? 1 : -1) }),
  },

  toy: {
    slots: (most) => row(most, 64, 84),
    glow: { x: 0, y: -0.33, r: 0.4, color: "#ff8c2e" },
    keeps: 0.17,
    draw({ pen, clock }, print, w, h, i, fired) {
      // Its key turns, step by step like clockwork, and races when it is fired. Fired, it ducks and leaps.
      const steps = clock * 1.6 + i * 0.37;
      const a = fired === null ? (Math.floor(steps) + Math.min(1, (steps % 1) * 4)) * (Math.PI / 4) : fired * 90;
      const [key, at] = [0.2, 0.48];
      if (fired !== null) {
        const k = fired / 0.17;
        const duck = k < 0.45 ? -Math.sin((k / 0.45) * Math.PI) * 0.22 : 0.16 * Math.sin(((k - 0.45) / 0.55) * Math.PI);
        if (k > 0.45) pen.translate(0, -30 * ((k - 0.45) / 0.55));
        pen.scale(1 - duck * 0.6, 1 + duck);
      }
      const cut = Math.round(print.height * key);
      pen.drawImage(print, 0, cut, print.width, print.height - cut, -w / 2, -h * (1 - key), w, h * (1 - key));
      const thin = Math.max(0.16, Math.abs(Math.cos(a)));
      pen.drawImage(print, 0, 0, print.width, cut, -w / 2 + w * at * (1 - thin), -h, w * thin, h * key + 0.5);
    },
    fire({ air }, x, y0) {
      const [wait, y] = [0.17, y0 - 30];
      air.add({ x, y, wait, lasts: 0.3, draw: (pen, k) => {
        halo(pen, 0, 0, 60 + k * 30, "#ff8c2e", 1 - k);
        halo(pen, 0, 0, 34, "#fff3c4", (1 - k) ** 2);
        burstStar(pen, 16 + 40 * (1 - (1 - k) ** 3), k);
      } });
      ring(air, x, y, 8, 66, "#ffd75e", { wait, thick: 6, lasts: 0.45 });
      for (let n = 0; n < 7; n++) gear(air, x, y, wait);
      air.add({ x, y, wait, lasts: 0, draw: () => {}, start() {
        sparks(air, x, y, 20, 250, FIRE, { up: 70, size: 1.3, lasts: 0.8 });
        for (const side of [-12, 3, 14]) smoke(air, x + side, y + 14, { size: 2, wait: 0.1 + side * 0.006, lasts: 1.7 });
      } });
    },
    kick(t) {
      const since = t - 0.17;
      const k = Math.min(1, since / 0.16);
      return { y: -30 * (1 - k * k), turn: 0.16 * spring(since, 24, 6), tall: k === 1 ? 1 - 0.2 * spring(since - 0.16, 30, 8) : 1.05 };
    },
  },

  mirror: {
    slots: (most) => row(most, 48, 92, 0.05),
    glow: { x: 0.02, y: -0.62, r: 0.38, color: "#b67cff" },
    idle({ pen, clock }, high, i) {
      // A glint wanders over the glass.
      const k = (clock * 0.35 + i * 0.23) % 1;
      twinkle(pen, high * (-0.09 + 0.18 * k), high * (-0.42 - 0.42 * k), high * 0.17 * Math.sin(k * Math.PI) ** 3, clock, "#f0dcff");
    },
    fire({ air, print }, x, y, { x: footX, y: footY, high, lean }) {
      const glass = print("mirror-live", high);
      const [w, h] = [(high * glass.width) / glass.height, high];
      // The very picture breaks: every splinter keeps its piece of the sky.
      const middle = [0.47 * w, 0.36 * h] as const;
      const rim = [[0.47, 0], [0.75, 0.24], [0.93, 0.47], [0.72, 0.68], [0.47, 0.72], [0.22, 0.68], [0.03, 0.47], [0.2, 0.24]].map(([a, b]) => [a! * w, b! * h] as const);
      rim.forEach((one, n) => {
        const next = rim[(n + 1) % rim.length]!;
        const [cx, cy] = [(one[0] + next[0] + middle[0]) / 3, (one[1] + next[1] + middle[1]) / 3];
        const [ox, oy] = [cx - w / 2, cy - h];
        const a = Math.atan2(cy - middle[1], cx - middle[0]) + lean;
        const v = any(110, 230);
        air.add({
          x: footX + ox * Math.cos(lean) - oy * Math.sin(lean), y: footY + ox * Math.sin(lean) + oy * Math.cos(lean),
          vx: Math.cos(a) * v, vy: Math.sin(a) * v - 60, weight: 330, drag: 0.35, turn: lean, spin: any(-9, 9), lasts: any(0.7, 1),
          draw(pen, k, t) {
            pen.globalAlpha = 1 - k ** 3;
            // It turns over in the air.
            pen.scale(Math.cos(t * 7), 1);
            pen.beginPath();
            for (const [px, py] of [one, next, middle]) pen.lineTo(px - cx, py - cy);
            pen.closePath();
            pen.save();
            pen.clip();
            pen.drawImage(glass, -cx, -cy, w, h);
            pen.restore();
            pen.strokeStyle = "#f0dcff";
            pen.lineWidth = 0.8;
            pen.stroke();
          },
        });
      });
      // The light goes through as through a prism.
      ["#ff6a8a", "#ffb347", "#ffe27a", "#7dffb8", "#7ce8ff", "#b67cff"].forEach((color, n) => {
        const a = -Math.PI / 2 - 0.5 + n * 0.17;
        air.add({ x, y, turn: a, lasts: 0.45, wait: n * 0.012, draw(pen, k) {
          const [from, to] = [120 * k * k, 150 * (1 - (1 - k) ** 3)];
          pen.globalCompositeOperation = "lighter";
          pen.globalAlpha = 1 - k;
          pen.strokeStyle = color;
          pen.lineCap = "round";
          pen.lineWidth = 5 * (1 - k) + 0.5;
          pen.beginPath();
          pen.moveTo(from, 0);
          pen.lineTo(to, 0);
          pen.stroke();
        } });
      });
      air.add({ x, y, lasts: 0.25, draw: (pen, k) => halo(pen, 0, 0, 46, "#e6c8ff", 1 - k) });
      sparks(air, x, y, 10, 170, ["#ffffff", "#d5a6ff", "#7ce8ff"], { size: 0.9 });
    },
    kick: (t) => ({ turn: 0.12 * spring(t, 30, 9) }),
  },
};

// ---------- Pieces ----------

function twinkle(pen: Pen, x: number, y: number, r: number, turn: number, color = "#fff6dc"): void {
  if (r < 0.6) return;
  halo(pen, x, y, r * 1.1, color, 0.6);
  pen.save();
  pen.translate(x, y);
  pen.rotate(Math.sin(turn) * 0.25);
  pen.globalCompositeOperation = "lighter";
  pen.fillStyle = color;
  pen.beginPath();
  for (let i = 0; i < 8; i++) pen.lineTo(Math.cos((i / 8) * TAU) * (i % 2 ? r * 0.13 : r), Math.sin((i / 8) * TAU) * (i % 2 ? r * 0.13 : r));
  pen.fill();
  pen.restore();
}
function splinter(air: Air, x: number, y: number, size: number, color: string, fast: number): void {
  const a = any(0, TAU);
  const [b, c] = [any(0.4, 1), any(0.3, 0.9)];
  air.add({ x, y, vx: Math.cos(a) * fast * any(0.4, 1), vy: Math.sin(a) * fast * any(0.4, 1) - fast * 0.6, weight: 480, spin: any(-14, 14), lasts: any(0.45, 0.75), draw(pen, k) {
    pen.globalAlpha = 0.95 * (1 - k ** 3);
    pen.fillStyle = color;
    pen.beginPath();
    pen.moveTo(-size / 2, 0);
    pen.lineTo(size * b * 0.6, -size * c * 0.5);
    pen.lineTo(size * 0.3, size * 0.5);
    pen.fill();
  } });
}
function gear(air: Air, x: number, y: number, wait: number): void {
  const [r, teeth, a, v] = [any(3.5, 7.5), Math.round(any(6, 9)), any(-Math.PI * 0.95, -Math.PI * 0.05), any(130, 270)];
  const color = Math.random() < 0.65 ? "#e0a83a" : "#5f7fd6";
  air.add({ x, y, wait, vx: Math.cos(a) * v, vy: Math.sin(a) * v, weight: 520, drag: 0.6, spin: any(-12, 12), lasts: any(0.8, 1.15), draw(pen, k) {
    pen.globalAlpha = 1 - k ** 4;
    pen.fillStyle = color;
    pen.strokeStyle = "#101a4a";
    pen.lineWidth = 1.2;
    pen.beginPath();
    for (let i = 0; i < teeth * 4; i++) {
      const far = i % 4 < 2 ? r : r * 0.72;
      pen.lineTo(Math.cos((i / teeth / 4) * TAU) * far, Math.sin((i / teeth / 4) * TAU) * far);
    }
    pen.closePath();
    pen.moveTo(r * 0.3, 0);
    pen.arc(0, 0, r * 0.3, 0, TAU, true);
    pen.fill();
    pen.stroke();
  } });
}
function burstStar(pen: Pen, r: number, k: number): void {
  pen.globalCompositeOperation = "lighter";
  pen.globalAlpha = (1 - k) * 0.8;
  pen.fillStyle = "#ffb347";
  pen.rotate(k * 0.7 - Math.PI / 2);
  pen.beginPath();
  for (let i = 0; i < 10; i++) pen.lineTo(Math.cos((i / 10) * TAU) * (i % 2 ? r * 0.42 : r), Math.sin((i / 10) * TAU) * (i % 2 ? r * 0.42 : r));
  pen.fill();
}
/** Stars that light up one after another over the round, and the lines between them. */
function constellation(air: Air, x: number, y: number): void {
  const stars = Array.from({ length: 7 }, (_, i) => [i * 34 - 30 + any(-7, 7), -34 - any(0, 62)] as const);
  air.add({ x, y, vy: -9, wait: 0.05, lasts: 1.25, draw(pen, k) {
    pen.globalCompositeOperation = "lighter";
    const far = Math.min(stars.length - 1, k * 14);
    pen.globalAlpha = Math.min(1, (1 - k) * 1.6);
    pen.strokeStyle = "#8ee6ff";
    pen.lineWidth = 1.4;
    pen.beginPath();
    stars.forEach(([sx, sy], i) => {
      if (i <= far) pen.lineTo(sx, sy);
      else if (i - far < 1) {
        const [px, py] = stars[i - 1]!;
        pen.lineTo(px + (sx - px) * (far - i + 1), py + (sy - py) * (far - i + 1));
      }
    });
    pen.stroke();
    const strong = pen.globalAlpha;
    stars.forEach(([sx, sy], i) => {
      pen.globalAlpha = strong;
      if (i <= far) twinkle(pen, sx, sy, 7 + 5 * Math.exp((i - far) * 0.8), i, "#c8f4ff");
    });
  } });
}

// ---------- The rack ----------

export function createAmmo(host: HTMLElement, gallery: Gallery): Ammo {
  const sheet = createSheet(host, WIDE, HIGH, `right:${-EDGE}px;bottom:${FOOT - HIGH}px;z-index:2;`);
  const { pen, dense } = sheet;
  const air = createAir();
  const on: Stage = { pen, air, clock: 0, gallery, print: createPrints(gallery, dense) };
  const rack = createRack();
  let slots: Slot[] = [];
  /** How much the wires shake. */
  let shaken = 0;

  const hang = (most: number): void => {
    const { step, rows, rise, high } = wires(most);
    for (let line = 0; line < rows; line++) {
      const y = FOOT - high - 7 - (rows - 1 - line) * rise;
      const [from, to] = [WIDE - EDGE - ROW * step, WIDE - EDGE];
      const wave = swing(on.clock, line) + Math.sin(on.clock * 34 + line) * shaken * 2;
      for (const [color, thick] of [["#0c1436", 3.4], ["#c99a3a", 1.4]] as const) {
        pen.strokeStyle = color;
        pen.lineWidth = thick;
        pen.lineCap = "round";
        pen.beginPath();
        for (let i = 0; i <= 24; i++) pen.lineTo(from + ((to - from) * i) / 24, y + sag(i / 24) + wave * Math.sin((i / 24) * Math.PI));
        pen.stroke();
      }
    }
  };

  const round = (i: number, held: Held): void => {
    const kind = KINDS[held.weapon];
    const slot = slots[i]!;
    const { full, since } = rack.rounds[i]!;
    const hangs = held.weapon === "nightlight";
    const { high } = slot;
    // A weapon that comes up brings its rounds in, one after the other.
    const up = Math.max(0, Math.min(1, (rack.up - (i / slots.length) * 0.16) / 0.18));
    if (up === 0) return;
    const line = hangs ? Math.floor(i / ROW) : 0;
    const wave = hangs ? (swing(on.clock, line) + Math.sin(on.clock * 34 + line) * shaken * 2) * Math.sin((((i % ROW) + 0.5) / ROW) * Math.PI) : 0;

    const put = (state: "live" | "spent", strong: number, move: { x?: number; y?: number; turn?: number; tall?: number } = {}, fired: number | null = null): void => {
      const print = on.print(`${held.weapon}-${state}`, high);
      const [w, h] = [print.width / dense, high];
      pen.save();
      pen.globalAlpha = strong * up;
      pen.translate(slot.x + (move.x ?? 0), slot.y + (move.y ?? 0) + wave + (1 - up) * 26);
      pen.rotate(slot.lean + (hangs ? Math.sin(on.clock * 1.7 + i * 0.9) * 0.07 : 0));
      if (move.turn) {
        // It turns around its middle, and a bulb around its cap.
        const mid = hangs ? 0 : -h / 2;
        pen.translate(0, mid);
        pen.rotate(move.turn);
        pen.translate(0, -mid);
      }
      if (move.tall) pen.scale(2 - move.tall, move.tall);
      if (state === "live") {
        const { x, y, r, color } = kind.glow;
        const flicker = restless(on.clock, i * 1.7);
        if (held.upgraded) halo(pen, x * h, hangs ? h * 0.55 : -h * 0.5, h * 0.78, UPGRADES[held.weapon].accent, strong * up * (0.42 + 0.08 * flicker));
        if (kind.draw) kind.draw(on, print, w, h, i, fired);
        else pen.drawImage(print, -w / 2, hangs ? 0 : -h, w, h);
        halo(pen, x * h, y * h, r * h * (1 + flicker * 0.06), color, strong * up * (0.42 + flicker * 0.1));
        // Just loaded: a flash runs through it.
        if (full && since < 0.35) halo(pen, 0, hangs ? h / 2 : -h / 2, h * 0.62, "#fff3c4", (1 - since / 0.35) * 0.85);
        if (strong === 1) kind.idle?.(on, h, i);
      } else pen.drawImage(print, -w / 2, hangs ? 0 : -h, w, h);
      pen.restore();
    };

    if (full) {
      const k = Math.min(1, since / 0.3);
      put("live", 1, k < 1 ? { y: -7 * Math.sin(k * Math.PI) } : {});
      return;
    }
    if (kind.keeps && since < kind.keeps) return put("live", 1, {}, since);
    const come = arrives(i, held);
    if (come < 1) put("spent", (since < 0.5 ? 1 : 0.82) * (1 - come), since < 2.5 ? kind.kick?.(since, i) : {});
    // Not ready yet, and so not at its brightest.
    if (come > 0) put("live", 0.72 * come, { y: (hangs ? -1 : 1) * 34 * (1 - come) ** 2, turn: (1 - come) * 0.5 });
  };

  return {
    show(held, dt) {
      on.clock += dt;
      shaken *= 0.02 ** dt;
      const before = rack.rounds.length;
      const { fired, loaded } = follow(rack, held, dt);
      const kind = KINDS[held.weapon];
      if (rack.up === 0 || before !== rack.rounds.length) {
        slots = kind.slots(held.most);
        air.clear();
      }
      for (const i of fired) {
        const slot = slots[i]!;
        const [gx, gy] = [kind.glow.x * slot.high, kind.glow.y * slot.high];
        const [c, s] = [Math.cos(slot.lean), Math.sin(slot.lean)];
        kind.fire(on, slot.x + gx * c - gy * s, slot.y + gx * s + gy * c, slot);
        shaken = 1;
      }
      if (loaded.length && held.weapon !== "nightlight") for (const i of loaded) sparks(air, slots[i]!.x, slots[i]!.y - 4, 3, 60, FIRE, { up: 40, size: 0.9, lasts: 0.4 });
      sheet.clear();
      if (held.weapon === "nightlight") hang(held.most);
      for (let i = 0; i < slots.length; i++) round(i, held);
      air.show(pen, dt);
      Object.assign(host.dataset, { rounds: held.weapon, shots: String(held.shots), most: String(held.most) });
      host.toggleAttribute("data-upgraded", held.upgraded);
      host.toggleAttribute("data-loading", held.loading !== null);
    },
  };
}
