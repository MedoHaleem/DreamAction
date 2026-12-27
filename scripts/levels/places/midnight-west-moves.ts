import { Matrix4 } from "three";
import { FACES, paints, stairAt } from "../../../src/levels/places/midnight-west";
import { BARREL, BELT, FOLDS, HOME, KEY, PINS, pinsAt, POOLS, POT, POTS, SHOP, STAIR, TINS, TRAIN_RIDES } from "../../../src/levels/places/midnight-west-plan";
import type { MidnightOwn } from "../../../src/levels/places/midnight-own";
import { P } from "../../../src/levels/places/midnight-way";
import type { Happening } from "../../../src/levels/world";
import { hex, PaintMesh, type Vec3 } from "../../../src/ui/campaign/town/mesh";
import { outOfPose } from "../greybox-shapes";
import type { Kit, Scene, Shown, Thing } from "../things";
import { tread } from "./midnight-house";
import { fine, L, type Look, T, tint } from "./midnight-kit";
import { brush, tin } from "./midnight-shop";
import { trainKey, wagons } from "./midnight-station";
import { HOLES, keyWings, pin, slat } from "./midnight-works";

/** What moves in the second turn: the train, the paint line, the tins, the folding stair, the band of the music box and its key. */

const { sin, cos, PI, max, min, floor } = Math;
const [AMBER, GOLD, CREAM] = [hex("#ffb02e"), hex("#ffd75e"), hex("#fff3d2")];
const COLOURS = [T.candy, T.mint, T.tape];
const SLAT = 0.86;
const STEPS = 13;

