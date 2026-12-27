import { Matrix4, PerspectiveCamera, Vector4 } from "three";
import { describe, expect, it } from "vitest";
import type { NeighbourId } from "../../../game/campaign/nights";
import { isPatient, PATIENT_IDS } from "../../../game/campaign/story";
import { groundY, PATIENT_SPOTS, SOLIDS } from "./layout";
import { createMarks, EDGE, type Head, type Mark, markSize, type PlaceMarks, REST_RANGE, type Seen, smallSize } from "./marks";
import { advance, type CameraShot, type Controls, createMotion, followShot, nearestPerson, type TownMotion } from "./motion";
import { createStrolls, STROLLS } from "./strolls";

const DT = 1 / 60;
const DESKTOP = { w: 1280, h: 720 };
const PHONE = { w: 390, h: 844 };
const SIDEWAYS = { w: 844, h: 390 };
const REST: Controls = { ahead: 0, right: 0, hurry: false, lookYaw: 0, lookPitch: 0 };

/** Where a point lands on the screen, as `view.ts` works it out. */
function through({ eye, at, fov }: CameraShot, { w, h }: { w: number; h: number }): (x: number, y: number, z: number) => Seen {
  const lens = 2 * Math.atan(Math.tan((fov * Math.PI) / 360) * Math.min(1.45, 1 / Math.sqrt(Math.min(1, w / h / 1.25))));
  const camera = new PerspectiveCamera((lens * 180) / Math.PI, w / h, 0.12, 700);
  camera.position.set(...eye);
  camera.lookAt(...at);
  camera.updateMatrixWorld();
  const all = new Matrix4().multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse);
  return (x, y, z) => {
    const spot = new Vector4(x, y, z, 1).applyMatrix4(all);
    const far = Math.abs(spot.w) || 1e-6;
    return { x: ((spot.x / far) * 0.5 + 0.5) * w, y: (0.5 - (spot.y / far) * 0.5) * h, ahead: spot.w > 0 };
  };
}

interface Frame {
  screen: { w: number; h: number };
  /** Where the people themselves are in the picture. */
  seen: Partial<Record<NeighbourId, Seen | null>>;
  hat: Head | null;
  marks: Partial<Record<NeighbourId, Mark>>;
}

/** The names of whoever is `open`, and the small ones of those who rest, during a walk among everybody; one frame after the other. */
function walk(
  screen: { w: number; h: number }, m: TownMotion, seconds: number, controls: (time: number) => Partial<Controls>,
  open: readonly NeighbourId[] = PATIENT_IDS, rests: readonly NeighbourId[] = [],
): Frame[] {
  const place = createMarks();
  const strolls = createStrolls();
  // A while into the night, so that they are on their way.
  strolls.advance({ hero: { x: 90, z: 90, speed: 0 }, solids: SOLIDS, called: null, talk: null, still: false }, 20);
  const frames: Frame[] = [];
  let shot = followShot(m, 1);
  for (let time = 0; time < seconds; time += DT) {
    if (time > 0) {
      advance(m, { ...REST, ...controls(time) }, DT);
      shot = followShot(m, DT);
    }
    const project = through(shot, screen);
    const [dx, dz] = [shot.at[0] - shot.eye[0], shot.at[2] - shot.eye[2]];
    const far = Math.hypot(dx, dz);
    const [top, brim] = [project(m.x, m.y + 1.92, m.z), project(m.x - (dz / far) * 0.22, m.y + 1.92, m.z + (dx / far) * 0.22)];
    const visible = Math.hypot(shot.eye[0] - m.x, shot.eye[2] - m.z) > 0.8;
    const hat = visible && top.ahead ? { x: top.x, top: top.y, half: Math.abs(brim.x - top.x) } : null;
    if (time > 0) strolls.advance({ hero: m, solids: SOLIDS, called: null, talk: null, still: false }, DT);
    const near = nearestPerson(m, strolls.walkers);
    const seen = Object.fromEntries([...open, ...rests].map((id) => {
      const walker = strolls.walkers.find((one) => one.id === id);
      const { x, z, headY } = isPatient(id) ? PATIENT_SPOTS[id] : { x: walker!.x, z: walker!.z, headY: STROLLS[walker!.id].eyes };
      const at = project(x, groundY(x, z) + headY + 0.34, z);
      return [id, near === id ? null : rests.includes(id) ? { ...at, rests: Math.hypot(x - m.x, z - m.z) } : at];
    })) as Frame["seen"];
    // What is handed out is used again for the next picture.
    const marks = Object.fromEntries(Object.entries(place(DT, screen, hat, seen)).map(([id, mark]) => [id, { ...mark }]));
    frames.push({ screen, seen, hat, marks });
  }
  return frames;
}

