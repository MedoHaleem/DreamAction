import type { Meeting } from "../meet";

/**
 * Cutscene rules & master cue sheet for Stage 3 of Level 9's final boss ("The Night Watch").
 * Every camera cut, procedural rig beat, three.quarks burst, and synchronized audio hit in `meet-nightwatch.mp3`
 * reads these exact seconds.
 */

export const WATCH = {
  /** Skywell shutters groan and begin to shudder overhead; follow camera glides into Shot 1. */
  groan: 0.45,
  /** Cut 1 (stages): hard cut to low shaft-well tilt up toward the sealed roof shutters. */
  stages: 1.40,
  /** Three colossal waves of upper storm shutters blasting wide open to unveil the blazing full moon. */
  shatter: [1.80, 2.50, 3.20] as readonly [number, number, number],
  /** Cut 2: over-the-shoulder dolly across ink-dark mirror water toward the slumped shrouded boss. */
  still: 3.95,
  /** Cut 3: low stalker close-up as puppet fingers twitch & chained bedframes stir on the brass watch-dial. */
  stir: 5.45,
  /** Cut 4: dead-close portrait on the iron ribcage & porcelain mask — deep vacuum bellows inhale. */
  gasp: 7.15,
  /** Brief breathless silence right before the chest hearth explodes to life. */
  hush: 7.52,
  /** Chest Watch-Lantern explodes with blinding golden-amber light. */
  ignite: 7.75,
  /** Bandaged porcelain mask snaps 62 deg sideways on a broken neck; crimson eyes lock onto the Banisher. */
  snap: 8.45,
  /** Cut 5: ultra-low water-level shot as the boss unfolds upward in 3 ratcheting puppet-string hitches. */
  hoist: 9.15,
  /** Three ratcheting puppet-string ascensions hoisting the 5.8 m titan and tearing its hovering shutters into orbit. */
  hitches: [9.40, 10.05, 10.65] as readonly [number, number, number],
  /** Cut 6: explosive tight low angle as all 4 arms & canopy wings flare open in a monstrous bellows shriek. */
  roar: 11.45,
  /** Cut 7 (again): wide confrontation beneath the full moon as THE NIGHT WATCH burns across the 2.39:1 bars. */
  name: 12.80,
  /** Roar subsides into menacing sleepless idle; camera glides seamlessly back into gameplay. */
  calms: 13.85,
  /** End of cutscene — exact handoff back to player follow camera. */
  ends: 15.60,
} as const;

export const WATCH_HERO = { x: 0, y: 0, z: -10.2, heading: 0 } as const;
export const WATCH_BOSS = { x: 0, y: 0, z: 4.2, heading: Math.PI } as const;

export const nightwatchMeeting: Meeting = {
  beat: "night-watch",
  lasts: WATCH.ends,
  stages: WATCH.stages,
  rises: WATCH.stages,
  again: WATCH.name,
  hero: WATCH_HERO,
  doing: (t) => ({ act: "nightwatch-wakes", t }),
  cues: [
    { at: WATCH.groan, what: "groan" },
    ...WATCH.shatter.map((at, i) => ({ at, what: `shatter-${i}` })),
    { at: WATCH.still, what: "still" },
    { at: WATCH.stir, what: "stir" },
    { at: WATCH.gasp, what: "gasp" },
    { at: WATCH.ignite, what: "ignite" },
    { at: WATCH.snap, what: "snap" },
    ...WATCH.hitches.map((at, i) => ({ at, what: `hitch-${i}` })),
    { at: WATCH.roar, what: "roar" },
    { at: WATCH.name, what: "name" },
  ],
};
