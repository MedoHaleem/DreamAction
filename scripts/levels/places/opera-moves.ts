import { Matrix4 } from "three";
import type { House } from "../../../src/levels/places/opera";
import { LEAP } from "../../../src/levels/places/opera-below";
import { ballAt, sackAt } from "../../../src/levels/places/opera-thunder";
import { fallOf } from "../../../src/levels/places/opera-tools";
import { CHAMBER, CROWN, DEG, FLATS, FORESTS, GATES, HOUSE, HUNG, LIFT, LIFT_GATE, S, SACKS, THUNDER, TROUGHS, VEILS, WEIGHTS } from "../../../src/levels/places/opera-plan";
import type { Happening, Pose, World, Zone } from "../../../src/levels/world";
import { hex, PaintMesh, type Rgb, type Vec3 } from "../../../src/ui/campaign/town/mesh";
import type { Mood } from "../mood";
import type { Kit, Place, Scene, Thing } from "../things";
import { aboveMoves } from "./opera-above-moves";
import { belowMoves } from "./opera-below-moves";
import { beyondMoves } from "./opera-beyond-moves";
import { mass, stageBoards, troughs, wheel } from "./opera-chamber";
import { flat, turntable } from "./opera-dance";
import { bellows, mirror, showTargets } from "./opera-targets";
import { FACES, shard, shardAt, SHARDS } from "./opera-house";
import { around, chandelier, fine, frameAt, L, type Look, mask, orb, silk, tint } from "./opera-kit";

/** All in the opera house that moves, comes, falls or listens. */

const { sin, cos, PI, max, min, abs, floor, hypot } = Math;
const [EMBER, AMBER, GOLD, BREATH] = [hex("#ff4a22"), hex("#ffb02e"), hex("#ffd75e"), hex("#cdb2ff")];
const clamp = (v: number, low = 0, high = 1): number => max(low, min(high, v));
const smooth = (a: number, b: number, v: number): number => {
  const k = clamp((v - a) / (b - a));
  return k * k * (3 - 2 * k);
};

type Air = Partial<Omit<Mood, "sky">>;
const [FOYER, GALLERY, MACHINES, DANCE_, ORGAN]: readonly Air[] = [
  { air: "#4a2742", below: "#6a4657", above: "#8a78a4", moon: "#c9a9d0" },
  { air: "#243059", below: "#4c4a72", above: "#6d80bd", moon: "#a9bdf0", haze: { clear: 24, each: 0.008, most: 0.72 } },
  { air: "#3a2230", below: "#5c4245", above: "#6a6488", moon: "#a08fb4", haze: { clear: 14, each: 0.02, most: 0.85 } },
  { air: "#6a4563", below: "#806574", above: "#a897c4", moon: "#ead2dc" },
  { air: "#38245c", below: "#59477a", above: "#8073bd", moon: "#bfaef2" },
];
const [LAMPLIT, CANAL, STALLS, BOOKS, STORM, STORE, DARK, HIGH, FLIES]: readonly Air[] = [
  { air: "#4d3150", below: "#6e5262", above: "#8d80aa", moon: "#d0b6d6" },
  { air: "#1b4455", below: "#41707a", above: "#6aa9b4", moon: "#a6e2e2", haze: { clear: 20, each: 0.012, most: 0.74 } },
  { air: "#2f2350", below: "#5d3f58", above: "#7768a8", moon: "#b7a2e2", haze: { clear: 20, each: 0.01, most: 0.76 } },
  { air: "#33302e", below: "#5f5040", above: "#73788e", moon: "#b4bccb", haze: { clear: 20, each: 0.012, most: 0.76 } },
  { air: "#122c44", below: "#2a4a60", above: "#4a7ba0", moon: "#9ecbee", haze: { clear: 18, each: 0.014, most: 0.8 } },
  { air: "#3b2a2a", below: "#5e4a40", above: "#6f6d86", moon: "#b6a8a8", haze: { clear: 18, each: 0.013, most: 0.78 } },
  { air: "#22183c", below: "#443058", above: "#5c4a80", moon: "#9684c4", haze: { clear: 16, each: 0.016, most: 0.84 } },
  { air: "#2a3766", below: "#4c5486", above: "#7f92d0", moon: "#bccdf6", haze: { clear: 30, each: 0.006, most: 0.7 } },
  { air: "#2c2347", below: "#50405a", above: "#74689c", moon: "#b9a9d8", haze: { clear: 24, each: 0.008, most: 0.74 } },
];
/** The light of each part. The last is the boss's own: her scene leads it. */
/** When the beam has gone out, the Lustres are all the light there is. */
const [LAMPS_OUT, GLOOM] = [10, { air: "#0b0818", below: "#17112a", above: "#1b1536", moon: "#2a234a", haze: { clear: 5, each: 0.075, most: 0.9 } }] as const;
const MOODS = [FOYER!, GALLERY!, LAMPLIT!, CANAL!, STALLS!, MACHINES!, DANCE_!, BOOKS!, STORM!, STORE!, DARK!, ORGAN!, ORGAN!, HIGH!, FLIES!, {}] as const;
/** The cloth of the curtains, by part. */
type Cloth = readonly [Look, Look, Look];
const [RED, BLUE, SACK, ROSE, VIOLET]: readonly Cloth[] = [
  [L.wine, L.crimson, tint(L.scarlet, 0.92)], [tint(L.navy, 0.9), L.blue, tint(L.sky, 0.82)], [tint(L.sack, 0.5), tint(L.sack, 0.74), tint(L.sack, 0.98)],
  [tint(L.rose, 0.72), L.rose, L.blush], [L.plum, L.violet, tint(L.lilac, 0.95)],
];
const CLOTHS = [RED!, BLUE!, RED!, BLUE!, RED!, SACK!, ROSE!, SACK!, BLUE!, SACK!, ROSE!, VIOLET!, VIOLET!, BLUE!, SACK!, RED!] as const;
const LAST = CLOTHS.length - 1;

