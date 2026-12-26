import { EARHORN, earhorn } from "../../../src/levels/foes/earhorn";
import { flow } from "./motion";

/**
 * What the Eavesdropper wants at every second, as keys of [second, value] for each thing it can do with itself; by eye. All parts read
 * the same keys, each a moment later than what carries it. Warning, playing and resting are one second hand, so nothing jumps between them.
 */
type Keys = readonly (readonly [number, number])[];
export interface Wants {
  /** Where its hips go, in metres, and how it is bent: bows forward, wrings to its left, lists with its left side up. */
  x: number; y: number; z: number; bow: number; wring: number; list: number;
  /** Where the horn looks, whatever its back does: down, to its left, cocked like the head of a dog. */
  nod: number; look: number; cock: number;
  /** How far the horn swells, and is thrust forward. */
  swell: number; poke: number;
  /** The left hand: 0 hangs, 1 is laid behind the horn as behind an ear; or it clutches the rim, or lies on the other one on the cane. */
  cup: number; clutch: number; lean: number;
  /** How far its fingers are spread out of their curl, and how it trembles. */
  open: number; shake: number;
  /** Turns of the wax cylinder. */
  spin: number;
}
const { windup, lunge } = earhorn.tune;
const [ONE, TWO] = EARHORN.plays.map((at) => windup + at) as [number, number];
/** The cane strikes the floor at these seconds of the warning: a conductor asks for silence. */
export const TAPS = [0.1, 0.32] as const;

