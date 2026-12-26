import { DEATH, RISE, SCORE, STAGGER } from "../../../src/levels/foes/scream";
import { CADENZA, STRINGS } from "../../../src/levels/foes/scream-finale";
import { type Act, type Bone, type Glow, type Moment, type Rig, smooth, through } from "../../arena/creatures/rig";
import { trails } from "./scream-body";
import { FINALE, finaleBones, poseFinale, turnedInto } from "./scream-finale";

/** How the Silent Scream moves. Every attack is staged like a phrase of music: she gathers, holds her breath, strikes on the note, and lets it ring out. */

export const bones: Bone[] = [
  { name: "root", at: [0, 0, 0] },
  { name: "skirt", parent: "root", at: [0, 0, 0] },
  { name: "bust", parent: "root", at: [0, 2.04, 0] },
  { name: "wingL", parent: "bust", at: [0.7, 2.5, 0.02] },
  { name: "wingR", parent: "bust", at: [-0.7, 2.5, 0.02] },
  { name: "head", parent: "bust", at: [0, 3.7, 0] },
  { name: "jaw", parent: "head", at: [0, 4, 0.04] },
  { name: "brow", parent: "head", at: [0, 4.66, 0.34] },
  { name: "hair", parent: "head", at: [0, 4.5, -0.35] },
  { name: "hairL", parent: "hair", at: [0.35, 4.55, -0.3] },
  { name: "hairR", parent: "hair", at: [-0.35, 4.55, -0.3] },
  { name: "jewel", parent: "bust", at: [0, 2.9, 0.72] },
];
trails.forEach((line, i) => {
  const [x, y, z] = line[0]!;
  const [tx, ty, tz] = line[i === 0 ? 3 : i === 1 ? 5 : 8]!;
  bones.push({ name: `trail${i}`, parent: "bust", at: [x, y, z] }, { name: `tip${i}`, parent: `trail${i}`, at: [tx, ty, tz] });
});
bones.push(...finaleBones);

export const acts: Record<string, Act> = {
  idle: { seconds: 4.4, loops: true }, walk: { seconds: 1.6, loops: true },
  meet: { seconds: 10.4, loops: false }, rise: { seconds: RISE, loops: false },
  stagger: { seconds: STAGGER, loops: false }, death: { seconds: DEATH, loops: false },
};
for (const [name, { seconds }] of Object.entries(SCORE)) acts[name] = { seconds, loops: false };
Object.assign(acts, FINALE);

/** The seconds of each attack at which a note sounds. */
export const NOTES: Readonly<Record<string, readonly number[]>> = {
  aria: [SCORE.aria.warn], glass: [SCORE.glass.warn], peal: [SCORE.peal.warn],
  trill: [SCORE.trill.warn, SCORE.trill.warn + SCORE.trill.every, SCORE.trill.warn + 2 * SCORE.trill.every],
  hush: [SCORE.hush.warn],
  slash: [CADENZA.slash.warn, CADENZA.slash.again], gliss: [CADENZA.gliss.warn, CADENZA.gliss.warn + (STRINGS.count - 1) * CADENZA.gliss.every],
  rondo: [CADENZA.rondo.warn], tutti: [CADENZA.tutti.warn, CADENZA.tutti.cross, CADENZA.tutti.echo],
};

/** All that a movement of hers is made of; 0 is how she stands. */
interface Body {
  /** Bends forward from the waist; below 0 she leans back. */
  bow: number;
  /** Draws breath: the head goes back, the lips almost shut. */
  draw: number;
  /** The cry itself. */
  cry: number;
  /** The chest turns to her left, and tips its left side up. */
  twist: number;
  lean: number;
  /** The chest lifts, and goes forward; metres. */
  lift: number;
  push: number;
  /** The head, beyond what the chest does. */
  yaw: number;
  tilt: number;
  /** The shoulders and the flames of hair on them go up like wings; `skew` raises her left one more. */
  wings: number;
  skew: number;
  /** Hair flies apart, ribbons fly out; below 0 they are drawn in. */
  splay: number;
  lash: number;
  /** The robe fills with air, and winds about her. */
  billow: number;
  wind: number;
}
const STILL: Body = { bow: 0, draw: 0, cry: 0, twist: 0, lean: 0, lift: 0, push: 0, yaw: 0, tilt: 0, wings: 0, skew: 0, splay: 0, lash: 0, billow: 0, wind: 0 };
type Keys = readonly (readonly [second: number, value: number])[];
type Phrase = Partial<Record<keyof Body, Keys>>;
/** What hangs on her comes after her: seconds. */
const LATE: Partial<Record<keyof Body, number>> = { splay: 0.05, lash: 0.07, billow: 0.06, wind: 0.09, wings: 0.02 };

