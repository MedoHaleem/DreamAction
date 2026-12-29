/**
 * The rules of a level: the banisher, the nightmares and the way through. No page and no picture, in fixed steps of
 * `STEP`, so that a whole level can be played by a machine (`pilot.ts`). Headings run from +z towards +x; a positive
 * pitch looks down; the hero's y is the floor he stands on. Weapons and cards are the arena's own.
 */
import type { BossPlan } from "./boss";
import { type Bounce, type DiveStep, DODGE, type Hero, HERO, type Mark, type Orders as ArenaOrders, STEP, type V3 } from "../arena/banisher";
import { type Cast, type Spell, SPELLS, UPGRADED_SPELLS } from "../arena/cards";
import { KINDS, type KindTune, type Mood } from "../arena/kinds";
import type { Doing, Shape } from "../arena/shape";
import type { UpgradeId } from "../arena/upgrades";
import type { WeaponName } from "../arena/weapons";
import type { Meeting, MeetState } from "./meet";
import type { CardHappening } from "./new-cards";
import type { Double, NewCards } from "./new-cards-state";
import type { Brink } from "./perfect";
import { castRay, type Floor, footing, type Ground, isClear, type Pose, type Spot, type Walker, type Wall } from "./ground";

export { addDiveBar, DIVE, DIVE_BAR, diveDirection, diveHeight, divePaceOf, divePhase, divePostureHeight, diveSpeed, STEP, stepDiveBar } from "../arena/banisher";
export { isClear } from "./ground";
export interface Orders extends ArenaOrders {
  /** Select a pending upgrade card offered on a section transition. */
  chooseUpgrade?: UpgradeId | null;
}
/** Nothing pressed. */
export const STAND: Orders = { ahead: 0, right: 0, yaw: 0, pitch: 0, aim: false, fire: false, reload: false, dodge: false, sprint: false, weapon: null, cast: null, eye: [0, 1.6, -3] };
export type { DivePhase, DiveState, DiveStep, V3 } from "../arena/banisher";
export type { Floor, FloorBox, FloorRing, Pose, Spot, Wall, WallBox, WallPost } from "./ground";

// ---------- A level, as its blueprint tells it ----------

export const LEVEL_NAMES = ["train", "street", "pharmacy", "rooftops", "stairwell", "bridge", "midnight", "opera", "shuttered"] as const;
export type LevelName = (typeof LEVEL_NAMES)[number];

export const OLD_FOES = ["intruder", "teeth", "phone", "pursuer"] as const;
/** Things of the bedside, the sickroom and the wake. They belong to no one level: each comes up in the dreams that suit it. */
export const NIGHT_TERRORS = [
  "tucked", "warder", "tallow", "eyewall", "latchjaw", "rocker", "wheezer", "stitcher", "wellwalker", "mourner",
  "phoropter", "sootling", "earhorn", "locket", "clacker", "swaddler", "cloche", "formalin", "confessor", "crone",
] as const;
export type NightTerror = (typeof NIGHT_TERRORS)[number];
/** Those that came with the longer nights, one to each level. Any level may have any of them. */
export const NEWCOMERS = {
  train: "porter", street: "kite", pharmacy: "pestle", rooftops: "weathercock", stairwell: "sandglass", bridge: "diver", midnight: "nestdoll", opera: "lustre", shuttered: "doorway",
} as const satisfies Record<LevelName, string>;
export type Newcomer = (typeof NEWCOMERS)[LevelName];
export const NEW_FOES = [
  "conductor", "trunk", "blank", "hound", "queuer", "blister", "washing", "dish", "cuckoo", "winder", "crab", "lampeel", "tin_hussar",
  "stoker", "chair", "wrongname", "cistern", "bell", "leviathan", "marionette",
  "metronome", "horn", "harp", "drum", "masque", "organ", "scream",
  "sleeper", "chimekeeper",
  "porter", "kite", "pestle", "weathercock", "sandglass", "diver", "nestdoll", "lustre", "doorway",
  ...NIGHT_TERRORS,
] as const;
export type NewFoe = (typeof NEW_FOES)[number];
export type FoeName = (typeof OLD_FOES)[number] | NewFoe;

/** One nightmare that comes in a beat. It rises where it is told to; without a y, on the floor there. */
export interface Arrival {
  who: FoeName;
  x: number;
  z: number;
  /** For places that lie above one another, and for whatever flies: its feet. */
  y?: number;
  heading?: number;
  /** Seconds after the beat began; 0 when left out. */
  after?: number;
  /** Not before so few of this beat's are left. */
  left?: number;
  /** For its own rules: whatever they understand. */
  own?: Record<string, unknown>;
}

/** Floors and walls, by name, that come or go. */
export interface Change {
  adds?: readonly string[];
  removes?: readonly string[];
}

/**
 * One idea of a level. It begins when he comes to `at` on the path, or when beat `after` is done, and is over when all of
 * its nightmares have fallen, unless `until` says otherwise. `first` happens as it begins and `then` as it ends: gates.
 */
