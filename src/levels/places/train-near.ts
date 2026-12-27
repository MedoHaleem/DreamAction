import { footing, isClear } from "../ground";
import { running, type Train } from "./train-kit";

/** Beats whose later arrivals come out near him, before him and behind him by turns, so that nobody is shot on a long way to him; and from which second of the beat on. */
const NEAR: Readonly<Record<string, number>> = { mailhook: 2, cord: 2, headporter: 7, firstclass: 2, curve: 5, uncoupled: 5, saloon: 3, underhook: 5, leaning: 5, turntable: 4, valves: 2 };
/** How far from him, how many ways round are tried, and who keeps to the place where the plan has it: doors, hatches and pipes are part of what these do. */
const NEARBY = { wish: 5, turns: 12 } as const;
const STAYS: readonly string[] = ["conductor", "porter", "latchjaw"];

export function comesNear(w: Train): void {
  const { hero } = w;
  for (const [id, first] of Object.entries(NEAR)) {
    const t = running(w, id);
    if (t === null) continue;
    const { queue } = w.beats[id]!;
    const due = queue.filter(({ who, after = 0 }) => !STAYS.includes(who) && after > first && after <= t + 0.05);
    for (const one of due) {
      if (Math.hypot(one.x - hero.x, one.z - hero.z) < NEARBY.wish + 1.5) continue;
      // By turns to the left of what he looks at, and behind his right shoulder.
      const from = hero.yaw + (queue.length % 2 ? 0.7 : Math.PI - 0.7);
      for (let i = 0; i < NEARBY.turns; i++) {
        const way = from + (i % 2 ? 1 : -1) * Math.ceil(i / 2) * ((Math.PI * 2) / NEARBY.turns);
        const spot = { x: hero.x + Math.sin(way) * NEARBY.wish, y: hero.y + 0.6, z: hero.z + Math.cos(way) * NEARBY.wish };
        const under = footing(w, spot, 0.4);
        // On a floor as high as his, with nothing between them.
        if (!under || Math.abs(under.y - hero.y) > 0.9 || !isClear(w, [hero.x, hero.y + 1.2, hero.z], [spot.x, under.y + 1.2, spot.z])) continue;
        // The plan itself stays as it is: the queue holds its own arrivals, and a later night reads them again.
        queue[queue.indexOf(one)] = { ...one, x: spot.x, y: under.y, z: spot.z };
        break;
      }
    }
  }
}
