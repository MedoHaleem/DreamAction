import type { Foe, Happening, World } from "../../../src/levels/world";
import { bossOf, type Meeting, skipMeeting } from "../../../src/levels/meet";
import type { CameraShot } from "../../../src/ui/campaign/town/motion";
import type { Kit, Scene, Shown, Stage } from "../things";
import type { Stare } from "./hero";
import { createTitle, type Curtain, NAME, type TitleLook } from "./title";

/** The picture of a scene in which he meets a boss. The rules of it, its seconds and its places are in `src/levels/meets/<level>.ts`. */

/** The part that needs no page: it is measured by `meets.test.ts`. */
export interface MeetPlan {
  /** Every second at which the picture jumps. Nowhere else may it. */
  cuts: readonly number[];
  /** The camera at that second. `follow` is the player's own, which it leaves and comes back to; `at` is where he stood as it began. */
  shot(t: number, follow: CameraShot): CameraShot;
  /** What he does. */
  stare(t: number, at: { x: number; y: number; z: number; yaw: number }, clock: number): Stare;
  title: TitleLook;
  curtain?: Curtain;
  /** Its music, `scripts/arena/sound/effects/<score>.mp3`, as long as the scene. */
  score?: string;
}
export interface MeetScene extends Scene {
  /** The second of the scene. */
  t: number;
  /** The boss, from `rises` on. */
  boss: Foe | null;
}
export interface MeetShow {
  /** For every picture of the scene. */
  show(scene: MeetScene): void;
  /** Once, when it is over or broken off: everything it made is hidden, and everything it changed is as it was. */
  hide(): void;
  /** Its cues arrive here as `{ kind: "own", what: "meet-<what>" }`. True when nothing else needs to answer. */
  happen?(event: Happening, w: World): boolean | void;
}
export interface Meet {
  plan: MeetPlan;
  create(kit: Kit): MeetShow;
}

export interface Met extends Shown {
  stage(w: World): Stage | null;
}
/** Plays it: bars, name, music and cameras are the same for all of them. `rules` is the scene it is the picture of: a level may have two. */
export function playMeet(kit: Kit, { plan, create }: Meet, rules: Meeting): Met {
  const own = create(kit);
  const title = createTitle(kit.root, plan.title, rules.lasts, plan.curtain);
  let on = false;
  /** Seconds of the fight, for as long as its name still stands there. */
  let fought = Infinity;
  /** The last second of it that was on the screen: a skip breaks it off before its name has reached the bar. */
  let seen = 0;
  const over = (): void => {
    if (!on) return;
    on = false;
    own.hide();
    title.show(null);
    kit.score?.("", null);
  };
  return {
    stage(w) {
      const { meet } = w;
      if (meet && meet.plan !== rules) return null;
      if (!meet) return fought < NAME.stands + NAME.fades && bossOf(w) ? { staged: null, bossTitled: true } : null;
      return {
        staged: meet.t, song: null, shot: (follow) => plan.shot(meet.t, follow), skip: () => skipMeeting(w),
        stare: (at, clock) => plan.stare(meet.t, at, clock),
      };
    },
    happen(event, w) {
      if (event.kind === "rise" && w.meet && event.id === bossOf(w)?.id) return true;
      if (event.kind !== "own" || !event.what.startsWith("meet-")) return;
      // Its end is told when it is already over.
      if (w.meet ? w.meet.plan !== rules : !on) return;
      const answered = own.happen?.(event, w);
      if (event.what === "meet-start") kit.release?.();
      if (event.what === "meet-staged") kit.camera?.(w.hero.yaw, w.hero.pitch, true);
      if (event.what === "meet-end") {
        kit.camera?.(w.hero.yaw, w.hero.pitch, true);
        fought = title.reaches(seen) ? 0 : Infinity;
      }
      return answered ?? true;
    },
    show(scene) {
      const { meet } = scene.w;
      if (meet?.plan !== rules) {
        fought += scene.dt;
        return over();
      }
      on = true;
      fought = Infinity;
      if (scene.dt > 0 && plan.score) kit.score?.(plan.score, meet.t);
      title.show(seen = meet.t);
      own.show({ ...scene, t: meet.t, boss: bossOf(scene.w) ?? null });
    },
  };
}