export function westMoves(kit: Kit): Pick<Shown, "show" | "happen"> {
  const { quick } = kit;
  const all: Thing[] = [];
  const of = (build: (m: PaintMesh) => void, most = 1): Thing => {
    const mesh = new PaintMesh();
    build(mesh);
    const thing = kit.thing(mesh, most);
    all.push(thing);
    return thing;
  };
  const [train, key] = [of(wagons), of(trainKey)];
  // Blank dolls on the belt, and the same with a scarf and a face.
  const doll = (m: PaintMesh, faced: boolean): void => {
    m.lathe(0, 0, 0, [[0.3, 0], [0.42, 0.12], [0.46, 0.42], [0.36, 0.78], [0.22, 0.88]], fine(faced ? T.candy : T.limewood), 11);
    m.lathe(0, 0.84, 0, [[0.22, 0], [0.3, 0.16], [0.28, 0.36], [0.14, 0.5], [0, 0.53]], fine(faced ? L.crimson : T.limewood), 11);
    if (!faced) return;
    m.lathe(0, 0, 0, [[0.43, 0.24], [0.475, 0.3], [0.475, 0.44], [0.45, 0.5]], fine(T.tape), 11);
    for (const s of [-1, 1]) m.lathe(0.27, 1.02, s * 0.09, [[0, 0], [0.05, 0.05], [0, 0.1]], L.ink, 6);
  };
  const [blank, faced] = [of((m) => doll(m, false), 14), of((m) => doll(m, true), 14)];
  const pots = [false, true].map((broken) => of((m) => {
    const look: Look = broken ? L.bronze : { color: AMBER, glow: 0.85, map: L.steel.map };
    const r = POT.r;
    m.lathe(0, 0, 0, broken ? [[0, -r], [r * 0.8, -r * 0.7], [r, -0.1], [r * 0.9, 0.02]] : [[0, -r], [r * 0.8, -r * 0.7], [r, 0], [r * 0.84, r * 0.7], [r * 0.5, r * 0.9], [r * 0.6, r * 1.1]], look, 12);
    m.wire(Array.from({ length: 9 }, (_, i): Vec3 => [0, r * 0.8 + sin((i * PI) / 8) * 0.34, cos((i * PI) / 8) * r * 0.8]), 0.035, L.iron, 4);
  }, 3));
  const brushes = COLOURS.map((look) => of((m) => brush(m, 1.1, 0.2, look), 3));
  const pools = POOLS.map(({ r }, i) => of((m) => {
    const look: Look = { ...fine(tint(COLOURS[i]!, 1.15)), id: m.freshId() };
    const n = 40;
    const rim = (a: number): number => r * (0.93 + 0.08 * sin(a * 5 + i) + 0.05 * sin(a * 9 + i * 3));
    for (let k = 0; k < n; k++) {
      const [a, b] = [(k * PI * 2) / n, ((k + 1) * PI * 2) / n];
      const p = (t: number, q: number, y: number): Vec3 => [sin(t) * rim(t) * q, y, cos(t) * rim(t) * q];
      m.quad(p(a, 1, 0.004), p(b, 1, 0.004), p(b, 0.95, 0.035), p(a, 0.95, 0.035), tint(look, 0.8), [0, 1, 0]);
      m.quad(p(a, 0.95, 0.035), p(b, 0.95, 0.035), p(b, 0, 0.035), p(a, 0, 0.035), look, [0, 1, 0]);
      // A wet light that lies on it.
      if (k % 10 < 5) m.quad(p(a, 0.72, 0.04), p(b, 0.72, 0.04), p(b, 0.64, 0.04), p(a, 0.64, 0.04), { ...tint(look, 1.7), glow: 0.35 }, [0, 1, 0]);
    }
  }));
  const tins = TINS.map((_, i) => of((m) => tin(m, [T.candy, T.tape, T.paperBlue][i]!, 2.4)));
  const deep = (STAIR.hd * 2) / STEPS;
  const rise = (HOME.upper - HOME.ground) / STEPS;
  const treads = of((m) => tread(m, deep, rise), STEPS);
  const [slats, pins] = [of((m) => slat(m, SLAT), 34), of((m) => pin(m, PINS.high), 60)];
  const wings = of(keyWings);

  const [m1, m2] = [new Matrix4(), new Matrix4()];
  let [flat, turned, played] = [0, 0, -1];

  function station({ w, mover, clock, dt }: Scene, { west }: MidnightOwn): void {
    if (w.part < P.carousel || w.part > P.house) return;
    const at = mover("train");
    train.put(outOfPose(at, m1));
    const rides = west.ride !== null && west.ride < TRAIN_RIDES;
    turned += dt * (rides ? 2.2 : 0.12);
    m2.makeRotationX(turned).setPosition(1.95, 0.25, -2.6);
    key.put(m1.multiply(m2));
    const state = w.beats["b-train"]!;
    if (state.begun !== null && west.ride === null) quick.hoop([at.x, at.y + 0.05, at.z], 1.3 + 0.2 * sin(clock * 3), 0.09, GOLD, 1, 22);
  }

  function shop({ w, dream, clock }: Scene, { west }: MidnightOwn): void {
    if (w.part < P.carousel || w.part > P.house) return;
    const runs = paints(west);
    const stood = w.beats["b-line"]!.begun === null ? dream * 0.4 : west.line;
    const long = BELT.hd * 2;
    // They come out of the wall in the north, blank, and have a face once they are past the second brush.
    for (let i = 0; i < 7; i++) {
      const u = (stood * BELT.pace + i * BELT.each) % long;
      const z = BELT.z + BELT.hd - u;
      const faces = u > long * 0.62;
      (faces ? faced : blank).put(m1.makeRotationY(sin(i * 2 + dream) * (runs ? 0.08 : 0.02)).setPosition(BELT.x, SHOP.y + BELT.high + 0.02, z));
    }
    for (let i = 0; i < 20; i++) {
      const z = BELT.z + BELT.hd - ((stood * BELT.pace + i * 0.86) % long);
      quick.box([BELT.x, SHOP.y + BELT.high - 0.02, z], [1.5, 0.05, 0.08], T.umber.color, 0);
    }
    POTS.forEach(({ x, y, z }, i) => {
      const broken = west.broken[i]!;
      pots[broken ? 1 : 0]!.at(x, y, z);
      const works = runs && !broken;
      const dab = works ? max(0, sin(dream * 3.4 + i * 2)) * 0.5 : 0.62;
      brushes[i]!.put(m1.makeRotationX(works ? 0.35 * sin(dream * 6.8 + i) : 0.2).setPosition(x, y - 1.9 + dab, z + 0.45));
      if (broken) for (let k = 0; k < 3; k++) quick.box([x + 0.2 * (k - 1), y - 0.7 - k * 0.2, z], [0.06, 0.9 + k * 0.4, 0.06], COLOURS[i]!.color, 0.1);
      if (!broken && w.beats["b-line"]!.begun !== null) quick.hoop([x, y - 0.62, z], 0.62 + 0.06 * sin(clock * 5 + i), 0.05, AMBER, 0.9, 18);
      // What has run out of it lies on the floor.
      const spilt = west.broken.filter(Boolean).length;
      if (spilt > i) pools[i]!.at(POOLS[i]!.x, SHOP.y, POOLS[i]!.z);
    });
    // Where the next one steps down.
    if (runs && west.line > 0 && west.line < FACES.next) quick.hoop([BELT.wakes.x, SHOP.y + 0.04, BELT.wakes.z], 0.8, 0.05, hex("#ff4a22"), 0.4 + 0.4 * sin(clock * 6), 20);
  }

  function house({ w, mover, dt }: Scene, { west }: MidnightOwn): void {
    if (w.part < P.shop || w.part > P.works) return;
    TINS.forEach((_, i) => {
      const { x, y, z } = mover(`tin-${i}`);
      tins[i]!.at(x, y, z);
    });
    // Steps, or a slide: each board tips about its back edge until they lie in one plane.
    const is = w.beats["b-folding-stair"]!.begun !== null && w.beats["b-folding-stair"]!.done === null ? stairAt(west.folds) : "steps";
    flat += ((is === "flat" ? 1 : 0) - flat) * min(1, dt * (is === "flat" ? 26 : 9));
    const slope = Math.atan2(HOME.upper - HOME.ground, STAIR.hd * 2);
    const shake = is === "rattles" ? 0.035 : 0;
    for (let i = 0; i < STEPS; i++) {
      const z = STAIR.z - STAIR.hd + i * deep;
      const y = HOME.upper - (i + (1 - flat) * 0.5) * rise;
      treads.put(m1.makeRotationX(slope * flat + shake * sin(west.folds * 70 + i * 2)).setPosition(STAIR.x + shake * sin(west.folds * 90 + i), y + shake * cos(west.folds * 80 + i * 3), z));
    }
    if (is === "rattles") for (const s of [-1, 1]) quick.beam([STAIR.x + s * 1.5, HOME.ground + 0.1, STAIR.z + STAIR.hd], [STAIR.x + s * 1.5, HOME.upper + 0.1, STAIR.z - STAIR.hd], 0.09, hex("#ff4a22"), 0.5 + 0.5 * ((west.folds / FOLDS.warn) % 1));
  }

  function works({ w, dream, clock }: Scene, { west }: MidnightOwn): void {
    if (w.part < P.house || w.part > P.backwards) return;
    const x0 = BARREL.x - BARREL.hw;
    const n = Math.ceil((BARREL.hw * 2) / SLAT);
    for (let i = 0; i < n; i++) slats.at(x0 + ((i * SLAT + dream * PINS.pace) % (n * SLAT)) + 0.1, 7.6, BARREL.z);
    for (const { x, gap, nth } of pinsAt(dream)) {
      for (let k = 0; k < 13; k++) {
        const z = BARREL.z - BARREL.hd + 0.55 + k * 0.81;
        if (Math.abs(z - gap) < PINS.half) continue;
        // They come up over the first drum and go down over the last.
        const sunk = max(0, 1 - (x - PINS.from) / 1.2) + max(0, 1 - (PINS.to - x) / 1);
        pins.put(m1.makeTranslation(x, 7.6 - sunk * PINS.high, z));
      }
      if (w.part === P.works && x > 95 && x < 96 && nth !== played) {
        played = nth;
        kit.sound("clock-bell", { x: 95.4, y: 9, z: gap }, 0.4, [1.5, 1.26, 1.68, 1.12, 2, 1.88, 1.4, 1][nth % 8]!);
      }
      // A lane of light goes with each gap.
      if (w.part === P.works) for (const s of [-1, 1]) quick.box([x, 7.62, gap + s * PINS.half], [1.6, 0.03, 0.07], GOLD, 0.7);
    }
    wings.put(m1.makeRotationY((west.wound / KEY.winds) * PI * 2 * 4 * 0.25 + (w.beats["b-tune"]!.begun !== null ? -dream * 0.4 : 0)).setPosition(KEY.x, 13.1, KEY.z));
    const wind = w.beats["b-wind"]!;
    if (wind.begun !== null && wind.done === null) {
      const at: Vec3 = [KEY.x, 7.65, KEY.z];
      quick.hoop(at, KEY.plate, 0.1, GOLD, 0.6 + 0.2 * sin(clock * 3), 44);
      quick.hoop(at, KEY.plate - 0.35, 0.34, GOLD, 1.3, 60, 0, (west.wound / KEY.winds) * PI * 2);
      for (let i = 0; i < 4; i++) quick.box([KEY.x + sin((i * PI) / 2) * (KEY.plate - 0.35), 7.67, KEY.z + cos((i * PI) / 2) * (KEY.plate - 0.35)], [0.1, 0.05, 0.7], CREAM, west.wound > (i * KEY.winds) / 4 ? 1.4 : 0.4, [0, (i * PI) / 2, 0]);
    }
    // The holes of the ribbon light up in time, from the key to the carousel.
    const tune = w.beats["b-tune"]!;
    if (tune.begun === null) return;
    const beat = floor((w.time - tune.begun) * 7);
    for (const { x, y, z, turn, nth } of HOLES) {
      const since = (beat - nth) % 26;
      if (since < 0 || since > 4) continue;
      quick.box([x, y + 0.02, z], [0.32, 0.03, 0.58], nth % 3 ? GOLD : CREAM, 1.5 - since * 0.28, [0, turn, 0]);
    }
  }

  return {
    show(scene) {
      const own = scene.w.own as MidnightOwn;
      for (const thing of all) thing.clear();
      station(scene, own);
      shop(scene, own);
      house(scene, own);
      works(scene, own);
      // The Drum Major under his own horses: his key lies bare.
      const { west } = own;
      if (scene.w.part === P.backwards && scene.w.dream < west.downs) {
        const major = scene.w.foes.find(({ who, beat }) => who === "tin_hussar" && beat === "b-major");
        if (major) quick.hoop([major.x, major.y + 0.06, major.z], 1.1 + 0.1 * sin(scene.clock * 8), 0.1, AMBER, 1.1, 26);
      }
      for (const thing of all) thing.show();
    },
    happen(event: Happening) {
      if (event.kind !== "own") return;
      const at: Vec3 = [event.x, event.y, event.z];
      const done = (..._: void[]): true => true;
      const puff = (look: Look, count: number, fast: number, size = 0.08): void => kit.burst(at, count, look.color, fast, size, 7);
      switch (event.what) {
        case "train-starts": return done(kit.sound("windup", event, 1.1, 0.7), kit.shake(0.16));
        case "train-halts": return done(kit.sound("boss-creak-1", event, 0.7, 1.4), kit.sound("clock-bell", event, 0.5, 1.9), kit.shake(0.12));
        case "doll-wakes": return done(kit.sound("sight-in", event, 0.7, 0.8), puff(T.candy, 12, 3));
        case "pot-breaks": return done(kit.sound("boss-snap", event, 1, 1.5), kit.shake(0.14), puff(COLOURS[POTS.findIndex(({ z }) => z === event.z)] ?? T.tape, 34, 5, 0.12));
        case "line-stops": return done(kit.sound("boss-creak-2", event, 1, 0.7), kit.shake(0.1));
        case "slides-into": return done(kit.sound("strike", event, 1, 0.8), puff(T.tape, 14, 4));
        case "stair-rattles": return done(kit.sound("windup", event, 0.9, 1.5));
        case "stair-folds": return done(kit.sound("boss-snap", event, 1.1, 0.8), kit.shake(0.14));
        case "pin-strikes": return done(kit.sound("clock-bell", event, 1.1, 0.7), kit.shake(0.25), puff(L.gilt, 14, 4));
        case "key-turned": return done(kit.sound("clock-bell", event, 1.2, 0.8), kit.sound("windup", event, 1, 0.6), kit.shake(0.3), puff(L.gilt, 30, 6));
        case "major-falls": return done(kit.sound("pursuer-slam", event, 1.2, 0.9), kit.shake(0.4), puff(L.gilt, 28, 5));
      }
    },
  };
}
