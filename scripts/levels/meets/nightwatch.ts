import { WATCH, WATCH_BOSS } from "../../../src/levels/meets/nightwatch";
import type { Mood } from "../mood";
import type { SanctumRuntime } from "../places/nightwatch-arena";
import { SANCTUM } from "../places/nightwatch-arena-kit";
import { blows, smooth, soft } from "./camera";
import { stareOf } from "./hero";
import type { Meet } from "./meet";
import { byWatch, WATCH_CUTS, watchShot } from "./nightwatch-cameras";
import type { NightwatchCutsceneVfx } from "./nightwatch-vfx";
import { createFilm } from "./shuttered-fog";
import type { TitleLook } from "./title";

/**
 * DreamAction `Meet` definition for Stage 3 of Level 9's final boss ("The Night Watch").
 * Coordinates 7 camera cuts, Banisher acting (`stareOf`), 2.39:1 letterbox bars, flashes/blacks,
 * Cinzel title card `"THE NIGHT WATCH"`, mood shifts, skywell shutter blasts, water ember pulses, and `three.quarks` VFX.
 */

/** Sealed shaft before the skywell storm shutters blow open: claustrophobic, near-black indigo. */
const SEALED: Partial<Omit<Mood, "sky">> = {
  air: "#02050c",
  below: "#04070e",
  above: "#0a1120",
  moon: "#22304a",
  haze: { clear: 4.5, each: 0.055, most: 0.90 },
};

/** Moonlit flooded sanctum once the shutters shatter open, tinting warmer-rust when the Watch-Lantern ignites & roars! */
const WATCH_RUST: Partial<Omit<Mood, "sky">> = {
  air: "#1b0d0d",
  below: "#140b0c",
  above: "#281e2a",
  moon: "#b89c8a",
  haze: { clear: 8.5, each: 0.032, most: 0.84 },
};

/** Letters rising out of sleepless twilight with faint trembling distortion before locking razor-sharp. */
const letter: NonNullable<TitleLook["letter"]> = (k, i, _count, t) => {
  const jitter = Math.sin(i * 14.3 + Math.floor(t * 12) * 3.7);
  const settles = Math.exp(-Math.max(0, t) * 1.9);
  return {
    opacity: smooth(0, 0.78, k) * (jitter > 0.85 ? 0.4 + 0.6 * (1 - settles) : 1),
    transform: `translate(${(0.04 * jitter * settles).toFixed(3)}em, ${(0.14 * (1 - k)).toFixed(3)}em) scale(${(1 + 0.08 * (1 - k)).toFixed(3)}, ${(1 + 0.18 * (1 - k) + 0.04 * jitter * settles).toFixed(3)})`,
    filter: k < 1 ? `blur(${(4.5 * (1 - k)).toFixed(1)}px)` : "",
  };
};

export interface NightwatchMeetDeps {
  runtime?: SanctumRuntime;
  vfx?: NightwatchCutsceneVfx;
}

