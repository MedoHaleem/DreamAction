import { KEPT, meeting, second as rules, SLEPT } from "../../../src/levels/meets/shuttered";
import { BED, UNDER, Y } from "../../../src/levels/places/shuttered-plan";
import { hex } from "../../../src/ui/campaign/town/mesh";
import type { Mood } from "../mood";
import { blows, type P3, smooth, soft } from "./camera";
import { stareOf } from "./hero";
import type { Meet } from "./meet";
import { byBed, byIt, KEPT_CUTS, keptShot, SLEPT_CUTS, sleptShot } from "./shuttered-cameras";
import { createFilm, createFog } from "./shuttered-fog";
import { ash, createShutters, createWreck, drips } from "./shuttered-things";
import type { TitleLook } from "./title";

/** He meets the Kept Bed, and later what slept under it. Both stories are told in `src/levels/meets/shuttered.ts`. */

/** The shaft with its shutters down: moonlight, fog and ash. */
const SHUT = { air: "#262b32", below: "#0e1014", above: "#2a2f38", moon: "#b4bcc6", haze: { clear: 4, each: 0.07, most: 0.92 } } satisfies Partial<Mood>;
/** Around its heart the fog is the colour of rust. */
const RUST = { air: "#3a1a0f", below: "#1c0d0a", above: "#3a2622", moon: "#b59a88", haze: { clear: 4, each: 0.07, most: 0.92 } } satisfies Partial<Mood>;
/** Under the grate there is no moon. */
const DROWNED = { air: "#0a100f", below: "#090d0c", above: "#151d1b", moon: "#38463f", haze: { clear: 2.8, each: 0.1, most: 0.94 } } satisfies Partial<Mood>;
const NOTHING = { air: "#010203", below: "#010102", above: "#020305", moon: "#04060a", haze: { clear: 0.8, each: 0.3, most: 0.98 } } satisfies Partial<Mood>;

/** Letters like marks on an old wall: they were always there, and only now can be read. */
const letter: NonNullable<TitleLook["letter"]> = (k, i, _count, t) => {
  const sick = Math.sin(i * 12.9 + Math.floor(t * 11) * 4.1);
  const settles = Math.exp(-t * 1.6);
  return { opacity: smooth(0, 0.8, k) * (sick > 0.82 ? 0.35 + 0.65 * (1 - settles) : 1), transform: `translate(${(0.05 * sick * settles).toFixed(3)}em, ${(0.12 * (1 - k)).toFixed(3)}em) scale(${(1 + 0.09 * (1 - k)).toFixed(3)}, ${(1 + 0.2 * (1 - k) + 0.05 * sick * settles).toFixed(3)})`, filter: k < 1 ? `blur(${(5 * (1 - k)).toFixed(1)}px)` : "" };
};
const TITLE = { shine: "#7a1c10", line: "#a5452c", waits: 0.05, order: "left", takes: 0.7, letter } as const;
const [LINEN, DUST, AMBER, STONE] = [hex("#8f8c88"), hex("#4b4f58"), hex("#ffb02e"), hex("#5f636c")];

