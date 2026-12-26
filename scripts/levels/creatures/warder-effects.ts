import { FOES } from "../../../src/levels/foes";
import { WARDER, warder } from "../../../src/levels/foes/warder";
import { hex, PaintMesh, type Rgb, Skin, type Vec3 } from "../../../src/ui/campaign/town/mesh";
import { smooth } from "../../arena/creatures/rig";
import { flow } from "./motion";
import { cone, TURN, voiced } from "./terror-kit";
import { timing } from "./warder-acts";
import { chance, china, glass, hide, shadeOf } from "./warder-bones";

/** What the Night-Nurse is heard by, and the quicksilver that flies from her broken glass and rolls about the floor. */

/** A mirror by night: dark where it meets the floor, a band of sky, and the lamp on top. */
const SILVER: readonly Rgb[] = ["#141a28", "#2f3c52", "#52647a", "#94a9b6", "#f4f8f2"].map(hex);
/** A drop 1 m across, so that it can be drawn at any size; its lamp is a small light on its shoulder. */
function drop(): PaintMesh {
  const mesh = new PaintMesh();
  const rows = [[0.5, 0.02], [0.42, 0.27], [0.18, 0.47], [-0.14, 0.48], [-0.4, 0.3], [-0.5, 0.02]].map(([y, r]) => Array.from({ length: 9 }, (_, i): Vec3 => [Math.sin((i / 8) * TURN) * r!, y!, Math.cos((i / 8) * TURN) * r!]));
  hide(mesh, rows, (r, i) => shadeOf(SILVER, [0.6, 0.72, 0.42, 0.06, 0.3, 0.2][r]! + 0.34 * Math.max(0, Math.cos((i / 8) * TURN - 0.7)) ** 3), { skin: Skin.plaster });
  return mesh;
}
/** A puddle with arms, 1 m from its middle to its rim, thick at the edge as quicksilver is. */
function puddle(kind: number): PaintMesh {
  const mesh = new PaintMesh();
  const count = 22;
  const far = (i: number): number => { const a = (i / count) * TURN; return 0.78 + 0.13 * Math.sin(3 * a + kind * 2) + 0.09 * Math.sin(5 * a + kind); };
  const rows = [[0.018, 0.02], [0.02, 0.55], [0.034, 0.86], [0.022, 0.97], [0.001, 1]].map(([y, r]) => Array.from({ length: count + 1 }, (_, i): Vec3 => { const a = ((i % count) / count) * TURN; return [Math.sin(a) * r! * far(i % count), y!, Math.cos(a) * r! * far(i % count)]; }));
  hide(mesh, rows, (r, i) => shadeOf(SILVER, [0.34, 0.26 + 0.2 * Math.sin((i / count) * TURN * 3), 0.62, 0.2, 0][r]! + 0.34 * Math.max(0, Math.cos((i / count) * TURN - 0.7)) ** 4), { skin: Skin.plaster });
  return mesh;
}

/** The gleam that runs along behind the glass: a sickle 1 m from its middle, open to the right, thin at both ends. */
function gleam(): PaintMesh {
  const mesh = new PaintMesh();
  const [count, long] = [14, 0.95];
  const edge = (i: number, out: number): Vec3 => { const [a, wide] = [-long * (i / count), 0.045 * Math.sin(Math.PI * (1 - i / count) ** 1.6)]; return [Math.sin(a) * (1 + out * wide), -0.10 * a, Math.cos(a) * (1 + out * wide)]; };
  for (const up of [1, -1]) for (let i = 0; i < count; i++) for (const [out, to] of [[-1, 0], [0, 1]] as const) {
    const [a, b, c, d] = [edge(i, out), edge(i, to), edge(i + 1, to), edge(i + 1, out)];
    const look = { color: shadeOf(SILVER, 0.95 - 0.4 * (i / count)), skin: Skin.plaster, glow: 0.5 };
    mesh.quad(...(up > 0 ? ([a, b, c, d] as const) : ([d, c, b, a] as const)), look);
  }
  return mesh;
}

/** Which way the glass points at each second of the blow, from her right to her left. */
const sweeps = (t: number): number => flow([[0, -1.7], [0.05, -1.15], [WARDER.cuts, -0.05], [0.19, 0.85], [0.36, 1.25]], t);
const [LENGTH, FLYING, ROLLING] = [1.95, 18, 11] as const;

