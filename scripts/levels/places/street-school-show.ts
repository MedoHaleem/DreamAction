import { isPast, running, type Street } from "../../../src/levels/places/street-common";
import { isPale } from "../../../src/levels/places/street-pale";
import { DOGS, inFrame, put, YARD } from "../../../src/levels/places/street-plan";
import { forgetOf, spongeAt } from "../../../src/levels/places/street-school";
import { BLUES, CROSSED, DESKS, HALL_Y, HIGH, JAWS, PENCIL, PROVINCES, REGISTER, SCHOOL, SCHOOL_FLOORS, SPONGE, YARD_DOORS } from "../../../src/levels/places/street-school-plan";
import { SWEEPER, sweeperOf } from "../../../src/levels/places/street-square";
import { leadNow, LEADS, SOLES } from "../../../src/levels/places/street-yard";
import { clamp, type World } from "../../../src/levels/world";
import { hex, PaintMesh, random, scale, type Vec3 } from "../../../src/ui/campaign/town/mesh";
import type { Kit, Shown, Thing } from "../things";
import { type Canvas, createLines, createPiece, type Line } from "./street-canvas";
import { createSet, inPlace, movedTo } from "./street-kit";
import { bucket } from "./street-objects";
import { long, Room, shine, tone } from "./street-rooms";
import { ease } from "./street-west-show";

/** What moves in the school and on the two places he walks twice: the sponge, the map that forgets, the drawn stair, steps on bare canvas, and the chalk that has stayed. */

const { PI, min, sin, cos, floor } = Math;
const ROPE = hex("#6b6250");
const POTS = ["#d0453a", "#d99a35", "#3a78c8", "#3f9a5e"] as const;
/** Seconds for which a step on the canvas is seen. */
const STEP = 2.6;
const LEAD: Vec3 = [0.05, 0.06, 0.09];

/** One province of the map: fields, desert, hills, with a border sewn round it. */
function province(i: number): PaintMesh {
  const room = new Room(createSet(), SCHOOL);
  const { side, forth, half } = PROVINCES[i]!;
  const next = random(800 + i);
  const kinds = [["#c49a52", "#d0aa66", "#b88a48"], ["#6f9a58", "#83a862", "#5c8a50"], ["#8a6aa0", "#7a5c92", "#9a7ab0"]] as const;
  const colors = kinds[(i * 2 + floor(i / 3)) % 3]!;
  room.box(side, HIGH - 0.34, forth, half * 2 - 0.03, 0.335, half * 2 - 0.03, long("#6d5a44"), "");
  room.floor([side - half + 0.02, side + half - 0.02], [forth - half + 0.02, forth + half - 0.02], HIGH + 0.004, [1.5, 0.42], colors.map((color) => tone(color)), 810 + i, { vary: 0.3, gap: 0.004 });
  const edge = tone("#e0d6b4");
  for (const hand of [-1, 1]) for (let k = 0; k < 9; k++) {
    const u = -half + 0.32 + (k * (half * 2 - 0.64)) / 8;
    room.box(side + hand * (half - 0.12), HIGH + 0.012, forth + u, 0.07, 0.012, 0.36, edge, "b");
    room.box(side + u, HIGH + 0.012, forth + hand * (half - 0.12), 0.36, 0.012, 0.07, edge, "b");
  }
  // Hills, palms or furrows as a map shows them: small, and all seen from the south.
  for (let k = 0; k < 5; k++) {
    const [s, f] = [side + (next() - 0.5) * (half * 1.3), forth + (next() - 0.5) * (half * 1.3)];
    const mark = tone(["#7a5a30", "#33603a", "#4f3a6a"][kinds.indexOf(kinds[(i * 2 + floor(i / 3)) % 3]!)]!);
    for (const hand of [-1, 1]) room.turned(s + hand * 0.16, HIGH + 0.014, f, 0.07, 0.01, 0.5, -hand * 0.6, mark);
  }
  return movedTo(room.mesh, inPlace(SCHOOL, 0, 0));
}

