import { describe, expect, it } from "vitest";
import { DIVE, DIVE_BAR, divePaceOf, type DiveState, HERO, lookOf, muzzleOf, type Orders, STEP, type V3 } from "./banisher";
import { paceOf } from "./cards";
import { ATTACKERS, KINDS, PURSUER } from "./kinds";
import { FLOOR, POSTS } from "./place";
import { advance, type Block, createFight, crowdOf, type Fight, isSafe, shapeOf, TUNE } from "./fight";
import { shapeAt } from "./shape";

/** The camera behind his right shoulder, as the page places it. */
const eyeOf = (f: Fight, yaw: number, pitch: number): V3 => {
  const [x, y, z] = lookOf(yaw, pitch);
  return [f.hero.x - x * 3 - Math.cos(yaw) * 0.55, 1.6 - y * 3, f.hero.z - z * 3 + Math.sin(yaw) * 0.55];
};
const orders = (f: Fight, own: Partial<Orders> = {}): Orders => {
  const { yaw = 0, pitch = 0 } = own;
  return { ahead: 0, right: 0, yaw, pitch, eye: eyeOf(f, yaw, pitch), aim: false, fire: false, dodge: false, reload: false, ...own };
};
const run = (f: Fight, seconds: number, own: Partial<Orders> = {}): void => {
  for (let i = 0; i < Math.round(seconds / STEP); i++) advance(f, orders(f, own));
};
/** A fight in which nobody comes by themselves. */
const quiet = (): Fight => ({ ...createFight(), nextRise: Infinity });
const place = (f: Fight, x: number, z: number, own: Partial<Block> = {}): Block => {
  const block: Block = { id: f.ids++, x, z, was: { x, z }, heading: Math.PI, health: TUNE.block.health, mood: "rest", t: -99, kx: 0, kz: 0, side: 1, struck: false, kind: "block", slams: false, rests: TUNE.block.rest, way: 0, pace: { ahead: 0, left: 0 }, ...own };
  f.blocks.push(block);
  return block;
};
/** Looks from the camera at a point. */
const at = (f: Fight, [x, y, z]: V3): Partial<Orders> => {
  let [yaw, pitch] = [0, 0];
  for (let i = 0; i < 8; i++) {
    const eye = eyeOf(f, yaw, pitch);
    yaw = Math.atan2(x - eye[0], z - eye[2]);
    pitch = -Math.atan2(y - eye[1], Math.hypot(x - eye[0], z - eye[2]));
  }
  return { yaw, pitch };
};
const kinds = (f: Fight): string[] => f.events.map(({ kind }) => kind);
const shots = (f: Fight): string[] => f.events.flatMap((event) => (event.kind === "shot" ? [event.hit] : []));

/** Height of the grey block's weak spot. */
const HEAD = shapeAt("block", { act: "", t: null })[0];

describe("the revolver", () => {
  it("hits what lies under the crosshair, and the weak spot twice as hard", () => {
    const f = quiet();
    const block = place(f, 0, 5);
    advance(f, orders(f, { ...at(f, [0, 0.7, 5]), fire: true }));
    expect(shots(f)).toEqual(["block"]);
    expect(block.health).toBe(TUNE.block.health - 10);
    run(f, TUNE.gun.every);
    advance(f, orders(f, { ...at(f, [block.x, HEAD, block.z]), fire: true }));
    expect(shots(f)).toEqual(["block", "weak"]);
    expect(block.health).toBe(TUNE.block.health - 30);
  });

  it("forgives a near miss, but not a wide one", () => {
    const side = TUNE.block.radius;
    for (const [off, hit] of [[side + 0.08, "block"], [side + 0.4, "stone"]] as const) {
      const f = quiet();
      place(f, 0, 5);
      const aim = at(f, [off, 0.7, 5]);
      advance(f, orders(f, { ...aim, fire: true }));
      expect(shots(f)).toEqual([hit]);
    }
  });

  it("does not shoot through a post, nor at what stands behind his back", () => {
    const f = quiet();
    const post = POSTS.find(({ h }) => h > 2)!;
    const far = Math.hypot(post.x, post.z);
    const behind = place(f, (post.x / far) * (far + 1.8), (post.z / far) * (far + 1.8));
    advance(f, orders(f, { ...at(f, [behind.x, 0.7, behind.z]), fire: true }));
    expect(shots(f)).toEqual(["stone"]);
    const g = quiet();
    place(g, -0.5, -1.4);
    advance(g, orders(g, { fire: true }));
    expect(shots(g)).toEqual(["air"]);
  });

  it("is stopped by a block right at the barrel that the camera sees past", () => {
    const f = quiet();
    const close = place(f, 0, 1.6);
    // From here the crosshair passes a good way to the right of it, into the open.
    advance(f, orders(f, { eye: [-0.9, 1.5, -3], fire: true }));
    expect(shots(f)).toEqual(["weak"]);
    expect(close.health).toBe(TUNE.block.health - 20);
  });

  it("pushes a block away even when it touches him", () => {
    const f = quiet();
    const block = place(f, 0, TUNE.block.radius + HERO.radius + 0.02);
    advance(f, orders(f, { ...at(f, [0, 1.1, 0.8]), fire: true }));
    expect(shots(f)).toEqual(["block"]);
    expect(block.kz).toBeGreaterThan(0);
  });

  it("holds six shots, loads itself on the next pull and takes its time", () => {
    const f = quiet();
    run(f, 6 * (TUNE.gun.every + STEP), { fire: true });
    expect(shots(f)).toHaveLength(6);
    expect(kinds(f)).toContain("empty");
    run(f, TUNE.gun.reload / 2, { fire: true });
    expect(kinds(f)).toContain("reload");
    expect(shots(f)).toHaveLength(6);
    run(f, TUNE.gun.reload);
    expect(f.hero.shots).toBe(6);
  });
});

