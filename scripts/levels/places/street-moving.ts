import { ALLEY, BASIN, basinAt, BUCKETS, DOGS, DRAWING, DRAWN, type Frame, inFrame, LAMP, LAMP_AT, leadEnd, PAILS, PAVING, put, ROPES, ROUND, SHEETS, STEPS, STREET, STROKES, TERRACE, WALLS, WIPED, YARD, YARD_ENDS } from "../../../src/levels/places/street-plan";
import { CHALKS, type StreetOwn } from "../../../src/levels/places/street";
import { onSpine, WHITE, wideOf } from "../../../src/levels/places/street-white";
import { clamp, type Spot, type WallBox, type World } from "../../../src/levels/world";
import { FINE_STROKES, hex, PaintMesh, type Vec3 } from "../../../src/ui/campaign/town/mesh";
import type { Kit, Place, Scene, Shown, Thing } from "../things";
import { type Canvas, canvasOf, createBareSky, createFlakes, createHalos, createLines, createPiece, createSheet, createSigns, type Line, type Piece, takeCanvas } from "./street-canvas";
import { createSet, inPlace, type Placing, sketchOf, stampAt, streetLamp } from "./street-kit";
import { type Grown, streetSet } from "./street-houses";
import { STOOP_MIDDLE, stoopEdges, stoopPieces, stoopPlan } from "./street-steps";
import { bucket, carPiece, coveredCar, crates, fountain, fruitCart, gateLeaf, kiosk, saloon, strippedCar, table, van } from "./street-objects";

/** All that comes, goes and moves on the erased street. What is seen follows from the state of the world alone, so a new try begins clean. */

type Shows = ReturnType<NonNullable<Place["create"]>>;
/** How much larger the buckets hang there than a mason's. */
const BUCKET = 1.35;
const PAINTS = ["#d0453a", "#d99a35", "#3a78c8", "#3f9a5e"] as const;
/** What the last three hold; the painter of the ground has them under the same numbers. */
const FRESH = ["#2f66b8", "#2f8f5a", "#4c4aa8"] as const;
const CHALK = [0.78, 0.84, 0.8] as const;
const LEAD = [0.95, 0.2, 0.12] as const;
/** Seconds until the chalk that a dog leaves behind it has blown away. */
const TRAIL = 2.2;

const ease = (from: number, to: number, seconds: number, dt: number): number => (from < to ? Math.min(to, from + dt / seconds) : Math.max(to, from - dt / seconds));
const turned = (mesh: PaintMesh, placing: Placing): PaintMesh => {
  const out = new PaintMesh();
  stampAt(out, mesh, placing);
  return out;
};
const boxAt = ({ x, z, turn = 0 }: Pick<WallBox, "x" | "z" | "turn">, more = 0, size = 1): Placing => ({ x, z, heading: turn + more, size, y: 0.012 });

const shadowOf = (hw: number, hd: number): PaintMesh => {
  const mesh = new PaintMesh();
  mesh.quad([-hw, 0.014, hd], [hw, 0.014, hd], [hw, 0.014, -hd], [-hw, 0.014, -hd], { color: hex("#101c26"), map: FINE_STROKES }, [0, 1, 0]);
  return mesh;
};
/** Everything with a name in `WIPED`, as it stands in the world. */
function wipedMeshes(): Map<string, PaintMesh> {
  const all = new Map<string, PaintMesh>();
  const boxes = new Map(WALLS.filter((wall): wall is WallBox => wall.shape === "box" && wall.id !== undefined).map((wall) => [wall.id!, wall]));
  const cars = [coveredCar(), saloon("#5d7f86"), strippedCar()];
  cars.forEach((car, i) => (["front", "middle", "back"] as const).forEach((name, k) => {
    // The three pieces are cut from one car, whose middle is that of the middle piece.
    all.set(`car-${i + 1}-${name}`, turned(carPiece(car, k as 0 | 1 | 2), boxAt(boxes.get(`car-${i + 1}-middle`)!)));
  }));
  const across = ["#56707a", "#7a4a44", "#6f7d62", "#8a7a5c"];
  const vans = ["#7d8f8a", "#4b6a74", "#84594a", "#6b7f86"];
  for (let i = 1; i <= 4; i++) {
    const [car, truck, pile] = ["car", "van", "crates"].map((name) => boxes.get(`row-${i}-${name}`)!) as [WallBox, WallBox, WallBox];
    all.set(`row-${i}-car`, turned(i === 3 ? coveredCar() : saloon(across[i - 1]!, i === 2), boxAt(car, i % 2 ? Math.PI / 2 : -Math.PI / 2)));
    // Its nose looks to the middle of the road, its back is against the house.
    all.set(`row-${i}-van`, turned(van(vans[i - 1]!, i), boxAt(truck, inFrame(STREET, truck).side > 0 ? -Math.PI / 2 : Math.PI / 2)));
    all.set(`row-${i}-crates`, turned(crates(i), boxAt(pile)));
  }
  all.set("cart", turned(fruitCart(), boxAt(boxes.get("cart")!)));
  all.set("car-4", turned(saloon("#8a7f66"), boxAt(boxes.get("car-4")!, 0)));
  all.set("fountain", turned(fountain(), { ...inPlace(STREET, 0, 65, Math.PI / 8), y: 0.012 - BASIN.deep }));
  all.set("kiosk", turned(kiosk(), { ...boxAt(boxes.get("kiosk")!, Math.PI) }));
  for (let i = 1; i <= 4; i++) all.set(`table-${i}`, turned(table(i), boxAt(boxes.get(`table-${i}`)!, Math.PI)));
  // They sit in their own dark, or they would float.
  for (const [id, mesh] of all) {
    const wall = boxes.get(id);
    if (wall && !id.startsWith("table")) mesh.take(turned(shadowOf(wall.hw + 0.12, wall.hd + (id.startsWith("car-") && id !== "car-4" ? 0 : 0.12)), { ...boxAt(wall), y: 0 }));
  }
  all.set(LAMP, streetLamp(createSet(), { x: 0, z: 0, turn: 0 }, LAMP_AT.side, LAMP_AT.forth, { reach: 1.5 }));
  return all;
}

