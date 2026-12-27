// @vitest-environment happy-dom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { PATIENT_IDS } from "../../../game/campaign/story";
import { TOWNSPERSON_IDS } from "../../../game/campaign/townspeople";
import { NIGHTS, type NeighbourId } from "../../../game/campaign/nights";
import type { Standing, TownStage, TownStageOptions, TownState } from "../town-stage";
import { stageDream } from "./dreams";
import type { Footstep } from "./hearing";
import { solidsWith, spotOf } from "./layout";
import { type CameraShot, clearance, HERO_RADIUS, pushOut, turnTo } from "./motion";
import type { Place, PoseInput } from "./pose";
import { createTownStage } from "./stage";
import { STROLLS } from "./strolls";

/** The stage with everything that needs a graphics card replaced by notes of what was asked of it. */
const { drawn, arranged, shown, lights, rooms, HAT, NAMES } = vi.hoisted(() => ({
  /** Whether each room of a dream is in the picture, in the order they were built. */
  rooms: [] as boolean[],
  lights: { awake: 1, glasses: [] as { at: unknown }[] },
  drawn: [] as { shot: CameraShot; time: number; fade: number; dawn: number }[],
  arranged: {} as Record<string, boolean>,
  /** Where the picture has the hat and everybody's name. */
  HAT: { x: 1000, y: 300, ahead: true },
  NAMES: { mariam: { x: 400.37, y: 300.81, ahead: true }, kamal: { x: 700, y: 310, ahead: true } } as Record<string, { x: number; y: number; ahead: boolean }>,
  shown: {} as Record<string, { place: Place; input: PoseInput; visible: boolean }>,
}));
vi.mock("./view", () => ({
  createView: async () => ({
    canvas: Object.assign(document.createElement("canvas"), { width: 1280, height: 720 }), lost: false, shared: {}, scene: {}, feet: [],
    resize() {}, dispose() {}, warmUp: async () => {}, project: ([x, , z]: number[]) => {
      // The middle of the hat, and the side of its brim.
      const off = shown.banisher ? Math.hypot(x! - shown.banisher.place.x, z! - shown.banisher.place.z) : 9;
      if (off < 0.3) return { ...HAT, x: HAT.x + (off < 0.01 ? 0 : 30) };
      const who = Object.keys(shown).find((id) => shown[id]!.place.x === x && shown[id]!.place.z === z)!;
      // Whoever has no place here is seen at one of their own, which moves with them.
      return NAMES[who] ?? { x: 640 + x! * 4, y: 200 + z! * 4, ahead: true };
    },
    awake: (share: number) => (lights.awake = share),
    prop: () => {
      const glass = { at: null as unknown };
      lights.glasses.push(glass);
      return { put: (at: unknown) => (glass.at = at) };
    },
    elsewhere: () => {
      const room = rooms.push(false) - 1;
      return (inPicture: boolean) => (rooms[room] = inPicture);
    },
    arrange: (patient: string, settled: boolean) => (arranged[patient] = settled),
    draw: (shot: CameraShot, time: number, fade: number, _fall: number, dawn: number) => drawn.push({ shot, time, fade, dawn }),
  }),
}));
vi.mock("./people-view", () => ({
  standIn: () => ({ meshes: [], dispose() {} }),
  addPerson: async (_view: unknown, who: string) => ({
    show: (place: Place, input: PoseInput) => (shown[who] = { visible: shown[who]?.visible ?? true, place, input }),
    setVisible: (visible: boolean) => shown[who] && (shown[who].visible = visible),
    withdraw: () => shown[who] && (shown[who].visible = false),
    grip: () => [0, 1, 0],
    dispose() {},
  }),
}));

const town = (people: Partial<Record<NeighbourId, Standing>>, dawn = 0): TownState =>
  ({ people: { ...(Object.fromEntries(NIGHTS.map(({ who }) => [who, "later"])) as TownState["people"]), ...people }, dawn, awake: 1, lamp: true });
const HEALED = town({ mariam: "rests", kamal: "agreed" }, 0.3);
let stage: TownStage;
let frames: FrameRequestCallback[];
let now: number;
let still: boolean;
let onTalk: ReturnType<typeof vi.fn<TownStageOptions["onTalk"]>>;
let met: string[];
let steps: Footstep[];

