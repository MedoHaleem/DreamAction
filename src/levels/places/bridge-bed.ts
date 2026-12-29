import type { Orders } from "../../arena/banisher";
import { type Beat, flatGap, type Floor, type Foe, type Gift, headingTo, layZone, moodOf, smooth, type Spot, type Wall, type World } from "../world";
import { deck, rail, slopeTo, slopeX } from "./bridge-build";
import { type BridgeOwn, PART, say } from "./bridge-plan";
import { BOW } from "./bridge-ships";
import { at, TOWER } from "./bridge-way";

/**
 * The bed of the river between the steamer and the lighthouse. The river goes out for some seconds and bares it, and comes back:
 * what made him hide on the bridge says run here. Two humps, the ladder and the rock are where he waits.
 *
 * Floors that go: `bed`, all of it at once, as the water comes; whoever stands on it is taken, and comes out on the last hump.
 * Zones: `arch`, where the serpent's back comes down.
 * It says: `ebb-draws` as the river goes back, `bed-bare` when he can go, `bed-floods` a warning before it comes, `bed-under`.
 */

export const BED = -2.6;
const LOW = -1.75;
export const HUMPS = [{ x: 58.5, y: -1.3, z: 17.5 }, { x: 57.5, y: -1.3, z: 31 }] as const;
export const HUMP = { y: -1.3, r: 2.4 } as const;
/** Shells as big as tubs lie on three banks beside the way. */
export const BANKS = [{ x: 62.7, z: 23.2 }, { x: 55, z: 24.6 }, { x: 62.9, z: 27.4 }] as const;
/** Seconds: it stays in, draws back, is out, and warns before it is back. */
export const EBB = { stays: 3.6, draws: 1.2, out: 5.4, warns: 1.3 } as const;
/** Where the serpent lies across the way, and how it is turned. */
export const ARCH = { x: 55.4, z: 34.4, turn: -0.98, hw: 2.4, hd: 1.3, damage: 14 } as const;

const ROCK: Spot = { x: 50.4, y: TOWER.foot, z: 42.6 };
const FOOT: Spot = { x: 53.4, y: BED, z: 37.4 };
const share = (LOW - BED) / (ROCK.y - BED);
const MIDDLE: Spot = { x: FOOT.x + (ROCK.x - FOOT.x) * share, y: LOW, z: FOOT.z + (ROCK.z - FOOT.z) * share };
export const RAMP = { x0: BOW.x1, x1: 57.4, z0: 3.4, z1: 6.4 } as const;
/** A bank of gravel at its foot, ankle deep, where he waits for the river to go. */
export const SHOAL = { x0: 56.8, x1: 60.2, z0: 2.6, z1: 7.4 } as const;

