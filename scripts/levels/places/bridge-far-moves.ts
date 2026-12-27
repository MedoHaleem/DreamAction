import * as THREE from "three";
import { LEANS, THIRD_BARGE } from "../../../src/levels/places/bridge-barges";
import { ARCH, BED, baredOf, EBB } from "../../../src/levels/places/bridge-bed";
import { GIRDER_TOP, TOP } from "../../../src/levels/places/bridge-girders";
import { type BridgeOwn, PART, WATER } from "../../../src/levels/places/bridge-plan";
import { BOW, CARGO, FALSE_VENT, MUD } from "../../../src/levels/places/bridge-ships";
import { BEAM, SQUEEZE } from "../../../src/levels/places/bridge-tower";
import { TOWER } from "../../../src/levels/places/bridge-way";
import type { Happening, World, Zone } from "../../../src/levels/world";
import { hex, PaintMesh, type Vec3 } from "../../../src/ui/campaign/town/mesh";
import type { Kit, Scene } from "../things";
import type { Water } from "./bridge-collapse";
import { caskMesh, coalMesh, FERRY_LAMPS, riverRailMesh, thirdMesh, winchMesh } from "./bridge-ferries";
import { cargoMesh, falseVentMesh, hullNetMesh } from "./bridge-graveyard";
import { eyeMesh, lidMesh } from "./bridge-hall";
import { P, stuffOf } from "./bridge-iron";
import { lensMesh, turnMesh, wireGateMesh } from "./bridge-light";
import { createCarried, type Dabs, type Halos } from "./bridge-paint";

/** What moves from the barges to the top of the girders: decks on the swell, cargo on chains, a stair that falls, and the beam of the lighthouse. */

/** Where the eye in the water opens, how much larger it is than the one behind the pane, and for how many seconds. */
const EYE_OPENS = { x: -5.9, z: 89.5, size: 1.45, lasts: 3.4 } as const;
const [EMBER, DULL, GOLD, FOAM, DUST, LIGHT, EYE] = [hex("#ff4a22"), hex("#8a2412"), hex("#ffd75e"), hex("#eef7f0"), hex("#8f9a90"), hex("#ffdf9c"), hex("#ffb02e")];
const smooth = (a: number, b: number, v: number): number => {
  const k = Math.max(0, Math.min(1, (v - a) / (b - a)));
  return k * k * (3 - 2 * k);
};
const TURNS = 10;
const RISE = (TOWER.top - TOWER.foot) / TURNS;
const EACH = ((TOWER.to - TOWER.from) / TURNS) * (Math.PI / 180);
const START = (TOWER.from * Math.PI) / 180;
/** A stone from its wall. */
const stoneMesh = (): PaintMesh => {
  const mesh = new PaintMesh();
  const stuff = stuffOf(mesh);
  mesh.box(0, -0.32, 0, 1.05, 0.64, 1.15, stuff.stoneLit(1), "");
  for (const [x, y, z] of [[0.5, 0.2, 0.4], [-0.5, -0.3, 0.5], [0.45, -0.34, -0.5]] as const) mesh.turnedBox(x, y, z, 0.3, 0.24, 0.3, 0.6, stuff.stoneDark(2));
  return mesh;
};

