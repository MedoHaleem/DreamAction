import { HUSH as T } from "../../../src/levels/meets/opera";
import { createStrokes } from "../../arena/midnight/scene-strokes";
import type { Mood } from "../mood";
import { blows, smooth, soft } from "./camera";
import type { Meet } from "./meet";
import { CUTS, shot, stare } from "./opera-cameras";
import { createPetals } from "./opera-petals";
import { paint } from "./opera-voice";

/** The footlights die for a single singer. Cold light comes back at the front of the wave. */
const DARK = { air: "#151033", below: "#291533", above: "#403462", moon: "#7965aa", haze: { clear: 4.8, each: 0.074, most: 0.84 } } satisfies Partial<Mood>;
const LILAC = { air: "#5c4086", below: "#713c60", above: "#a493dc", moon: "#ffe3ff", haze: { clear: 10, each: 0.033, most: 0.56 } } satisfies Partial<Mood>;
const FROST = { air: "#879ace", below: "#544676", above: "#abc9ff", moon: "#f6fcff", haze: { clear: 7, each: 0.08, most: 0.81 } } satisfies Partial<Mood>;
const FLASHES = [[T.opens, 0.55], [T.jewel, 0.15], [T.screams, 0.48], [T.hits, 0.32], [T.name, 0.19]] as const;

export const meet: Meet = {
  plan: {
    cuts: CUTS, shot, stare, score: "meet-scream",
    title: {
      word: "Silent Scream", from: T.name, color: "#fff6ff", shine: "#972775", line: "#ff9bce",
      flash: "radial-gradient(ellipse at 50% 43%, #ffffff 0 7%, #dbceff 26%, #bf72e299 63%, #0000)",
      waits: 0.044, takes: 0.46,
      // A silver hairline opens into the name, each letter trembling like a struck string.
      letter(k, i, count) {
        const side = i - (count - 1) / 2;
        const rest = (1 - k) ** 3;
        const shake = 0.24 * Math.sin(17 * k + side) * (1 - k) ** 2;
        return {
          opacity: smooth(0, 0.31, k),
          transform: `translate(${(-0.15 * side * rest).toFixed(3)}em, ${shake.toFixed(3)}em) scale(${(1 - 0.95 * rest).toFixed(3)}, ${(1 + rest + shake).toFixed(3)})`,
        };
      },
    },
    curtain: {
      squeeze: (t) => 0.35 * soft(T.breath, T.still, t) * (1 - smooth(T.screams, T.screams + 0.09, t)),
      black: (t) => 0.35 * smooth(T.opens - 0.22, T.opens, t) * (1 - smooth(T.opens, T.opens + 0.08, t)) + 0.17 * smooth(T.mouth, T.still, t) * (1 - smooth(T.screams, T.screams + 0.08, t)),
      flash: (t) => blows(t, FLASHES, 13),
    },
  },
  create(kit) {
    const air = createStrokes(kit.view);
    const petals = createPetals(kit);
    const here = { x: 0, y: 1.5, z: 338.5 };
    const there = { x: 0, y: 3, z: 349 };
    return {
      happen(event) {
        if (event.kind !== "own") return;
        switch (event.what) {
          case "meet-petal": kit.sound("mirror-bounce", here, 0.3, 0.75); break;
          case "meet-lift": kit.sound("sight-in", here, 0.44, 1.3); break;
          case "meet-whirl": kit.sound("boss-whirl", { x: -2, z: 344 }, 0.72, 1.16); break;
          case "meet-bloom": kit.sound("angel-land", there, 1.36, 0.82); break;
          case "meet-jewel": kit.sound("boss-strings", there, 1.18, 1.36); break;
          case "meet-pulse": kit.sound("clock-heart", here, 0.55, 0.77); break;
          case "meet-breath": kit.sound("sight-in", here, 0.51, 0.6); break;
          // Not a sound from the open mouth. Only at his ear do we hear the impact.
          case "meet-blow": kit.thump?.("boss-land", 0.72); break;
          case "meet-name": kit.sound("embrace-burst", there, 1.12, 0.74); break;
        }
      },
      show({ t, eye }) {
        if (t < T.opens) kit.mood?.(DARK, smooth(0, T.petal, t));
        else if (t < T.breath) kit.mood?.(LILAC, 0.77 * (1 - smooth(T.jewel, T.breath, t)));
        else if (t < T.screams) kit.mood?.(DARK, smooth(T.breath, T.still, t));
        else if (t < T.name) kit.mood?.(FROST, 1 - smooth(T.hits, T.name, t));
        else kit.mood?.(LILAC, 0.84 * (1 - soft(T.name + 0.35, T.ends, t)));
        air.strokes.clear();
        paint(air.strokes, t);
        air.show();
        petals.show(t, eye);
      },
      hide() {
        kit.mood?.(DARK, 0);
        air.strokes.clear();
        air.show();
        petals.hide();
      },
    };
  },
};