// ---------- Chalk ----------

type Stroke = readonly (readonly [side: number, forth: number])[];
const circle = (x: number, y: number, r: number, count = 10, from = 0, to = Math.PI * 2, ry = r): Stroke => Array.from({ length: count + 1 }, (_, i) => {
  const a = from + ((to - from) * i) / count;
  return [x + Math.cos(a) * r, y + Math.sin(a) * ry] as const;
});
/** Strokes on the ground of the yard, drawn around a place and turned as whoever drew it stood. */
function onGround(at: Spot, turn: number, size: number, strokes: readonly Stroke[], { long = 1, ...more }: Partial<Line> & { long?: number } = {}): Line[] {
  const frame: Frame = { x: at.x, z: at.z, turn };
  const spot = ([side, forth]: readonly [number, number]): Vec3 => {
    // What he reads from left to right runs from +side to -side.
    const { x, z } = put(frame, -side * size, forth * size * long);
    return [x, 0.034, z];
  };
  return strokes.flatMap((stroke) => stroke.slice(1).map((to, i): Line => ({ a: spot(stroke[i]!), b: spot(to), flat: true, color: CHALK, ...more })));
}
/** A dog as a child draws it: seen from the side, its head to the left, a collar and all four legs. */
const DOG: readonly Stroke[] = [
  [[-0.62, 0.62], [-0.2, 0.66], [0.3, 0.64], [0.66, 0.6], [0.72, 0.42], [0.6, 0.3], [0.2, 0.26], [-0.3, 0.26], [-0.6, 0.32], [-0.66, 0.5], [-0.62, 0.62]],
  [[-0.62, 0.62], [-0.78, 0.86], [-0.74, 1.02], [-0.92, 1.06], [-1.26, 0.92], [-1.3, 0.82], [-1, 0.74], [-0.72, 0.5]],
  [[-0.82, 1.04], [-0.78, 1.28], [-0.66, 1.05]],
  [[-1.24, 0.84], [-1.14, 0.88], [-1.08, 0.81], [-1, 0.86], [-0.94, 0.79]],
  [[-0.56, 0.3], [-0.62, 0], [-0.74, -0.02]], [[-0.38, 0.26], [-0.36, 0], [-0.48, -0.02]], [[0.42, 0.28], [0.46, 0], [0.34, -0.02]], [[0.6, 0.3], [0.7, 0], [0.58, -0.02]],
  [[0.72, 0.56], [0.92, 0.7], [1.02, 0.92], [0.94, 1.06]],
  circle(-0.98, 0.95, 0.035, 5),
  [[-0.2, 0.58], [-0.1, 0.36]], [[0.05, 0.58], [0.15, 0.34]], [[0.3, 0.56], [0.4, 0.36]],
];
/** The old man; `looks` turns his head, -1 to 1. */
const oldMan = (looks: number): Stroke[] => [
  circle(looks * 0.05, 1.72, 0.2, 12, 0, Math.PI * 2, 0.23),
  [[-0.24, 1.86], [-0.16, 1.98], [0.18, 1.98], [0.24, 1.86]], [[-0.3, 1.86], [0.3, 1.86]],
  circle(-0.08 + looks * 0.1, 1.74, 0.045, 6), circle(0.09 + looks * 0.1, 1.74, 0.045, 6),
  [[-0.12 + looks * 0.1, 1.6], [0 + looks * 0.1, 1.64], [0.13 + looks * 0.1, 1.6]],
  [[-0.2, 1.45], [-0.32, 1.2], [-0.3, 0.72], [0.28, 0.72], [0.32, 1.2], [0.2, 1.45], [-0.2, 1.45]],
  [[-0.3, 1.3], [-0.5, 1], [-0.28, 0.88]], [[0.32, 1.3], [0.56, 1.04], [0.62, 0.78]], [[0.62, 0.95], [0.64, 0]],
  [[-0.26, 0.72], [-0.3, 0.36], [-0.28, 0.02], [-0.42, 0]], [[0.2, 0.72], [0.22, 0.36], [0.2, 0.02], [0.06, 0]],
];
/** His chair, which stays. */
const CHAIR: readonly Stroke[] = [
  [[-0.46, 0.7], [0.46, 0.7]], [[-0.46, 0.7], [-0.46, 0]], [[0.46, 0.7], [0.46, 0]], [[0.46, 0.7], [0.5, 1.6]], [[0.36, 1.58], [0.54, 1.62]], [[0.48, 1.2], [-0.4, 1.16]], [[0.49, 1.4], [-0.38, 1.38]], [[-0.46, 0.7], [-0.4, 1.56], [0.46, 1.6]],
];
/** Hopscotch, a sun, a house and a cat: what is left of a school day. */
function drawings(): Line[] {
  const cells: Stroke[] = [];
  [[0], [1], [2, -1], [3], [4, -1], [5]].forEach((row, i) => {
    for (const side of row.length > 1 ? [-0.5, 0.5] : [0]) cells.push([[side - 0.42, i * 0.86], [side + 0.42, i * 0.86], [side + 0.42, (i + 1) * 0.86], [side - 0.42, (i + 1) * 0.86], [side - 0.42, i * 0.86]]);
  });
  cells.push(circle(0, 5.62, 0.46, 9, 0, Math.PI));
  const rays: Stroke[] = Array.from({ length: 9 }, (_, i) => {
    const a = (i / 9) * Math.PI * 2;
    return [[Math.cos(a) * 0.62, Math.sin(a) * 0.62], [Math.cos(a) * (i % 2 ? 0.95 : 1.12), Math.sin(a) * (i % 2 ? 0.95 : 1.12)]];
  });
  const home: Stroke[] = [
    [[-0.9, 0], [-0.9, 1.1], [0.9, 1.1], [0.9, 0], [-0.9, 0]], [[-1.05, 1.1], [0, 1.95], [1.05, 1.1]], [[-0.22, 0], [-0.22, 0.6], [0.22, 0.6], [0.22, 0]],
    [[-0.72, 0.5], [-0.72, 0.85], [-0.4, 0.85], [-0.4, 0.5], [-0.72, 0.5]], [[0.4, 0.5], [0.4, 0.85], [0.72, 0.85], [0.72, 0.5], [0.4, 0.5]],
  ];
  const cat: Stroke[] = [circle(0, 0.5, 0.36, 10), circle(0, 1.05, 0.24, 9), [[-0.2, 1.2], [-0.2, 1.46], [-0.02, 1.28]], [[0.2, 1.2], [0.2, 1.46], [0.02, 1.28]], [[0.34, 0.4], [0.66, 0.5], [0.72, 0.86]], [[-0.1, 1.02], [-0.42, 1.08]], [[0.1, 1.02], [0.42, 1.08]]];
  const on = (side: number, forth: number, turn: number, size: number, strokes: readonly Stroke[], color?: Line["color"]): Line[] => onGround(put(YARD, side, forth), YARD.turn + turn, size, strokes, color ? { color } : {});
  return [
    ...on(3.8, 2.6, -0.2, 0.92, cells),
    ...on(-7.6, 6.4, 0.15, 1, [circle(0, 0, 0.46, 12), circle(-0.14, 0.08, 0.04, 5), circle(0.14, 0.08, 0.04, 5), circle(0, -0.04, 0.2, 5, Math.PI * 1.15, Math.PI * 1.85), ...rays], [0.86, 0.72, 0.38]),
    ...on(2.6, 11, 0.1, 1.1, home), ...on(-6.8, 12.4, 0.25, 0.9, cat, [0.62, 0.78, 0.86]), ...on(4.6, 27.4, -0.1, 0.8, home, [0.8, 0.62, 0.6]),
  ];
}