export interface FarWater extends Water {
  dabs: Dabs;
  halos: Halos;
}
export function createFar(kit: Kit, { river, splash, drop, dabs, halos }: FarWater, gaze: THREE.Vector4) {
  const { view, quick } = kit;
  const barges = [coalMesh(), winchMesh(), thirdMesh()].map((mesh) => createCarried(view, mesh, gaze));
  const [casks, stones] = [kit.thing(caskMesh(), 3), kit.thing(stoneMesh(), 4)];
  const [railing, net, bowNet, vent] = [createCarried(view, riverRailMesh(), gaze), createCarried(view, hullNetMesh(), gaze), createCarried(view, hullNetMesh(), gaze), createCarried(view, falseVentMesh())];
  const cargo = CARGO.xs.map((_, i) => createCarried(view, cargoMesh(i), gaze));
  const turns = kit.thing(turnMesh(), TURNS);
  const [gazes, lids, big] = [createCarried(view, eyeMesh()), kit.thing(lidMesh(), 2), new THREE.Vector3()];
  const [lens, leaves] = [kit.thing(lensMesh(), 1), kit.thing(wireGateMesh(), 2)];
  const [place, turn, spin, one, pos] = [new THREE.Matrix4(), new THREE.Euler(0, 0, 0, "YXZ"), new THREE.Quaternion(), new THREE.Vector3(1, 1, 1), new THREE.Vector3()];
  const at = (x: number, y: number, z: number, rx = 0, ry = 0, rz = 0): THREE.Matrix4 => place.compose(pos.set(x, y, z), spin.setFromEuler(turn.set(rx, ry, rz)), one);

  let world: World | null = null;
  let dream = 0;
  /** When something last happened. */
  const NEVER = -99;
  let [eye, dazzled, squeezed] = [NEVER, NEVER, NEVER];
  const fell = Array.from({ length: TURNS }, () => NEVER);
  const slid = [0, 0, 0];
  const rnd = (much: number): number => (Math.random() - 0.5) * 2 * much;

  // ---------- Barges ----------

  const ferries = (w: World<BridgeOwn>, { mover }: Scene): void => {
    const near = w.part >= PART.cars && w.part <= PART.gap;
    const { floor, gone } = w.own.barges;
    const poses = (["barge-1", "barge-2"] as const).map((name, i) => {
      const { x, y, z } = mover(name);
      return at(x, y, z, 0.012 * Math.sin(dream * 0.7 + i), 0, 0.01 * Math.sin(dream * 0.9 + i * 2)).clone();
    });
    const tilt = Math.atan2(floor.rise ?? 0, floor.hd * 2);
    const sunk = gone === null ? 0 : gone < LEANS.back - 0.7 ? 4 * smooth(0, 1.4, gone) : 0;
    poses.push(at(floor.x, floor.y + (floor.rise ?? 0) / 2 - sunk, floor.z, -tilt, 0, 0).clone());
    barges.forEach((barge, i) => barge.put(near ? poses[i]! : null));
    if (!near) return;
    for (const { on, at: [x, y, z] } of FERRY_LAMPS) {
      pos.set(x, y, z).applyMatrix4(poses[on - 1]!);
      if (pos.y > WATER) halos.add([pos.x, pos.y, pos.z], 0.62, P.lamp);
    }
    if (floor.rise && Math.random() < 0.6) splash(floor.x + rnd(3.4), WATER, THIRD_BARGE.z1 - 0.4 + rnd(1), 0.6, 0.5, 3, 3.2);
    casks.clear();
    for (const zone of w.zones) if (zone.kind === "cask") {
      const y = floor.y + (floor.rise ?? 0) * ((zone.z - (floor.z - floor.hd)) / (floor.hd * 2));
      const runs = Math.max(0, zone.t - zone.warn);
      const shakes = zone.t < zone.warn ? 0.05 * Math.sin(zone.t * 40) : 0;
      casks.put(at(zone.x, y + 0.44 + shakes, zone.z, (runs * (zone.vz ?? 7)) / 0.42 + shakes, 0, 0));
      if (zone.t >= zone.warn) continue;
      // Where it will run.
      const long = floor.z + floor.hd - zone.z;
      const mid = zone.z + long / 2;
      for (const s of [-1, 1]) quick.box([zone.x + s * 0.72, floor.y + (floor.rise ?? 0) * ((mid - (floor.z - floor.hd)) / (floor.hd * 2)) + 0.06, mid], [0.08, 0.03, long], EMBER, 1 + zone.t / zone.warn, [-tilt, 0, 0]);
    }
    casks.show();
  };

  // ---------- The graveyard and the bed ----------

  const lane = (zone: Zone, y: number, turned = 0): void => {
    const near = Math.min(1, zone.t / Math.max(0.01, zone.warn));
    const [hw, hd] = [zone.hw ?? 0, zone.hd ?? 0];
    const [s, c] = [Math.sin(turned), Math.cos(turned)];
    const on = (side: number, along: number): Vec3 => [zone.x + side * c + along * s, y, zone.z - side * s + along * c];
    for (const e of [-1, 1]) {
      quick.box(on(e * hw, 0), [0.07, 0.025, hd * 2], EMBER, 0.8 + near, [0, turned, 0]);
      quick.box(on(0, e * hd), [hw * 2, 0.025, 0.07], EMBER, 0.8 + near, [0, turned, 0]);
    }
    // Strokes that grow from its middle, and the floor to be seen between them.
    const rows = Math.max(3, Math.round((hd * 2) / 0.62));
    for (let i = 0; i < rows; i++) quick.box(on(0, -hd + ((i + 0.5) * hd * 2) / rows), [hw * 1.86 * near, 0.014, 0.1], EMBER, 0.6 + 0.5 * near, [0, turned, 0]);
  };
  const graveyard = (w: World<BridgeOwn>, { mover, dt }: Scene): void => {
    const near = w.part >= PART.barges && w.part <= PART.bed;
    railing.put(near || w.off.has("river-rail") ? null : at(5, 0, 70.3));
    net.put(near && !w.off.has("hull-net") ? at(24.05, MUD, 0, 0, 0.012 * Math.sin(dream * 1.7)) : null);
    bowNet.put(near && !w.off.has("bow-net") ? at(BOW.x1, BOW.y, 2.5, 0, 0.012 * Math.sin(dream * 1.7 + 1)) : null);
    vent.put(near && !w.off.has("false-vent") ? at(FALSE_VENT.x, BOW.y, FALSE_VENT.z, 0, 0.12 * Math.sin(dream * 0.8)) : null);
    cargo.forEach((crate, i) => {
      if (!near) return crate.put(null);
      const { x, z } = mover(`cargo-${i + 1}`);
      const fast = dt > 0 ? (z - slid[i]!) / dt : 0;
      slid[i] = z;
      crate.put(at(x, MUD + 0.06, z, Math.max(-0.12, Math.min(0.12, -fast * 0.03)), 0, 0.02 * Math.sin(dream * 1.2 + i)));
      if (Math.abs(fast) > 3 && Math.random() < dt * 40) kit.burst([x + rnd(0.8), MUD + 0.05, z], 2, GOLD, 2.2, 0.04);
    });
    if (!near) return;
    for (const zone of w.zones) {
      if (zone.t >= zone.warn) continue;
      if (zone.kind === "cargo") lane(zone, MUD + 0.05);
      if (zone.kind === "arch") lane(zone, BED + 0.06, zone.turn ?? ARCH.turn);
    }
    // It drips from the hull's seams.
    if (w.hero.x > 23 && w.hero.x < 44 && w.hero.z < 8 && Math.random() < dt * 14) drop(24 + Math.random() * 13, 2.6 + Math.random(), -1 + Math.random() * 7, [0, -0.4, 0], 0.03, 1.2);
    if (w.part === PART.bed && w.own.bed.phase === "back" && Math.random() < dt * 50) splash(66.5, BED + 0.6, 2 + Math.random() * 36, 0.8, 1.4, 3, 3 + (2 * w.own.bed.t) / EBB.warns);
  };

  // ---------- The lighthouse ----------

  const tower = (w: World<BridgeOwn>, { eye: from }: Scene): void => {
    const near = w.part <= PART.span || w.part === PART.gate;
    turns.clear();
    lens.clear();
    leaves.clear();
    stones.clear();
    if (near) {
      const drawsTight = w.part === PART.tower ? Math.exp(-Math.max(0, dream - squeezed) * 1.5) * 0.03 * Math.sin(dream * 41) : 0;
      for (let i = 0; i < TURNS; i++) {
        const cracked = w.own.tower.cracks[i] ?? null;
        const isOff = w.off.has(`turn-${i}`);
        if (isOff && fell[i] === NEVER) fell[i] = w.part > PART.gallery ? NEVER - 1 : dream;
        if (!isOff) fell[i] = NEVER;
        const falls = isOff ? dream - fell[i]! : 0;
        if (falls > 1.8) continue;
        const shakes = isOff || cracked === null ? drawsTight : 0.03 * (cracked / SQUEEZE.holds) * Math.sin(dream * 60 + i);
        const way = START + EACH * i;
        // Its outer edge goes first.
        const out = way + EACH / 2;
        const [ox, oz] = [Math.sin(out), Math.cos(out)];
        const tips = falls * falls * 0.7;
        place.makeRotationAxis(pos.set(oz, 0, -ox), tips).multiply(new THREE.Matrix4().makeRotationY(way)).setPosition(TOWER.x + ox * falls * 1.6, TOWER.foot + RISE * i + shakes - 5.2 * falls * falls, TOWER.z + oz * falls * 1.6);
        turns.put(place);
      }
      const { beam } = w.own.tower;
      const [y, turned] = [TOWER.top + BEAM.up + 0.3, w.off.has("wire-gate") ? 1.45 : 0];
      lens.at(TOWER.x, y, TOWER.z, beam);
      for (const s of [-1, 1]) leaves.put(at(TOWER.x - TOWER.rim + 0.02, TOWER.top, TOWER.z + s * 1.58, 0, s * (Math.PI / 2 + turned)));
      beamOf(w, y, beam, from);
      for (const zone of w.zones) if (zone.kind === "stone") {
        const k = Math.min(1, zone.t / zone.warn);
        const way = Math.atan2(zone.x - TOWER.x, zone.z - TOWER.z);
        const r = Math.hypot(zone.x - TOWER.x, zone.z - TOWER.z);
        // First it starts out of the wall and hangs there, then it is down.
        const out = k < 0.62 ? TOWER.wall - 0.4 + 0.75 * smooth(0, 0.5, k) : TOWER.wall + 0.35 + (r - TOWER.wall - 0.35) * smooth(0.62, 1, k);
        const high = k < 0.62 ? 2.3 : 2.3 - 1.95 * smooth(0.62, 1, k) ** 1.6;
        const lies = zone.t > zone.warn ? zone.t - zone.warn : 0;
        stones.put(at(TOWER.x + Math.sin(way) * (out + lies * 5), zone.y + high - lies * lies * 9, TOWER.z + Math.cos(way) * (out + lies * 5), k > 0.62 ? (k - 0.62) * 3 + lies * 6 : 0, way));
        if (k < 1) {
          quick.hoop([zone.x, zone.y + 0.09, zone.z], SQUEEZE.r, 0.08, EMBER, 0.9 + k, 22);
          quick.hoop([zone.x, zone.y + 0.08, zone.z], SQUEEZE.r * k * 0.86, 0.1, DULL, 0.7, 18);
        }
      }
    }
    for (const thing of [turns, lens, leaves, stones]) thing.show();
  };
  /** Rain burns in the light where it passes, and further out the light is a row of loose rings. */
  const beamOf = (w: World<BridgeOwn>, y: number, beam: number, from: readonly number[]): void => {
    halos.add([TOWER.x, y, TOWER.z], 2.6, P.lamp);
    const high = w.part === PART.gallery || w.part === PART.girders || w.part === PART.gap;
    const [s, c] = [Math.sin(beam), Math.cos(beam)];
    const down = w.own.tower.rests !== null ? 0.07 : high ? 0.028 : 0.05;
    // How near the eye is to the middle of the beam: whoever looks along it from within sees each spark as a long splinter.
    const [ex, ey, ez] = [from[0]! - TOWER.x, from[1]! - y, from[2]! - TOWER.z];
    const reach = ex * s + ez * c;
    const within = reach > 0 && Math.hypot(ex - s * reach, ey + down * reach, ez - c * reach) < 1.6 + reach * 0.06;
    for (let i = 0; i < (high ? 230 : 120); i++) {
      const far = 2.2 + 46 * Math.random() ** 1.5;
      const wide = 0.22 + far * 0.035;
      const [a, r] = [Math.random() * 6.28, Math.sqrt(Math.random()) * wide];
      const side = Math.cos(a) * r;
      const [px, py, pz] = [TOWER.x + s * far + c * side, y - far * down + Math.sin(a) * r, TOWER.z + c * far - s * side];
      const away = Math.hypot(px - from[0]!, py - from[1]!, pz - from[2]!);
      if (away < (within ? 12 : 2.5)) continue;
      dabs.add(px, py, pz, Math.min(0.012 + far * 0.0011, away * 0.0022), i % 3 ? [s, -down, c] : [-4.6, -17, 1.3], within ? 2.5 : i % 3 ? 7 : 12, LIGHT, 0.75 + 1.1 / (1 + far * 0.12));
    }
    for (let i = 0; i < 7; i++) {
      const far = 5 + i * i * 1.1;
      halos.add([TOWER.x + s * far, y - far * down, TOWER.z + c * far], 0.5 + far * 0.03, hex("#c79a55"));
    }
    // Whoever it has caught sees rings before his eyes.
    if (dream - dazzled < 0.5) halos.add([w.hero.x + s * -0.5, w.hero.y + 1.9, w.hero.z + c * -0.5], 1.5 * (1 - (dream - dazzled) * 2), LIGHT);
  };

  // ---------- Over the cars ----------

  const heights = (w: World<BridgeOwn>, { dt }: Scene): void => {
    for (const zone of w.zones) if (zone.kind === "spout") {
      if (zone.t < zone.warn) {
        lane(zone, TOP + 0.05);
        const k = zone.t / zone.warn;
        for (let i = 0; i < 2; i++) if (Math.random() < dt * 60 * k) drop(zone.x + rnd(zone.hw!), TOP, zone.z + rnd(zone.hd!), [0, 1.5 + 3 * k, 0], 0.05, 0.5, FOAM);
      } else if (zone.t < zone.warn + zone.lasts) {
        // From below through every seam: a wall of it, on both sides of the way as well.
        for (let i = 0; i < 9; i++) drop(zone.x + rnd(GIRDER_TOP.half + 0.6), TOP - 0.5 + Math.random() * 2, zone.z + rnd(zone.hd!), [rnd(1), 6 + Math.random() * 6, rnd(0.6)], 0.09 + Math.random() * 0.15, 0.6);
      }
    }
    // Ahead of the girder, where he looks as he goes down, an eye as big as a cart opens in the water, and closes again.
    const t = dream - eye;
    lids.clear();
    const open = t < 0 || t > EYE_OPENS.lasts ? 0 : smooth(0.1, 0.6, t) * (1 - smooth(EYE_OPENS.lasts - 0.7, EYE_OPENS.lasts - 0.2, t));
    const up = t < 0 || t > EYE_OPENS.lasts ? 0 : smooth(0, 0.35, t) * (1 - smooth(EYE_OPENS.lasts - 0.3, EYE_OPENS.lasts, t));
    // It turns up to him: the same eye as behind the pane further on, and as large again by half.
    const { x, z, size } = EYE_OPENS;
    const lies = at(x, WATER + 1.25 - 3.2 * (1 - up), z, 0, -Math.PI / 2 - 0.25, -0.75).scale(big.setScalar(size)).clone();
    gazes.put(up > 0 ? lies : null);
    if (up > 0) for (const s of [-1, 1]) lids.put(at(-0.08, s * (0.02 + 1.02 * open), 0, 0, 0, s < 0 ? Math.PI : 0).premultiply(lies));
    lids.show();
    if (open > 0.4) halos.add([x, WATER + 1.6, z - 1.2], 0.8 * open, EYE);
  };

  const answer = ({ what, x, y, z }: Extract<Happening, { kind: "own" }>): boolean => {
    const spot = { x, y, z };
    switch (what) {
      case "barges-level": return kit.sound("boss-creak", spot, 0.7, 1.3), true;
      case "barge-leans":
        splash(x, WATER, z, 3, 1, 160, 8);
        kit.sound("pursuer-slam", spot, 1.6, 0.6);
        kit.sound("boss-creak", spot, 1.8, 0.5);
        kit.shake(1.2);
        return true;
      case "barge-sinks":
        splash(x, y, z, 3, 6, 200, 6);
        kit.sound("wave", spot, 1.8, 0.6);
        return true;
      case "barge-back": return splash(x, WATER, z, 3, 6, 90, 4), kit.sound("wave", spot, 1, 1), true;
      case "cargo-creaks": return kit.sound("boss-creak", spot, 1, 0.9), true;
      case "cargo-lands":
        kit.sound("pursuer-slam", spot, 0.9, 0.8);
        kit.burst([x, y, z], 14, DUST, 3, 0.07);
        kit.shake(0.3);
        return true;
      case "ebb-draws": return kit.sound("wave", spot, 1.8, 0.45), true;
      case "bed-bare": return kit.sound("wave", spot, 0.8, 1.3), true;
      case "bed-floods":
        kit.sound("boss-creak", spot, 1.2, 0.7);
        kit.sound("wave", spot, 2.2, 0.7);
        kit.shake(0.5);
        return true;
      case "bed-under":
        for (let i = 0; i < 6; i++) splash(54 + i * 2.4, WATER, z + rnd(9), 1, 2, 26, 6);
        kit.sound("wave", spot, 2, 0.9);
        kit.shake(0.7);
        return true;
      case "tower-squeezed":
        squeezed = dream;
        kit.sound("boss-creak", spot, 2.2, 0.45);
        kit.shake(1);
        return true;
      case "stone-out":
        kit.sound("stone", spot, 1.5, 0.6);
        kit.burst([x, y, z], 8, DUST, 2, 0.06);
        return true;
      case "turn-falls":
        kit.sound("pursuer-slam", spot, 1.2, 0.9);
        kit.burst([x, y, z], 26, DUST, 4, 0.1);
        kit.shake(0.4);
        return true;
      case "beam-blinds":
        dazzled = Math.hypot(x - TOWER.x, z - TOWER.z) < 9 ? dream : dazzled;
        kit.sound("sight-in", spot, 0.8, 1.4);
        return true;
      case "beam-turned": return kit.sound("clock-bell", spot, 1.4, 0.7), true;
      case "spout-draws": return kit.sound("wave", { ...spot, y: TOP }, 1, 0.5), true;
      case "spout-strikes":
        kit.sound("wave", spot, 2, 0.8);
        kit.shake(0.7);
        return true;
      case "brake-off":
        kit.sound("boss-snap", spot, 1.4, 1.3);
        kit.burst([x, y, z], 14, GOLD, 3, 0.05);
        return true;
      case "eye-opens":
        eye = dream;
        kit.sound("boss-rise", spot, 0.8, 0.5);
        return true;
      default: return false;
    }
  };

  return {
    draws: ["cask", "cargo", "arch", "stone", "spout"] as const,
    show(w: World<BridgeOwn>, scene: Scene): void {
      dream = scene.dream;
      if (w !== world) {
        world = w;
        [eye, dazzled, squeezed] = [NEVER, NEVER, NEVER];
        fell.fill(NEVER);
      }
      river.rise(w.own.flood, w.part >= PART.graveyard && w.part <= PART.gallery ? baredOf(w.own.bed) : 0);
      ferries(w, scene);
      graveyard(w, scene);
      tower(w, scene);
      heights(w, scene);
    },
    happen: (event: Happening): boolean => event.kind === "own" && answer(event),
  };
}
/** Where no rain comes: in the steamer, below the river, and on the last steps under the gallery. */
export const isUnderRoof = (x: number, y: number, z: number): boolean => {
  if (x > 24 && x < BOW.x0 && z > -1.6 && z < 6.8 && y < 3.2) return true;
  if (z > 100 && x < 72 && y < -2.7) return true;
  const r = Math.hypot(x - TOWER.x, z - TOWER.z);
  return r > TOWER.wall && r < TOWER.rim && y < TOWER.top - 0.1 && y > TOWER.top - 2.6;
};