describe("the shootdodge dive", () => {
  it("dives in any 360-degree direction and forward on neutral Space, passing all 5 phases", () => {
    // He looks along +z, so his right is -x. Neutral Space dives forward (+z).
    for (const [keys, x, z, step] of [
      [{}, 0, 1, "forward"],
      [{ ahead: 1 }, 0, 1, "forward"],
      [{ ahead: -1 }, 0, -1, "back"],
      [{ right: 1 }, -1, 0, "right"],
      [{ right: -1 }, 1, 0, "left"],
      [{ ahead: 1, right: 1 }, -1, 1, "forward"],
    ] as const) {
      const f = quiet();
      advance(f, orders(f, { ...keys, dodge: true }));
      expect(f.hero.diving?.step, JSON.stringify(keys)).toBe(step);
      const phases = new Set<string>();
      let maxY = 0;
      while (f.hero.diving !== null) {
        phases.add(f.hero.diving.phase);
        maxY = Math.max(maxY, f.hero.diving.y);
        run(f, STEP);
      }
      expect(Math.sign(Math.round(f.hero.x * 10)), JSON.stringify(keys)).toBe(x);
      expect(Math.sign(Math.round(f.hero.z * 10)), JSON.stringify(keys)).toBe(z);
      expect(Math.hypot(f.hero.x, f.hero.z)).toBeGreaterThan(3.5);
      expect(Math.hypot(f.hero.x, f.hero.z)).toBeLessThan(4.3);
      expect(maxY).toBeCloseTo(DIVE.height, 2);
      expect([...phases]).toEqual(["launch", "air", "slide", "prone", "recover"]);
      expect(kinds(f)).toContain("dive");
      expect(kinds(f)).toContain("diveLand");
    }
  });

  it("has to wait before the next dive", () => {
    const f = quiet();
    advance(f, orders(f, { dodge: true }));
    run(f, DIVE.total + 0.2, { dodge: true });
    expect(kinds(f).filter((kind) => kind === "dive")).toHaveLength(1);
    run(f, DIVE.wait, { dodge: true });
    expect(kinds(f).filter((kind) => kind === "dive")).toHaveLength(2);
  });

  it("protects him during airborne and early slide, and becomes vulnerable during prone recovery", () => {
    const f = quiet();
    advance(f, orders(f, { dodge: true }));
    let safeSteps = 0;
    let vulnSteps = 0;
    while (f.hero.diving !== null) {
      if (f.hero.diving.t <= DIVE.safe) {
        expect(isSafe(f.hero), `safe at ${f.hero.diving.t}`).toBe(true);
        safeSteps++;
      } else {
        expect(isSafe(f.hero), `vulnerable at ${f.hero.diving.t}`).toBe(false);
        vulnSteps++;
      }
      run(f, STEP);
    }
    expect(safeSteps * STEP).toBeGreaterThan(0.45);
    expect(vulnSteps * STEP).toBeGreaterThan(0.5);
    expect(isSafe(f.hero)).toBe(false);
  });

  it("allows 360-degree mid-air and prone aiming and firing with lowered muzzle, while blocking reload and sprint", () => {
    const f = quiet();
    const block = place(f, 0, 7);
    const standMuzzleY = muzzleOf(f.hero)[1];
    advance(f, orders(f, { right: 1, dodge: true }));
    // Mid-air aiming and firing.
    run(f, 0.2, { aim: true, sprint: true });
    expect(f.hero.diving?.phase).toBe("air");
    expect(f.hero.aiming).toBe(true);
    expect(f.hero.sprinting).toBe(false);
    advance(f, orders(f, { ...at(f, [block.x, 0.7, block.z]), aim: true, fire: true }));
    expect(f.fired).toBe(1);
    // Prone firing with lowered muzzle and blocked reload.
    run(f, 0.6);
    expect(f.hero.diving?.phase).toBe("prone");
    expect(muzzleOf(f.hero)[1]).toBeLessThan(standMuzzleY - 0.7);
    advance(f, orders(f, { reload: true }));
    expect(f.hero.reloading).toBe(0);
    advance(f, orders(f, { fire: true }));
    expect(f.fired).toBe(2);
  });

  it("engages bullet-time paceOf during launch/air/slide and eases back to 1 on recovery", () => {
    const f = quiet();
    expect(paceOf(f)).toBe(1);
    advance(f, orders(f, { dodge: true }));
    run(f, 0.25);
    expect(paceOf(f)).toBeCloseTo(DIVE.pace, 2);
    run(f, 0.35);
    expect(paceOf(f)).toBeCloseTo(DIVE.pace, 2);
    run(f, 0.45); // into recover
    expect(paceOf(f)).toBeGreaterThan(DIVE.pace + 0.1);
    expect(paceOf(f)).toBeLessThan(1);
    run(f, DIVE.total - 0.9);
    expect(f.hero.diving).toBeNull();
    expect(paceOf(f)).toBe(1);
  });

  it("goes through a leap unhurt; whoever stands still is hit once", () => {
    const still = quiet();
    place(still, 0, 1.6, { mood: "windup", t: 0 });
    run(still, 1.2);
    expect(still.hero.health).toBe(HERO.health - TUNE.block.damage);

    const quick = quiet();
    const block = place(quick, 0, 1.6, { mood: "windup", t: 0 });
    while (block.mood === "windup") run(quick, STEP);
    advance(quick, orders(quick, { right: 1, dodge: true }));
    run(quick, 0.6);
    expect(quick.hero.health).toBe(HERO.health);
  });

  it("drains 0.5 per slow-mo dive so 2 consecutive slow-mo dives empty the bar, and a 3rd dives & shoots without slow-mo", () => {
    const f = quiet();
    const diving = (): DiveState | null => f.hero.diving;
    expect(f.hero.diveBar).toBe(DIVE_BAR.max);

    // Dive #1: starts at 1.0, drains smoothly to exact 0.5.
    advance(f, orders(f, { dodge: true }));
    expect(diving()?.slowMo).toBe(true);
    run(f, DIVE.slide / 2);
    expect(f.hero.diveBar).toBeLessThan(DIVE_BAR.max);
    expect(f.hero.diveBar).toBeGreaterThan(DIVE_BAR.cost);
    expect(divePaceOf(diving())).toBeCloseTo(DIVE.pace, 2);
    while (diving() !== null) run(f, STEP);
    expect(f.hero.diveBar).toBe(0.5);

    // Cooldown pauses passive refill; Dive #2 triggered immediately starts at 0.5 with slow-mo and drains to exact 0.
    while (f.hero.dodgeWait > 0) {
      expect(f.hero.diveBar).toBe(0.5);
      advance(f, orders(f, { dodge: true }));
    }
    expect(diving()?.slowMo).toBe(true);
    expect(f.hero.diveBar).toBeLessThan(0.5);
    while (diving() !== null) run(f, STEP);
    expect(f.hero.diveBar).toBe(0);

    // Dive #3 with empty bar: still dives all 5 phases, aims, and shoots mid-air & prone at 1.0x speed with zero bar cost.
    const target = place(f, 0, 9, { health: 999 });
    while (f.hero.dodgeWait > 0) advance(f, orders(f, { right: 1, dodge: true }));
    expect(diving()).not.toBeNull();
    expect(diving()?.slowMo).toBe(false);
    expect(divePaceOf(diving())).toBe(1);
    expect(paceOf(f)).toBe(1);
    const startX = f.hero.x;
    const phases = new Set<string>();
    let firedAir = false;
    let firedProne = false;
    while (diving() !== null) {
      const cur = diving()!;
      phases.add(cur.phase);
      expect(divePaceOf(cur)).toBe(1);
      expect(paceOf(f)).toBe(1);
      if (cur.phase === "air" && !firedAir) {
        firedAir = true;
        advance(f, orders(f, { ...at(f, [target.x, 0.7, target.z]), aim: true, fire: true }));
        expect(f.hero.aiming).toBe(true);
      } else if (cur.phase === "prone" && !firedProne) {
        firedProne = true;
        advance(f, orders(f, { ...at(f, [target.x, 0.7, target.z]), fire: true }));
      } else {
        run(f, STEP);
      }
    }
    expect(Math.abs(f.hero.x - startX)).toBeGreaterThan(3.2);
    expect([...phases]).toEqual(["launch", "air", "slide", "prone", "recover"]);
    expect(f.fired).toBe(2);
    expect(f.hero.diveBar).toBe(0);
  });

  it("refills diveBar slowly over time off cooldown and re-enables slow-mo once >= 0.5", () => {
    const f = quiet();
    f.hero.diveBar = 0;
    // Wait 5 s -> ~0.225 (still below 0.5, not slow-mo yet).
    run(f, 5);
    expect(f.hero.diveBar).toBeCloseTo(5 * DIVE_BAR.refillPerSec, 3);
    expect(f.hero.diveBar).toBeLessThan(DIVE_BAR.cost);

    // Wait enough to pass 0.5 (~7 more seconds -> ~0.54).
    run(f, 7);
    expect(f.hero.diveBar).toBeGreaterThanOrEqual(DIVE_BAR.cost);
    advance(f, orders(f, { dodge: true }));
    expect(f.hero.diving?.slowMo).toBe(true);
    expect(divePaceOf(f.hero.diving)).toBeLessThan(1);

    // Clamps cleanly at 1.0 after long idle time.
    while (f.hero.diving !== null) run(f, STEP);
    run(f, 30);
    expect(f.hero.diveBar).toBe(DIVE_BAR.max);
  });

  it("refills diveBar on enemy kills (standard and heavy) and caps at 1.0", () => {
    const f = quiet();
    f.hero.diveBar = 0;
    const foe = place(f, 0, 5, { kind: "intruder", health: 10 });
    advance(f, orders(f, { ...at(f, [foe.x, 0.7, foe.z]), fire: true }));
    expect(f.blocks).toHaveLength(0);
    expect(f.hero.diveBar).toBeCloseTo(DIVE_BAR.killGain + DIVE_BAR.refillPerSec * STEP, 5);

    // Heavy foe (Pursuer) awards heavyKillGain.
    f.hero.diveBar = 0.1;
    f.hero.cool = 0;
    const heavy = place(f, 0, 5, { kind: "pursuer", health: 5, heading: 0 });
    advance(f, orders(f, { ...at(f, [heavy.x, 1.2, heavy.z]), fire: true }));
    expect(f.blocks).toHaveLength(0);
    expect(f.hero.diveBar).toBeCloseTo(0.1 + DIVE_BAR.heavyKillGain + DIVE_BAR.refillPerSec * STEP, 5);

    // Caps at 1.0.
    f.hero.diveBar = 0.9;
    f.hero.cool = 0;
    const last = place(f, 0, 5, { kind: "intruder", health: 5 });
    advance(f, orders(f, { ...at(f, [last.x, 0.7, last.z]), fire: true }));
    expect(f.hero.diveBar).toBe(DIVE_BAR.max);
  });
});

