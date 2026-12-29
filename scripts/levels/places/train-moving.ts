import * as THREE from "three";
import { ARM, bayAt, BOARDS, CARS, GOODS, HATCHES, LANES, LID, ON_PLATFORM, PIN, PLATFORM, ROOF, SLIDES, TORN } from "../../../src/levels/places/train-plan";
import { FURNACE } from "../../../src/levels/meets/train";
import { RUN, type TrainOwn } from "../../../src/levels/places/train";
import { clamp, type Happening, type Pose, smooth, type World, type Zone } from "../../../src/levels/world";
import { hex, type Rgb, type Vec3 } from "../../../src/ui/campaign/town/mesh";
import { createHerd } from "../../arena/creatures/herd";
import type { Moment } from "../../arena/creatures/rig";
import { FRONT, OPEN_WAGON, TANKS, TWIN } from "../../../src/levels/places/train-line";
import { CREATURES } from "../creatures";
import { fireOf, lot, spread } from "../creatures/stoker-fire";
import type { Kit, Place, Scene, Thing } from "../things";
import { Brush, deco, INK, look, shine } from "./train-brush";
import { CAR, doorLeaf, gangway, inner, plankFloor, type Room, SIDES, underframe } from "./train-cars";
import { fire, grating } from "./train-engine";
import { cart, chandelier, crate, globe, sconceGlass, suitcase, table, trunk } from "./train-furniture";
import { HUNG } from "./train-hung";
import { bale, bayFloor, bayRoof, bayWall, goodsFront, rearEnd, rope, splinters, stableLamp } from "./train-goods";
import { type Air, createNight, MOOD } from "./train-night";
import { bake, type Hour, LAMPS } from "./train-light";
import { GONE, loosen } from "./train-loosen";
import { AHEAD_DRAWS, createAhead } from "./train-ahead";
import { createBeside } from "./train-beside";
import { firstAfter, fract, hash, type Now } from "./train-tools";
import { bareEdge, bunker, bunkerAt, BUNKERS, EDGE, LANDS } from "./train-open";
import { arm, armLight, backdrop, girder, land, LAND, mast, mouth, piece, PIVOT, POLE, pole, portal, ring, RING, sign, SPAN, span, tower, wires } from "./train-outside";

/** Everything on the night train that moves, comes and goes, and the world that runs past it. */

/** Pieces of luggage that are the creature itself, shut: which of the decoys in the van. */
export const LIKE_IT = [3, 5, 6] as const;

const [EMBER, GOLD, PALE] = [hex("#ff4a22"), hex("#ffd75e"), hex("#aab4e0")];
const HIDES: Moment = { act: "hide", t: 0, time: 0, seed: 1, way: 0, speed: { ahead: 0, left: 0 } };
/** A scene may lead the engine's fire: how far its gratings stand open, 0 to 1, how high it blazes, 0 while it only smoulders, how dark the clouds lie around it, whether the air stands still, and whether the wagon behind is already out of sight. Null leaves it to the level. */
export const firebox: { leads: ((w: World) => { open: number; blazes: number; dark?: number; still?: boolean; alone?: boolean } | null) | null } = { leads: null };

/** All doors that open: where along the train, on which train, and with which part of it they roll away. */
const DOORS: Record<string, { z: number; x?: number; room: Room; lit?: boolean; on?: "tail" | "rear" | "front" }> = {
  "van door": { z: CARS.van[1], room: "van", on: "tail" }, "stairs door": { z: CARS.dining[0], room: "saloon", on: "tail" }, "carriage door": { z: CARS.passengers[1], room: "cabin", on: "tail" }, "dining door": { z: CARS.dining[1], room: "saloon", on: "tail" },
  "goods door": { z: CARS.goods[1], room: "goods" }, "crew hatch": { z: TANKS.crew[0], room: "goods" }, "crew door": { z: TANKS.crew[1], room: "goods" },
  "dark door": { z: 78, x: TWIN.x, room: "cabin", lit: false, on: "rear" }, "mail door": { z: 56, x: TWIN.x, room: "cabin", lit: false, on: "rear" }, "sleeper door": { z: 32, x: TWIN.x, room: "cabin", lit: false, on: "rear" },
  "saloon door": { z: FRONT.saloon[1], x: TWIN.x, room: "saloon", on: "front" }, "deck door": { z: FRONT.leaning[0], x: TWIN.x, room: "goods", on: "front" }, "leaning door": { z: FRONT.leaning[1], x: TWIN.x, room: "goods", on: "front" },
};
/** How red the night is, beat by beat: the nearer to the engine, the more. */
const HEAT = [["station", 0.12], ["firetrain", 0.34], ["leaning", 0.48], ["turntable", 0.6], ["valves", 0.75], ["crewcar", 0.88], ["stoker", 1]] as const;
const heatOf = (w: World): number => HEAT.reduce((heat, [id, much]) => (w.beats[id]!.begun === null ? heat : much), 0);
/** How far half of the dark train lies behind: it comes up from there, and lets itself fall back. */
const behind = ({ came, went }: { came: number | null; went: number | null }): number => {
  if (came === null) return GONE;
  const back = 85 * (1 - clamp(came / RUN.robbed.comes, 0, 1)) ** 2 + (went === null ? 0 : 0.5 * went * went);
  return back > 380 ? GONE : back;
};

/** Remembers since when each of a row of things has been cracked and gone, for this visit. */
interface Falling {
  cracked: (number | null)[];
  gone: (number | null)[];
}
const fresh = (n: number): Falling => ({ cracked: Array<null>(n).fill(null), gone: Array<null>(n).fill(null) });

