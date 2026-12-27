import type { EmitterShape, Particle, ParticleSystem, ParticleSystemParameters, ShapeJSON } from "three.quarks";
import { ConstantValue } from "three.quarks";
import type { V3 } from "../../../src/arena/banisher";
import type { VfxAtlas } from "./atlas";
import type { QuarksStage } from "./pool";

/**
 * One `three.quarks` system whose particles are placed one by one, wherever the rules say that something burns: along a
 * flame that a wall cuts short, round a ring that must not hang over an edge. A pool of emitters has shapes of its own
 * and cannot know that. However many places burn, it stays one system in one batch.
 */
export interface Spray {
  readonly system: ParticleSystem;
  /** One particle: where, how fast, for how many seconds, how large, how far turned (radians), and how much of its colour it has, 0..1. */
  add(at: V3, speed: V3, lasts: number, size: number, roll?: number, much?: number): void;
}

/** Numbers that one waiting particle takes in the queue. */
const EACH = 10;
/** At most so many wait for one picture; what is more than that is not missed. */
const MOST = 480;

/** Puts each new particle where its turn in the queue says. */
class QueueShape implements EmitterShape {
  type = "queue";
  readonly queue = new Float32Array(EACH * MOST);
  waits = 0;
  next = 0;

  initialize(particle: Particle): void {
    const { queue } = this;
    const i = this.next * EACH;
    if (this.next >= this.waits) {
      // Nobody asked for this one.
      particle.life = 0;
      particle.startSize.set(0, 0, 0);
      return;
    }
    this.next++;
    particle.position.set(queue[i]!, queue[i + 1]!, queue[i + 2]!);
    particle.velocity.set(queue[i + 3]!, queue[i + 4]!, queue[i + 5]!);
    particle.life = queue[i + 6]!;
    const size = queue[i + 7]!;
    particle.startSize.set(size, size, size);
    if (typeof particle.rotation === "number") particle.rotation = queue[i + 8]!;
    particle.startColor.w *= queue[i + 9]!;
    particle.color.copy(particle.startColor);
    if (this.next === this.waits) this.empty();
  }
  empty(): void {
    [this.waits, this.next] = [0, 0];
  }
  update(): void {}
  toJSON(): ShapeJSON {
    return { type: this.type };
  }
  clone(): EmitterShape {
    return new QueueShape();
  }
}

/** What a spray looks like; where, how fast, how long and how large comes with each particle. */
export type SprayLook = Omit<ParticleSystemParameters, "shape" | "looping" | "duration" | "worldSpace" | "emissionOverTime" | "emissionBursts" | "startLife" | "startSpeed" | "startSize">;

export function createSpray(stage: QuarksStage, look: (atlas: VfxAtlas) => SprayLook): Spray {
  const shape = new QueueShape();
  const system = stage.register({
    ...look(stage.atlas),
    shape,
    looping: true,
    duration: 1,
    worldSpace: true,
    emissionOverTime: new ConstantValue(0),
    startLife: new ConstantValue(1),
    startSpeed: new ConstantValue(0),
    startSize: new ConstantValue(1),
  });
  return {
    system,
    add([x, y, z], [vx, vy, vz], lasts, size, roll = 0, much = 1) {
      // The stage stops every system when it is cleared, and what waited then is out of date.
      if (system.paused) {
        shape.empty();
        system.play();
      }
      if (shape.waits >= MOST || !(lasts > 0) || !(size > 0)) return;
      shape.queue.set([x, y, z, vx, vy, vz, lasts, size, roll, much], shape.waits * EACH);
      shape.waits++;
      system.emissionState.waitEmiting = shape.waits;
    },
  };
}