describe("the sprint", () => {
  it("runs noticeably faster than normal forward and forward-diagonally, but not backwards, sideways or standing", () => {
    const jog = quiet();
    run(jog, 1, { ahead: 1 });
    const sprint = quiet();
    run(sprint, 1, { ahead: 1, sprint: true });
    expect(sprint.hero.sprinting).toBe(true);
    expect(Math.hypot(sprint.hero.vx, sprint.hero.vz)).toBeGreaterThan(HERO.run + 1.5);
    expect(Math.hypot(sprint.hero.vx, sprint.hero.vz)).toBeCloseTo(HERO.sprint, 1);
    expect(sprint.hero.z).toBeGreaterThan(jog.hero.z + 1.3);

    // Forward-diagonal works.
    const diag = quiet();
    run(diag, 0.8, { ahead: 1, right: 1, sprint: true });
    expect(diag.hero.sprinting).toBe(true);
    expect(Math.hypot(diag.hero.vx, diag.hero.vz)).toBeGreaterThan(HERO.run + 1.5);

    // Backward, pure strafe, and standing still never sprint.
    for (const dir of [{ ahead: -1 }, { ahead: -1, right: 1 }, { right: 1 }, { right: -1 }, {}]) {
      const f = quiet();
      run(f, 0.5, { ...dir, sprint: true });
      expect(f.hero.sprinting, JSON.stringify(dir)).toBe(false);
      expect(Math.hypot(f.hero.vx, f.hero.vz)).toBeLessThanOrEqual(HERO.run + 0.05);
    }
  });

  it("cancels cleanly when aiming, firing, reloading, dodging, casting, tangled, diving or stopping", () => {
    // Aiming cancels sprint and slows to aimed speed.
    const aim = quiet();
    run(aim, 0.6, { ahead: 1, sprint: true });
    expect(aim.hero.sprinting).toBe(true);
    advance(aim, orders(aim, { ahead: 1, sprint: true, aim: true }));
    expect(aim.hero.sprinting).toBe(false);
    expect(aim.hero.aiming).toBe(true);
    run(aim, 0.4, { ahead: 1, sprint: true, aim: true });
    expect(Math.hypot(aim.hero.vx, aim.hero.vz)).toBeCloseTo(HERO.aimed, 1);

    // Firing cancels sprint immediately, still fires, stays out during cooldown, then resumes.
    const fire = quiet();
    run(fire, 0.6, { ahead: 1, sprint: true });
    advance(fire, orders(fire, { ahead: 1, sprint: true, fire: true }));
    expect(fire.hero.sprinting).toBe(false);
    expect(fire.fired).toBe(1);
    advance(fire, orders(fire, { ahead: 1, sprint: true }));
    expect(fire.hero.sprinting).toBe(false); // weapon cooldown still active
    run(fire, TUNE.gun.every + STEP, { ahead: 1, sprint: true });
    expect(fire.hero.sprinting).toBe(true);

    // Reloading cancels sprint when magazine is not full, and resumes once loaded.
    const reload = quiet();
    reload.hero.shots = 2;
    run(reload, 0.4, { ahead: 1, sprint: true });
    expect(reload.hero.sprinting).toBe(true);
    advance(reload, orders(reload, { ahead: 1, sprint: true, reload: true }));
    expect(reload.hero.sprinting).toBe(false);
    expect(reload.hero.reloading).toBeGreaterThan(0);
    run(reload, TUNE.gun.reload + STEP, { ahead: 1, sprint: true });
    expect(reload.hero.reloading).toBe(0);
    expect(reload.hero.sprinting).toBe(true);

    // Dodging cancels sprint immediately.
    const dodge = quiet();
    run(dodge, 0.4, { ahead: 1, sprint: true });
    advance(dodge, orders(dodge, { ahead: 1, sprint: true, dodge: true }));
    expect(dodge.hero.sprinting).toBe(false);
    expect(dodge.hero.dodging).not.toBeNull();

    // Casting a spell cancels sprint.
    const spell = quiet();
    run(spell, 0.4, { ahead: 1, sprint: true });
    advance(spell, orders(spell, { ahead: 1, sprint: true, cast: "sight" }));
    expect(spell.hero.casting).not.toBeNull();
    expect(spell.hero.sprinting).toBe(false);

    // Tangled or active dive hook blocks sprint.
    const blocked = quiet();
    blocked.hero.tangled = 0.5;
    advance(blocked, orders(blocked, { ahead: 1, sprint: true }));
    expect(blocked.hero.sprinting).toBe(false);
    blocked.hero.tangled = 0;
    blocked.hero.diving = { t: 0.1, dx: 0, dz: 1, step: "forward", launchYaw: 0, y: 0.3, phase: "air" };
    advance(blocked, orders(blocked, { ahead: 1, sprint: true }));
    expect(blocked.hero.sprinting).toBe(false);

    // Stopping cancels sprint cleanly.
    const stop = quiet();
    run(stop, 0.6, { ahead: 1, sprint: true });
    advance(stop, orders(stop, { ahead: 0, sprint: true }));
    expect(stop.hero.sprinting).toBe(false);

    // Single-shot auto-reload (Telescope) never overlaps with sprinting on the reload-start tick.
    const scope = quiet();
    scope.hero.weapon = "telescope";
    scope.hero.shots = 1;
    advance(scope, orders(scope, { ahead: 1, sprint: true, fire: true }));
    expect(scope.hero.shots).toBe(0);
    for (let i = 0; i < Math.ceil(TUNE.gun.reload / STEP); i++) {
      advance(scope, orders(scope, { ahead: 1, sprint: true }));
      if (scope.hero.reloading > 0) expect(scope.hero.sprinting).toBe(false);
    }
  });
});

