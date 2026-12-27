import { divePostureHeight, lookOf, type V3 } from "../../src/arena/banisher";
import { kindOf } from "../../src/levels/bars";
import { castRay, type Wall } from "../../src/levels/ground";
import { isAloft } from "../../src/levels/hits";
import type { Foe, World } from "../../src/levels/world";
import { type CameraShot, ease } from "../../src/ui/campaign/town/motion";

/**
 * The camera of a level: over his right shoulder, on an arm that no wall may cut. How far, how high and how wide it looks follows
 * from what he does and from whom he faces. A level says what it must keep out of and how big its giants are; a boss, whether it comes from above.
 */

export const CAMERA = { side: 0.62, up: 1.62, boom: 3.1, sprintBoom: 3.35, closer: 1.75, fov: 60, sprintFov: 66, aimed: 42, scope: 20, most: 1.05, least: -0.85, off: 0.22, back: 1.7 } as const;
/** With a wall at his back the arm has no room: under so many metres the eye rises and looks over his hat, through a wider lens. */
const TIGHT = { arm: 1.6, least: 0.4, rise: 0.62, wider: 12 } as const;
/** How it makes room for a boss over his head: metres back and down, and degrees wider. */
const OVERHEAD = { back: 2.6, down: 0.5, wider: 12, near: 7 } as const;
/** From which height a boss is a giant, and how near it has to be before him for the camera to step back. */
const GIANT = { tall: 3.4, near: 8 } as const;
/** It gives up its place over his shoulder only for so many metres more of arm, and takes it again in about so many seconds. */
const SLIDES = { gains: 0.7, back: 0.25 } as const;
/** Who stands so high and wide hides him as a boss does. */
const BROAD = { tall: 1.9, radius: 0.55 } as const;
/** Metres that the eye keeps from walls beside it. */
const CLEAR = 0.34;
/** And from what lies below it. */
const OVER = 0.35;

const mix = (a: number, b: number, k: number): number => a + (b - a) * k;

export interface Look { yaw: number; pitch: number }

export interface Room {
  /** What the rules let him pass but the camera must keep out of. */
  keeps?: readonly Wall[];
  /** Metres by which it steps back and rises before a giant of this level, more than before any other. */
  giants?: { back: number; up: number };
  /** The bosses that leap high and come down on him. */
  leapers: ReadonlySet<string>;
}

export interface Camera {
  /** Begins a picture, before the rules take their steps: it follows what he does and whom he faces. */
  ready(w: World, look: Look, dt: number): void;
  /** Where the eye is for a step of the rules. `y` is the ground he stands on, when it is not the one the camera has reached. */
  eye(w: World, look: Look, y?: number): V3;
  /** After the steps: it climbs and falls with him, also in a picture that is not drawn. */
  follow(w: World, y: number, dt: number): void;
  /** How it looks at him where he is drawn. */
  shot(w: World, look: Look, at: { x: number; z: number }, dt: number): CameraShot;
  /** Goes to this height at once. */
  jump(y: number): void;
  /** Forgets what he did: as if he stood there quietly. */
  rest(): void;
  /** Whether this boss hangs in the air above the place where the rules have it: there is nothing on the ground to look past. */
  isOver(foe: Foe): boolean;
}

