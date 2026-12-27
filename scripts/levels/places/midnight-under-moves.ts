import { Matrix4 } from "three";
import { CLOUD, HIGH, KNOT, SPOOL } from "../../../src/levels/places/midnight-above-plan";
import type { MidnightOwn } from "../../../src/levels/places/midnight-own";
import { BALL, CANNON, cannonAt, DEEP, FLATS, FOLLOWS, MODEL, MOLE, SHIP, WAVES, WING_DOOR } from "../../../src/levels/places/midnight-under-plan";
import { P } from "../../../src/levels/places/midnight-way";
import type { Happening, World, Zone } from "../../../src/levels/world";
import { hex, PaintMesh, type Vec3 } from "../../../src/ui/campaign/town/mesh";
import { outOfPose } from "../greybox-shapes";
import type { Kit, Scene, Shown, Thing } from "../things";
import { ball, flat, sandbag, wingDoor } from "./midnight-cellar";
import { cloudCar, knot, lastBar, reel } from "./midnight-crosses";
import { fine, L, type Look, T } from "./midnight-kit";
import { cannon, isBare, smallMan, trapBoards, wave } from "./midnight-sea";

/** What moves in the third turn: the trap, the waves, the cannon, thunder, sandbags, the painted flats, the light that goes after him, the cloud, knots, reel and the last string. */

const { sin, cos, PI, max, min, abs, hypot } = Math;
const [EMBER, CREAM, GOLD, AMBER, SILVER] = [hex("#ff4a22"), hex("#fff3d2"), hex("#ffd75e"), hex("#ffb02e"), hex("#c8d6ff")];
/** Where the lamp stands that goes after him. */
const LAMP: Vec3 = [24, 7.6, -121.6];