export const bedFloors: readonly Floor[] = [
  // Off the bow over her fallen mast and planks, whose end is under water.
  slopeX(RAMP.x0, RAMP.x1, RAMP.z0, RAMP.z1, BOW.y, LOW - BOW.y), deck(SHOAL.x0, SHOAL.x1, SHOAL.z0, SHOAL.z1, LOW, { tag: "hump" }), deck(SHOAL.x0 - 0.8, SHOAL.x1 + 0.8, SHOAL.z0 - 0.8, SHOAL.z1 + 0.8, (LOW + BED) / 2, { id: "bed", tag: "bed" }),
  deck(52.4, 66, 6.4, 33.4, BED, { id: "bed", tag: "bed" }), deck(55.4, 66, 0.8, 6.4, BED, { id: "bed", tag: "bed" }), deck(49.4, 63, 33.4, 40, BED, { id: "bed", tag: "bed" }),
  ...HUMPS.flatMap(({ x, z }): Floor[] => [
    { shape: "ring", x, z, r0: 0, r1: HUMP.r, y: HUMP.y, tag: "hump" }, { shape: "ring", x, z, r0: 0, r1: HUMP.r + 0.6, y: HUMP.y - 0.43, tag: "hump" }, { shape: "ring", x, z, r0: 0, r1: HUMP.r + 1.2, y: HUMP.y - 0.87, id: "bed", tag: "bed" },
  ]),
  ...BANKS.map(({ x, z }): Floor => ({ shape: "ring", x, z, r0: 0, r1: 1.3, y: BED + 0.5, tag: "mussels" })),
  slopeTo(FOOT, MIDDLE, 1.7, { id: "bed", tag: "bed" }), slopeTo(MIDDLE, ROCK, 1.7),
];
export const bedWalls: readonly Wall[] = [
  rail(RAMP.x0, RAMP.x0 + 0.9, RAMP.z0, RAMP.z0, BOW.y), rail(RAMP.x0, RAMP.x0 + 0.9, RAMP.z1, RAMP.z1, BOW.y),
  // Two anchors lie on the bed, and an old pile of the first bridge stands in it.
  { shape: "post", x: 62.6, z: 10.4, r: 0.7, low: BED, high: 0.4, tag: "pile" }, { shape: "post", x: 54, z: 19.6, r: 0.6, low: BED, high: -0.2, tag: "pile" }, { shape: "post", x: 62.4, z: 30.2, r: 0.7, low: BED, high: 0.6, tag: "pile" },
];
export const bedGifts: readonly Gift[] = [];
export const bedBeats: readonly Beat[] = [
  { id: "ebb", part: PART.bed, at: at("ladder", -1), idea: "The river goes out and bares its bed for five seconds: what made him hide on the bridge now says run.", says: "The river ebbs for five seconds—sprint across the bared mud!", until: { reach: at("hump1", -2.4) } },
  {
    id: "mussels", part: PART.bed, after: "ebb", at: at("hump1", -2.4), idea: "Between the two humps lie shells as big as tubs, and three of them are Silver-Cloches: they lift their lids only while the river is out.", says: "Wait on the high humps—those giant shells open at low water.",
    comes: BANKS.map(({ x, z }, i) => ({ who: "cloche" as const, x, z, y: BED + 0.5, after: [0.3, 0.9, 6][i]! })),
  },
  { id: "under-the-arch", part: PART.bed, after: "mussels", at: at("hump2", -2), idea: "The Leviathan itself lies across the way, half asleep, one coil like a gate: when the river goes out its back stands clear of the ground, and he runs under it.", says: "It arches across the path—slip beneath its coils before the flood!", until: { reach: at("rock", -2.6) } },
];

export interface BedOwn {
  phase: "in" | "draws" | "out" | "back";
  t: number;
}
export const bedOwn = (): BedOwn => ({ phase: "in", t: EBB.stays - 1.4 });
/** 0 with the river in, 1 while the bed lies bare: for its picture and for the serpent's back. */
export function baredOf({ phase, t }: BedOwn): number {
  if (phase === "draws") return smooth(0, EBB.draws, t);
  return phase === "out" ? 1 : phase === "back" ? 1 - 0.25 * smooth(0, EBB.warns, t) : 1 - smooth(0, 0.35, t);
}