const PHRASES: Record<string, Phrase> = {
  // One long note. She rises to her full height, falls forward into it and leans on it for as long as it lasts.
  aria: {
    bow: [[0, 0], [0.42, 0.2], [1.12, -0.3], [1.27, -0.34], [1.43, 0.46], [1.62, 0.27], [2.15, 0.33], [2.75, 0.14], [3.25, 0]],
    draw: [[0, 0], [0.42, 0.15], [1.08, 1], [1.26, 1.06], [1.38, 0]],
    cry: [[0, 0], [1.26, 0], [1.42, 1.18], [1.7, 1], [2.15, 0.94], [2.7, 0.12], [3.25, 0]],
    lift: [[0, 0], [0.36, -0.14], [1.14, 0.27], [1.28, 0.3], [1.44, -0.05], [2.1, 0.05], [3.25, 0]],
    push: [[0, 0], [1.14, -0.24], [1.27, -0.27], [1.44, 0.24], [2.15, 0.18], [3.1, 0]],
    wings: [[0, 0], [0.4, -0.25], [1.18, 1], [1.27, 1.05], [1.46, -0.3], [1.85, 0.4], [2.9, 0]],
    splay: [[0, 0], [1.22, -0.55], [1.48, 1.15], [2.1, 0.8], [3.1, 0]],
    lash: [[0, 0], [0.5, 0.16], [1.24, -0.95], [1.5, 1.25], [2.1, 0.85], [3.1, 0]],
    billow: [[0, 0], [1.24, -0.05], [1.5, 0.085], [2.1, 0.05], [3.2, 0]],
  },
  // She winds up over her left shoulder and hurls the glass round in one throw.
  glass: {
    twist: [[0, 0], [0.92, 0.56], [1.08, 0.62], [1.33, -0.46], [1.55, -0.38], [2.3, -0.1], [3.2, 0]],
    lean: [[0, 0], [0.98, -0.15], [1.1, -0.16], [1.33, 0.15], [1.8, 0.07], [3, 0]],
    bow: [[0, 0], [1, 0.16], [1.1, 0.12], [1.31, -0.1], [1.6, 0.14], [2.3, 0.05], [3.1, 0]],
    draw: [[0, 0], [0.95, 0.85], [1.1, 0.9], [1.24, 0]],
    cry: [[0, 0], [1.1, 0], [1.29, 0.95], [1.6, 0.55], [2.1, 0.28], [2.9, 0]],
    lift: [[0, 0], [0.9, -0.1], [1.28, 0.17], [1.7, 0.02], [3, 0]],
    wings: [[0, 0], [1, 0.55], [1.3, 0.9], [1.7, 0.2], [2.9, 0]],
    skew: [[0, 0], [1.02, 0.85], [1.12, 0.9], [1.36, -0.75], [1.9, -0.3], [3, 0]],
    splay: [[0, 0], [1.08, -0.4], [1.36, 1], [1.9, 0.4], [3, 0]],
    lash: [[0, 0], [1.05, -0.9], [1.36, 1.35], [1.9, 0.5], [3, 0]],
    wind: [[0, 0], [1.05, 0.24], [1.4, -0.24], [2, -0.07], [3.1, 0]],
    billow: [[0, 0], [1.05, -0.03], [1.42, 0.075], [2.1, 0.02], [3.1, 0]],
  },
  // She is the bell: two swings, up to the top, and down. It goes on swinging until it is still.
  peal: {
    lean: [[0, 0], [0.38, 0.15], [0.84, -0.2], [1.22, 0.03], [1.45, 0]],
    twist: [[0, 0], [0.38, 0.14], [0.84, -0.18], [1.24, 0]],
    bow: [[0, 0], [0.5, 0.1], [1.2, -0.34], [1.33, -0.38], [1.49, 0.78], [1.78, 0.3], [2.2, 0.42], [2.9, 0.1], [3.9, 0]],
    draw: [[0, 0], [0.5, 0.2], [1.18, 0.95], [1.33, 1], [1.45, 0]],
    cry: [[0, 0], [1.34, 0], [1.5, 1.05], [2.1, 0.62], [3.1, 0]],
    lift: [[0, 0], [0.5, -0.06], [1.2, 0.3], [1.34, 0.33], [1.48, -0.24], [1.85, 0.04], [2.3, -0.02], [3.8, 0]],
    wings: [[0, 0], [1.2, 0.95], [1.34, 1], [1.51, -0.55], [1.95, 0.45], [3, 0]],
    splay: [[0, 0], [1.3, -0.35], [1.54, 1.2], [2.2, 0.4], [3.4, 0]],
    lash: [[0, 0], [1.3, -0.8], [1.54, 1.3], [2.2, 0.35], [3.3, 0]],
    billow: [[0, 0], [1.3, -0.06], [1.54, 0.12], [1.95, 0.01], [2.3, 0.05], [3.4, 0]],
  },
  // A crouch over a secret, everything drawn in and the head on one side; then the cry that takes all sound away.
  hush: {
    bow: [[0, 0], [0.85, 0.6], [1.5, 0.72], [1.61, 0.74], [1.76, -0.28], [2.15, -0.2], [2.9, -0.04], [3.65, 0]],
    draw: [[0, 0], [0.8, 0.5], [1.55, 0.95], [1.67, 0]],
    cry: [[0, 0], [1.6, 0], [1.75, 1], [2.3, 0.72], [3.1, 0]],
    lift: [[0, 0], [0.9, -0.17], [1.6, -0.24], [1.77, 0.22], [2.3, 0.1], [3.4, 0]],
    twist: [[0, 0], [0.8, 0.2], [1.55, -0.18], [1.75, 0], [3.65, 0]],
    tilt: [[0, 0], [0.8, 0.24], [1.55, -0.16], [1.74, 0.02], [3.65, 0]],
    wings: [[0, 0], [0.95, -0.8], [1.6, -1], [1.79, 1.1], [2.4, 0.6], [3.4, 0]],
    splay: [[0, 0], [1, -0.7], [1.6, -0.9], [1.82, 1.2], [2.4, 0.7], [3.5, 0]],
    lash: [[0, 0], [0.95, -1.2], [1.6, -1.45], [1.82, 1.3], [2.4, 0.6], [3.4, 0]],
    billow: [[0, 0], [1.6, -0.09], [1.82, 0.1], [2.4, 0.04], [3.4, 0]],
    wind: [[0, 0], [1.5, 0.22], [1.8, -0.06], [2.6, 0]],
  },
  // Her last form. She goes up between her wings, falls on him, cuts from one side and from the other, and bows as if it were over.
  slash: {
    twist: [[0, 0], [0.55, -0.2], [1.18, -0.42], [1.36, 0.5], [1.75, 0.36], [2.05, 0.52], [2.24, -0.52], [2.6, -0.2], [3.85, 0]],
    bow: [[0, 0], [0.5, -0.26], [0.93, -0.32], [1.12, 0.3], [1.34, 0.42], [1.75, 0.1], [2.05, 0.02], [2.22, 0.5], [2.7, 0.92], [3.2, 0.86], [3.85, 0]],
    draw: [[0, 0], [0.5, 0.8], [0.93, 1], [1.18, 0], [1.8, 0], [2.02, 0.5], [2.15, 0]],
    cry: [[0, 0], [1.12, 0], [1.33, 1], [1.7, 0.3], [2.08, 0.3], [2.2, 1.1], [2.6, 0.2], [3.4, 0]],
    lift: [[0, 0], [0.5, 0.3], [0.95, 0.42], [1.3, -0.16], [1.7, 0], [2.05, 0.14], [2.22, -0.12], [2.7, -0.3], [3.2, -0.28], [3.85, 0]],
    push: [[0, 0], [0.9, -0.26], [1.3, 0.3], [2.2, 0.26], [3.1, 0.1], [3.85, 0]],
    splay: [[0, 0], [0.93, -0.4], [1.36, 1.1], [1.8, 0.5], [2.26, 1.15], [3, 0.1], [3.85, 0]],
    lash: [[0, 0], [0.93, -0.5], [1.3, 1.3], [1.8, 0.5], [2.28, 1.3], [3, 0.1], [3.85, 0]],
    wings: [[0, 0], [0.93, 1], [1.36, 0.1], [2.05, 0.6], [2.7, -0.5], [3.85, 0]],
  },
  // She bends over her own strings, and draws herself up with them as they are let go.
  gliss: {
    bow: [[0, 0], [0.7, 0.36], [1.14, 0.42], [1.4, 0.1], [1.9, -0.26], [2.5, -0.05], [3.6, 0]],
    twist: [[0, 0], [0.8, 0.36], [1.16, 0.44], [1.88, -0.42], [2.5, -0.15], [3.6, 0]],
    tilt: [[0, 0], [0.8, 0.2], [1.2, 0.2], [1.9, -0.16], [3, 0]],
    draw: [[0, 0], [0.9, 0.7], [1.15, 0.8], [1.27, 0]],
    cry: [[0, 0], [1.2, 0], [1.4, 0.5], [1.88, 0.85], [2.5, 0.2], [3.2, 0]],
    lift: [[0, 0], [0.9, -0.12], [1.2, -0.1], [1.9, 0.24], [2.7, 0.05], [3.6, 0]],
    splay: [[0, 0], [1.1, -0.2], [1.9, 0.8], [3.2, 0]], lash: [[0, 0], [1.1, -0.3], [1.92, 0.85], [3.2, 0]],
  },
  // A turn on the spot, drawn in before it, everything flung out of it.
  rondo: {
    bow: [[0, 0], [0.8, 0.4], [1.02, 0.44], [1.2, -0.2], [1.7, -0.06], [3.1, 0]],
    twist: [[0, 0], [0.8, 0.5], [1.03, 0.58], [1.24, -0.5], [1.8, -0.16], [3.1, 0]],
    draw: [[0, 0], [0.8, 0.8], [1.02, 0.9], [1.12, 0]], cry: [[0, 0], [1.04, 0], [1.18, 1], [1.7, 0.4], [2.5, 0]],
    lift: [[0, 0], [0.8, -0.2], [1.03, -0.22], [1.2, 0.26], [1.9, 0.05], [3.1, 0]],
    splay: [[0, 0], [1, -0.7], [1.24, 1.2], [2, 0.4], [3, 0]], lash: [[0, 0], [0.9, -0.9], [1.05, -0.5], [1.22, 1.9], [1.75, 0.8], [2.7, 0]],
    wings: [[0, 0], [1, -0.8], [1.24, 1], [2.2, 0.2], [3.1, 0]],
  },
  // One beat for the organ, one for the chord, and one for the echo; then the deepest bow of the evening.
  tutti: {
    bow: [[0, 0], [1.3, -0.24], [2.1, -0.34], [2.28, 0.42], [2.8, 0.1], [4.1, -0.2], [4.6, -0.3], [4.8, 0.45], [5.3, -0.08], [6.7, -0.16], [7, -0.26], [7.18, 0.7], [7.7, 0.98], [8.3, 0.9], [8.9, 0]],
    twist: [[0, 0], [4.3, 0.34], [4.62, 0.44], [4.82, -0.4], [5.4, 0], [6.7, -0.36], [7, -0.44], [7.2, 0.3], [8, 0], [8.9, 0]],
    draw: [[0, 0], [1.4, 0.8], [2.08, 1], [2.2, 0], [3.8, 0], [4.5, 0.9], [4.68, 0], [6.4, 0], [6.95, 0.8], [7.1, 0]],
    cry: [[0, 0], [2.12, 0], [2.3, 1.1], [2.9, 0.4], [3.6, 0], [4.6, 0], [4.8, 1], [5.4, 0.55], [6.5, 0.4], [6.95, 0.2], [7.16, 1.1], [7.7, 0.2], [8.4, 0]],
    lift: [[0, 0], [1.3, 0.3], [2.1, 0.42], [2.3, -0.1], [3.2, 0.1], [4.6, 0.36], [4.8, -0.06], [5.6, 0.2], [7, 0.28], [7.2, -0.2], [7.7, -0.34], [8.3, -0.3], [8.9, 0]],
    splay: [[0, 0], [2.1, -0.4], [2.34, 1.1], [3.2, 0.2], [4.6, -0.3], [4.85, 1.1], [5.6, 0.3], [7.2, 1.2], [8.2, 0], [8.9, 0]],
    lash: [[0, 0], [2.1, -0.4], [2.34, 1.2], [3.2, 0.3], [4.6, -0.3], [4.85, 1.2], [5.6, 0.4], [7.2, 1.3], [8.2, 0.1], [8.9, 0]],
    wings: [[0, 0], [2.1, 1], [2.4, 0], [4.6, 0.9], [4.9, 0.1], [7, 0.8], [7.3, -0.4], [8.2, -0.5], [8.9, 0]],
  },
  // Between her forms: the cry that costs her the robe, then she hangs in what is left of it and lets herself be carried down.
  breaks: {
    bow: [[0, 0], [0.28, -0.5], [0.95, -0.42], [1.7, 0.55], [2.6, 0.7], [3.6, 0.5], [7.4, 0.42]],
    draw: [[0, 0], [0.2, 0.6], [0.34, 0]], cry: [[0, 0], [0.3, 1.15], [1, 0.9], [1.6, 0.2], [2.4, 0]],
    lift: [[0, 0], [0.4, 0.3], [1, 0.34], [1.9, -0.1], [3.2, 0.06], [7.4, 0.1]],
    splay: [[0, 0], [0.4, 1.2], [1.1, 0.8], [2, -0.2], [7.4, -0.15]], lash: [[0, 0], [0.4, 1.3], [1.2, 0.8], [2.4, 0.2], [7.4, 0]],
    wings: [[0, 0], [0.4, 1], [1.7, -0.6], [7.4, -0.5]], billow: [[0, 0], [0.4, 0.14], [1.1, 0.05], [1.8, 0]], wind: [[0, 0], [1, 0.3], [3, 0]],
  },
  shows: {
    bow: [[0, 0.42], [0.24, 0.6], [0.6, -0.42], [0.95, -0.3], [1.4, 0]], draw: [[0, 0], [0.26, 0.8], [0.42, 0]], cry: [[0, 0], [0.38, 0], [0.6, 1.15], [1, 0.8], [1.4, 0]],
    lift: [[0, 0.1], [0.24, -0.08], [0.6, 0.45], [1.4, 0]], splay: [[0, -0.15], [0.62, 1.2], [1.4, 0]], lash: [[0, 0], [0.62, 1.5], [1.4, 0]], wings: [[0, -0.5], [0.6, 1], [1.4, 0]],
  },
};
const LINES = Object.keys(STILL) as (keyof Body)[];