// ---------- What moves ----------

interface Gone {
  piece: Piece;
  sketch: Line[];
  gone: number;
  way: number | "down";
}
/** What a longer night adds to the pictures of this one. Its own things come first, and may answer for what happens. */
export interface Longer {
  grown: Grown;
  /** Whether the last square has been reached; whether he has been through the yard; how far off the white beside the terrace is held while there is nothing behind the gate. */
  coffee(w: World): boolean;
  yard(w: World): boolean;
  beside(w: World): number | null;
  /** Whether a place lies behind the houses or in the school, where the white of the town never comes. */
  apart(at: { x: number; z: number }): boolean;
  create(kit: Kit, canvas: Canvas): Shown;
}
/** What the pictures remember from one to the next; all of it is forgotten with the world it belongs to. */
interface Memory {
  w: World;
  /** The dream's clock at the last picture. */
  dream: number;
  front: number;
  strokes: number[];
  slabs: number[];
  round: number;
  sides: number;
  heat: number;
  gates: number[];
  /** How much of the yard behind him the white of the terrace has taken. */
  yard: number;
  /** How much of the old man has got up and gone, and how far the world around the last square has. */
  left: number;
  end: number;
  run: number;
  sheets: { fall: number; hit: number; way: number }[];
  splats: { x: number; z: number; r: number }[];
  chalk: number[];
  /** How much of each piece of the stoop is still to be drawn, and how much of its plan is on the ground. */
  stoop: number[];
  plan: number;
  /** Where the drawn dogs have run just now, by who they are: they are chalk, and it comes off. */
  trails: Map<number, { x: number; z: number; t: number }[]>;
  ghosts: string;
}

