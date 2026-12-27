import { footing, type Ground, type Wall, type WallBox } from "../../../src/levels/ground";
import { FLOORS, type Made, MOVERS, WALLS } from "../../../src/levels/places/opera-plan";
import { arch, bays, bricks, cornice, DRESS as OLD, type Dresses, fine, frameAt, L, type Look, orb, type Site, tint, washed } from "./opera-kit";
import { curl, spot } from "./opera-ground";

/** Every wall of the rules, dressed by its kind: those of the old house in `opera-kit.ts`, those of its hidden rooms here. */

const { sin, cos, PI, max, min } = Math;
type Drawn = Exclude<Made, "thing" | "silk" | "flat" | "forest" | "veil" | "chamber">;

const STILL: Ground = { floors: FLOORS, walls: [], movers: Object.fromEntries(Object.entries(MOVERS).map(([name, pose]) => [name, { now: pose, was: pose }])), off: new Set() };
/** The height of a floor within a metre or so of one face of a wall, or null where nobody can stand and look at it. */
function seenFrom(wall: WallBox, side: number): number | null {
  const turn = wall.turn ?? 0;
  for (const far of [0.9, 1.8]) for (const along of [0, -0.6, 0.6]) {
    const at = { x: wall.x + cos(turn) * along * wall.hw + sin(turn) * far * side, y: wall.high - 1.5, z: wall.z - sin(turn) * along * wall.hw + cos(turn) * far * side };
    const under = footing(STILL, at, 0.1);
    if (under) return under.y;
  }
  return null;
}