export function underMoves(kit: Kit): Pick<Shown, "show" | "happen"> {
  const { quick } = kit;
  const all: Thing[] = [];
  const of = (build: (m: PaintMesh) => void, most = 1): Thing => {
    const mesh = new PaintMesh();
    build(mesh);
    const thing = kit.thing(mesh, most);
    all.push(thing);
    return thing;
  };
  const trap = of(trapBoards);
  const waves = [false, true].map((bare) => of((m) => wave(m, bare), 3));
  const [gun, small] = [of(cannon), of(smallMan)];
  const balls = of(ball, 4);
  const bags = of((m) => sandbag(m, 0, 0, 0, 1.35), 3);
  const flats = FLATS.map(({ z }, i) => of((m) => flat(m, i, z > -149.6 ? -1 : 1)));
  const door = of(wingDoor);
  const [cloud, spool, bar] = [of(cloudCar), of(reel), of(lastBar)];
  const knots = [false, true].map((glows) => of((m) => knot(m, glows), 5));
  const pool = of((m) => {
    const look: Look = { ...fine(T.cream), glow: 0.5 };
    for (let i = 0; i < 28; i++) {
      const [a, b] = [(i * PI) / 14, ((i + 0.55) * PI) / 14];
      const p = (t: number, r: number): Vec3 => [sin(t) * r, 0.02, cos(t) * r];
      m.quad(p(a, FOLLOWS.r), p(b, FOLLOWS.r), p(b, 1.2 + (i % 3) * 0.3), p(a, 1.2 + (i % 3) * 0.3), look, [0, 1, 0]);
    }
  });
  const m1 = new Matrix4();
  const m2 = new Matrix4();

  function sea({ w, mover, dream, hero, clock }: Scene, { under }: MidnightOwn): void {
    if (w.part >= P.dominoes && w.part <= P.sea) {
      trap.put(outOfPose(mover("trap"), m1));
      if (w.beats["b-trap"]!.begun !== null && under.sinks === null) quick.hoop([0, 0.05, mover("trap").z], 1.4 + 0.2 * sin(clock * 3), 0.1, GOLD, 1, 24);
    } else if (w.part > P.sea) trap.at(0, DEEP, -44.5);
    else trap.at(0, 0, -44.5);
    WAVES.forEach((_, i) => {
      const at = w.part < P.dominoes || w.part > P.cellar ? null : mover(`wave-${i}`);
      if (at) waves[isBare(i) ? 1 : 0]!.put(m1.makeRotationX(0.03 * sin(dream * 2 + i)).setPosition(at.x, at.y + 0.05 * sin(dream * 1.7 + i * 2), at.z));
    });
    if (w.part !== P.sea) return;
    // The cannon looks to and fro; while it is loaded its fuse can be seen from everywhere, and the lane it will sweep.
    const way = cannonAt(dream);
    const loaded = w.bolts.some(({ kind }) => kind === "fuse");
    const kick = under.loaded < 0.5 && under.loaded > 0 ? 0.35 * (1 - under.loaded * 2) : 0;
    gun.put(m1.makeRotationY(way).setPosition(CANNON.x - sin(way) * kick, SHIP.y, CANNON.z - cos(way) * kick));
    if (loaded) {
      const at: Vec3 = [CANNON.x, SHIP.y + CANNON.fuse.up, CANNON.z];
      for (const [a, b] of [[0, 0], [0.78, 0.6], [0.4, 1.4]] as const) quick.box(at, [0.34, 0.34, 0.34], AMBER, 1.2, [a + clock * 2, b + clock, 0]);
      const [s, c] = [sin(way), cos(way)];
      for (const side of [-1, 1]) {
        const p = (far: number): Vec3 => [CANNON.x + s * far + c * side * CANNON.half, SHIP.y + 0.05, CANNON.z + c * far - s * side * CANNON.half];
        for (let k = 0; k < 6; k++) quick.beam(p(1.4 + k * 1.2), p(2 + k * 1.2), 0.07, GOLD, 0.75);
      }
    }
    // The small one in the model goes where he goes.
    const k = 0.13;
    small.at(MODEL.x - 0.15 + max(-0.75, min(0.6, (hero.x - MOLE.x) * k)), DEEP + 0.94, MODEL.z + max(-1.2, min(1.2, (hero.z - MOLE.z) * k)), hero.yaw, 1.5);
  }

  function zones(zone: Zone, dream: number): void {
    const { x, y, z, hw = 1, hd = 1, r = 1, t, warn } = zone;
    const warm = min(1, t / warn);
    if (zone.kind === "trough") {
      const hot = t < warn ? 0.4 + 0.7 * warm * (0.6 + 0.4 * sin(t * 24)) : 1.1;
      for (const s of [-1, 1]) quick.box([x, y + 0.09, z + s * hd], [hw * 2, 0.05, 0.12], EMBER, hot);
      for (let i = 0; i < 9 * warm; i++) quick.box([x - hw + 1 + i * 2.2, y + 0.04, z], [0.5, 0.03, hd * 1.3], EMBER, hot * 0.5);
    } else if (zone.kind === "ball") {
      const way = Math.sign(zone.vx ?? 1);
      const shake = t < warn ? 0.05 * sin(t * 50) : 0;
      balls.put(m1.makeRotationZ(-x / BALL.r).setPosition(x + shake - (t < warn ? way * 0.7 * (1 - warm) : 0), y + BALL.r, z));
      if (t >= warn) for (const s of [-1, 1]) quick.beam([x - way * 0.9, y + 0.1, z + s * 0.5], [x - way * 2.4, y + 0.3, z + s * 0.8], 0.07, GOLD, 0.9);
    } else if (zone.kind === "sandbag") {
      quick.hoop([x, y + 0.08, z], r, 0.12, EMBER, 0.6 + warm * 0.7, 24);
      quick.hoop([x, y + 0.08, z], r * warm, 0.08, EMBER, 0.9, 18);
      const left = max(0, warn - t);
      const high = left < 0.4 ? 5.5 * (left / 0.4) : 5.5 + 0.25 * sin(dream * 9);
      bags.at(x, y + high, z);
      if (left > 0.4) quick.beam([x, y + high + 1.1, z], [x, 8.4, z], 0.05, L.rope.color, 0.1);
    }
  }

  function benefit({ w, eye, dream }: Scene, { under }: MidnightOwn): void {
    const { light } = under;
    if (!light) return;
    const { r } = FOLLOWS;
    pool.at(light.x, 0.02, light.z, dream * 0.3);
    quick.hoop([light.x, 0.05, light.z], r, 0.1, CREAM, 1.1, 32);
    const [x, y, z] = LAMP;
    const far = hypot(light.x - x, y, light.z - z);
    for (let k = 0; k < 11; k++) {
      const a = (k * PI * 2) / 11 + dream * 0.12;
      const end: Vec3 = [light.x + sin(a) * r * 0.96, 0.06, light.z + cos(a) * r * 0.96];
      const along = max(0, min(1, ((eye[0] - x) * (end[0] - x) + (eye[1] - y) * -y + (eye[2] - z) * (end[2] - z)) / (far * far)));
      if (hypot(x + (end[0] - x) * along - eye[0], y - y * along - eye[1], z + (end[2] - z) * along - eye[2]) < 4) continue;
      quick.beam([x, y, z], end, 0.024, CREAM, 0.45);
    }
    if (w.lostHealth > 0 && hypot(w.hero.x - light.x, w.hero.z - light.z) < r) quick.hoop([w.hero.x, 0.07, w.hero.z], 0.55, 0.07, EMBER, 0.9, 16);
  }

  function back({ w, mover, dt }: Scene): void {
    if (w.part < P.cellar || w.part > P.wings) return;
    FLATS.forEach((_, i) => flats[i]!.put(outOfPose(mover(`flat-${i}`), m1)));
    // It is drawn up when he may pass.
    // Whoever begins behind it finds it up already, or it would come down before the camera.
    if (w.part === P.wings) lifted = 1;
    else lifted = max(0, min(1, lifted + (w.off.has(WING_DOOR.id) ? 1 : -1) * dt * 1.2));
    if (lifted < 1) door.at(WING_DOOR.x, 7.6 * lifted * lifted, WING_DOOR.z);
  }
  let lifted = 0;

  function above({ w, mover, clock, dream }: Scene, own: MidnightOwn): void {
    // The reel can be seen from the whole level; from below it stands still.
    const at = mover("spool");
    spool.put(m1.makeRotationY(at.turn).setPosition(at.x, at.y, at.z));
    if (w.part < P.wings) return void bar.put(outOfPose(mover("bar"), m1));
    if (!w.off.has("cloud") && w.part < P.midnight) {
      const { x, y, z } = mover("cloud");
      cloud.at(x, y, z);
      if (own.above.rises === null && own.above.comes > CLOUD.comes) quick.hoop([x, y + 0.05, z], 1.5 + 0.2 * sin(clock * 3), 0.1, GOLD, 1, 24);
    }
    const hangs = mover("bar");
    bar.put(outOfPose(hangs, m1));
    if (w.beats["b-last-string"]!.begun !== null && own.above.lowers === null) quick.hoop([hangs.x, hangs.y + 0.05, hangs.z], 1.3 + 0.2 * sin(clock * 3), 0.1, GOLD, 1, 24);
    if (w.part !== P.crosses) return;
    for (const foe of w.foes) {
      if (foe.beat !== "b-knots") continue;
      const glows = own.above.knots.get(foe.id) !== undefined && w.bolts.some(({ id }) => id === own.above.knots.get(foe.id));
      const sway = 0.12 * sin(dream * 1.7 + foe.id);
      const [x, y, z] = [foe.x + sway * 0.4, foe.y + KNOT.up, foe.z];
      knots[glows ? 1 : 0]!.put(m1.makeRotationZ(sway * 0.3).multiply(m2.makeRotationY(clock + foe.id)).setPosition(x, y, z));
      for (const [dx, dz, up] of [[0.4, 0, 1.2], [-0.4, 0, 1.2], [0.14, 0.2, 1.75], [-0.14, -0.2, 1.75]] as const) quick.beam([x, y - 0.25, z], [foe.x + dx, foe.y + up, foe.z + dz], 0.028, SILVER, 0.5);
    }
    // The reel: it clicks, threads tighten, and everybody is drawn to the drum.
    if (w.beats["b-spool"]!.begun === null || w.beats["b-spool"]!.done !== null) return;
    const pulls = SPOOL.every - SPOOL.pulls;
    const since = own.above.reel - (pulls - SPOOL.warn);
    if (since < 0) return;
    const drawn = own.above.reel >= pulls;
    const k = drawn ? (own.above.reel - pulls) / SPOOL.pulls : 0;
    for (let i = 0; i < 3; i++) quick.hoop([SPOOL.x, HIGH + 0.06, SPOOL.z], max(SPOOL.drum + 0.3, SPOOL.r - 0.4 - i * 1.7 - k * 3.4), 0.12, EMBER, drawn ? 1.3 : 0.4 + 0.5 * since, 44);
    quick.hoop([SPOOL.x, HIGH + 0.07, SPOOL.z], SPOOL.drum + SPOOL.reach, 0.16, EMBER, 0.5 + 0.5 * abs(sin(clock * 10)), 26);
  }

  return {
    show(scene) {
      const own = scene.w.own as MidnightOwn;
      for (const thing of all) thing.clear();
      sea(scene, own);
      for (const zone of scene.w.zones) zones(zone, scene.dream);
      benefit(scene, own);
      back(scene);
      if (own.phase === "before") above(scene, own);
      for (const thing of all) thing.show();
    },
    happen(event: Happening, w: World) {
      if (event.kind !== "own") return;
      const at: Vec3 = [event.x, event.y, event.z];
      const done = (..._: void[]): true => true;
      const puff = (color: Vec3 | readonly [number, number, number], count: number, fast: number, size = 0.08): void => kit.burst(at, count, color as Vec3, fast, size, 7);
      switch (event.what) {
        case "trap-gives": return done(kit.sound("boss-creak-2", event, 1.2, 0.8), kit.sound("boss-snap", event, 0.8, 0.7), kit.shake(0.25));
        case "trap-lands": return done(kit.sound("pursuer-slam", event, 0.9, 0.8), kit.shake(0.35), puff(T.cream.color, 18, 3));
        case "cannon-fires": {
          const way = (w.own as MidnightOwn).under.fired;
          const mouth: Vec3 = [CANNON.x + sin(way) * 1.5, SHIP.y + 1, CANNON.z + cos(way) * 1.5];
          kit.burst(mouth, 30, GOLD, 9, 0.13, 6);
          kit.burst(mouth, 22, T.sugar.color, 4, 0.22, 3);
          return done(kit.sound("pursuer-slam", event, 1.3, 1.3), kit.shake(0.5));
        }
        case "cannon-hits": return done(kit.sound("strike", event, 1.1, 0.8), puff(GOLD, 16, 6));
        case "thunder-rumbles": return done(kit.sound("pursuer-slam", event, 0.8, 0.45), kit.sound("boss-creak-3", event, 0.7, 0.5), kit.shake(0.22));
        case "ball-hits": return done(kit.sound("strike", event, 1.2, 0.6), kit.shake(0.2), puff(GOLD, 14, 5));
        case "sandbag-slips": return done(kit.sound("boss-snap", event, 0.6, 1.2));
        case "scene-bell": return done(kit.sound("clock-bell", event, 1, 1.4));
        case "scene-slides": return done(kit.sound("stone", event, 1, 0.7), kit.shake(0.08));
        case "cloud-comes": return done(kit.sound("boss-creak-1", event, 0.9, 0.7), kit.sound("clock-bell", event, 0.6, 1.9));
        case "cloud-rises": return done(kit.sound("windup", event, 1, 0.6), kit.shake(0.1), puff(T.sugar.color, 26, 3, 0.12));
        case "knot-cut": return done(kit.sound("boss-snap", event, 1.1, 1.4), puff(AMBER, 24, 5));
        case "reel-clicks": return done(kit.sound("windup", event, 1, 1.4));
        case "reel-pulls": return done(kit.sound("boss-strings", event, 1.2, 0.9), kit.shake(0.18));
        case "reel-hits": return done(kit.sound("strike", event, 1.1, 0.7), puff(L.scarlet.color, 14, 4));
        case "string-lowers": return done(kit.sound("boss-creak-2", event, 1, 0.8), kit.shake(0.1));
        case "string-lands": return done(kit.sound("stone", event, 0.9, 0.8), kit.shake(0.14));
      }
    },
  };
}