export function createNightwatchMeet(deps: NightwatchMeetDeps = {}): Meet {
  return {
    plan: {
      cuts: WATCH_CUTS,
      shot: watchShot,
      score: "meet-nightwatch",
      title: {
        word: "The Night Watch",
        from: WATCH.name,
        top: 23,
        color: "#fbf2dc",
        shine: "#9e240e",
        line: "#d45c2a",
        flash: "radial-gradient(ellipse at 50% 42%, #ffedc4 0 5%, #c9581a99 32%, #0000 72%)",
        waits: 0.026,
        order: "left",
        takes: 0.36,
        letter,
      },
      curtain: {
        // Subtle cinematic letterbox tightening during the breathless Watch-Lantern gaze and before the roar
        squeeze: (t) =>
          0.26 * soft(WATCH.gasp, WATCH.ignite, t) * (1 - smooth(WATCH.ignite, WATCH.ignite + 0.10, t)) +
          0.18 * soft(WATCH.hoist + 1.2, WATCH.roar, t) * (1 - smooth(WATCH.roar, WATCH.roar + 0.10, t)),
        // Brief visceral black-outs on the first shatter beat, pre-ignite hush, and cut impact
        black: (t) =>
          0.42 * blows(t, WATCH.shatter.map((at) => [at, 0.55] as const), 10) +
          0.55 * smooth(WATCH.hush - 0.03, WATCH.hush + 0.05, t) * (1 - smooth(WATCH.ignite - 0.04, WATCH.ignite + 0.02, t)) +
          0.35 * blows(t, [[WATCH.stages, 0.85], [WATCH.hoist, 0.75]], 8),
        // Blinding golden-amber flash on Watch-Lantern ignition + fiery crimson flash on the bellows roar!
        flash: (t) =>
          0.58 * blows(t, [[WATCH.ignite, 1.0]], 5.5) +
          0.52 * blows(t, [[WATCH.roar, 1.0]], 5.0),
      },
      stare: (t, at, clock) =>
        stareOf(t, at, clock, { stages: WATCH.stages, ends: WATCH.ends }, {
          looks:
            t < WATCH.still - 0.2
              ? [0, 11.2, WATCH_BOSS.z]
              : byWatch(0.4, 0, t < WATCH.hoist ? 1.55 : 1.55 + 2.0 * soft(WATCH.hitches[0], WATCH.roar, t)),
          // Banisher braces his hat during the monstrous roar (11.45..12.60 s), then lowers cleanly into a steady ready stance for the 13.45 s wide!
          hat: soft(WATCH.roar - 0.06, WATCH.roar + 0.16, t) * (1 - soft(WATCH.name - 0.45, WATCH.name - 0.05, t)),
          wind:
            0.14 +
            blows(t, WATCH.shatter.map((one) => [one, 0.45] as const), 3.2) +
            1.40 * smooth(WATCH.roar, WATCH.roar + 0.14, t) * (1 - smooth(WATCH.calms - 0.15, WATCH.calms + 0.75, t)),
          blows: Math.PI,
          bow: 0.17 * smooth(WATCH.roar, WATCH.roar + 0.20, t) * (1 - soft(WATCH.calms, WATCH.calms + 0.65, t)),
          shies: WATCH.roar,
        }),
    },
    create(kit) {
      const film = createFilm(kit.root, kit.view.canvas);
      const fired = new Set<string>();
      const once = (key: string, cond: boolean, fn: () => void): void => {
        if (cond && !fired.has(key)) {
          fired.add(key);
          fn();
        }
      };

      return {
        happen(event) {
          if (event.kind !== "own") return;
          if (event.what.startsWith("meet-shatter")) kit.shake(0.35);
          if (event.what === "meet-ignite") kit.shake(0.55);
          if (event.what === "meet-roar") kit.shake(0.95);
        },
        show({ t }) {
          if (t < 0.05) fired.clear();
          const { runtime, vfx } = deps;

          // 1. Animated skywell storm shutters blowing wide open across Shots 1-2
          runtime?.shutters.show(t, WATCH.shatter);

          // 2. Dynamic noir mood curve: pitch-dark sealed well -> floods with moonlight as shutters burst -> rust-ember roar!
          const sealedAmt = (1 - smooth(WATCH.shatter[0], WATCH.shatter[2] + 0.35, t)) * smooth(0.0, 0.35, t);
          const rustAmt =
            (0.45 * smooth(WATCH.ignite, WATCH.ignite + 0.45, t) + 0.55 * smooth(WATCH.roar - 0.05, WATCH.roar + 0.25, t)) *
            (1 - soft(WATCH.ends - 1.5, WATCH.ends, t));
          if (sealedAmt > 0.01) kit.mood?.(SEALED, sealedAmt);
          else if (rustAmt > 0.01) kit.mood?.(WATCH_RUST, rustAmt * 0.78);
          else kit.mood?.(WATCH_RUST, 0);

          // 3. Mirror-water crimson ember rings intensify richly across stir, ignite, puppet hoist (9.55-10.75s!), and roar!
          const emberPulse =
            0.70 +
            0.40 * smooth(WATCH.still, WATCH.gasp, t) +
            0.65 * smooth(WATCH.ignite - 0.04, WATCH.ignite + 0.22, t) +
            0.65 * smooth(WATCH.snap, WATCH.hitches[0] + 0.15, t) +
            0.75 * smooth(WATCH.roar - 0.04, WATCH.roar + 0.16, t) * (1 - soft(WATCH.calms, WATCH.ends, t));
          const shockWave = t >= WATCH.roar && t < WATCH.roar + 1.45 ? (t - WATCH.roar) / 1.45 : 0;
          runtime?.water.show(t, emberPulse, shockWave);
          runtime?.mist.show(t, 0.45 + 0.22 * smooth(WATCH.shatter[1], WATCH.still + 0.5, t));

          // 4. `three.quarks` cinematic VFX cue bursts (100% synced to WATCH cues!)
          if (vfx) {
            vfx.setAmbient(t >= WATCH.shatter[0] && t < WATCH.ends - 0.2);
            once("shatter-0", t >= WATCH.shatter[0], () => vfx.shatterBurst([-5.5, SANCTUM.roofY - 0.6, 2.5]));
            once("shatter-1", t >= WATCH.shatter[1], () => vfx.shatterBurst([5.8, SANCTUM.roofY - 0.6, 5.2]));
            once("shatter-2", t >= WATCH.shatter[2], () => vfx.shatterBurst([0.0, SANCTUM.roofY - 0.4, 9.2]));
            once("ignite", t >= WATCH.ignite, () => vfx.lanternIgnite([WATCH_BOSS.x, 1.95, WATCH_BOSS.z - 0.45]));
            once("hitch-0", t >= WATCH.hitches[0], () => vfx.shutterFlare([WATCH_BOSS.x + 1.75, 2.55, WATCH_BOSS.z + 0.2]));
            once("hitch-1", t >= WATCH.hitches[1], () => vfx.shutterFlare([WATCH_BOSS.x - 1.75, 3.05, WATCH_BOSS.z + 0.2]));
            once("hitch-2", t >= WATCH.hitches[2], () => {
              vfx.shutterFlare([WATCH_BOSS.x + 1.95, 3.45, WATCH_BOSS.z + 0.1]);
              vfx.shutterFlare([WATCH_BOSS.x - 1.95, 3.45, WATCH_BOSS.z + 0.1]);
            });
            once("roar", t >= WATCH.roar, () =>
              vfx.roarGale([WATCH_BOSS.x, 3.15, WATCH_BOSS.z - 0.5], [SANCTUM.hero.x, 1.45, SANCTUM.hero.z - 2.0]),
            );
          }

          // 5. Film grain & dark theatrical vignette (capped at 0.48 so pure crimson eyes & water rings stay richly saturated!)
          film.show(t, 0.48 * smooth(0, 1.2, t) * (1 - soft(WATCH.ends - 1.4, WATCH.ends, t)));
        },
        hide() {
          fired.clear();
          kit.mood?.(WATCH_RUST, 0);
          deps.runtime?.shutters.openAll();
          deps.vfx?.clear();
          film.hide();
        },
      };
    },
  };
}

/** Default standalone Meet export (used by tests & level wiring). */
export const meet: Meet = createNightwatchMeet();