export const meet: Meet = {
  plan: {
    cuts: KEPT_CUTS, shot: keptShot, score: "meet-kept",
    title: { ...TITLE, word: "The Kept Bed", from: KEPT.name, color: "#e9e0cf", flash: "radial-gradient(ellipse at 50% 40%, #ffe9c0 0 4%, #c4641f99 30%, #0000 70%)" },
    curtain: {
      squeeze: (t) => 0.3 * soft(KEPT.sheet, KEPT.stops, t) * (1 - smooth(KEPT.sits, KEPT.sits + 0.08, t)) + 0.22 * soft(KEPT.towers, KEPT.opens, t) * (1 - smooth(KEPT.screams, KEPT.screams + 0.08, t)),
      black: (t) => blows(t, KEPT.slams.map((at) => [at, 0.55] as const), 9) + 0.5 * blows(t, [[KEPT.cut, 1], [KEPT.floor, 1]], 6),
      flash: (t) => 0.22 * blows(t, [[KEPT.kindles, 1]], 7) + 0.5 * blows(t, [[KEPT.screams, 1]], 6),
    },
    stare: (t, at, clock) => stareOf(t, at, clock, { stages: KEPT.cut, ends: KEPT.ends }, {
      looks: t < KEPT.room - 0.5 ? [0, Y.court + 9, BED.z] : byBed(1.5, 0, t < KEPT.floor ? 1.4 : 1.4 + 1.6 * soft(KEPT.stilts[1], KEPT.towers, t)),
      hat: soft(KEPT.screams - 0.05, KEPT.screams + 0.2, t) * (1 - soft(KEPT.calms, KEPT.calms + 0.6, t)),
      wind: 0.12 + blows(t, KEPT.slams.map((one) => [one, 0.4] as const), 3) + 1.35 * smooth(KEPT.screams, KEPT.screams + 0.12, t) * (1 - smooth(KEPT.calms - 0.2, KEPT.calms + 0.7, t)), blows: Math.PI,
      bow: 0.16 * smooth(KEPT.screams, KEPT.screams + 0.2, t) * (1 - soft(KEPT.calms, KEPT.calms + 0.6, t)), shies: KEPT.stilts[3],
    }),
  },
  create(kit) {
    const [shutters, fog, film] = [createShutters(kit), createFog(kit.view), createFilm(kit.root, kit.view.canvas)];
    const at = { x: BED.x, y: BED.y + 1, z: BED.z };
    return {
      happen(event) {
        if (event.kind !== "own") return;
        // All of it is heard in the score, which was cut to these seconds; here is what it does to the picture.
        switch (event.what) {
          case "meet-slam": kit.shake(0.3); break;
          case "meet-sits": kit.burst([at.x, at.y + 0.4, at.z - 0.6], 14, LINEN, 2.4, 0.07, 2); break;
          case "meet-stilt": for (const s of [-1, 1]) kit.burst([s * 1.2, BED.y + 0.1, BED.z - 1.9], 9, STONE, 3.4, 0.09); break;
          case "meet-screams":
            kit.burst([at.x, at.y + 1.6, at.z - 1.8], 30, LINEN, 7, 0.1, 1);
            kit.burst([at.x, at.y + 1.6, at.z - 1.8], 16, AMBER, 6, 0.05, 1);
            break;
        }
      },
      show({ t, eye }) {
        const shut = smooth(0.2, KEPT.slams[4], t) * (1 - soft(KEPT.ends - 1.4, KEPT.ends, t));
        const burns = smooth(KEPT.kindles, KEPT.kindles + 0.6, t);
        if (burns > 0) kit.mood?.({ ...RUST, air: blend(SHUT.air, RUST.air, burns), above: blend(SHUT.above, RUST.above, burns), below: blend(SHUT.below, RUST.below, burns), moon: blend(SHUT.moon, RUST.moon, burns) }, shut);
        else kit.mood?.(SHUT, shut);
        shutters.show(t);
        const beam = smooth(KEPT.slams[4], KEPT.room + 0.4, t) * (1 - soft(KEPT.kindles, KEPT.stands, t)) * (t > KEPT.sheet && t < KEPT.floor ? 0.3 : 0.8);
        fog.show({ at: [0, Y.court, BED.z - 3.7], r: 6.8, high: 1.7, color: blend("#5d646d", "#6a4030", burns), much: shut, beam, bed: [BED.x, Y.court, BED.z] }, t);
        film.show(t, smooth(0, 1.4, t) * (1 - soft(KEPT.ends - 1.4, KEPT.ends, t)));
        ash(kit, t, eye, smooth(0.6, 3, t) * (1 - soft(KEPT.ends - 1.2, KEPT.ends, t)));
        // Its breath goes over him.
        if (t > KEPT.screams && t < KEPT.calms + 0.3) rush(kit, t, byBed(1.8, 0, 2.6), [meeting.hero.x, meeting.hero.y + 1.4, meeting.hero.z - 3], 1 - smooth(KEPT.calms - 0.2, KEPT.calms + 0.3, t));
      },
      hide() {
        kit.mood?.(SHUT, 0);
        shutters.hide();
        fog.hide();
        film.hide();
      },
    };
  },
};