/** Corners of the pieces of the drawn stair, from the floors that carry him. */
function drawnStair(): Map<string, { mesh: PaintMesh; lines: Line[] }> {
  const all = new Map<string, { mesh: PaintMesh; lines: Line[] }>();
  for (const id of [...PENCIL.map((one) => one.id), CROSSED.id]) {
    const mesh = new PaintMesh();
    const lines: Line[] = [];
    for (const one of SCHOOL_FLOORS) {
      if (one.shape !== "box" || one.id !== id) continue;
      const { x, z, turn = 0, hw, hd, y = 0, rise = 0 } = one;
      const at = (side: number, k: number, down = 0): Vec3 => {
        const p = put({ x, z, turn }, side * hw, (k * 2 - 1) * hd);
        return [p.x, y + rise * k - down, p.z];
      };
      const steps = Math.max(3, Math.round((hd * 2) / 0.42));
      for (let i = 0; i < steps; i++) {
        const [a, b, level] = [i / steps, (i + 1) / steps, (i + 0.5) / steps];
        const flat = (side: number, k: number, down = 0): Vec3 => { const p = at(side, k); return [p[0], y + rise * level - down, p[2]]; };
        // Paper has a light of its own, so that he sees every step before his foot is on it.
        const paper = { ...shine("#e6e8dc", 0.5 + ((i * 5) % 3) * 0.05), id: mesh.freshId() };
        mesh.quad(flat(-1, b), flat(1, b), flat(1, a), flat(-1, a), paper, [0, 1, 0]);
        mesh.quad(flat(1, b, 0.1), flat(-1, b, 0.1), flat(-1, a, 0.1), flat(1, a, 0.1), { ...paper, color: scale(paper.color, 0.6) }, [0, -1, 0]);
        for (const [s, t] of [[-1, 1], [1, -1]] as const) mesh.quad(flat(s, s > 0 ? b : a, 0.1), flat(s, s > 0 ? a : b, 0.1), flat(s, s > 0 ? a : b), flat(s, s > 0 ? b : a), { ...paper, color: scale(paper.color, 0.75) }, [t * -cos(turn), 0, t * sin(turn)]);
        lines.push({ a: flat(-1.03, a, -0.012), b: flat(1.03, a, -0.012), wide: 2.2, color: LEAD }, { a: flat(-0.98, a, -0.012), b: flat(-0.98, b, -0.012), wide: 2.4, color: LEAD }, { a: flat(0.98, a, -0.012), b: flat(0.98, b, -0.012), wide: 2.4, color: LEAD }, { a: flat(-0.3, a + (b - a) * 0.3, -0.012), b: flat(0.55, a + (b - a) * 0.42, -0.012), wide: 1, color: LEAD });
      }
      // A rail, quickly drawn.
      for (const s of [-1, 1]) {
        lines.push({ a: ((p): Vec3 => [p[0], p[1] + 0.95, p[2]])(at(s, 0)), b: ((p): Vec3 => [p[0], p[1] + 0.95, p[2]])(at(s, 1)), wide: 1.3 });
        for (const k of [0.05, 0.5, 0.95]) lines.push({ a: at(s, k), b: ((p): Vec3 => [p[0], p[1] + 0.98, p[2]])(at(s, k)), wide: 1.1 });
      }
      if (id === CROSSED.id) for (const s of [-1, 1]) lines.push({ a: ((p): Vec3 => [p[0], p[1] + 0.05, p[2]])(at(s, 0)), b: ((p): Vec3 => [p[0], p[1] + 0.05, p[2]])(at(-s, 1)), wide: 4, color: [0.8, 0.1, 0.05] });
    }
    all.set(id, { mesh, lines });
  }
  return all;
}