/** Short notes pecked out to one side after the other. */
function trill(body: Body, t: number): void {
  NOTES.trill!.forEach((note, i) => {
    const at = t - note;
    const side = i % 2 ? -1 : 1;
    const gather = smooth(i ? -0.5 : -0.9, -0.13, at) - smooth(-0.13, -0.01, at);
    const hit = smooth(-0.08, 0.03, at) - smooth(0.06, i === 2 ? 1.1 : 0.42, at);
    const late = smooth(-0.03, 0.09, at) - smooth(0.12, i === 2 ? 1.3 : 0.5, at);
    body.bow += 0.44 * hit - 0.16 * gather;
    body.draw += 0.62 * gather;
    body.cry += 0.78 * hit;
    body.twist += side * (0.34 * gather - 0.3 * hit);
    body.lean += side * (0.15 * gather - 0.17 * hit);
    body.tilt += side * (0.16 * gather - 0.2 * hit);
    body.lift += 0.15 * gather - 0.09 * hit;
    body.push += 0.14 * hit - 0.08 * gather;
    body.wings += 0.5 * gather + 0.12 * late;
    body.skew += side * (0.8 * gather - 0.7 * late);
    body.splay += 0.75 * late - 0.25 * gather;
    body.lash += 0.95 * late - 0.5 * gather;
    body.wind += side * (0.1 * gather - 0.13 * late);
    body.billow += 0.05 * late;
  });
}