const sizeOf = (screen: { w: number; h: number }, small: boolean, who?: NeighbourId) => (small ? smallSize(screen) : markSize(screen, who));
const onHat = ({ x, y }: Mark, hat: Head, screen = DESKTOP, small = false, who?: NeighbourId): boolean => {
  const { half, high } = sizeOf(screen, small, who);
  return Math.abs(x - hat.x) < half + hat.half && y + high > hat.top;
};
const onEachOther = (a: Mark, b: Mark, screen = DESKTOP, small: readonly [boolean, boolean] = [false, false], who: readonly NeighbourId[] = []): boolean => {
  const [one, other] = [sizeOf(screen, small[0], who[0]), sizeOf(screen, small[1], who[1])];
  return Math.abs(a.x - b.x) < one.half + other.half - 0.01 && a.y < b.y + other.high - 0.01 && b.y < a.y + one.high - 0.01;
};
const covered = (frames: Frame[]): string[] => frames.flatMap(({ screen, hat, marks, seen }, i) => {
  const all = Object.entries(marks) as [NeighbourId, Mark][];
  const small = (id: NeighbourId): boolean => seen[id]?.rests !== undefined;
  const when = `at ${(i * DT).toFixed(2)} s`;
  return all.flatMap(([id, mark], k) => [
    ...(hat && onHat(mark, hat, screen, small(id), id) ? [`${id} on the hat ${when}`] : []),
    ...(mark.y < sizeOf(screen, small(id)).top - 0.01 ? [`${id} under the bar ${when}`] : []),
    ...(!small(id) && Math.abs(mark.x - screen.w / 2) > screen.w / 2 - EDGE.side - (sizeOf(screen, false, id).half - markSize(screen).half) + 0.01 ? [`${id} over the side ${when}`] : []),
    ...all.slice(k + 1).flatMap(([other, its]) => (onEachOther(mark, its, screen, [small(id), small(other)], [id, other]) ? [`${id} on ${other} ${when}`] : [])),
  ]);
});
/** The furthest a name moves in one frame beyond what its owner does in the picture. */
const jump = (frames: Frame[]): number => Math.max(...frames.slice(1).flatMap(({ marks, seen }, i) => (Object.keys(seen) as NeighbourId[]).map((id) => {
  const [a, b, from, to] = [frames[i]!.marks[id], marks[id], frames[i]!.seen[id], seen[id]];
  return !a || !b || (a.edge && b.edge && a.edge !== b.edge) ? 0 : Math.hypot(b.x - a.x, b.y - a.y) - Math.hypot(to!.x - from!.x, to!.y - from!.y);
})));
/** Every name that comes out or goes away for less than a tenth of a second. A little fainter for a moment is neither. */
const flickers = (frames: Frame[]): string[] => (Object.keys(frames[0]!.seen) as NeighbourId[]).flatMap((id) => {
  let out = (frames[0]!.marks[id]?.there ?? 0) > 0.6;
  let since = -Infinity;
  return frames.flatMap(({ marks }, i) => {
    const there = marks[id]?.there ?? 0;
    if (out ? there > 0.2 : there < 0.6) return [];
    const lasted = i * DT - since;
    [out, since] = [!out, i * DT];
    return lasted < 0.1 ? [`${id} ${out ? "gone" : "there"} for ${lasted.toFixed(2)} s until ${since.toFixed(2)} s`] : [];
  });
});

