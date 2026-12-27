import { describe, expect, it } from "vitest";
import { STEP } from "../arena/banisher";
import {
  assignReactionJitter,
  attackBudgets,
  attackWeight,
  COORDINATOR,
  cooldownCurve,
  coordinatorMayAttack,
  createAiState,
  emitBark,
  ensureAi,
  firstShotMissOffset,
  hearingRangeScale,
  offscreenScale,
  recordAttackEnd,
  recordAttackStart,
  runtimeCurve,
  shouldCommitWait,
  slotHeading,
  stepCoordinator,
  stepPerception,
  traceReject,
  traceTeleport,
} from "./ai";
import { canTrickle, createDirector, DIRECTOR, ensureDirector, stepDirector } from "./director";
import { bring, createWorld } from "./play";
import { type Foe, type Level, moodOf, type Wall, type World } from "./world";

function makeArenaLevel(partsCount = 5, extraWalls: Wall[] = []): Level {
  const parts = Array.from({ length: partsCount }, (_, i) => ({
    name: `Part ${i + 1}`,
    at: i * 10,
    line: `Part ${i + 1}`,
  }));
  return {
    name: "train",
    title: "AI Test Arena",
    about: "",
    parts,
    path: [
      { x: 0, y: 0, z: -25 },
      { x: 0, y: 0, z: 45 },
    ],
    floors: [{ shape: "box", x: 0, z: 10, hw: 40, hd: 45, y: 0 }],
    walls: extraWalls,
    beats: [{ id: "b1", part: 0, at: 0, idea: "test", most: 8 }],
  };
}

function makeWorld(opts: { part?: number; partsCount?: number; seed?: number; walls?: Wall[] } = {}): World {
  const level = makeArenaLevel(opts.partsCount ?? 5, opts.walls ?? []);
  const w = createWorld(level, { part: opts.part ?? 0, seed: opts.seed ?? 7 });
  w.hero.x = 0;
  w.hero.y = 0;
  w.hero.z = 0;
  w.hero.yaw = 0; // Facing +z
  return w;
}

function spawn(w: World, who: Foe["who"], x: number, z: number, mood: Foe["mood"] = "chase", beat = "b1"): Foe {
  const foe = bring(w, { who, x, z, y: 0, heading: Math.atan2(w.hero.x - x, w.hero.z - z) }, beat);
  moodOf(foe, mood);
  return foe;
}

describe("attackBudgets", () => {
  it("caps at <= 3 near and <= 2 far even at max depth and 6 upgrades, and locks to 1/1 during a boss fight", () => {
    const low = makeWorld({ part: 0, partsCount: 5 });
    expect(attackBudgets(low)).toEqual({ near: 2, far: 1 });

    const max = makeWorld({ part: 4, partsCount: 5 });
    for (const id of ["lamplighter", "crescent", "telescope", "nightlight", "toy", "mirror"] as const) {
      max.upgrades.add(id);
    }
    const maxBudget = attackBudgets(max);
    expect(maxBudget.near).toBeLessThanOrEqual(COORDINATOR.maxNear);
    expect(maxBudget.far).toBeLessThanOrEqual(COORDINATOR.maxFar);
    expect(maxBudget).toEqual({ near: 3, far: 2 });

    spawn(max, "marionette", 0, 8, "chase");
    expect(attackBudgets(max)).toEqual({ near: 1, far: 1 });
  });
});

