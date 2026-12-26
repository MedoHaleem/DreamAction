import { paceOf, SPELLS } from "../../../src/arena/spells";
import type { TownView } from "../../../src/ui/campaign/town/view";
import { AIR_MOST, createAir } from "./sight-air";
import { createBall } from "./sight-ball";
import { createFrame } from "./sight-frame";
import { eyePose, hourAt, smooth } from "./sight-pose";
import { createEye, EYE_MOST, Strokes } from "./sight-shape";
import { createStrokeMesh, PIECES } from "./sight-strokes";
import type { SpellView } from "./spell";

/** Its plane falls back by 0.3 m at the corners of the eye, like a face. */
const BENT = 0.019;

/** Lucid Sight: a golden eye opens in the sky, and while it stays open the nightmares are slow. */
export function createSight(view: TownView, root: HTMLElement): SpellView {
  const [sky, floor] = [new Strokes(EYE_MOST), new Strokes(AIR_MOST)];
  const [eyeMesh, airMesh] = [createStrokeMesh(view, sky, PIECES.sky, 0.12, BENT), createStrokeMesh(view, floor, PIECES.air, 0.3)];
  const [paintEye, paintAir] = [createEye(), createAir()];
  const ball = createBall(view);
  const frame = createFrame(root);
  return {
    show(cast, { palm, eye, hero, upgraded = false, duration }) {
      const lasts = duration ?? (upgraded ? 9 : SPELLS.sight.lasts);
      if (!cast || cast.t >= lasts) {
        eyeMesh.hide();
        airMesh.hide();
        ball.hide();
        frame.show(0, 0, upgraded);
        return;
      }
      const pose = eyePose(cast, palm, eye, hero, { upgraded, duration: lasts });
      const { at, right: r, up: u, out: o, size, wide, high, lids } = pose;
      const [w, h] = [size * wide, size * high];
      eyeMesh.place.set(r[0] * w, u[0] * h, o[0] * size, at[0], r[1] * w, u[1] * h, o[1] * size, at[1], r[2] * w, u[2] * h, o[2] * size, at[2], 0, 0, 0, 1);
      paintEye(sky, pose);
      eyeMesh.show(sky, lids);
      const to = [eye[0] - at[0], eye[1] - at[1], eye[2] - at[2]] as const;
      const seen = (axis: readonly number[]): number => (to[0] * axis[0]! + to[1] * axis[1]! + to[2] * axis[2]!) / size;
      if (w * h > 1e-7) ball.show(eyeMesh.place, pose, [seen(r), seen(u), seen(o)]);
      else ball.hide();
      paintAir(floor, cast, palm, eye, hero, lasts, upgraded);
      airMesh.show(floor);
      const slow = lasts === SPELLS.sight.lasts
        ? (1 - paceOf({ sight: cast })) / (1 - SPELLS.sight.pace)
        : Math.min(smooth(0, SPELLS.sight.enter, cast.t), 1 - smooth(lasts - SPELLS.sight.leave, lasts, cast.t));
      frame.show(slow, 1 - hourAt(cast.t, lasts) / 12, upgraded);
    },
    dispose() {
      eyeMesh.dispose();
      airMesh.dispose();
      ball.dispose();
      frame.dispose();
    },
  };
}