export interface Beat {
  id: string;
  /** The part it belongs to, counted from 0. */
  part: number;
  at?: number;
  after?: string;
  /** What is new here, and in no other beat of the level: for the blueprint and for whoever tests it. */
  idea: string;
  /** Shown to the player for a moment as it begins. */
  says?: string;
  comes?: readonly Arrival[];
  /** How many of them may be there at once; 5 when left out. */
  most?: number;
  until?: { seconds: number } | { reach: number } | { flag: string } | "now";
  first?: Change;
  then?: Change;
  /** As it begins, the boss whose first bar is empty comes again here, in its next form, and belongs to this beat. */
  turns?: Spot & { heading?: number };
}

/** A gap that he leaps by himself when he runs at it. One way only. */
export interface Leap {
  id?: string;
  from: Spot;
  to: Spot;
  /** Half of how wide the take-off is, across the way; 1 when left out. */
  wide?: number;
  /** Seconds in the air, 0.7 when left out, and how high above the straight line. */
  lasts?: number;
  high?: number;
}
export interface Gift extends Spot {
  /** 30 health, or one star. */
  what: "heart" | "star";
}
export interface PartOf {
  name: string;
  /** Metres along the path where it begins. */
  at: number;
  /** One line under its name. */
  line: string;
  /** A place to go on from after a fall, and no more: no new gift is offered as it begins. */
  plain?: boolean;
}

export interface Level<Own = any> {
  name: LevelName;
  title: string;
  /** Said on the page that chooses a level. */
  about: string;
  parts: readonly PartOf[];
  /** The way through, from the start to the end; corners only. Always on a floor. */
  path: readonly Spot[];
  floors: readonly Floor[];
  walls: readonly Wall[];
  /** Where movers stand at first. */
  movers?: Readonly<Record<string, Pose>>;
  /** Where a mover goes that carries him along the way: corners. */
  rides?: Readonly<Record<string, readonly Spot[]>>;
  /** Named floors and walls that are not there at first. */
  off?: readonly string[];
  leaps?: readonly Leap[];
  gifts?: readonly Gift[];
  beats: readonly Beat[];
  /** Nightmares that come in no beat, because others call them. */
  calls?: readonly FoeName[];
  /** Metres below the last floor under him at which a fall ends; 9 when left out. */
  abyss?: number;
  /** What only this level does: moving things, dangers, statuses. `dt` is slower while Lucid Sight lasts. */
  rules?: {
    create(w: World<Own>): Own;
    step(w: World<Own>, dt: number): void;
  };
  /** The scene in which he meets the boss. */
  meeting?: Meeting;
  /** The scene in which he meets it again in its second form, on the beat that has `turns`. */
  second?: Meeting;
  /** Helps the machine that plays the level where walking on and fighting is not enough. */
  pilot?(w: World<Own>, draft: Orders): Orders;
}

// ---------- Nightmares ----------

export interface FoeTune extends KindTune {
  /** How tall it stands, for walls, cards and the camera. */
  tall: number;
  /** Knows no floor; its rules set `vy`. Walls still hold it, unless it is a `ghost`. */
  flies?: boolean;
  ghost?: boolean;
  /** Stands where it is and is pushed by nobody. */
  rooted?: boolean;
  /** No shot makes it flinch or stagger. */
  heavy?: boolean;
  /** Attacks from afar: at most one of these attacks at a time, and at most two of the others. */
  ranged?: boolean;
}
/** A ball that a shot can meet, in the world. */
export interface Volume extends Spot {
  r: number;
  weak?: boolean;
  /** What a hit there counts, 1 when left out; 0 bounces off. */
  worth?: number;
  /** A piece of a boss that breaks on its own (`BossPlan.pieces`). It is shot like a weak spot, and is left out of the list once it is gone. */
  piece?: string;
}
export interface Blow {
  points: number;
  weak: boolean;
  by: "shot" | "angel" | "stand" | "collapse";
  bypasses?: boolean;
  /** Points that met pieces of a boss, by name. They are not in `points`. */
  pieces?: Readonly<Record<string, number>>;
}

export type ReelKind = "always" | "light" | "open" | "shot" | "never";
export type DeflectReason = "armor" | "firm" | "stone";
export type DeflectVerdict = DeflectReason | { reason: DeflectReason; noPush: true } | true;
export type BarkKind = "alert" | "flank" | "lost" | "answer";
export type AlertLevel = "calm" | "wary" | "alert" | "search";

/** Sensory awareness and last-seen memory for a nightmare. */
export interface SenseState {
  lastSeen: Spot | null;
  seenAt: number;
  awareness: number;
  alert: AlertLevel;
  firsthand: boolean;
  searchTime: number;
  openedFire?: boolean;
}

/** Persistent Context Steering, slot allocation, and commitment state for a nightmare. */
export interface SteerState {
  map?: number[];
  heading?: number;
  tick?: number;
  hazardKey?: number;
  slot?: number;
  commit?: number;
  smoothedVx?: number;
  smoothedVz?: number;
  waitMode?: boolean;
}

export interface AiTraceEntry {
  t: number;
  id: number;
  who: FoeName;
  kind: "mood" | "reject" | "bark" | "teleport";
  from?: string;
  to: string;
  reason: string;
}

/** Ring-buffered observability, coordinator budgets, and 3-tier bark decay state. */
export interface AiDiagnostics {
  trace: AiTraceEntry[];
  maxTrace: number;
  oscillations: number;
  teleports: number;
  deflections: number;
  barks: number;
  attacks: Record<string, number>;
  toggles: Record<number, number[]>;
  barkHistory: Record<string, { count: number; last: number }>;
  nearCadence: number;
  farCadence: number;
  grants: Record<number, number>;
  slots: Record<number, number>;
  lastStep: number;
}