const OWN_ZONES: readonly string[] = ["sweep", "claps", "scale", "trumpet"];

export function moves(kit: Kit): ReturnType<NonNullable<Place["create"]>> {
  const { quick } = kit;
  const of = (build: (m: PaintMesh) => void, most = 1): Thing => {
    const mesh = new PaintMesh();
    build(mesh);
    return kit.thing(mesh, most);
  };
  const all: Thing[] = [];
  const keep = (thing: Thing): Thing => (all.push(thing), thing);

  // Curtains, two metres of cloth each, stretched to their width.
  const partOf = new Map(kit.level.beats.map(({ id, part }) => [`silk-${id}`, part]));
  const silks = CLOTHS.map((cloth) => keep(of((m) => silk(m, 1, 6, 15, cloth, { stretch: 4.6 }), 3)));

  // The lift: boards in an iron frame, a rail with chains, and the drum of its brake.
  const lift = keep(of((m) => {
    const { hw, hd } = LIFT;
    const ids = [m.freshId(), m.freshId()];
    for (let i = 0; i < 20; i++) m.box(-hw + ((i + 0.5) * hw) / 10, -0.14, 0, hw / 10 - 0.03, 0.14, hd * 2, { ...tint(L.pine, 0.72 + 0.1 * (i % 2)), id: ids[i % 2]! }, "");
    for (const s of [-1, 1]) {
      m.box(s * (hw - 0.08), -0.4, 0, 0.18, 0.42, hd * 2, L.iron, "");
      m.box(0, -0.4, s * (hd - 0.08), hw * 2, 0.42, 0.18, L.iron, "");
      for (let i = 0; i < 9; i++) m.turnedBox(s * (hw - 0.42), 0.004, -hd + 0.8 + i * 1.3, 0.22, 0.008, 0.9, s * 0.7, i % 2 ? L.brass : L.ink);
      for (const z of [-4.6, 4.6]) {
        m.bar([s * 5.1, 0, z], [s * 5.1, 17, z], 0.05, L.rope, 5);
        m.lathe(s * 5.1, 0, z, [[0.24, 0], [0.24, 0.12], [0.12, 0.2], [0.12, 0.5]], L.iron, 9);
        orb(m, s * 5.1, 2.1, z, 0.17, L.lamp, 8);
        around(5, (a) => m.bar([s * 5.1 + sin(a) * 0.22, 1.86, z + cos(a) * 0.22], [s * 5.1 + sin(a) * 0.12, 2.42, z + cos(a) * 0.12], 0.018, L.iron, 3));
      }
      for (let i = 0; i < 4; i++) m.bar([s * 5.5, 0, -4.2 + i * 2.8], [s * 5.5, 1, -4.2 + i * 2.8], 0.04, L.iron);
      m.bar([s * 5.5, 1, -5.6], [s * 5.5, 1, 5.6], 0.04, L.brass);
    }
    for (const [a, b] of [[-1, 1], [1, -1]] as const) m.bar([a * 2.2, 0.012, -2.2], [b * 2.2, 0.012, 2.2], 0.05, L.brass, 3);
    m.wire(Array.from({ length: 29 }, (_, i): Vec3 => [3.1 * sin((i * PI) / 14), 0.014, 3.1 * cos((i * PI) / 14)]), 0.05, L.brass);
  }));
  const lattice = keep(of((m) => {
    for (let i = 0; i < 12; i++) for (const s of [-1, 1]) m.bar([-5.7 + i * 0.95, s > 0 ? 0 : 3.6, 0], [-5.7 + (i + 1) * 0.95, s > 0 ? 3.6 : 0, 0], 0.03, L.brass, 4);
    for (const y of [0.05, 3.6]) m.box(0, y, 0, 11.5, 0.12, 0.14, L.iron, "");
  }));

  // The dancing floor and what rises out of it.
  const revolve = keep(of(turntable));
  const flats = FLATS.map(({ hw, high }, i) => keep(of((m) => flat(m, i, hw, high))));
  const sacks = keep(of((m) => {
    const low = -SACKS[0]!.long;
    m.bar([0, 0, 0], [0, low + 0.85, 0], 0.045, L.rope, 5);
    m.lathe(0, low, 0, [[0, -0.66], [0.42, -0.6], [0.62, -0.2], [0.56, 0.22], [0.28, 0.58], [0.1, 0.72], [0.22, 0.9], [0, 0.94]], fine(L.sack), 12);
    m.lathe(0, low, 0, [[0.12, 0.68], [0.17, 0.72], [0.12, 0.78]], L.rope, 9);
    const f = frameAt(m, 0, low, 0, PI);
    for (const s of [-1, 1]) f.bar([s * 0.3, -0.14, 0.52], [s * -0.04, 0.16, 0.54], 0.03, L.wine, 4);
    f.box(0.3, -0.3, 0.42, 0.3, 0.26, 0.2, tint(L.sack, 0.72), { tilt: 0.2 });
  }, SACKS.length));
  const ball = keep(of((m) => {
    orb(m, 0, 0, 0, THUNDER.r, L.iron, 14);
    for (const y of [-0.22, 0.22]) m.lathe(0, y, 0, [[0.55, -0.05], [0.62, 0], [0.55, 0.05]], L.steel, 14);
    around(6, (a) => orb(m, sin(a) * 0.55, 0, cos(a) * 0.55, 0.12, L.brass, 5));
  }, THUNDER.lanes.length + 1));

  // The last stage: the lift in its boards and what opens in them, painted forests, the great curtain and two counterweights.
  const pit = keep(of((mesh) => stageBoards({ mesh }, true)));
  const [lanes, ring] = [keep(of(troughs)), keep(of(wheel))];
  const forest = keep(of((m) => flat(m, 0, FORESTS[0]!.hw, FORESTS[0]!.high), FORESTS.length));
  const veil = keep(of((m) => silk(m, 1, 12, 17, [tint(L.wine, 0.8), tint(L.crimson, 0.72), tint(L.crimson, 1.08)], { stretch: 11.2, swell: 0.2 }), VEILS.length));
  const masses = keep(of(mass, WEIGHTS.length));

  const pair = (build: (m: PaintMesh, whole: boolean) => void): readonly [Thing, Thing] => [keep(of((m) => build(m, true), 3)), keep(of((m) => build(m, false), 3))];
  const targets = { glass: pair(mirror), bellows: pair(bellows) };

  // What hangs on amber knots, with zero at its foot.
  const candles = [true, false].map((lit) => keep(of((m) => chandelier(m, 0, 0, 0, 0.58, lit), HUNG.length)));
  const weight = keep(of((m) => {
    for (let i = 0; i < 6; i++) m.box(0, i * 0.17, 0, 1.5 - (i % 2) * 0.12, 0.155, 0.9, i % 2 ? L.steel : L.iron, "");
    m.box(0, 1.02, 0, 0.3, 0.12, 0.3, L.brass);
    for (const s of [-1, 1]) m.bar([s * 0.6, 1, 0], [0, 1.32, 0], 0.05, L.rope);
    m.box(0, 0.35, -0.47, 0.5, 0.36, 0.03, L.ivory, "");
  }, HUNG.length));
  const knots = keep(of((m) => {
    orb(m, 0, 0, 0, 0.2, { color: AMBER, glow: 1.9 }, 9);
    for (const a of [0, 1.05, 2.1]) m.wire(Array.from({ length: 9 }, (_, i): Vec3 => [0.23 * sin((i * PI) / 4) * cos(a), 0.23 * cos((i * PI) / 4), 0.23 * sin((i * PI) / 4) * sin(a)]), 0.045, { color: AMBER, glow: 0.9 });
  }, HUNG.length + WEIGHTS.length + 8));
  const crown = [true, false].map((lit) => keep(of((m) => chandelier(m, 0, 0, 0, CROWN.scale, lit))));
  const shards = Array.from({ length: SHARDS }, (_, i) => keep(of((m) => shard(m, i))));
  const spots = Array.from({ length: SHARDS }, (_, i) => shardAt(i));

  // The audience, whose faces turn after him; what falls through the air of each part; keys that sink under his feet.
  const faces = [0, 1, 2, 3].map((kind) => keep(of((m) => mask(m, frameAt(m, 0, 0, 0, 0), 0, 0, 0.17, kind, 0.62), max(1, FACES.filter((face) => face.kind % 4 === kind).length))));
  const turns = FACES.map(() => 0);
  const fleck = (look: Look, w: number, h: number): Thing => keep(of((m) => m.twoSided([-w, 0, 0], [0, -h * 0.6, 0.04], [w, 0, 0], [0, h, 0.02], look), 60));
  const petals = fleck({ ...L.scarlet, glow: 0.4 }, 0.07, 0.12);
  const confetti = [fleck({ ...L.gilt, glow: 1 }, 0.09, 0.12), fleck({ ...L.rose, glow: 0.8 }, 0.09, 0.12)];
  const sheets = keep(of((m) => {
    m.twoSided([-0.15, -0.2, 0], [0.15, -0.2, 0.04], [0.15, 0.2, 0], [-0.15, 0.2, 0.04], fine(L.ivory));
    for (let i = 0; i < 4; i++) m.bar([-0.11, -0.12 + i * 0.08, 0.03], [0.11, -0.12 + i * 0.08, 0.05], 0.006, L.ink, 3);
  }, 30));

  const make = (build: (m: PaintMesh) => void, most = 1): Thing => keep(of(build, most));
  const detours = [belowMoves(kit, make), beyondMoves(kit, make), aboveMoves(kit, make)];

  const [m1, m2, m3] = [new Matrix4(), new Matrix4(), new Matrix4()];
  const put = (one: Thing, { x, y, z, turn }: Pose, flash = 0): void => one.put(m1.makeRotationY(turn).setPosition(x, y, z), flash);
  /** At a place, turned around its own upright and then leaned over. */
  const leaned = (one: Thing, [x, y, z]: Vec3, turn: number, ax: number, az: number): void =>
    one.put(m1.makeTranslation(x, y, z).multiply(m2.makeRotationY(turn)).multiply(m3.makeRotationX(ax)).multiply(m2.makeRotationZ(az)));

  let [part, led, from, fallen, key, rumble] = [-1, 1, 0, false, -1, 0];
  function mood(w: World, dt: number): void {
    if (w.part !== part) {
      [from, part, led] = [part < 0 ? w.part : part, w.part, part < 0 ? 1 : 0];
    }
    led = min(1, led + dt / 2.5);
    if (w.meet || !kit.mood || part === LAST) return;
    // Out of one light and into the next through the level's own, so that no colour jumps.
    const lamps = w.beats["last-lamps"]!;
    const gloom = lamps.begun === null || w.part !== LAMPS_OUT ? 0 : lamps.done === null ? clamp((w.time - lamps.begun) / 1.5) : clamp(1 - (w.time - lamps.done) / 2);
    if (gloom > 0) kit.mood(GLOOM, gloom);
    else if (led < 0.5) kit.mood(MOODS[from]!, 1 - led * 2);
    else kit.mood(MOODS[part]!, led * 2 - 1);
  }

  function curtains(w: World): void {
    for (const gate of GATES) {
      let state: { begun: number | null; done: number | null } = w.beats[gate.id.slice(5)]!;
      // The one before the gap stays until the chandelier has torn it down.
      if (gate.id === "silk-strings" && state.done !== null) {
        const { chandelier } = w.own as House;
        state = { begun: state.begun, done: chandelier === null ? null : w.time - chandelier };
      }
      // What was over before he began, as when he starts a part anew, has no curtain left to fly.
      if (state.begun === null || state.done === 0 || (state.done !== null && w.time - state.done >= 0.8)) continue;
      const up = state.done === null ? 1 - smooth(0, 0.45, w.time - state.begun) : smooth(0, 0.8, w.time - state.done);
      // It is flown into a roll above the way.
      silks[partOf.get(gate.id) ?? 0]!.put(m1.makeRotationY(gate.turn).multiply(m2.makeScale(gate.hw, max(0.03, 1 - up), 1)).setPosition(gate.x, gate.y + 5.9 * up, gate.z));
    }
  }

  function machines({ w, dream, mover, clock }: Scene, own: House): void {
    const at = mover("lift");
    const [front, back] = [w.s < S.wardrobe, w.s > S.caught];
    if (front) put(lift, at);
    if (!w.off.has(LIFT_GATE)) {
      const down = smooth(0, 0.5, w.time - (w.beats.crossbeat!.begun ?? 0));
      lattice.put(m1.makeTranslation(LIFT.x, LIFT.top + 4 * (1 - down), 351.8));
    }
    const floor = mover("revolve");
    put(revolve, floor);
    const canon = w.beats.canon!;
    const { sunk } = own.goals;
    if (canon.begun !== null && (canon.done === null || w.time - canon.done < 0.8) && (sunk ?? 0) < 0.8) {
      const up = sunk !== null ? 1 - smooth(0, 0.8, sunk) : canon.done === null ? smooth(0, 0.4, w.time - canon.begun) : 1 - smooth(0, 0.8, w.time - canon.done);
      FLATS.forEach(({ x, z, turn, high }, i) => flats[i]!.put(m1.makeRotationY(floor.turn).setPosition(floor.x, floor.y, floor.z).multiply(m2.makeRotationY(turn).setPosition(x, (up - 1) * (high + 0.2), z))));
    }
    if (front) SACKS.forEach(({ x, z, pivot }, i) => {
      const { angle, y, x: sx } = sackAt(i, dream);
      sacks.put(m1.makeRotationZ(angle).setPosition(x, pivot, z));
      // Its shadow is a warning: a ring of ember where it passes low.
      if (back && w.beats.roll!.done === null) quick.hoop([sx, 6.03, z], 0.5, 0.06, EMBER, 0.5 + clamp(1.2 - (y - 7.2)) * 0.6, 14);
    });
    if (front && w.beats.countertime!.begun !== null) thunder(w, dream);
    if (own.lift !== null && own.lift < LIFT.seconds) {
      // Sparks at the guides while it brakes and lets go.
      if (sin(clock * 5.3) > 0.72) for (const s of [-1, 1]) quick.beam([LIFT.x + s * 5.55, at.y + 0.3, LIFT.z + 4.2 * s], [LIFT.x + s * (5.3 - 0.5 * abs(sin(clock * 31))), at.y + 1.1 + 0.5 * sin(clock * 23), LIFT.z + 4.2 * s + 0.4 * cos(clock * 37)], 0.03, GOLD, 1.8);
      if (w.time - rumble > 1.7) {
        rumble = w.time;
        kit.sound("boss-creak-2", at, 0.45, 0.6);
        kit.shake(0.05);
      }
    }
  }
  /** Whatever belongs to the last fight comes and goes with it: down out of the flies, or up out of the floor. */
  function finale({ w, dream, mover }: Scene, { finale: own }: House): void {
    if (w.part < 1) return;
    put(pit, mover("pit"));
    if (w.part < LAST) return;
    const { set, curtain, weights } = own;
    const gone = curtain === null ? 0 : smooth(0, 0.7, curtain);
    if (set !== null && gone < 1) {
      const down = smooth(0, 0.7, set) * (1 - gone);
      FORESTS.forEach(({ x, z, turn }) => {
        const y = 13 * (1 - down);
        forest.at(x, y, z, turn);
        for (const s of [-1.5, 1.5]) quick.beam([x + s * cos(turn), y + 3.9, z - s * sin(turn)], [x + s * cos(turn), 18, z - s * sin(turn)], 0.04, L.rope.color);
      });
      WEIGHTS.forEach(({ x, z, up, knot, r }, i) => {
        const { bolt, fell } = weights[i]!;
        const lands = fallOf(up);
        const falls = fell === null ? 0 : min(1, fell / lands) ** 2;
        const flatter = fell !== null && fell >= lands ? 0.5 : 1;
        const y = up * (1 - falls) + 8 * (1 - smooth(0.2, 1.2, set)) + 10 * gone;
        masses.put(m1.makeRotationY(0.1 - 0.2 * i).multiply(m2.makeScale(1, flatter, 1)).setPosition(x, y, z));
        if (fell === null) quick.beam([x, y + knot, z], [x, 19, z], 0.06, L.rope.color);
        if (bolt === null) return;
        knots.at(x, up + knot, z, dream, 1.5 + 0.16 * sin(dream * 5));
        quick.hoop([x, 0.035, z], r, 0.06, AMBER, 0.6 + 0.3 * sin(dream * 4), 30);
      });
    }
    if (curtain === null) return;
    const falls = clamp(curtain / 1.1) ** 2;
    // It slows down for the last hand's breadth, as heavy cloth does.
    for (const { x, z, hw, turn } of VEILS) veil.put(m1.makeRotationY(turn).multiply(m2.makeScale(hw, 1, 1)).setPosition(x, 13 * (1 - falls), z));
    if (own.sinks > 0 && !w.flags.has("pit")) {
      const at = mover("pit");
      if (sin(dream * 5.3) > 0.6) for (const s of [-1, 1]) quick.beam([at.x + s * 10.95, at.y + 0.1, at.z + 6 * s], [at.x + s * (10.7 - 0.5 * abs(sin(dream * 31))), at.y + 1 + 0.5 * sin(dream * 23), at.z + 6 * s + 0.4 * cos(dream * 37)], 0.03, GOLD, 1.5);
      if (w.time - rumble > 1.5) {
        rumble = w.time;
        kit.sound("boss-creak-2", at, 0.7, 0.5);
        kit.shake(0.1);
      }
    }
    if (!w.flags.has("pit")) return;
    // Troughs and ring come up out of the boards.
    const { done } = w.beats["curtain-drop"]!;
    const up = -0.05 * (1 - smooth(0, 0.9, done === null ? 0 : w.time - done));
    lanes.at(CHAMBER.x, CHAMBER.y + up, CHAMBER.z);
    const at = mover("wheel");
    ring.at(at.x, at.y + up, at.z, at.turn);
  }
  /** An iron ball in the chamber, and before it the warning along its trough. */
  function rolls(zone: Zone): void {
    const { from: x0, to: x1, r, warn } = TROUGHS;
    const way = zone.vx! < 0 ? -1 : 1;
    const on = zone.t >= zone.warn;
    if (on) ball.put(m1.makeRotationZ(-(zone.x - (way > 0 ? x0 : x1)) / r).setPosition(zone.x, CHAMBER.y + r, zone.z));
    const hot = on ? 1.2 : 0.5 + 0.7 * (zone.t / warn);
    for (const s of [-1, 1]) quick.box([0, CHAMBER.y + 0.07, zone.z + s * (r + 0.14)], [x1 - x0, 0.05, 0.08], EMBER, hot);
    for (let i = 0; i < 7; i++) {
      const k = (i / 7 + zone.t * 0.5) % 1;
      const x = way > 0 ? x0 + (x1 - x0) * k : x1 - (x1 - x0) * k;
      for (const s of [-1, 1]) quick.beam([x + way * 0.35, CHAMBER.y + 0.07, zone.z], [x, CHAMBER.y + 0.07, zone.z + s * 0.5], 0.07, EMBER, hot * 0.8);
    }
  }
  function thunder(w: World, dream: number): void {
    const { lanes, r, from: x0, to: x1, warn } = THUNDER;
    const live = w.beats.countertime!.done === null;
    lanes.forEach((z, lane) => {
      const { at, in: soon, way } = ballAt(lane, dream);
      if (at) ball.put(m1.makeRotationZ(((lane ? 1 : -1) * way) / r).setPosition(at.x, at.y, at.z));
      if (!live || (!at && soon > warn)) return;
      const hot = at ? 1.2 : 0.5 + 0.7 * (1 - soon / warn);
      for (const s of [-1, 1]) quick.box([(x0 + x1) / 2, -4.93, z + s * 0.78], [19.4, 0.05, 0.08], EMBER, hot);
      // Chevrons run ahead of it in the way that it rolls.
      for (let i = 0; i < 6; i++) {
        const k = (i / 6 + dream * 0.5) % 1;
        const [x, dir] = [lane ? x1 + (x0 - x1) * k : x0 + (x1 - x0) * k, lane ? -1 : 1];
        for (const s of [-1, 1]) quick.beam([x + dir * 0.35, -4.93, z], [x, -4.93, z + s * 0.5], 0.07, EMBER, hot * 0.8);
      }
    });
  }

  function hung({ w, dream }: Scene, own: House): void {
    HUNG.forEach((thing, i) => {
      if (abs(w.part - (kit.level.beats.find(({ id }) => id === thing.beat)?.part ?? 0)) > 1) return;
      const state = own.hung[i] ?? null;
      const body = thing.what === "weight" ? weight : null;
      const top = thing.y + thing.up + thing.knot;
      if (state && "fell" in state) {
        const lands = fallOf(thing.up);
        const k = min(1, state.fell / lands);
        const down = thing.up * (1 - k * k);
        // On the floor it lies crushed, a heap to step over.
        const flatter = state.fell < lands ? 1 : thing.what === "weight" ? 0.45 : max(0.22, 1 - (state.fell - lands) * 6);
        (body ?? candles[state.fell < lands ? 0 : 1]!).put(m1.makeRotationY(i).multiply(m2.makeScale(1, flatter, 1)).setPosition(thing.x, thing.y + down, thing.z));
        quick.beam([thing.x, top + 0.8, thing.z], [thing.x + 0.2 * sin(state.fell * 6) * max(0, 1 - state.fell / 4), top + 6, thing.z], 0.05, L.rope.color);
        return;
      }
      const sway = 0.03 * sin(dream * 1.1 + i * 2);
      (body ?? candles[0]!).put(m1.makeRotationZ(sway).setPosition(thing.x, thing.y + thing.up, thing.z));
      quick.beam([thing.x, top, thing.z], [thing.x, top + 6, thing.z], 0.05, L.rope.color);
      if (!state) return;
      knots.at(thing.x, top, thing.z, dream, 1.1 + 0.12 * sin(dream * 5));
      // Whom it would strike: only as wide as it falls.
      quick.hoop([thing.x, thing.y + 0.035, thing.z], thing.r, 0.05, AMBER, 0.55 + 0.25 * sin(dream * 4), 26);
    });
  }

  /** Every other amber knot: brakes, chains, locks and bolts. */
  function ties({ w, dream }: Scene): void {
    if (w.part === LAST) return;
    for (const { kind, x, y, z } of w.bolts) if (kind === "knot" && !HUNG.some((one) => hypot(one.x - x, one.z - z) < 0.3 && abs(one.y + one.up + one.knot - y) < 0.3)) knots.at(x, y, z, dream, 1.05 + 0.14 * sin(dream * 5));
  }

  function crownFalls({ w, dream }: Scene, own: House): void {
    if (w.part > 5) return;
    const t = own.chandelier;
    const { x, y, z, lies, falls } = CROWN;
    if (t === null) {
      // It groans and swings before it comes down.
      const groans = w.beats.gap!.begun === null ? 0 : min(1, (w.time - w.beats.gap!.begun) / 3);
      if (groans > 0 && w.time - rumble > 1.3) {
        rumble = w.time;
        kit.sound("boss-creak-1", CROWN, 1.1, 0.75);
        kit.shake(0.08 + 0.1 * groans);
        kit.burst([x, y + 9, z], 8, L.gilt.color, 2, 0.08, 7);
      }
      crown[0]!.put(m1.makeRotationZ(0.012 * sin(dream * 0.7) + 0.09 * groans * sin(dream * 3.1)).setPosition(x, y, z));
      quick.beam([x, y + 9.2, z], [x, y + 20, z], 0.14, L.brass.color);
      spots.forEach(([sx, sy, sz], i) => shards[i]!.at(sx, sy, sz));
      fallen = false;
      return;
    }
    const k = min(1, t / falls);
    // It comes to lie level enough to stand on, and later rises with him.
    const up = t < falls ? 0 : w.movers.crown!.now.y - lies.y;
    leaned(crown[t < falls ? 0 : 1]!, [x + (lies.x - x) * k, y + (lies.y - y) * k * k + up, z + (lies.z - z) * k], 0.5 * k, 0.03 * k, -0.02 * k);
    if (t >= falls && !fallen) {
      fallen = true;
      if (t < 5) {
        kit.sound("collapse-burst", lies, 1.4, 0.62);
        kit.thump?.("boss-land", 0.8);
        kit.shake(0.55);
        kit.burst([lies.x, 1, lies.z], 60, L.glass.color, 9, 0.12, 9);
        kit.burst([-18.5, 5.6, 302.4], 40, L.ivory.color, 6, 0.16, 9);
      }
    }
    // The keys give way one after another, the outer rows last.
    spots.forEach(([sx, sy, sz], i) => {
      const s = t - 0.28 - (i % 4) * 0.05 - (i > 3 ? 0.1 : 0);
      if (s > 2.2) return;
      const d = max(0, s);
      leaned(shards[i]!, [sx, sy - 8 * d * d, sz], 0, d * (0.5 + (i % 3) * 0.3), d * ((i % 2) - 0.5) * 1.4);
    });
  }

  function dangers(zone: Zone, eye: Vec3): void {
    const warm = min(1, zone.t / zone.warn);
    const hot = zone.t < zone.warn ? 0.55 + warm * 0.45 : 1.25;
    if (zone.kind === "ivory") {
      const turn = zone.turn ?? 0;
      const h = zone.t < zone.warn ? 0.07 + warm * warm * 0.14 : 0.22 + 0.65 * sin(((zone.t - zone.warn) / zone.lasts) * PI);
      const at = (x: number, y: number, z: number): Vec3 => [zone.x + x * cos(turn) + z * sin(turn), zone.y + y, zone.z - x * sin(turn) + z * cos(turn)];
      const [wide, deep] = [zone.hw!, zone.hd!];
      // A frame, and two bars that rise: the way beside it stays readable.
      for (const s of [-1, 1]) {
        quick.box(at(s * wide, 0.05, 0), [0.06, 0.04, deep * 2], EMBER, hot, [0, turn, 0]);
        quick.box(at(0, 0.05, s * deep), [wide * 2, 0.04, 0.06], EMBER, hot, [0, turn, 0]);
        if (wide > deep) quick.box(at(0, h / 2, s * deep * 0.58), [wide * 1.84, h, 0.06], EMBER, 0.25 + warm * 0.55, [0, turn, 0]);
        else quick.box(at(s * wide * 0.58, h / 2, 0), [0.06, h, deep * 1.84], EMBER, 0.25 + warm * 0.55, [0, turn, 0]);
      }
    } else if (zone.kind === "thunder") rolls(zone);
    else if (OWN_ZONES.includes(zone.kind)) for (const one of detours) one.danger(zone);
    else if (zone.kind === "breath") {
      const { hw = 9, hd = 1, x, y, z } = zone;
      for (const s of [-1, 1]) quick.box([x, y + 0.05, z + s * hd], [hw * 2, 0.04, 0.07], EMBER, hot);
      if (zone.t < zone.warn) {
        // It draws breath: streaks run back into the trumpet, faster and faster.
        for (let i = 0; i < 7; i++) {
          const k = (i / 7 + zone.t * (0.5 + warm)) % 1;
          const px = x - hw + hw * 2 * k;
          quick.box([px, y + 0.4 + 2 * k, z + sin(i * 2.4) * hd * 0.7 * (1 - k)], [0.9 * warm, 0.035, 0.035], BREATH, 0.7 * warm, [0, 0, 0.12]);
        }
        quick.hoop([40.2, y + 0.06, z], 0.7 * warm + 0.2, 0.07, EMBER, hot, 14);
      } else {
        const k = (zone.t - zone.warn) / zone.lasts;
        for (let i = 0; i < 34; i++) {
          const along = clamp(k * 2.6 - (i % 5) * 0.12) * (0.35 + 0.65 * ((i * 0.37) % 1));
          const spread = hd * 0.8;
          const at: Vec3 = [x + hw - hw * 2 * along, y + 0.3 + ((i * 0.61) % 1) * 1.8, z + sin(i * 2.7) * spread];
          // None right before the lens, where a streak would be a beam.
          if (hypot(at[0] - eye[0], at[1] - eye[1], at[2] - eye[2]) > 4) quick.box(at, [1.7, 0.045, 0.045], i % 3 ? BREATH : EMBER, 1.3 * (1 - k * 0.7));
        }
      }
    }
  }

  function air({ w, hero, dream }: Scene): void {
    if (w.meet || (w.part === LAST && w.foes.length)) return;
    const falls = (thing: Thing, count: number, wide: number, high: number, speed: number, seed: number): void => {
      for (let i = 0; i < count; i++) {
        const t = dream * (speed + (i % 4) * speed * 0.2) + i * 7.71 + seed;
        const span = (v: number, mid: number): number => mid - wide + ((((v - mid + wide) % (wide * 2)) + wide * 2) % (wide * 2));
        const [px, pz] = [span(i * 19.3 + seed + sin(t * 1.3) * 0.7, hero.x), span(i * 31.7 + seed + cos(t) * 0.8, hero.z)];
        // Nothing falls across the picture right before the lens.
        if (hypot(px - hero.x, pz - hero.z) > 3) thing.at(px, hero.y - 1 + high - (t % high), pz, t * 2.4);
      }
    };
    if (w.part < 2 || w.part === LAST) falls(petals, 44, 14, 10, 0.4, 0);
    if (w.part === 6 || w.part === 10) confetti.forEach((one, i) => falls(one, 46, 13, 9, 0.7, i * 11));
    if ([7, 11, 12].includes(w.part)) falls(sheets, 24, 14, 11, 0.6, 3);
  }

  /** His steps on the eight white keys before the stair sound; the audience follows him with its eyes. */
  function listens({ w, hero, dt }: Scene): void {
    const on = w.part === 0 && hero.y < 0.3 && hero.z > 246.4 && hero.z < 251 && abs(hero.x) < 5 ? floor((hero.x + 5) / 1.25) : -1;
    if (on !== key && on >= 0) kit.sound("clock-bell", hero, 0.35, [1, 1.122, 1.26, 1.335, 1.498, 1.682, 1.888, 2][on]!);
    key = on;
    if (on >= 0) quick.box([-4.375 + on * 1.25, 0.035, 248.7], [1.14, 0.012, 4.5], GOLD, 0.35);
    if (w.part > 1 && w.part !== 4 && w.part !== LAST) return;
    const target = w.meet || w.part === LAST ? { x: 0, z: 345 } : hero;
    const count = [0, 0, 0, 0];
    FACES.forEach(({ at: [x, y, z], kind }, i) => {
      const wish = Math.atan2(target.x - x, target.z - z);
      const gap = Math.atan2(sin(wish - turns[i]!), cos(wish - turns[i]!));
      // Not all at once: each has its own patience.
      turns[i] = turns[i]! + gap * min(1, dt * (0.6 + (i % 5) * 0.5));
      count[kind % 4]!++;
      faces[kind % 4]!.at(x, y, z, turns[i]!);
    });
  }

  return {
    draws: ["ivory", "breath", "knot", "thunder", "glass", "bellows", ...OWN_ZONES],
    show(scene) {
      const { w, dt, clock } = scene;
      const own = w.own as House;
      for (const thing of all) thing.clear();
      mood(w, dt);
      curtains(w);
      machines(scene, own);
      hung(scene, own);
      ties(scene);
      for (const one of detours) one.show(scene, own);
      finale(scene, own);
      showTargets(scene, own.goals, targets, quick);
      crownFalls(scene, own);
      for (const zone of w.zones) dangers(zone, [scene.eye[0], scene.eye[1], scene.eye[2]]);
      air(scene);
      listens(scene);
      // Gold marks from where he leaps, for as long as he has not.
      if (!w.off.has(LEAP.id) && w.part === 4) for (const deg of [HOUSE.caught + 0.6, HOUSE.caught + 1.5, HOUSE.caught + 2.4]) {
        const a = deg * DEG;
        quick.box([HOUSE.x + sin(a) * HOUSE.mid, 6.05, HOUSE.z + cos(a) * HOUSE.mid], [0.08, 0.03, 7.6], GOLD, 0.7 + 0.5 * sin(clock * 5 - deg * 2), [0, a, 0]);
      }
      for (const thing of all) thing.show();
    },
    happen(event: Happening) {
      if (event.kind === "zone") {
        if (event.zone === "ivory") {
          kit.sound("pursuer-slam", event, 0.94, 1.3);
          kit.shake(0.12);
          kit.burst([event.x, event.y + 0.3, event.z], 12, EMBER, 3, 0.07);
        } else if (event.zone === "breath") {
          kit.sound("wave", event, 0.9, 0.62);
          kit.shake(0.08);
        }
        return;
      }
      if (event.kind !== "own") return;
      if (detours.some((one) => one.happen(event))) return;
      const at: Vec3 = [event.x, event.y, event.z];
      const dust = (color: Rgb, count: number, fast: number): void => kit.burst(at, count, color, fast, 0.1, 7);
      switch (event.what) {
        case "ivory-warn": return kit.sound("clock-tick", event, 1.3, 0.72);
        case "breath-warn": return kit.sound("rise", event, 0.8, 0.6);
        case "thunder-warn": return kit.sound("pursuer-charge", event, 0.9, 0.6);
        case "mass-hit": {
          kit.sound("strike", event, 1, 0.7);
          kit.shake(0.18);
          return dust(L.sack.color, 14, 4);
        }
        case "knot": {
          kit.sound("boss-snap", event, 1, 1.2);
          return dust(AMBER, 16, 4);
        }
        case "crash": {
          kit.sound("collapse-burst", event, 1.1, 0.85);
          kit.shake(0.34);
          kit.burst([at[0], at[1] + 0.4, at[2]], 30, L.glass.color, 6, 0.1, 9);
          return;
        }
        case "chandelier": {
          kit.sound("boss-snap", event, 1.4, 0.6);
          return kit.sound("boss-creak-1", event, 1.2, 0.8);
        }
        case "glass-breaks": {
          kit.sound("mirror-shot", event, 1.3, 0.85);
          kit.burst(at, 30, L.sky.color, 5, 0.09, 8);
          return kit.burst(at, 14, L.ivory.color, 4, 0.08, 8);
        }
        case "bellows-breaks": {
          kit.sound("wave", event, 1.1, 1.3);
          kit.sound("boss-snap", event, 1, 0.8);
          return dust(L.crimson.color, 24, 4);
        }
        case "goal": return kit.sound("clock-bell", event, 1, 1.5);
        case "call": return kit.sound("clock-tick", event, 1, 1);
        case "called": {
          kit.sound("clock-bell", event, 1.2, 1.26);
          return kit.sound("dodge", { x: 15.3, y: 3, z: 331 }, 1.1, 0.4);
        }
        case "scene-set": {
          kit.sound("boss-creak-1", event, 1, 0.9);
          return kit.sound("dodge", event, 1.1, 0.5);
        }
        case "knot-lit": return kit.sound("sight-in", event, 0.8, 1.4);
        case "curtain": {
          kit.sound("dodge", event, 1.4, 0.35);
          kit.sound("boss-snap", event, 1.2, 0.6);
          return kit.sound("wave", event, 0.9, 0.5);
        }
        case "pit-sinks": {
          kit.sound("boss-creak-3", event, 1.3, 0.5);
          return kit.shake(0.45);
        }
        case "pit-lands": {
          kit.sound("pursuer-slam", event, 1.3, 0.5);
          kit.shake(0.6);
          for (let i = 0; i < 12; i++) kit.burst([event.x + 10.6 * sin((i * PI) / 6), event.y + 0.2, event.z + 10.6 * cos((i * PI) / 6)], 7, L.sack.color, 3, 0.1, 5);
          return;
        }
        case "lift": {
          kit.sound("boss-creak-3", event, 1.1, 0.6);
          return kit.shake(0.2);
        }
        case "lift-stops": {
          kit.sound("pursuer-slam", event, 1, 0.6);
          return kit.shake(0.32);
        }
      }
    },
  };
}
