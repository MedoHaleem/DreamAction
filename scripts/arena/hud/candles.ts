import type { FirstSpell, Spell } from "../../../src/arena/cards";
import { type Air, any, type ArtName, createAir, createPrints, createSheet, flame, type Gallery, halo, type Pen, restless, ring, smoke, sparks, TAU } from "./glass";
import sizes from "./art/art.json";
import { burn, createWicks } from "./wicks";

/**
 * Lucidity as three candles. Shots fill the next one with light from the foot up, and full, it catches fire.
 * A card blows out what it costs: each flame leaves its wick, flies into the card, and the wick smokes on.
 */

export interface Candles {
  /** Before the picture in which the light is spent: the card that takes it. */
  cast(spell: Spell): void;
  /** A card that could not be played: the wicks spit. */
  sputter(): void;
  /** `yaw` is where he looks: the flames lean when he turns. */
  show(lucidity: number, yaw: number, dt: number): void;
}

/** The colour that a flame takes on its way into a card. */
const COLORS: Readonly<Record<Spell, string>> = { sight: "#ffe27a", embrace: "#ff9fd8", angel: "#7ce8ff", stand: "#ffc23c", blanket: "#8fb8ff", collapse: "#b67cff", walker: "#ffd98a", thread: "#ffc861", lamp: "#ffb84d", moon: "#e8ecff", catcher: "#8fe3df", sheep: "#fff1d0", minutes: "#f3c969", cranes: "#fff0c4", wish: "#fff6d8", kite: "#7fe0dc", milk: "#ffe9bf", musicbox: "#ffc2b0" };
const FIRE = ["#fff3c4", "#ffd75e", "#ff9a2e"] as const;
/** Where each stands from the middle, how high it is with its holder, and which flame it has. */
const STAND: readonly { art: "candle-0" | "candle-1" | "candle-2"; at: number; high: number; flame: ArtName }[] = [
  { art: "candle-0", at: -58, high: 64, flame: "flame-0" },
  { art: "candle-1", at: 0, high: 79, flame: "flame-1" },
  { art: "candle-2", at: 58, high: 58, flame: "flame-2" },
];
/** The sheet reaches over the cards, so that a flame can fly into them. */
const [WIDE, HIGH, BASE] = [560, 310, 178] as const;
const FLAME = 36;
/** Seconds between one candle and the next going out, and how long its flame flies. */
const [NEXT, FLIGHT] = [0.09, 0.34] as const;

