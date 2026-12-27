import * as THREE from "three";
import { breathOf, draughtAt, fullAt } from "../../../src/levels/breath";
import { ASH, BED, CISTERN, DAMPERS, FLUES, GATES, GRATE, LIFT, SCREENS, SEAL, SHAFT, SOUTH, WEIGHTS, Y } from "../../../src/levels/places/shuttered-plan";
import type { FlueState, House } from "../../../src/levels/places/shuttered-rules";
import type { Happening, Pose } from "../../../src/levels/world";
import { hex, PaintMesh, random } from "../../../src/ui/campaign/town/mesh";
import { createHerd } from "../../arena/creatures/herd";
import { creature as sleeper } from "../creatures/shuttered-sleeper";
import { lampsIn } from "../../../src/levels/meets/shuttered";
import { isDark } from "../../../src/levels/foes/sleeper-under";
import { outOfPose } from "../greybox-shapes";
import { bakeField, type Mood, setField } from "../mood";
import type { Kit, Place, Scene, Thing } from "../things";
import { EMBER, flame, HOOD_HALO, type Hooded, type Site, STOREYS } from "./shuttered-kit";
import { nightOne } from "./shuttered-night-1-moves";
import { isAway, nightTwo } from "./shuttered-night-2-moves";
import { nightThree } from "./shuttered-night-3-moves";
import { LINES } from "./shuttered-rooms";
import { water } from "./shuttered-water";
import { buckle, crossbar, gateLong, grate, handWheel, lattice, links, mote, mourning, plate, platform, puff, screen, sheet, stumps, weight } from "./shuttered-works";
import { halos } from "./stairwell-glass";
import { siteOf } from "./stairwell-kit";

/** Everything in the expanded ×4 Shuttered House that moves, and the light, which goes with its breath. */

const { PI, sin, cos, min, max, floor, abs } = Math;
const clamp = (v: number, low = 0, high = 1): number => max(low, min(high, v));
const smooth = (a: number, b: number, v: number): number => {
  const k = clamp((v - a) / (b - a));
  return k * k * (3 - 2 * k);
};
/** How much of the gaslight is there, in the steps for which the light has been worked out. */
const LEVELS = [0, 0.45, 0.72, 1] as const;
/** While the lamps are out, only the moon is left, straight down. */
const DARK: Partial<Omit<Mood, "sky">> = { air: "#070e1c", below: "#101626", above: "#2b3a58", moon: "#8ea3cf" };
/** Under the courtyard it is wet and dark. */
const DEEP: Partial<Omit<Mood, "sky">> = { air: "#07111a", below: "#1d2632", above: "#2f3b4a", moon: "#55658a" };
const MOTES = 80;