describe("stepCoordinator & coordinatorMayAttack", () => {
  it("enforces weighted budget where heavy non-boss melee costs 2, while allowing a lone heavy foe when budget >= 1", () => {
    const w = makeWorld({ part: 0 });
    const heavy = spawn(w, "pursuer", 0, 2, "windup");
    const light = spawn(w, "intruder", 1, 1.5, "chase");
    expect(attackWeight(heavy)).toBe(2);
    expect(attackWeight(light)).toBe(1);

    stepCoordinator(w, STEP);
    expect(coordinatorMayAttack(w, light)).toBe(false);
    expect(ensureAi(w).trace.some((e) => e.kind === "reject" && e.id === light.id && e.reason === "budget")).toBe(true);

    // Lone heavy foe still allowed when activeWeight === 0 and budget === 1 (boss active)
    const wb = makeWorld({ part: 0 });
    spawn(wb, "marionette", 0, 10, "chase");
    const loneHeavy = spawn(wb, "pursuer", 0, 2, "chase");
    stepCoordinator(wb, STEP);
    expect(attackBudgets(wb).near).toBe(1);
    expect(coordinatorMayAttack(wb, loneHeavy)).toBe(true);
  });

  it("enforces inter-attacker cadence buffer after recordAttackStart/End and scales cadence for rear foes", () => {
    const w = makeWorld({ part: 0 });
    const front = spawn(w, "intruder", 0, 2, "chase");
    const front2 = spawn(w, "intruder", 0.5, 2, "chase");
    const rear = spawn(w, "intruder", 0, -4, "chase");

    stepCoordinator(w, STEP);
    expect(coordinatorMayAttack(w, front)).toBe(true);
    recordAttackStart(w, front, "slash");
    front.mood = "windup";
    expect(ensureAi(w).attacks.slash).toBe(1);
    expect(front.lastAttackAt).toBe(w.time);
    expect(front.attackStreak).toBe(1);

    // Immediately after start, nearCadence blocks front2
    w.time += 0.1;
    stepCoordinator(w, 0.1);
    expect(coordinatorMayAttack(w, front2)).toBe(false);
    expect(ensureAi(w).trace.some((e) => e.kind === "reject" && e.id === front2.id && e.reason === "cadence")).toBe(true);

    // After 0.30 s total (> 0.28 s), foreground is ready while off-screen rear (> 3.2 m) still waits and emits audible bark
    w.events.length = 0;
    w.time += 0.22;
    stepCoordinator(w, 0.22);
    expect(coordinatorMayAttack(w, front2)).toBe(true);
    expect(coordinatorMayAttack(w, rear)).toBe(false);
    expect(w.events.some((e) => e.kind === "bark" && e.id === rear.id && e.bark === "flank")).toBe(true);

    recordAttackEnd(w, front);
    expect(front.lastAttackAt).toBe(w.time);

    // attackStreak resets after >= 4 s idle
    front.attackStreak = 4;
    w.time += 4.1;
    stepCoordinator(w, 4.1);
    expect(front.attackStreak).toBe(0);
  });

  it("prevents occluded or out-of-range foes from starving ready visible attackers", () => {
    const wall: Wall = { shape: "box", x: 0, z: 3, hw: 10, hd: 0.5, low: 0, high: 4 };
    const w = makeWorld({ part: 0, walls: [wall] });
    // Occluded heavy melee directly in front behind wall + out-of-range foreground foe
    const occluded = spawn(w, "pursuer", 0, 4.5, "chase");
    const farOut = spawn(w, "intruder", 0, 2.9, "chase");
    // Ready visible rear foe inside range
    const ready = spawn(w, "intruder", 0, -1.8, "chase");

    stepCoordinator(w, STEP);
    expect(coordinatorMayAttack(w, ready)).toBe(true);
    expect(ensureAi(w).grants[occluded.id]).toBeUndefined();
    expect(farOut.id).not.toBe(ready.id);
  });

  it("prioritizes foreground foes over off-screen peers, boosts priority on snare/pin, and pauses during dive air or embrace", () => {
    const w = makeWorld({ part: 0 }); // near budget = 2
    const rear1 = spawn(w, "intruder", 0.3, -1.8, "chase");
    const rear2 = spawn(w, "intruder", -0.3, -1.8, "chase");
    const front = spawn(w, "intruder", 0, 2.0, "chase");

    stepCoordinator(w, STEP);
    const ai = ensureAi(w);
    expect(ai.grants[front.id]).toBeDefined();
    expect(coordinatorMayAttack(w, front)).toBe(true);
    const rejectedRear = [rear1, rear2].find((f) => ai.grants[f.id] === undefined)!;
    expect(rejectedRear).toBeDefined();
    expect(coordinatorMayAttack(w, rejectedRear)).toBe(false);
    expect(ai.trace.some((e) => e.kind === "reject" && e.id === rejectedRear.id && e.reason === "priority")).toBe(true);

    // Snare opportunity bonus (+0.7)
    const baseScore = ai.grants[front.id]!;
    w.hero.snared = 1.5;
    w.time += STEP;
    stepCoordinator(w, STEP);
    expect(ai.grants[front.id]!).toBeCloseTo(baseScore + 0.7, 5);
    w.hero.snared = 0;

    // Finisher / dive air grace pauses new non-boss grants
    w.hero.diving = { t: 0.2, dx: 0, dz: 1, step: "forward", launchYaw: 0, y: 0.5, phase: "air" };
    w.time += STEP;
    stepCoordinator(w, STEP);
    expect(Object.keys(ai.grants)).toHaveLength(0);
    expect(coordinatorMayAttack(w, front)).toBe(false);
    expect(ai.trace.some((e) => e.kind === "reject" && e.id === front.id && e.reason === "finisher-grace")).toBe(true);

    w.hero.diving = null;
    w.embrace = { id: front.id, who: front.who, x: 0, y: 0, z: 1, heading: 0, t: 0.2, lasts: 1, upgraded: false };
    w.time += STEP;
    stepCoordinator(w, STEP);
    expect(Object.keys(ai.grants)).toHaveLength(0);
    expect(coordinatorMayAttack(w, front)).toBe(false);
  });
});