export function createMoving(kit: Kit): ReturnType<NonNullable<Place["create"]>> {
  const { view, quick } = kit;
  const { shared } = view;
  const roaring = fireOf(kit);
  const night = createNight(view);
  const m = new THREE.Matrix4();
  const [turned, moved, spin, one, at] = [new THREE.Matrix4(), new THREE.Matrix4(), new THREE.Euler(0, 0, 0, "YXZ"), new THREE.Vector3(1, 1, 1), new THREE.Vector3()];
  const quaternion = new THREE.Quaternion();
  const world = new THREE.Matrix4();
  const place = (x: number, y: number, z: number, turn = 0, nod = 0, roll = 0): THREE.Matrix4 => m.compose(at.set(x, y, z), quaternion.setFromEuler(spin.set(nod, turn, roll)), one);
  const all: Thing[] = [];
  const slide = loosen(view);
  const thing = (build: (b: Brush) => void, most = 1): Thing => {
    const made = piece(kit, build, most);
    all.push(made);
    return made;
  };
  const far = (build: (b: Brush) => void, most = 1): Thing => {
    const made = backdrop(kit, build, most);
    all.push(made);
    return made;
  };

  // ---------- Models ----------

  const spans = far(span, 38);
  const girders = far(girder, 38);
  const towers = far(tower, 14);
  const portals = thing(portal, 6);
  /** The same over both lines. */
  const wide = thing((b) => portal(b.in({ x: -4.85 }), 12.75), 6);
  const poles = thing(pole, 14);
  const lines = far(wires, 14);
  const rings = far(ring, 26);
  const mouths = far(mouth, 2);
  const lands = far(land, 3);

  const slabs = thing((b) => {
    const [half, long] = [PLATFORM.half, PLATFORM.slab];
    const tones = ["#8f8590", "#9a8e92", "#807889"].map((color) => look(color, 8));
    for (let i = 0; i < 4; i++) for (let j = 0; j < 2; j++) {
      const [x, z] = [-half + ((i + 0.5) * (half * 2 - 0.4)) / 4, -long / 2 + ((j + 0.5) * long) / 2];
      b.box(x, -0.3, z, (half * 2 - 0.4) / 4 - 0.02, 0.3, long / 2 - 0.02, tones[(i * 2 + j) % 3]!, "b");
    }
    b.slab(half - 0.2, -0.34, 0, 0.42, 0.34, long - 0.02, 0.03, INK.stoneLight, INK.linenShade);
    b.box(0, -0.62, 0, half * 2 - 0.3, 0.33, long, INK.stoneDeep);
    for (const z of [-1, 1]) b.wire([[half - 0.3, -2, z], [half - 0.3, -0.6, z], [-half + 0.5, -0.62, z], [half - 0.3, -2.6, z]], 0.12, INK.iron, 5);
    b.box(half - 0.9, -7, 0, 1.1, 6.4, 1.4, INK.stoneDeep, "tb");
  }, PLATFORM.count);
  // The fence behind, beyond the edge. It lets go before the slab does.
  const fences = thing((b) => {
    const long = PLATFORM.slab;
    for (let i = 0; i < 6; i++) b.bar([0, 0, -long / 2 + (i + 0.5) * 0.5], [0, 1.12, -long / 2 + (i + 0.5) * 0.5], 0.022, INK.ironLight, 4);
    for (const y of [0.2, 0.95]) b.box(0, y, 0, 0.05, 0.05, long, INK.ironLight);
    b.lathe(0, 0, -long / 2, [[0.06, 0], [0.05, 1.15], [0.09, 1.2], [0, 1.35]], INK.iron, 6);
  }, PLATFORM.count);
  const lampPost = thing((b) => {
    b.lathe(0, 0, 0, [[0.22, 0], [0.2, 0.18], [0.1, 0.3], [0.075, 0.9], [0.1, 0.95], [0.06, 1.05], [0.055, 3.2], [0.12, 3.3], [0.05, 3.42], [0, 3.75]], INK.iron, 9);
    b.wire([[0, 3.2, 0], [0.45, 3.42, 0], [0.8, 3.3, 0], [0.85, 3.14, 0]], 0.04, INK.iron, 6);
    b.wire([[0.02, 2.75, 0], [0.32, 2.95, 0], [0.42, 3.3, 0]], 0.025, INK.iron, 5);
    const g = b.in({ x: 0.85, y: 2.52 });
    g.lathe(0, 0.5, 0, [[0.25, 0], [0.19, 0.08], [0.06, 0.16], [0.03, 0.24], [0, 0.26]], INK.iron, 6);
    g.lathe(0, 0, 0, [[0, -0.05], [0.1, -0.03], [0.13, 0.03]], INK.iron, 6);
    g.lathe(0, 0.03, 0, [[0.12, 0], [0.21, 0.46]], INK.lamp, 6);
    for (let i = 0; i < 6; i++) g.bar([Math.cos((i / 3) * Math.PI) * 0.125, 0.02, Math.sin((i / 3) * Math.PI) * 0.125], [Math.cos((i / 3) * Math.PI) * 0.22, 0.5, Math.sin((i / 3) * Math.PI) * 0.22], 0.014, INK.iron, 4);
  }, ON_PLATFORM.posts.length);
  const benches = thing((b) => {
    for (const z of [-0.85, 0, 0.85]) {
      b.wire([[-0.3, 0.88, z], [-0.22, 0.45, z], [0.28, 0.43, z], [0.3, 0, z]], 0.03, INK.iron, 5);
      b.bar([-0.24, 0.44, z], [-0.3, 0, z], 0.03, INK.iron, 5);
    }
    for (const x of [-0.12, 0, 0.12, 0.24]) b.box(x, 0.43, 0, 0.1, 0.04, 1.95, INK.woodLight);
    for (const y of [0.56, 0.68, 0.8]) b.box(-0.27 + (0.8 - y) * -0.02, y, 0, 0.035, 0.1, 1.95, INK.wood);
    suitcase(b.in({ x: 0.06, y: 0.47, z: 0.55, turn: 1.5 }), 0.5, 0.32, 0.18, 2);
  }, 2);
  const carts = thing((b) => cart(b.in({ turn: Math.PI / 2 }), 1.7, 0.92, 1), 2);
  const signs = thing((b) => {
    for (const z of [-1.15, 1.15]) b.bar([0, 0, z], [0, 2.7, z], 0.05, INK.iron, 6);
    sign(b.in({ y: 2.1, turn: Math.PI / 2 }));
  }, 2);
  const clocks = thing((b) => {
    b.lathe(0, 0, 0, [[0.2, 0], [0.16, 0.2], [0.07, 0.35], [0.06, 2.5], [0.12, 2.6]], INK.iron, 8);
    for (const turn of [0, Math.PI]) {
      const f = b.in({ y: 2.95, turn }).in({ z: 0.02, nod: Math.PI / 2 });
      f.lathe(0, 0, 0, [[0.4, 0], [0.4, 0.1], [0.34, 0.13]], INK.brass, 16);
      f.lathe(0, 0.09, 0, [[0.35, 0], [0, 0.005]], shine("#c9cbe6", 0.8), 16);
      // It has twelve marks and no hands.
      for (let i = 0; i < 12; i++) b.in({ y: 2.95, turn }).in({ z: 0.125, roll: (i / 6) * Math.PI }).box(0, 0.24, 0, i % 3 ? 0.02 : 0.035, 0.07, 0.01, INK.ironDeep);
    }
  }, 1);

  const doors = Object.fromEntries(Object.entries(DOORS).map(([id, { room, lit = true }]) => [id, SIDES.map((side) => thing((b) => doorLeaf(lit ? b : new Brush(b.mesh, undefined, 0.35), side, room, lit)))]));
  /** The glass of the carriage door goes dark with the lamps in the tunnel. */
  const darkDoor = SIDES.map((side) => thing((b) => doorLeaf(new Brush(b.mesh, undefined, 0.1), side, "cabin", false)));
  const bulbs = thing((b) => {
    for (const z of LAMPS.passengers) globe(b.in({ y: CAR.ceiling - 0.38, z }));
    for (const { side, z } of LAMPS.sconces) sconceGlass(inner(b, side, z, 2.06).in({ z: 0.08 }));
  });
  const deadBulbs = thing((b) => {
    const out = look("#3a3a58") as typeof INK.lamp;
    for (const z of LAMPS.passengers) globe(b.in({ y: CAR.ceiling - 0.38, z }), out);
    for (const { side, z } of LAMPS.sconces) sconceGlass(inner(b, side, z, 2.06).in({ z: 0.08 }), out);
  });
  const chandeliers = thing(chandelier, LAMPS.dining.length);

  const lids = thing((b) => {
    const [w, long] = [LID.half * 2, LID.high + 0.03];
    b.slab(0, 0, -long / 2, w, 0.05, long, 0.018, INK.roofLight, INK.edge);
    const f = b.in({ y: 0.05, z: -long / 2, nod: -Math.PI / 2 });
    deco(f, w - 0.3, long - 0.3, INK.gilt, 1, 0.045);
    const g = b.in({ z: -long / 2, nod: Math.PI / 2 });
    g.quad([-w / 2 + 0.1, -long / 2 + 0.1, 0.004], [w / 2 - 0.1, -long / 2 + 0.1, 0.004], [w / 2 - 0.1, long / 2 - 0.1, 0.004], [-w / 2 + 0.1, long / 2 - 0.1, 0.004], look("#b06a3c"));
    deco(g, w - 0.4, long - 0.4, INK.brass, 1, 0.035);
    for (const x of [-0.45, 0.45]) b.slab(x, -0.02, -0.03, 0.2, 0.09, 0.12, 0.02, INK.brass);
    b.wire([[-0.12, 0.05, -long + 0.16], [-0.1, 0.075, -long + 0.13], [0.1, 0.075, -long + 0.13], [0.12, 0.05, -long + 0.16]], 0.016, INK.brass, 5);
  }, HATCHES.length);

  const brake = thing((b) => brakeVan(b));
  const [goldLamp, dullLamp] = [shine("#ffd75e", 2.8), look("#6b5f58")].map((glass) => thing((b) => {
    b.lathe(0, 0.26, 0, [[0.17, 0], [0.13, 0.07], [0.04, 0.13], [0, 0.2]], INK.brass, 8);
    b.lathe(0, -0.04, 0, [[0, -0.02], [0.13, 0], [0.15, 0.04]], INK.brass, 8);
    b.lathe(0, 0, 0, [[0.11, 0], [0.145, 0.13], [0.11, 0.26]], glass!, 10);
  }, 24));

  const tables = [0, 1].map((kind) => thing((b) => table(b, kind), 3));
  const loads = [0, 1].map((kind) => thing((b) => cart(b, 1.36, 0.86, kind * 2), 2));

  // Without a dark line: the camera sometimes stands in its walls, and there the line would hide the whole room.
  const front = far(goodsFront);
  const rear = far(rearEnd);
  const boards = thing(bayFloor, BOARDS.count);
  const bayWalls = SIDES.map((side) => [false, true].map((leaf) => far((b) => bayWall(b, side, BOARDS.long, leaf), BOARDS.count)));
  const roofs = [false, true].map((isOpen) => far((b) => bayRoof(b, isOpen), BOARDS.count));
  const ropes = thing(rope, BOARDS.count);
  const stable = thing(stableLamp);
  const hung = HUNG.map((what) => thing(what, 5));
  const broken = far(splinters);
  const bales = thing(bale);
  // The engine's fire, its grating, and the blaze when nobody tends it any more.
  const fires = [false, true].map((blazes) => thing((b) => fire(b, blazes)));
  const gratings = SIDES.map((side) => thing((b) => grating(b, side)));

  const bunkers = thing(bunker, BUNKERS * 2);
  const edges = thing(bareEdge);
  const crates = [thing((b) => crate(b, 1.3, 1.2, 1.2)), thing((b) => crate(b, 1.2, 1.2, 1.2)), thing((b) => {
    crate(b, 1.1, 0.62, 1.4);
    trunk(b.in({ y: 0.62, turn: Math.PI / 2 }), 1.2, 0.48, 0.8, 2);
  })];
  const coupling = thing((b) => {
    gangway(b, CARS.goods[1], OPEN_WAGON[0], 1.4, 0.004);
    b.box(0, -0.6, (CARS.goods[1] + OPEN_WAGON[0]) / 2, 0.3, 0.25, 2, INK.ironLight);
  });

  const masts = [1, -1].map((side) => ({ low: thing((b) => mast(b, side as 1 | -1, false), 4), high: thing((b) => mast(b, side as 1 | -1, true), 2) }));
  const arms = LANES.map(({ x }) => {
    const side = x < 0 ? -1 : 1;
    const reach = Math.abs(PIVOT.x * side - x);
    const drops = { low: [ARM.low - PIVOT.low, ARM.high - PIVOT.low], high: [ARM.tall[0] - PIVOT.high, ARM.tall[1] - PIVOT.high + 0.7] } as const;
    const make = (kind: "low" | "high") => ({ iron: thing((b) => arm(b, side, reach, ARM.half, drops[kind]), 2), light: thing((b) => armLight(b, side, reach, drops[kind]), 2) });
    return { side, low: make("low"), high: make("high") } as const;
  });
  const likeIt = createHerd(view, CREATURES.trunk, 12);

  const beside = createBeside({ kit, thing, far }, { gold: goldLamp!, dull: dullLamp! });
  const ahead = createAhead({ kit, thing, far });

  // ---------- What it remembers ----------

  let known: World | null = null;
  let [slabFalls, boardFalls] = [fresh(PLATFORM.count), fresh(BOARDS.count)];
  let couplingGone: number | null = null;
  /** Where the bridge begins and ends, and one end of the land, in metres of the line and of the train. */
  let [bridgeFrom, bridgeTo, landAt, blaze]: [number, number, number, number] = [Infinity, Infinity, 0, 1];
  let last = 0;
  const opened = new Map<string, number>();
  let [open, swing, swings, flash, hot, seen, ticks] = [0, 0, 0, 0, 0, 0, 0];
  /** Whether the scene with the Stoker looks at him from where the crew car stands. */
  let cleared = false;

  const fields = Object.fromEntries((["platform", "night", "burnt"] as const).map((hour) => [hour, bake(hour)])) as Record<Hour, ReturnType<typeof bake>>;
  let hour: Hour = "platform";
  let tail = 0;
  const noLamps = new THREE.DataTexture(new Uint16Array([0, 0, 0, THREE.DataUtils.toHalfFloat(0.35)]), 1, 1, THREE.RGBAFormat, THREE.HalfFloatType);
  noLamps.needsUpdate = true;
  const tint = (color: string): THREE.Vector3 => new THREE.Vector3(...hex(color));
  const mood = {
    uAirTint: [tint(MOOD.air), tint("#5a2f5c"), tint("#0a0918")], uBelow: [tint(MOOD.below), tint("#6b3452"), tint("#1b1832")], uAbove: [tint(MOOD.above), tint("#5c4f86"), tint("#1f2142")], uMoonlight: [tint(MOOD.moon), tint("#8a7ab8"), tint("#000000")],
  } as const;
  const setNight = (dark: number): void => {
    for (const [name, [usual, red, black]] of Object.entries(mood)) {
      const v = (shared[name]!.value as THREE.Vector3).copy(usual).lerp(red, hot).lerp(black, dark);
      if (flash > 0 && (name === "uBelow" || name === "uAbove")) v.add(at.set(0.34, 0.24, 0.11).multiplyScalar(flash * dark));
    }
    shared.tLamp!.value = dark > 0.3 ? noLamps : fields[hour].lamp;
    shared.tLampDir!.value = fields[hour].toward;
  };

  /** Where a piece of floor is that shakes, breaks off and falls. */
  const falls = ({ cracked, gone }: Falling, i: number, base: Pose, z: number, time: number, way = 1): THREE.Matrix4 | null => {
    turned.makeRotationY(base.turn).setPosition(base.x, base.y, base.z);
    const [since, left] = [cracked[i] ?? null, gone[i] ?? null];
    if (left !== null) {
      const t = time - left;
      if (t > 2.6) return null;
      const s = i % 2 ? 1 : -1;
      return turned.multiply(place(s * t * 0.35, -0.06 - 5.2 * t * t, z - t * 0.5, s * t * 0.25, -t * 0.55 * way, s * t * 0.8));
    }
    if (since === null) return turned.multiply(place(0, 0, z));
    const t = time - since;
    const shakes = 0.012 * Math.min(1, t * 4);
    return turned.multiply(place(Math.sin(time * 61 + i) * shakes, -0.035 * Math.min(1, t * 5) + Math.sin(time * 47 + i * 2) * shakes, z, 0, 0, Math.sin(time * 53 + i) * shakes * 0.4));
  };
  const note = (row: Falling, cracked: number, gone: number, time: number, isNew: boolean, fromEnd = false): void => {
    const n = row.cracked.length;
    for (let k = 0; k < n; k++) {
      const i = fromEnd ? n - 1 - k : k;
      if (k < cracked) row.cracked[i] ??= isNew ? -99 : time;
      if (k < gone) row.gone[i] ??= isNew ? -99 : time;
    }
  };

  function show({ w: given, eye, clock, dream, hero, mover }: Scene): void {
    const w = given as World<TrainOwn>;
    const { own: o } = w;
    const isNew = w !== known;
    // Pictures may be left out, so what moves by itself goes by the clock.
    const dt = isNew ? 0 : clamp(dream - last, 0, 1);
    last = dream;
    if (isNew) {
      known = w;
      [slabFalls, boardFalls, couplingGone] = [fresh(PLATFORM.count), fresh(BOARDS.count), w.beats.station!.begun !== null ? -99 : null];
      opened.clear();
      for (const id of Object.keys(DOORS)) opened.set(id, w.off.has(id) ? 1 : 0);
      const onBridge = w.beats.curve!.done !== null && w.beats.station!.begun === null;
      [open, swing, swings, flash] = [onBridge ? 1 : 0, 0, 0, 0];
      [bridgeFrom, bridgeTo, blaze] = [onBridge ? -Infinity : Infinity, Infinity, 1];
      landAt = hero.z + 62;
      hot = heatOf(w);
    }
    note(slabFalls, o.cracked, o.gone, dream, isNew);
    note(slabFalls, o.ahead.cracked, o.ahead.gone, dream, isNew, true);
    note(boardFalls, o.boards.cracked, o.boards.gone, dream, isNew);
    if (w.off.has("coupling")) couplingGone ??= dream;
    hour = !w.off.has("burnt") ? "burnt" : o.twin.rear.came === null ? "platform" : "night";
    for (const one_ of all) one_.clear();
    likeIt.clear();

    // The night: how it leans, how dark it is, how red.
    hot += (heatOf(w) - hot) * Math.min(1, dt * 2);
    flash = Math.max(0, flash - dt * 11);
    const isOver = w.beats.curve!.done !== null && w.beats.station!.begun === null;
    open += clamp((isOver ? 1 : 0) - open, -dt * 0.4, dt * 0.5);
    // With the curve behind him the line comes out over the river, and the town lies to his left when he stands at the open door.
    if (isOver && bridgeFrom === Infinity) [bridgeFrom, landAt] = [o.rolled + hero.z + 45, 244];
    if (w.beats.station!.begun !== null && bridgeTo === Infinity) bridgeTo = bridgeFrom === Infinity ? -Infinity : o.rolled + hero.z + 34;
    const calm = w.beats.uncoupled!.begun === null;
    landAt -= o.speed * (calm ? 0.12 : 0.3) * dt;
    for (let left = dt; left > 0; left -= 0.02) {
      const step = Math.min(0.02, left);
      swings += ((o.lean * 0.42 - swing) * 34 - swings * 2.6) * step;
      swing += swings * step;
    }
    const tilt = o.lean * 0.11;
    world.makeRotationZ(tilt).setPosition(-1.5 * Math.sin(tilt), -1.5 + 1.5 * Math.cos(tilt), 0);
    const boss = o.clocks.stoker ?? null;
    const station = o.clocks.station ?? null;
    const isAlone = firebox.leads?.(w)?.alone === true;
    cleared = isAlone || (w.meet !== null && w.meet.t >= FURNACE.breathes && w.meet.t < FURNACE.grips);
    const air: Air = { tilt, dark: Math.max(o.dark * 0.86, firebox.leads?.(w)?.dark ?? 0), open: open * open * (3 - 2 * open), rolled: o.rolled, z: eye[2], time: dream, tail: station !== null && !isAlone && station > 1.2 && station < 14 ? CARS.goods[0] + 6 - 9 * Math.max(0, station - 4) : null };
    setNight(o.dark);
    night.show(air);

    // The line. All of it leans in a curve, since the train is what the eye holds on to.
    const put = (what: Thing, x: number, y: number, z: number, turn = 0): void => what.put(moved.multiplyMatrices(world, place(x, y, z, turn)));
    for (let z = firstAfter(eye[2] - 130, SPAN, -o.rolled); z < eye[2] + 330; z += SPAN) put(z + o.rolled > bridgeFrom && z + o.rolled < bridgeTo ? girders : spans, 0, 0, z);
    const onBridge = (z: number, more = 0): boolean => z + o.rolled > bridgeFrom - more && z + o.rolled < bridgeTo + more;
    for (let z = firstAfter(eye[2] - 130, SPAN * 4, -o.rolled); z < eye[2] + 330; z += SPAN * 4) if (onBridge(z)) put(towers, 0, 0, z);
    for (const end of [bridgeFrom, bridgeTo]) if (Math.abs(end - o.rolled - eye[2]) < 260) put(portals, 0, 0, end - o.rolled);
    const t = o.clocks.tunnel ?? null;
    const inside: readonly [number, number] | null = t !== null && t < 11 ? [hero.z + o.speed * (1 - t), hero.z + o.speed * (7 - t)] : null;
    for (let z = firstAfter(eye[2] - 60, POLE.every, 12 - o.rolled); z < eye[2] + 170; z += POLE.every) {
      if ((inside && z > inside[0] - 9 && z < inside[1] + 9) || onBridge(z, 14)) continue;
      put(poles, POLE.x, 0, z);
      put(lines, POLE.x, 0, z + POLE.every / 2);
    }
    for (let z = firstAfter(eye[2] - 60, 130, 72 - o.rolled); z < eye[2] + 190; z += 130) if ((!inside || z < inside[0] - 9 || z > inside[1] + 9) && !onBridge(z, 30)) put(beside.isDouble(z) ? wide : portals, 0, 0, z);
    if (inside) {
      for (let z = firstAfter(Math.max(inside[0], eye[2] - 50) + RING / 2, RING, -o.rolled); z < Math.min(inside[1], eye[2] + 80); z += RING) put(rings, 0, 0, z);
      put(mouths, 0, 0, inside[0]);
    }
    if (open > 0.02) for (let z = firstAfter(eye[2] - 330, LAND.long, landAt); z < eye[2] + 330; z += LAND.long) put(lands, 0, 0, z);

    // What has lost its last coupling falls behind, slowly at first.
    const loose = o.clocks.uncoupled ?? null;
    tail = loose === null ? (w.beats.uncoupled!.begun === null ? 0 : GONE) : 0.6 * loose * loose;
    if (tail > 400) tail = GONE;
    const now: Now = { w, hero, eye, clock, dream, dt, mover, rear: isAlone ? GONE : behind(o.twin.rear), front: isAlone ? GONE : behind(o.twin.front) };
    slide({ tail, rear: now.rear, front: now.front, folded: o.opens !== null, burnt: hour === "burnt", aside: cleared });
    beside.show(now);
    beside.burnt(now, tail);
    ahead.show(now);
    platform(mover("platform"), dream, o.clocks.platform ?? 0);
    carriages(now);
    signals(w, mover, dream);
    if (!isAlone) wagon(mover("goods wagon"), dream, station);
    engine(w, boss, dream, dt);
    openTender(w, hero, eye, dream, dt, clock);
    danger(w, clock, dt);
    rush(now);
    for (const one_ of all) one_.show();
    likeIt.show();

    // Rails have joints, and the train says so.
    if (o.rolled < seen) seen = o.rolled;
    if (o.rolled - seen > SPAN) {
      seen = o.rolled;
      const loud = 0.1 + 0.09 * Math.min(1, o.speed / 20);
      kit.sound("pursuer-step", { x: hero.x, y: hero.y - 2, z: hero.z + 1 }, loud, 1.5);
      ticks = dream + 0.11;
    }
    if (ticks > 0 && dream > ticks) {
      kit.sound("pursuer-step", { x: hero.x, y: hero.y - 2, z: hero.z - 1 }, 0.13, 1.3);
      ticks = 0;
    }
  }

  function platform(base: Pose, time: number, since: number): void {
    if (base.y < -100) return;
    const middle = (i: number): number => PLATFORM.from + PLATFORM.slab * (i + 0.5);
    /** Slabs in front tip towards him as they go, those behind away from him. */
    const at = (i: number): THREE.Matrix4 | null => falls(slabFalls, i, base, middle(i), time, i > 16 ? -1 : 1);
    for (let i = 0; i < PLATFORM.count; i++) {
      const put = at(i);
      if (put) slabs.put(m.copy(put).multiply(moved.makeTranslation(PLATFORM.x, 0, 0)));
      // The fence peels off in a wave that overtakes him, and leans out over the clouds.
      const t = Math.max(since - 0.5 - (middle(i) + 9) / 9, slabFalls.gone[i] === null ? -1 : time - slabFalls.gone[i]! + 0.35);
      if (t > 2.4) continue;
      const tips = t <= 0 ? 0 : Math.min(2.4, 1.5 * t * t + 0.15 * t);
      const drop = 5.4 * Math.max(0, t - 0.7) ** 2;
      const still = put ?? turned.makeTranslation(base.x, base.y - 40, base.z + middle(i));
      if (put || t > 0) fences.put(m.copy(t > 0 ? turned.makeTranslation(base.x, base.y, base.z + middle(i)) : still).multiply(moved.makeRotationZ(tips).setPosition(PLATFORM.x - PLATFORM.half - 0.02 - drop * 0.2, -drop, 0)));
    }
    const stands = (what: Thing, x: number, z: number, turn = 0): void => {
      const i = clamp(Math.floor((z - PLATFORM.from) / PLATFORM.slab), 0, PLATFORM.count - 1);
      const put = at(i);
      if (put) what.put(m.copy(put).multiply(moved.makeRotationY(turn).setPosition(x, 0, z - middle(i))));
    };
    for (const z of ON_PLATFORM.posts) stands(lampPost, -8.7, z);
    for (const z of ON_PLATFORM.benches) stands(benches, -8.5, z);
    for (const [x, z] of ON_PLATFORM.carts) stands(carts, x, z);
    for (const z of [12.4, 33.5]) stands(signs, -9.15, z);
    stands(clocks, -9.2, 22);
  }

  function carriages({ w, hero, dream: time, dt, clock, rear: rearBack, front: frontBack }: Now): void {
    const { own: o } = w;
    const back = tail;
    for (const [id, { z, x: aside = 0, on }] of Object.entries(DOORS)) {
      const wish = w.off.has(id) ? 1 : 0;
      const k = opened.get(id) ?? 0;
      opened.set(id, k + clamp(wish - k, -dt * (id === "stairs door" ? 5 : 2), dt * 1.8));
      const base = id === "goods door" ? w.movers["goods wagon"]!.now : { x: aside, y: 0, z: -(on === "tail" ? back : on === "rear" ? rearBack : on === "front" ? frontBack : 0) };
      if (base.y < -90 || base.z < -300 || (id === "goods door" && firebox.leads?.(w)?.alone) || (cleared && id.startsWith("crew"))) continue;
      const leaves = id === "carriage door" && o.dark > 0.3 ? darkDoor : doors[id]!;
      leaves.forEach((leaf, i) => leaf.at(base.x + SIDES[i]! * (0.7 + 1.38 * smooth(0, 1, k)), base.y, z + base.z));
      // A small lamp over each door turns gold when the way is free.
      if (id === "goods door") {
        // Three of them over the last one: each says that the pin has held so long.
        const held = w.flags.has("pin-held") || wish ? Infinity : (o.clocks.uncoupled ?? 0);
        PIN.lamps.forEach((lights, i) => (held >= lights ? goldLamp! : dullLamp!).at(base.x + (1 - i) * 0.55, base.y + 2.74, z + base.z - 0.32, 0, 0.95));
      } else if (id !== "stairs door") (wish ? goldLamp! : dullLamp!).at(base.x, base.y + 2.76, z + base.z - 0.3, 0, 0.72);
    }
    if (back > 900) return;
    if (hour !== "burnt") (o.dark > 0.3 ? deadBulbs : bulbs).put(m.makeTranslation(0, 0, -back));
    for (const z of LAMPS.dining) chandeliers.put(place(0, CAR.ceiling, z - back, 0, 0.03 * Math.sin(time * 2.1 + z), swing + 0.03 * Math.sin(time * 1.7 + z * 2)));
    const isRolling = back > 0;
    if (!isRolling) roofsUp(w, hero, time, clock);
    // On hooks in the luggage van.
    if (hero.z < 40) ([[2, 2.7, 12.6], [0, 2.75, 19.2], [3, -2.75, 21.6], [1, 2.5, 23.6], [3, -2.6, 13]] as const).forEach(([kind, x, z]) => hung[kind]!.put(onHook(x, CAR.ceiling, z, time)));
    let [flat, load] = [0, 0];
    for (const { name } of SLIDES.rows) {
      const { now, was } = w.movers[name]!;
      const fast = (now.x - was.x) * 60;
      const put = place(now.x, 0, now.z - back, 0, 0, clamp(-fast * 0.011, -0.07, 0.07));
      if (name.startsWith("table")) tables[flat++ % 2]!.put(put);
      else loads[load++ % 2]!.put(put);
      if (Math.abs(fast) > 2 && dt > 0 && Math.random() < 0.5) kit.burst([now.x - Math.sign(fast) * 0.7, 0.04, now.z + (Math.random() - 0.5)], 1, INK.linen.color, 1.4, 0.05);
    }
  }
  /** Hatches, luggage and the brake van: all that he has long passed when the train comes apart. */
  function roofsUp(w: World<TrainOwn>, hero: Scene["hero"], time: number, clock: number): void {
    const { own: o } = w;
    HATCHES.forEach(({ x, z }, i) => {
      const k = o.lids[i]!;
      // It flies open past its rest and swings back; the rush of air rattles it.
      const angle = k <= 0 ? 0 : (k < 1 ? 1.95 * Math.sin(k * 1.7) : 1.68 + 0.02 * Math.sin(time * 31)) * Math.min(1, k * 1.4);
      lids.put(place(x, ROOF + 0.002, z + LID.ahead, 0, angle));
    });
    for (const i of LIKE_IT) {
      const [x, z, turn] = [[3.2, 15.2, 1.7], [1.7, 22.3, 0.3], [-3.3, 20.2, 1.5]][LIKE_IT.indexOf(i)]!;
      likeIt.put(place(x!, 0, z!, turn! > 1 ? -Math.sign(x!) * 1.45 : Math.PI + turn!), { ...HIDES, seed: i, time: clock });
    }

    const van = w.movers["brake van"]!;
    const sway = { x: van.now.x, roll: -Math.cos((time / 4) * Math.PI * 2) * 0.05 };
    brake.put(place(sway.x, 0, 0, 0, 0, sway.roll * 0.35));
    const isPast = w.beats.gap!.begun !== null;
    const lamp = o.lined && isPast && hero.z < 113 ? goldLamp! : dullLamp!;
    for (const s of SIDES) lamp.put(place(sway.x + s * 2.02, ROOF + 0.72 + s * sway.roll * 0.4, CARS.brake[0] + 0.1, 0, 0, swing));
    if (o.lined && isPast && hero.z > 96 && hero.z < 108) {
      const pulse = 1.5 + 0.7 * Math.sin(clock * 14);
      quick.box([sway.x, ROOF + 0.03, CARS.brake[0] + 0.08], [3.2, 0.03, 0.1], GOLD, pulse);
      for (const s of SIDES) quick.box([sway.x + s * 0.32, ROOF + 0.03, CARS.brake[0] + 0.75], [0.85, 0.03, 0.1], GOLD, pulse, [0, s * 0.75, 0]);
    }
    // The same for the second leap, on the side of the dining roof that is whole.
    const [onVan, z] = [isPast && hero.z > CARS.brake[0] - 2 && hero.z < CARS.brake[1] + 0.6, CARS.diningRoof[0]];
    for (const x of LANDS) (o.lands && onVan ? goldLamp! : dullLamp!).put(place(x, ROOF + 0.72, TORN.end - 0.2));
    if (o.lands && onVan) {
      const [pulse, x] = [1.5 + 0.7 * Math.sin(clock * 14), (LANDS[0] + LANDS[1]) / 2];
      quick.box([x, ROOF + 0.03, z + 0.08], [3, 0.03, 0.1], GOLD, pulse);
      for (const s of SIDES) quick.box([x + s * 0.32, ROOF + 0.03, z + 0.75], [0.85, 0.03, 0.1], GOLD, pulse, [0, s * 0.75, 0]);
    }
  }

  function signals(w: World<TrainOwn>, mover: Scene["mover"], time: number): void {
    for (const { mover: name, lane, high, t, y: floor } of w.own.arms) {
      const pose = mover(name);
      if (pose.y < -100) continue;
      const { side, low, high: tall } = arms[lane]!;
      const kind = high ? tall : low;
      const y = high ? 0 : floor;
      masts[side > 0 ? 0 : 1]![high ? "high" : "low"].put(place(0, y, pose.z));
      // The arm drops into its lane as the light goes red, and jars.
      const down = clamp(t / 0.32, 0, 1);
      const roll = -side * (1.35 * (1 - down * down) + (down >= 1 ? 0.06 * Math.exp(-(t - 0.32) * 7) * Math.sin((t - 0.32) * 34) : 0));
      const put = place(side * PIVOT.x, y + (high ? PIVOT.high : PIVOT.low), pose.z, 0, 0, roll);
      kind.iron.put(put);
      if (Math.sin(time * 26) > -0.55) kind.light.put(put);
    }
  }

  /** How something on a hook swings. */
  function onHook(x: number, y: number, z: number, time: number): THREE.Matrix4 {
    return place(x, y, z, Math.sin(x * 5 + z) * 2, 0.07 * Math.sin(time * 2.6 + z), swing * 0.9 + 0.1 * Math.sin(time * 2.2 + z * 3));
  }
  /** What hangs from the beams of the goods wagon: which bay, which of `HUNG`, how far to the side. */
  const HOOKS = [[0, 3, -3.2], [2, 1, 2.9], [4, 0, -2.9], [7, 1, -3.1], [8, 3, 3], [9, 2, -2.6], [10, 0, 3], [11, 1, 2.5]] as const;
  /** A piece of the goods wagon that shakes, and then goes with the wind: walls fold outwards, roofs lift off and turn over, the end wall falls flat. */
  function torn(i: number, what: "wall" | "roof" | "end", side: number, time: number): THREE.Matrix4 | null {
    const [since, left] = [boardFalls.cracked[i] ?? null, boardFalls.gone[i] ?? null];
    const z = bayAt(i);
    if (left === null) {
      const shakes = since === null ? 0 : 0.02 * Math.min(1, (time - since) * 2);
      return place(Math.sin(time * 57 + i) * shakes, Math.sin(time * 49 + i * 3) * shakes, z, 0, 0, side * shakes * -1.6 * Math.min(1, since === null ? 0 : time - since));
    }
    const t = time - left;
    if (t > 2.6) return null;
    const jitter = 0.7 + 0.6 * hash(i * 3 + side + 5);
    if (what === "roof") return place(0, 0, 0).multiply(moved.makeTranslation(Math.sin(i * 2.1) * t * 1.6, 3.3 + 2.4 * t + 2.2 * t * t * jitter, z - 3 * t - 13 * t * t)).multiply(new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(-2.3 * t * jitter, 0.3 * t, Math.sin(i * 1.7) * t * 1.1))).multiply(new THREE.Matrix4().makeTranslation(0, -3.3, 0));
    if (what === "end") return place(0, CAR.sill - 5 * Math.max(0, t - 0.4) ** 2, z - 2 * t - 7 * t * t, 0, -1.5 * t * t - 0.3 * t).multiply(moved.makeTranslation(0, -CAR.sill, 0));
    const a = Math.min(2.8, 0.5 * t + 2.2 * t * t * jitter);
    return place(side * (4.1 + 1.4 * t), CAR.sill - 4.8 * Math.max(0, t - 0.45) ** 2, z - 1.5 * t - 8 * t * t * jitter, side * -0.5 * t, 0, -side * a).multiply(moved.makeTranslation(-side * 4.1, -CAR.sill, 0));
  }
  function wagon(base: Pose, time: number, boss: number | null): void {
    if (couplingGone === null) coupling.put(m.identity());
    else if (time - couplingGone < 2.5) {
      const t = time - couplingGone;
      coupling.put(place(t * 0.5, -5 * t * t, -t * 2.5, 0, -t * 0.9, t * 0.5));
    }
    if (base.y < -100) return;
    const over = boss === null ? 0 : Math.max(0, boss - 1.1);
    const lean = Math.min(1.1, 0.16 * over * over);
    turned.makeRotationZ(-lean);
    const holds = new THREE.Matrix4().makeTranslation(base.x, base.y, base.z).multiply(turned);
    front.put(holds);
    const put = (what: Thing, how: THREE.Matrix4 | null): void => void (how && what.put(moved.multiplyMatrices(holds, how)));
    const withFloor = (what: Thing, bay: number | null, x: number, z: number): void => {
      if (bay === null) return put(what, place(x, 0, z));
      const fallen = falls(boardFalls, bay, { x: 0, y: 0, z: 0, turn: 0 }, bayAt(bay), time);
      if (fallen) what.put(m.copy(holds).multiply(fallen).multiply(moved.makeTranslation(x, 0, z - bayAt(bay))));
    };
    let gone = 0;
    for (let i = 0; i < BOARDS.count; i++) {
      const isOpen = i >= BOARDS.open[0] && i <= BOARDS.open[1];
      if (boardFalls.gone[i] !== null) gone = i + 1;
      withFloor(boards, i, 0, bayAt(i));
      if (isOpen) withFloor(ropes, i, 0, bayAt(i));
      else SIDES.forEach((side, n) => put(bayWalls[n]![i > BOARDS.open[1] && i < 11 ? 1 : 0]!, torn(i, "wall", side, time)));
      put(roofs[isOpen ? 1 : 0]!, torn(i, "roof", 0, time));
      if (i === 5) put(stable, torn(i, "roof", 0, time));
    }
    for (const [bay, kind, x] of HOOKS) {
      const roof = torn(bay, "roof", 0, time);
      if (roof) put(hung[kind]!, roof.clone().multiply(onHook(x, CAR.ceiling - 0.16, 0, time)));
    }
    put(rear, torn(0, "end", 0, time));
    if (gone > 0) put(broken, place(0, 0, BOARDS.from + BOARDS.long * gone));
    GOODS.crates.forEach(({ x, z, bay }, i) => withFloor(crates[i]!, bay, x, z));
    withFloor(bales, GOODS.bale.bay, GOODS.bale.x, GOODS.bale.z);
  }

  /** The fire in front: it only glows while he lives, behind bars once he has come out of it, and breaks out when nobody is left to feed it. */
  function engine(w: World<TrainOwn>, boss: number | null, time: number, dt: number): void {
    if (w.part < 2) return;
    const led = firebox.leads?.(w);
    if (led) {
      blaze = led.open;
      const high = 1 + 0.05 * Math.sin(time * 17) + 0.04 * Math.sin(time * 29);
      fires[led.blazes > 0 ? 1 : 0]!.put(place(0, 0, CARS.tender[1]).scale(at.set(1, led.blazes > 0 ? high * led.blazes : high, 1)));
      gratings.forEach((one_, i) => one_.put(place(SIDES[i]! * 1.35, 0, CARS.tender[1] - 0.1, -SIDES[i]! * 2.5 * blaze)));
      return;
    }
    const wish = boss === null || boss < 0.5 || w.beats.stoker!.done !== null ? 1 : 0;
    const was = blaze;
    blaze = clamp(blaze + clamp(wish - blaze, -dt * 2.6, dt * 1.6), 0, 1);
    const z = CARS.tender[1];
    if (was > 0.05 && blaze <= 0.05) kit.sound("pursuer-slam", { x: 0, y: 1, z }, 1.4, 0.8);
    if (was <= 0.05 && blaze > 0.05) {
      kit.sound("pursuer-charge", { x: 0, y: 2, z }, 1.2, 0.8);
      kit.burst([0, 1.4, z - 0.4], 30, hex("#ffb35c"), 7, 0.1);
    }
    const flares = 1 + 0.05 * Math.sin(time * 17) + 0.04 * Math.sin(time * 29);
    fires[blaze > 0.35 && w.beats.stoker!.done !== null ? 1 : 0]!.put(place(0, 0, z).scale(at.set(1, flares, 1)));
    gratings.forEach((one_, i) => one_.put(place(SIDES[i]! * 1.35, 0, z - 0.1, -SIDES[i]! * 2.5 * smooth(0, 1, blaze))));
  }

  /** The sides of the tender: they stand, shake, and fold outwards one after the other; then the wind has the place to itself. */
  function openTender(w: World<TrainOwn>, hero: Scene["hero"], eye: Vec3, time: number, dt: number, clock: number): void {
    const { opens, gust } = w.own;
    if (opens === null) return;
    edges.put(m.identity());
    if (opens < RUN.opens.gone + 0.3) for (const [n, side] of SIDES.entries()) for (let i = 0; i < BUNKERS; i++) {
      const [z, turn] = [bunkerAt(i), side > 0 ? 0 : Math.PI];
      const t = opens - RUN.opens.falls - 0.05 * ((i * 2 + n) % 5);
      const leans = smooth(0, RUN.opens.falls, opens);
      if (t <= 0) {
        const shakes = 0.03 * leans;
        turned.makeRotationZ(-side * (0.07 * leans * leans + Math.sin(time * 53 + i * 2) * shakes * 0.7)).setPosition(side * EDGE + Math.sin(time * 61 + i) * shakes, Math.sin(time * 47 + i * 3) * shakes * 0.6, z);
        if (Math.random() < dt * 5 * leans) kit.burst([side * (EDGE - 0.4), 1.1, z + (Math.random() - 0.5) * 4], 3, INK.coalLight.color, 2, 0.08);
      } else {
        const jitter = 0.7 + 0.6 * hash(i * 3 + side + 5);
        turned.makeRotationZ(-side * Math.min(2.8, 0.07 + 0.7 * t + 2.4 * t * t * jitter)).setPosition(side * (EDGE + 0.1 + 1.6 * t), -5.2 * Math.max(0, t - 0.4) ** 2, z - 1.5 * t - 7 * t * t * jitter);
      }
      bunkers.put(m.copy(turned).multiply(moved.makeRotationY(turn)));
    }
    if (!gust) return;
    // The wind is seen before it is felt: thin streaks right across the floor, then a rush of them.
    const [first, blows] = [smooth(0, RUN.gusts.warns, gust.t), gust.t > RUN.gusts.warns];
    const fades = 1 - smooth(RUN.gusts.warns + RUN.gusts.lasts - 0.3, RUN.gusts.warns + RUN.gusts.lasts, gust.t);
    for (let i = 0; i < 34; i++) {
      const round = clock * ((blows ? 2.1 : 1) + 0.5 * hash(i)) + hash(i + 20);
      const [k, n] = [fract(round), Math.floor(round) * 13 + i];
      const [low, long] = [i % 3 === 0, (blows ? 2.4 : 1.3) * (0.6 + 0.6 * hash(n + 3))];
      const [y, z] = [low ? 0.06 : 0.3 + 2.3 * hash(n + 9), hero.z + (hash(n) - 0.42) * 20];
      const x = gust.way * (k * 15 - 7.5);
      // Close to the eye a streak would be a bar across the picture.
      if (z < CARS.tender[0] || z > CARS.tender[1] || Math.hypot(x - eye[0], z - eye[2]) < 5) continue;
      quick.box([x, y + 0.12 * Math.sin(k * 7 + n), z], [long, 0.02 + (blows ? 0.014 : 0), low ? 0.06 : 0.025], PALE, (blows ? 1.1 : 0.35 + 0.5 * first) * Math.sin(k * Math.PI) * fades);
    }
  }

  /** The firebox of the engine blows down a lane of the tender: sparks and heat at the front end first, then fire from there over the whole of it. */
  function roars({ x, y, z, hw = 0, hd = 0, t, warn, lasts }: Zone, on: boolean, near: number, left: number, dt: number): void {
    const [mouth, long] = [z + hd, hd * 2];
    if (!on) {
      for (let i = lot(4 + 26 * near * near, dt); i > 0; i--) roaring.spark.add([x + spread(hw * 0.7), y + 0.3 + Math.random() * 0.8, mouth], [spread(1), 0.8 + Math.random() * 1.6, -2 - 5 * near * Math.random()], 0.3 + Math.random() * 0.35, 0.08);
      for (let i = lot(9 * near, dt); i > 0; i--) roaring.core.add([x + spread(hw * 0.4), y + 0.7, mouth], [0, 0.1, -1], 0.3, 0.7 + 1.3 * near, 0, 0.5);
      return;
    }
    // It hurts everywhere in the lane at once, so it is everywhere from the first picture on.
    const more = warn + lasts - t;
    for (let i = lot(520 * left, dt); i > 0; i--) {
      const [off, fast, size] = [long * Math.random(), 12 + Math.random() * 6, 0.6 + 0.6 * Math.random()];
      const at = [x + spread(hw - 0.3), y + size * 0.35 + Math.random() * 0.75, mouth - off] as const;
      const lasting = Math.min(0.16 + Math.random() * 0.16, more + 0.06, Math.max(0.05, (long - off) / fast));
      roaring.jet.add([...at], [0, 0.5, -fast], lasting, size, Math.random() * 6);
      if (i % 4 === 0) roaring.core.add([...at], [0, 0, -fast], lasting, size * 1.4, 0, 0.6);
      if (i % 5 === 0) roaring.spark.add([...at], [spread(1), 1.5 + Math.random() * 2, -fast * 0.9], 0.3 + Math.random() * 0.2, 0.1);
      if (i % 9 === 0) roaring.smoke.add([at[0], y + 1.5, at[2]], [spread(0.4), 1.2, -3], 0.7, 1.2, Math.random() * 6, 0.7);
    }
  }

  /** The warnings of the train itself: a red lane, a row that will slide, a board that will go. */
  function danger(w: World<TrainOwn>, clock: number, dt: number): void {
    for (const zone of w.zones) {
      const [near, y] = [Math.min(1, zone.t / Math.max(0.01, zone.warn)), zone.y + 0.03];
      const glow = 0.8 + near * 1.3;
      const [hw, hd] = [zone.hw ?? 0, zone.hd ?? 0];
      if (zone.kind === "signal") {
        for (const s of SIDES) quick.box([zone.x + s * (hw - 0.05), y, zone.z], [0.09, 0.025, hd * 2], EMBER, glow);
        // Chevrons run down the lane, the way the arm will come.
        const n = Math.max(2, Math.round((hd * 2) / 1.9));
        for (let i = 0; i < n; i++) {
          const k = fract((i + 1 - fract(clock * 2.6)) / n);
          const z = zone.z - hd + k * hd * 2;
          const size = Math.min(1, 4 * k, 4 * (1 - k)) * (0.5 + 0.5 * near);
          for (const s of SIDES) quick.box([zone.x + s * hw * 0.36, y, z], [hw * 0.92 * size, 0.022, 0.09], EMBER, glow * 0.8, [0, s * -0.7, 0]);
        }
      } else if (zone.kind === "slide") {
        const on = zone.t >= zone.warn;
        for (const s of SIDES) quick.box([zone.x, y, zone.z + s * hd], [hw * 2, 0.025, 0.07], EMBER, on ? 1.9 : glow);
        for (const s of SIDES) quick.box([zone.x + s * hw, y, zone.z], [0.07, 0.025, hd * 2], EMBER, on ? 1.9 : glow);
        const to = -w.own.side;
        if (!on) for (let i = 0; i < 4; i++) {
          const k = fract(i / 4 + clock * 0.9);
          const x = zone.x + to * (k * 2 - 1) * hw * 0.92;
          const size = Math.min(1, 5 * k, 5 * (1 - k));
          for (const s of SIDES) quick.box([x, y, zone.z + s * hd * 0.36], [0.1, 0.022, hd * 0.95 * size], EMBER, glow * 0.8, [0, s * to * 0.62, 0]);
        }
      } else if (zone.kind === "engine-vent") {
        const on = zone.t >= zone.warn;
        const left = on ? 1 - smooth(zone.lasts - 0.25, zone.lasts, zone.t - zone.warn) : 1;
        for (const s of SIDES) quick.box([zone.x + s * (hw - 0.05), y, zone.z], [0.1, 0.03, hd * 2], EMBER, (on ? 2.1 : glow) * left);
        for (const s of SIDES) quick.box([zone.x, y, zone.z + s * hd], [hw * 2, 0.03, 0.09], EMBER, (on ? 2.1 : glow) * left);
        const n = Math.max(4, Math.round((hd * 2) / 1.7));
        for (let i = 0; i < n; i++) {
          const k = fract((i + 1 - fract(clock * (on ? 5.2 : 2.8))) / n);
          const z = zone.z - hd + k * hd * 2;
          const sz = Math.min(1, 4 * k, 4 * (1 - k));
          if (!on) for (const s of SIDES) quick.box([zone.x + s * hw * 0.34, y, z], [hw * 0.9 * sz * (0.45 + 0.55 * near), 0.025, 0.1], GOLD, glow * 0.85, [0, s * -0.68, 0]);
        }
        roars(zone, on, near, left, dt);
      } else if (zone.kind === "board") {
        for (const s of SIDES) quick.box([zone.x, y, zone.z + s * hd], [hw * 2, 0.02, 0.05], EMBER, glow);
        // Cracks that grow from the middle to both sides.
        for (const s of SIDES) for (let i = 0; i < 7; i++) {
          if (i / 7 > near * 1.15) continue;
          const x = (i + 0.5) * (hw / 7);
          quick.box([zone.x + s * x, y, zone.z + 0.16 * (i % 2 ? 1 : -1) * s], [hw / 6, 0.018, 0.035 + 0.05 * near * (1 - i / 9)], EMBER, glow, [0, (i % 2 ? 1 : -1) * 0.62, 0]);
        }
      }
    }
    // In the tunnel only what wants to bite can be seen under the seats.
    if (w.own.dark > 0.4) for (const foe of w.foes) {
      if (foe.who !== "trunk" || foe.mood === "windup" || foe.mood === "lunge") continue;
      const [sin, cos] = [Math.sin(foe.heading), Math.cos(foe.heading)];
      const glow = 0.4 * (1 + 0.6 * Math.sin(clock * 2.4 + foe.id));
      quick.box([foe.x + sin * 0.31, foe.y + 0.63, foe.z + cos * 0.31], [0.78, 0.028, 0.03], EMBER, glow, [0, foe.heading, 0]);
      for (const s of SIDES) quick.box([foe.x + cos * s * 0.44, foe.y + 0.63, foe.z - sin * s * 0.44], [0.03, 0.028, 0.5], EMBER, glow, [0, foe.heading, 0]);
    }
  }

  /** Air and sparks that rush past. */
  function rush({ w, eye, hero, clock }: Now): void {
    const { speed, dark } = w.own;
    const fast = clamp((speed - 6) / 20, 0, 1);
    const isOut = hero.y > ROOF - 1 || hero.z > CARS.tender[0] || [OPEN_WAGON, FRONT.deck, FRONT.last, CARS.passengers].some(([z0, z1], i) => hero.z > z0 && hero.z < z1 && (i < 3 || hour === "burnt"));
    if (fast > 0 && isOut && dark < 0.3 && !(known && firebox.leads?.(known)?.still)) for (let i = 0; i < 16; i++) {
      const round = clock * (1.25 + 0.5 * hash(i)) + hash(i + 40);
      const [k, n] = [fract(round), Math.floor(round) * 7 + i];
      const [x, y] = [(hash(n) - 0.5) * 15, 0.7 + hash(n + 9) * 5.4];
      if (Math.abs(x) < 2 && y < 2.6) continue;
      quick.box([hero.x + x, hero.y + y, eye[2] + 26 - k * 38], [0.014, 0.014, 2.6 * fast], PALE, 0.34 * Math.sin(k * Math.PI));
    }
    // Sparks out of the funnel and from under the wheels of the engine.
    if (w.part < 2) return;
    const orange = hex("#ff9a4a") as Rgb;
    for (let i = 0; i < 26; i++) {
      const round = clock * (0.5 + 0.3 * hash(i + 3)) + hash(i + 70);
      const [k, n] = [fract(round), Math.floor(round) * 11 + i];
      const isLow = i % 2 === 0;
      const side = hash(n + 5) < 0.5 ? -1 : 1;
      const x = isLow ? side * (4.9 + 2.6 * k * hash(n)) : (hash(n) - 0.5) * (1.6 + 9 * k);
      const y = isLow ? -0.9 + 3.2 * k * hash(n + 2) : 10.4 + 5 * Math.sin(k * 2.6) * (0.5 + hash(n + 2)) - 5.5 * k * k;
      const z = isLow ? CARS.tender[1] + 20.5 - 46 * k : CARS.tender[1] + 19.5 - 62 * k;
      const size = 0.075 * (1 - k * 0.7);
      quick.box([x, y + 0.2 * Math.sin(k * 20 + n), z], [size * 0.6, size * 0.6, size * (2 + 5 * fast)], orange, 2 * (1 - k) + 0.3);
    }
  }

  function happen(event: Happening): boolean | void {
    if (event.kind === "shot") {
      flash = 1;
      return;
    }
    if (event.kind !== "own") return;
    if (beside.happen(event) || ahead.happen(event)) return true;
    const { what, x, y, z, loud = 1 } = event;
    const from = { x, y, z };
    const dust = INK.stoneLight.color;
    switch (what) {
      case "slab cracks":
        kit.sound("stone", from, 1.3, 0.7);
        kit.burst([x, 0.1, z], 14, dust, 4.4, 0.12);
        break;
      case "slab falls":
        kit.sound("boss-land", from, 0.7, 0.8);
        kit.burst([x, 0.1, z], 22, dust, 5.4, 0.2);
        break;
      case "aboard":
        kit.sound("boss-snap", from, 0.8, 0.8);
        kit.sound("phone-blast", { x: 0, y: 3, z: z + 9 }, 0.9, 0.5);
        break;
      case "signal":
        kit.sound("clock-bell", from, 2.6, 1.6);
        kit.sound("weapon-switch", from, 2, 0.6);
        break;
      case "high signal":
        kit.sound("clock-bell", from, 3.4, 1.1);
        break;
      case "arm hits":
        kit.sound("pursuer-slam", from, 1.2 * loud, 1.35);
        kit.sound("clock-bell", from, 0.9, 0.7);
        kit.burst([x, y, z], 18, hex("#ffd9a0"), 6, 0.08);
        kit.shake(0.9);
        break;
      case "tunnel":
        kit.sound("boss-sweep", { x: 0, y: 2, z: z + 5 }, 1.7, 0.6);
        kit.sound("over", from, 0.35, 0.55);
        kit.shake(0.7);
        break;
      case "tunnel ends":
        kit.sound("sight-in", from, 0.8, 0.9);
        kit.sound("boss-sweep", { x: 0, y: 2, z: z - 5 }, 1.1, 1);
        break;
      case "hatch opens":
        kit.sound("boss-snap", from, 1.3, 1.1);
        kit.burst([x, y + 0.2, z], 8, INK.window.color, 3, 0.06);
        break;
      case "hatch shuts":
        kit.sound("pursuer-slam", from, 0.7, 1.7);
        break;
      case "lined up":
        kit.sound("sight-in", from, 1.4, 1.5);
        break;
      case "curve":
        kit.sound("boss-creak", from, 1.6, 0.6);
        break;
      case "tables slide":
        kit.sound("boss-sweep", from, 1.3 * loud, 0.8);
        break;
      case "tables stop":
        kit.sound("pursuer-slam", from, 0.9, 1.25);
        kit.sound("weak", from, 0.6, 1.3);
        kit.shake(0.6);
        kit.burst([x, 0.8, z], 12, INK.linen.color, 3, 0.07);
        break;
      case "crushed":
        kit.sound("pursuer-slam", from, 1.2, 1);
        kit.burst([x, 0.8, z], 14, INK.woodLight.color, 4, 0.08);
        kit.shake(0.8);
        break;
      case "door slams":
        kit.sound("pursuer-slam", from, 1.4 * loud, 1.1);
        kit.shake(0.5);
        break;
      case "uncoupled":
        kit.sound("boss-snap", from, 2, 0.6);
        kit.sound("boss-fall", { x: 3, y: -4, z: z - 8 }, 1.3, 0.7);
        kit.burst([x, 0, z + 1], 26, hex("#ffd9a0"), 6, 0.09);
        kit.shake(1.6);
        break;
      case "board cracks":
        kit.sound("boss-creak", from, 1.3, 1.3);
        kit.sound("boss-snap", from, 0.7, 1.4);
        kit.burst([x, 0.05, z], 10, INK.woodLight.color, 2.6, 0.07);
        break;
      case "board falls":
        kit.sound("boss-snap", from, 1.3, 0.75);
        kit.burst([x, -0.1, z], 16, INK.planks.color, 3.6, 0.12);
        break;
      case "pin holds":
        kit.sound("sight-in", from, 1.5, 1.2);
        kit.sound("boss-creak", { x: 0, y: -0.4, z }, 1.2, 0.8);
        break;
      case "pin held":
        kit.sound("sight-in", from, 1.7, 1.5);
        kit.sound("boss-snap", from, 1.5, 0.8);
        kit.shake(0.6);
        break;
      case "walls crack":
        kit.sound("boss-creak", from, 2.2, 0.6);
        kit.sound("stone", from, 1.4, 0.7);
        kit.shake(0.8);
        break;
      case "walls fall":
        kit.sound("boss-fall", { x: 5, y: 0, z }, 1.7, 0.7);
        kit.sound("boss-snap", { x: -5, y: 0, z }, 1.8, 0.6);
        kit.sound("boss-sweep", { x: 0, y: 3, z }, 1.3, 0.55);
        for (const s of SIDES) for (let i = 0; i < BUNKERS; i++) kit.burst([s * EDGE, 0.9, bunkerAt(i)], 14, INK.coalLight.color, 4.6, 0.16);
        kit.shake(1.7);
        break;
      case "gust":
        kit.sound("boss-sweep", from, 1.7, 0.5);
        break;
      case "engine vent":
        kit.sound("pursuer-charge", from, 1.45, 0.55);
        kit.burst([x, 1.2, z], 18, EMBER, 6.5, 0.12);
        kit.shake(0.55);
        break;
      default:
        return;
    }
    return true;
  }
  return { show, happen, draws: ["signal", "slide", "board", "engine-vent", ...AHEAD_DRAWS] };
}