export function createCandles(host: HTMLElement, cards: Readonly<Record<FirstSpell, HTMLElement> & Partial<Record<Spell, HTMLElement>>>, gallery: Gallery): Candles {
  const sheet = createSheet(host, WIDE, HIGH, `left:50%;margin-left:${-WIDE / 2}px;bottom:${BASE - HIGH}px;z-index:2;`);
  const { pen, dense } = sheet;
  const print = createPrints(gallery, dense);
  const air: Air = createAir();
  const wicks = createWicks(STAND.length);
  let [clock, gust, facing, nudge] = [0, 0, null as number | null, 0];
  let spends: Spell | null = null;
  let first = true;

  const middle = (i: number): number => WIDE / 2 + STAND[i]!.at;
  const top = (i: number): number => BASE - STAND[i]!.high + 3;

  /** A flame off its wick, on its way into the card, with a tail of sparks. */
  const fly = (i: number, spell: Spell, wait: number): void => {
    const [from, card] = [pen.canvas.getBoundingClientRect(), cards[spell]?.getBoundingClientRect()];
    if (!card) return;
    const scale = from.width / WIDE || 1;
    const [x0, y0] = [middle(i), top(i) - 10];
    const [x1, y1] = [(card.left + card.width / 2 - from.left) / scale, (card.top + card.height * 0.45 - from.top) / scale];
    const [bx, by] = [(x0 + x1) / 2 + any(-20, 20), Math.min(y0, y1) - any(24, 44)];
    const color = COLORS[spell];
    let shed = 0;
    air.add({
      x: 0, y: 0, wait, lasts: FLIGHT,
      draw(ink, k, t) {
        const go = k * k * (3 - 2 * k);
        const at = (a: number, b: number, c: number): number => (1 - go) ** 2 * a + 2 * (1 - go) * go * b + go * go * c;
        const [x, y] = [at(x0, bx, x1), at(y0, by, y1)];
        halo(ink, x, y, 26, color, 0.9);
        halo(ink, x, y, 11, "#fff6dc", 1);
        const [dx, dy] = [(1 - go) * (bx - x0) + go * (x1 - bx), (1 - go) * (by - y0) + go * (y1 - by)];
        ink.save();
        ink.translate(x, y);
        // Its tip trails behind.
        ink.rotate(Math.atan2(-dx, dy));
        flame(ink, print(STAND[i]!.flame, FLAME), 0, 11, 30 * (1 - go * 0.35), clock * 1.6, i);
        ink.restore();
        while (shed < t * 60) {
          shed++;
          sparks(air, x, y, 1, 34, [color, "#fff6dc"], { weight: 60, size: 0.9, lasts: 0.45 });
        }
      },
    });
    ring(air, x1, y1, 6, 52, color, { wait: wait + FLIGHT, lasts: 0.5, thick: 5 });
    air.add({ x: x1, y: y1, wait: wait + FLIGHT, lasts: 0.4, draw: (ink, k) => halo(ink, 0, 0, 34 + k * 40, color, (1 - k) * 0.95) });
  };
  const light = (i: number, wait: number): void => {
    const [x, y] = [middle(i), top(i) - 5];
    sparks(air, x, y, 16, 120, FIRE, { up: 40, weight: 190, size: 1.15, lasts: 0.7 });
    ring(air, x, y - 5, 4, 38, "#ffd75e", { wait, thick: 4 });
    ring(air, x, y - 5, 2, 24, "#fff6dc", { wait: wait + 0.07, thick: 2 });
  };
  const blowOut = (i: number, order: number): void => {
    const [x, y, wait] = [middle(i), top(i) - 4, order * NEXT];
    if (spends) fly(i, spends, wait);
    smoke(air, x, y, { wait: wait + 0.05, size: 1.25, lasts: 2.4 });
    smoke(air, x, y, { wait: wait + 0.35, size: 0.8, lasts: 1.9 });
  };

  /** The turn in which each one went out. */
  const outs = new Map<number, number>();
  const candle = (i: number): void => {
    const { art, high, flame: fire } = STAND[i]!;
    const { lit, full, since } = wicks[i]!;
    const [x, y] = [middle(i), top(i)];
    const warm = print(art, high);
    const cold = print(art, high, "#1a2668a0");
    const [w, left] = [warm.width / dense, x - (warm.width / dense) * sizes[art].wick];
    const put = (one: HTMLCanvasElement): void => pen.drawImage(one, left, BASE - high, w, high);
    const flicker = restless(clock, i * 3 + 1);
    /** One that goes out keeps its flame until its turn comes. */
    const order = lit ? 0 : outs.get(i) ?? 0;
    const gone = Math.max(0, since - order * NEXT);
    const burns = lit ? Math.min(1, since / 0.12) : since < order * NEXT ? 1 : Math.max(0, 1 - gone / 0.1);

    if (burns > 0) halo(pen, x, y - 13, 58 + flicker * 5, "#ffb347", burns * (0.55 + flicker * 0.08));
    put(cold);
    if (burns > 0) {
      pen.globalAlpha = burns;
      put(warm);
      pen.globalAlpha = 1;
      // The flame shines through the wax under it.
      halo(pen, x, y + 9, 17, "#ff9a2e", burns * (0.42 + flicker * 0.1));
    } else if (full > 0.005) {
      const line = BASE - high * full;
      pen.save();
      pen.beginPath();
      pen.rect(left - 4, line, w + 8, BASE - line);
      pen.clip();
      put(warm);
      pen.restore();
      // The edge of the light, which climbs with every hit.
      halo(pen, x, line, 9 + full * 7 + flicker, "#ffd75e", 0.5 + nudge * 0.5);
      if (Math.random() < 0.05 + nudge * 0.3) sparks(air, x + any(-6, 6), line, 1, 14, FIRE, { up: 16, weight: -12, size: 0.7, lasts: 0.8 });
    }

    // A wick that waits or has just gone out glows.
    const ember = burns > 0 ? 0 : Math.max(full * 0.75, Math.exp(-gone * 1.5)) * (0.8 + flicker * 0.2);
    if (ember > 0.03) {
      halo(pen, x, y - 1, 7, "#ff5a30", ember);
      pen.globalAlpha = ember;
      pen.fillStyle = "#ffd08a";
      pen.beginPath();
      pen.arc(x, y - 2, 1.3, 0, TAU);
      pen.fill();
      pen.globalAlpha = 1;
    }
    if (burns > 0) {
      // It leaps up when it catches, and settles.
      const leap = lit ? 1 + 0.95 * Math.exp(-since * 5) * Math.cos(since * 13) : 1;
      flame(pen, print(fire, FLAME * 1.6), x, y + 2, FLAME * burns * Math.max(0.2, leap), clock, i, gust + (i - 1) * 0.03);
      halo(pen, x, y - 11, 14, "#fff3c4", burns * 0.4);
      drip(pen, x, y + 6, high, clock + i * 2.7);
    }
  };
  return {
    cast: (spell) => void (spends = spell),
    sputter() {
      wicks.forEach(({ lit }, i) => {
        if (lit) return;
        sparks(air, middle(i), top(i) - 3, 5, 60, FIRE, { up: 30, size: 0.9, lasts: 0.35 });
        smoke(air, middle(i), top(i) - 4, { lasts: 0.8, wait: 0.05 });
      });
    },
    show(lucidity, yaw, dt) {
      clock += dt;
      const turned = facing === null ? 0 : Math.atan2(Math.sin(yaw - facing), Math.cos(yaw - facing));
      facing = yaw;
      const wind = dt > 0 ? Math.max(-0.55, Math.min(0.55, (turned / dt) * 0.12)) : 0;
      gust += (wind - gust) * Math.min(1, dt * 9);
      nudge = Math.max(0, nudge - dt * 3);
      const before = wicks.map(({ full }) => full);
      const { lit, out } = burn(wicks, lucidity, dt);
      if (wicks.some(({ full }, i) => full > before[i]! + 1e-4)) nudge = 1;
      // What burns when the page opens has always burnt.
      if (first) for (const wick of wicks) wick.since = 99;
      else {
        lit.forEach((i, order) => light(i, order * 0.08));
        out.forEach((i, order) => {
          outs.set(i, order);
          blowOut(i, order);
        });
      }
      [first, spends] = [false, null];
      sheet.clear();
      for (let i = 0; i < STAND.length; i++) candle(i);
      air.show(pen, dt);
      host.dataset.lit = String(wicks.filter(({ lit: burns }) => burns).length);
    },
  };
}

/** Now and then a bead of molten wax runs down the side. */
function drip(pen: Pen, x: number, y: number, high: number, t: number): void {
  const k = (t % 6.5) / 1.6;
  if (k >= 1) return;
  const far = k * k * high * 0.42;
  pen.globalAlpha = 0.85 * Math.min(1, (1 - k) * 4);
  pen.fillStyle = "#ffe9b8";
  pen.beginPath();
  pen.ellipse(x + 5, y + far, 1.1, 1.9, 0, 0, TAU);
  pen.fill();
  pen.globalAlpha = 1;
}
