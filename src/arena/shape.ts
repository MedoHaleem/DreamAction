import type { Block } from "./fight";
import type { Kind } from "./kinds";
import { slumpAt } from "./marionette-acts";
import { SHAPES } from "./shapes";

/** What a nightmare is doing, and where that puts the parts of it that a shot can meet. */

export interface Doing {
  /** The name of the act its model plays. */
  act: string;
  /** Seconds into that act, or null for a movement that goes round and round. */
  t: number | null;
}

/** Seconds of the kneel after which he only gets up again: that also serves after a slam. */
const GETS_UP = 1.6;

export function doingOf(block: Block, moving: boolean): Doing {
  const { kind, mood, slams, rests, t, struck } = block;
  if (kind === "marionette") {
    if (mood === "rise") return { act: "rise", t };
    if (mood === "stagger") return { act: "slump", t: slumpAt(block) };
    if (mood === "held") return { act: "slump", t: 1.5 };
    return block.attack ? { act: block.attack, t: block.at ?? 0 } : { act: moving ? "walk" : "idle", t: null };
  }
  switch (mood) {
    case "held": return { act: "idle", t: null };
    case "rise": case "flinch": case "stagger": return { act: mood, t };
    case "chase": return { act: moving ? { intruder: "glide", teeth: "scuttle", phone: "drift", pursuer: "walk", block: "" }[kind] : "idle", t: null };
    case "windup": return { act: kind === "pursuer" && slams ? "raise" : "windup", t };
    case "lunge":
      if (kind === "pursuer") return slams ? { act: "slam", t } : { act: "charge", t: null };
      return { act: { intruder: "slash", teeth: "leap", phone: "ring", block: "" }[kind], t };
    case "rest":
      if (kind === "teeth") return t < 0.3 ? { act: "bite", t } : { act: "rest", t: t - 0.3 };
      if (kind === "phone") return { act: "idle", t: null };
      if (kind !== "pursuer") return { act: "rest", t };
      if (rests > 2) return { act: "kneel", t };
      return slams && !struck ? { act: "kneel", t: t + GETS_UP } : { act: "idle", t: null };
  }
}

/** One moment: the weak spot's height and how far it stands ahead of the middle, the lowest and the highest point, and how far ahead its lower, middle and upper third stand. */
export type Row = readonly [weakUp: number, weakOut: number, low: number, high: number, lower: number, middle: number, upper: number];
export interface Shape {
  /** 0 for a movement that goes round and round: its one row is the mean of a round. */
  seconds: number;
  rows: readonly Row[];
}

/** The grey block stands still, with its weak spot in the middle of its head. */
const BLOCK: Row = [1.55, 0, 0.1, 1.3, 0, 0, 0];

export function shapeAt(kind: Kind, { act, t }: Doing): Row {
  if (kind === "block") return BLOCK;
  const shape = SHAPES[kind][act];
  if (!shape) return SHAPES[kind].idle!.rows[0]!;
  const at = shape.seconds > 0 ? Math.min(1, Math.max(0, (t ?? 0) / shape.seconds)) * (shape.rows.length - 1) : 0;
  const [from, k] = [shape.rows[Math.floor(at)]!, at % 1];
  const to = shape.rows[Math.ceil(at)]!;
  return from.map((v, i) => v + (to[i]! - v) * k) as unknown as Row;
}

/** What leans into its speed is measured at three of them: at full speed ahead under the act's own name, standing, and at half speed back. */
export function shapeGliding(kind: Kind, ahead: number): Row {
  const [full, still, back] = ["glide", "glide still", "glide back"].map((act) => shapeAt(kind, { act, t: null })) as [Row, Row, Row];
  const [to, k] = ahead >= 0 ? [full, Math.min(1, ahead)] : [back, Math.min(1, -ahead / 0.5)];
  return still.map((v, i) => v + (to[i]! - v) * k) as unknown as Row;
}