export function schoolShow(kit: Kit, canvas: Canvas): Shown {
  const { view, quick } = kit;
  const of = (build: (mesh: PaintMesh) => void, most = 1): Thing => {
    const mesh = new PaintMesh();
    build(mesh);
    return kit.thing(mesh, most);
  };
  const { uniforms } = canvas;
  const sponge = of((mesh) => {
    const next = random(821);
    for (let i = 0; i < 12; i++) mesh.box(-0.82 + (i % 6) * 0.33, 0.12 + floor(i / 6) * 0.82, (next() - 0.5) * 0.1, 0.36, 0.86, 0.8, { ...tone("#d8c27a", 0.8 + next() * 0.4), id: mesh.freshId() }, "");
    mesh.box(0, 1.82, 0, 2, 0.16, 0.7, long("#7a5638"), "");
    mesh.box(0, 0.02, 0, 2.05, 0.14, 0.86, { ...shine("#e8f0ec", 0.5), id: mesh.freshId() }, "");
    for (const x of [-0.7, 0.7]) mesh.bar([x, 1.9, 0], [x, 2.74, 0], 0.05, tone("#6f8286"), 6);
  });
  const blue = kit.thing(bucket("#2f66d8"), BLUES.length);
  const pots = POTS.map((paint) => kit.thing(bucket(paint)));
  const blots = POTS.map((paint) => of((mesh) => {
    for (let i = 0; i < 9; i++) mesh.lathe(sin(i * 0.7 + 1) * (0.5 + (i % 3) * 0.42), 0.02, cos(i * 0.7 + 1) * (0.5 + (i % 3) * 0.42), [[0.62 - (i % 3) * 0.12, 0], [0, 0.012]], { ...tone(paint, 0.9 + (i % 2) * 0.2), id: mesh.freshId() }, 11);
  }, 3));
  const leaf = of((mesh) => {
    mesh.box(0.8, 0, 0, 1.58, 2.55, 0.09, { ...long("#2f6b58"), id: mesh.freshId() });
    for (const [y, tall] of [[0.2, 0.9], [1.3, 1.05]] as const) mesh.box(0.8, y, 0, 1.16, tall, 0.13, { ...long("#244f45"), id: mesh.freshId() }, "");
    mesh.box(1.42, 1.1, 0, 0.08, 0.14, 0.2, tone("#c09a4c"), "");
  }, 2);
  const small = of((mesh) => {
    mesh.box(1.05, 0, 0, 2.1, 2.36, 0.09, { ...long("#2f6b58"), id: mesh.freshId() });
    mesh.box(1.05, 1.3, 0, 1.3, 0.7, 0.12, { ...shine("#ffc070", 1), id: mesh.freshId() }, "");
    mesh.box(1.05, 0.25, 0, 1.6, 0.8, 0.13, { ...long("#244f45"), id: mesh.freshId() }, "");
  });
  // Lines of the register, twenty on each side; the last has no name.
  const name = of((mesh) => {
    mesh.box(0, 0, 0, 0.02, 0.3, 0.56, { ...tone("#d8d2b4"), id: mesh.freshId() }, "");
    for (const [y, z, w] of [[0.17, 0.02, 0.42], [0.08, -0.06, 0.26]] as const) for (const x of [-0.013, 0.013]) mesh.box(x, y, z, 0.006, 0.035, w, { ...tone("#22303a"), id: mesh.freshId() }, "");
  }, REGISTER.names);
  const lid = of((mesh) => mesh.box(0, 0, -0.42, 1.4, 0.05, 0.84, { ...long("#7d5538"), id: mesh.freshId() }, ""), JAWS.length);

  const provinces = PROVINCES.map((one, i) => createPiece(view, province(i), { ...put(SCHOOL, one.side, one.forth) }, 4.2));
  const stair = [...drawnStair()].map(([id, { mesh, lines }]) => ({ id, piece: createPiece(view, mesh, inFrameSpot(id), 3), lines, gone: 1 }));
  const pencil = createLines(view, stair.reduce((sum, { lines }) => sum + lines.length, 0), { bare: true });
  const chalk = createLines(view, 420, { chalk: true });

  let known: World | null = null;
  let [pale, square, yard, doors, drew] = [0, 0, 0, [0, 0], "-"];
  let steps: { x: number; z: number; turn: number; foot: number; t: number }[] = [];
  let splats: { i: number; x: number; z: number; t: number }[] = [];
  let warn = 0;
  const isWiped = (w: Street): boolean => isPast(w, "lime") && !isPast(w, "sweeper") && !running(w, "own");
  const begin = (w: Street): void => {
    known = w;
    [pale, square, yard, doors, drew] = [0, isWiped(w) ? 1 : 0, w.own.yard.bare, [w.off.has("school-door") ? 1 : 0, w.off.has("stoop-door") ? 1 : 0], "-"];
    [steps, splats, warn] = [[], [], 0];
    for (const one of stair) one.piece.wipe((one.gone = w.off.has(one.id) ? 1 : 0));
    provinces.forEach((one) => one.wipe(0));
  };

  /** A Blank on bare canvas: he sees where it has stepped, what paint is on it, and amber where its brush will come down. */
  function sweeper(w: Street, dream: number, dt: number): void {
    const foe = sweeperOf(w);
    for (const one of steps) one.t += dt;
    steps = steps.filter(({ t }) => t < STEP);
    for (const { x, z, turn, foot, t } of steps) {
      const k = 1 - t / STEP;
      const at = put({ x, z, turn }, foot * 0.17, 0);
      quick.box([at.x, 0.03, at.z], [0.15 * k + 0.03, 0.02, 0.36], [0.1, 0.12, 0.15], 0, [0, turn, 0]);
    }
    if (!foe) return;
    // Its shadow is the one thing the white has not taken.
    quick.hoop([foe.x, foe.y + 0.03, foe.z], 0.44, 0.05, [0.24, 0.28, 0.32], 0, 12);
    const { worn } = w.own.square;
    if (worn) {
      const color = hex(POTS[worn.from]!);
      for (let i = 0; i < 9; i++) {
        const a = foe.heading + i * 2.4;
        const y = foe.y + 2.1 - i * 0.2;
        quick.box([foe.x + sin(a) * 0.24, y, foe.z + cos(a) * 0.24], [0.3, 0.34, 0.1], color, 0.35, [0, a, 0.2 * sin(i)]);
      }
      quick.box([foe.x, foe.y + 2.2, foe.z], [0.34, 0.08, 0.34], color, 0.4, [0, foe.heading, 0]);
    }
    if (foe.mood === "windup") {
      warn = min(1, warn + dt * 5);
      const mark = (foe.own as { mark?: { x: number; y: number; z: number; turn: number } | null }).mark ?? { x: foe.x, y: foe.y, z: foe.z, turn: foe.heading };
      const at = put(mark, 0, 1.5);
      const beat = 0.7 + 0.3 * sin(dream * 18);
      for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const) {
        const p = put({ ...at, turn: mark.turn }, a * 0.95, b * 0.95);
        quick.box([p.x, 0.07, p.z], [a ? 0.13 : 2.03, 0.04, a ? 2.03 : 0.13], hex("#d97a00"), 1.4 * beat * warn, [0, mark.turn, 0]);
      }
      // The same square stands over it, for whoever looks up and not down.
      quick.box([foe.x, foe.y + 2.75 + 0.05 * sin(dream * 9), foe.z], [0.3, 0.3, 0.06], hex("#d97a00"), 1.6 * beat, [0, foe.heading, PI / 4]);
    } else warn = 0;
  }

  return {
    pale: () => pale,
    show({ w: world, dream, dt }) {
      const w = world as Street;
      if (known !== world) begin(w);
      const { own, off } = w;
      const inside = isPast(w, "nothing") && !isPast(w, "bell");
      if (inside) canvas.sky(null);
      pale = ease(pale, isPale(own.pale) ? 1 : 0, 0.7, dt);
      square = ease(square, isWiped(w) ? 1 : 0, 3, dt);
      yard = own.yard.bare;
      const bares = uniforms.uBares!.value as { x: number; y: number };
      [bares.x, bares.y] = [square, yard];

      // Inside the light is dusty; on the chalk and on the canvas there is none but that of the cloth.
      if (inside) kit.mood?.({ air: "#5a625c", below: "#5a4c40", above: "#6f7f86", moon: "#5c6a74", haze: { clear: 16, each: 0.012, most: 0.6 } }, 1);

      doors = doors.map((one, i) => ease(one, off.has(i ? "stoop-door" : "school-door") ? 1 : 0, 1, dt));
      leaf.clear(); small.clear();
      const hinge = put(YARD, 11.1, YARD_DOORS.small + 1.06);
      small.at(hinge.x, 0.02, hinge.z, YARD.turn + PI / 2 + 1.9 * doors[0]!);
      for (const hand of [1, -1] as const) {
        const at = put(YARD, 11.14, YARD_DOORS.stoop + hand * 1.58);
        leaf.at(at.x, HALL_Y + 0.02, at.z, YARD.turn + (hand * PI) / 2 + (hand > 0 ? 2.9 : -2.9) * doors[1]!);
      }
      leaf.show(); small.show();

      sweeper(w, dream, dt);
      pots.forEach((one, i) => {
        one.clear();
        const bolt = w.bolts.find(({ id }) => id === own.square.pails[i]!.id);
        if (bolt) {
          one.at(bolt.x, bolt.y, bolt.z, sin(dream * 0.7 + i) * 0.5, 1.45);
          quick.beam([bolt.x, bolt.y + 0.9, bolt.z], [SWEEPER.pails[i]!.x, bolt.y + 9, SWEEPER.pails[i]!.z], 0.028, ROPE);
          quick.hoop([SWEEPER.pails[i]!.x, 0.04, SWEEPER.pails[i]!.z], SWEEPER.reach - 0.4, 0.05, hex(POTS[i]!), 0.2, 20);
        }
        one.show();
      });
      for (const one of splats) one.t += dt;
      blots.forEach((one, i) => {
        one.clear();
        if (square > 0) for (const at of splats) if (at.i === i) one.at(at.x, 0.012, at.z, at.x, min(1, 0.3 + at.t * 4));
        one.show();
      });

      const at = inFrame(SCHOOL, w.hero);
      const isNear = at.forth > -14 && at.forth < 76 && at.side > -20 && at.side < 60 && isPast(w, "chalk");
      sponge.clear(); blue.clear(); name.clear(); lid.clear();
      if (isNear) {
        const now = spongeAt(w.dream);
        sponge.at(now.x, now.y, now.z, SCHOOL.turn);
        for (let k = 0; k < 4; k++) {
          const p = put(SCHOOL, now.side - now.way * (0.5 + k * 0.4), SPONGE.forth + (k % 2 ? 0.3 : -0.3));
          quick.box([p.x, 0.035, p.z], [0.34, 0.012, 0.2], [0.75, 0.82, 0.82], 0.3, [0, SCHOOL.turn, 0]);
        }
        BLUES.forEach((one, i) => {
          const wait = clamp((own.school.blues[i]! - w.time) / 5, 0, 1);
          blue.at(one.x, one.y + 2.3 + 0.03 * sin(dream * 1.4 + i), one.z, i, 1.3 - 0.35 * wait);
          quick.beam([one.x, one.y + 2.9, one.z], [one.x, one.y + 4, one.z], 0.03, ROPE);
          if (wait === 0) for (let k = 0; k < 2; k++) { const y = one.y + 1.9 - 1.8 * (((dream * 0.8 + k / 2 + i * 0.3) % 1) ** 2); quick.beam([one.x, y + 0.14, one.z], [one.x, y - 0.14, one.z], 0.045, hex("#2f66d8"), 0.5); }
          if (isPale(own.pale)) quick.hoop([one.x, one.y + 0.06, one.z], 1.2 + 0.08 * sin(dream * 5), 0.07, hex("#3f7ff0"), 1.4, 22);
        });
        for (let i = own.school.names; i < REGISTER.names; i++) {
          const hand = i % 2 ? 1 : -1;
          const p = put(SCHOOL, hand * 2.16, 0.8 + (floor(i / 2) * (REGISTER.to - 1.4)) / 20);
          name.at(p.x, 1.62, p.z, SCHOOL.turn);
        }
        JAWS.forEach((desk, k) => {
          const { side, forth } = DESKS[desk]!;
          const open = own.school.jaws[k];
          const p = put(SCHOOL, side, forth + 0.42);
          if (!open) return lid.at(p.x, 0.83 + (running(w, "absent") ? Math.max(0, sin(dream * 3 + k * 2)) * 0.05 : 0), p.z, SCHOOL.turn);
          quick.box([p.x, 1.2, p.z], [1.4, 0.8, 0.05], hex("#7d5538"), 0, [0, SCHOOL.turn, 0]);
          for (let i = 0; i < 6; i++) { const tooth = put(SCHOOL, side - 0.55 + i * 0.22, forth - 0.36); quick.box([tooth.x, 0.9, tooth.z], [0.09, 0.16, 0.05], [0.85, 0.82, 0.7], 0.1, [0, SCHOOL.turn, 0]); }
        });
      }
      sponge.show(); blue.show(); name.show(); lid.show();

      const forgets = running(w, "map") ? own.school.forgets : 0;
      PROVINCES.forEach(({ side, forth, half }, i) => {
        const { pale: fades, gone } = forgetOf(i, forgets);
        provinces[i]!.wipe(gone ? 1 : fades * 0.96, SCHOOL.turn + i);
        if (fades <= 0 || gone) return;
        // Its border burns before it goes, in time to step off.
        for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const) {
          const p = put(SCHOOL, side + a * (half - 0.08), forth + b * (half - 0.08));
          quick.box([p.x, HIGH + 0.05, p.z], [a ? 0.1 : half * 2, 0.03, a ? half * 2 : 0.1], hex("#ff4a22"), 0.4 + 1.2 * fades, [0, SCHOOL.turn, 0]);
        }
      });

      let lines = "";
      for (const one of stair) {
        const next = ease(one.gone, off.has(one.id) ? 1 : 0, off.has(one.id) ? 0.9 : 0.55, dt);
        if (next !== one.gone) one.piece.wipe((one.gone = next), SCHOOL.turn + PI);
        if (!off.has(one.id)) lines += one.id;
      }
      if (lines !== drew) {
        drew = lines;
        pencil.set(stair.filter(({ id }) => !off.has(id)).flatMap((one) => one.lines));
      }
      const tip = own.school.pencil.next - 1;
      const since = tip >= 0 ? own.school.pencil.drawn[tip] : null;
      if (running(w, "pencil") && since != null && w.time - since < 0.7) {
        const [p, k] = [PENCIL[tip]!, (w.time - since) / 0.7];
        const q = [p.x + sin(k * 14) * 1.2, p.y + 0.2, p.z + cos(k * 14) * 1.2] as const;
        quick.beam([q[0], q[1], q[2]], [q[0] + 0.3, q[1] + 1.6, q[2] + 0.2], 0.14, hex("#d9a030"));
        quick.beam([q[0], q[1] - 0.2, q[2]], [q[0], q[1], q[2]], 0.07, [0.08, 0.08, 0.1]);
      }

      leads(w);
    },
    happen(event, world) {
      if (event.kind !== "own") return;
      const w = world as Street;
      const { what, x, y, z } = event;
      const at = { x, y, z };
      const burst = (count: number, color: string, fast = 3, up = 0.8): void => kit.burst([x, y + up, z], count, hex(color), fast, 0.11, 8);
      switch (what) {
        case "splash": {
          const i = SWEEPER.pails.findIndex((one) => Math.hypot(one.x - x, one.z - z) < 0.05);
          if (i < 0) return;
          splats = [...splats.filter((one) => one.i !== i), { i, x, z, t: 0 }];
          kit.sound("embrace-burst", at, 0.9, 1.2);
          for (const up of [2.4, 0.2]) burst(26, POTS[i]!, 4, up);
          return true;
        }
        case "step-left":
        case "step-right": {
          const foe = sweeperOf(w);
          steps.push({ x, z, turn: foe ? foe.heading : 0, foot: what === "step-left" ? 1 : -1, t: 0 });
          kit.sound("step", at, 0.7, 0.8);
          return true;
        }
        case "sweeper-warns":
          kit.sound("windup", at, 1.2, 1.15);
          kit.sound("sight-in", at, 0.8, 0.7);
          return true;
        case "sweeper-painted":
          kit.sound("slash", at, 0.8, 0.6);
          burst(24, POTS[w.own.square.worn?.from ?? 0]!, 3, 1.6);
          return true;
        case "sweeper-bare":
          kit.sound("fizzle", at, 0.8, 1.2);
          return true;
        case "fountain-runs":
          kit.sound("wave", at, 1.2, 0.8);
          for (const color of POTS) burst(16, color, 4.4, 1);
          return true;
        case "pale":
          kit.sound("sight-out", at, 1.1, 0.8);
          burst(34, "#2f5aa0", 2.6, 1.1);
          return true;
        case "coloured":
          kit.sound("sight-in", at, 1, 1);
          burst(26, "#3f7ff0", 2.4, 1.1);
          return true;
        case "blue-pours":
          kit.sound("embrace-burst", at, 0.9, 1.4);
          burst(30, "#2f66d8", 3, 2);
          return true;
        case "blue-stolen":
          kit.sound("sight-out", at, 1, 1.4);
          burst(24, "#2f66d8", 3, 1.4);
          return true;
        case "blue-back":
          kit.sound("sight-in", at, 1, 1.2);
          return true;
        case "sponge-wets":
          kit.sound("fizzle", at, 0.8, 0.9);
          burst(14, "#dfe6e2", 2, 0.3);
          return true;
        case "name-goes":
          kit.sound("dodge", at, 0.4, 1.5);
          return true;
        case "desk-opens":
          kit.sound("teeth-chatter", at, 1, 0.9);
          burst(10, "#7d5538", 2.4, 0.3);
          return true;
        case "province-pales":
          kit.sound("fizzle", at, 0.9, 0.8);
          return true;
        case "province-gone":
          kit.sound("stone-1", at, 1, 0.6);
          burst(30, "#cfd4c8", 3, 0);
          return true;
        case "province-back":
          kit.sound("wave", at, 0.6, 1.3);
          return true;
        case "pencil-draws":
          kit.sound("dodge", at, 0.9, 1.6);
          kit.sound("stone-1", at, 0.4, 1.6);
          return true;
        case "pencil-crosses":
          kit.sound("slash", at, 1, 1.4);
          return true;
        case "rubbed":
          kit.sound("fizzle", at, 0.7, 1.1);
          burst(18, "#d8d4c8", 1.8, 0.2);
          return true;
        case "sole":
          kit.sound("step", at, 0.9, 0.7);
          burst(8, "#cfd8d2", 1.4, 0.1);
          return true;
        default:
          return;
      }
    },
  };

  /** Only the chalk is left: the leads sway, and he walks on them. */
  function leads(w: Street): void {
    uniforms.uSoles!.value = w.own.yard.soles;
    if (yard <= 0) return void chalk.set([]);
    const list = uniforms.uLeads!.value as { set(x: number, y: number, z: number, w: number): void }[];
    const lines: Line[] = [];
    DOGS.forEach((_, i) => {
      const { from, to } = leadNow(i, w.dream);
      list[i]!.set(from.x, from.z, to.x, to.z);
      const [dx, dz] = [to.x - from.x, to.z - from.z];
      const far = Math.hypot(dx, dz);
      const spot = (k: number, off: number): Vec3 => [from.x + dx * k + (dz / far) * off, 0.036, from.z + dz * k - (dx / far) * off];
      for (let k = 0; k < 16; k++) {
        const wave = (t: number): number => sin(t * 9 - w.dream * 2.4 + i) * 0.12 * sin(t * PI);
        lines.push({ a: spot(k / 16, wave(k / 16)), b: spot((k + 1) / 16, wave((k + 1) / 16)), flat: true, wide: 0.1, color: [0.95, 0.2, 0.12] });
        for (const hand of [-1, 1]) lines.push({ a: spot(k / 16, hand * (LEADS.half - 0.12)), b: spot((k + 0.8) / 16, hand * (LEADS.half - 0.1)), flat: true, wide: 0.04, color: [0.8, 0.86, 0.82] });
      }
      // The loop at its end, where a hand should be.
      for (let k = 0; k < 9; k++) { const [a, b] = [(k / 9) * PI * 2, ((k + 1) / 9) * PI * 2]; lines.push({ a: [to.x + sin(a) * 0.32, 0.037, to.z + cos(a) * 0.32], b: [to.x + sin(b) * 0.32, 0.037, to.z + cos(b) * 0.32], flat: true, wide: 0.08, color: [0.95, 0.2, 0.12] }); }
    });
    SOLES.slice(0, w.own.yard.soles).forEach((one, i) => {
      const hand = i % 2 ? 1 : -1;
      for (const [low, high, wide] of [[-0.3, 0.12, 0.09], [0.2, 0.34, 0.075]] as const) {
        const [a, b] = [put({ ...one, turn: YARD.turn }, hand * 0.03, low), put({ ...one, turn: YARD.turn }, hand * 0.03, high)];
        lines.push({ a: [a.x, 0.037, a.z], b: [b.x, 0.037, b.z], flat: true, wide, color: [0.95, 0.92, 0.76] });
      }
    });
    chalk.set(lines);
  }
}
function inFrameSpot(id: string): { x: number; z: number } {
  return [...PENCIL, CROSSED].find((one) => one.id === id)!;
}