describe("the blocks", () => {
  it("lets two attack at a time while the others wait", () => {
    const f = quiet();
    for (let i = 0; i < 6; i++) place(f, Math.sin(i) * 5, Math.cos(i) * 5, { mood: "chase", t: 0 });
    let most = 0;
    for (let i = 0; i < 60 * 8; i++) {
      f.hero.health = 100;
      run(f, STEP);
      most = Math.max(most, f.blocks.filter(({ mood }) => mood === "windup" || mood === "lunge").length);
    }
    expect(most).toBe(ATTACKERS);
  });

  it("breaks off an attack when its weak spot is hit, but not for a shot at the body", () => {
    for (const [up, mood] of [[HEAD, "stagger"], [0.7, "windup"]] as const) {
      const f = quiet();
      const block = place(f, 0, 4, { mood: "windup", t: 0 });
      advance(f, orders(f, { ...at(f, [0, up, 4]), fire: true }));
      expect(block.mood).toBe(mood);
    }
  });

  it("rises far from him, more and more of them, up to a limit", () => {
    const f = createFight(3);
    for (let i = 0; i < 60 * 20; i++) {
      f.hero.health = 100;
      const known = f.blocks.length;
      run(f, STEP);
      if (f.blocks.length <= known) continue;
      const { x, z } = f.blocks.at(-1)!;
      expect(Math.hypot(x - f.hero.x, z - f.hero.z)).toBeGreaterThanOrEqual(TUNE.crowd.clear);
    }
    expect(f.blocks).toHaveLength(TUNE.crowd.first);
    expect(crowdOf(5)).toBe(TUNE.crowd.first + 1);
    expect(crowdOf(500)).toBe(TUNE.crowd.most);
  });
});

