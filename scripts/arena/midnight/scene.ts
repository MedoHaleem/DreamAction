import type { Block } from "../../../src/arena/fight";
import { type CameraShot } from "../../../src/ui/campaign/town/motion";
import type { TownView } from "../../../src/ui/campaign/town/view";
import { heartAt, openAt } from "./clock";
import { createDome, domeAt } from "./scene-dome";
import { layMidnight } from "./scene-lights";
import { createSky, skyAt } from "./scene-storm";
import { createStrokes } from "./scene-strokes";
import { createTitles } from "./scene-title";

export { shotAt } from "./scene-cameras";

/** Midnight: the clock strikes twelve and lets the Marionette down into the arena. */

export interface MidnightScene {
  /** Seconds since it began. */
  t: number;
  hero: { x: number; z: number };
  /** The Marionette, from `MIDNIGHT.rises` on. */
  block: Block | null;
  /** The camera of this picture. */
  shot: CameraShot;
  clock: number;
  dt: number;
}
export interface Midnight {
  /** Null while it is not midnight. */
  show(scene: MidnightScene | null): void;
  dispose(): void;
}

export function createMidnight(view: TownView, root: HTMLElement): Midnight {
  const dome = createDome(view);
  const sky = createSky(view);
  const layer = createStrokes(view);
  const titles = createTitles(root);
  return {
    show(scene) {
      layer.strokes.clear();
      if (scene) layMidnight(layer.strokes, { t: scene.t, clock: scene.clock, hero: scene.hero, block: scene.block, heart: [...heartAt(scene.clock, openAt(scene.t))] });
      layer.show();
      dome.show(scene && domeAt(scene.t));
      sky.show(scene && skyAt(scene.t));
      titles.show(scene && scene.t);
    },
    dispose() {
      dome.dispose();
      sky.dispose();
      layer.dispose();
      titles.dispose();
    },
  };
}