export type DirectorPhase = "buildup" | "sustain" | "fade" | "relax";

/** Frequency-based pacing director with static opt-out. */
export interface DirectorState {
  phase: DirectorPhase;
  intensity: number;
  timer: number;
  peakCount: number;
  lastHealth: number;
  lastProgress: number;
  static: boolean;
}

/** What there is to know of one kind: numbers, where it can be hit, and how it thinks. */
export interface FoeKind {
  tune: FoeTune;
  /** Measured on its model, one entry for each act. */
  shapes: Readonly<Record<string, Shape>>;
  /** Which act its model plays, and how far it is in it. */
  doing(foe: Foe, w: World): Doing;
  /** One step of its mind: sets mood, `vx`, `vz` and, for those that fly, `vy`. Moving it is not its business. */
  think(w: World, foe: Foe, dt: number): void;
  /** As it arrives, with what its arrival says. */
  starts?(w: World, foe: Foe, own: Record<string, unknown>): void;
  /** Points a blow really costs it. It may also answer to the blow here. */
  takes?(w: World, foe: Foe, blow: Blow, way: V3): number;
  /** Whether a blow may make it reel: return `true` to reel normally, or a `DeflectVerdict` to hold stance and emit a deflection event. */
  canReel?(w: World, foe: Foe, blow: Blow, reels: ReelKind): DeflectVerdict;
  /** Instead of the measured shape: balls, for whatever is no upright figure. */
  volumes?(foe: Foe, w: World): readonly Volume[];
  /** How many times larger than its model it is just now; its body has to be drawn as large. 1 when left out. */
  swells?(foe: Foe): number;
  /** Shown to the player as the first of its kind in a level comes. */
  says?: string;
  /** Whether its weak spot is covered just now, so that a shot meets only its body there. */
  veils?(foe: Foe): boolean;
  /** Out of reach of shots, cards and shoulders. */
  aloft?(foe: Foe): boolean;
  /** Seconds until it strikes, or null while it is no danger. Without it: its windup. */
  danger?(foe: Foe): number | null;
  /** Its last moment. */
  falls?(w: World, foe: Foe): void;
  boss?: {
    title: string;
    /** Shares of its health at which it changes: marks on its bar. */
    marks: readonly number[];
    /** Seconds from its fall until the level is won. */
    ends: number;
    /** Its attacks, and how it chooses among them. */
    plan: BossPlan<any>;
    /** When it has more than one bar of health, one after another, each in a form of its own. The first says what `marks` and `tune.health` say. */
    bars?: readonly Bar[];
    /** As it takes its next form: `own.form` says which, and `own.pieces` is empty. */
    turned?(w: World, foe: Foe): void;
  };
}

/** One bar of health of a boss that has several, and what it is like while it is on it. */
export interface Bar {
  title: string;
  health: number;
  marks: readonly number[];
  /** Its numbers and its attacks in this form; those of its kind when left out. */
  tune?: FoeTune;
  plan?: BossPlan<any>;
  /** Nobody is told of it before it is there. */
  secret?: boolean;
}

export interface Foe<Own = any> extends Walker {
  id: number;
  who: FoeName;
  was: Spot;
  heading: number;
  health: number;
  /** For a level: the share of every shot that it feels, 1 when left out. */
  guard?: number;
  mood: Mood;
  /** Seconds in this mood. */
  t: number;
  /** An attack that has a name, as bosses have, and the seconds it is in it. Set it with `strikeUp`. */
  attack: string | null;
  at: number;
  vx: number;
  vz: number;
  /** A push that wears off. */
  kx: number;
  kz: number;
  side: 1 | -1;
  /** Whether this attack has already hurt him. */
  struck: boolean;
  rests: number;
  /** Metres it has come along the way it faces, and its own speed to the front and to its left. */
  way: number;
  pace: { ahead: number; left: number };
  /** The beat it belongs to. */
  beat: string;
  /** Where it arrived, and seconds for which it has had no way to him. */
  home: Spot;
  lost: number;
  /** Optional perception/memory, steering, staggered reaction, and attack-history state. */
  sense?: SenseState;
  steer?: SteerState;
  react?: number;
  lastAttackAt?: number;
  attackStreak?: number;
  /** The golden double it takes for him; seconds it still sleeps; and until when, on his own clock, the light has laid its weak spot bare. */
  fooled?: Double | null;
  asleep?: number;
  lit?: number;
  /** What only its own rules know. */
  own: Own;
}

/** Something thrown or shot at him. */
export interface Bolt extends Spot {
  id: number;
  /** Its look: the creature that throws it draws it, or the page a plain ember ball. */
  kind: string;
  /** Who threw it. */
  by: number;
  was: Spot;
  vx: number;
  vy: number;
  vz: number;
  r: number;
  damage: number;
  t: number;
  lasts: number;
  /** Metres a second it falls faster each second; 0 flies straight. */
  weight: number;
  /** Radians a second by which it turns after him. */
  homes: number;
  /** Shots can break it: points it stands. */
  health: number | null;
  /** What it leaves where it ends. */
  leaves: Omit<Zone, "id" | "t" | "x" | "y" | "z" | "hit"> | null;
  /** Goes through walls and floors. */
  ghost: boolean;
  /** Metres a second by which it throws him back. */
  push: number;
}

