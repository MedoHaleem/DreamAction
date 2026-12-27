import { put, TERRACE } from "../../../src/levels/places/street-plan";
import type { Street } from "../../../src/levels/places/street-common";
import { hex } from "../../../src/ui/campaign/town/mesh";
import type { Kit, Shown } from "../things";
import { createHalos } from "./street-canvas";
import type { Set_ } from "./street-kit";
import { Room, shine, stone } from "./street-rooms";

/** The one landmark of the long night: the lamp of the coffee house. It hangs on a mast over its roof and is never wiped away. */
export const MAST = { side: 0, forth: 47.5, foot: 4, high: 20 } as const;
const AT = put(TERRACE, MAST.side, MAST.forth);
/** Before the street is painted no house stands between him and it: it hangs in the bare white, so many metres before him, where it really is. */
const FAR = 13;

export function mast(set: Set_): void {
  const room = new Room(set, TERRACE);
  room.box(MAST.side, MAST.foot, MAST.forth, 0.22, MAST.high - MAST.foot - 0.5, 0.22, stone("#3b4a4a"), "");
  room.box(MAST.side, MAST.high - 0.6, MAST.forth, 0.9, 0.12, 0.9, stone("#3b4a4a"), "");
  room.box(MAST.side, MAST.high - 0.45, MAST.forth, 0.6, 0.95, 0.6, shine("#ffc25e", 3), "");
  room.box(MAST.side, MAST.high + 0.5, MAST.forth, 0.95, 0.16, 0.95, stone("#3b4a4a"), "");
  room.done();
}
export function lampShow(kit: Kit): Shown {
  const halos = createHalos(kit.view, [{ at: [AT.x, MAST.high, AT.z], size: 3.4, color: hex("#ffc25e") }, { at: [AT.x, MAST.high, AT.z], size: 1.5, color: hex("#ffe2a0") }, { at: [0, 3, 0], size: 0.62, color: hex("#ffc25e") }]);
  return {
    show({ w }) {
      const { hero, own } = w as Street;
      const bare = w.part === 0 ? Math.min(1, Math.max(0, (34 - own.drawn) / 12)) : 0;
      const [x, z] = [AT.x - hero.x, AT.z - hero.z];
      const k = FAR / Math.hypot(x, z);
      halos.move(2, [hero.x + x * k, hero.y + 2.5, hero.z + z * k]);
      halos.show((_, i) => (i < 2 ? bare < 1 : bare > 0));
    },
  };
}