const bow = [[0, 1], [0.65, 0.96], [2.4, 0], [3.2, 0], [3.82, 0.21], [4.1, 0.18], [5.2, 0]] as const;
const inhale = [[0, 0], [4.1, 0], [5.69, 1], [5.83, 1], [6.05, 0]] as const;
const scream = [[0, 0], [5.83, 0], [6.05, 1], [6.27, 0.83], [7.45, 0.78], [8.94, -0.15], [10.4, 0]] as const;
const stagger = [[0, 0], [0.15, -0.4], [0.64, 1], [0.9, 0.85], [1.77, 0.86], [2.7, 0]] as const;
const death = [[0, 0], [0.43, -0.49], [1.44, -0.35], [2.07, 0.75], [2.32, 0.56], [3.91, 1.27]] as const;

/** What her body does at a moment of an act. */
function bodyAt(rig: Rig, act: string, t: number, moment: Moment): Body {
  const body = { ...STILL };
  if (act === "meet") {
    body.bow = through(bow, t);
    body.draw = through(inhale, t);
    body.cry = through(scream, t);
    body.lash = through(scream, t - 0.13);
    body.tilt = -0.15 * body.bow + Math.sin(22 * t) * 0.014 * body.cry;
    body.wings = 0.55 * body.draw - 0.35 * body.bow;
    body.splay = 0.7 * body.lash - 0.3 * body.draw;
    body.billow = 0.05 * body.lash;
  } else if (act === "rise") {
    const up = smooth(0.12, 2.16, t);
    rig.size("root", 0.62 + 0.38 * up, 0.08 + 0.92 * up, 0.6 + 0.4 * up);
    body.bow = 1 - smooth(1.14, 2.68, t);
    body.lash = 0.55 * (smooth(1.6, 2.05, t) - smooth(2.12, RISE, t));
    body.wings = smooth(1.3, 2.2, t) - smooth(2.3, RISE, t);
    body.splay = body.lash;
  } else if (act === "death" || act === "stagger" || act === "falter") {
    const dying = act === "death";
    body.bow = through(dying ? death : stagger, t);
    body.lash = -0.7 * body.bow;
    body.tilt = -body.bow * (dying ? 0.41 : 0.19);
    // The shoulders fall, one before the other.
    body.wings = -0.75 * Math.max(0, body.bow) + 0.8 * Math.max(0, -body.bow);
    body.skew = -0.35 * body.bow;
    body.lean = 0.1 * body.bow;
    body.splay = -0.5 * body.bow;
    if (dying) rig.size("root", 1, 1 - 0.82 * smooth(2, 4.9, t), 1);
    else body.lean += 0.03 * Math.sin(t * 9) * smooth(0.6, 0.9, t) * (1 - smooth(1.7, 2.4, t));
  } else if (act === "walk" || act === "glide") {
    // She glides: the chest leads, the robe swings after it, and she leans into the way she goes.
    const step = moment.way * 1.65;
    const { ahead, left } = moment.speed;
    body.yaw = 0.05 * Math.sin(step);
    body.twist = 0.07 * Math.sin(step + 0.6);
    body.bow = 0.1 * Math.min(1, Math.max(-0.6, ahead / 2.3)) + 0.045 * Math.sin(2 * step);
    body.lean = -0.05 * Math.max(-1, Math.min(1, left / 2.3)) + 0.03 * Math.sin(step);
    body.lift = 0.03 * Math.sin(2 * step + 0.8);
    body.wind = -0.09 * Math.sin(step - 0.5);
    body.billow = 0.018 + 0.016 * Math.sin(2 * step - 0.7);
    body.wings = 0.14 + 0.12 * Math.sin(2 * step - 0.5);
    body.splay = 0.18 + 0.1 * Math.sin(2 * step - 1.1);
    body.lash = 0.16 * Math.sin(2 * step - 1.2);
  } else if (act === "trill") {
    trill(body, t);
  } else if (PHRASES[act]) {
    const phrase = PHRASES[act]!;
    for (const line of LINES) if (phrase[line]) body[line] = through(phrase[line]!, t - (LATE[line] ?? 0));
    if (act === "peal") {
      const since = Math.max(0, t - SCORE.peal.warn);
      const swing = Math.sin((since * Math.PI * 2) / 0.86) * Math.exp(-1.5 * since) * smooth(0, 0.12, since);
      body.lean += 0.2 * swing;
      body.wind += 0.1 * swing;
      body.skew += 0.5 * swing;
    }
    // The head stays with him while the chest winds up.
    body.yaw -= body.twist * 0.72;
    body.tilt -= body.lean * 0.45;
  } else {
    // At rest she hums to herself: a slow turn of the shoulders, never quite the same.
    const { time } = moment;
    body.twist = 0.035 * Math.sin(time * 0.83);
    body.lean = 0.014 * Math.sin(time * 0.61 + 1);
    body.skew = 0.1 * Math.sin(time * 0.71);
    body.wind = -0.025 * Math.sin(time * 0.83 - 0.7);
  }
  return body;
}