const run = (seconds: number): void => {
  for (let t = 0; t < seconds; t += 1 / 60) {
    now += 1000 / 60;
    for (const frame of frames.splice(0)) frame(now);
  }
};
const rest = (): string => shown.mariam!.input.rest;
const open = async (): Promise<void> => {
  const root = document.createElement("div");
  document.body.replaceChildren(root);
  [onTalk, steps, met] = [vi.fn(), [], []];
  stage = (await createTownStage({ root, onTalk, onStep: (step) => steps.push(step), onApproach: (who) => met.push(who) }))!;
};

beforeEach(async () => {
  [frames, now, still] = [[], 0, false];
  drawn.length = 0;
  vi.stubGlobal("requestAnimationFrame", (frame: FrameRequestCallback) => frames.push(frame));
  vi.stubGlobal("cancelAnimationFrame", () => (frames = []));
  vi.stubGlobal("matchMedia", () => ({ matches: still, addEventListener() {}, removeEventListener() {} }));
  await open();
});
afterEach(() => {
  stage.dispose();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe("a patient who has just been healed", () => {
  const wake = (): void => {
    stage.resume(HEALED, { beside: "mariam", hold: true });
    stage.focus("mariam");
    run(3);
  };

  it("looks as before until the town settles, then changes in the dark", () => {
    wake();
    expect(rest()).toBe("clasp");
    expect(arranged).toEqual({ mariam: false, kamal: false });
    const standing = drawn.at(-1)!.shot.eye[1];
    drawn.length = 0;
    stage.settle("mariam");
    run(1);
    expect(rest()).toBe("lap");
    expect(arranged).toEqual({ mariam: true, kamal: false });
    expect(Math.max(...drawn.map(({ fade }) => fade))).toBe(1);
    expect(drawn.at(-1)!.fade).toBe(0);
    // The picture cuts to all of her while it is dark, and back to her face when she speaks.
    for (const [i, { shot }] of drawn.entries()) if (i > 0 && shot.eye[2] !== drawn[i - 1]!.shot.eye[2]) expect(drawn[i]!.fade).toBe(1);
    expect(shown.banisher!.visible).toBe(false);
    expect(TOWNSPERSON_IDS.some((id) => shown[id]!.visible), "nobody passes before what has changed").toBe(false);
    stage.speak("mariam");
    run(0.1);
    expect(TOWNSPERSON_IDS.some((id) => shown[id]!.visible)).toBe(true);
    expect(standing - drawn.at(-1)!.shot.eye[1]).toBeCloseTo(spotOf("mariam", false).headY - spotOf("mariam", true).headY);
    stage.speak("banisher");
    run(0.1);
    expect(shown.banisher!.visible).toBe(true);
  });

  it("is settled from the start on every later visit", () => {
    stage.resume(HEALED);
    run(0.1);
    expect(rest()).toBe("lap");
    expect(drawn.at(-1)!.dawn).toBeGreaterThan(0);
    stage.settle("mariam");
    run(1);
    expect(rest()).toBe("lap");
  });

  it("has her head beside the banisher, low as it is, whenever he can talk to her", () => {
    /** Metres by which the banisher is out of the line from the camera to her. */
    const clear = (): number => {
      const { eye } = drawn.at(-1)!.shot;
      const [he, she] = [shown.banisher!.place, shown.mariam!.place];
      const [dx, dz] = [she.x - eye[0], she.z - eye[2]];
      return Math.abs((he.x - eye[0]) * dz - (he.z - eye[2]) * dx) / Math.hypot(dx, dz);
    };
    stage.resume(HEALED, { beside: "mariam" });
    run(0.1);
    // Half as wide as his coat, where the line passes it, and as her head.
    expect(clear()).toBeGreaterThan(0.3 + 0.07);
    stage.focus("mariam");
    run(2);
    drawn.length = 0;
    stage.focus(null);
    run(2);
    expect(clear()).toBeGreaterThan(0.3 + 0.07);
    const jumps = drawn.slice(1).map(({ shot }, i) => Math.hypot(...shot.eye.map((v, axis) => v - drawn[i]!.shot.eye[axis]!)));
    expect(Math.max(...jumps)).toBeLessThan(0.2);
  });

  it("settles without a town to look at, and only when held", () => {
    stage.settle("mariam");
    wake();
    stage.settle("kamal");
    run(1);
    expect(arranged).toEqual({ mariam: false, kamal: false });
    stage.suspend();
    stage.settle("mariam");
    expect(arranged).toEqual({ mariam: true, kamal: false });
  });

  it("is settled at once when the town stops in the middle of the change", () => {
    wake();
    stage.settle("mariam");
    run(0.05);
    stage.suspend();
    expect(arranged.mariam).toBe(true);
  });

  it("changes without a blink of the picture when motion is unwelcome", async () => {
    stage.dispose();
    still = true;
    await open();
    wake();
    drawn.length = 0;
    stage.settle("mariam");
    run(1);
    expect(rest()).toBe("lap");
    expect(Math.max(...drawn.map(({ fade }) => fade))).toBe(0);
  });
});

describe("the light during a talk", () => {
  const NEW = town({ mariam: "waiting", kamal: "waiting" });
  const amount = ({ shot }: { shot: CameraShot }): number => shot.lit?.amount ?? 0;
  const lit = (): NonNullable<CameraShot["lit"]> => drawn.at(-1)!.shot.lit!;
  /** How far the light is from somebody's head, seen from above. */
  const off = (who: string): number => Math.hypot(lit().at[0] - shown[who]!.place.x, lit().at[2] - shown[who]!.place.z);

  it("moves to the patient with the first camera move, and leaves as smoothly", () => {
    stage.resume(NEW);
    run(0.5);
    expect(amount(drawn.at(-1)!)).toBe(0);
    for (const [who, from, to] of [["kamal", 0, 1], [null, 1, 0]] as const) {
      drawn.length = 0;
      stage.focus(who);
      run(1.2);
      const amounts = [from, ...drawn.map(amount)];
      expect(amounts.at(-1)).toBe(to);
      for (const [i, now] of amounts.slice(1).entries()) {
        const step = (now - amounts[i]!) * (to - from);
        expect(step).toBeGreaterThanOrEqual(0);
        expect(step).toBeLessThan(0.05);
      }
      if (who) expect(off(who)).toBeLessThan(0.3);
    }
  });

  it("is on whoever speaks, the banisher included", () => {
    stage.resume(NEW);
    stage.focus("mariam");
    run(1.2);
    for (const who of ["banisher", "mariam"] as const) {
      stage.speak(who);
      run(0.1);
      expect(amount(drawn.at(-1)!)).toBe(1);
      expect(off(who)).toBeLessThan(0.3);
    }
  });

  it("finds everybody who can be stopped in the street", () => {
    for (const id of TOWNSPERSON_IDS) {
      stage.resume(NEW);
      run(0.2);
      stage.focus(id);
      run(4);
      expect(amount(drawn.at(-1)!), id).toBe(1);
      expect(off(id), id).toBeLessThan(0.5);
      expect(Math.abs(lit().at[1] - (shown[id]!.place.y + STROLLS[id].eyes)), id).toBeLessThan(0.6);
    }
  });

  it("is everywhere again while the town shows what a healing changed", () => {
    stage.resume(HEALED, { beside: "mariam", hold: true });
    stage.focus("mariam");
    run(2);
    expect(amount(drawn.at(-1)!)).toBe(1);
    stage.settle("mariam");
    run(1);
    expect(amount(drawn.at(-1)!)).toBe(0);
  });

  it("changes at once when motion is unwelcome", async () => {
    stage.dispose();
    still = true;
    await open();
    stage.resume(NEW);
    run(0.1);
    drawn.length = 0;
    stage.focus("kamal");
    run(0.1);
    expect(drawn.map(amount).every((now) => now === 1)).toBe(true);
    drawn.length = 0;
    stage.focus(null);
    run(0.1);
    expect(drawn.map(amount).every((now) => now === 0)).toBe(true);
  });
});

describe("the people in the street", () => {
  const prompt = (): HTMLButtonElement => document.querySelector(".street__talk")!;
  const press = (code: string, down = true): boolean =>
    window.dispatchEvent(new KeyboardEvent(down ? "keydown" : "keyup", { code, key: code, bubbles: true }));
  /** Walks east from the river until somebody can be spoken to. */
  const meet = (): void => {
    stage.resume(HEALED);
    press("KeyW");
    for (let i = 0; i < 60 && prompt().hidden; i++) run(0.25);
    press("KeyW", false);
    run(0.1);
  };

  it("are all there, and most of them on their feet", () => {
    stage.resume(HEALED);
    run(20);
    const moved = TOWNSPERSON_IDS.filter((id) => {
      const { x, z } = STROLLS[id].path[0]!;
      return Math.hypot(shown[id]!.place.x - x, shown[id]!.place.z - z) > 1;
    });
    expect(moved.length).toBeGreaterThanOrEqual(3);
  });

  it("can be stopped for a word, look at the hero and then walk on", () => {
    meet();
    expect(prompt().hidden).toBe(false);
    expect(prompt().textContent).toContain("Idris");
    prompt().click();
    expect(onTalk).toHaveBeenCalledWith("idris");
    stage.focus("idris");
    run(2);
    const { banisher, idris } = shown;
    const between = Math.atan2(banisher!.place.x - idris!.place.x, banisher!.place.z - idris!.place.z);
    expect(Math.cos(idris!.place.heading - between)).toBeCloseTo(1, 2);
    expect(Math.cos(banisher!.place.heading - between)).toBeCloseTo(-1, 2);
    expect(idris!.input.rest).toBe("hang");
    const to = (who: "idris" | "banisher"): number => {
      const { at } = drawn.at(-1)!.shot;
      return Math.hypot(at[0] - shown[who]!.place.x, at[2] - shown[who]!.place.z);
    };
    expect(to("idris")).toBeLessThan(0.1);
    // Whoever is nearest to the camera is left out of the picture.
    const seen = (): boolean[] => [shown.idris!.visible, shown.banisher!.visible];
    stage.speak("banisher");
    run(0.1);
    expect(to("banisher")).toBeLessThan(0.1);
    expect(seen()).toEqual([false, true]);
    stage.speak("idris");
    run(0.5);
    expect(seen()).toEqual([true, false]);
    expect(idris!.input.talking).toBe(0);
    expect(shown.idris!.input.talking).toBeGreaterThan(0.8);
    const { x, z } = shown.idris!.place;
    stage.focus(null);
    run(30);
    expect(Math.hypot(shown.idris!.place.x - x, shown.idris!.place.z - z)).toBeGreaterThan(2);
  });

  it("leave the talk with a patient alone, however close they pass", () => {
    stage.resume(HEALED, { beside: "kamal" });
    let close = 0;
    for (let t = 0; t < 60; t += 0.1) {
      run(0.1);
      expect(document.querySelector<HTMLElement>(".street")!.dataset.near).toBe("kamal");
      const { x, z } = shown.banisher!.place;
      if (TOWNSPERSON_IDS.some((id) => Math.hypot(shown[id]!.place.x - x, shown[id]!.place.z - z) < 2)) close += 1;
    }
    expect(close).toBeGreaterThan(20);
  });

  it("cannot be walked through", () => {
    meet();
    stage.focus("idris");
    run(1.2);
    stage.focus(null);
    press("KeyW");
    let gap = Infinity;
    for (let i = 0; i < 120; i++) {
      run(1 / 60);
      gap = Math.min(gap, Math.hypot(shown.idris!.place.x - shown.banisher!.place.x, shown.idris!.place.z - shown.banisher!.place.z));
    }
    expect(gap).toBeLessThan(0.8);
    expect(gap).toBeGreaterThan(0.55);
  });

  it("walk with what they carry, on their own feet and at the height of the ground", () => {
    stage.resume(HEALED);
    run(0.1);
    expect(TOWNSPERSON_IDS.map((id) => shown[id]!.input.rest)).toEqual(["tray", "bags", "load", "bench", "behind", "clasp", "blanket"]);
    let [fastest, highest, last] = [0, 0, shown.hamada!.place.y];
    const strides = new Set<number>();
    for (let i = 0; i < 1200; i++) {
      run(1 / 60);
      const { place, input } = shown.hamada!;
      fastest = Math.max(fastest, input.speed);
      strides.add(Math.floor(input.stride * 10));
      highest = Math.max(highest, Math.abs(place.y - last));
      last = place.y;
    }
    expect(fastest).toBeGreaterThan(0.8);
    expect(strides.size).toBe(10);
    // He takes the kerb in this time, and not in one frame.
    expect(highest).toBeGreaterThan(0.005);
    expect(highest).toBeLessThan(0.03);
  });

  it("are heard, quietly, when they pass", () => {
    stage.resume(HEALED);
    run(40);
    const others = steps.filter(({ away }) => away);
    expect(steps.length).toBe(others.length);
    expect(others.length).toBeGreaterThan(5);
    for (const { away } of others) expect(away!.level).toBeLessThan(0.6);
  });

  it("stay where they are when motion is unwelcome", async () => {
    stage.dispose();
    still = true;
    await open();
    stage.resume(HEALED);
    run(0.1);
    const before = TOWNSPERSON_IDS.map((id) => shown[id]!.place);
    run(30);
    expect(TOWNSPERSON_IDS.map((id) => shown[id]!.place)).toEqual(before);
  });
});

describe("the scene by the river", () => {
  const visible = (): string[] => Object.keys(shown).filter((who) => shown[who]!.visible).sort();
  beforeEach(() => (lights.glasses.length = 0));

  it("clears the street for its cast, and gives it back as it was", () => {
    stage.resume(HEALED);
    run(0.5);
    const { x, z } = shown.banisher!.place;
    stage.playRiver(1);
    run(0.1);
    expect(drawn.at(-1)!.fade).toBeGreaterThan(0.5);
    run(4);
    expect(visible()).toEqual(["banisher", "kamal", "mariam"]);
    expect(shown.mariam!.input).toMatchObject({ rest: "glasses" });
    expect(shown.mariam!.input.speed).toBeGreaterThan(1);
    expect(lights.awake).toBeLessThan(1);
    expect(drawn.at(-1)!.fade).toBeLessThan(0.01);
    expect(steps.some(({ away }) => away)).toBe(true);

    stage.resume(HEALED);
    run(0.1);
    expect(visible()).toContain("idris");
    expect(lights.awake).toBe(1);
    expect(lights.glasses.map(({ at }) => at)).toEqual([null, null, null]);
    expect([shown.banisher!.place.x, shown.banisher!.place.z]).toEqual([x, z]);
    expect(document.querySelector<HTMLElement>(".street")!.dataset.scene).toBeUndefined();
  });

  it("plays without the street having been walked, and cuts from line to line", () => {
    stage.playRiver(3);
    run(1);
    expect(document.querySelector<HTMLElement>(".street")!.hidden).toBe(false);
    stage.speak("mariam");
    run(1);
    expect(shown.mariam!.input.talking).toBeGreaterThan(0.8);
    const before = drawn.at(-1)!.shot.eye;
    stage.playRiver(4);
    run(0.05);
    const after = drawn.at(-1)!;
    expect(Math.hypot(...after.shot.eye.map((v, i) => v - before[i]!))).toBeGreaterThan(1);
    expect(after.fade).toBeLessThan(0.2);
    expect(visible()).not.toContain("mariam");
  });

  it("holds still when motion is unwelcome", async () => {
    stage.dispose();
    still = true;
    await open();
    stage.playRiver(1);
    run(0.1);
    const [{ shot }, place] = [drawn.at(-1)!, shown.mariam!.place];
    run(5);
    expect(drawn.at(-1)!.shot).toEqual(shot);
    expect(shown.mariam!.place).toEqual(place);
    expect(shown.mariam!.input.speed).toBeCloseTo(0);
    expect(steps).toEqual([]);
  });
});

describe("a dream that is told", () => {
  const visible = (): string[] => Object.keys(shown).filter((who) => shown[who]!.visible).sort();
  const NEW = town({ mariam: "waiting", kamal: "waiting" });
  beforeEach(() => {
    lights.glasses.length = 0;
    rooms.length = 0;
  });

  it("takes the picture during the answer and gives the talk back as it was", () => {
    stage.resume(NEW, { beside: "mariam" });
    stage.focus("mariam");
    run(2);
    const talk = drawn.at(-1)!.shot;
    expect(rooms).toEqual([]);
    stage.playDream("mariam", 0);
    stage.speak("mariam");
    run(0.1);
    expect(rooms).toEqual([true]);
    expect(drawn.at(-1)!.fade).toBeGreaterThan(0.5);
    run(3);
    expect(visible()).toEqual(["mariam"]);
    expect(lights.glasses.filter(({ at }) => at).length).toBeGreaterThan(1);
    // Her voice is over the picture; her mouth and hands do not follow it.
    expect(shown.mariam!.input).toMatchObject({ rest: "act", talking: expect.closeTo(0, 1) });
    expect(shown.mariam!.input.hands).toBeDefined();
    expect(steps).toEqual([]);

    stage.playDream("mariam", 2);
    run(0.1);
    expect(visible()).toEqual([]);
    expect(drawn.at(-1)!.fade).toBeLessThan(0.3);

    stage.playDream("mariam", null);
    run(2);
    expect(rooms).toEqual([false]);
    expect(lights.glasses.every(({ at }) => !at)).toBe(true);
    expect(visible()).toContain("mariam");
    expect(shown.mariam!.input.rest).toBe("clasp");
    expect(document.querySelector<HTMLElement>(".street")!.dataset.scene).toBeUndefined();
    for (const [i, v] of drawn.at(-1)!.shot.eye.entries()) expect(v).toBeCloseTo(talk.eye[i]!, 1);
  });

  it("builds each room once, and leaves when the player walks away from the talk", () => {
    stage.resume(NEW, { beside: "kamal" });
    stage.focus("kamal");
    for (let i = 0; i < 2; i++) {
      stage.playDream("kamal", 0);
      run(0.5);
      stage.playDream("kamal", null);
      run(0.5);
    }
    expect(rooms).toEqual([false]);
    stage.playDream("kamal", 1);
    stage.focus(null);
    stage.resume(NEW);
    run(0.2);
    expect(rooms).toEqual([false]);
    expect(document.querySelector<HTMLElement>(".street")!.dataset.scene).toBeUndefined();
  });

  it("holds still when motion is unwelcome", async () => {
    stage.dispose();
    still = true;
    await open();
    stage.resume(NEW, { beside: "kamal" });
    stage.focus("kamal");
    stage.playDream("kamal", 2);
    run(0.1);
    const { shot } = drawn.at(-1)!;
    run(4);
    expect(drawn.at(-1)!.shot).toEqual(shot);
  });

  it("is nothing to a town that is not being looked at", () => {
    stage.playDream("kamal", 0);
    expect(rooms).toEqual([]);
    stage.playDream("kamal", null);
  });

  it("stages dreams for all nine neighbours, including townspeople who normally stroll", () => {
    const ALL = town(Object.fromEntries(NIGHTS.map(({ who }) => [who, "waiting"])));
    stage.resume(ALL, { beside: "sayed" });
    stage.focus("sayed");
    run(1.5);
    expect(shown.sayed!.input.rest).toBe("load");

    stage.playDream("sayed", 0);
    run(0.2);
    expect(rooms).toEqual([true]);
    expect(visible()).toEqual(Object.keys(stageDream("sayed", 0, 0.2).cast).sort());
    expect(steps).toEqual([]);

    stage.playDream("sayed", null);
    run(0.5);
    expect(rooms).toEqual([false]);
    expect(visible()).toContain("sayed");
    expect(shown.sayed!.input.rest).toBe("load");

    for (const { who } of NIGHTS) {
      stage.playDream(who, 0);
      run(0.05);
      expect(rooms.filter(Boolean), who).toHaveLength(1);
      expect(visible(), who).toEqual(Object.keys(stageDream(who, 0, 0.05).cast).sort());
      stage.playDream(who, null);
      run(0.05);
      expect(rooms.every((open) => !open), who).toBe(true);
    }
    expect(rooms).toHaveLength(NIGHTS.length);
  });
});

describe("the sky, the river and the breeze", () => {
  it("move with the clock, and stand still when motion is unwelcome", async () => {
    stage.resume(HEALED);
    run(2);
    expect(drawn.at(-1)!.time - drawn[0]!.time).toBeCloseTo(2, 1);
    stage.dispose();
    still = true;
    await open();
    drawn.length = 0;
    stage.resume(HEALED);
    run(2);
    expect(drawn.length).toBeGreaterThan(60);
    expect(new Set(drawn.map(({ time }) => time)).size).toBe(1);
  });
});

describe("the markers", () => {
  const mark = (name: string): HTMLElement => [...document.querySelectorAll<HTMLElement>(".street__mark")].find((box) => box.textContent!.includes(name))!;
  const placed = (name: string): number[] => mark(name).style.transform.match(/-?[\d.]+/g)!.map(Number);
  const named = (): string[] => [...document.querySelectorAll<HTMLElement>(".street__mark")].filter((box) => !box.hidden).map((box) => box.querySelector("b")!.textContent!);
  const screen = (w: number, h: number): void => {
    vi.spyOn(HTMLElement.prototype, "clientWidth", "get").mockReturnValue(w);
    vi.spyOn(HTMLElement.prototype, "clientHeight", "get").mockReturnValue(h);
  };
  const BOTH = town({ mariam: "waiting", kamal: "agreed" });

  it("stand on whole dots of the screen, so that their letters and paint stay sharp", () => {
    vi.stubGlobal("devicePixelRatio", 1.25);
    screen(1024, 576);
    stage.resume(BOTH);
    run(0.1);
    const [x, y] = placed("Mariam");
    expect(x! * 1.25).toBeCloseTo(400);
    // On its own the name would stand at 213.3: its height of 70 over the point.
    expect(y! * 1.25).toBeCloseTo(213);
  });

  it("climb over the banisher's hat", () => {
    screen(1280, 720);
    HAT.x = NAMES.kamal!.x;
    stage.resume(BOTH);
    run(0.02);
    HAT.x = 1000;
    expect(placed("Mariam")[1]).toBeCloseTo(231);
    expect(placed("Kamal")[1]).toBeLessThan(HAT.y - 70);
  });

  it("name whoever waits or has agreed, wherever they are, and nobody whose time has not come", () => {
    screen(1280, 720);
    stage.resume(town({ sayed: "waiting", kamal: "agreed", mariam: "waiting" }));
    run(1);
    expect(named().sort()).toEqual(["Kamal", "Mariam", "Sayed"]);
    expect(mark("Sayed").textContent).toMatch(/\d+ m$/);
    stage.resume(town({}));
    run(1);
    expect(named()).toEqual([]);
  });

  it("go along with somebody who walks", () => {
    screen(1280, 720);
    stage.resume(town({ sayed: "waiting" }));
    run(12);
    const from = placed("Sayed");
    const { x } = shown.sayed!.place;
    run(3);
    expect(placed("Sayed")[0]! - from[0]!).toBeCloseTo((shown.sayed!.place.x - x) * 4, 0);
    expect(Math.abs(shown.sayed!.place.x - x)).toBeGreaterThan(1);
  });

  it("stay over somebody at rest, but quietly, and only from close by", () => {
    screen(1280, 720);
    stage.resume(HEALED);
    run(0.1);
    expect([mark("Mariam").hidden, mark("Mariam").dataset.rest]).toEqual([true, "true"]);
    expect([mark("Kamal").hidden, mark("Kamal").dataset.rest]).toEqual([false, "false"]);
    // Beside Umm Karim he is within sight of the pharmacy.
    stage.resume(town({ mariam: "rests" }), { beside: "umm_karim" });
    run(0.1);
    const { x, z } = shown.banisher!.place;
    expect(Math.hypot(shown.mariam!.place.x - x, shown.mariam!.place.z - z)).toBeLessThan(14);
    expect(mark("Mariam").hidden).toBe(false);
  });

  it("leave out whoever is near, and everybody during a talk", () => {
    screen(1280, 720);
    stage.resume(town({ idris: "waiting", kamal: "agreed" }), { beside: "idris" });
    run(1);
    expect(named()).toEqual(["Kamal"]);
    stage.focus("idris");
    run(0.1);
    expect(named()).toEqual([]);
  });
});

describe("after a talk", () => {
  it("shows whoever he talked to beside his back, not behind it", async () => {
    stage.resume(town({ mariam: "waiting", kamal: "waiting", hamada: "waiting", idris: "waiting" }));
    for (const who of ["mariam", "kamal", "hamada", "idris"] as const) {
      stage.focus(who);
      run(1.5);
      stage.focus(null);
      run(1.2);
      const { eye } = drawn.at(-1)!.shot;
      const [he, they] = [shown.banisher!.place, shown[who]!.place];
      const [dx, dz] = [they.x - eye[0], they.z - eye[2]];
      const beside = Math.abs((he.x - eye[0]) * dz - (he.z - eye[2]) * dx) / Math.hypot(dx, dz);
      expect(beside, who).toBeGreaterThan(0.37);
    }
  });
});

describe("waking beside somebody", () => {
  const ALL = town(Object.fromEntries(NIGHTS.map(({ who }) => [who, "rests"])));
  const prompt = (): HTMLButtonElement => document.querySelector(".street__talk")!;
  const between = (a: string, b: string): number => Math.hypot(shown[a]!.place.x - shown[b]!.place.x, shown[a]!.place.z - shown[b]!.place.z);

  it("puts him on a free spot in front of anybody, at any time of the night", async () => {
    const seen = new Set<string>();
    for (const minutes of [0, 0.35, 0.9, 1.7]) {
      stage.dispose();
      await open();
      stage.resume(ALL);
      run(minutes * 60);
      for (const { who } of NIGHTS) {
        stage.resume(ALL, { beside: who, hold: true });
        run(0.05);
        const at = `${who} after ${minutes} minutes`;
        const { x, z, heading } = shown.banisher!.place;
        const { place, input } = shown[who]!;
        seen.add(`${who} ${input.rest}`);
        const settled = solidsWith(new Set(PATIENT_IDS));
        const free = pushOut(x, z, HERO_RADIUS - 0.03, settled);
        expect(Math.hypot(free.x - x, free.z - z), at).toBeLessThan(0.01);
        expect(between("banisher", who), at).toBeGreaterThan(0.6);
        expect(between("banisher", who), at).toBeLessThan(1.9);
        expect(Math.cos(heading - Math.atan2(place.x - x, place.z - z)), at).toBeGreaterThan(0.95);
        for (const id of TOWNSPERSON_IDS) if (id !== who) expect(between("banisher", id), `${at}, ${id}`).toBeGreaterThan(0.55);
        expect(document.querySelector<HTMLElement>(".street")!.dataset.near, at).toBe(who);
        stage.focus(who);
        run(1.2);
        const { eye, at: look } = drawn.at(-1)!.shot;
        expect(Math.hypot(look[0] - shown[who]!.place.x, look[2] - shown[who]!.place.z), at).toBeLessThan(0.6);
        expect(clearance(eye, look, settled, 0), at).toBe(1);
        stage.focus(null);
        run(1.2);
        // With his back to a wall the camera would stand in him, and he would be left out of the picture.
        const { shot } = drawn.at(-1)!;
        const he = shown.banisher!;
        expect(he.visible, at).toBe(true);
        expect(Math.hypot(shot.eye[0] - he.place.x, shot.eye[2] - he.place.z), at).toBeGreaterThan(1.5);
        /** How far somebody stands from the middle of the picture, in radians. */
        const off = Math.abs(turnTo(Math.atan2(shot.at[0] - shot.eye[0], shot.at[2] - shot.eye[2]), Math.atan2(shown[who]!.place.x - shot.eye[0], shown[who]!.place.z - shot.eye[2])));
        expect(off, `${at}, still in the picture`).toBeLessThan(0.75);
      }
    }
    expect(seen).toContain("salma bench");
    expect(seen).toContain("salma phone");
  });

  it("names them on the button", () => {
    for (const [who, name] of [["samira", "Talk to Samira"], ["esmat", "Talk to Sitt Esmat"], ["kamal", "Talk to Ustaz Kamal Mansour"]] as const) {
      stage.resume(ALL, { beside: who });
      run(0.1);
      expect(prompt().hidden).toBe(false);
      expect(prompt().textContent).toContain(name);
      prompt().click();
      expect(onTalk).toHaveBeenLastCalledWith(who);
    }
  });

  it("lets a walker be settled, though they have nothing to change", () => {
    stage.resume(ALL, { beside: "salma", hold: true });
    stage.focus("salma");
    run(1);
    drawn.length = 0;
    stage.settle("salma");
    run(1);
    expect(Math.max(...drawn.map(({ fade }) => fade))).toBeLessThan(0.2);
    expect(arranged).toEqual({ mariam: true, kamal: true });
  });

  it("keeps the sky of that hour until the next state brings another", () => {
    stage.resume({ ...ALL, dawn: 0.4 }, { beside: "sayed", hold: true });
    run(3);
    expect(drawn.at(-1)!.dawn).toBe(0.4);
    stage.resume({ ...ALL, dawn: 0.6 });
    run(0.5);
    expect(drawn.at(-1)!.dawn).toBeGreaterThan(0.4);
    expect(drawn.at(-1)!.dawn).toBeLessThan(0.6);
    run(20);
    expect(drawn.at(-1)!.dawn).toBe(0.6);
  });
});

describe("coming up to somebody", () => {
  it("is told of everybody whose time has come, walkers included", () => {
    stage.resume(town({ samira: "waiting", hamada: "rests" }), { beside: "samira" });
    run(1);
    expect(met).toContain("samira");
    expect(met).not.toContain("kamal");
    expect(new Set(met).size).toBe(met.length);
  });

  it("is no news while their act is closed", () => {
    stage.resume(town({}), { beside: "idris" });
    run(2);
    expect(met).toEqual([]);
  });
});
