import * as THREE from "three";
import { type BridgeOwn, HUB, PART } from "../../../src/levels/places/bridge-plan";
import { FLUSH, HALL, PASSAGE, PLINTH, STAIR_UP, WHEELS } from "../../../src/levels/places/bridge-sluices";
import { DEEP, DOOR, NICHE, NICHES, STOP, TUBE } from "../../../src/levels/places/bridge-tram";
import type { Happening, World } from "../../../src/levels/world";
import { hex } from "../../../src/ui/campaign/town/mesh";
import type { Kit, Scene } from "../things";
import type { FarWater } from "./bridge-far-moves";
import { EYE_AT, eyeMesh, floodMesh, lidMesh, sluiceDoorMesh, surgeMesh, wheelMesh } from "./bridge-hall";
import { P } from "./bridge-iron";
import { wireGateMesh } from "./bridge-light";
import { createCarried } from "./bridge-paint";
import { PASSER, passerMesh } from "./bridge-passer";
import { TUBE_LAMPS, tubeDoorMesh, tubeLampMesh } from "./bridge-tube";

/** What moves below the river: lamps that go out together, the river in the tube, wheels, doors, the flood, and what goes by behind the glass. */

const [EMBER, GOLD, FOAM, DUST, PAPER, GREEN] = [hex("#ff4a22"), hex("#ffd75e"), hex("#eef7f0"), hex("#8f9a90"), hex("#d5cba8"), hex("#8fe0c0")];
const Z = HUB.z;
const smooth = (a: number, b: number, v: number): number => {
  const k = Math.max(0, Math.min(1, (v - a) / (b - a)));
  return k * k * (3 - 2 * k);
};
/** The air down here: closer, greener, and without the sky. */
const BELOW = { air: "#12282a", haze: { clear: 13, each: 0.014, most: 0.8 }, below: "#1a2f2f", above: "#213a39", moon: "#2f4b48" } as const;

