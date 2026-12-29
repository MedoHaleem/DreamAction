import * as THREE from "three";
import type { V3 } from "../../src/arena/banisher";
import type { Wall } from "../../src/levels/ground";
import type { Happening, Level, Pose, World } from "../../src/levels/world";
import { PaintMesh, type Rgb } from "../../src/ui/campaign/town/mesh";
import type { TownView } from "../../src/ui/campaign/town/view";
import type { Boxes } from "../arena/boxes";
import { createHerd } from "../arena/creatures/herd";
import type { Creature, Moment } from "../arena/creatures/rig";
import type { QuarksStage } from "../arena/vfx/pool";
import type { CameraShot } from "../../src/ui/campaign/town/motion";
import type { Stare } from "../arena/midnight/scene-hero";
import type { Glim, Mood, Shade, Storeys } from "./mood";

/** What the page gives to whoever draws a level or a nightmare's effects. */

/** Something modelled once and put anywhere, as often as `most` allows. Its strokes travel with it. */
export interface Thing {
  /** Forgets where it was in the last picture. */
  clear(): void;
  put(place: THREE.Matrix4, flash?: number): void;
  at(x: number, y: number, z: number, heading?: number, scale?: number): void;
  show(): void;
  readonly triangles: number;
}
const STILL: Moment = { act: "idle", t: 0, time: 0, seed: 0, way: 0, speed: { ahead: 0, left: 0 } };
export function createThing(view: TownView, mesh: PaintMesh, most = 1): Thing {
  let high = 0.1;
  for (let i = 1; i < mesh.data.length; i += 14) high = Math.max(high, mesh.data[i]!);
  const creature: Creature = {
    name: "thing", height: high, shadow: 0, bones: [{ name: "all", at: [0, 0, 0] }], parts: () => [{ bone: "all", mesh }], acts: { idle: { seconds: 1, loops: true } },
    pose: () => {}, glow: () => ({ weak: 1, threat: 1, gone: 0 }),
  };
  const herd = createHerd(view, creature, most);
  const place = new THREE.Matrix4();
  return {
    clear: herd.clear,
    put: (at, flash) => herd.put(at, STILL, flash),
    at: (x, y, z, heading = 0, scale = 1) => herd.put(place.makeRotationY(heading).scale(new THREE.Vector3(scale, scale, scale)).setPosition(x, y, z), STILL),
    show: herd.show,
    triangles: herd.triangles,
  };
}

/** A box that shines or not, put anywhere: for sparks, warnings and whatever changes its shape. At most 512 in one picture, for everybody. */
export interface Quick {
  box(at: V3, size: V3, color: Rgb, glow?: number, turn?: V3): void;
  /** From one point to another. */
  beam(from: V3, to: V3, wide: number, color: Rgb, glow?: number): void;
  /** A ring lying on a floor, or a piece of one, of `count` boxes. */
  hoop(at: V3, r: number, wide: number, color: Rgb, glow?: number, count?: number, from?: number, to?: number): void;
}
export function quickOf(boxes: Boxes): Quick {
  const [all, size, turnBy, spin, pos] = [new THREE.Matrix4(), new THREE.Vector3(), new THREE.Euler(0, 0, 0, "YXZ"), new THREE.Quaternion(), new THREE.Vector3()];
  const up = new THREE.Vector3(0, 1, 0);
  const way = new THREE.Vector3();
  const quick: Quick = {
    box(at, [w, h, d], color, glow = 0, [x, y, z] = [0, 0, 0]) {
      boxes.add(all.compose(pos.set(...at), spin.setFromEuler(turnBy.set(x, y, z)), size.set(w, h, d)), color, glow);
    },
    beam(from, to, wide, color, glow = 0) {
      way.set(to[0] - from[0], to[1] - from[1], to[2] - from[2]);
      const long = way.length();
      if (long < 1e-4) return;
      spin.setFromUnitVectors(up, way.divideScalar(long));
      boxes.add(all.compose(pos.set((from[0] + to[0]) / 2, (from[1] + to[1]) / 2, (from[2] + to[2]) / 2), spin, size.set(wide, long, wide)), color, glow);
    },
    hoop(at, r, wide, color, glow = 1, count = 28, from = 0, to = Math.PI * 2) {
      const long = ((to - from) * r) / count;
      for (let i = 0; i < count; i++) {
        const a = from + ((i + 0.5) / count) * (to - from);
        quick.box([at[0] + Math.sin(a) * r, at[1], at[2] + Math.cos(a) * r], [long * 0.92, 0.03, wide], color, glow, [0, a, 0]);
      }
    },
  };
  return quick;
}