describe("slotHeading", () => {
  it("spreads 5 chasing foes across distinct angular slots around hero and flips side when crowded", () => {
    const w = makeWorld();
    const foes = [
      spawn(w, "intruder", 0.2, 5, "chase"),
      spawn(w, "intruder", 0.3, 5, "chase"),
      spawn(w, "intruder", -0.2, 5, "chase"),
      spawn(w, "intruder", 3, 4, "chase"),
      spawn(w, "intruder", -3, 4, "chase"),
    ];
    foes[0]!.side = 1;
    foes[1]!.side = 1;

    stepCoordinator(w, STEP);
    const slots = foes.map((f) => slotHeading(w, f).slot);
    expect(new Set(slots).size).toBe(5);
    // Foes 0 and 1 started in the same angular sector (< 0.55 rad) with side = 1; one should flip to -1
    expect(foes[0]!.side !== foes[1]!.side).toBe(true);
  });
});

describe("stepPerception & off-screen fairness", () => {
  it("tracks LKP on LOS break, applies 2.5 s intuition and > 5 m TLOU push, and relays LKP non-telepathically", () => {
    // Wall across x in [-10, 10], z in [4.5, 5.5]
    const wall: Wall = { shape: "box", x: 0, z: 5, hw: 10, hd: 0.5, low: 0, high: 4 };
    const w = makeWorld({ walls: [wall] });
    w.hero.x = 0;
    w.hero.z = 0;

    // Spotter sees hero clearly at z = 3
    const spotter = spawn(w, "intruder", 0, 3, "chase");
    const s1 = stepPerception(w, spotter, STEP);
    expect(s1.alert).toBe("alert");
    expect(s1.awareness).toBe(1);
    expect(s1.firsthand).toBe(true);
    expect(s1.lastSeen).toEqual({ x: 0, y: 0, z: 0 });

    spotter.z = 7;
    w.hero.z = 2;
    w.time += 0.5;
    const sIntuition = stepPerception(w, spotter, 0.5);
    expect(sIntuition.alert).toBe("alert");
    expect(sIntuition.searchTime).toBe(0);
    expect(sIntuition.lastSeen).toEqual({ x: 0, y: 0, z: 0 });

    // After > 2.5 s intuition expires -> transitions alert -> search and emits "lost" bark
    w.events.length = 0;
    w.time += 2.2;
    const sSearch = stepPerception(w, spotter, 0.2);
    expect(sSearch.alert).toBe("search");
    expect(sSearch.searchTime).toBeGreaterThan(0);
    expect(sSearch.awareness).toBeLessThan(1);
    expect(w.events.some((e) => e.kind === "bark" && e.id === spotter.id && e.bark === "lost")).toBe(true);

    // Search push: fresh sighting then hero sneaks > 5 m from last-seen within 2.5 s
    spotter.z = 3;
    w.hero.x = 0;
    w.hero.z = 0;
    w.time += 0.1;
    stepPerception(w, spotter, 0.1);
    expect(spotter.sense!.alert).toBe("alert");

    // Break line of sight and sneak 6 m from last-seen
    spotter.z = 7;
    w.hero.x = 6;
    w.hero.z = 0;
    w.time += 0.4;
    const sPush = stepPerception(w, spotter, 0.4);
    expect(sPush.alert).toBe("search");
    expect(sPush.searchTime).toBeGreaterThan(0);

    // Non-telepathic relay: fresh spotter relays to a calm peer behind wall within hearing range, triggering "answer" bark
    const w2 = makeWorld({ walls: [wall] });
    const scout = spawn(w2, "intruder", 0, 12, "chase");
    w2.hero.z = 14;
    stepPerception(w2, scout, STEP);
    expect(scout.sense!.alert).toBe("alert");
    expect(scout.sense!.firsthand).toBe(true);

    const peer = spawn(w2, "intruder", 0, -5, "chase");
    scout.z = -1; // 4 m away (within off-screen 5 m half hearing range), while wall at z=5 blocks peer from hero at z=14 (19 m > 18 m calm spawn)
    scout.sense!.lastSeen = { x: 0, y: 0, z: 14 };
    scout.sense!.seenAt = w2.time;
    w2.events.length = 0;
    const peerSense = stepPerception(w2, peer, STEP);
    expect(peerSense.alert).toBe("alert");
    expect(peerSense.firsthand).toBe(false);
    expect(peerSense.lastSeen).toEqual({ x: 0, y: 0, z: 14 });
    expect(w2.events.some((e) => e.kind === "bark" && e.id === peer.id && e.bark === "answer")).toBe(true);
  });

  it("enforces offscreenScale, hearingRangeScale, and firstShotMissOffset fairness", () => {
    const w = makeWorld();
    const front = spawn(w, "phone", 0, 6, "chase");
    const back = spawn(w, "phone", 0, -6, "chase");
    const closeBack = spawn(w, "phone", 0, -2.5, "chase");

    expect(offscreenScale(w, front)).toBe(1.0);
    expect(offscreenScale(w, back)).toBe(2.0);
    expect(offscreenScale(w, closeBack)).toBe(1.0);

    expect(hearingRangeScale(w, front)).toBe(1.0);
    expect(hearingRangeScale(w, back)).toBe(0.5);
    expect(hearingRangeScale(w, closeBack)).toBe(1.0);

    back.side = -1;
    expect(firstShotMissOffset(w, back)).toBeCloseTo(-0.14, 5);
    expect(firstShotMissOffset(w, back)).toBe(0);
    expect(firstShotMissOffset(w, front)).toBe(0);
  });
});