describe("the names", () => {
  for (const [name, screen] of Object.entries({ DESKTOP, PHONE, SIDEWAYS })) {
    it(`never cover the banisher's hat or each other down the street (${name.toLowerCase()})`, () => {
      for (const z of [-2.6, -1, 0.6, 1.6]) {
        const frames = walk(screen, createMotion({ x: -34.4, z, heading: Math.PI / 2 }), 26, () => ({ ahead: 1, hurry: true }));
        expect(covered(frames), `along z = ${z}`).toEqual([]);
        expect(jump(frames), `along z = ${z}`).toBeLessThan(16);
      }
      const drifting = walk(screen, createMotion(), 26, (time) => ({ ahead: 1, right: Math.sin(time * 0.9) * 0.8 }));
      expect(covered(drifting)).toEqual([]);
      // The camera swings round him here, and his hat comes up to a name as fast.
      expect(jump(drifting)).toBeLessThan(26);
    });

    it(`stay clear while the player looks around (${name.toLowerCase()})`, () => {
      for (const [x, z] of [[-34.4, 0.6], [-20, 0], [0, 0], [10, 1]] as const) {
        for (const lookPitch of [0, 0.004, -0.004]) {
          const frames = walk(screen, createMotion({ x, z, heading: Math.PI / 2 }), 9, () => ({ lookYaw: 0.012, lookPitch }));
          expect(covered(frames), `at ${x}, ${z}, pitch ${lookPitch}`).toEqual([]);
        }
      }
    });
  }

  const steady = (place: PlaceMarks, head: Head | null, mariam: Seen | null, kamal: Seen | null = null, dt = DT) => place(dt, DESKTOP, head, { mariam, kamal });
  const at = (x: number, y = 320): Seen => ({ x, y, ahead: true });
  const HAT: Head = { x: 600, half: 20, top: 370 };

  /** The top of a name that stands on a point at this height. */
  const on = (y: number): number => y - markSize(DESKTOP).high;

  it("stand on the point over their owners' heads when nothing is in the way, and never hang down over a face", () => {
    expect(steady(createMarks(), HAT, at(300))).toEqual({ mariam: { x: 300, y: on(320), edge: "", there: 1 } });
  });

  it("climb straight up over the hat, a little for every pixel it comes nearer", () => {
    let last = on(400);
    for (let x = 400; x <= 600; x += 1) {
      const { mariam } = steady(createMarks(), HAT, at(x, 400));
      expect(mariam!.x).toBe(x);
      expect(last - mariam!.y).toBeGreaterThanOrEqual(0);
      expect(last - mariam!.y).toBeLessThan(2);
      last = mariam!.y;
    }
    expect(last + markSize(DESKTOP).high).toBeLessThan(HAT.top);
  });

  it("go round a hat that leaves no room above, and do not change sides for a trifle", () => {
    const place = createMarks();
    const high = { ...HAT, top: 130, half: 60 };
    const sides = Array.from({ length: 120 }, (_, i) => steady(place, high, at(600 + (i % 2 ? 12 : -12), 200)).mariam!.x < 600);
    expect(new Set(sides).size).toBe(1);
    expect(onHat(steady(place, high, at(600, 200)).mariam!, high)).toBe(false);
  });

  it("point to the side somebody is on, also behind the camera, without wavering straight behind it", () => {
    const { eye, at: to, fov } = followShot(createMotion({ x: 0, z: 0, heading: Math.PI / 2 }), 1);
    const project = through({ eye, at: to, fov }, DESKTOP);
    // He looks east, so south is to the right.
    expect(steady(createMarks(), null, project(-20, 2, 15)).mariam).toMatchObject({ edge: "right", x: DESKTOP.w - EDGE.side });
    expect(steady(createMarks(), null, project(-20, 2, -15)).mariam).toMatchObject({ edge: "left", x: EDGE.side });
    const place = createMarks();
    const edges = Array.from({ length: 40 }, (_, i) => steady(place, null, project(-20, 2, eye[2] + (i % 2 ? 0.5 : -0.5))).mariam!.edge);
    expect(new Set(edges).size).toBe(1);
  });

  it("stand one over the other at the same edge", () => {
    const behind: Seen = { x: 1000, y: 0, ahead: false };
    const { mariam, kamal } = steady(createMarks(), HAT, behind, behind);
    expect([mariam!.edge, kamal!.edge]).toEqual(["right", "right"]);
    expect(onEachOther(mariam!, kamal!)).toBe(false);
  });

  it("make room before a name that was away comes back", () => {
    const place = createMarks();
    for (let i = 0; i < 60; i++) steady(place, null, at(300));
    const back = Array.from({ length: 60 }, () => steady(place, null, at(300), at(320)));
    expect(back[0]!.kamal).toBeUndefined();
    expect(back.at(-1)!.kamal).toMatchObject({ there: 1 });
    for (const { mariam, kamal } of back) if (kamal) expect(onEachOther(mariam!, kamal)).toBe(false);
  });
});