/** In the rondo her train goes twice round her, slowly at first. */
const whirl = (act: string, t: number): number => (act !== "rondo" ? 0 : -Math.PI * 4 * smooth(0.55, 2, t) + 0.5 * (smooth(0.1, 0.7, t) - smooth(0.7, 1.1, t)));

export function pose(rig: Rig, act: string, t: number, moment: Moment): void {
  const time = act === "meet" ? t : moment.time;
  const breath = Math.sin((time * Math.PI) / 2.2);
  const body = bodyAt(rig, act, t, moment);
  const attack = NOTES[act] !== undefined;
  // Held breath trembles, and a long note has its vibrato.
  const shiver = attack ? 0.011 * Math.sin(t * 41) * Math.max(0, body.draw - 0.6) / 0.4 : 0;
  const vibrato = attack ? Math.sin(t * 34) * Math.max(0, body.cry - 0.4) : 0;
  const { bow: dip, draw: pull, cry, lash } = body;
  // Without the weight of the robe she hangs higher in the air.
  body.lift += 0.34 * turnedInto(act, t);
  // Leaning back to draw breath she still shows him her face.
  const back = dip < 0 ? 0.55 : 1;
  const nod = attack ? 0.4 * back * dip - 0.07 * pull + 0.13 * cry : 0.29 * dip - 0.17 * pull + 0.28 * cry;
  rig.move("bust", 0, 0.04 * breath - 0.16 * dip + (attack ? 0.1 : 0.29) * cry + 0.13 * pull + body.lift, 0.2 * dip - 0.12 * cry + body.push);
  rig.turn("bust", nod * 1.3 + shiver, body.twist, body.lean - 0.011 * breath);
  const thrownBack = act === "death" ? 0 : -0.06;
  const yaw = 0.054 * Math.sin(time * 1.07) + body.yaw;
  rig.turn("head", (attack ? 0.5 * back : 0.78) * dip - (attack ? 0.24 : 0.56) * pull + (attack ? 0.12 : 0.35) * cry - 0.042 * breath + thrownBack + 0.012 * vibrato, yaw, body.tilt + 0.047 * Math.sin(time * 1.43) + shiver);
  // At rest the lips are only parted. The cry opens them as wide as they go, and drawing breath almost shuts them.
  rig.turn("jaw", Math.max(-0.25, -0.12 - 0.05 * dip - 0.15 * pull + 0.3 * cry + 0.03 * breath + 0.022 * vibrato));
  // Along the skin, which leans back above the eyes: a brow that only sank would vanish in it.
  rig.move("brow", 0, 0.024 * cry - 0.012 * pull, 0.008 * pull - 0.004 * cry);
  rig.turn("hair", 0.18 * pull - 0.097 * lash - 0.05 * body.splay, -yaw * 0.4 - body.twist * 0.25, -0.12 * body.tilt + 0.024 * Math.sin(time * 2.13));
  const drift = 0.035 * Math.sin(time * 1.7);
  rig.turn("hairL", -0.1 * body.splay, 0.12 * body.splay, 0.3 * body.splay + drift);
  rig.turn("hairR", -0.1 * body.splay, -0.12 * body.splay, -0.3 * body.splay + 0.035 * Math.sin(time * 1.7 + 1.3));
  const calm = 0.045 * breath;
  const [left, right] = [body.wings + body.skew * 0.6 + calm, body.wings - body.skew * 0.6 + calm];
  rig.turn("wingL", -0.12 * left, 0.16 * left, 0.42 * left);
  rig.turn("wingR", -0.12 * right, -0.16 * right, -0.42 * right);
  // The hem stays where the floor is; the robe above it winds and fills. In her last form it is drawn up into a calyx.
  const bare = turnedInto(act, t);
  const drawnUp = (from: number, to: number): number => from + (to - from) * bare;
  rig.size("skirt", drawnUp(1 + body.billow, 0.07), drawnUp(1, 0.42), drawnUp(1 + body.billow * 1.3, 0.1));
  rig.move("skirt", 0, 0.95 * bare, -0.06 * bare).turn("skirt", 0, body.wind);
  poseFinale(rig, act, t, moment, { swing: body.wind + whirl(act, t), lash }, bare);
  rig.size("jewel", 1 + 0.05 * Math.sin(time * 5.8) + 0.19 * (Math.max(-0.4, lash) + pull));
  for (let i = 0; i < trails.length; i++) {
    const side = i === 1 ? -1 : 1;
    const wave = time * 2.2 - i * 1.77;
    const spread = lash - pull * (attack ? 0.3 : 0.56);
    const whip = body.twist * 0.5 + body.wind * 0.8;
    rig.turn(`trail${i}`, 0.063 * Math.sin(wave), side * (0.045 * Math.cos(wave) - 0.076 * spread) - whip * 0.5, side * (0.061 * Math.sin(wave + 0.32) + 0.127 * spread));
    rig.turn(`tip${i}`, 0.26 * Math.sin(wave - 1), side * (0.19 * Math.cos(wave - 1.4) - 0.36 * spread) - whip, side * (0.19 * Math.sin(wave - 1.2) + 0.48 * spread));
  }
}