describe("observability & anti-thrashing", () => {
  it("records mood traces, detects > 3 toggles/s oscillations, de-dupes traceReject, logs traceTeleport, and decays emitBark tiers", () => {
    const w = makeWorld();
    w.ai = createAiState(64);
    expect(ensureAi(w).maxTrace).toBe(64);
    const foe = spawn(w, "intruder", 0, 3, "chase");

    // > 3 toggles within 1 s triggers oscillation counter
    moodOf(foe, "windup", "attack", w);
    w.time += 0.1;
    moodOf(foe, "chase", "cancel", w);
    w.time += 0.1;
    moodOf(foe, "windup", "retry", w);
    w.time += 0.1;
    moodOf(foe, "chase", "cancel2", w);
    expect(ensureAi(w).oscillations).toBeGreaterThanOrEqual(1);
    expect(ensureAi(w).trace.some((e) => e.kind === "mood" && e.reason === "retry")).toBe(true);

    // traceReject de-dupes identical consecutive within 0.4 s
    const beforeLen = ensureAi(w).trace.length;
    traceReject(w, foe, "attack", "budget");
    w.time += 0.1;
    traceReject(w, foe, "attack", "budget");
    expect(ensureAi(w).trace.length).toBe(beforeLen + 1);
    w.time += 0.5;
    traceReject(w, foe, "attack", "budget");
    expect(ensureAi(w).trace.length).toBe(beforeLen + 2);

    // traceTeleport
    traceTeleport(w, foe, "unstuck");
    expect(ensureAi(w).teleports).toBe(1);
    expect(ensureAi(w).trace.at(-1)).toMatchObject({ kind: "teleport", reason: "unstuck" });

    // emitBark 3-tier decay + cooldown
    w.events.length = 0;
    expect(emitBark(w, foe, "flank")).toBe(1);
    expect(emitBark(w, foe, "flank")).toBeNull();
    w.time += 2.6;
    expect(emitBark(w, foe, "flank")).toBe(1);
    w.time += 2.6;
    expect(emitBark(w, foe, "flank")).toBe(2);
    w.time += 7.8;
    emitBark(w, foe, "flank");
    w.time += 2.6;
    expect(emitBark(w, foe, "flank")).toBe(2);
    w.time += 2.6;
    expect(emitBark(w, foe, "flank")).toBe(3);
    expect(ensureAi(w).barks).toBe(6);

    // answer bark has shorter 1.5 s cooldown
    expect(emitBark(w, foe, "answer")).toBe(1);
    w.time += 1.6;
    expect(emitBark(w, foe, "answer")).toBe(1);
  });

  it("prevents wait/advance thrashing with shouldCommitWait and matches polynomial curves and reaction jitter", () => {
    const w = makeWorld();
    const foe = spawn(w, "intruder", 0, 5, "chase");

    expect(shouldCommitWait(foe, true, 0.016)).toBe(true);
    expect(shouldCommitWait(foe, false, 0.1)).toBe(true);
    expect(shouldCommitWait(foe, false, 0.2)).toBe(true);
    expect(shouldCommitWait(foe, false, 0.1)).toBe(false); // 0.4 s > 0.35 s commit

    expect(cooldownCurve(0, 2)).toBe(0);
    expect(cooldownCurve(1, 2)).toBeCloseTo(0.5 ** 5, 6);
    expect(cooldownCurve(4, 2)).toBe(1);

    expect(runtimeCurve(0, 4)).toBe(1);
    expect(runtimeCurve(2, 4)).toBeCloseTo(1 - 0.5 ** 6, 6);
    expect(runtimeCurve(4, 4)).toBe(0);

    // Reaction jitter: 0 when point-blank (< 3.5 m), [0.18, 0.38] when 2+ peers chase within 8 m
    const closeFoe = spawn(w, "intruder", 0, 2.5, "chase");
    spawn(w, "intruder", 1, 5, "chase");
    spawn(w, "intruder", -1, 5, "chase");
    expect(assignReactionJitter(w, closeFoe)).toBe(0);

    const midFoe = spawn(w, "intruder", 0, 5, "chase");
    const jitter = assignReactionJitter(w, midFoe);
    expect(jitter).toBeGreaterThanOrEqual(0.18);
    expect(jitter).toBeLessThanOrEqual(0.38);
    expect(midFoe.react).toBe(jitter);
  });
});

