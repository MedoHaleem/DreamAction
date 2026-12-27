import "../../../src/levels/foes";
import type { V3 } from "../../../src/arena/banisher";
import { KITE, kite, type KiteOwn, knotOf, stanceNow } from "../../../src/levels/foes/kite";
import { ahead, clamp, floorAt, type Foe, headingTo, leadOn, smooth, type Spot, type World } from "../../../src/levels/world";
import { hex, PaintMesh, type Rgb, type Vec3 } from "../../../src/ui/campaign/town/mesh";
import { createActs, type Cues } from "../cues";
import type { Effects, Quick } from "../things";
import { C } from "./kite-shape";
import { knob, place, T, TURN, tube } from "./terror-kit";

/** Its string and its peg, which are half of it; the strip of street its hook will rake; and what one hears of paper in the wind. */

const CUES: Cues = {
  glide: [[0.1, "dodge", 0.32, 1.7], [0.8, "dodge", 0.22, 1.45]],
  idle: [[0.4, "dodge", 0.2, 1.6], [1.9, "boss-creak", 0.25, 2.2]],
  drift: [[0.2, "dodge", 0.28, 1.35], [1.3, "boss-creak", 0.25, 2]],
  rise: [[0.02, "boss-creak", 0.6, 1.9], [0.22, "slash", 0.7, 1.3], [0.6, "dodge", 0.5, 1.5]],
  windup: [[0.02, "boss-strings", 0.55, 1.9], [0.2, "teeth-chatter", 0.9, 1.5], [0.4, "windup", 1, 1.45], [0.62, "teeth-chatter", 0.7, 1.7]],
  swoop: [[0.02, "dodge", 1, 0.8], [0.26, "slash", 1.2, 0.85]],
  rest: [[0.12, "dodge", 0.45, 1.2], [0.5, "boss-creak", 0.4, 2]],
  flinch: [[0.01, "dodge", 0.5, 1.9]],
  stagger: [[0.01, "slash", 0.5, 1.6], [0.35, "dodge", 0.5, 1.4]],
  tumble: [[0.02, "slash", 0.6, 1.7], [0.3, "dodge", 0.55, 1.2], [0.55, "dodge", 0.5, 1]],
  mend: [[0.05, "slash", 0.6, 1.4], [0.2, "dodge", 0.7, 1.1]],
};
/** Acts whose sounds come round again: seconds of a round. */
const ROUNDS: Readonly<Record<string, number>> = { glide: 1.4, idle: 3, drift: 2.2 };

const [STRING, STRAINED, AMBER, EMBER]: readonly Rgb[] = [hex("#d9d2c4"), hex("#fff6e2"), T.amber.color, T.ember.color];
const PIECES = 18;

function pegMesh(alight: boolean): PaintMesh {
  const mesh = new PaintMesh();
  // Driven in at a slant against the pull, its head split by the hammer.
  const wood = { ...C.stick, color: hex("#8a6040") };
  tube(mesh, [[0.03, -0.05, 0], [0.012, 0.12, 0], [-0.012, 0.36, 0]], [0.036, 0.04, 0.046], (_, side) => (side % 2 ? wood : C.stickDark), 6);
  knob(mesh, [-0.014, 0.37, 0], [0.058, 0.018, 0.058], C.stick, 7);
  knob(mesh, [0.03, 0, 0], [0.13, 0.03, 0.12], { ...C.stain, color: hex("#4a4038") }, 7);
  const at: Vec3 = [0.002, KITE.peg.up, 0];
  knob(mesh, at, [0.088, 0.07, 0.088], alight ? { ...C.core, glow: 1.5 } : C.twine, 8);
  for (let i = 0; i < 4; i++) {
    const own = place(at, [0.25 * Math.sin(i * 2), 0, 0.3 * Math.cos(i * 2.6)]);
    mesh.wire(Array.from({ length: 9 }, (_, n): Vec3 => own(Math.cos((n / 8) * TURN) * 0.09, (i - 1.5) * 0.03, Math.sin((n / 8) * TURN) * 0.09)), 0.0085, alight ? { ...C.cord, glow: 0.8 } : C.twine, 4);
  }
  return mesh;
}