export function moves(kit: Kit, lights: Hooded, _mood: Mood, bounds: readonly [number, number, number, number]): ReturnType<NonNullable<Place["create"]>> {
  const { quick, view } = kit;
  let seed = 300;
  const thing = (build: (site: Site) => void, most = 1): Thing => {
    const site = siteOf(seed++);
    build(site);
    return kit.thing(site.mesh, most);
  };
  const of = (build: (mesh: PaintMesh) => void, most = 1): Thing => {
    const mesh = new PaintMesh();
    build(mesh);
    return kit.thing(mesh, most);
  };

  // ---------- Light ----------

  const open = lights.lamps.filter((lamp) => !lights.hooded.includes(lamp));
  const fields = LEVELS.map((k) => bakeField([...lights.hooded, ...(k ? open.map((lamp) => ({ ...lamp, power: lamp.power * k })) : [])], [], bounds, STOREYS));
  let level = -1;
  let hushed = 0;
  let dims = 1;
  function shines(much: number): void {
    const wanted = LEVELS.reduce<number>((best, k, i) => (abs(k - much) < abs(LEVELS[best]! - much) ? i : best), 0);
    if (wanted === level) return;
    level = wanted;
    setField(view, fields[level]!);
  }
  const hood = hex(HOOD_HALO).join();
  const [burning, glass] = [lights.halos.filter(({ color }) => color.join() !== hood), lights.halos.filter(({ color }) => color.join() === hood)].map((some) => halos(view, some)) as [THREE.Mesh, THREE.Mesh];
  glass.visible = true;
  const flames = of((mesh) => flame(mesh, 0, 0, 0), lights.flames.length);
  const pool = water(view, lights.lamps);

  // ---------- Things ----------

  const gates = (["gate-1", "fire-gate", "gate-3", "gate-4", "ramp-gate"] as const).map((id) => {
    const { x, z, hw, low, high } = GATES[id];
    // They fold up against the outer wall, away from the shaft.
    const west = x < 0;
    return { id, at: [west ? x - hw : x + hw, low, z] as const, turn: west ? 0 : PI, open: 0, one: thing((site) => lattice(site, gateLong(id), high - low)) };
  });
  const [landing, door] = [thing((site) => lattice(site, LIFT.half * 2, 2.4)), thing((site) => lattice(site, GRATE.hw * 2, Y.court - 0.4 - Y.cistern))];
  const screens = thing(screen, SCREENS.at.length);
  const [lift, chains] = [thing(platform), of(links, 110)];
  const wheelPool = FLUES.length + DAMPERS.length;
  const wheels = [thing((site) => handWheel(site, false), wheelPool), thing((site) => handWheel(site, true), wheelPool)] as const;
  const plates = thing(plate, wheelPool);
  const weights = [thing((site) => weight(site, false), WEIGHTS.length), thing((site) => weight(site, true), WEIGHTS.length)] as const;
  const cloths = [0, 1, 2, 3, 4, 5].map((i) => thing((site) => mourning(site, i)));
  const buckles = thing(buckle, 6);
  const bars = [thing((site) => crossbar(site, false)), thing((site) => crossbar(site, true))] as const;
  const [whole, broken] = [thing(grate), thing(stumps)];
  const hung = LINES.flatMap(({ y, z, at }) => at.map((x) => ({ x, y: y + 0.3, z })));
  const sheets = [0, 1, 2, 3, 4, 5].map((i) => thing((site) => sheet(site, i), 4));
  const [puffs, dust] = [of(puff, 260), of(mote, MOTES)];
  const first = nightOne(kit, thing, puffs);
  const second = nightTwo(kit, thing);
  const third = nightThree(kit, thing);
  const all: readonly Thing[] = [...first.things, ...second.things, ...third.things, flames, ...gates.map(({ one }) => one), landing, door, screens, lift, chains, ...wheels, plates, ...weights, ...cloths, buckles, ...bars, whole, broken, ...sheets, puffs, dust];
  // Until it gets up, the bed is a bed: the same that he will fight, in the first moment of its rise.
  const bed = createHerd(view, sleeper, 1);

  const [m, n] = [new THREE.Matrix4(), new THREE.Matrix4()];
  const next = random(77);
  const grains = Array.from({ length: MOTES }, () => ({ x: next() * 16, y: next() * 3.4, z: next() * 16, size: 0.008 + next() * 0.013, turn: next() * 6 }));

  // ---------- Room by room ----------

  function gallery({ w, dream, mover }: Scene, house: House): void {
    for (let i = 0; i < SCREENS.at.length; i++) screens.put(outOfPose(mover(`screen-${i}`), m));
    WEIGHTS.forEach(({ x, y, z }, i) => {
      const state = house.weights[i];
      if (!state) return;
      const { gone, bolt } = state;
      const drop = gone === null ? 0 : min(1.0, 4.9 * gone * gone);
      weights[bolt !== null ? 1 : 0].put(m.makeRotationZ(gone === null ? sin(dream * 1.7 + i) * 0.05 : smooth(0.35, 0.55, gone) * 1.2).setPosition(x, y - drop, z + (gone === null ? 0 : 0.05)));
      if (bolt !== null) quick.hoop([x, Y.paper + 0.05, z - 0.5], 0.42, 0.04, hex("#ffb02e"), 0.7 + 0.3 * sin(dream * 4), 16);
    });
    void w;
  }

  /** A wheel on its wall: amber while it can be shot, and spinning while its flue is open. The plate goes up into the hood. */
  function flue(state: FlueState, wheel: { x: number; y: number; z: number }, mouth: { x: number; y: number; z: number }, turn: number, wall: number, { dream }: Scene, pull: number): void {
    const live = state.bolt !== null;
    const spin = state.gone === null ? 0 : 7 * (1 - Math.exp(-state.gone * 1.4)) * (state.open > 0.05 ? 1 : 0.6);
    m.makeRotationY(turn).multiply(n.makeRotationZ(spin)).setPosition(wheel.x, wheel.y, wheel.z);
    wheels[live ? 1 : 0].put(m);
    plates.put(m.makeRotationY(turn).setPosition(wall, mouth.y + state.open * 1.55, mouth.z).scale(new THREE.Vector3(1, 1 - state.open * 0.86, 1)));
    if (state.open < 0.3 || pull < 0.1) return;
    // The air itself, as it goes in.
    const into = turn > 0 ? -1 : 1;
    for (let i = 0; i < 16; i++) {
      const [k, at] = [(dream * 0.9 + i * 0.137) % 1, i * 2.399];
      const far = 8 * (1 - k) ** 1.4;
      const spread = 0.35 + far * 0.32;
      const y = mouth.y + 0.35 + (0.5 + 0.5 * sin(at)) * (0.8 + far * 0.12);
      const z = mouth.z + cos(at) * spread;
      const x = mouth.x - into * far;
      quick.beam([x, y, z], [x + into * (0.5 + 0.9 * k), y - (y - mouth.y - 0.8) * 0.12, z - cos(at) * 0.14], 0.012 + 0.012 * pull, hex("#9fb2cf"), 0.5 * pull);
    }
  }

  function courtyard(scene: Scene, house: House, t: number): void {
    const { w } = scene;
    const pull = max(0, draughtAt(t));
    house.dampers.forEach((state, i) => flue(state, DAMPERS[i]!.wheel, DAMPERS[i]!.mouth, (DAMPERS[i]!.side < 0 ? 1 : -1) * (PI / 2), DAMPERS[i]!.side * SHAFT.half, scene, pull));
    // Six layers of cloth (i = 0..5) and the iron bar behind them (last index, i = 6 in expanded rules).
    const barIndex = house.seal.length - 1;
    if (!w.off.has("curtain")) {
      house.seal.forEach(({ gone, bolt }, i) => {
        const isBar = i === barIndex;
        const at = { x: isBar ? 0 : ((i % 3) - 1) * 2.4, y: SEAL.y + (i % 2) * 0.3, z: SEAL.z };
        if (isBar) {
          const fall = gone === null ? 0 : min(1, gone / 0.5) ** 2;
          bars[bolt !== null ? 1 : 0].put(m.makeRotationZ(fall * 0.12).setPosition(0, at.y - fall * (at.y - Y.court - 0.12), SEAL.z + 0.28));
          return;
        }
        const falls = gone === null ? 0 : smooth(0, 0.85, gone);
        if (falls >= 1) return;
        const breath = sin(scene.dream * 0.8 + i) * 0.012 + (fullAt(t) - 0.5) * 0.05;
        m.makeTranslation(0, Y.court, SEAL.z - 0.1 + i * 0.055).multiply(n.makeRotationX(-breath - falls * 0.12)).multiply(n.makeScale(1, max(0.02, 1 - falls), 1 + falls * 2.5));
        cloths[i % cloths.length]!.put(m);
        if (bolt !== null) buckles.at(at.x, at.y, SEAL.z - 0.18);
      });
    }
    if (house.grate === null) whole.at(0, Y.court, GRATE.z0);
    else broken.at(0, Y.court, GRATE.z0);
    if (house.grate === null && !isAway(w.s) && !w.foes.some(({ who }) => who === "sleeper")) {
      bed.put(m.makeRotationY(BED.heading).setPosition(BED.x, BED.y, BED.z), { act: "rise", t: 0, time: scene.dream, seed: 1, way: 0, speed: { ahead: 0, left: 0 } });
    }
  }

  function shaft({ w, mover, hero }: Scene, t: number): void {
    const pose: Pose = mover("lift");
    lift.put(outOfPose(pose, m));
    const top = Y.well + 5.55;
    if (w.part >= 1 || hero.y < Y.paper) {
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
        const [cx, cz] = [sx * (LIFT.half - 0.1), LIFT.z + sz * (LIFT.half - 0.4)];
        const long = top - pose.y - 0.2;
        const count = max(0, Math.ceil(long));
        for (let i = 0; i < count; i++) {
          const y = top - i - 1;
          const cut = max(0, pose.y + 0.2 - y);
          chains.put(m.makeScale(1, 1 - cut, 1).setPosition(cx, y + cut, cz));
        }
      }
    }
    // The sheets lean into the shaft as it draws in, and out of it again.
    const lean = draughtAt(t) * 0.16;
    hung.forEach(({ x, y, z }, i) => {
      const [toX, toZ] = [-x, SHAFT.z - z];
      const far = Math.hypot(toX, toZ) || 1;
      const own = sin(w.dream * 0.7 + i * 1.9) * 0.05;
      m.makeTranslation(x, y, z).multiply(n.makeRotationX(-(lean * toZ) / far - own)).multiply(n.makeRotationZ((lean * toX) / far + own * 0.5)).multiply(n.makeRotationY(sin(i * 2.3) * 0.25));
      sheets[i % sheets.length]!.put(m);
    });
  }

  /** Soot: ward (part 2, +z), rim (part 3, -z), and Courtyard phase-2 (part 5, blows inward along X). */
  function soot({ w, dream }: Scene, house: House): void {
    house.ash.forEach((zone, i) => {
      if (!zone) return;
      const one = ASH[i]!;
      const y = one.y + 0.045;
      const over = zone.hit === null ? 0 : zone.hit;
      const fades = zone.hit === null ? 1 : 1 - smooth(zone.lasts * 0.75, zone.lasts, zone.hit);
      if (fades <= 0) return;
      const near = clamp(zone.t / zone.warn);
      const strong = (zone.hit === null ? 0.35 + 0.65 * near : 1.2) * fades;
      for (const s of [-1, 1]) {
        quick.box([one.x + s * one.hw, y, one.z], [0.07, 0.02, one.hd * 2], EMBER, strong);
        quick.box([one.x, y, one.z + s * one.hd], [one.hw * 2, 0.02, 0.07], EMBER, strong);
      }
      const alongX = one.where === "yard" || Boolean(one.phase2);
      const high = one.where === "ward" ? 3.35 : 1.35;
      const count = zone.hit === null ? 6 : 14;
      for (let k = 0; k < count; k++) {
        const own = (k * 0.618) % 1;
        const reach = zone.hit === null ? 0.05 * near : clamp(over / 0.4 - own * 0.25) * (0.12 + 0.88 * ((k + 0.5) / count));
        const jitter = (((k * 0.618 + 0.31 * (k % 3)) % 1) - 0.5) * 2;
        const [x, z] = alongX
          ? [one.x - one.to * (one.hw + 0.05) + one.to * reach * (one.hw * 2 - 0.3), one.z + jitter * (one.hd - 0.5)]
          : [one.x + jitter * (one.hw - 0.35), one.z - one.to * (one.hd + 0.05) + one.to * reach * (one.hd * 2 - 0.5)];
        const size = (zone.hit === null ? 0.05 + 0.13 * near * own : 0.28 + 0.42 * reach + 0.07 * sin(dream * 7 + k)) * fades;
        if (size > 0.03) puffs.at(x, one.y + high * (1 - reach) ** 1.6 + (zone.hit === null ? 0.55 * own : 0.35 + 0.25 * own), z, dream + k, size);
      }
    });
    void w;
  }

  return {
    draws: [...first.draws, ...second.draws, ...third.draws, "house-soot", "transom-weight", "damper-wheel", "nailed-cloth", "seal-bar"],
    show(scene) {
      const { w, hero, dt, dream } = scene;
      const house = w.own as House;
      const t = breathOf(w);
      for (const one of all) one.clear();
      bed.clear();
      // What slept under breathes the lamps out as well; only those under glass burn on.
      hushed += (Number(w.foes.some((foe) => foe.who === "sleeper" && isDark(foe))) - hushed) * min(1, dt * 9);
      // In both scenes the house puts them out itself, and lights them again as the fight begins.
      const scene_ = w.meet ? lampsIn(w.meet.plan.beat, w.meet.t) : 1;
      dims += (scene_ - dims) * min(1, dt * (scene_ < dims ? 20 : 1.4));
      const lamps = house.lamps * (1 - hushed) * dims;
      shines(lamps);
      const deep = smooth(Y.court - 0.6, Y.cistern + 0.6, hero.y);
      if (house.lamps < 1) kit.mood?.(DARK, 1 - house.lamps);
      else if (deep > 0) kit.mood?.(DEEP, deep);
      burning.visible = lamps > 0.05;
      if (lamps > 0.05) {
        lights.flames.forEach(([x, y, z], i) => {
          const near = abs(y - hero.y) < 9;
          const wild = near ? 1 + 0.12 * sin(dream * 9 + i * 1.7) + 0.06 * sin(dream * 23 + i) : 1;
          const bow = near ? draughtAt(t) * 0.3 + (1 - lamps) * 0.8 : 0;
          const [dx, dz] = [-x, SHAFT.z - z];
          const far = Math.hypot(dx, dz) || 1;
          flames.put(m.makeRotationX((bow * dz) / far).multiply(n.makeRotationZ((-bow * dx) / far)).multiply(n.makeScale(1, wild * (0.35 + 0.65 * lamps), 1)).setPosition(x, y, z));
        });
      }

      for (const gate of gates) {
        gate.open = w.off.has(gate.id) ? (w.time < 0.1 ? 1 : min(1, gate.open + dt / 1.1)) : 0;
        const k = 1 - 0.88 * smooth(0, 1, gate.open);
        gate.one.put(m.makeRotationY(gate.turn).multiply(n.makeScale(k, 1, 1)).setPosition(...gate.at));
      }
      if (!w.off.has("lift-gate")) landing.at(-LIFT.half, Y.well, SOUTH - 0.06);
      if (!w.off.has("cistern-door")) door.at(-GRATE.hw, Y.cistern, CISTERN.z0 - 0.1);
      if (hero.y > Y.paper - 4 && hero.y < Y.top + 1) gallery(scene, house);
      if (hero.y > Y.foundry - 6 && hero.y < Y.flue + 2) {
        house.flues.forEach((state, i) => flue(state, FLUES[i]!.wheel, FLUES[i]!.mouth, -PI / 2, FLUES[i]!.wallX, scene, max(0, draughtAt(t))));
      }
      first.show(scene, house);
      second.show(scene, house);
      third.show(scene, house);
      courtyard(scene, house, t);
      shaft(scene, t);
      soot(scene, house);
      pool.breathes(floor(w.dream / 8) + fullAt(t));

      // Dust goes with the air: towards the shaft, and back.
      const drift = fullAt(t) * 2.4;
      const wrap = (v: number, about: number): number => about + ((((v - about) % 16) + 24) % 16) - 8;
      for (const grain of grains) {
        const [x, z] = [wrap(grain.x, hero.x), wrap(grain.z, hero.z)];
        const [dx, dz] = [-x, SHAFT.z - z];
        const far = Math.hypot(dx, dz) || 1;
        const go = min(far, drift);
        dust.at(x + (dx / far) * go + sin(dream * 0.5 + grain.turn) * 0.2, hero.y + 0.3 + ((grain.y + dream * 0.03) % 3.4), z + (dz / far) * go, dream * 0.4 + grain.turn, grain.size);
      }
      for (const one of all) one.show();
      bed.show();
    },
    happen(event: Happening): boolean | void {
      if (event.kind !== "own") return;
      if (first.happen(event) || second.happen(event) || third.happen(event)) return true;
      const at = { x: event.x, y: event.y, z: event.z };
      const play = (sound: string, loud: number, pace = 1): true => {
        kit.sound(sound, at, loud, pace);
        return true;
      };
      const flies = (count: number, color: string, fast = 3, size = 0.08): void => kit.burst([at.x, at.y, at.z], count, hex(color), fast, size);
      switch (event.what) {
        case "inhale": return play("wave", 0.4, 0.5);
        case "exhale": return play("wave", 0.34, 0.4);
        case "gutters": return play("fizzle", 0.7, 0.8);
        case "lamps-out": return play("fizzle", 1, 0.55);
        case "soot":
          flies(16, "#2a2830", 4, 0.14);
          return play("wave", 0.8, 0.8);
        case "transom-weight-breaks":
          flies(14, "#ffb02e");
          return play("boss-snap", 1, 0.9);
        case "damper-wheel-breaks":
          flies(14, "#ffb02e");
          return play("boss-creak-2", 1.2, 1.2);
        case "nailed-cloth-breaks":
          flies(18, "#8f959b", 3, 0.1);
          return play("slash", 1, 0.7);
        case "seal-bar-breaks":
          flies(18, "#ffb02e");
          kit.shake(0.2);
          return play("boss-land", 1, 1.1);
        case "flue-bites":
          kit.shake(0.25);
          flies(20, "#2a2830", 4, 0.12);
          return play("teeth-bite", 1.3, 0.6);
        case "lift-goes":
          kit.shake(0.2);
          return play("boss-creak-1", 1.3, 0.7);
        case "chains": return play("clock-tick", 0.6, 0.6);
        case "lift-lands":
          kit.shake(0.35);
          flies(26, "#8f959b", 3, 0.09);
          return play("boss-land", 1.2, 0.8);
        case "grate-breaks":
          kit.shake(0.6);
          flies(40, "#59627a", 6, 0.12);
          return play("boss-fall", 1.4, 0.8);
      }
    },
  };
}
