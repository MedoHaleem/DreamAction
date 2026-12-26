import type { Mesh } from "three";
import { createDome } from "../../arena/midnight/scene-dome";
import { createStrokes } from "../../arena/midnight/scene-strokes";
import { blows, smooth, soft, track } from "./camera";
import { AHEAD, type Stare, stareOf } from "./hero";
import type { Meet } from "./meet";
import { CUTS, shotAt } from "./street-cameras";
import { CURTAIN, createSwath, TITLE } from "./street-name";
import { DAY, dayAt, domeAt, drain, layPaint, SKY } from "./street-paint";
import { createSeat } from "./street-seat";
import { createSmoke } from "./street-smoke";
import { createShadows } from "./street-shadow";
import { by, CHAIR as T, GAP, HIM } from "./street-way";

/** He meets the Empty Chair. The story is told in `src/levels/meets/street.ts`; the files beside this one draw it. */

/** The hand jerks him forward by his feet; he braces himself, and slides back. */
const jerked = (t: number): number => { const since = t - T.takes; return since < 0 ? 0 : 0.17 * Math.sin(Math.min(1, since / 0.34) ** 0.45 * Math.PI) * Math.exp(-since * 2); };
/** Where he stands, in metres ahead of his place. */
const standsAt = (t: number): number => (t < T.leaves ? 0 : AHEAD * (1 - soft(T.lands + 0.03, T.lands + 0.42, t)) + jerked(t));

/** The wind goes to the chair with the paint, dies in the white, and comes back from it. */
const windAt = (t: number): number => track(t, [T.leaves - 0.6, 0.3], [T.near, 1.05], [T.empty - 0.5, 1.2], [T.empty + 0.1, 0]) + 1.25 * smooth(T.stands - 0.1, T.lands, t) * (1 - 0.62 * smooth(T.lands + 0.5, T.looks + 0.4, t));

export const meet: Meet = {
  plan: {
    cuts: CUTS,
    shot: shotAt,
    stare(t, at, clock): Stare {
      const back = t >= T.drives[0];
      // At the chair; up into the leaving stars; down at the hand around his boots; and up at what stands there.
      const up = track(t, [0.4, 0.6], [T.leaves + 0.6, 3.2], [T.near + 0.4, 1.7], [T.empty, 0.7], [T.boots, 0.6], [T.wakes, 0.8], [T.drives[0], 5], [T.drives[3], 3], [T.stands, 5], [T.lands, 9], [T.looks + 0.9, 2.4]);
      // Down to his feet at once, and up slowly: first his eyes come out under the brim, then all of his face.
      const down = track(t, [T.takes - 0.3, 0], [T.takes, 1], [T.eyes + 0.04, 1], [T.eyes + 0.34, 0.42], [T.eyes + 0.5, 0.36], [T.eyes + 0.8, 0]);
      // He gives way by one step; then he presses his hat down and leans into it.
      const stands = soft(T.lands + 0.5, T.lands + 0.85, t) * (1 - soft(T.ends - 0.9, T.ends - 0.3, t));
      const stare = stareOf(t, at, clock, { stages: T.leaves, ends: T.ends }, {
        looks: down > 0 ? by(0, up * (1 - down), 1.5 + (GAP - 1.5) * (1 - down) ** 3) : by(0, up, GAP),
        hat: smooth(T.near - 0.1, T.near + 0.3, t) * (1 - smooth(T.empty - 0.4, T.empty + 0.1, t)) + smooth(T.lands + 0.4, T.lands + 0.65, t) * (1 - smooth(T.looks, T.looks + 0.5, t)),
        wind: windAt(t), blows: HIM.heading + (back ? Math.PI : 0), shies: T.lands,
        bow: 0.13 * stands + 0.02 * Math.sin(t * 3.4) * smooth(T.empty, T.eyes, t) - 0.9 * jerked(t),
      });
      return { ...stare, ahead: standsAt(t) };
    },
    title: TITLE,
    score: "meet-chair",
    curtain: CURTAIN,
  },
  create(kit) {
    const { view } = kit;
    const layer = createStrokes(view);
    const dome = createDome(view, { cold: SKY.cold, hot: SKY.hot, heading: HIM.heading, up: 0.24 });
    // It is a box, and here one looks into a corner of it, which must not lie farther off than anything is drawn.
    (view.scene.children.at(-1) as Mesh).geometry.scale(0.6, 0.6, 0.6);
    const [seat, shadows, swath] = [createSeat(kit), createShadows(view), createSwath(kit.root)];
    const smoke = createSmoke(view);
    return {
      show({ t, clock }) {
        layer.strokes.clear();
        layPaint(layer.strokes, t);
        layer.show();
        drain(view, t);
        const day = dayAt(t);
        if (day > 0) kit.mood?.(DAY, day);
        dome.show(domeAt(t));
        seat.show(t, clock);
        shadows.show(t, standsAt(t));
        smoke.show(t);
        swath.show(t);
        const hit = blows(t, [...T.drives, T.lands].map((at) => [at, 0.3] as const), 12);
        if (hit > 0.25) kit.shake(hit);
      },
      hide() {
        layer.strokes.clear();
        layer.show();
        drain(view, null);
        dome.show(null);
        seat.hide();
        shadows.hide();
        smoke.show(null);
        swath.show(null);
      },
    };
  },
};