export function createCamera({ keeps = [], giants = { back: 0, up: 0 }, leapers }: Room, y: number): Camera {
  /** 0 to 1: how much he aims, how much he runs, and how much it makes room for a boss over his head. */
  let [close, sprints, overhead] = [0, 0, 0];
  /** Metres by which it stands back from a giant, and how high above the ground the eye is. */
  let [back, up] = [0, CAMERA.up as number];
  let zoomed: number = CAMERA.aimed;
  /** How long its arm should be, and how long it is now: it draws in at once before a wall and comes out again slowly. */
  let [boom, arm] = [CAMERA.boom as number, CAMERA.boom as number];
  /** How much of the way out to his shoulder it stands, 0 to 1. */
  let shoulder = 1;
  /** How far the eye is above its place, because the arm is short. */
  let rise = 0;
  /** The height of the ground it follows. */
  let ground = y;

  /** What stops it: all that stops a shot, and bars, wire and cloth as high as he is, though he sees through them. */
  let [around, fenced]: [readonly Wall[] | null, Wall[]] = [null, []];
  const lensed = (w: World): World => {
    if (around !== w.walls) {
      around = w.walls;
      fenced = [...w.walls.map((wall) => (wall.see && wall.shape === "box" && wall.high - wall.low > 1.8 ? { ...wall, see: false } : wall)), ...keeps];
    }
    return { ...w, walls: fenced };
  };
  const isOver = (foe: Foe): boolean => leapers.has(foe.who) && foe.attack !== null && isAloft(foe);

  const eyeAt = (w: World, { yaw, pitch }: Look, x: number, y: number, z: number, settle = 0): V3 => {
    const g = lensed(w);
    const [fx, fy, fz] = lookOf(yaw, pitch);
    const [sx, sz] = [-Math.cos(yaw), Math.sin(yaw)];
    const wish = CAMERA.side * mix(1, 0.82, close);
    const ceiling = rise > 0.01 || settle > 0 ? castRay(g, [x, y + up, z], [0, 1, 0], TIGHT.rise + CAMERA.off).far - CAMERA.off : 0;
    const high = y + up + Math.max(0, Math.min(rise, ceiling));
    const out = Math.max(0, Math.min(wish, castRay(g, [x, high, z], [sx, 0, sz], wish + CAMERA.off).far - CAMERA.off));
    const from = (share: number): { share: number; over: V3; room: number } => {
      const over: V3 = [x + sx * out * share, high, z + sz * out * share];
      return { share, over, room: castRay(g, over, [-fx, -fy, -fz], boom + CAMERA.off).far };
    };
    // Past a door post or the end of a shelf only the way over his shoulder is cut: it slides behind his back, rather than jump forward and out again.
    let place = from(1);
    for (const share of [0.55, 0.1]) {
      if (place.room > boom * 0.8) break;
      const nearer = from(share);
      if (nearer.room > place.room + SLIDES.gains) place = nearer;
    }
    if (settle > 0) shoulder = place.share < shoulder ? place.share : ease(shoulder, place.share, SLIDES.back, settle);
    if (shoulder > place.share || (place.share === 1 && shoulder < 1)) {
      const between = from(shoulder);
      if (between.room > place.room - 0.2) place = between;
      else if (settle > 0) shoulder = place.share;
    }
    const { over, room } = place;
    let most = Math.max(0.05, Math.min(boom, room - CAMERA.off));
    let free = most;
    // It has to see all of him, and not only past his shoulder: it comes nearer until no post stands between.
    const covered = (far: number, low = 0.25): boolean => [0.15, -0.3].some((aside) => {
      const chest: V3 = [x + sx * aside, high - low, z + sz * aside];
      const to: V3 = [over[0] - fx * far - chest[0], over[1] - fy * far - chest[1], over[2] - fz * far - chest[2]];
      const long = Math.hypot(...to);
      return castRay(g, chest, [to[0] / long, to[1] / long, to[2] / long], long).what !== null;
    });
    while (free > 1 && covered(free)) free -= 0.3;
    // Steps back that it only takes for a giant it does not take behind a low wall, or he would stand hidden to the shoulders.
    const usual = Math.max(1, boom - back - overhead * OVERHEAD.back);
    while (free > usual && covered(free, 0.8)) free -= 0.3;
    // It comes in front of a boss, or of anybody as broad, that stands behind him, rather than looking through it.
    for (const foe of w.foes) {
      const { boss, tune } = kindOf(foe);
      if (!(boss || (tune.tall >= BROAD.tall && tune.radius >= BROAD.radius)) || high > foe.y + tune.tall || high < foe.y || isOver(foe)) continue;
      const [dx, dz, flat] = [foe.x - over[0], foe.z - over[2], Math.hypot(fx, fz) || 1];
      const behind = -(dx * fx + dz * fz) / flat;
      const beside = Math.abs(dx * fz - dz * fx) / flat;
      const wide = tune.radius + 0.3;
      if (behind <= 0 || beside >= wide) continue;
      const before = (behind - Math.sqrt(wide * wide - beside * beside)) / flat;
      // As he looks down, the arm rises over its head.
      if (over[1] - fy * before < foe.y + tune.tall + 0.2) most = Math.min(most, Math.max(0.6, before));
    }
    free = Math.min(free, most);
    // A wall stops it at once. What only stands between, a post or a rail, it passes in a few pictures: a jump would be worse than a glimpse of it.
    if (settle > 0) arm = Math.min(most, ease(arm, free, free < arm ? 0.045 : 0.12, settle));
    const far = settle > 0 ? arm : Math.min(arm, free);
    if (settle > 0) rise = ease(rise, TIGHT.rise * Math.max(0, Math.min(1, (TIGHT.arm - free) / (TIGHT.arm - TIGHT.least))), 0.1, settle);
    const eye: [number, number, number] = [over[0] - fx * far, over[1] - fy * far, over[2] - fz * far];
    // A roof or a planter just under the lens would fill the picture: it looks from a little higher, where there is room.
    const lift = OVER - castRay(g, eye, [0, -1, 0], OVER).far;
    if (lift > 0) eye[1] += Math.max(0, Math.min(lift, castRay(g, eye, [0, 1, 0], lift + CAMERA.off).far - CAMERA.off));
    // Along a wall the arm is long and the wall still near: the eye keeps clear of its sills.
    let [pushX, pushZ] = [0, 0];
    for (let i = 0; i < 8; i++) {
      const [dx, dz] = [Math.sin(i * Math.PI / 4), Math.cos(i * Math.PI / 4)];
      const near = CLEAR - castRay(g, eye, [dx, 0, dz], CLEAR).far;
      // Where it is narrow, it is not pushed out of one wall into the next.
      const short = near > 0 ? Math.min(near, Math.max(0, castRay(g, eye, [-dx, 0, -dz], near + 0.1).far - 0.1)) : 0;
      if (short > Math.hypot(pushX, pushZ)) [pushX, pushZ] = [-dx * short, -dz * short];
    }
    const clear = (from: V3): boolean => castRay(g, from, [fx, fy, fz], 0.06).what === null;
    const pushed: V3 = [eye[0] + pushX, eye[1], eye[2] + pushZ];
    if (clear(pushed)) return pushed;
    // Between two walls, or in a door that is just closing: it comes along its arm until nothing is before the lens.
    for (let near = far; near > 0; near -= 0.12) {
      const at: V3 = [over[0] - fx * near, over[1] - fy * near, over[2] - fz * near];
      if (clear(at)) return at;
    }
    return over;
  };

  return {
    isOver,
    ready({ hero, foes }, { yaw }, dt) {
      const near = (foe: Foe): number => Math.hypot(foe.x - hero.x, foe.z - hero.z);
      const giant = foes.some((foe) => kindOf(foe).boss && kindOf(foe).tune.tall >= GIANT.tall && near(foe) < GIANT.near && (foe.x - hero.x) * Math.sin(yaw) + (foe.z - hero.z) * Math.cos(yaw) > 0);
      close = ease(close, hero.aiming ? 1 : 0, 0.045, dt);
      sprints = ease(sprints, hero.sprinting ? 1 : 0, 0.14, dt);
      overhead = ease(overhead, foes.some((foe) => isOver(foe) && near(foe) < OVERHEAD.near) ? 1 : 0, 0.16, dt);
      up = ease(up, 0.84 + (CAMERA.up - 0.84) * divePostureHeight(hero.diving) + (hero.diving?.y ?? 0) * 0.45 + (giant ? giants.up : 0) - overhead * OVERHEAD.down, 0.06, dt);
      zoomed = ease(zoomed, hero.weapon === "telescope" ? CAMERA.scope : CAMERA.aimed, 0.045, dt);
      // Before a giant it steps back, so that its head and arms stay in the picture.
      back = ease(back, giant ? CAMERA.back + giants.back : 0, 0.3, dt);
      boom = mix(mix(CAMERA.boom, CAMERA.sprintBoom, sprints) + back, CAMERA.closer + back * 0.6, close) + overhead * OVERHEAD.back;
    },
    eye: (w, look, y = ground) => eyeAt(w, look, w.hero.x, y, w.hero.z),
    follow(w, y, dt) {
      // Steps are climbed smoothly; whatever carries him, or a fall, takes the camera along at once.
      ground = ease(ground, y, Math.abs(y - ground) > 1.2 || !w.hero.on ? 0.03 : 0.07, dt);
      if (Math.abs(y - ground) > 2.5) ground = y;
    },
    shot(w, look, at, dt) {
      const eye = eyeAt(w, look, at.x, ground, at.z, Math.max(dt, 1e-3));
      const [fx, fy, fz] = lookOf(look.yaw, look.pitch);
      const wide = mix(CAMERA.fov, CAMERA.sprintFov, sprints) + (rise / TIGHT.rise) * TIGHT.wider + overhead * OVERHEAD.wider;
      return { eye: [...eye], at: [eye[0] + fx * 5, eye[1] + fy * 5, eye[2] + fz * 5], fov: mix(wide, zoomed, close) };
    },
    jump: (y) => void (ground = y),
    rest: () => void ([boom, close, sprints, up, arm, rise, shoulder] = [CAMERA.boom, 0, 0, CAMERA.up, CAMERA.boom, 0, 1]),
  };
}