export function createStreet(kit: Kit, longer?: Longer): Shows {
  const { view } = kit;
  const set = streetSet(longer?.grown);
  const coffee = (w: World): boolean => (longer ? longer.coffee(w) : w.part > 4);
  const inYard = (w: World): boolean => (longer ? longer.yard(w) : w.part >= 4);
  const canvas = canvasOf(view);
  const { uniforms } = canvas;
  takeCanvas(view);
  createBareSky(view);
  if (longer) uniforms.uApart!.value = 1;
  const more = longer?.create(kit, canvas);
  const flakes = createFlakes(view);
  const pencil = createLines(view, set.pencil.length);
  pencil.set(set.pencil);
  const halos = createHalos(view, [...set.halos, { at: [LAMP_AT.side - Math.sign(LAMP_AT.side) * 1.75, 5.7, LAMP_AT.forth], size: 0.95, color: hex("#7ff0d6") }]);
  createSigns(view, set.signs);

  const things = new Map<string, Gone>();
  let ghostCount = 0;
  for (const [id, mesh] of wipedMeshes()) {
    const wall = WIPED.find((one) => one.id === id)!;
    const reach = wall.shape === "box" ? Math.max(wall.hw, wall.hd) + 0.5 : wall.r + 0.7;
    const sketch = sketchOf(mesh, { least: 0.2, area: 0.05, over: 0.03, wide: 0.9 });
    ghostCount += sketch.length;
    things.set(id, { piece: createPiece(view, mesh, wall, reach), sketch, gone: 0, way: 0 });
  }
  const ghosts = createLines(view, ghostCount, { bare: true });

  const sheets = SHEETS.map(({ forth, hw }, i) => createSheet(view, { ...put(ALLEY, 0, forth), turn: ALLEY.turn + Math.PI }, hw - 0.06, 0.5, 2.55, i + 1, ([[0.62, 0.68, 0.64], [0.7, 0.69, 0.6], [0.56, 0.68, 0.7], [0.72, 0.62, 0.56]] as const)[i]! as unknown as Vec3, i === 2 ? 2.2 : 0));

  const gates = (["yard-gate", "far-gate"] as const).map((id) => {
    const wall = WALLS.find((one) => one.id === id) as WallBox;
    return { id, wall: { ...wall, turn: wall.turn ?? 0 }, leaf: kit.thing(gateLeaf(wall.hw - 0.2, 2.4), 2) };
  });
  const buckets: Thing[] = PAINTS.map((paint) => kit.thing(bucket(paint)));

  const pails: Thing[] = FRESH.map((paint) => kit.thing(bucket(paint)));

  const still = createLines(view, 400, { chalk: true });
  still.set(drawings());
  const lively = createLines(view, 560, { chalk: true });

  // The stoop is drawn over the ground it is going to stand on, stroke by stroke from its near end.
  const stoop = stoopPieces().map((mesh) => createPiece(view, mesh, STOOP_MIDDLE, 7));

  let memory: Memory | null = null;
  const begin = (w: World<StreetOwn>): Memory => {
    for (const [id, thing] of things) {
      thing.gone = w.off.has(id) ? 1 : 0;
      thing.piece.wipe(thing.gone);
    }
    return {
      w, dream: Infinity, front: w.own.white.front, strokes: STROKES.map(({ id }) => (w.off.has(id) ? 0 : 1)), slabs: PAVING.map(({ id }) => (w.off.has(id) ? 0 : 1)), round: w.off.has("round") ? 0 : 1, sides: 30, heat: 0, yard: coffee(w) ? 1 : 0, left: w.beats.quiet!.done !== null && coffee(w) ? 1 : 0, end: 0, run: 0,
      gates: gates.map(({ id }) => (w.off.has(id) ? 1 : 0)), sheets: SHEETS.map(({ id }) => ({ fall: w.off.has(id) ? 2 : 0, hit: 0, way: 1 })), splats: [], chalk: DOGS.map(() => 0), stoop: STEPS.map(({ id }) => (w.off.has(id) ? 1 : 0)), plan: w.off.has(STEPS[0]!.id) ? 0 : 1, trails: new Map(), ghosts: "",
    };
  };

  const show = (scene: Scene): void => {
    const { w: world, dream, hero } = scene;
    const w = world as World<StreetOwn>;
    const { own, off } = w;
    if (memory?.w !== world) memory = begin(w);
    const m = memory;
    const { white } = own;
    const dt = clamp(dream - m.dream, 0, 3);
    m.dream = dream;

    // The edge glides where the rules let it leap.
    const town = (white as { line?: string }).line === "west" ? m.front : white.front;
    m.front = Math.abs(town - m.front) > 40 ? town : m.front + clamp(town - m.front, -40 * dt, 38 * dt);
    const front = onSpine(m.front);
    canvas.front(front);
    canvas.sky(front);
    const ahead = Number.isFinite(own.drawn) && own.drawn < 200 ? own.drawn + 30 : null;
    const far = ahead === null ? null : onSpine(ahead);
    if (far) canvas.ahead(far);
    else canvas.ahead({ x: 0, y: 0, z: 1e4, turn: 0 });
    uniforms.uSkyInk!.value = clamp((own.drawn - 10) / 30, 0, 1) || (own.drawn > 100 ? 1 : 0);
    STROKES.forEach(({ id }, i) => (m.strokes[i] = ease(m.strokes[i]!, off.has(id) ? 0 : 1, 0.42, dt)));
    PAVING.forEach(({ id }, i) => (m.slabs[i] = ease(m.slabs[i]!, off.has(id) ? 0 : 1, 0.6, dt)));
    (uniforms.uStrokes!.value as number[]).splice(0, m.strokes.length, ...m.strokes);
    (uniforms.uSlabs!.value as { fromArray(list: number[]): void }).fromArray(m.slabs);

    // Beside the terrace it comes over the houses as he reaches the gate of the yard.
    const forth = inFrame(YARD, w.hero).forth;
    const near = longer ? coffee(w) : w.part >= 5 || forth > 29 || w.beats.chalk!.done !== null;
    const beside = longer?.beside(w) ?? null;
    if (beside !== null) m.sides = beside;
    else if (near && m.sides < white.sides) m.sides = Math.min(white.sides, m.sides + dt * 5);
    else m.sides = near ? Math.max(white.sides, m.sides - dt * Math.max(2, (m.sides - white.sides) * 1.6)) : 30;
    if ((longer ? coffee(w) : w.beats.chalk!.done !== null) && forth > YARD_ENDS + 1) m.yard = ease(m.yard, 1, 1.5, dt);
    uniforms.uYardEnds!.value = YARD_ENDS - m.yard * 44;
    m.round = ease(m.round, off.has("round") ? 0 : 1, 1.5, dt);
    const [gathers, bites, closes] = [white.gathers !== null || white.runs, white.inside > 0, white.sides < WHITE.sides[0] && white.sides > WHITE.sides[1] || white.ring < WHITE.ring[0] && white.ring > WHITE.ring[1]];
    const heat = bites ? 1 : gathers ? 0.75 + 0.25 * Math.sin(dream * 14) : closes ? 0.7 : 0.26 + 0.1 * Math.sin(dream * 2.1);
    m.heat += (heat - m.heat) * (1 - Math.exp(-dt * 9));
    (uniforms.uClose!.value as { set(x: number, y: number, z: number, w: number): void }).set(m.sides, white.ring < WHITE.ring[0] ? white.ring : 13.4, m.round, m.heat);
    // While it runs it is ahead of him along both rows of houses, so that he sees what he runs from.
    m.run = white.gathers !== null || white.runs ? ease(m.run, 1, 0.8, dt) : ease(m.run, 0, 1.4, dt);
    uniforms.uRun!.value = m.run * (2 - m.run);
    m.end = white.ring < WHITE.ring[0] ? ease(m.end, 1, 6, dt) : 0;
    uniforms.uEnd!.value = m.end * m.end * (3 - 2 * m.end);
    flakes(clamp(0.18 + white.speed * 0.25 + m.run, 0, 1));

    let gone = "";
    const drawn: Line[] = [];
    for (const [id, thing] of things) {
      const is = off.has(id);
      if (is) {
        gone += `${id} `;
        drawn.push(...thing.sketch);
      }
      const next = ease(thing.gone, is ? 1 : 0, id === LAMP ? 0.9 : 0.55, dt);
      if (next === thing.gone) continue;
      thing.gone = next;
      thing.piece.wipe(next, thing.way);
    }
    if (gone !== m.ghosts) {
      m.ghosts = gone;
      ghosts.set(drawn);
    }

    const around = (at: { x: number; z: number }): boolean => {
      const { side, forth } = inFrame(TERRACE, at);
      return m.end > 0.02 && Math.hypot(side, forth - 28) > white.ring && Math.abs(Math.atan2(side, forth - 28)) > 3.6 + (0.43 - 3.6) * uniforms.uEnd!.value;
    };
    const passed = (at: { x: number; z: number }): boolean => (around(at) ? true : longer?.apart(at) ? false : inFrame(front, at).forth < 0.2 || (far !== null && inFrame(far, at).forth > -0.5));
    halos.show(([x, , z], i) => !passed({ x, z }) && !(i === set.halos.length && off.has(LAMP)));

    showSheets(w, m, dt);
    gates.forEach(({ id, wall, leaf }, i) => {
      m.gates[i] = ease(m.gates[i]!, off.has(id) ? 1 : 0, 1.1, dt);
      const open = 1.75 * (1 - (1 - m.gates[i]!) ** 3) + 0.03 * Math.sin(dream * 0.9 + i);
      leaf.clear();
      if (!passed(wall)) for (const hand of [1, -1] as const) {
        const at = put({ x: wall.x, z: wall.z, turn: wall.turn }, hand * (wall.hw - 0.18), 0);
        leaf.at(at.x, 0.02, at.z, hand > 0 ? wall.turn + Math.PI + open : wall.turn - open);
      }
      leaf.show();
    });
    showBuckets(w, m, dream);
    showPails(w, dream);
    STEPS.forEach(({ id }, i) => {
      m.stoop[i] = ease(m.stoop[i]!, off.has(id) ? 1 : 0, 0.6, dt);
      stoop[i]!.wipe(m.stoop[i]!, YARD.turn + Math.PI);
    });
    showChalk(w, m, dt, hero);
    more?.show(scene);
  };

  /** Whoever stands behind the washing is seen on it as the lamp at the end of the alley throws him there. */
  function showSheets(w: World<StreetOwn>, m: Memory, dt: number): void {
    const lamp = { side: 0.6, forth: 27 };
    const behind = w.foes.map((foe) => ({ foe, ...inFrame(ALLEY, foe) })).filter(({ forth, side }) => forth > 0 && forth < 24 && Math.abs(side) < 5);
    sheets.forEach((sheet, i) => {
      const [state, { id, forth }] = [m.sheets[i]!, SHEETS[i]!];
      const down = w.off.has(id);
      state.fall = down ? Math.min(2, state.fall + dt / (state.fall < 1 ? 0.75 : 5)) : 0;
      let n = 0;
      for (const { foe, side, forth: on } of behind) {
        if (n === 4 || on < forth + 0.15) continue;
        const k = Math.min(2.2, (lamp.forth - forth) / Math.max(1, lamp.forth - on));
        const rises = foe.mood === "rise" ? clamp(foe.t / 0.8, 0, 1) : 1;
        // The sheet looks back at him, so what is on his left is on its right.
        sheet.who[n++]!.set(-(lamp.side + (side - lamp.side) * k), Math.min(1.35, 0.9 + (k - 1) * 0.35), foe.who === "blank" ? 1 : 2, rises * clamp(1.25 - (on - forth) * 0.07, 0.3, 1));
      }
      for (; n < 4; n++) sheet.who[n]!.set(0, 1, 0, 0);
      sheet.holes.forEach((hole, k) => {
        const at = w.own.holes[id]?.[k];
        hole.set(at ? -at[0] : 0, at?.[1] ?? 0, at ? 0.13 : 0);
      });
      sheet.show(state.fall, state.hit, state.way);
    });
  }

  function showBuckets(w: World<StreetOwn>, m: Memory, dream: number): void {
    const splats = uniforms.uSplats!.value as { set(x: number, y: number, z: number, w: number): void }[];
    buckets.forEach((one, i) => {
      one.clear();
      const bolt = w.bolts.find(({ id }) => id === w.own.buckets[i]);
      const at = BUCKETS[i]!;
      const spot = bolt ?? { x: at.x, y: at.y, z: at.z };
      const { side, forth } = inFrame(STREET, at);
      const floor = basinAt(side, forth - 65);
      const [a, b] = [put(STREET, 12, inFrame(STREET, at).forth - 0.6), put(STREET, -12, inFrame(STREET, at).forth + 0.6)];
      if (bolt) {
        one.at(spot.x, spot.y, spot.z, Math.sin(dream * 0.7 + i) * 0.5 + i, BUCKET);
        // It drips, and what has dripped shows from afar where it hangs.
        for (let k = 0; k < 3; k++) {
          const fall = (dream * 0.8 + k / 3 + i * 0.21) % 1;
          const y = floor + (spot.y - 0.45 - floor) * (1 - fall * fall);
          kit.quick.beam([spot.x, y + 0.16, spot.z], [spot.x, Math.max(floor + 0.02, y - 0.16), spot.z], 0.035, hex(PAINTS[i]!));
        }
        kit.quick.beam([spot.x, spot.y + 0.62 * BUCKET, spot.z], [at.x, ROPES + 0.5, at.z], 0.022, hex("#6b6250"));
      }
      if (w.own.hung) for (const end of [a, b]) kit.quick.beam([at.x, ROPES + 0.5, at.z], [end.x, 7.2, end.z], 0.03, hex("#2a3a40"));
      one.show();
      const splat = m.splats[i];
      const drips = bolt ? 0.5 * clamp(bolt.t / 2.5, 0, 1) : 0;
      splats[i]!.set(splat?.x ?? at.x, splat?.z ?? at.z, splat ? (splat.r = Math.min(1.7, splat.r + 0.14 * (1.75 - splat.r))) : drips, 0);
    });
  }

  /** They come down on their ropes out of the dark over the square, each on a beam of its own from the roof of the coffee house. */
  function showPails(w: World<StreetOwn>, dream: number): void {
    const islands = uniforms.uIslands!.value as { set(x: number, y: number, z: number, w: number): void }[];
    pails.forEach((one, i) => {
      one.clear();
      const at = PAILS[i]!;
      const bolt = w.bolts.find(({ id }) => id === w.own.pails[i]);
      if (bolt) {
        one.at(bolt.x, bolt.y, bolt.z, Math.sin(dream * 0.6 + i) * 0.5 + i * 2, BUCKET * 1.15);
        kit.quick.beam([bolt.x, bolt.y + 0.62 * BUCKET * 1.15, bolt.z], [at.x, 15, at.z], 0.028, hex("#6b6250"));
        for (let k = 0; k < 3; k++) {
          const fall = (dream * 0.8 + k / 3 + i * 0.21) % 1;
          const y = (bolt.y - 0.45) * (1 - fall * fall);
          kit.quick.beam([bolt.x, y + 0.16, bolt.z], [bolt.x, Math.max(0.02, y - 0.16), bolt.z], 0.04, hex(FRESH[i]!));
        }
      }
      one.show();
      const island = w.own.white.islands.find(({ from }) => from === i);
      islands[i]!.set(at.x, at.z, island ? wideOf(island) : 0, 0);
    });
  }

  function showChalk(w: World<StreetOwn>, m: Memory, dt: number, hero: { x: number; z: number }): void {
    const at = inFrame(YARD, hero);
    if (at.forth < -14 || at.forth > 40) return lively.set([]);
    // He turns his head after whoever goes by, a little too late.
    const looks = clamp((inFrame(YARD, DRAWING).side - at.side) * 0.5, -1, 1) * clamp(1.4 - Math.abs(at.forth - 6) * 0.08, 0, 1);
    // As he comes near, the old man is rubbed out, line by line from his feet up. The chair stays, and is empty.
    if (inYard(w) && at.forth > 4.4) m.left = ease(m.left, 1, 2.6, dt);
    const man = oldMan(Math.round(looks * 3) / 3);
    const cream: Line["color"] = [0.95, 0.92, 0.76];
    const lines: Line[] = onGround(DRAWING, DRAWN.turn, DRAWN.size, CHAIR, { wide: 0.06 + 0.02 * m.left, long: DRAWN.long, color: cream });
    if (m.left < 1) lines.push(...onGround(DRAWING, DRAWN.turn, DRAWN.size, man, { wide: 0.062, long: DRAWN.long, color: cream }).filter((line) => {
      const up = inFrame(YARD, { x: line.a[0], z: line.a[2] }).forth - inFrame(YARD, DRAWING).forth;
      return up / (2 * DRAWN.size * DRAWN.long) > m.left * 1.15 - 0.1;
    }));
    DOGS.forEach((dog, i) => {
      const chalk = w.own.chalk[i];
      m.chalk[i] = ease(m.chalk[i]!, chalk === "drawn" ? 0 : 1, chalk === "awake" ? 0.5 : 1.6, dt);
      const off = m.chalk[i]!;
      const hand = Math.sign(dog.side);
      const strokes = DOG.map((stroke) => stroke.map(([x, y]) => [x * hand, y] as const));
      if (off < 1) lines.push(...onGround(put(YARD, dog.side - hand * 0.2, dog.forth - 0.5), YARD.turn, 1.42, strokes, { wide: 0.055 * (1 - off * 0.8) }));
      else if (chalk === "smudged") lines.push(...onGround(put(YARD, dog.side - hand * 0.2, dog.forth - 0.5), YARD.turn, 1.42, strokes.slice(0, 2), { wide: 0.05, color: [0.36, 0.42, 0.42] }));
      if (chalk !== "drawn") return;
      // The lead: red, never still, with a loop at its end where a hand should be.
      const end = leadEnd(i, w.dream);
      const from = put(YARD, dog.side - hand * 0.85, dog.forth + 0.25);
      const [count, points] = [16, [] as Vec3[]];
      for (let k = 0; k <= count; k++) {
        const t = k / count;
        const swing = Math.sin(t * 9 - w.dream * 2.4 + i) * 0.13 * Math.sin(t * Math.PI);
        const { x, z } = put(YARD, inFrame(YARD, from).side + (end.side - inFrame(YARD, from).side) * t, inFrame(YARD, from).forth + (end.forth - inFrame(YARD, from).forth) * t + swing);
        points.push([x, 0.036, z]);
      }
      for (let k = 0; k < count; k++) lines.push({ a: points[k]!, b: points[k + 1]!, flat: true, wide: 0.085, color: LEAD });
      lines.push(...onGround(end, YARD.turn, 1, [circle(-hand * -0.2, 0, 0.26, 9, 0, Math.PI * 2, 0.18)], { wide: 0.075, color: LEAD }));
    });
    const begun = w.beats.quiet!.begun;
    m.plan = w.off.has(STEPS[0]!.id) ? (begun === null ? 0 : clamp((w.time - begun) / CHALKS.outline, 0, 1)) : 1;
    if (m.stoop.some((left) => left > 0)) lines.push(...stoopPlan(m.plan));
    if (uniforms.uBares!.value.y < 0.5) m.stoop.forEach((left, i) => left < 0.4 && lines.push(...stoopEdges(i)));
    for (const foe of w.foes) if (foe.who === "hound" && foe.beat === "chalk" && foe.mood !== "rise") {
      if (!m.trails.has(foe.id)) m.trails.set(foe.id, []);
      const trail = m.trails.get(foe.id)!;
      const last = trail.at(-1);
      if (!last || Math.hypot(last.x - foe.x, last.z - foe.z) > 0.42) trail.push({ x: foe.x, z: foe.z, t: 0 });
    }
    for (const [id, trail] of m.trails) {
      for (const spot of trail) spot.t += dt;
      while (trail.length > 0 && trail[0]!.t > TRAIL) trail.shift();
      if (trail.length === 0) m.trails.delete(id);
      trail.slice(1).forEach((to, i) => {
        const from = trail[i]!;
        lines.push({ a: [from.x, 0.035, from.z], b: [to.x, 0.035, to.z], flat: true, wide: 0.17 * (1 - to.t / TRAIL) + 0.015, color: CHALK });
      });
    }
    lively.set(lines);
  }

  return {
    draws: ["bucket"],
    show,
    ...(more?.pale && { pale: more.pale }),
    happen(event, world) {
      if (more?.happen?.(event, world)) return true;
      if (event.kind !== "own") return;
      const w = world as World<StreetOwn>;
      if (memory?.w !== world) memory = begin(w);
      const m = memory;
      const { x, y, z } = event;
      const at = { x, y, z };
      switch (event.what) {
        case "stroke":
          kit.sound("wave", at, 0.55, 1.25);
          return true;
        case "torn":
        case "wiped": {
          const thing = [...things].find(([id]) => {
            const wall = WIPED.find((one) => one.id === id)!;
            return Math.hypot(wall.x - x, wall.z - z) < 0.05;
          });
          const blank = w.foes.filter(({ who }) => who === "blank").sort((a, b) => Math.hypot(a.x - x, a.z - z) - Math.hypot(b.x - x, b.z - z))[0];
          if (thing) thing[1].way = thing[0] === LAMP ? "down" : event.what === "torn" ? onSpine(m.front).turn : blank ? Math.atan2(blank.x - x, blank.z - z) + Math.PI / 2 : 0;
          kit.sound("slash", at, event.what === "torn" ? 1 : 0.8, event.what === "torn" ? 0.5 + 0.1 * Math.sin(x * 9) : 0.62);
          if (event.what === "torn") kit.shake(0.12);
          kit.burst([x, 1, z], 22, [0.7, 0.75, 0.75], 3.4, 0.09, 5);
          kit.burst([x, 1, z], 12, hex("#3f6266"), 3, 0.08, 6);
          return true;
        }
        case "faded":
          for (const [id, thing] of things) {
            const wall = WIPED.find((one) => one.id === id)!;
            if (Math.hypot(wall.x - x, wall.z - z) < 0.05) thing.way = onSpine(m.front).turn;
          }
          return true;
        case "blank-sinks":
          // It goes back into the canvas it is made of.
          kit.sound("sight-out", at, 0.9, 1.2);
          for (const [y0, count] of [[0.2, 16], [0.9, 18], [1.6, 12]] as const) kit.burst([x, y0, z], count, [0.86, 0.9, 0.9], 1.8, 0.12, 7);
          return true;
        case "growls":
          kit.sound("windup", at, 1, 0.7);
          return true;
        case "blank-fills":
          kit.sound("sight-in", at, 0.6, 1.3);
          return true;
        case "buckets-hang":
          kit.sound("boss-creak-2", at, 0.8, 1.3);
          return true;
        case "splash": {
          const i = BUCKETS.findIndex((one) => Math.hypot(one.x - x, one.z - z) < 0.05);
          m.splats[i] = { x, z, r: 0.2 };
          kit.sound("embrace-burst", at, 0.7, 1.3);
          kit.burst([x, 2.6, z], 26, hex(PAINTS[i]!), 3.2, 0.13, 12);
          kit.burst([x, 0.2, z], 26, hex(PAINTS[i]!), 4.2, 0.1, 11);
          return true;
        }
        case "island": {
          const paint = hex(FRESH[Math.max(0, PAILS.findIndex((one) => Math.hypot(one.x - x, one.z - z) < 0.05))]!);
          kit.sound("embrace-burst", at, 1, 1.05);
          kit.sound("wave", at, 1, 1.4);
          kit.burst([x, 2.8, z], 40, paint, 4.6, 0.16, 12);
          for (let k = 0; k < 8; k++) kit.burst([x + Math.sin(k * 0.785) * 1.8, 0.2, z + Math.cos(k * 0.785) * 1.8], 7, paint, 3.4, 0.11, 11);
          kit.shake(0.5);
          return true;
        }
        case "paved":
          kit.sound("wave", at, 0.9, 0.9);
          kit.sound("stone-1", at, 0.8);
          return true;
        case "sheet-holed":
          kit.sound("dodge", at, 0.6, 1.2);
          kit.burst([x, y, z], 8, [0.62, 0.68, 0.64], 2, 0.05, 4);
          return true;
        case "sheet-shot":
        case "sheet-pulled":
        case "sheet-caught": {
          const on = inFrame(ALLEY, at);
          const i = SHEETS.reduce((best, one, k) => (Math.abs(one.forth - on.forth) < Math.abs(SHEETS[best]!.forth - on.forth) ? k : best), 0);
          const behind = inFrame(ALLEY, w.hero).forth < SHEETS[i]!.forth;
          Object.assign(m.sheets[i]!, { hit: clamp(-on.side / SHEETS[i]!.hw, -1, 1), way: event.what === "sheet-caught" ? 1 : behind ? -1 : 1 });
          kit.sound("dodge", at, 0.9, 0.7);
          if (event.what === "sheet-shot") kit.burst([x, y, z], 14, [0.62, 0.68, 0.64], 2.4, 0.08, 4);
          return true;
        }
        case "chalked":
          kit.sound("dodge", at, 0.7, 0.75);
          kit.sound("stone-1", at, 0.5, 1.3);
          for (const k of [-1, 0, 1]) kit.burst([x + k * 0.8, y + 0.1, z], 9, [0.8, 0.85, 0.82], 1.8, 0.06, 3);
          return true;
        case "chalk-wakes":
          kit.sound("rise", at, 1, 1.35);
          kit.burst([x, 0.3, z], 40, [0.8, 0.85, 0.82], 3, 0.07, 3);
          return true;
        case "white-gathers":
          kit.sound("windup", at, 1, 0.55);
          kit.shake(0.25);
          return true;
        case "white-leaps":
          kit.sound("wave", { ...w.hero }, 1, 0.55);
          kit.shake(0.5);
          return true;
        case "white-closes":
          kit.sound("embrace-close", at.x === ROUND.x ? { ...w.hero } : at, 0.9, 0.7);
          return true;
        case "white-bites":
          kit.sound("fizzle", { ...w.hero }, 0.8, 0.7);
          kit.burst([w.hero.x, 0.9, w.hero.z], 10, hex("#2f5aa0"), 1.6, 0.07, 2);
          return true;
        default:
          return;
      }
    },
  };
}