interface Seen {
  knot: Spot;
  peg: Spot;
  line: V3[];
  cut: boolean;
  /** What hangs from it once it is cut: where each piece is, and where it was. */
  end: { at: V3; was: V3 }[];
}
/** A string that nobody holds any more: it falls and lies there. */
interface Fallen { line: V3[]; since: number; floor: number[]; peg: Spot }

export const effects: Effects = ({ thing, quick, burst, sound }) => {
  const acts = createActs(sound, CUES);
  const [peg, stump] = [thing(pegMesh(true), 10), thing(pegMesh(false), 10)];
  const seen = new Map<number, Seen>();
  let fallen: Fallen[] = [];

  const thickAt = (p: V3, eye: V3): number => Math.max(0.017, Math.hypot(p[0] - eye[0], p[1] - eye[1], p[2] - eye[2]) * 0.0024);
  /** From the peg to the knot: slack it hangs through, and lies on the floor where it would hang lower; as it attacks it is drawn tight and hums. */
  const lineOf = ({ peg: from, string }: KiteOwn, knot: Spot, tight: number, clock: number, id: number): V3[] => {
    const a: V3 = [from.x, from.y + KITE.peg.up + 0.03, from.z];
    const far = Math.hypot(knot.x - a[0], knot.y - a[1], knot.z - a[2]);
    const slack = clamp(1 - far / string, 0, 1);
    const sag = (0.16 + 1.7 * slack) * (1 - 0.9 * tight);
    const [sx, sz] = [(knot.z - a[2]) / (far || 1), -(knot.x - a[0]) / (far || 1)];
    return Array.from({ length: PIECES + 1 }, (_, i): V3 => {
      const k = i / PIECES;
      const belly = 4 * k * (1 - k);
      const waves = belly * (0.1 * (1 - tight) * Math.sin(clock * 2.3 + id + k * 5) + 0.035 * tight * Math.sin(clock * 90 + k * 22));
      const [x, z] = [a[0] + (knot.x - a[0]) * k + sx * waves, a[2] + (knot.z - a[2]) * k + sz * waves];
      return [x, Math.max(from.y + 0.03, a[1] + (knot.y - a[1]) * k - sag * belly), z];
    });
  };
  const drawLine = (line: readonly V3[], eye: V3, color: Rgb, glow: number, wide = 1): void => {
    for (let i = 0; i + 1 < line.length; i++) quick.beam(line[i]!, line[i + 1]!, thickAt(line[i]!, eye) * wide, color, glow);
  };
  /** A glint that runs down the string, again and again: the eye goes after it, and finds the peg. */
  const glint = (line: readonly V3[], eye: V3, clock: number, id: number): void => {
    const at = (1 - (((clock + id * 0.7) % 1.9) / 1.3)) * PIECES;
    const i = Math.floor(at);
    if (i < 0 || i >= PIECES) return;
    const [a, b, k] = [line[i]!, line[i + 1]!, at - i];
    const p = [0, 1, 2].map((n) => a[n]! + (b[n]! - a[n]!) * k) as unknown as V3;
    quick.beam(p, b, thickAt(p, eye) * 1.5, AMBER, 1.5);
  };
  /** The strip that its hook will rake: along its way, through the place where he will be. */
  const strip = (draw: Quick, w: World, foe: Foe<KiteOwn>, hero: Spot): void => {
    const t = foe.mood === "windup" ? foe.t : foe.t + kite.tune.windup;
    const [from, until] = [0.3, kite.tune.windup + KITE.hits / (foe.own.cut ? KITE.slower : 1)];
    if (t < from || t > until + 0.05) return;
    const done = clamp((t - from) / (until - from), 0, 1);
    const to = foe.own.aim ?? (foe.t > 0.55 ? leadOn(w, until - t, KITE.leads) : hero);
    const place_ = { x: to.x, y: floorAt(w, { x: to.x, y: hero.y + 0.1, z: to.z }) + 0.04, z: to.z, heading: foe.mood === "lunge" ? foe.heading : headingTo(foe, to) };
    const at = (forth: number, left: number): V3 => {
      const { x, y, z } = ahead(place_, forth, left);
      return [x, y, z];
    };
    const [half, back, on] = [0.5, -1.35, 1.15];
    const wide = foe.own.aim ? 0.055 : 0.03;
    for (const s of [-1, 1]) draw.beam(at(back, s * half), at(on, s * half * 0.8), wide, EMBER, 0.8 + done);
    // It fills the way the hook comes.
    const now = back + (on - back) * done;
    draw.beam(at(now, -half), at(now, half), 0.07, EMBER, 0.8 + done);
    for (const s of [-1, 1]) draw.beam(at(on, s * half * 0.8), at(on + 0.42, 0), wide, EMBER, 0.8 + done);
  };

  return {
    show({ w, k, dream, dt, hero, eye }) {
      const mine = w.foes.filter(({ who }) => who === "kite") as Foe<KiteOwn>[];
      peg.clear();
      stump.clear();
      const falls = (one: Seen): void => {
        fallen.push({ line: one.line.map((p) => [...p] as unknown as V3), since: dream, floor: one.line.map(([x, y, z]) => floorAt(w, { x, y, z }, 0.2) + 0.02), peg: one.peg });
        if (fallen.length > 6) fallen.shift();
      };
      acts.keep(mine, (id) => {
        const last = seen.get(id);
        if (last && !last.cut) falls(last);
        seen.delete(id);
      });
      for (const foe of mine) {
        const { act, t } = kite.doing(foe, w);
        const { passes } = acts.hear(foe, act, t, dt, ROUNDS[act] ? { round: ROUNDS[act]! } : {});
        const drawn: Foe<KiteOwn> = { ...foe, x: foe.was.x + (foe.x - foe.was.x) * k, y: foe.was.y + (foe.y - foe.was.y) * k, z: foe.was.z + (foe.z - foe.was.z) * k };
        const knot = knotOf(drawn, stanceNow(drawn, w));
        const { own } = foe;
        const last = seen.get(foe.id);
        const one: Seen = last ?? { knot, peg: own.peg, line: [], cut: own.cut, end: [] };
        seen.set(foe.id, one);
        if (!own.cut) {
          const tight = act === "windup" ? smooth(0.15, 0.45, t!) : act === "swoop" ? 1 - smooth(0.2, 0.7, t!) : own.strains ? 0.9 : 0;
          const there = foe.mood === "rise" ? smooth(0, 0.3, foe.t) : 1;
          one.line = lineOf(own, knot, tight, dream, foe.id);
          if (there > 0.05) drawLine(one.line, eye, tight > 0.5 ? STRAINED : STRING, 0.42 + 0.35 * tight, there);
          if (foe.mood !== "rise" && act !== "swoop") glint(one.line, eye, dream, foe.id);
          const turn = headingTo(own.peg, knot) + Math.PI / 2;
          // A peg that one shot has loosened wobbles at every tug.
          const loose = own.holds < KITE.peg.holds ? 0.12 * Math.sin(dream * 21) : 0;
          peg.at(own.peg.x, own.peg.y, own.peg.z, turn + loose);
          quick.hoop([own.peg.x, own.peg.y + 0.035, own.peg.z], 0.3 + 0.05 * Math.sin(dream * 4), 0.035, AMBER, 1.1, 14);
        } else {
          if (!one.cut) {
            falls(one);
            // What is left on its knot hangs where the string has been.
            one.end = one.line.slice(-9).reverse().map((at) => ({ at: [...at] as unknown as V3, was: [...at] as unknown as V3 }));
          }
          const step = Math.min(dt, 0.04);
          one.end.forEach((piece, i) => {
            if (i === 0) return void (piece.at = piece.was = [knot.x, knot.y, knot.z]);
            const [x, y, z] = piece.at;
            piece.at = [x + (x - piece.was[0]) * 0.96, y + (y - piece.was[1]) * 0.96 - 7 * step * step, z + (z - piece.was[2]) * 0.96];
            piece.was = [x, y, z];
            const over = one.end[i - 1]!.at;
            const far = Math.hypot(piece.at[0] - over[0], piece.at[1] - over[1], piece.at[2] - over[2]) || 1;
            const pull = Math.min(1, 0.2 / far);
            piece.at = [over[0] + (piece.at[0] - over[0]) * pull, Math.max(foe.own.lands.y + 0.02, over[1] + (piece.at[1] - over[1]) * pull), over[2] + (piece.at[2] - over[2]) * pull];
          });
          drawLine(one.end.map(({ at }) => at), eye, STRING, 0.35);
        }
        one.cut = own.cut;
        one.knot = knot;
        if (act === "windup" || act === "swoop") strip(quick, w, foe, hero);
        if (act === "tumble" && [0.12, 0.34, 0.56].some((at) => passes(at))) burst([knot.x, knot.y, knot.z], 2, C.paper.color, 1.4, 0.07, 1.5);
      }
      for (const one of fallen) {
        const t = dream - one.since;
        const left = 1 - smooth(2.2, 3, t);
        // Its upper end comes down last, and none of it straight.
        const lies = one.line.map(([x, y, z], i): V3 => [x, Math.max(one.floor[i]!, y - 4.5 * Math.max(0, t - 0.012 * i) ** 2), z]);
        drawLine(lies, eye, STRING, 0.3, left);
        if (left > 0.05) stump.at(one.peg.x, one.peg.y - 0.3 * (1 - left), one.peg.z, 0.7);
      }
      fallen = fallen.filter(({ since }) => dream - since < 3);
      peg.show();
      stump.show();
    },
    happen(event) {
      if (event.kind === "rise" || event.kind === "windup" || event.kind === "lunge") return event.who === "kite";
      if (event.kind === "fall" && event.who === "kite") {
        if (event.by === "embrace" || event.by === "away") return false;
        const at: V3 = [event.x, event.y + 0.75, event.z];
        burst(at, 16, C.paper.color, 2.8, 0.1, 2.4);
        burst(at, 7, C.stick.color, 3.2, 0.06, 7);
        burst([at[0], at[1] - 0.9, at[2]], 8, C.teal.color, 2.2, 0.07, 5);
        sound("slash", event, 0.9, 1.25);
        sound("boss-snap", event, 0.8, 1.7);
        return false;
      }
      if (event.kind !== "own" || !event.what.startsWith("kite-")) return false;
      const at: V3 = [event.x, event.y, event.z];
      switch (event.what) {
        case "kite-cut":
          burst(at, 10, AMBER, 3.6, 0.05, 5);
          burst(at, 8, C.stick.color, 3, 0.06, 7);
          sound("boss-snap", event, 1.2, 1.4);
          sound("boss-strings", event, 1, 1.5);
          return true;
        case "kite-loosens":
          burst(at, 5, C.stick.color, 2.4, 0.045, 7);
          sound("boss-creak", event, 0.9, 1.5);
          return true;
        case "kite-torn":
          burst(at, 9, AMBER, 3.6, 0.05, 4);
          burst(at, 6, C.paper.color, 2.4, 0.09, 2);
          sound("boss-snap", event, 0.9, 1.9);
          return true;
        case "kite-lands":
          burst([at[0], at[1] + 0.06, at[2]], 7, C.paperShade.color, 1.8, 0.05, 4);
          sound("step", event, 0.9, 1.4);
          sound("boss-creak", event, 0.6, 1.8);
          return true;
        case "kite-hooks":
          sound("hit", event, 1.2, 1.1);
          sound("boss-snare", event, 0.6, 1.5);
          return true;
        case "kite-bumps":
          burst([at[0], at[1] + 0.7, at[2]], 6, C.paper.color, 2, 0.08, 3);
          sound("step", event, 1, 1.2);
          return true;
        default: return false;
      }
    },
  };
};