export const second: Meet = {
  plan: {
    cuts: SLEPT_CUTS, shot: sleptShot, score: "meet-slept",
    title: { ...TITLE, word: "What Slept Under", from: SLEPT.name, color: "#dfe3df", flash: "radial-gradient(ellipse at 50% 46%, #fff3d2 0 3%, #a8571f88 24%, #0000 66%)" },
    curtain: {
      squeeze: (t) => 0.35 * soft(SLEPT.him, SLEPT.face, t) * (1 - smooth(SLEPT.shrieks, SLEPT.shrieks + 0.08, t)),
      black: (t) => 0.86 * smooth(SLEPT.out - 0.04, SLEPT.out + 0.03, t) * (1 - smooth(SLEPT.kindles - 0.02, SLEPT.kindles + 0.05, t)) + smooth(SLEPT.lunges + 0.12, SLEPT.lunges + 0.17, t) * (1 - smooth(SLEPT.rears, SLEPT.rears + 0.3, t)) + 0.5 * blows(t, [[SLEPT.gate, 1], [SLEPT.cut, 0.8]], 7),
      flash: (t) => 0.5 * blows(t, [[SLEPT.shrieks, 1]], 6),
    },
    stare: (t, at, clock) => stareOf(t, at, clock, { stages: SLEPT.cut, ends: SLEPT.ends }, {
      // He hears it before he looks, and does not look for a long time.
      looks: t > SLEPT.leans && t < SLEPT.rears ? [at.x + 3 * soft(SLEPT.leans + 0.3, SLEPT.face - 0.1, t), at.y + 1.5, at.z + 2.2] : byIt(1.5, 0, 1.3),
      hat: soft(SLEPT.shrieks - 0.05, SLEPT.shrieks + 0.2, t) * (1 - soft(SLEPT.falls, SLEPT.falls + 0.6, t)),
      wind: 0.05 + 1.3 * smooth(SLEPT.shrieks, SLEPT.shrieks + 0.12, t) * (1 - smooth(SLEPT.falls - 0.2, SLEPT.falls + 0.7, t)), blows: Math.PI,
      bow: 0.14 * smooth(SLEPT.shrieks, SLEPT.shrieks + 0.2, t) * (1 - soft(SLEPT.falls, SLEPT.falls + 0.6, t)),
    }),
  },
  create(kit) {
    const [wreck, fog, film] = [createWreck(kit), createFog(kit.view), createFilm(kit.root, kit.view.canvas)];
    return {
      happen(event) {
        if (event.kind !== "own") return;
        switch (event.what) {
          case "meet-gate": kit.shake(0.7); break;
          case "meet-shrieks":
            kit.burst([UNDER.x + 1.6, UNDER.y + 1.6, UNDER.z + 5], 40, LINEN, 8, 0.16);
            kit.burst([UNDER.x + 1.6, UNDER.y + 1.6, UNDER.z + 5], 26, DUST, 9, 0.13);
            break;
          case "meet-falls": kit.burst(byIt(1.3, 0, 0.1), 24, STONE, 5, 0.09); break;
        }
      },
      show({ t }) {
        const deep = smooth(0, 1.2, t) * (1 - soft(SLEPT.ends - 1.4, SLEPT.ends, t));
        const out = t > SLEPT.out && t < SLEPT.kindles ? 1 : 0;
        kit.mood?.(out ? NOTHING : DROWNED, deep);
        wreck.show(t);
        fog.show({ at: [0, Y.cistern, UNDER.z - 5.5], r: 6, high: 1.25, color: "#3f4d49", much: out ? 0 : deep }, t);
        film.show(t, deep);
        drips(kit, t);
        if (t > SLEPT.shrieks && t < SLEPT.falls + 0.2) rush(kit, t, byIt(0.8, 0, 2.6), [rules.hero.x, rules.hero.y + 1.3, rules.hero.z - 3], 1 - smooth(SLEPT.falls - 0.2, SLEPT.falls + 0.2, t));
      },
      hide() {
        kit.mood?.(DROWNED, 0);
        wreck.hide();
        fog.hide();
        film.hide();
      },
    };
  },
};

/** One colour on the way to another. */
function blend(a: string, b: string, k: number): string {
  const of = (color: string): number[] => [1, 3, 5].map((i) => parseInt(color.slice(i, i + 2), 16));
  const to = of(b);
  return `#${of(a).map((v, i) => Math.round(v + (to[i]! - v) * k).toString(16).padStart(2, "0")).join("")}`;
}
/** A cry that can be seen: shreds of linen and air, from a mouth past him. */
function rush({ quick }: Parameters<Meet["create"]>[0], t: number, from: P3, to: P3, much: number): void {
  for (let i = 0; i < 46; i++) {
    const own = Math.abs(Math.sin(i * 91.7) * 4375.85) % 1;
    const k = (t * (1.5 + own) + own * 7) % 1;
    const a = i * 2.399;
    const wide = 0.3 + 2.6 * k;
    const at: P3 = [from[0] + (to[0] - from[0]) * k + Math.cos(a) * wide, from[1] + (to[1] - from[1]) * k + Math.sin(a) * wide * 0.7, from[2] + (to[2] - from[2]) * k];
    if (at[1] < to[1] - 1.3) continue;
    quick.box(at, i % 5 ? [0.014, 0.014, 0.5 + own] : [0.09, 0.012, 0.13], i % 5 ? STONE : LINEN, (i % 5 ? 0.4 : 0.05) * much * Math.min(1, (1 - k) * 4), i % 5 ? [0, 0, 0] : [t * 9 + i, i, t * 7]);
  }
}