/** A place that hurts whoever stands in it. */
export interface Zone extends Spot {
  id: number;
  kind: string;
  by: number;
  /** A circle, or a box with half sizes, turned. A ring hurts only between `inner` and `r`. */
  r?: number;
  inner?: number;
  hw?: number;
  hd?: number;
  turn?: number;
  /** Seconds of warning, and seconds it then lasts. */
  warn: number;
  lasts: number;
  damage: number;
  /** Seconds between two hurts, or null for only one. */
  every: number | null;
  /** How much of his speed is left in it. */
  slows?: number;
  /** How high above the floor it reaches: 1.2 when left out. */
  tall?: number;
  /** Moves by so much a second; its radius grows by so much a second. */
  vx?: number;
  vz?: number;
  grows?: number;
  push?: number;
  t: number;
  /** Seconds since it last hurt him, or null. */
  hit: number | null;
}

// ---------- The banisher ----------

export interface Banisher extends Hero, Walker {
  was: Spot;
  /** A leap over a gap. */
  leap: { over: Leap; t: number; lasts: number } | null;
  /** The last place that held him, for when he falls. */
  steady: Spot & { yaw: number };
  /** Seconds he has been in the air, and how high he was. */
  aired: number;
  fellFrom: number;
  /** Damage that honey still takes for him. */
  shield?: number;
  /** A push that wears off. */
  kx: number;
  kz: number;
  /** How much of his speed he has; whatever slows him sets it anew in every step. */
  slowed: number;
  /** Seconds for which something holds him where he is; a dodge tears it. */
  snared: number;
  /** The share of his speed at which he loads; whatever dulls his hands sets it anew in every step. */
  lulled: number;
  /** Seconds for which cloth lies over his arms, so that he turns at half his speed; a dodge throws it off. */
  draped: number;
  /** Seconds for which his hands shake, so that his shots stray. */
  shaken: number;
  /** Seconds for which he sees clearly only what lies straight ahead. */
  blurred: number;
  /** His shadow is pinned to the floor there: he comes no further from it than `PINNED` until it wears off or a dodge tears it. */
  pinned: (Spot & { t: number }) | null;
  /** Alternating barrel hand when dual-wielding Twin Lamplighters. */
  hand?: "right" | "left";
  /** Shot counter for upgraded Nightlight Meteor Shower volleys. */
  nightlightShots?: number;
  /** Not he himself but a golden double of his, for whoever takes it for him. */
  double?: true;
}

export interface ResonanceArc {
  from: V3;
  to: V3;
}
export interface ChainArc {
  from: V3;
  to: V3;
  hop: number;
}
export interface Sanctuary {
  x: number;
  y: number;
  z: number;
  t: number;
  lasts: number;
  radius: number;
}
export interface Cluster {
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  t: number;
  fuse: number;
  radius: number;
  damage: number;
}

// ---------- What happens ----------

export type Happening =
  | ({ kind: "shot"; weapon: WeaponName; from: V3; more: Mark[]; bounces?: Bounce[]; hand?: "right" | "left"; resonance?: ResonanceArc[]; upgraded?: boolean } & Mark)
  | { kind: "splash"; x: number; y: number; z: number; radius: number }
  | { kind: "cluster"; x: number; y: number; z: number; radius: number }
  | { kind: "switch"; weapon: WeaponName }
  | { kind: "empty" | "reload" | "loaded" | "dodge" | "over" | "won" | "freed" | "leap" | "sight-ends" | "blanket-ends" }
  | { kind: "dive"; step: DiveStep; x: number; y: number; z: number; slowMo: boolean }
  /** The dive he is in was in the last moment: now the blow would have landed. */
  | { kind: "perfect"; x: number; y: number; z: number }
  | { kind: "diveLand"; x: number; y: number; z: number; slowMo: boolean }
  | { kind: "landed"; hard: boolean }
  /** He fell into the depths, and is back where he last stood. */
  | { kind: "fell" }
  | { kind: "hurt"; x: number; y: number; z: number; damage: number }
  | { kind: "rise" | "windup" | "lunge"; who: FoeName; id: number; x: number; y: number; z: number; heading: number }
  /** A nightmare holds its stance against a staggering/flinching blow because of super-armour or stone form. */
  | { kind: "deflect"; who: FoeName; id: number; reason: DeflectReason; x: number; y: number; z: number }
  /** A 3-tier decaying combat callout emitted on mood/awareness transitions so internal intent stays legible. */
  | { kind: "bark"; who: FoeName; id: number; bark: BarkKind; tier: 1 | 2 | 3; x: number; y: number; z: number }
  /** A named attack begins, or strikes. */
  | { kind: "attack"; who: FoeName; id: number; attack: string; blow: boolean; x: number; y: number; z: number }
  /** A piece of a boss breaks. */
  | { kind: "piece"; who: FoeName; id: number; piece: string; x: number; y: number; z: number }
  /** A bar of a boss is empty and another follows, or it is there in its next form. */
  | { kind: "bar"; who: FoeName; id: number; step: "breaks" | "shows"; x: number; y: number; z: number }
  | { kind: "fall"; who: FoeName; id: number; x: number; y: number; z: number; heading: number; way: number; weak: boolean; by: "shot" | "angel" | "embrace" | "stand" | "collapse" | "away" }
  | { kind: "bolt"; bolt: string; what: "thrown" | "burst" | "broken"; x: number; y: number; z: number }
  | { kind: "zone"; zone: string; x: number; y: number; z: number }
  | { kind: "cast"; spell: Spell; x: number; y: number; z: number }
  | { kind: "fizzle"; spell: Spell; why: "lucidity" | "target" | "busy" | "bound" }
  | CardHappening
  /** A card has taken the place of its partner. */
  | { kind: "swap"; spell: Spell }
  | { kind: "land" | "closed" | "collapse-burst"; x: number; y: number; z: number }
  | { kind: "angel-chain"; chains: ChainArc[] }
  | { kind: "blanket-pulse"; x: number; y: number; z: number; radius: number }
  | { kind: "stand-wave"; x: number; y: number; z: number; radius: number }
  | { kind: "upgrade-offer"; choices: UpgradeId[]; part: number }
  | { kind: "upgrade-chosen"; id: UpgradeId }
  | { kind: "gift"; what: Gift["what"]; index: number; x: number; y: number; z: number }
  | { kind: "part"; part: number }
  | { kind: "beat"; beat: string; says: string | null }
  | { kind: "done"; beat: string }
  /** Whatever only one level or one creature has: heard and seen by its own picture. */
  | { kind: "own"; what: string; x: number; y: number; z: number; loud?: number };