const SONG: Partial<Record<keyof Wants, Keys>> = {
  y: [[0, 0], [0.4, -0.085], [0.5, -0.08], [0.76, 0.03], [0.92, 0.025], [ONE, -0.055], [ONE + 0.09, -0.03], [TWO, -0.07], [TWO + 0.2, -0.05], [1.95, -0.06], [2.5, -0.015], [2.97, 0]],
  z: [[0, 0], [0.38, -0.04], [0.5, -0.05], [0.76, -0.14], [0.92, -0.15], [ONE, 0.04], [ONE + 0.09, 0], [TWO, 0.055], [TWO + 0.22, 0.01], [2.0, -0.02], [2.97, 0]],
  x: [[0, 0], [0.4, 0.02], [0.76, -0.03], [0.92, -0.03], [1.5, 0.01], [2.2, -0.02], [2.97, 0]],
  bow: [[0, 0], [0.4, 0.22], [0.5, 0.23], [0.77, -0.25], [0.92, -0.27], [ONE, 0.06], [ONE + 0.09, -0.02], [TWO, 0.1], [TWO + 0.2, 0.04], [1.95, 0.24], [2.35, 0.16], [2.97, 0]],
  wring: [[0, 0], [0.4, -0.12], [0.52, -0.12], [0.78, 0.16], [0.92, 0.17], [ONE, -0.1], [TWO, -0.13], [1.7, 0.03], [2.97, 0]],
  list: [[0, 0], [0.4, 0.05], [0.76, -0.05], [0.92, -0.05], [1.3, 0], [1.9, 0.05], [2.97, 0]],
  // It rests looking up; to play it tips its mouth down to him, all of it.
  nod: [[0, 0], [0.4, 0.62], [0.5, 0.6], [0.77, 0.2], [0.92, 0.27], [ONE, 0.42], [ONE + 0.07, 0.2], [TWO, 0.42], [TWO + 0.08, 0.2], [1.52, 0.24], [1.95, 0.62], [2.15, 0.54], [2.35, 0.56], [2.97, 0]],
  cock: [[0, 0], [0.32, 0.34], [0.5, 0.3], [0.74, -0.06], [0.92, 0], [1.6, 0], [2.0, -0.26], [2.4, 0.12], [2.97, 0]],
  swell: [[0, 0], [0.45, -0.07], [0.78, 0.13], [0.92, 0.12], [ONE, 0.3], [ONE + 0.1, 0.08], [TWO, 0.3], [TWO + 0.14, 0.04], [1.7, -0.03], [2.2, -0.06], [2.97, 0]],
  poke: [[0, 0], [0.45, -0.04], [0.8, 0.03], [0.92, -0.01], [ONE, 0.1], [ONE + 0.08, -0.03], [TWO, 0.1], [TWO + 0.09, -0.03], [1.6, 0], [2.1, -0.03], [2.97, 0]],
  cup: [[0, 0], [0.34, 0], [0.8, 1], [0.92, 1], [ONE, 0.93], [TWO + 0.14, 1], [1.5, 0.92], [2.1, 0]],
  open: [[0, 0], [0.4, -0.5], [0.72, 1], [1.5, 0.9], [2.2, -0.3], [2.97, 0]],
  shake: [[0, 0], [0.55, 0], [0.8, 0.5], [0.92, 0.7], [ONE, 0], [1.6, 0], [1.85, 1], [2.35, 0.8], [2.6, 0]],
  spin: [[0, 0], [0.25, 0], [0.92, 1.8], [windup + lunge, 4.2], [1.62, 4.35], [2.2, 2.2], [2.75, 0]],
};
const ALONE: Readonly<Record<string, Partial<Record<keyof Wants, Keys>>>> = {
  flinch: { bow: [[0, 0], [0.07, -0.16], [0.2, 0]], nod: [[0, 0], [0.06, -0.3], [0.2, 0]], look: [[0, 0], [0.07, 0.24], [0.2, 0]], z: [[0, 0], [0.08, -0.05], [0.2, 0]], y: [[0, 0], [0.1, -0.03], [0.2, 0]], open: [[0, 0], [0.06, 1], [0.2, 0]], swell: [[0, 0], [0.06, -0.06], [0.2, 0]] },
  stagger: {
    z: [[0, 0], [0.16, -0.17], [0.34, -0.15], [0.8, 0]], y: [[0, 0], [0.18, -0.07], [0.42, -0.1], [0.8, 0]], x: [[0, 0], [0.2, -0.05], [0.8, 0]],
    bow: [[0, 0], [0.13, -0.4], [0.24, -0.34], [0.52, 0.16], [0.8, 0]], wring: [[0, 0], [0.14, 0.3], [0.5, -0.08], [0.8, 0]], list: [[0, 0], [0.16, 0.14], [0.5, -0.04], [0.8, 0]],
    nod: [[0, 0], [0.12, -0.5], [0.24, -0.34], [0.52, 0.3], [0.8, 0]], look: [[0, 0], [0.13, 0.4], [0.45, -0.2], [0.8, 0]], cock: [[0, 0], [0.15, 0.3], [0.5, -0.14], [0.8, 0]],
    open: [[0, 0], [0.12, 1], [0.5, 0], [0.8, 0]], cup: [[0, 0], [0.16, 0.3], [0.45, 0.24], [0.8, 0]], swell: [[0, 0], [0.1, 0.1], [0.4, -0.05], [0.8, 0]],
  },
  // Its own cry comes back into the horn: thrown open to the ceiling, then it hangs on its cane with both hands and the cylinder hangs out before him.
  broken: {
    z: [[0, 0], [0.16, -0.17], [0.55, -0.15], [1.0, 0.03], [1.7, 0.02], [2.3, 0]], y: [[0, 0], [0.12, 0.03], [0.4, -0.05], [0.62, -0.03], [1.0, -0.22], [1.15, -0.2], [1.75, -0.21], [2.2, 0]], x: [[0, 0], [0.3, 0.03], [1.0, -0.06], [1.7, -0.06], [2.25, 0]],
    bow: [[0, 0], [0.15, -0.44], [0.55, -0.4], [1.0, 0.34], [1.15, 0.28], [1.7, 0.31], [2.25, 0]], wring: [[0, 0], [0.2, 0.2], [0.6, 0.1], [1.0, -0.2], [1.7, -0.18], [2.25, 0]], list: [[0, 0], [0.3, 0.1], [1.0, -0.08], [1.7, -0.08], [2.25, 0]],
    nod: [[0, 0], [0.14, -0.66], [0.55, -0.6], [1.0, 0.5], [1.13, 0.34], [1.3, 0.42], [1.75, 0.4], [1.95, 0.4], [2.3, 0]], look: [[0, 0], [0.55, 0], [1.05, 0.14], [1.4, -0.16], [1.75, 0.1], [2.2, 0]], cock: [[0, 0], [0.25, 0.2], [0.55, -0.1], [1.05, 0.3], [1.75, 0.26], [2.25, 0]],
    swell: [[0, 0], [0.1, 0.26], [0.5, 0.2], [0.9, -0.05], [1.7, -0.05], [2.2, 0]], clutch: [[0, 0], [0.26, 1], [0.58, 1], [0.95, 0]], lean: [[0.6, 0], [1.05, 1], [1.72, 1], [2.2, 0]],
    open: [[0, 0], [0.1, 1], [0.5, 0.2], [0.9, 0]], shake: [[0, 0], [0.1, 1.6], [0.55, 1.3], [1.0, 0.7], [1.75, 0.6], [2.1, 0]], spin: [[0, 0], [0.5, -1.4], [1.1, -2.2], [2.3, -2.4]],
  },
  // The song runs down: it draws itself up once more, its cane slips away, and it folds up over its own horn.
  death: {
    z: [[0, 0], [0.16, -0.09], [0.6, 0.06], [1.15, 0.05]], y: [[0, 0], [0.16, 0.035], [0.62, -0.5], [0.74, -0.47], [0.9, -0.52]], x: [[0, 0], [0.25, 0.03], [0.65, -0.08]],
    bow: [[0, 0], [0.17, -0.3], [0.26, -0.26], [0.66, 0.78], [0.78, 0.7], [0.95, 0.82]], wring: [[0, 0], [0.2, 0.12], [0.66, -0.3]], list: [[0, 0], [0.66, 0.2]],
    nod: [[0, 0], [0.17, -0.35], [0.27, -0.3], [0.68, 0.95], [0.79, 0.8], [0.95, 0.9]], cock: [[0, 0], [0.25, 0.2], [0.7, -0.35]], look: [[0, 0], [0.3, 0.1], [0.7, -0.25]],
    swell: [[0, 0], [0.15, 0.1], [0.68, -0.04], [0.76, 0.06], [0.9, 0]], open: [[0, 0], [0.15, 1], [0.5, 0.4], [0.9, -0.6]], cup: [[0, 0], [0.2, 0.35], [0.5, 0]], shake: [[0, 0], [0.15, 1], [0.4, 0]], spin: [[0, 0], [1, 0.8]],
  },
  rise: {
    bow: [[0, 0.5], [0.45, 0.55], [0.8, 0.12], [0.95, -0.06], [1.2, 0]], nod: [[0, 0.6], [0.4, 0.7], [0.75, 0.7], [1.0, -0.12], [1.2, 0]], cock: [[0, 0], [0.5, -0.3], [0.85, 0.24], [1.2, 0]], look: [[0.55, 0], [0.8, -0.2], [1.0, 0.22], [1.2, 0]],
    list: [[0, 0], [0.6, -0.12], [1.2, 0]], shake: [[0, 0], [0.4, 0.5], [0.85, 0.3], [1.1, 0]], open: [[0, 1], [0.8, 0.7], [1.2, 0]], z: [[0, -0.12], [0.5, -0.1], [1.0, 0]],
  },
};
/** Its own second hand: from the first tap to the end of its rest, or -1. */
export const songOf = (act: string, t: number): number => (act === "windup" ? t : act === "play" ? windup + t : act === "rest" ? windup + lunge + t : -1);
export function wants(act: string, t: number): Wants {
  const song = songOf(act, t), keys = song >= 0 ? SONG : (ALONE[act] ?? {});
  const at = (what: keyof Wants): number => { const line = keys[what]; return line ? flow(line, song >= 0 ? song : t) : 0; };
  return { x: at("x"), y: at("y"), z: at("z"), bow: at("bow"), wring: at("wring"), list: at("list"), nod: at("nod"), look: at("look"), cock: at("cock"), swell: at("swell"), poke: at("poke"), cup: at("cup"), clutch: at("clutch"), lean: at("lean"), open: at("open"), shake: at("shake"), spin: at("spin") };
}
/** How far it is out of the floor, in metres below where it stands. The hand with the cane comes first, and then hauls the rest up. */
export const climbs = (t: number): number => flow([[0, -2.2], [0.3, -1.3], [0.42, -1.24], [0.92, 0.035], [1.14, 0]], t);