/** Books of music, spine by spine, on one shelf. */
function shelf(site: Site, f: Parameters<Dresses>[1], x0: number, x1: number, y: number, high: number, seed: number): void {
  const looks = [L.wine, L.walnut, L.moss, L.navy, L.oak, L.brass, L.ivory, L.teal];
  const ids = looks.map(() => site.mesh.freshId());
  let x = x0;
  while (x < x1 - 0.12) {
    const w = min(x1 - x, 0.12 + site.next() * 0.26);
    const c = Math.floor(site.next() * looks.length * 0.999);
    // Now and then a gap, and a folio that leans into it.
    if (site.next() > 0.07) {
      const h = high * (0.7 + 0.25 * site.next());
      f.sheet([[x + 0.012, y, 0.2], [x + w - 0.012, y, 0.2], [x + w - 0.012, y + h, 0.2], [x + 0.012, y + h, 0.2]], [0, 0, 1], { ...fine(tint(looks[c]!, 0.75 + site.next() * 0.35)), id: ids[c]! });
      if ((c + seed) % 3 === 0) f.sheet([[x + 0.03, y + h * 0.66, 0.205], [x + w - 0.03, y + h * 0.66, 0.205], [x + w - 0.03, y + h * 0.78, 0.205], [x + 0.03, y + h * 0.78, 0.205]], [0, 0, 1], L.gilt);
    }
    x += w;
  }
}
export function shelves(site: Site, f: Parameters<Dresses>[1], long: number, high: number, index: number): void {
  const { n, wide, at } = bays(long, 2.7);
  f.box(0, 0, 0.12, long, 0.3, 0.24, L.char);
  const rows = max(1, Math.floor((high - 0.5) / 0.62));
  const each = (high - 0.42) / rows;
  f.sheet([[-long / 2, 0.3, 0.02], [long / 2, 0.3, 0.02], [long / 2, high, 0.02], [-long / 2, high, 0.02]], [0, 0, 1], tint(L.char, 0.6));
  for (let r = 0; r <= rows; r++) f.box(0, 0.26 + r * each, 0.12, long, 0.06, 0.24, L.walnut);
  for (let i = 0; i < n; i++) {
    f.box(at(i) - wide / 2, 0.2, 0.13, 0.13, high - 0.2, 0.28, L.walnut, { bevel: 0.03 });
    for (let r = 0; r < rows; r++) shelf(site, f, at(i) - wide / 2 + 0.08, at(i) + wide / 2 - 0.08, 0.32 + r * each, each - 0.1, index + i + r);
  }
  f.box(long / 2, 0.2, 0.13, 0.13, high - 0.2, 0.28, L.walnut, { bevel: 0.03 });
}
const NEW: Record<Exclude<Drawn, keyof typeof OLD>, Dresses> = {
  salon: (...all) => OLD.foyer(...all),
  store: (...all) => OLD.brick(...all),
  /** Blocks of wet stone under a line of slime, and iron rings to tie a barge to. */
  canal(site, f, long, high, index) {
    bricks(site, f, [-long / 2, long / 2], [0, high - 0.2], (x, y) => (y < 1.4 ? tint(L.teal, 0.62) : washed(x, y, index) ? tint(L.teal, 1.15) : tint(L.slate, 1.12)), index + 3, { wide: 1.25, tall: 0.55 });
    const { n, wide, at } = bays(long, 5);
    for (let i = 0; i < n; i++) {
      if (long < 3) continue;
      f.box(at(i) - wide / 2, 0, 0.2, 0.7, high, 0.4, tint(L.slate, 0.92), { bevel: 0.08 });
      for (let k = 0; k < 8; k++) f.bar([at(i) + 0.28 * sin((k * PI) / 4), 2.7 + 0.28 * cos((k * PI) / 4), 0.12], [at(i) + 0.28 * sin(((k + 1) * PI) / 4), 2.7 + 0.28 * cos(((k + 1) * PI) / 4), 0.12], 0.045, L.iron, 4);
    }
    f.box(0, high - 0.3, 0.14, long, 0.3, 0.28, tint(L.slate, 0.75));
  },
  pit(_site, f, long, high) {
    const { n, wide, at } = bays(long, 1.5);
    f.box(0, 0, 0.05, long, 0.2, 0.1, L.char);
    for (let i = 0; i < n; i++) f.box(at(i), 0.3, 0.04, wide - 0.16, high - 0.6, 0.06, tint(L.oak, 0.72), { bevel: 0.03 });
    f.box(0, high - 0.2, 0.08, long, 0.2, 0.2, L.brass, { bevel: 0.03 });
  },
  library(site, f, long, high, index) {
    const low = min(high - 0.4, high > 5 ? 4.1 : high);
    shelves(site, f, long, low, index);
    if (high < 5) return;
    // Above the shelves a gallery nobody walks on, with more of them behind its rail.
    f.box(0, low, 0.34, long, 0.16, 0.7, L.walnut, { bevel: 0.04 });
    for (let x = -long / 2 + 0.2; x < long / 2; x += 0.42) f.bar([x, low + 0.16, 0.6], [x, low + 0.92, 0.6], 0.028, L.brass, 4);
    f.box(0, low + 0.92, 0.6, long, 0.08, 0.12, L.gilt);
    const { n, wide, at } = bays(long, 3.2);
    for (let i = 0; i < n; i++) {
      f.box(at(i), low + 0.3, 0.05, wide * 0.6, 1.7, 0.08, tint(L.navy, 0.9));
      for (let s = 0; s < 3; s++) f.box(at(i) + (site.next() - 0.5) * wide * 0.45, low + 1 + site.next(), 0.1, 0.07, 0.07, 0.02, L.moonlit, { tilt: 0.78 });
      arch(f, at(i), low + 2, wide * 0.6, 0.1, 0.08, L.brass, 7, 0.6);
    }
    cornice(f, long, high, L.walnut, L.brass);
  },
  /** The side of a hall of machines, over which somebody has painted a night at sea. */
  sea(site, f, long, high, index) {
    const { n, wide, at } = bays(long, 1.1);
    for (let i = 0; i < n; i++) f.box(at(i), 0, 0.02, wide - 0.03, high, 0.04, tint(L.navy, 0.8 + 0.14 * ((i + index) % 3)));
    const wave = (y: number, look: Look, out: number, turn: number): void => {
      const m = max(4, Math.round(long / 0.8));
      const h = (i: number): number => y + 0.3 * Math.abs(sin((i + turn) * 0.9)) + 0.12 * sin(i * 2.1);
      for (let i = 0; i < m; i++) {
        const [a, b] = [-long / 2 + (long * i) / m, -long / 2 + (long * (i + 1)) / m];
        f.sheet([[a, 0, out], [b, 0, out], [b, h(i + 1), out], [a, h(i), out]], [0, 0, 1], look);
        f.bar([a, h(i), out + 0.02], [b, h(i + 1), out + 0.02], 0.04, L.ivory, 4);
      }
    };
    wave(1.9, tint(L.blue, 0.75), 0.06, 0);
    wave(1.2, tint(L.teal, 0.85), 0.1, 2);
    const curls = Math.floor(long / 4.6);
    for (let i = 0; i < curls; i++) {
      const x = -long / 2 + (i + 0.5) * (long / curls);
      curl(f, x, high * 0.62 + sin(i * 2.3 + index), 0.07, 1.5, tint(L.sky, 0.95), 0.2, 1.7, i % 2 ? 1 : -1);
      curl(f, x + 0.3, high * 0.62 + sin(i * 2.3 + index), 0.09, 1, tint(L.lilac, 1.05), 0.12, 1.5, i % 2 ? 1 : -1);
      for (let s = 0; s < 3; s++) spot(f, x + (site.next() - 0.5) * 4, high * (0.4 + site.next() * 0.5), 0.09, 0.07 + site.next() * 0.06, L.lamp, 6);
    }
    f.box(0, high - 0.3, 0.12, long, 0.3, 0.24, L.char);
  },
  /** The mirrors of the ballroom, upside down: what was their foot is now over him. */
  vault(_site, f, long, high, index) {
    const { n, wide, at } = bays(long, 4);
    for (let i = 0; i < n; i++) {
      const [x, w] = [at(i), wide * 0.6];
      f.box(x, 1.5, 0.02, w, high - 2.1, 0.03, tint(L.violet, 0.72));
      f.sheet([[x + w * 0.1, 1.5, 0.045], [x + w * 0.3, 1.5, 0.045], [x - w * 0.2, high - 0.7, 0.045], [x - w * 0.4, high - 0.7, 0.045]], [0, 0, 1], { ...L.sky, glow: 0.12 });
      // Its lamp burns downward.
      if ((i + index) % 2 === 0) f.box(x - w * 0.2, 2.2, 0.05, 0.09, 0.26, 0.02, L.lamp);
      arch(f, x, 1.5, w, 0.1, 0.1, L.gilt, 8, -0.8);
      for (const side of [-1, 1]) f.box(x + (side * w) / 2, 1.4, 0.09, 0.16, high - 1.8, 0.18, L.gilt, { bevel: 0.04 });
      f.box(x, high - 0.6, 0.1, w + 0.2, 0.2, 0.2, L.gilt, { bevel: 0.04 });
      f.box(x + wide / 2, 0, 0.12, 0.42, high, 0.24, L.rose, { bevel: 0.06 });
    }
    f.box(0, 0, 0.16, long + 0.2, 0.36, 0.32, L.ivory, { bevel: 0.08 });
    f.box(0, 0.36, 0.1, long + 0.1, 0.14, 0.2, L.gilt, { bevel: 0.03 });
  },
  pivot(_site, f, long, high) {
    f.box(0, 0.25, 0.01, long - 0.24, high - 0.5, 0.02, tint(L.violet, 0.8));
    f.sheet([[-long * 0.3, 0.3, 0.025], [-long * 0.08, 0.3, 0.025], [long * 0.3, high - 0.3, 0.025], [long * 0.08, high - 0.3, 0.025]], [0, 0, 1], { ...L.sky, glow: 0.22 });
    for (const side of [-1, 1]) f.box((side * (long - 0.1)) / 2, 0, 0.03, 0.14, high, 0.1, L.gilt, { bevel: 0.03 });
    for (const y of [0, high - 0.2]) f.box(0, y, 0.03, long, 0.2, 0.1, L.gilt, { bevel: 0.03 });
  },
  stack: (site, f, long, high, index) => shelves(site, f, long, high, index),
  rib(site, f, long, high) {
    for (let i = 0; i < 6; i++) f.box(0, 0.15 + (i * high) / 6, 0.03, long * 0.72, high / 6 - 0.2, 0.06, tint(i % 2 ? L.violet : L.navy, 1.1), { bevel: 0.03 });
    for (const side of [-1, 1]) f.box((side * long) / 2, 0, 0.05, 0.22, high, 0.16, L.gilt, { bevel: 0.05 });
    for (let i = 0; i < 6; i++) orb(site.mesh, ...f.at(0, (i + 0.5) * (high / 6), 0.08), 0.16, L.brass, 6);
  },
  cloth: () => {},
};
const DRESS: Record<Drawn, Dresses> = { ...OLD, ...NEW };

