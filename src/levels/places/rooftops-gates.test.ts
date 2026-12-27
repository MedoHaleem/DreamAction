import { expect, test } from "vitest";
import { castRay, footing, type Spot } from "../ground";
import { createWorld } from "../play";
import { rooftops } from "./rooftops";
import { GALLERY, HOUSE, MAIN } from "./rooftops-under";
import { CINEMA } from "./rooftops-heights";
import { LOFT, TERRACE } from "./rooftops-kit";

/** Metres between two places that are tried; he himself is 0.7 m wide. */
const STEP = 0.35;
/** Whether whoever only walks gets from one place to near another: over floors, with nothing at his knees or his chest. */
function walks(shut: readonly string[], open: readonly string[], from: Spot, to: Spot): boolean {
  const w = createWorld(rooftops);
  for (const id of shut) w.off.delete(id);
  for (const id of open) w.off.add(id);
  const key = (x: number, z: number): string => `${Math.round(x / STEP)},${Math.round(z / STEP)}`;
  const seen = new Set([key(from.x, from.z)]);
  const todo = [from];
  for (let at = todo.pop(); at; at = todo.pop()) {
    if (Math.hypot(at.x - to.x, at.z - to.z) < 0.6) return true;
    for (const [dx, dz] of [[STEP, 0], [-STEP, 0], [0, STEP], [0, -STEP]] as const) {
      const next = { x: at.x + dx, y: at.y, z: at.z + dz };
      if (seen.has(key(next.x, next.z)) || Math.hypot(next.x - from.x, next.z - from.z) > 24) continue;
      const under = footing(w, { ...next, y: at.y + 0.4 }, 0.2);
      if (!under || Math.abs(under.y - at.y) > 0.5) continue;
      const here = { ...next, y: under.y };
      // What can be seen through stops him as well.
      const long = Math.hypot(STEP, here.y - at.y);
      const way = [dx / long, (here.y - at.y) / long, dz / long] as const;
      if (![0.4, 1.2].every((up) => castRay(w, [at!.x, at!.y + up, at!.z], [...way], long, { solid: true, floors: false }).what === null)) continue;
      seen.add(key(next.x, next.z));
      todo.push(here);
    }
  }
  return false;
}
const GATES = [
  { gate: "loft-door", from: { x: 26, y: LOFT.y, z: 62 }, to: { x: 26, y: TERRACE.y, z: 77 }, others: ["pen-gate"] },
  { gate: "foyer", from: { x: 8.4, y: CINEMA.y, z: 87 }, to: { x: 11.5, y: 7.4, z: 102.2 }, others: [] },
  { gate: "grille", from: { x: 47, y: HOUSE.y, z: 141.4 }, to: { x: 56, y: (MAIN.from.y + MAIN.to.y) / 2, z: 141.4 }, others: [] },
  { gate: "hut-north", from: { x: 43, y: HOUSE.y, z: 146 }, to: { x: 43, y: HOUSE.y, z: 141.4 }, others: [] },
] as const;
test.each(GATES)("nobody walks round $gate while it is shut, and through it once it is open", ({ gate, from, to, others }) => {
  expect(walks([gate, ...others], [], from, to)).toBe(false);
  expect(walks([], [gate, ...others], from, to)).toBe(true);
});
test("from the gallery nobody gets to the pan on foot", () => {
  expect(walks([], [], { x: 101, y: GALLERY.y, z: 164 }, { x: 101, y: GALLERY.y, z: 178 })).toBe(false);
});