export interface Kit {
  view: TownView;
  level: Level;
  root: HTMLElement;
  thing(mesh: PaintMesh, most?: number): Thing;
  quick: Quick;
  /** Where `three.quarks` draws. What belongs to it is made together with the effects, before the page warms up; the page moves it on and empties it. */
  vfx: QuarksStage;
  /** Pieces that fly about for a moment. */
  burst(at: V3, count: number, color: Rgb, fast: number, size: number, weight?: number): void;
  /** A sound of the arena (`scripts/arena/sound/effects`), from a place; a `pace` below 1 makes it deeper. */
  sound(name: string, at: { x: number; y?: number; z: number }, loud?: number, pace?: number): void;
  /** The same for a tune that lasts some seconds: the answer breaks it off. Pages without sound have none. */
  tune?(name: string, at: { x: number; y?: number; z: number }, loud?: number): () => void;
  /** A heavy sound that the others step back for. */
  thump?(name: string, loud?: number, pan?: number): void;
  /** Synced cutscene score (`scripts/arena/sound/effects`), or null to break off. */
  score?(name: string, second: number | null): void;
  shake(much: number): void;
  /** Moves the player's camera angle (and optionally resets zoom/boom) from a staged scene. */
  camera?(yaw: number, pitch: number, reset?: boolean): void;
  /** Leads the air and the light of the level towards another mood, `k` 0..1, sky apart. Asked for in every picture; the first one without it is the level's own again. */
  mood?(towards: Partial<Omit<Mood, "sky">>, k: number): void;
  /** Drops held movement/action inputs when a staged scene takes over. */
  release?(): void;
}
/** Optional staged cutscene / boss presentation state driven by a level's picture. */
export interface Stage {
  /** Seconds into the cutscene, or null while playing normally. */
  staged: number | null;
  /** Overrides the player's follow camera while staged. */
  shot?(follow: CameraShot): CameraShot;
  /** What he does meanwhile; without it, what he does at midnight. */
  stare?(at: { x: number; y: number; z: number; yaw: number }, clock: number): Stare;
  /** Called on Space/Enter during the cutscene. */
  skip?(): void;
  /** Overrides the background song (undefined uses default level music). */
  song?: "calm" | "fight" | "boss" | null;
  /** Hides the boss bar text while the scene's own title floats into place. */
  bossTitled?: boolean;
  /** Exposes boss phase on the boss bar element. */
  bossPhase?: number;
}
/** What is known when a picture is drawn. */
export interface Scene {
  w: World;
  /** How far this picture lies between the last step and the next, 0..1. */
  k: number;
  /** Where he is drawn. */
  hero: { x: number; y: number; z: number; yaw: number };
  eye: V3;
  /** The player's follow camera for this picture, before any cutscene override. */
  follow?: CameraShot;
  /** Seconds on the clock that never slows, on the dream's, which does, and of the latter since the last picture. */
  clock: number;
  dream: number;
  dt: number;
  /** Where a mover is drawn now. */
  mover(name: string): Pose;
}
export interface Shown {
  /** For every picture, between clearing and drawing. */
  show(scene: Scene): void;
  /** For everything that happens; true when nothing else needs to answer to it. */
  happen?(event: Happening, w: World): boolean | void;
  /** Optional cutscene, camera, music, and boss-bar presentation state. */
  stage?(w: World): Stage | null;
  /** What he should not miss: the camera turns there by itself, as long as the player leaves the mouse alone. */
  looks?(w: World): { x: number; z: number } | null;
  /** How much of his colour is gone, 0..1. */
  pale?(w: World): number;
}

/** How a level looks. */
export interface Place {
  mood: Mood;
  /** What the rules let him pass but the camera must keep out of. */
  keeps?: readonly Wall[];
  /** Metres by which the camera steps back and rises before a giant here, more than before any other. */
  giants?: { back: number; up: number };
  /** Meshes with shaders that take the graphics card long, to begin on before anything is built. They are not shown. */
  early?(view: TownView): readonly THREE.Mesh[];
  /** All that stands still, in the level's own metres. `Skin.water` is not drawn. Light keeps to the bounds of x and z. */
  build(level: Level): {
    mesh: PaintMesh;
    lamps: readonly Glim[];
    shades?: readonly Shade[];
    bounds?: readonly [x0: number, x1: number, z0: number, z1: number];
    storeys?: Storeys;
  };
  /** All that moves, comes and goes: floors and walls that have a name or a mover, scenery, weather. */
  create?(kit: Kit): Shown & {
    /** The kinds of bolts and zones that it draws itself. */
    draws?: readonly string[];
  };
}

/** What a nightmare needs apart from its body: what it throws, its dangers on the floor, its sounds. */
export type Effects = (kit: Kit) => Shown & {
  /** The kinds of bolts and zones that it draws itself. The page draws all others in a plain way. */
  draws?: readonly string[];
};
export const lerpPose = (a: Pose, b: Pose, k: number): Pose => ({ x: a.x + (b.x - a.x) * k, y: a.y + (b.y - a.y) * k, z: a.z + (b.z - a.z) * k, turn: a.turn + (b.turn - a.turn) * k });