describe("stepDirector & canTrickle", () => {
  it("cycles buildup -> sustain -> fade -> relax -> buildup, blocks decay under fire, and gates trickle reinforcements", () => {
    const w = makeWorld();
    const d = ensureDirector(w);
    expect(d.phase).toBe("buildup");

    // Two chasing foes keep arena non-empty
    const f1 = spawn(w, "intruder", 0, 3, "chase");
    const f2 = spawn(w, "intruder", 1, 3, "chase");

    // Intensity must NOT decay while an attacker is in windup/lunge
    f1.mood = "windup";
    d.intensity = 0.5;
    stepDirector(w, 1.0);
    expect(d.intensity).toBeGreaterThanOrEqual(0.5);

    // Damage spike pushes intensity past peakAt (0.72) -> sustain
    f1.mood = "chase";
    w.hero.health -= 45;
    stepDirector(w, 0.1);
    expect(d.phase).toBe("sustain");
    expect(d.peakCount).toBe(1);
    expect(d.timer).toBeCloseTo(DIRECTOR.sustain, 5);

    // Step through sustain -> fade
    for (let i = 0; i < 4; i++) stepDirector(w, 1.0);
    expect(d.phase).toBe("fade");

    // During fade with here >= Math.max(3, ceil(0.6 * max)) (no boss), canTrickle delays reinforcements while letting 2 foes flow
    expect(canTrickle(w, "b1", 5)).toBe(true);
    const f3 = spawn(w, "intruder", -1, 3, "chase");
    expect(canTrickle(w, "b1", 5)).toBe(false);

    // Intensity decays when attacking === 0 until <= fadeFloor -> relax
    while (d.phase === "fade") stepDirector(w, 0.5);
    expect(d.phase).toBe("relax");

    // Advancing >= relaxAdvance (10 m) exits relax early back to buildup
    w.s += DIRECTOR.relaxAdvance;
    stepDirector(w, 0.1);
    expect(d.phase).toBe("buildup");

    // Heavy foe threatWeight >= maxConcurrent + 2 blocks trickle, while here === 0 always allows
    f1.who = "pursuer"; // heavy = 2
    f2.who = "pursuer"; // heavy = 2
    f3.who = "pursuer"; // heavy = 2 -> total 6 >= 3 + 2
    expect(canTrickle(w, "b1", 3)).toBe(false);

    w.foes.length = 0;
    expect(canTrickle(w, "b1", 1)).toBe(true);
  });

  it("honors director.static = true opt-out", () => {
    const w = makeWorld();
    w.director = createDirector(true);
    w.hero.health -= 50;
    stepDirector(w, 1.0);
    expect(w.director.phase).toBe("buildup");
    expect(w.director.intensity).toBe(0);

    spawn(w, "pursuer", 0, 3, "chase");
    expect(canTrickle(w, "b1", 2)).toBe(true);
    spawn(w, "pursuer", 1, 3, "chase");
    expect(canTrickle(w, "b1", 2)).toBe(false);
  });
});
