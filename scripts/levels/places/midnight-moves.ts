import * as THREE from "three";
import { ATTACKS } from "../../../src/arena/marionette-acts";
import { FIRST_HOUR } from "../../../src/arena/waves";
import { FOES } from "../../../src/levels/foes";
import { drawnAs, type MarionetteOwn, slackAs } from "../../../src/levels/foes/marionette";
import { midnightHour, type MidnightOwn, skipMidnightScene } from "../../../src/levels/places/midnight";
import { pendulumAt, PENDULUMS, WAITS } from "../../../src/levels/places/midnight-plan";
import { ALL_GATES, P } from "../../../src/levels/places/midnight-way";
import type { Block } from "../../../src/arena/fight";
import { rowOf } from "../../../src/levels/hits";
import type { Foe, Happening, World } from "../../../src/levels/world";
import { FINE_STROKES, hex, type Look, PaintMesh, Skin } from "../../../src/ui/campaign/town/mesh";
import { leftPalm } from "../../arena/creatures/marionette";
import { createBossEffects } from "../../arena/marionette/effects";
import { createGreatClock } from "../../arena/midnight/clock";
import { createMidnight, shotAt } from "../../arena/midnight/scene";
import type { Kit, Place, Scene, Stage } from "../things";
import { omens } from "./midnight-omens";
import { play } from "./midnight-play";
import { underMoves } from "./midnight-under-moves";
import { westMoves } from "./midnight-west-moves";

/**
 * Dynamic systems for "The Puppet Causeway" (`midnight`): the swinging brass pendulums, the sliding portcullises, the
 * Great Clock behind the arena, the 12.5 s midnight scene, and the Marionette's effects and lamp glow. The toys on the
 * way there are in `midnight-play.ts`.
 */

const mix = (a: number, b: number, k: number): number => a + (b - a) * k;