const LASTS = { in: EBB.stays, draws: EBB.draws, out: EBB.out - EBB.warns, back: EBB.warns } as const;
const NEXT = { in: "draws", draws: "out", out: "back", back: "in" } as const;
export function moveBed(w: World<BridgeOwn>, dt: number): void {
  const { hero, own: { bed } } = w;
  const here = w.part === PART.bed || (w.part === PART.graveyard && hero.x > BOW.x0);
  if (!here) return;
  bed.t += dt;
  if (bed.t >= LASTS[bed.phase]) {
    Object.assign(bed, { phase: NEXT[bed.phase], t: 0 });
    if (bed.phase === "draws") say(w, "ebb-draws", { x: 60, y: -1.6, z: hero.z });
    if (bed.phase === "out") {
      w.off.delete("bed");
      say(w, "bed-bare", { x: hero.x, y: BED, z: hero.z + 3 });
    }
    if (bed.phase === "back") {
      say(w, "bed-floods", { x: 64, y: BED, z: hero.z });
      if (hero.z > HUMPS[1].z - 4) layZone(w, null, { x: ARCH.x, y: BED, z: ARCH.z }, { kind: "arch", hw: ARCH.hw, hd: ARCH.hd, turn: ARCH.turn, warn: EBB.warns, lasts: 0.2, damage: ARCH.damage, tall: 2.4 });
    }
    if (bed.phase === "in") {
      say(w, "bed-under", { x: hero.x, y: -1.6, z: hero.z });
      sweeps(w);
    }
  }
  for (const foe of w.foes) if (foe.beat === "mussels") lies(foe, bed);
}
/** The water takes along what is on the ground: he comes out on the hump behind him, and they on their banks. */
function sweeps(w: World<BridgeOwn>): void {
  for (const foe of w.foes) if (foe.beat === "mussels" && foe.on?.id === "bed") {
    Object.assign(foe, { ...foe.home, was: { ...foe.home }, kx: 0, kz: 0 });
    foe.on = null;
    moodOf(foe, "rise");
  }
  w.off.add("bed");
}
/** Under water they keep their lids shut, and wait. */
function lies(foe: Foe, { phase, t }: BedOwn): void {
  const under = phase === "in" || phase === "draws";
  foe.guard = under ? 0.4 : 1;
  if (!under || foe.mood === "rise" || foe.mood === "held" || foe.mood === "stagger" || foe.on?.tag === "hump") return;
  if (foe.mood !== "rest") moodOf(foe, "rest");
  [foe.t, foe.rests] = [1, 1.1 + LASTS[phase] - t];
}

/** Metres to where he can stand next, and whether there is time for them. */
const STOPS: readonly Spot[] = [{ x: 58.8, y: LOW, z: 6.6 }, HUMPS[0], HUMPS[1], MIDDLE, ROCK];
export function pilotBed(w: World<BridgeOwn>, draft: Orders): Orders | null {
  const { hero, own: { bed } } = w;
  if (w.part !== PART.bed || hero.leap || hero.z > ROCK.z - 0.6) return null;
  const walks = (to: Spot): Orders => {
    const d = headingTo(hero, to) - draft.yaw;
    return { ...draft, ahead: Math.cos(d), right: -Math.sin(d), aim: false, dodge: false };
  };
  const on = hero.on?.id === "bed";
  const next = hero.z < 15 ? 1 : hero.z < HUMPS[1].z - 2.5 ? 2 : 3;
  const left = bed.phase === "out" ? LASTS.out - bed.t + LASTS.back : bed.phase === "back" ? LASTS.back - bed.t : 0;
  if (on) return walks(next === 3 ? (flatGap(hero, MIDDLE) < 0.8 ? ROCK : MIDDLE) : STOPS[next]!);
  // Wherever somebody still lies in wait for him it shoots first.
  if (w.foes.some((foe) => foe.beat === "mussels") && next === 2) return flatGap(hero, HUMPS[0]) > 1.8 ? { ...walks(HUMPS[0]), aim: draft.aim } : draft;
  if (hero.y > LOW + 0.1 && hero.x < RAMP.x1 && hero.z < 7) return walks({ x: RAMP.x1 + 0.4, y: LOW, z: 4.9 });
  if (next === 3 && flatGap(hero, MIDDLE) < 4 && hero.on?.tag === undefined) return walks(ROCK);
  const to = STOPS[next]!;
  if (left > flatGap(hero, to) / 4.4 + 0.3) return walks(to);
  // It waits at the edge that looks the way it will go.
  const from = next === 1 ? STOPS[0]! : HUMPS[next - 2]!;
  const way = headingTo(from, to);
  const edge = next === 1 ? from : { x: from.x + Math.sin(way) * 1.9, y: from.y, z: from.z + Math.cos(way) * 1.9 };
  return flatGap(edge, hero) < 0.35 ? { ...draft, ahead: 0, right: 0, dodge: false } : walks(edge);
}
