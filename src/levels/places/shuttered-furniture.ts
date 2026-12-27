import type { Wall, WallBox } from "../world";
import { ATTIC } from "./shuttered-attic";
import { Y } from "./shuttered-base";

/**
 * What stands in the middle of the rooms: one large thing in each part that is found nowhere else in the house, and furniture in
 * groups, so that there are always two ways round. The picture of each piece is in `shuttered-furnished.ts`, by its name.
 */

/** Half its width, half its depth, and how high it is; `r` for what is round. One shoots over whatever is lower than 1.2 m. */
const PIECES = {
  clock: { hw: 0.8, hd: 0.4, high: 3.9 },
  chandelier: { r: 1.6, high: 1.1 },
  pew: { hw: 0.75, hd: 2.1, high: 1.05 },
  wardrobe: { hw: 1.1, hd: 0.42, high: 2.4 },
  trunks: { hw: 0.9, hd: 0.65, high: 1.15 },
  cabinet: { hw: 1.5, hd: 0.4, high: 2.2 },
  lenses: { hw: 1.4, hd: 0.6, high: 1.1 },
  bench: { hw: 1.4, hd: 0.45, high: 0.55 },
  bust: { hw: 0.36, hd: 0.36, high: 1.9 },
  gown: { r: 1.15, high: 3.3 },
  dummies: { hw: 0.95, hd: 0.6, high: 1.6 },
  bolts: { hw: 1.4, hd: 0.45, high: 1.15 },
  table: { hw: 1.6, hd: 0.65, high: 0.86 },
  feast: { hw: 0.75, hd: 3.2, high: 0.86 },
  sideboard: { hw: 1.6, hd: 0.5, high: 0.86 },
  "hat-tree": { r: 0.7, high: 3.4 },
  luggage: { hw: 1.05, hd: 0.7, high: 1.15 },
  desk: { hw: 1.3, hd: 0.4, high: 1.1 },
  settee: { r: 1.25, high: 1.0 },
  jar: { r: 1.6, high: 4.2 },
  potting: { hw: 1.6, hd: 0.5, high: 1.0 },
  bay: { hw: 1.35, hd: 1.05, high: 1.9 },
  cradles: { r: 1.5, high: 0.95 },
  "loose-door": { hw: 1.0, hd: 0.3, high: 3.1 },
  stove: { r: 1.0, high: 2.3 },
  wax: { r: 1.55, high: 2.3 },
  ingots: { hw: 1.65, hd: 0.7, high: 1.1 },
  tower: { hw: 1.05, hd: 1.05, high: 3.6 },
  tree: { r: 0.6, high: 3.0 },
} as const satisfies Record<string, { hw: number; hd: number; high: number } | { r: number; high: number }>;
export type Piece = keyof typeof PIECES;
export interface Placing {
  what: Piece;
  x: number;
  y: number;
  z: number;
  turn: number;
}
const put = (what: Piece, y: number, ...at: readonly (readonly [x: number, z: number, turn?: number])[]): Placing[] => at.map(([x, z, turn = 0]) => ({ what, x, y, z, turn }));