function buildPendulumMesh(length: number, bobWide: number, bobThick: number): PaintMesh {
  const mesh = new PaintMesh();
  const iron: Look = { color: hex("#34394d"), skin: Skin.stone, id: mesh.freshId(), map: FINE_STROKES };
  const brass: Look = { color: hex("#d4a44a"), skin: Skin.wood, id: mesh.freshId(), map: FINE_STROKES };
  const brassDark: Look = { color: hex("#7f5d28"), skin: Skin.wood, id: mesh.freshId(), map: FINE_STROKES };
  const bronzeDeep: Look = { color: hex("#593f1e"), skin: Skin.wood, id: mesh.freshId(), map: FINE_STROKES };
  const goldBright: Look = { color: hex("#f5cf70"), skin: Skin.wood, glow: 0.32, id: mesh.freshId(), map: FINE_STROKES };
  const ember: Look = { color: hex("#ff5028"), glow: 1.35, id: mesh.freshId(), map: FINE_STROKES };
  // Origin is at the bob center; rod extends straight up along +y to the pivot.
  mesh.bar([0, 0.45, 0], [0, length, 0], 0.085, iron);
  mesh.bar([-0.13, 0.85, 0], [-0.13, length * 0.84, 0], 0.032, brassDark);
  mesh.bar([0.13, 0.85, 0], [0.13, length * 0.84, 0], 0.032, brassDark);
  for (const y of [1.35, length * 0.42, length * 0.72, length * 0.9]) {
    mesh.lathe(0, y, 0, [[0.09, 0], [0.13, 0.04], [0.13, 0.12], [0.09, 0.16]], brass, 8);
  }
  mesh.lathe(0, length - 0.42, 0, [[0.12, 0], [0.21, 0.08], [0.21, 0.2], [0.12, 0.28]], brassDark, 10);

  // Toothed clock-gear pendulum: glowing ember rim, bronze gear faces, stepped golden plates, compass needle and hub.
  const r = bobWide;
  const zCore = bobThick * 0.62;
  const zFace = zCore + bobThick * 0.22;
  const zRing = zFace + 0.02;
  const zHub = zRing + 0.025;
  const gearPts: [number, number][] = Array.from({ length: 24 }, (_, i) => {
    const a = (i / 24) * Math.PI * 2;
    const rr = i % 2 === 0 ? r * 1.03 : r * 0.87;
    return [Math.sin(a) * rr, Math.cos(a) * rr];
  });
  const faceFan = (pts: readonly [number, number][], z: number, look: Look): void => {
    const s = z > 0 ? 1 : -1;
    const n: [number, number, number] = [0, 0, s];
    for (let i = 0; i < pts.length; i++) {
      const [ax, ay] = pts[i]!;
      const [bx, by] = pts[(i + 1) % pts.length]!;
      if (s > 0) mesh.tri([0, 0, z], [bx, by, z], [ax, ay, z], n, n, n, look);
      else mesh.tri([0, 0, z], [ax, ay, z], [bx, by, z], n, n, n, look);
    }
  };
  const circle = (radius: number, sides: number): [number, number][] =>
    Array.from({ length: sides }, (_, i) => {
      const a = (i / sides) * Math.PI * 2;
      return [Math.sin(a) * radius, Math.cos(a) * radius];
    });
  for (let i = 0; i < gearPts.length; i++) {
    const [ax, ay] = gearPts[i]!;
    const [bx, by] = gearPts[(i + 1) % gearPts.length]!;
    mesh.quad([bx, by, -zCore], [ax, ay, -zCore], [ax, ay, zCore], [bx, by, zCore], ember);
  }
  faceFan(gearPts, zCore, bronzeDeep);
  faceFan(gearPts, -zCore, bronzeDeep);
  const face = circle(r * 0.76, 20);
  const ring = circle(r * 0.52, 16);
  const hub = circle(r * 0.24, 12);
  const pin = circle(r * 0.07, 8);
  const needle: [number, number][] = [[0, -r * 0.3], [r * 0.075, 0], [0, r * 0.64], [-r * 0.075, 0]];
  for (const s of [1, -1] as const) {
    faceFan(face, s * zFace, brass);
    faceFan(ring, s * zRing, brassDark);
    const zn = s * (zRing + 0.01);
    const p = needle.map(([nx, ny]): [number, number, number] => [nx, ny, zn]);
    if (s > 0) mesh.quad(p[0]!, p[1]!, p[2]!, p[3]!, goldBright, [0, 0, 1]);
    else mesh.quad(p[3]!, p[2]!, p[1]!, p[0]!, goldBright, [0, 0, -1]);
    faceFan(hub, s * zHub, goldBright);
    faceFan(pin, s * (zHub + 0.012), iron);
  }
  // Clevis collar at the top of the bob and a bright pivot bolt.
  mesh.lathe(0, r * 0.78, 0, [[0.24, 0], [0.28, 0.08], [0.15, 0.18], [0.12, 0.32]], brass, 10);
  mesh.bar([-r * 0.34, r * 0.94, 0], [r * 0.34, r * 0.94, 0], 0.055, goldBright, 6);
  return mesh;
}

/** Doors below a ceiling, and their heights. */
const LINTELS: Readonly<Record<string, number>> = { "gate-shop": 4.3, "gate-stair": 5.3, "gate-nursery": 2.8, "gate-ship": 4.6, "gate-back": 6.1 };
function buildGateMesh(): PaintMesh {
  const mesh = new PaintMesh();
  const iron = { color: hex("#2b3044"), skin: Skin.stone, id: mesh.freshId(), map: FINE_STROKES };
  const brass = { color: hex("#c99944"), skin: Skin.wood, id: mesh.freshId(), map: FINE_STROKES };
  const ember = { color: hex("#ff4a22"), glow: 0.9, id: mesh.freshId(), map: FINE_STROKES };
  const hw = 4.05;
  const high = 5.5;
  // Horizontal crossbars.
  for (const y of [0.35, 1.55, 2.85, 4.15, 5.2]) mesh.box(0, y, 0, hw * 2, 0.2, 0.34, brass);
  // Vertical iron spikes spanning the entrance.
  for (let i = -5; i <= 5; i++) {
    const x = (i / 5) * (hw - 0.28);
    mesh.box(x, 0, 0, 0.16, high, 0.22, iron);
    mesh.lathe(x, 0, 0, [[0.12, 0.22], [0.02, 0]], brass, 6);
  }
  // Subtle ember seal bar across the bottom while locked.
  mesh.box(0, 0.18, 0, hw * 1.9, 0.1, 0.38, ember);
  return mesh;
}