/** The small van at the end of the dining carriages: it swings, and its roof is where he lands. */
function brakeVan(b: Brush): void {
  const [z0, z1] = CARS.brake;
  const [half, e, y, s] = [1.7, 2.05, ROOF, 3.12];
  const zc = (z0 + z1) / 2;
  plankFloor(b, z0, z1, half, INK.roof, INK.roofLight, y);
  const f = b.in({ y, z: zc, nod: -Math.PI / 2 });
  f.band([[-half + 0.18, -1.7], [half - 0.18, -1.7], [half - 0.18, 1.7], [-half + 0.18, 1.7]], 0.06, INK.giltDark, 0.012, true);
  f.band([[-0.95, 0], [0, -1.15], [0.95, 0], [0, 1.15]], 0.06, INK.giltDark, 0.012, true);
  f.band([[-0.5, 0], [0, -0.6], [0.5, 0], [0, 0.6]], 0.05, INK.giltDark, 0.012, true);
  const outline = (x: number, z: number, h: number): Vec3[] => [[-x, h, zc + z], [x, h, zc + z], [x, h, zc - z], [-x, h, zc - z]];
  const [top, low, base] = [outline(half, 1.9, y), outline(e, 2.2, s), outline(e, 2.2, s - 0.2)];
  for (let i = 0; i < 4; i++) {
    const j = (i + 1) % 4;
    b.quad(low[i]!, low[j]!, top[j]!, top[i]!, INK.roofLight);
    b.quad(base[i]!, base[j]!, low[j]!, low[i]!, INK.edge);
    b.bar(top[i]!, top[j]!, 0.03, INK.edge, 5);
  }
  const [w, d] = [1.85, 1.95];
  for (const [turn, wide, deep] of [[0, w, d], [Math.PI / 2, d, w], [Math.PI, w, d], [-Math.PI / 2, d, w]] as const) {
    const g = b.in({ z: zc, turn }).in({ z: deep });
    g.plate(-wide, wide, CAR.sill, s, [], INK.body);
    for (const x of [-1, 1]) g.box(x * (wide - 0.08), CAR.sill, 0.02, 0.16, s - CAR.sill, 0.06, INK.edge, "n");
    g.box(0, 0.82, 0.02, wide * 2, 0.08, 0.07, INK.gilt, "n");
    for (const x of [-0.75, 0.75]) {
      g.box(x, 1.2, 0.02, 0.85, 1.05, 0.03, INK.window, "nb");
      g.box(x, 2.25, 0.04, 1.02, 0.09, 0.07, INK.edge, "n");
      g.box(x, 1.12, 0.05, 1.02, 0.09, 0.09, INK.edge, "n");
      for (const u of [-0.47, 0, 0.47]) g.box(x + u, 1.2, 0.04, 0.07, 1.05, 0.06, INK.edge, "n");
    }
    deco(g.in({ y: 0.42 }), wide * 2 - 0.5, 0.6, INK.gilt, 0, 0.04);
    deco(g.in({ y: 2.6 }), wide * 2 - 0.5, 0.36, INK.gilt, 2, 0.035);
  }
  underframe(b, z0 - 0.1, z1 + 0.1, 1.75);
  // Chains and hoses that hang between it and its neighbours.
  for (const [z, way] of [[z0, -1], [z1, 1]] as const) for (const x of [-0.9, 0, 0.9]) {
    b.wire(Array.from({ length: 7 }, (_, i): Vec3 => [x * (1 - i / 14), -0.35 - 0.55 * Math.sin((i / 6) * Math.PI), z + way * (0.1 + i * 0.6)]), x ? 0.03 : 0.06, x ? INK.steel : INK.leather, 5);
  }
  for (const side of SIDES) b.wire([[side * 1.7, s + 0.1, z0 + 0.1], [side * 2.02, ROOF + 0.3, z0 + 0.1], [side * 2.02, ROOF + 1.22, z0 + 0.1]], 0.03, INK.brass, 5);
}