describe("the fight", () => {
  it("keeps everybody on the floor and out of the posts", () => {
    const f = createFight(7);
    for (let i = 0; i < 60 * 40; i++) {
      f.hero.health = 100;
      run(f, STEP, { ahead: Math.sin(i / 90), right: Math.cos(i / 70), yaw: i / 200, dodge: i % 80 === 0 });
      for (const { x, z } of [f.hero, ...f.blocks]) {
        expect(Math.hypot(x, z)).toBeLessThan(FLOOR);
        for (const post of POSTS) expect(Math.hypot(x - post.x, z - post.z)).toBeGreaterThan(post.r + 0.3);
      }
    }
  });

  it("ends when his health is gone, and is the same every time it is played the same way", () => {
    const play = (): Fight => {
      const f = createFight(5);
      run(f, 90);
      return f;
    };
    const [a, b] = [play(), play()];
    expect(a.over).toBe(true);
    expect(kinds(a).at(-1)).toBe("over");
    expect(a.time).toBe(b.time);
    expect(a.hero).toEqual(b.hero);
  });
});

describe("the nightmares", () => {
  it("can be hit at the weak spot, each at its own", () => {
    for (const kind of ["intruder", "teeth", "phone"] as const) {
      const f = quiet();
      const block = place(f, 0, 5, { kind, health: 999 });
      const [up, out] = shapeOf(block);
      run(f, STEP, { ...at(f, [0, up, 5 - out]), fire: true });
      expect(shots(f), kind).toEqual(["weak"]);
      expect(block.health).toBe(999 - TUNE.gun.damage * TUNE.gun.weak);
    }
  });

  it("takes the weak spot along when it moves, and shows it to one side only", () => {
    const f = quiet();
    const block = place(f, 0, 5, { kind: "phone", health: 999, mood: "stagger", t: 0.6 });
    const [up, out] = shapeOf(block);
    expect(up).toBeLessThan(0.6); // it lies on the floor
    run(f, STEP, { ...at(f, [0, up, 5 - out]), fire: true });
    expect(shots(f)).toEqual(["weak"]);
    const g = quiet();
    const turned = place(g, 0, 5, { kind: "intruder", health: 999, heading: 0, mood: "rest", t: 0 });
    const [high, ahead] = shapeOf(turned);
    run(g, STEP, { ...at(g, [0, high, 5 + ahead]), fire: true });
    expect(shots(g)).toEqual(["block"]);
  });

  const PLATE = shapeAt("pursuer", { act: "idle", t: null })[0];
  it("wears iron in front and is open behind, if it is the Pursuer", () => {
    const loses = (heading: number, up: number): number => {
      const f = quiet();
      const block = place(f, 0, 5, { kind: "pursuer", health: 200, heading });
      run(f, STEP, { ...at(f, [0, up, 5]), fire: true });
      return 200 - block.health;
    };
    expect(loses(Math.PI, 1.2)).toBeCloseTo(TUNE.gun.damage * PURSUER.front);
    expect(loses(Math.PI, PLATE)).toBeCloseTo(TUNE.gun.damage * PURSUER.front);
    expect(loses(0, PLATE)).toBe(TUNE.gun.damage * TUNE.gun.weak);
  });

  it("kneels after a charge that missed, and not after one that struck", () => {
    for (const [x, kneels] of [[0, false], [3, true]] as const) {
      const f = quiet();
      const block = place(f, 0, 7, { kind: "pursuer", mood: "windup", t: KINDS.pursuer.windup });
      f.hero.x = x;
      run(f, STEP);
      block.heading = Math.PI;
      while (block.mood === "lunge") run(f, STEP);
      expect(block.rests).toBe(kneels ? PURSUER.kneel : KINDS.pursuer.rest);
      expect(f.hero.health < 100).toBe(!kneels);
    }
  });

  it("sends a ring of sound that hurts who stands still, misses who steps aside, and stops at a tall post", () => {
    const f = quiet();
    place(f, 0, 7, { kind: "phone", mood: "windup", t: KINDS.phone.windup });
    run(f, 1);
    expect(f.hero.health).toBe(100 - KINDS.phone.damage);
    expect(f.rings).toHaveLength(0);
    const g = quiet();
    place(g, 0, 7, { kind: "phone", mood: "windup", t: KINDS.phone.windup });
    run(g, 1.5, { right: 1 });
    expect(g.hero.health).toBe(100);
    const post = POSTS.find(({ h }) => h > 2)!;
    const h = quiet();
    h.rings.push({ x: post.x * 1.15, z: post.z * 1.15, was: { x: 0, z: 0 }, heading: Math.atan2(-post.x, -post.z), t: 0 });
    run(h, 0.5);
    expect(h.rings).toHaveLength(0);
  });

  it("come mixed in a long fight, with never more than two attackers up close and one from afar", () => {
    const f = createFight(9, true);
    const seen = new Set<string>();
    for (let i = 0; i < 60 * 90; i++) {
      f.hero.health = 100;
      advance(f, orders(f));
      if (i % 90 === 0) {
        const old = f.blocks.find(({ mood }) => mood !== "rise");
        if (old) {
          f.blocks.splice(f.blocks.indexOf(old), 1);
          f.felled++;
        }
      }
      f.blocks.forEach(({ kind }) => seen.add(kind));
      const busy = f.blocks.filter(({ mood }) => mood === "windup" || mood === "lunge");
      expect(busy.filter(({ kind }) => kind !== "phone").length).toBeLessThanOrEqual(ATTACKERS);
      expect(busy.filter(({ kind }) => kind === "phone").length).toBeLessThanOrEqual(1);
      expect(f.blocks.filter(({ kind }) => kind === "pursuer").length).toBeLessThanOrEqual(1);
      for (const { x, z } of f.blocks) expect(Math.hypot(x, z)).toBeLessThan(FLOOR);
    }
    expect([...seen].sort()).toEqual(["intruder", "phone", "pursuer", "teeth"]);
  });
});

