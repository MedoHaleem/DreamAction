import { UNCOUPLED as T } from "../../../src/levels/meets/train";
import { hex } from "../../../src/ui/campaign/town/mesh";
import { mix, smooth } from "./camera";
import type { Meet } from "./meet";
import { SECOND_CUTS, secondShot, secondStare } from "./train-second-cameras";
import { createSecondVfx } from "./train-second-vfx";
import type { Curtain, TitleLook } from "./title";

/** Second-stage cutscene ("The Uncoupled Engine"). Story seconds live in `UNCOUPLED` (`src/levels/meets/train.ts`). */

const [AMBER, EMBER, STEAM, SPARK] = [hex("#ffb02e"), hex("#ff4a22"), hex("#c6d3e6"), hex("#ffd08a")];

const SECOND_TITLE: TitleLook = {
  word: "THE UNCOUPLED ENGINE",
  from: T.names,
  color: "#efe2d2",
  shine: "#ff6a22",
  line: "#ffb02e",
  waits: 0,
  takes: 1.0,
  flash: "radial-gradient(circle at 50% 54%, #fffdf4 0 38%, #ffe49c 62%, #ff9a38 88%)",
  letter(k, i, count, t) {
    const out = Math.abs(i - (count - 1) / 2) / Math.max(1, count);
    const heat = 1 - smooth(0.14 + 0.24 * (0.5 - out), 1.0, t);
    const white = smooth(0.55, 1, heat);
    const red = Math.sin(Math.PI * Math.min(1, heat * 1.08)) ** 0.8;
    const slams = smooth(0, 0.065, t);
    const ring = Math.exp(-t * 10) * Math.sin(t * 88 + i * 1.8) * 0.045;
    return {
      opacity: k <= 0 ? 0 : smooth(0, 0.03, t),
      transform: `translateY(${ring.toFixed(3)}em) scale(${mix(1.85, 1, slams).toFixed(3)})`,
      filter:
        heat > 0.01
          ? `sepia(${red.toFixed(2)}) saturate(${(1 + 3.8 * red).toFixed(2)}) hue-rotate(${(-18 * red).toFixed(1)}deg) brightness(${(1 + 0.5 * white).toFixed(2)}) drop-shadow(0 0 ${(18 * heat).toFixed(1)}px #ff8424)`
          : "",
    };
  },
};

const SECOND_CURTAIN: Curtain = {
  squeeze: (t) =>
    0.42 * smooth(T.split, T.bursts - 0.05, t) * (t < T.bursts ? 1 : 0) +
    0.34 * smooth(T.core, T.ignite, t) * (1 - smooth(T.wheels - 0.04, T.wheels, t)) -
    0.26 * (t < T.bursts ? 0 : Math.exp(-(t - T.bursts) * 5.5)) -
    0.24 * (t < T.blasts ? 0 : Math.exp(-(t - T.blasts) * 5.0)),
  flash: (t) =>
    (t < T.bursts ? 0 : 0.92 * Math.exp(-Math.max(0, t - T.bursts - 0.02) * 55)) +
    (t < T.ignite ? 0 : 0.26 * Math.exp(-(t - T.ignite) * 18)) +
    (t < T.blasts ? 0 : 0.45 * Math.exp(-(t - T.blasts) * 24)) +
    (t < T.names ? 0 : 0.28 * Math.exp(-(t - T.names) * 12)),
};

export const secondMeet: Meet = {
  plan: {
    cuts: SECOND_CUTS,
    shot: secondShot,
    stare: secondStare,
    title: SECOND_TITLE,
    curtain: SECOND_CURTAIN,
    score: "meet-stoker-second",
  },
  create(kit) {
    const vfx = createSecondVfx(kit);
    return {
      happen(event) {
        if (event.kind !== "own") return;
        const bossZ = 274.5;
        switch (event.what) {
          case "meet-tremor":
            kit.shake(0.5);
            kit.burst([0, 2.2, bossZ - 0.4], 14, EMBER, 4.5, 0.08);
            break;
          case "meet-bursts":
            kit.shake(1.7);
            kit.burst([0, 2.6, bossZ - 0.3], 36, AMBER, 8.5, 0.11);
            kit.burst([0, 2.8, bossZ - 0.3], 24, EMBER, 9.5, 0.13);
            break;
          case "meet-locks":
            kit.shake(0.95);
            for (const s of [-1, 1]) kit.burst([s * 1.15, 3.65, bossZ + 0.35], 16, STEAM, 5.5, 0.14);
            break;
          case "meet-orbs":
            for (const s of [-1, 1]) kit.burst([s * 0.46, 3.33, bossZ - 0.22], 12, AMBER, 3.6, 0.06);
            break;
          case "meet-ignite":
            kit.shake(0.6);
            kit.burst([0, 2.68, bossZ - 0.25], 22, SPARK, 6.2, 0.08);
            break;
          case "meet-slams":
            kit.shake(1.5);
            for (const s of [-1, 1]) kit.burst([s * 0.45, 0.15, bossZ], 18, SPARK, 5.8, 0.10);
            break;
          case "meet-halberd":
            kit.burst([-1.45, 3.4, bossZ - 0.15], 16, EMBER, 5.2, 0.08);
            break;
          case "meet-flail":
            kit.shake(0.65);
            kit.burst([1.05, 0.45, bossZ - 0.1], 14, EMBER, 4.8, 0.09);
            break;
          case "meet-blasts":
            kit.shake(1.65);
            kit.burst([0, 2.7, bossZ - 0.35], 34, AMBER, 9.0, 0.12);
            kit.burst([0, 3.9, bossZ + 0.2], 24, STEAM, 7.5, 0.15);
            break;
        }
      },
      show({ t, clock }) {
        vfx.show(t, clock);
      },
      hide() {
        vfx.hide();
      },
    };
  },
};
