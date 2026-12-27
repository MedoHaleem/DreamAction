import { flatGap, passes } from "../world";
import { FLATS, HUNG, LIFT, S, TARGETS, WHIRL, WINGS } from "./opera-plan";
import { isOn, type Opera, reached, say, tie } from "./opera-tools";

/**
 * What a number of the programme is over with, where that is not simply its last player: a weight that falls, a bar that
 * is reached, a floor that has come down or gone round, glass and bellows that are shot to pieces.
 */
export interface Goals {
  /** Of each target of a number, in the order of the plan: its bolt, or the seconds since it broke. */
  targets: Record<string, ({ bolt: number } | { gone: number })[]>;
  /** Drums that the thunder has bowled over. */
  bowled: number;
  /** Seconds for which he has stood on the turning floor, and in the wings under the call light. */
  turned: number;
  stood: number;
  /** Seconds since the scenery of the canon sank again, as only the last two were left; null before. */
  sunk: number | null;
}
export const goals = (): Goals => ({ targets: {}, bowled: 0, turned: 0, stood: 0, sunk: null });

/** How many drums must be bowled over, and the metre at which the harps are behind him. */
export const BOWLS = 2;
export const PAST = S.door - 1.5;
/** Seconds for which the great chandelier only groans. */
export const GROANS = 4.5;

function playTargets(w: Opera, beat: keyof typeof TARGETS, dt: number): void {
  const { kind, health, r, at: spots } = TARGETS[beat];
  const own = w.own.goals.targets;
  if (!own[beat]) {
    if (!isOn(w, beat)) return;
    own[beat] = spots.map((spot) => ({ bolt: tie(w, spot, kind, health, r) }));
  }
  own[beat]!.forEach((state, i) => {
    if ("gone" in state) return void (state.gone += dt);
    if (w.bolts.some(({ id }) => id === state.bolt)) return;
    own[beat]![i] = { gone: 0 };
    say(w, `${kind}-breaks`, spots[i]!);
  });
  if (isOn(w, beat) && own[beat]!.every((state) => "gone" in state)) reached(w, beat);
}

export function playGoals(w: Opera, dt: number): void {
  const own = w.own.goals;
  for (const { beat, id } of HUNG) {
    if (!["tempo", "fortissimo"].includes(beat) || !isOn(w, beat)) continue;
    const state = w.own.hung[HUNG.findIndex((thing) => thing.id === id)];
    // The crash itself strikes first; then the number is over.
    if (state && "fell" in state && state.fell > 0.95) reached(w, beat);
  }
  if (isOn(w, "strings") && w.s >= PAST) reached(w, "strings");
  if (isOn(w, "crossbeat") && (w.own.lift ?? 0) >= LIFT.seconds) reached(w, "crossbeat");
  if (isOn(w, "countertime")) {
    const { queue } = w.beats.countertime!;
    if (own.bowled >= BOWLS || (!queue.length && !w.foes.length)) reached(w, "countertime");
  }
  playTargets(w, "mask", dt);
  playTargets(w, "pipes", dt);
  if (isOn(w, "unmasked") && w.hero.on?.mover === "revolve") {
    if (passes(own.turned, dt, WHIRL)) reached(w, "unmasked");
    own.turned += dt;
  }
  if (own.sunk !== null) own.sunk += dt;
  else if (isOn(w, "canon") && w.time - w.beats.canon!.begun! > 3 && !w.beats.canon!.queue.length && w.foes.length <= 2) {
    // Nobody has to look for the last two behind the scenery.
    own.sunk = 0;
    for (const { id } of FLATS) w.off.add(id);
  }
  if (isOn(w, "wings") && !w.flags.has("wings") && flatGap(w.hero, WINGS) < WINGS.r && Math.abs(w.hero.y - WINGS.y) < 1) {
    if (own.stood === 0) say(w, "call", WINGS);
    own.stood += dt;
    if (own.stood >= WINGS.waits) {
      w.flags.add("wings");
      say(w, "called", WINGS);
    }
  }
}