export const effects = voiced({
  who: "warder", timing,
  cues: {
    walk: [[0.02, "clock-tick", 0.55, 0.62], [0.32, "clock-tick", 0.5, 0.56], [0.62, "clock-tick", 0.52, 0.6]], idle: [[1.1, "clock-tick", 0.3, 0.5]],
    rise: [[0, "rise", 0.8, 0.9], [0.58, "boss-creak", 0.5, 1.6], [0.8, "teeth-chatter", 0.4, 0.7]],
    windup: [[0.1, "clock-tick", 0.95, 0.9], [0.2, "clock-tick", 1, 0.95], [0.3, "clock-tick", 1.1, 1], [0.36, "boss-creak", 0.7, 1.5]],
    cleave: [[0, "slash", 1, 0.85], [0.12, "mirror-bounce", 0.6, 1.4]], rest: [[0.64, "clock-tick", 0.6, 0.7], [0.78, "clock-tick", 0.6, 0.65]], broken: [[0.25, "teeth-chatter", 0.7, 1.4], [1.1, "teeth-chatter", 0.6, 1.3], [1.9, "clock-tick", 0.8, 0.6]],
  },
  breaks: [[0, "mirror-bounce", 1.1, 0.7], [0.0, "weak", 0.9, 0.8]],
  draws: ["warder-mercury"],
  warns: (quick, foe, done) => cone(quick, foe, warder.tune.reach + 0.5, 0.85, done),
  more: ({ quick, thing, burst, thump, shake, sound }) => {
    const [drops, light] = [thing(drop(), 160), thing(gleam(), 8)];
    const pools = [0, 1].map((kind) => thing(puddle(kind), 24));
    return {
      show({ w, clock }) {
        for (const one of [drops, light, ...pools]) one.clear();
        for (const foe of w.foes) {
          if (foe.who !== "warder") continue;
          const { act, t: at } = FOES.warder.doing(foe, w);
          if (at === null || (act !== "cleave" && act !== "rest")) continue;
          const t = act === "cleave" ? at : at + warder.tune.lunge;
          // The light runs along behind the glass.
          if (t > 0.08 && t < 0.21) light.at(foe.x, foe.y + 1.5 - 0.32 * smooth(0.09, 0.17, t), foe.z, foe.heading + sweeps(t) - 0.05, LENGTH);
          // It cracks as it comes round, and each drop flies on from where it was let go.
          for (let i = 0; i < FLYING; i++) {
            const go = 0.07 + (0.13 * i) / FLYING;
            const s = t - go;
            if (s < 0) continue;
            const [a, fast] = [foe.heading + sweeps(go), 0.6 + 2.2 * chance(i)];
            const [along, aside] = [LENGTH - 0.25 + fast * s, (1.2 + 2 * chance(i + 40)) * s];
            const high = 1.55 - 0.4 * smooth(0.08, 0.17, go) + (0.4 + 2.1 * chance(i + 20)) * s - 4.9 * s * s;
            if (high < 0.02) continue;
            drops.at(foe.x + Math.sin(a) * along + Math.cos(a) * aside, foe.y + high, foe.z + Math.cos(a) * along - Math.sin(a) * aside, a, 0.03 + 0.04 * chance(i + 60));
          }
        }
        for (const zone of w.zones) {
          if (zone.kind !== "warder-mercury") continue;
          const there = smooth(0, Math.max(0.05, zone.warn), zone.t) * smooth(zone.warn + zone.lasts, zone.warn + zone.lasts - 0.6, zone.t);
          const r = (zone.r ?? 0.8) * there;
          if (r < 0.02) continue;
          // Puddles as wide together as what makes him slip, and drops that will not lie still.
          [[0, 0, 0.62], [0.55, 0.6, 0.36], [0.6, 2.5, 0.32], [0.62, 4.4, 0.35], [0.72, 5.5, 0.2]].forEach(([far, a, wide], i) => pools[i % 2]!.at(zone.x + Math.sin(a! + zone.x) * far! * r, zone.y + 0.008 + i * 0.002, zone.z + Math.cos(a! + zone.x) * far! * r, a! * 3 + zone.z, wide! * r));
          for (let i = 0; i < ROLLING; i++) {
            const a = i * 2.4 + 0.35 * Math.sin(clock * (0.7 + (i % 3) * 0.2) + i);
            const far = r * Math.sqrt((i + 1.6) / (ROLLING + 1.2));
            drops.at(zone.x + Math.sin(a) * far, zone.y + 0.03, zone.z + Math.cos(a) * far, a, (0.06 + 0.06 * chance(i)) * there);
          }
          quick.hoop([zone.x, zone.y + 0.025, zone.z], r, 0.022, glass.color, 0.5, 40);
        }
        for (const one of [drops, light, ...pools]) one.show();
      },
      happen(event) {
        // Glass cuts the air and raises no dust: what the page shows for a heavy blow is not hers.
        if (event.kind === "attack" && event.blow && event.who === "warder") {
          thump?.("pursuer-slam", 0.45);
          sound("mirror-bounce", event, 0.8, 1.7);
          shake(0.7);
          return true;
        }
        // Porcelain cracks off her; the bright drops of the fever are thrown by what all of them share.
        if (event.kind === "own" && event.what === "warder breaks") burst([event.x, event.y + 0.2, event.z], 10, china.color, 2.6, 0.045, 7);
      },
    };
  },
});