describe("arena AI coordination and steering", () => {
  it("steers chasing blocks around a blocking post instead of stalling against it", () => {
    const f = quiet();
    const post = POSTS.find(({ h }) => h > 2)!;
    const out = Math.hypot(post.x, post.z);
    const [ux, uz] = [post.x / out, post.z / out];
    f.hero.x = post.x - ux * 2.5;
    f.hero.z = post.z - uz * 2.5;
    const block = place(f, post.x + ux * 2.6, post.z + uz * 2.6, { kind: "intruder", mood: "chase", t: 0 });
    for (let i = 0; i < 60 * 3; i++) {
      f.hero.health = 100;
      run(f, STEP);
      if (Math.hypot(block.x - f.hero.x, block.z - f.hero.z) < KINDS.intruder.near) break;
    }
    expect(Math.hypot(block.x - f.hero.x, block.z - f.hero.z)).toBeLessThan(KINDS.intruder.near + 0.5);
  });

  it("spreads waiting blocks across multiple angular sectors around the hero instead of clumping", () => {
    const f = quiet();
    // Place 6 blocks near the same side (+z); 2 may engage, the waiting blocks should spread around the 8 slots.
    for (let i = 0; i < 6; i++) place(f, (i - 2.5) * 0.8, 5.5, { kind: "intruder", mood: "chase", t: 0 });
    for (let i = 0; i < 60 * 4; i++) {
      f.hero.health = 100;
      run(f, STEP);
    }
    const sectors = new Set(
      f.blocks.map((b) => {
        const ang = Math.atan2(b.x - f.hero.x, b.z - f.hero.z);
        return Math.round(((ang + Math.PI * 2) % (Math.PI * 2)) / (Math.PI / 4)) % 8;
      }),
    );
    expect(sectors.size).toBeGreaterThanOrEqual(4);
    expect(Object.keys(f.slots ?? {}).length).toBeGreaterThan(0);
  });

  it("staggers melee attacks with the cadence buffer without exceeding ATTACKERS", () => {
    const f = quiet();
    for (let i = 0; i < 4; i++) place(f, Math.sin(i * 1.2) * 1.8, Math.cos(i * 1.2) * 1.8, { kind: "intruder", mood: "chase", t: 0 });
    const windupTimes: number[] = [];
    let maxAttacking = 0;
    for (let i = 0; i < 60 * 3; i++) {
      f.hero.health = 100;
      const before = f.events.length;
      run(f, STEP);
      for (const ev of f.events.slice(before)) {
        if (ev.kind === "windup") windupTimes.push(f.time);
      }
      const attacking = f.blocks.filter(({ mood }) => mood === "windup" || mood === "lunge").length;
      maxAttacking = Math.max(maxAttacking, attacking);
    }
    expect(maxAttacking).toBe(ATTACKERS);
    expect(windupTimes.length).toBeGreaterThanOrEqual(2);
    expect(windupTimes[1]! - windupTimes[0]!).toBeGreaterThanOrEqual(0.2);
  });

  it("prioritizes foreground melee attackers over off-screen peers behind the banisher", () => {
    const f = quiet();
    f.hero.yaw = 0; // looking toward +z
    const behind = place(f, 0, -2.8, { kind: "intruder", mood: "chase", t: 0 });
    const front = place(f, 0, 2.0, { kind: "intruder", mood: "chase", t: 0 });
    run(f, STEP);
    expect(front.mood).toBe("windup");
    expect(behind.mood).toBe("chase");
  });

  it("flips waiting block.side when lateral orbit is crowded by the arena rim", () => {
    const f = quiet();
    f.hero.x = FLOOR - 4.2;
    f.hero.z = 0;
    // Place 2 closer attackers so this block waits, positioned near the +x rim with side pointing outward.
    place(f, f.hero.x - 1.5, 0, { kind: "intruder", mood: "windup", t: 0 });
    place(f, f.hero.x - 1.5, 1.2, { kind: "intruder", mood: "windup", t: 0 });
    const waiter = place(f, f.hero.x, -4.4, { kind: "intruder", mood: "chase", t: 0, side: -1 });
    run(f, STEP);
    expect(waiter.side).toBe(1);
  });

  it("enforces post-lunge cadence buffer even when no other attacker is active", () => {
    const f = quiet();
    const attacker = place(f, 0, 1.8, { kind: "intruder", mood: "lunge", t: KINDS.intruder.lunge - STEP * 0.5 });
    const waiter = place(f, 0.5, 1.8, { kind: "intruder", mood: "chase", t: 0.5 });
    run(f, STEP);
    expect(attacker.mood).toBe("rest");
    expect(f.nearCadence).toBeGreaterThan(0.2);
    expect(waiter.mood).toBe("chase");
    run(f, 0.3);
    expect(waiter.mood).toBe("windup");
  });
});
