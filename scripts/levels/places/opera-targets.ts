import { TARGETS, WHIRL, WINGS } from "../../../src/levels/places/opera-plan";
import { hex, type PaintMesh, type Vec3 } from "../../../src/ui/campaign/town/mesh";
import type { Quick, Scene, Thing } from "../things";
import type { Goals } from "../../../src/levels/places/opera-goals";
import { frameAt, L, type Look, mask, orb, tint } from "./opera-kit";

/** What the player has to shoot to pieces or to stand on: mirrors on stands, the bellows of the organ, a floor that counts, a call light. */

const { sin, cos, PI, min, max } = Math;
const [AMBER, GOLD] = [hex("#ffb02e"), hex("#ffd75e")];
const amber: Look = { color: AMBER, glow: 1.5 };

/** A dressing mirror on a stand, its glass in the height of a face, with zero on the floor. Broken, only the frame is left. */
export function mirror(m: PaintMesh, whole: boolean): void {
  const f = frameAt(m, 0, 0, 0, 0);
  for (const s of [-1, 1]) {
    f.bar([s * 0.62, 0.1, 0], [s * 0.62, 2.1, 0], 0.045, L.gilt, 6);
    f.bar([s * 0.62, 0.12, -0.34], [s * 0.62, 0.12, 0.34], 0.05, L.brass, 5);
    orb(m, ...f.at(s * 0.62, 2.16, 0), 0.085, L.gilt, 7);
    orb(m, ...f.at(s * 0.62, 1.5, 0), 0.075, L.brass, 6);
  }
  f.bar([-0.62, 0.16, 0], [0.62, 0.16, 0], 0.035, L.brass, 5);
  const oval = (i: number, k = 1): Vec3 => [0.5 * k * sin((i * PI) / 10), 1.45 + 0.78 * k * cos((i * PI) / 10), 0];
  for (let i = 0; i < 20; i++) {
    const [a, b] = [oval(i), oval(i + 1)];
    f.bar(a, b, 0.055, L.gilt, 6);
    if (!whole && i % 3) continue;
    // What is left of the glass are teeth in the frame.
    const inner = whole ? 0 : 0.62;
    for (const s of [1, -1]) {
      const at = (p: Vec3): Vec3 => [p[0], p[1], 0.02 * s];
      const [c, d] = [oval(i, inner), oval(i + 1, inner)];
      f.sheet([at(a), at(b), at(d), at(c)], [0, 0, s], i % 4 < 2 ? { ...tint(L.lilac, 1.1), glow: 0.12 } : { ...tint(L.sky, 0.9), glow: 0.12 });
    }
  }
  if (!whole) return;
  // A mask looks out of it, and round it runs the amber line that asks for a shot.
  for (const turn of [0, PI]) mask(m, frameAt(m, 0, 0, 0, turn), 0, 1.45, 0.05, 2, 1.15);
  for (let i = 0; i < 20; i++) for (const s of [-1, 1]) {
    const [a, b] = [oval(i, 0.86), oval(i + 1, 0.86)];
    f.bar([a[0], a[1], 0.045 * s], [b[0], b[1], 0.045 * s], 0.02, amber, 4);
  }
}
/** Bellows between the pipes: leather folds between two boards, strapped in amber. Its zero is its middle; `x` is the way of its breath. */
export function bellows(m: PaintMesh, whole: boolean): void {
  const folds = 6;
  const [low, high] = whole ? [-0.62, 0.62] : [-0.62, -0.18];
  for (let i = 0; i < folds; i++) {
    const h = (high - low) / folds;
    m.box(0, low + i * h, 0, 0.78 - (i % 2) * 0.16, h * 0.94, 1.02 - (i % 2) * 0.18, tint(i % 2 ? L.wine : L.crimson, 1.05));
  }
  for (const y of [low - 0.1, high]) m.box(0, y, 0, 0.96, 0.1, 1.2, L.walnut);
  m.lathe(0, high + 0.1, 0, [[0.16, 0], [0.12, 0.12], [0.2, 0.34], [0.16, 0.36]], L.brass, 9);
  if (!whole) return;
  for (const z of [-0.3, 0.3]) for (const s of [-1, 1]) m.bar([s * 0.45, low - 0.1, z], [s * 0.45, high + 0.1, z], 0.028, amber, 4);
  for (const s of [-1, 1]) orb(m, s * 0.46, 0, 0, 0.13, amber, 8);
}

export interface TargetThings { glass: readonly [Thing, Thing]; bellows: readonly [Thing, Thing] }
export function showTargets({ w, dream }: Scene, own: Goals, things: TargetThings, quick: Quick): void {
  for (const beat of ["mask", "pipes"] as const) {
    if (Math.abs(w.part - (beat === "mask" ? 6 : 11)) > 1) continue;
    const { at, r } = TARGETS[beat];
    const over = w.beats[beat]!.done !== null;
    at.forEach((spot, i) => {
      const state = own.targets[beat]?.[i];
      const gone = state ? "gone" in state : over;
      const live = state !== undefined && !gone;
      if (beat === "mask") things.glass[gone ? 1 : 0].at(spot.x, 0, spot.z, Math.atan2(spot.from.x - spot.x, spot.from.z - spot.z));
      else {
        // It pumps as long as it has breath.
        things.bellows[gone ? 1 : 0].at(spot.x, spot.y - 0.42 + (gone ? 0 : 0.05 * sin(dream * 3 + i * 2)), spot.z);
      }
      if (live) quick.hoop([spot.x, 0.04, spot.z], r + 0.45, 0.05, AMBER, 0.6 + 0.3 * sin(dream * 4 + i), 20);
    });
  }
  // The rim of the turning floor fills with gold for as long as he stays on it.
  const waltz = w.beats.unmasked!;
  if (waltz.begun !== null && waltz.done === null) {
    const k = min(1, own.turned / WHIRL);
    quick.hoop([0, 0.05, 405], 9.7, 0.14, GOLD, 1.1, max(1, Math.round(k * 48)), 0, k * PI * 2);
  }
  // The call light over the gap to the stage: blue while he waits, gold once he is called.
  if (w.part === 15 && w.beats["silent-scream"]!.begun === null) {
    const called = w.flags.has("wings");
    const k = called ? 1 : min(1, own.stood / WINGS.waits);
    if (!called) quick.hoop([WINGS.x, 0.05, WINGS.z], WINGS.r, 0.07, GOLD, 0.7 + 0.25 * sin(dream * 3), 28);
    if (k > 0 && !called) quick.hoop([WINGS.x, 0.055, WINGS.z], WINGS.r - 0.2, 0.12, GOLD, 1.2, max(1, Math.round(k * 28)), 0, k * PI * 2);
    for (const z of [329, 330.9, 332.8]) quick.box([15.5, 4.3, z], [0.16, 0.34, 0.34], called ? GOLD : L.call.color, called ? 1.6 : 0.9 + 0.3 * k * sin(dream * 9), [0, 0, 0]);
  }
}