describe("a street full of people", () => {
  /** The nights that are open together, and who is at peace by then. */
  const ACTS: readonly (readonly [open: readonly NeighbourId[], rests: readonly NeighbourId[]])[] = [
    [["sayed", "kamal", "mariam"], []],
    [["umm_karim", "salma", "idris"], ["sayed", "kamal", "mariam"]],
    [["hamada", "samira"], ["sayed", "kamal", "mariam", "umm_karim", "salma", "idris"]],
    [["esmat"], ["sayed", "kamal", "mariam", "umm_karim", "salma", "idris", "hamada", "samira"]],
  ];
  for (const [name, screen] of Object.entries({ DESKTOP, PHONE, SIDEWAYS })) {
    it(`keeps every name clear of the hat, the bar and the others (${name.toLowerCase()})`, () => {
      for (const [i, [open, rests]] of ACTS.entries()) {
        const down = walk(screen, createMotion(), 26, (time) => ({ ahead: 1, right: Math.sin(time * 0.9) * 0.8, hurry: i % 2 === 0 }), open, rests);
        const around = walk(screen, createMotion({ x: -16, z: 0, heading: Math.PI / 2 }), 12, (time) => ({ lookYaw: 0.012, lookPitch: 0.004 * Math.sign(Math.sin(time)) }), open, rests);
        for (const frames of [down, around]) {
          expect(covered(frames), `act ${i + 1}`).toEqual([]);
          expect(flickers(frames), `act ${i + 1}`).toEqual([]);
        }
      }
    });
  }

  const behind: Seen = { x: 1000, y: 0, ahead: false };
  const ahead = (x: number, y = 320): Seen => ({ x, y, ahead: true });
  const boxes = (marks: Partial<Record<NeighbourId, Mark>>): Mark[] => Object.values(marks);

  it("piles three arrows up at one edge of any screen", () => {
    for (const screen of [DESKTOP, PHONE, SIDEWAYS]) {
      const marks = boxes(createMarks()(DT, screen, null, { sayed: behind, kamal: behind, mariam: behind }));
      expect(marks.map(({ edge }) => edge)).toEqual(["right", "right", "right"]);
      expect(marks.flatMap((a, i) => marks.slice(i + 1).filter((b) => onEachOther(a, b, screen)))).toEqual([]);
      expect(Math.min(...marks.map(({ y }) => y))).toBeGreaterThanOrEqual(markSize(screen).top);
    }
  });

  it("piles three names up where three people stand behind each other, also with little room above", () => {
    for (const y of [320, 90]) {
      const marks = boxes(createMarks()(DT, DESKTOP, null, { sayed: ahead(600, y), kamal: ahead(610, y), mariam: ahead(590, y) }));
      expect(marks.flatMap((a, i) => marks.slice(i + 1).filter((b) => onEachOther(a, b)))).toEqual([]);
      expect(Math.min(...marks.map((mark) => mark.y))).toBeGreaterThanOrEqual(markSize(DESKTOP).top);
    }
  });

  it("lets an arrow go out before it comes out on the other side, where others have to make room", () => {
    const place = createMarks();
    const left = { ...behind, x: 200 };
    for (let i = 0; i < 60; i++) place(DT, DESKTOP, null, { kamal: behind, sayed: left });
    const frames = Array.from({ length: 90 }, () => {
      const { kamal, sayed } = place(DT, DESKTOP, null, { kamal: left, sayed: left });
      return { kamal: kamal && { ...kamal }, sayed: { ...sayed! } };
    });
    expect(frames[1]!.kamal).toBeUndefined();
    expect(frames.at(-1)!.kamal).toMatchObject({ edge: "left", there: 1 });
    for (const { kamal, sayed } of frames) if (kamal) expect(onEachOther(kamal, sayed)).toBe(false);
    for (const [i, { sayed }] of frames.slice(1).entries()) expect(Math.abs(sayed.y - frames[i]!.sayed.y)).toBeLessThan(20);
  });

  it("names those at rest only close by and in view, without an arrow", () => {
    const rests = (seen: Seen, far: number) => createMarks()(DT, DESKTOP, null, { idris: { ...seen, rests: far } }).idris;
    expect(rests(ahead(600), 9)).toEqual({ x: 600, y: 320 - smallSize(DESKTOP).high, edge: "", there: 1 });
    expect(rests(ahead(600), REST_RANGE + 1)).toBeUndefined();
    expect(rests(ahead(600), Infinity)).toBeUndefined();
    expect(rests(behind, 5)).toBeUndefined();
    expect(rests(ahead(-40), 5)).toBeUndefined();
  });

  it("does not flicker for somebody who stands just at the end of that range", () => {
    const place = createMarks();
    const shown = Array.from({ length: 120 }, (_, i) => Boolean(place(DT, DESKTOP, null, { idris: { ...ahead(600), rests: REST_RANGE + (i % 2 ? 0.3 : -0.3) } }).idris));
    expect(new Set(shown).size).toBe(1);
  });

  it("gives the place to a name that matters, and fades instead of blinking", () => {
    const place = createMarks();
    const shares: number[] = [];
    for (let x = 300; x <= 1200; x += 4) {
      const { idris, sayed } = place(DT, DESKTOP, null, { sayed: ahead(x), idris: { ...ahead(600), rests: 6 } });
      expect(sayed).toMatchObject({ x, y: 320 - markSize(DESKTOP).high });
      if (idris) expect(onEachOther(sayed!, idris, DESKTOP, [false, true])).toBe(false);
      shares.push(idris?.there ?? 0);
    }
    expect([shares[0], Math.min(...shares), Math.round(shares.at(-1)! * 10) / 10]).toEqual([1, 0, 1]);
    expect(Math.max(...shares.slice(1).map((share, i) => Math.abs(share - shares[i]!)))).toBeLessThan(0.3);
  });
});