export function createUnder(kit: Kit, { splash, drop, dabs, halos }: FarWater, gaze: THREE.Vector4) {
  const { view, quick } = kit;
  const [lit, dark] = [kit.thing(tubeLampMesh(true), TUBE_LAMPS.length), kit.thing(tubeLampMesh(false), TUBE_LAMPS.length)];
  const [door, sluice, surge, flood] = [tubeDoorMesh(), sluiceDoorMesh(), surgeMesh(), floodMesh()].map((mesh) => createCarried(view, mesh, gaze)) as [ReturnType<typeof createCarried>, ReturnType<typeof createCarried>, ReturnType<typeof createCarried>, ReturnType<typeof createCarried>];
  const [passes, eye] = [createCarried(view, passerMesh()), createCarried(view, eyeMesh())];
  const [wheels, lids, gates] = [kit.thing(wheelMesh(), WHEELS.length), kit.thing(lidMesh(), 2), kit.thing(wireGateMesh(), 8)];
  const [place, turn, spin, one, pos] = [new THREE.Matrix4(), new THREE.Euler(0, 0, 0, "YXZ"), new THREE.Quaternion(), new THREE.Vector3(1, 1, 1), new THREE.Vector3()];
  const at = (x: number, y: number, z: number, rx = 0, ry = 0, rz = 0, size = one): THREE.Matrix4 => place.compose(pos.set(x, y, z), spin.setFromEuler(turn.set(rx, ry, rz)), size);
  const long = new THREE.Vector3();
  // While the lamps are out this lies in the place of all lamplight: nothing but the tube can be seen then.
  const night = new THREE.DataTexture(new Uint16Array(4), 1, 1, THREE.RGBAFormat, THREE.HalfFloatType);
  night.needsUpdate = true;
  let burning: THREE.Texture | null = null;

  let world: World | null = null;
  const NEVER = -99;
  let dream = 0;
  /** When the third door, the sluice and the two gates of the yard went up; and since when the dust falls. */
  const gone = new Map<string, number>();
  let dusty = NEVER;
  let blinks = 0;
  /** Metres that the Leviathan has swum along the panes. */
  let swims = 0;
  const rnd = (much: number): number => (Math.random() - 0.5) * 2 * much;
  /** Seconds since something of the rules was taken away; long ago when he begins behind it. */
  const since = (w: World, id: string): number => {
    if (!w.off.has(id)) return gone.delete(id), -1;
    if (!gone.has(id)) gone.set(id, w === world ? dream : NEVER);
    return dream - gone.get(id)!;
  };

  const tube = (w: World<BridgeOwn>, { dt, hero, clock }: Scene): void => {
    const { dark: isDark, surge: { phase, front, t } } = w.own.tram;
    lit.clear();
    dark.clear();
    const near = w.part >= PART.span && w.part <= PART.wheels;
    const flares = !isDark && Math.sin(clock * 31) > 0.985 ? 0.6 : 1;
    if (near) for (const [x, y, z] of TUBE_LAMPS) {
      (isDark ? dark : lit).at(x, y, z);
      if (!isDark && Math.hypot(x - hero.x, z - hero.z) < 34) halos.add([x, y + 0.02, z], 0.6 * flares, P.lamp);
    }
    lit.show();
    dark.show();
    const opened = since(w, "tube-door");
    door.put(near ? at(DOOR.x + 0.2, DEEP, DOOR.z0 + 0.03, 0, opened < 0 ? 0 : 1.75 * smooth(0, 1.6, opened)) : null);
    if (dream - dusty < 1.3) for (let i = 0; i < 3; i++) drop(hero.x + rnd(6), DEEP + 3.2, hero.z + rnd(2.4), [0, -1, 0], 0.03 + Math.random() * 0.04, 1.2, DUST);
    surge.put(phase === "comes" ? at(front, DEEP, TUBE.middle) : null);
    if (phase === "calm") return;
    const near_ = (x: number): boolean => Math.abs(x - hero.x) < 16;
    if (phase === "draws") {
      // All paper runs towards where it will come from; where he is safe there is gold on the floor.
      for (let i = 0; i < 26; i++) {
        const k = (i * 0.137 + t * (0.7 + (i % 5) * 0.12)) % 1;
        const [x, y, z] = [TUBE.x0 + k * (TUBE.x1 - TUBE.x0), DEEP + 0.2 + 1.5 * Math.abs(Math.sin(i * 3.1 + t * 5)), TUBE.middle + 2.4 * Math.sin(i * 1.7 + t)];
        dabs.add(x, y, z, 0.09, [Math.cos(t * 9 + i), Math.sin(t * 7 + i), 0.3], 1.3, PAPER);
      }
      const k = Math.min(1, t / 1.8);
      for (let x = TUBE.x0 + 0.6; x < TUBE.x1; x += 1.9) if (near_(x)) for (const s of [-1, 1]) quick.box([x, DEEP + 0.05, TUBE.middle + s * 0.72], [0.12, 0.02, 1.5], EMBER, 0.7 + k, [0, s * 0.62, 0]);
      for (const x of NICHES) if (near_(x)) for (const s of [-1, 1]) {
        const z = s < 0 ? TUBE.z0 - NICHE.deep / 2 : TUBE.z1 + NICHE.deep / 2;
        quick.box([x, DEEP + 0.03, z], [NICHE.hw * 1.7, 0.02, NICHE.deep * 0.82], GOLD, 0.55 + 0.35 * Math.sin(dream * 8));
      }
    } else for (let i = 0; i < 260 * dt; i++) drop(front + rnd(0.6), DEEP + Math.random() * 2.8, TUBE.middle + rnd(2.9), [-7 - Math.random() * 5, 1 + Math.random() * 3, rnd(1)], 0.05 + Math.random() * 0.12, 0.7, i % 2 ? FOAM : undefined);
  };

  const hall = (w: World<BridgeOwn>, { dt }: Scene): void => {
    const near = w.part >= PART.tram && w.part <= PART.wheels;
    wheels.clear();
    if (near) WHEELS.forEach(({ x, z, faces }, i) => {
      const [s, c] = [Math.sin(faces), Math.cos(faces)];
      const turned = w.own.hall.wheels[i]!;
      wheels.put(at(x + s * 0.4, DEEP + 1.16, z + c * 0.4, 0, faces + Math.PI, turned * 1.9));
      // The next one that waits for him shines a little.
      if (w.beats.sluices!.begun !== null && turned < 4) halos.add([x + s * 0.4, DEEP + 1.16, z + c * 0.4], 0.42 + 0.06 * Math.sin(dream * 4), GOLD);
    });
    wheels.show();
    const raised = since(w, "sluice-door");
    sluice.put(near ? at((PASSAGE.x0 + PASSAGE.x1) / 2, DEEP + (raised < 0 ? 0 : 2.95 * smooth(0, 2.4, raised)), HALL.z0 + 0.14) : null);
    const { flush } = w.own.hall;
    const over = FLUSH.warn + FLUSH.lasts;
    const high = flush === null ? -1 : 0.6 * smooth(FLUSH.warn * 0.35, FLUSH.warn, flush) - 0.62 * smooth(over - 0.45, over, flush);
    flood.put(near && flush !== null && high > 0 ? at((HALL.x0 + HALL.x1) / 2, DEEP + high * 0.9 + 0.01 * Math.sin(dream * 5), (HALL.z0 + HALL.z1) / 2) : null);
    if (flush === null || !near) return;
    if (flush < FLUSH.warn) {
      const k = flush / FLUSH.warn;
      // Up onto the plinth: its edge is gold, all of the floor round it glows in strokes.
      const [cx, cz, hx, hz] = [(PLINTH.x0 + PLINTH.x1) / 2, (PLINTH.z0 + PLINTH.z1) / 2, (PLINTH.x1 - PLINTH.x0) / 2, (PLINTH.z1 - PLINTH.z0) / 2];
      for (const s of [-1, 1]) {
        quick.box([cx + s * hx, PLINTH.y + 0.04, cz], [0.12, 0.03, hz * 2], GOLD, 1 + 0.4 * Math.sin(dream * 9));
        quick.box([cx, PLINTH.y + 0.04, cz + s * hz], [hx * 2, 0.03, 0.12], GOLD, 1 + 0.4 * Math.sin(dream * 9));
      }
      for (let x = HALL.x0 + 1; x < HALL.x1; x += 2) for (let z = HALL.z0 + 1; z < HALL.z1; z += 2.2) {
        if (Math.abs(x - cx) < hx + 0.6 && Math.abs(z - cz) < hz + 0.6) continue;
        quick.box([x, DEEP + 0.05 + high * 0.9, z], [1.2 * k, 0.02, 0.1], EMBER, 0.7 + k);
      }
    }
    if (Math.random() < dt * 50) { const wheel = WHEELS[Math.floor(Math.random() * 3)]!; splash(wheel.x + rnd(3), DEEP + 0.2, wheel.z + rnd(3), 0.5, 0.5, 3, flush > FLUSH.warn ? 5 : 2.4); }
  };

  const glass = (w: World<BridgeOwn>, { dt, hero }: Scene): void => {
    const near = w.part === PART.wheels && hero.x > 42;
    // It lies in wait at the second pane and then swims beside him, its head a little ahead; whoever stays sees all of it go by, and come again.
    if (near && hero.z < PASSAGE.z1 - 1 && hero.x > PASSAGE.x0) swims += PASSER.fast * dt;
    if (swims > PASSAGE.z1 - PASSAGE.z0 + PASSER.long + 6) swims = -12;
    passes.put(near ? at(PASSAGE.x1 + 2, DEEP + 1.95 + 0.14 * Math.sin(dream * 0.9), PASSAGE.z1 - 7 - swims, 0, 0.05 * Math.sin(dream * 1.3), 0) : null);
    // It opens as he comes to the last pane, looks after him, and closes.
    const wakes = near && hero.z < 119.5 && hero.z > 103;
    blinks += ((wakes ? 1 : 0) - blinks) * (1 - Math.exp(-dt * (wakes ? 2.2 : 4)));
    const [x, y, z] = EYE_AT;
    eye.put(near ? at(x, y, z + Math.max(-0.28, Math.min(0.28, (hero.z - z) * 0.07))) : null);
    lids.clear();
    if (near) for (const s of [-1, 1]) lids.put(at(x - 0.08, y + s * (0.02 + 1.02 * blinks), z, s < 0 ? Math.PI : 0));
    lids.show();
    if (near && blinks > 0.5) halos.add([x - 0.9, y, z], 0.5 * blinks, hex("#ffa030"));
    if (near && Math.random() < dt * 8) dabs.add(PASSAGE.x1 + 0.6, DEEP + 1 + Math.random() * 1.4, 109 + Math.random() * 26, 0.03, [0, 1, 0], 1, GREEN, 0.6);
  };

  const yard = (w: World<BridgeOwn>): void => {
    gates.clear();
    if (w.part >= PART.span && w.part <= PART.sunken) for (const [id, from, to] of [["south-gate", [18.85, Z - 4.5], [21.5, Z - 4.5]], ["yard-gate", [21.5, Z - 4.4], [21.5, Z + 4.4]]] as const) {
      const open = smooth(0, 1.4, since(w, id));
      const pieces = id === "yard-gate" ? 3 : 1;
      for (const s of [0, 1]) for (let i = 0; i < pieces; i++) {
        const [dx, dz] = [to[0] - from[0], to[1] - from[1]];
        const whole = Math.hypot(dx, dz);
        const wide = whole / 2 / pieces;
        // Each half folds away towards its own post.
        const k = s === 0 ? (i * wide * (1 - open * 0.82)) / whole : 1 - (i * wide * (1 - open * 0.82)) / whole;
        const way = Math.atan2(-dz, dx) + (s ? Math.PI : 0) + open * 1.25 * (i % 2 ? -1 : 1);
        gates.put(at(from[0] + dx * k, 0, from[1] + dz * k, 0, way, 0, long.set(wide / 1.56, id === "yard-gate" ? 1.25 : 1, 1)));
      }
    }
    gates.show();
  };

  const answer = ({ what, x, y, z }: Extract<Happening, { kind: "own" }>): boolean => {
    const spot = { x, y, z };
    switch (what) {
      case "roof-struck":
        dusty = dream;
        kit.sound("pursuer-slam", spot, 1.4, 0.45);
        kit.shake(0.7);
        return true;
      case "lamps-out": return kit.sound("fizzle", spot, 1.2, 0.8), true;
      case "lamps-on": return kit.sound("sight-in", spot, 0.7, 1.5), true;
      case "tube-draws": return kit.sound("wave", spot, 1.6, 0.4), kit.sound("boss-creak", spot, 0.8, 0.8), true;
      case "tube-surge":
        kit.sound("wave", spot, 2.4, 0.75);
        kit.shake(1);
        return true;
      case "tube-hit":
        splash(x, y + 0.4, z, 0.5, 0.5, 50, 4);
        kit.sound("dodge", spot, 1.4, 0.6);
        kit.shake(1.2);
        return true;
      case "wheel-creaks": return kit.sound("boss-creak", spot, 1, 1.15), true;
      case "wheel-turned":
        kit.sound("clock-bell", spot, 1.2, 0.8);
        kit.burst([x, y, z], 12, GOLD, 2.4, 0.05);
        return true;
      case "flush-comes": return kit.sound("wave", spot, 1.4, 0.55), true;
      case "flush-strikes":
        for (const wheel of WHEELS) splash(wheel.x, DEEP + 0.3, wheel.z, 1.4, 1.4, 50, 5);
        kit.sound("wave", spot, 2, 0.9);
        kit.shake(0.8);
        return true;
      case "river-falls":
        kit.sound("angel-land", spot, 1.6, 0.6);
        kit.sound("wave", spot, 2.2, 0.5);
        kit.shake(1.4);
        return true;
      default: return false;
    }
  };

  return {
    draws: ["surge", "flush"] as const,
    /** Before anything asks for the lamplight. */
    begins(): void {
      if (burning) view.shared.tLamp!.value = burning;
      burning = null;
    },
    show(w: World<BridgeOwn>, scene: Scene): void {
      dream = scene.dream;
      if (w !== world) {
        gone.clear();
        dusty = NEVER;
        for (const id of ["tube-door", "sluice-door", "south-gate", "yard-gate"]) since(w, id);
        world = w;
      }
      tube(w, scene);
      hall(w, scene);
      glass(w, scene);
      yard(w);
      const { hero, eye: from } = scene;
      // On both stairs the air changes step by step.
      const depth = hero.z > 100 && hero.x < 72 && w.part >= PART.tram && w.part <= PART.wheels ? smooth(-1.5, -6, hero.y) : 0;
      if (depth > 0.01) kit.mood?.(BELOW, depth);
      if (w.own.tram.dark && from[1]! < STOP.high + DEEP + 1.5 && hero.x < STAIR_UP.x1 + 14) {
        burning = view.shared.tLamp!.value as THREE.Texture;
        view.shared.tLamp!.value = night;
      }
    },
    happen: (event: Happening): boolean => event.kind === "own" && answer(event),
  };
}