export function glow(act: string, t: number, { time }: Moment): Glow {
  let threat = 0, weak = 1.15 + Math.sin(time * 5.8) * 0.13, gone = 0;
  if (act === "death") {
    gone = smooth(0.89, DEATH, t);
    weak = 2 * (1 - smooth(0.32, 2.2, t));
  } else if (act === "stagger" || act === "falter") weak = 2;
  else if (act === "breaks") [weak, threat] = [0.25 + 0.9 * (1 - smooth(0.4, 1.6, t)), 1.7 * (smooth(0.05, 0.3, t) - smooth(1.2, 2.2, t))];
  else if (act === "shows") weak = 0.4 + 1.6 * smooth(0.3, 0.7, t);
  else if (act === "meet") {
    weak = 1.6 * smooth(0.85, 2.4, t);
    threat = 1.85 * (smooth(4.1, 6.05, t) - smooth(7.45, 8.6, t));
  } else if (NOTES[act]) {
    for (const note of NOTES[act]!) {
      threat = Math.max(threat, 1.92 * (smooth(note - 1.14, note - 0.18, t) - smooth(note + 0.09, note + 0.65, t)));
      weak = Math.max(weak, 1.75 * (smooth(note, note + 0.32, t) - smooth(note + 0.91, note + 1.45, t)));
    }
    // Until the echo falls the jewel lies open: a shot at it takes the echo back.
    if (act === "tutti") weak = Math.max(weak, 2.3 * (smooth(CADENZA.tutti.cross, CADENZA.tutti.cross + 0.2, t) - smooth(CADENZA.tutti.echo - 0.1, CADENZA.tutti.echo + 0.1, t)));
  }
  return { weak, threat, gone };
}