export interface CastUp extends Cast {
  y: number;
}
export interface AngelUp extends CastUp {
  chains?: ChainArc[];
}
export interface HugUp extends CastUp {
  id: number;
  who: FoeName;
  extraId?: number | null;
  extra?: { x: number; y: number; z: number; who: FoeName } | null;
}
export interface StandUp extends CastUp {
  secondWave?: boolean;
}
export interface BlanketUp extends CastUp {
  pulseAt?: number;
}
export interface CollapseUp extends CastUp {
  kills: number;
  bossHit?: boolean;
  refunded?: boolean;
  aftershocked?: boolean;
}
export interface BeatState {
  begun: number | null;
  done: number | null;
  queue: Arrival[];
}

export interface World<Own = any> extends Ground, NewCards {
  level: Level<Own>;
  hero: Banisher;
  foes: Foe[];
  bolts: Bolt[];
  zones: Zone[];
  /** Seconds of his own time, and of the dream's, which Lucid Sight slows. */
  time: number;
  dream: number;
  /** Metres he has come along the path, and the furthest so far. */
  s: number;
  most: number;
  part: number;
  beats: Record<string, BeatState>;
  flags: Set<string>;
  /** Gifts already taken, by their place in the list. */
  taken: Set<number>;
  felled: number;
  fired: number;
  landed: number;
  /** Points of health lost so far, for whoever tunes a level. */
  lostHealth: number;
  over: boolean;
  /** Seconds since the last beat was done, or null. */
  won: number | null;
  events: Happening[];
  luck: number;
  ids: number;
  sight: CastUp | null;
  embrace: HugUp | null;
  angel: AngelUp | null;
  stand: StandUp | null;
  blanket: BlanketUp | null;
  collapse: CollapseUp | null;
  /** The six cards he holds. */
  hand: Spell[];
  /** Owned section-transition upgrades, also of cards that he has laid aside. */
  upgrades: Set<UpgradeId>;
  /** Pending 3-card upgrade choices pausing combat until chosen. */
  pendingChoices: UpgradeId[] | null;
  /** Optional flag (used by baseline level-pacing tests) to skip section-transition upgrade offers. */
  skipUpgradeOffer?: boolean;
  /** Lingering golden sanctuary ring from upgraded Stand Tall. */
  sanctuary: Sanctuary | null;
  /** Bouncing clockwork sub-munitions from upgraded Favorite Toy. */
  clusters: Cluster[];
  /** The scene that is on, or null; and whether he has seen it before and fell afterwards. */
  meet: MeetState | null;
  met: boolean;
  /** The same for the scene in which it comes again. */
  returned: boolean;
  /** Optional AI coordinator/observability diagnostics and pacing director state. */
  ai?: AiDiagnostics;
  director?: DirectorState;
  /** He has just dived, and it is not yet known whether that was in the last moment (`perfect.ts`). */
  brink?: Brink | null;
  own: Own;
}

// ---------- For the rules of levels and nightmares ----------