const CORE: Record<Drawn, Look> = { foyer: L.wine, court: L.slate, balcony: L.navy, brick: L.brick, shaft: L.soot, trap: L.soot, wardrobe: L.teal, mirror: L.blush, organ: L.violet, salon: L.plum, canal: L.slate, pit: L.walnut, library: L.walnut, sea: L.navy, store: L.brick, vault: L.blush, pivot: L.blush, stack: L.walnut, rib: L.gilt, cloth: L.sack };

/** Walls that stand in the water of the canal are seen from the barges, on which nobody stands yet. */
function wetFrom(wall: WallBox, side: number): number | null {
  const turn = wall.turn ?? 0;
  const [x, z] = [wall.x + sin(turn) * 1.6 * side, wall.z + cos(turn) * 1.6 * side];
  const wet = ([[-46.9, -1.7, 243.9, 253.2], [-8.8, 0.8, 242.2, 302.2], [-14.6, -1.7, 242.2, 254.8]] as const).some(([x0, x1, z0, z1]) => x > x0 && x < x1 && z > z0 && z < z1);
  return wet ? -10 : null;
}

/** All the walls of the rules, each dressed on the sides from which it can be seen. */
export function buildWalls(site: Site): void {
  WALLS.forEach((wall: Wall, index) => {
    if (wall.shape !== "box" || wall.id || wall.mover || wall.tag === "thing" || wall.tag === "chamber" || wall.tag === "cloth") return;
    const tag = wall.tag as Drawn;
    const { x, z, low, high, hw, hd, turn = 0 } = wall;
    frameAt(site.mesh, x, low, z, turn).box(0, tag === "balcony" ? -6.5 : 0, 0, hw * 2 + 0.1, high - low + (tag === "balcony" ? 6.5 : 0), hd * 2 - 0.02, CORE[tag]);
    for (const side of [1, -1]) {
      const floor = wall.tag === "canal" ? (seenFrom(wall, side) ?? wetFrom(wall, side)) : seenFrom(wall, side);
      if (floor === null) {
        // The ballroom is seen from outside as well, from the terraces: there it is the dark back of a house.
        if (tag === "mirror") {
          const out = frameAt(site.mesh, x + sin(turn) * hd * side, low, z + cos(turn) * hd * side, side > 0 ? turn : turn + PI);
          out.box(0, 0, 0, hw * 2 + 0.12, high - low + 0.02, 0.08, L.plum);
          const bays = max(1, Math.round((hw * 2) / 2.6));
          for (let i = 0; i <= bays; i++) out.box((i / bays - 0.5) * hw * 2, 0, 0.1, 0.24, high - low, 0.14, tint(L.violet, 0.9));
          for (const y of [0.9, high - low - 0.34]) out.box(0, y, 0.12, hw * 2 + 0.1, 0.16, 0.2, L.brass);
        }
        continue;
      }
      const foot = max(low, floor - 0.02);
      const face = frameAt(site.mesh, x + sin(turn) * hd * side, foot, z + cos(turn) * hd * side, side > 0 ? turn : turn + PI);
      // The great pipes stand before the long wall in the east: that one stays plain.
      if (tag === "organ" && hw > 20) continue;
      // Along the stair the floor climbs past the wall, so its panels hang where the wall begins.
      const climbs = tag === "court" && hw < 3.2 && z < 274;
      if (climbs) DRESS.court(site, frameAt(site.mesh, x + sin(turn) * hd * side, low, z + cos(turn) * hd * side, side > 0 ? turn : turn + PI), hw * 2, high - low, index, foot - low);
      else DRESS[tag](site, face, hw * 2, high - foot, index, 0);
    }
  });
}