export function midnightMoves(kit: Kit): ReturnType<NonNullable<Place["create"]>> {
  const toys = play(kit);
  const west = westMoves(kit);
  const under = underMoves(kit);
  const pass = omens(kit);
  const { view, root } = kit;
  const greatClock = createGreatClock(view);
  const midnight = createMidnight(view, root);
  const bossEffects = createBossEffects(view, root);

  const pendulums = PENDULUMS.map((plan) => ({
    plan,
    thing: kit.thing(buildPendulumMesh(plan.length, plan.hw * 0.92, plan.hd * 0.72), 1),
  }));
  /** A wide gate has two leaves, or its bars would be drawn out. */
  const leavesOf = (hw: number): number => (hw > 7 ? 2 : 1);
  const gate = kit.thing(buildGateMesh(), ALL_GATES.reduce((sum, { hw }) => sum + leavesOf(hw), 0));
  const place = new THREE.Matrix4();
  const lean = new THREE.Matrix4();
  const shift = new THREE.Matrix4();
  const gateDrops = new Map<string, number>();

  let struckAt: { t: number; loud: number } | null = null;
  let bossTime = 0;
  let wasPhase: MidnightOwn["phase"] = "before";
  let lastTime = 0;
  let wasStaged = false;

  const bossOf = (w: World<MidnightOwn>): Foe<MarionetteOwn> | undefined =>
    w.foes.find((foe): foe is Foe<MarionetteOwn> => foe.who === "marionette");

  const stage = (w: World<MidnightOwn>): Stage => {
    const own = w.own;
    const boss = bossOf(w);
    const staged = own.phase === "midnight" ? own.sceneT : null;
    const song = own.phase === "midnight" || w.won !== null ? null : own.phase === "boss" ? "boss" : undefined;
    return {
      staged,
      shot: (follow) => shotAt(own.sceneT, follow),
      skip: () => {
        if (w.own.sceneT < 0.6) return;
        kit.score?.("midnight", null);
        skipMidnightScene(w);
      },
      ...(song !== undefined && { song }),
      bossTitled: own.phase === "boss" && w.won === null && bossTime < 1.7,
      ...(boss && { bossPhase: boss.own.phase }),
    };
  };

  return {
    stage,
    draws: ["jack", "crank", "pot", "fuse", "knot", "trough", "ball", "sandbag"],
    looks(w) {
      // Something hangs before the dial, while the hand stops for a breath.
      const { begun } = w.beats["b-face"]!;
      return w.part === P.backwards && begun !== null && w.time - begun < 5.5 ? { x: 0, z: 78 } : null;
    },
    happen(event: Happening, w: World<MidnightOwn>) {
      if (toys.happen?.(event, w) || west.happen?.(event, w) || under.happen?.(event, w)) return true;
      if (event.kind === "attack" && event.who === "marionette" && event.blow) return true;
      if (event.kind !== "own") return;
      const { what, x, y, z } = event;
      if (what === "midnight-start") {
        kit.release?.();
        return true;
      }
      if (what === "midnight-staged" || what === "midnight-end") {
        kit.camera?.(0, -0.08, true);
        if (what === "midnight-end") bossTime = 0;
        return true;
      }
      if (what === "hour-strike") {
        struckAt = { t: w.time, loud: 0.4 };
        kit.sound("hour", { x: w.hero.x, y: w.hero.y, z: w.hero.z }, 1.1);
        kit.shake(0.5);
        return true;
      }
      if (what.startsWith("midnight-strike-")) {
        const nth = Number(what.slice("midnight-strike-".length));
        const loud = nth === 12 ? 1 : 0.45 + nth * 0.03;
        struckAt = { t: w.time, loud };
        kit.thump?.(nth === 12 ? "twelve" : "strike", nth === 12 ? 1.1 : 0.7 + nth * 0.02);
        kit.shake(nth === 12 ? 2.6 : 0.3 + nth * 0.05);
        return true;
      }
      if (what === "pendulum-hit") {
        kit.sound("stone", { x, y, z }, 1.15, 0.7);
        kit.burst([x, y + 0.5, z], 12, hex("#ffd75e"), 4.2, 0.08);
        kit.shake(0.7);
        return true;
      }
      if (what.startsWith("boss-")) {
        const name = what.slice(5);
        if (name === "drop") {
          kit.thump?.("boss-land", 1.05, 0);
          kit.shake(2);
        } else if (name === "snap") {
          kit.sound("boss-snap", { x, y, z }, 1.2);
          kit.shake(1);
        } else if (name === "tangled") {
          kit.sound("boss-tangled", { x, y, z }, 1.8);
          kit.shake(0.8);
        } else if (name === "lane") {
          kit.sound("boss-strings", { x, y, z }, 1.4);
          kit.shake(0.5);
        } else if (name === "snared") {
          kit.sound("boss-snared", { x, y, z }, 1.1);
        } else if (name === "free") {
          kit.sound("boss-free", { x, y, z }, 1.1);
        } else {
          kit.sound(`boss-${name}`, { x, y, z }, 1.6);
        }
        return true;
      }
      if (what === "midnight-won") return true;
    },
    show(scene: Scene) {
      const w = scene.w as World<MidnightOwn>;
      const own = w.own;
      const boss = bossOf(w) ?? null;

      // Reset transient timers on restart (even within the same phase) or phase change.
      if (w.time < lastTime || (struckAt && w.time < struckAt.t)) {
        [struckAt, bossTime, wasStaged] = [null, 0, false];
        gateDrops.clear();
      }
      lastTime = w.time;
      if (wasPhase !== own.phase) {
        if (own.phase === "before") {
          [struckAt, bossTime] = [null, 0];
          gateDrops.clear();
        }
        if (own.phase === "boss") bossTime = 0;
        wasPhase = own.phase;
      }
      if (own.phase === "boss") bossTime += scene.dt;

      const staged = own.phase === "midnight" ? own.sceneT : null;
      toys.show(scene);
      west.show(scene);
      under.show(scene);
      pass(scene);

      // Swinging brass pendulums, where the rules have them (hide hall blade behind the cutscene cameras).
      for (const { plan, thing } of pendulums) {
        thing.clear();
        if (plan.name === "pendulum-3" && staged !== null) {
          thing.show();
          continue;
        }
        const { angle } = pendulumAt(plan, scene.dream);
        place.makeRotationY(plan.turn).multiply(lean.makeRotationZ(angle)).setPosition(plan.x, plan.y + plan.pivot, plan.z);
        place.multiply(shift.makeTranslation(0, -plan.length, 0));
        thing.put(place);
        thing.show();
      }

      // Sliding brass portcullis gates (don't block cutscene cameras parked behind the arena entrance).
      gate.clear();
      for (const spec of ALL_GATES) {
        // The shutter before the stage goes up slowly, and is out of his way when the rules let him through.
        const slow = spec.id === "gate-wings";
        const closed = !w.off.has(spec.id) && !(slow && w.time - (w.beats["b-wake"]!.begun ?? 0) > WAITS.shutter - 1.7);
        const drop = Math.max(0, Math.min(1, (gateDrops.get(spec.id) ?? (slow && closed ? 1 : 0)) + (closed ? 1 : -1) * scene.dt * (slow ? 0.55 : 3.4)));
        gateDrops.set(spec.id, drop);
        if (spec.id === "arena-gate" && staged !== null && scene.eye[2] < spec.z + 0.5) continue;
        if (drop > 0.01) {
          // Under a ceiling it folds up into the lintel.
          const door = LINTELS[spec.id];
          const [high, up] = door ? [(door / 5.5) * drop, door * (1 - drop)] : [1, mix(6.2, 0, drop * drop)];
          const leaves = leavesOf(spec.hw);
          for (let i = 0; i < leaves; i++) {
            const aside = spec.hw * ((i * 2 + 1) / leaves - 1);
            place.makeRotationY(spec.turn).multiply(shift.makeScale(spec.hw / leaves / 4.05, high, 1)).setPosition(spec.x + Math.cos(spec.turn) * aside, spec.y + up, spec.z - Math.sin(spec.turn) * aside);
            gate.put(place);
          }
        }
      }
      gate.show();

      // Great Clock behind the arena: ticks 8 -> 12 across the approach, opens at midnight, shatters at victory.
      const hour = own.phase === "before" ? midnightHour(w) : FIRST_HOUR + 4;
      greatClock.show({
        hour,
        struck: struckAt && { t: w.time - struckAt.t, loud: struckAt.loud },
        midnight: staged,
        boss: (boss?.own.phase as 0 | 1 | 2 | undefined) ?? (own.phase === "won" ? 2 : null),
        fallen: w.won,
        eye: scene.eye,
        clock: scene.clock,
        dt: scene.dt,
      });

      // Synced Midnight cutscene score (`midnight.mp3`).
      if (staged !== null) {
        if (scene.dt > 0) kit.score?.("midnight", staged);
        wasStaged = true;
      } else if (wasStaged) {
        kit.score?.("midnight", null);
        wasStaged = false;
      }

      // To the arena's drawings it is what it was there: its new attacks and falls are told in the arena's own words.
      const bossBlock: Block | null = boss ? ({ ...boss, kind: "marionette", ...(boss.mood === "stagger" && slackAs(boss)), ...(boss.attack !== null && drawnAs(boss.attack, boss.at)) } as unknown as Block) : null;

      // Midnight sky dome, cloud vortex, glowing numerals, red heart strings, black bars, and title.
      midnight.show(
        staged === null
          ? null
          : {
              t: staged,
              hero: { x: scene.hero.x, z: scene.hero.z },
              block: bossBlock,
              shot: scene.follow
                ? shotAt(staged, scene.follow)
                : { eye: [...scene.eye], at: [0, 2, 0], fov: 55 },
              clock: scene.clock,
              dt: scene.dt,
            },
      );

      // Marionette storm dome, arena lamp glow map, needle lanes, snare noose, and sweep/hand trails.
      if (boss && bossBlock) {
        const at = { x: mix(boss.was.x, boss.x, scene.k), z: mix(boss.was.z, boss.z, scene.k) };
        const doing = FOES.marionette.doing(boss, w);
        const moment = {
          act: doing.act,
          t: doing.t ?? scene.dream,
          time: scene.dream,
          seed: boss.id,
          way: boss.way,
          speed: boss.pace,
          reach: boss.own.reach ?? ATTACKS.hand.reach,
          phase: boss.own.phase,
        };
        const [weakUp, weakOut] = rowOf(w, boss);
        const [px, py, pz] = leftPalm(moment);
        const [s, c] = [Math.sin(boss.heading), Math.cos(boss.heading)];
        const palm: readonly [number, number, number] = [at.x + px * c + pz * s, py, at.z - px * s + pz * c];
        bossEffects.show({
          boss: { ...boss.own, id: boss.id, phase: boss.own.phase as 0 | 1 | 2, last: [] },
          block: bossBlock,
          at,
          palm,
          k: scene.k,
          eye: scene.eye,
          clock: scene.dream,
          dt: scene.dt,
          hero: { x: scene.hero.x, z: scene.hero.z, tangled: w.hero.tangled, bound: w.hero.bound },
          left: boss.own.left,
          weak: [weakUp, weakOut],
        });
      } else {
        bossEffects.show(null);
      }
    },
  };
}