/** Chance that is the same again for the same seed, 0..1. */
export function chance(w: World): number {
  w.luck = (w.luck + 0x6d2b79f5) >>> 0;
  let t = Math.imul(w.luck ^ (w.luck >>> 15), w.luck | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}
export const turnTo = (from: number, to: number): number => Math.atan2(Math.sin(to - from), Math.cos(to - from));
/** Half of the gap closes in every `half` seconds. */
export const near = (from: number, to: number, half: number, dt: number = STEP): number => to + (from - to) * 2 ** (-dt / half);
export const clamp = (v: number, lo: number, hi: number): number => Math.max(lo, Math.min(hi, v));
export const smooth = (from: number, to: number, v: number): number => {
  const k = clamp((v - from) / (to - from), 0, 1);
  return k * k * (3 - 2 * k);
};
/** Whether a clock that goes on by `dt` passes a second in this step. */
export const passes = (t: number, dt: number, when: number): boolean => t < when && t + dt >= when;

export const flatGap = (a: { x: number; z: number }, b: { x: number; z: number }): number => Math.hypot(a.x - b.x, a.z - b.z);
export const headingTo = (a: { x: number; z: number }, b: { x: number; z: number }): number => Math.atan2(b.x - a.x, b.z - a.z);

/** Hurt by nothing: while he dodges or leaps, and for a moment after a blow. */
export const isSafe = ({ dodging, safe, leap }: Banisher): boolean => safe > 0 || leap !== null || (dodging !== null && dodging <= DODGE.safe);

/** The night grows bolder with every upgrade he carries, up to `most` of them: `blow` is how much more each makes a blow cost him. */
export const BOLD = { most: 6, blow: 0.07 } as const;
export const boldness = (w: World): number => {
  // What he has laid aside helps him nothing, and so it costs him nothing.
  let carried = 0;
  for (const id of w.upgrades) if (w.hand.includes(id as Spell) || !(id in SPELLS)) carried++;
  return Math.min(BOLD.most, carried);
};

/** Hurts him, unless he is safe. The answer says whether it did. `safe` is how long nothing else hurts him then: less for what burns on. */
export function hurt(w: World, damage: number, from: { x: number; y?: number; z: number }, push = 0, safe: number = HERO.safe): boolean {
  const { hero } = w;
  if (hero.double) return hurtDouble(w, hero, damage, from);
  if (isSafe(hero) || w.over || w.won !== null) return false;
  const armor = w.blanket ? (w.blanket.upgraded ? UPGRADED_SPELLS.blanket.armor : SPELLS.blanket.armor) : 1;
  const comes = damage * armor * (1 + BOLD.blow * boldness(w));
  // A blow stills the warm milk; honey takes what it can before he feels anything.
  if (w.milk) w.milk.still = SPELLS.milk.hush;
  const held = Math.min(hero.shield ?? 0, comes);
  if (held > 0) hero.shield = hero.shield! - held;
  const dealt = comes - held;
  hero.health = Math.max(0, hero.health - dealt);
  w.lostHealth += dealt;
  hero.safe = safe;
  if (push) shove(w, from, push);
  w.events.push({ kind: "hurt", x: from.x, y: from.y ?? hero.y + 1, z: from.z, damage: dealt });
  return true;
}
/** The blow was meant for him, and a golden double has taken it. */
function hurtDouble(w: World, body: Banisher, damage: number, from: { x: number; y?: number; z: number }): boolean {
  if (body.safe > 0 || body.health <= 0) return false;
  body.health -= damage;
  body.safe = 0.25;
  w.events.push({ kind: "card", spell: "walker", what: "hurt", x: (body.x * 3 + from.x) / 4, y: body.y + 1.2, z: (body.z * 3 + from.z) / 4 });
  return true;
}
/** Throws him away from a place. */
export function shove(w: World, from: { x: number; z: number }, speed: number): void {
  const { hero } = w;
  const way = headingTo(from, hero);
  [hero.kx, hero.kz] = [Math.sin(way) * speed, Math.cos(way) * speed];
}
/** Draws him towards a place at so many metres a second, for as long as it is called in every step; never over an edge. */
export function drawIn(w: World, to: { x: number; z: number }, speed: number): void {
  const { hero } = w;
  if (isSafe(hero) || !hero.on || hero.diving) return;
  const way = headingTo(hero, to);
  const [sin, cos] = [Math.sin(way), Math.cos(way)];
  if (!footing(w, { x: hero.x + sin * 0.7, y: hero.y, z: hero.z + cos * 0.7 }, 0.6)) return;
  if (hero.kx * sin + hero.kz * cos < speed) [hero.kx, hero.kz] = [sin * speed, cos * speed];
}
/** How far from the pin a pinned shadow lets him go, in metres, and how much of his turning is left under cloth. */
export const PINNED = 3;
export const DRAPED = 0.5;
export function heal(w: World, points: number): void {
  w.hero.health = Math.min(HERO.health, w.hero.health + points);
}

export function recordMoodTransition(w: World, foe: Foe, prev: Mood, next: Mood, reason = "mood", fromBlow = false): void {
  const ai = w.ai;
  if (!ai || prev === next) return;
  const last = ai.trace.at(-1);
  if (last && last.kind === "mood" && last.t === w.time && last.id === foe.id && last.to === next) return;
  if (ai.maxTrace > 0) {
    while (ai.trace.length >= ai.maxTrace) ai.trace.shift();
    ai.trace.push({ t: w.time, id: foe.id, who: foe.who, kind: "mood", from: prev, to: next, reason });
  }
  const isDamageInterrupt = fromBlow || next === "flinch" || next === "stagger" || prev === "flinch" || prev === "stagger";
  const isForwardAttack =
    (prev === "rise" && next === "chase") || (prev === "windup" && next === "lunge") || (prev === "lunge" && next === "rest");
  if (isDamageInterrupt || isForwardAttack) return;
  const times = (ai.toggles[foe.id] ??= []);
  times.push(w.time);
  while (times.length > 0 && w.time - times[0]! > 1) times.shift();
  if (times.length > 3) ai.oscillations++;
}

export function moodOf(foe: Foe, mood: Mood, reason?: string, w?: World, fromBlow = false): void {
  const prev = foe.mood;
  [foe.mood, foe.t, foe.struck] = [mood, 0, false];
  if (w) recordMoodTransition(w, foe, prev, mood, reason ?? "mood", fromBlow);
}
/** Unified seconds-until-impact danger calculation shared by threat indicators and pilot bots. */
export function dangerOf(
  foe: Foe,
  kind: Pick<FoeKind, "tune" | "danger" | "boss">,
  hero: Spot,
  { includeLunge = false }: { includeLunge?: boolean } = {},
): number | null {
  if (kind.danger) return kind.danger(foe);
  if (foe.mood === "windup") {
    const gap = flatGap(foe, hero);
    if (!kind.boss && gap > kind.tune.near + 2) return null;
    const travel = kind.tune.ranged ? 0 : Math.max(0, gap - kind.tune.reach) / Math.max(1, kind.tune.lungeSpeed);
    return kind.tune.windup - foe.t + travel;
  }
  if (includeLunge && foe.mood === "lunge" && !kind.tune.ranged && !foe.struck) return 0;
  return null;
}
const told = (foe: Foe): { who: FoeName; id: number; x: number; y: number; z: number; heading: number } => ({ who: foe.who, id: foe.id, x: foe.x, y: foe.y, z: foe.z, heading: foe.heading });
export const tell = (w: World, kind: "rise" | "windup" | "lunge", foe: Foe): void => void w.events.push({ kind, ...told(foe) });
/** Begins an attack that has a name: `attack` is its act, `at` the seconds in it. End it with `strikeUp(w, foe, null)`. */
export function strikeUp(w: World, foe: Foe, attack: string | null): void {
  [foe.attack, foe.at, foe.struck] = [attack, 0, false];
  if (attack !== null) w.events.push({ kind: "attack", attack, blow: false, who: foe.who, id: foe.id, x: foe.x, y: foe.y, z: foe.z });
}
/** Says that it strikes now, for sound, dust and shaking; at a place of its own, if it has one. */
export const blow = (w: World, foe: Foe, at: Spot = foe): void => void w.events.push({ kind: "attack", attack: foe.attack ?? "", blow: true, who: foe.who, id: foe.id, x: at.x, y: at.y, z: at.z });

/** A point of a creature's own metres, in the world: `ahead` of it, to its `left`, and `up`. */
export const ahead = (foe: { x: number; y: number; z: number; heading: number }, forth: number, left = 0, up = 0): Spot => ({
  x: foe.x + Math.sin(foe.heading) * forth + Math.cos(foe.heading) * left, y: foe.y + up, z: foe.z + Math.cos(foe.heading) * forth - Math.sin(foe.heading) * left,
});

/** Whether it sees him: breast to breast, past walls and floors. */
export const sees = (w: World, a: Spot, b: Spot, up = 1.2): boolean => isClear(w, [a.x, a.y + up, a.z], [b.x, b.y + 1.2, b.z]);

/** Something thrown at him. What is left out is a plain ball that flies straight for four seconds. */
export function throwBolt(w: World, foe: Foe, from: Spot, way: { vx: number; vy: number; vz: number }, more: Partial<Bolt> & { kind: string; damage: number }): Bolt {
  const bolt: Bolt = {
    id: w.ids++, by: foe.id, r: 0.25, t: 0, lasts: 4, weight: 0, homes: 0, health: null, leaves: null, ghost: false, push: 0,
    ...more, ...way, x: from.x, y: from.y, z: from.z, was: { ...from },
  };
  w.bolts.push(bolt);
  w.events.push({ kind: "bolt", bolt: bolt.kind, what: "thrown", x: from.x, y: from.y, z: from.z });
  return bolt;
}
/** The speed that brings something from one place to another: straight at `speed`, or in a bow that takes `seconds`. */
export function aimAt(from: Spot, to: Spot, speed: number): { vx: number; vy: number; vz: number } {
  const [dx, dy, dz] = [to.x - from.x, to.y - from.y, to.z - from.z];
  const k = speed / (Math.hypot(dx, dy, dz) || 1);
  return { vx: dx * k, vy: dy * k, vz: dz * k };
}
export const lob = (from: Spot, to: Spot, seconds: number, weight: number): { vx: number; vy: number; vz: number } => ({
  vx: (to.x - from.x) / seconds, vy: (to.y - from.y) / seconds + (weight * seconds) / 2, vz: (to.z - from.z) / seconds,
});
/** Where he will be in so many seconds if he goes on as he does; `share` of it, for a fair aim. */
export const leadOn = ({ hero }: World, seconds: number, share = 0.6): Spot => ({ x: hero.x + hero.vx * seconds * share, y: hero.y, z: hero.z + hero.vz * seconds * share });

/** Lays a danger on the floor. It warns first, and then hurts whoever stands in it. */
export function layZone(w: World, by: Foe | null, at: Spot, more: Partial<Zone> & { kind: string; warn: number; lasts: number; damage: number }): Zone {
  const zone: Zone = { id: w.ids++, by: by?.id ?? -1, every: null, ...more, x: at.x, y: at.y, z: at.z, t: 0, hit: null };
  w.zones.push(zone);
  return zone;
}
/** Whether a place on the floor lies within a zone, `r` more being near enough. */
export function inZone(zone: Zone, at: Spot, r = 0): boolean {
  if (at.y > zone.y + (zone.tall ?? 1.2) || at.y < zone.y - 0.8) return false;
  const [dx, dz] = [at.x - zone.x, at.z - zone.z];
  if (zone.r !== undefined) {
    const far = Math.hypot(dx, dz);
    return far < zone.r + r && far > (zone.inner ?? -9) - r;
  }
  const [c, s] = [Math.cos(zone.turn ?? 0), Math.sin(zone.turn ?? 0)];
  return Math.abs(dx * c - dz * s) < (zone.hw ?? 0) + r && Math.abs(dx * s + dz * c) < (zone.hd ?? 0) + r;
}

/** The floor under a place, or the place's own height where there is none. */
export const floorAt = (w: World, at: Spot, up = 0.6): number => footing(w, at, up)?.y ?? at.y;

/** What a level has hung up to be shot at, and nobody has thrown: it harms nobody who touches it, and no card clears it away. */
export const isMark = ({ by, damage }: Bolt): boolean => by < 0 && damage === 0;

/** The dream does not let him fall for ever: it sets him down there, and that costs something. */
export function setBack(w: World, { x, y, z }: Spot, costs: number): void {
  const { hero } = w;
  if (hero.double) return;
  Object.assign(hero, { x, y, z, vx: 0, vz: 0, vy: 0, kx: 0, kz: 0, dodging: null, diving: null, sprinting: false, leap: null, aired: 0, fellFrom: y, was: { x, y, z } });
  hero.on = footing(w, hero, 1)?.floor ?? null;
  // Once the night is won nothing hurts him any more, not even the edge.
  if (w.won === null) {
    hero.health = Math.max(0, hero.health - costs);
    w.lostHealth += costs;
  }
  hero.safe = 1.5;
  w.events.push({ kind: "fell" });
}

/** How much faster than it set off a ride comes back for whoever it has left behind. */
export const FETCHES = 2;
/** Has a ride gone without him? Then he stands somewhere else, and nearer to where it begins than to where it ends. Not while he is in the air: he may yet come down on it. */
export function isLeftBy(w: World, movers: readonly string[], from: Spot, to: Spot): boolean {
  const { hero } = w;
  if (hero.on === null || hero.leap !== null || movers.includes(hero.on.mover ?? "")) return false;
  const gap = (at: Spot): number => Math.hypot(hero.x - at.x, hero.y - at.y, hero.z - at.z);
  return gap(from) < gap(to);
}
/** Metres to the first wall or floor that way. */
export const roomTo = (w: World, from: Spot, way: V3, range: number): number => castRay(w, [from.x, from.y, from.z], way, range).far;

// ---------- The way through ----------

interface Leg {
  from: Spot;
  to: Spot;
  s: number;
  long: number;
}
const legs = new WeakMap<readonly Spot[], Leg[]>();
function legsOf(path: readonly Spot[]): Leg[] {
  let list = legs.get(path);
  if (!list) {
    let s = 0;
    list = path.slice(1).map((to, i) => {
      const from = path[i]!;
      const leg = { from, to, s, long: Math.hypot(to.x - from.x, to.y - from.y, to.z - from.z) };
      s += leg.long;
      return leg;
    });
    legs.set(path, list);
  }
  return list;
}
export const lengthOf = (level: Level): number => {
  const last = legsOf(level.path).at(-1)!;
  return last.s + last.long;
};
/** The place so many metres along the path, and which way the path goes there. */
export function pathAt(level: Level, s: number): Spot & { heading: number } {
  const list = legsOf(level.path);
  const { from, to, s: start, long } = list.find((leg) => s <= leg.s + leg.long) ?? list.at(-1)!;
  const k = clamp((s - start) / (long || 1), 0, 1);
  return { x: from.x + (to.x - from.x) * k, y: from.y + (to.y - from.y) * k, z: from.z + (to.z - from.z) * k, heading: headingTo(from, to) };
}
/** Metres along the path of the place on it that is nearest; only looks `around` metres about `about`, when told. */
export function alongPath(level: Level, at: Spot, about?: number, around = 14): number {
  let [best, least] = [about ?? 0, Infinity];
  for (const { from, to, s, long } of legsOf(level.path)) {
    if (about !== undefined && (s > about + around || s + long < about - around)) continue;
    const [dx, dy, dz] = [to.x - from.x, to.y - from.y, to.z - from.z];
    const k = clamp(((at.x - from.x) * dx + (at.y - from.y) * dy + (at.z - from.z) * dz) / (long * long || 1), 0, 1);
    const far = Math.hypot(at.x - from.x - dx * k, (at.y - from.y - dy * k) * 1.5, at.z - from.z - dz * k);
    if (far < least) [best, least] = [s + long * k, far];
  }
  return best;
}

/** Numbers that the arena's own nightmares have in common, to begin a tune from. */
export const PLAIN: KindTune = { ...KINDS.intruder };