export const PLACINGS: readonly Placing[] = [
  // The Bricked Vestibule: a clock that one walks up to, and that shows the wrong night.
  ...put("clock", Y.top, [5, 1.05, Math.PI]),
  ...put("trunks", Y.top, [12.5, -6.6], [14.6, -0.2, 0.3]),
  ...put("chandelier", Y.top, [6.2, 7.2]),
  // The cloister: pews before the shutters, as if there were something to see.
  ...put("pew", Y.top, [-33.6, 9.6], [-30.4, 9.6]),
  ...put("wardrobe", Y.top, [-30.5, 18.4, 0.12], [-34.6, 18.7, -0.1]),
  ...put("trunks", Y.top, [-17.5, 9.0, 0.2]),
  // Under the roof.
  ...put("wardrobe", ATTIC, [-37.6, 17.4, 1.3], [12.4, 6.2, 0.5]),
  ...put("trunks", ATTIC, [-26.3, 16.6, 0.2], [14.8, -21.4, 0.4], [0.6, -14.2, -0.3]),
  // The Wallpaper Gallery.
  ...put("cabinet", Y.paper, [-30.4, 52.4, 0.06], [-24.2, 66.4, 1.2], [-36.4, 64.6, -1.35]),
  ...put("lenses", Y.paper, [-29, 65]),
  ...put("bench", Y.paper, [-6.6, 55.6], [4.4, 55.6]),
  ...put("bust", Y.paper, [-10.2, 55.4], [-1.1, 55.4], [8.6, 55.4], [16.4, 63.4]),
  // The Dressmaker's Bill.
  ...put("gown", Y.paper, [33.4, 63.4]),
  ...put("dummies", Y.paper, [27.2, 64.4, 0.5], [41.0, 56.2, -0.5], [26.8, 57.0, 2.4]),
  ...put("bolts", Y.paper, [26.2, 69.8, 1.4]),
  ...put("table", Y.paper, [34, 67.5], [42.4, 65, Math.PI / 2]),
  ...put("sideboard", Y.paper, [34, 56]),
  // The pantry: its long table is laid twice, by `shuttered-night-1-moves`.
  ...put("feast", Y.paper, [39.6, 40.6]),
  // Rooms to Let.
  ...put("hat-tree", Y.paper, [24.4, -18.4]),
  ...put("luggage", Y.paper, [18.4, -18.2, 0.3], [31.6, -26.2, -0.2]),
  ...put("desk", Y.paper, [33.6, -10.6]),
  ...put("settee", Y.paper, [54, 22]),
  ...put("luggage", Y.paper, [59.9, 18.4, 1.1]),
  // The Curtain Ward: a jar as high as the room, tables round it; bays of curtains; and cradles under their mobile.
  ...put("jar", Y.ward, [31.6, 14.6]),
  ...put("potting", Y.ward, [27.2, 17.2, 0.5], [36.8, 12.4, 0.35], [35.6, 18.4, -0.4]),
  ...put("bay", Y.ward, [13.2, 9.2], [-1.4, 16.9], [-12.6, 16.6], [-19.6, 6.2]),
  ...put("cradles", Y.ward, [-35.2, 16.2]),
  // The second night: doors that have left their walls, pews before the boxes, and a stove among the boots.
  ...put("loose-door", Y.ward, [19.2, -31.6, 0.5], [27.2, -25.4, -0.6], [31.6, -33.6, 1.2], [15.4, -22.6, -0.2]),
  ...put("pew", Y.ward, [6.6, -31.2, Math.PI / 2], [-0.4, -31.2, Math.PI / 2], [3.2, -24.8, Math.PI / 2], [-5.6, -24.8, Math.PI / 2]),
  ...put("cabinet", Y.ward, [-54.6, 29, 0.4]),
  ...put("clock", Y.ward, [-45.2, 51, Math.PI / 2]),
  ...put("wardrobe", Y.ward, [-41.6, 54.4, 0.5]),
  ...put("trunks", Y.ward, [-28, 47.4, 0.4], [-52.8, -8.4, 0.2]),
  ...put("stove", Y.ward, [-64, -11.6]),
  // Below the ward: wax in the chapel, bars in the foundry, a tower of sheets, and a tree beside the well.
  ...put("wax", Y.chapel, [0, 85.6], [-14.6, 76.6], [21.6, 83.4], [34.6, 88.6]),
  ...put("ingots", Y.foundry, [27.4, 50.2, 0.2], [27.8, 30.8, -0.3], [27.4, 40, 1.2], [35.4, 42.6, 0.1]),
  ...put("tower", Y.linen, [15.2, 1.2, 0.2]),
  ...put("tree", Y.well, [-21.4, 9.4]),
  ...put("bench", Y.ward, [-64, -16.8, 0.2], [-56.4, -18.4, -0.1], [-55.6, -9.6, 0.1]),
];

export const furniture: readonly Wall[] = PLACINGS.map(({ what, x, y, z, turn }): Wall => {
  const piece = PIECES[what];
  const on = { x, z, low: y, high: y + piece.high, tag: what };
  return "r" in piece ? { shape: "post", ...on, r: piece.r } : ({ shape: "box", ...on, hw: piece.hw, hd: piece.hd, turn } satisfies WallBox);
});
