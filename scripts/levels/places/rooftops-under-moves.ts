import { CISTERN_MEETS } from "../../../src/levels/meets/rooftops";
import { type RoofsOwn, TIPPING } from "../../../src/levels/places/rooftops";
import { BRAKE, HANGING, type HangingName, HOUSE, HUT, JETS, MAIN, mainAt, SCALES, TURNS, YARD } from "../../../src/levels/places/rooftops-under";
import { HOOK } from "../../../src/levels/places/rooftops-way";
import type { Level, World } from "../../../src/levels/world";
import { blend, FINE_STROKES, hex, LONG_STROKES, PaintMesh, random, scale, Skin, type Vec3 } from "../../../src/ui/campaign/town/mesh";
import type { Scene, Thing } from "../things";
import { PAINTED } from "./rooftops-heights";
import { type Moves, since, still, type Tools } from "./rooftops-heights-moves";
import { settle } from "./rooftops-house";
import { farHouse } from "./rooftops-parts";
import { lantern, plain, TINT, type Yard } from "./rooftops-props";
import { craneArm, craneLoad, CRANE } from "./rooftops-site";
import { hangHalos } from "./rooftops-sky";
import { BEAM, hangingHouse, houseTurned, houseUpright, pan, PAN_ROPE } from "./rooftops-under";

/** What moves in the third turn: the house that turns over, water, houses that swing, the scales, the brake, and the crane with its slab. */

const [AMBER, CANDLE, WATER, FOAM, IRON] = [hex("#ffb23e"), hex("#ffdca0"), hex("#8fb9d8"), hex("#dceaf4"), scale(TINT.iron, 1.1)];
const ownOf = (w: World): RoofsOwn => w.own as RoofsOwn;
const clamp = (t: number): number => Math.max(0, Math.min(1, t));
const ease = (t: number): number => clamp(t) ** 2 * (3 - 2 * clamp(t));
/** Seconds of its turning at which one side of the house takes the place of the other. */
const SWAPS = 2.2;
/** The air down there: the light comes from the drowned lamps below, and little of it from the moon. */
const BELOW = { air: "#3a3560", below: "#a3683a", above: "#2c3466", moon: "#6a6796", haze: { clear: 18, each: 0.009, most: 0.76 } } as const;

/** `slab` is the last piece of floor, which hangs from the crane until it lies where it belongs. */
export function underMoves(tools: Tools, level: Level, slab: Thing): Moves {
  const { kit, yard, thing, at, chance, settles } = tools;

  // ---------- The house that turns over ----------

  const dressed = (seed: number, make: (one: Yard, of: Level) => void): { put(there: boolean): void } => {
    const one: Yard = { mesh: new PaintMesh([[0, 0, 0, 0]], { next: seed }), next: random(seed), lamps: [], halos: [] };
    make(one, level);
    const put = still(kit, settle(one.mesh));
    const glows = one.halos.length ? hangHalos(kit.view, one.halos) : null;
    let was: boolean | null = null;
    return {
      put(there) {
        if (there === was) return;
        was = there;
        put(there ? [0, 0, 0] : null);
        glows?.(one.halos.map(({ at: [x, y, z] }): Vec3 => [x, there ? y : -200, z]));
      },
    };
  };
  const [upright, turned] = [dressed(3100, houseUpright), dressed(3200, houseTurned)];
  const leaf = thing((() => {
    const one = yard(800);
    const { mesh } = one;
    // Its hinge is the origin, and it lies along x.
    for (let i = 0; i < 6; i++) mesh.box(HUT.door * 2 * ((i + 0.5) / 6), 0.02, 0, (HUT.door * 2) / 6 - 0.015, 2.1, 0.07, { color: scale(PAINTED.velvet, 0.75 + chance(i, 4) * 0.4), skin: Skin.wood, map: LONG_STROKES, id: mesh.freshId() }, "");
    for (const y of [0.3, 1.65]) mesh.box(HUT.door, y, 0, HUT.door * 2 - 0.1, 0.15, 0.13, { color: scale(TINT.wood, 0.7), skin: Skin.wood, id: mesh.freshId() }, "");
    for (const s of [-1, 1]) mesh.lathe(HUT.door * 2 - 0.16, 1, s * 0.09, [[0, -0.05], [0.05, 0], [0, 0.05]], plain(mesh, TINT.gold), 7);
    return one;
  })(), 2, 1);
  const swinging = thing((() => {
    const one = yard(805);
    lantern(one, [0, -0.75, 0], { size: 1.2 });
    one.mesh.bar([0, 0, 0], [0, -0.76, 0], 0.015, plain(one.mesh, TINT.iron), 4);
    return one;
  })(), 1, 1);
  const grille = thing((() => {
    const one = yard(810);
    const iron = plain(one.mesh, scale(TINT.rust, 0.7));
    for (let i = 0; i <= 11; i++) one.mesh.bar([0, 0, -1.65 + i * 0.3], [0, 2.35 + (i % 2) * 0.12, -1.65 + i * 0.3], 0.038, iron, 6);
    for (const y of [0.18, 1.15, 2.1]) one.mesh.box(0, y, 0, 0.09, 0.1, 3.44, iron, "");
    return one;
  })(), 1, 1);
  const doors = { "hut-north": since(), "hut-south": since(), grille: since() };
  const hut = { x: (HUT.x0 + HUT.x1) / 2, z: (HUT.z0 + HUT.z1) / 2 };
  const showHouse = (scene: Scene, step: number): void => {
    const { w, clock } = scene;
    const { turns } = ownOf(w).under;
    const over = turns !== null && turns >= SWAPS;
    upright.put(!over);
    turned.put(over);
    for (const [id, z, s] of [["hut-north", HUT.z1, 1], ["hut-south", HUT.z0, -1]] as const) {
      const shut = !w.off.has(id);
      const t = doors[id](shut, step);
      const open = shut ? 1 - ease(t / 0.22) : settles(t / 0.7);
      leaf.put(at(hut.x - HUT.door, HOUSE.y, z, -s * 1.75 * open));
    }
    const barred = !w.off.has("grille");
    const up = barred ? 1 - ease(doors.grille(true, step) / 0.5) : ease(doors.grille(false, step) / 1.4);
    if (up < 1 && over) grille.put(at(MAIN.from.x, HOUSE.y - 2.6 * up, MAIN.from.z));
    // The lamp in the hut goes right round, and with it everything that was not nailed down.
    const k = turns === null ? 0 : clamp((turns - TURNS.from) / (TURNS.to - TURNS.from));
    const spins = ease(k) * Math.PI * 2;
    const after = turns === null || k < 1 ? 0 : 0.5 * Math.exp(-(turns - TURNS.to) * 1.1) * Math.sin((turns - TURNS.to) * 6);
    swinging.put(at(hut.x, HOUSE.y + HUT.high - 0.05 - 0.9 * Math.sin(k * Math.PI), hut.z, Math.PI / 2, 0, spins + after + 0.03 * Math.sin(clock * 1.3)));
    if (k <= 0 || k >= 1) return;
    for (let i = 0; i < 16; i++) {
      // Streaks of light, as the lamps outside go past every crack.
      const a = spins * 2 + i * 0.39 + chance(i, 2);
      const r = 1.75 + chance(i, 3) * 0.25;
      const [y, z] = [HOUSE.y + 1.4, hut.z];
      const on = (b: number): Vec3 => [hut.x + (chance(i, 4) - 0.5) * 3.8, Math.max(HOUSE.y + 0.03, Math.min(HOUSE.y + 2.7, y + Math.sin(b) * r)), z + Math.cos(b) * r];
      kit.quick.beam(on(a), on(a + 0.35), 0.03, i % 3 ? TINT.gold : hex("#ff7a4a"), 1.4 * Math.sin(k * Math.PI));
      if (i < 9) {
        const b = spins + i * 0.7;
        const c = on(b);
        kit.quick.box([c[0], c[1], hut.z + Math.cos(b) * 1.35], [0.12, 0.3, 0.12], [TINT.olive, TINT.rose, TINT.ochre][i % 3]!, 0, [b * 2, i, b]);
      }
    }
  };

  // ---------- The burst main, and the pantry ----------

  const showWater = ({ w, clock }: Scene, step: number): void => {
    for (const { x } of JETS.at) {
      const y = mainAt(x);
      const zone = w.zones.find((one) => one.kind === "jet" && Math.abs(one.x - x) < 0.5);
      const t = zone ? zone.t : null;
      // Before it stands it bubbles; then it is there at once, and drops all at once.
      const high = t === null ? 0.16 : t < 0.35 ? 0.2 + t : Math.min(1, (t - 0.35) / 0.1) * 2.3 * clamp((JETS.stands - t) / 0.16);
      const n = 15;
      for (let i = 0; i < n; i++) {
        const z = MAIN.from.z - MAIN.half + 0.1 + (i / (n - 1)) * (MAIN.half * 2 - 0.2);
        const h = high * (0.72 + 0.34 * Math.sin(clock * 23 + i * 2.4) ** 2);
        const off = 0.09 * Math.sin(clock * 17 + i * 1.9);
        kit.quick.beam([x + off * 0.4, y - 0.05, z], [x + off + 0.1, y + h, z + 0.05 * Math.sin(clock * 13 + i)], t === null ? 0.05 : 0.15, i % 3 ? WATER : FOAM, 0.42);
        if (high > 1) kit.quick.beam([x + off + 0.1, y + h, z], [x + off + 0.34 + 0.2 * chance(i, 3), y + h * 0.72, z + (chance(i, 5) - 0.5) * 0.4], 0.09, FOAM, 0.5);
      }
      if (high > 1 && Math.random() < step * 24) kit.burst([x, y + high * 0.8, MAIN.from.z + (Math.random() - 0.5) * 3], 3, FOAM, 2.6, 0.07, 1);
    }
    // In the pantry the drops fall up, from a puddle on what was the ceiling to where the table stands.
    for (let i = 0; i < 9; i++) {
      const run = (clock * 0.42 + chance(i, 6)) % 1;
      const [x, z] = [68.6 + chance(i, 7) * 2.6, 139.2 + chance(i, 8) * 2.6];
      kit.quick.box([x, 0.05 + run * run * 5, z], [0.045, 0.1 + run * 0.12, 0.045], WATER, 0.7);
      if (run < 0.2) kit.quick.hoop([x, 0.03, z], 0.08 + run * 1.4, 0.02, WATER, 0.6 * (1 - run * 5), 9);
    }
  };

  // ---------- Houses that hang ----------

  const names = Object.keys(HANGING) as HangingName[];
  const houses = names.map((name, i) => thing((() => {
    const one = yard(820 + i * 9);
    hangingHouse(one, name, level, farHouse);
    return one;
  })(), 1, 0.85));
  const showHouses = ({ mover }: Scene): void => {
    for (const [i, name] of names.entries()) {
      const { x, y, z, turn } = mover(name);
      const home = HANGING[name];
      // It hangs from far above, so it hardly leans; as much as his feet do not notice.
      houses[i]!.put(at(x, y, z, turn, -(z - home.z) * 0.012, (x - home.x) * 0.012));
    }
  };

  // ---------- The scales ----------

  const pans = thing((() => {
    const one = yard(860);
    pan(one, PAN_ROPE);
    return one;
  })(), 2, 0.95);
  const weight = thing((() => {
    const one = yard(864);
    const iron = plain(one.mesh, scale(TINT.iron, 0.9));
    one.mesh.lathe(0, 0, 0, [[1.15, 0], [1.3, 0.12], [1.05, 1.5], [0.5, 1.75], [0.36, 2], [0.5, 2.15], [0.3, 2.4], [0, 2.44]], iron, 16);
    for (const up of [0.4, 1.2]) one.mesh.lathe(0, up, 0, [[1.27 - up * 0.15, 0], [1.31 - up * 0.15, 0.04], [1.25 - up * 0.15, 0.1]], plain(one.mesh, TINT.ochre), 16);
    return one;
  })(), 1, 1);
  const beam = thing((() => {
    const one = yard(868);
    const { mesh } = one;
    const brass = { color: scale(TINT.ochre, 0.75), map: LONG_STROKES, id: mesh.freshId() };
    for (const s of [-1, 1]) {
      mesh.wire([[0, 0.5, 0], [s * 1.2, 0.42, 0], [s * 2.8, 0.1, 0], [s * BEAM.arm, 0, 0]], 0.13, brass, 7);
      mesh.wire([[0, -0.35, 0], [s * 1.4, -0.2, 0], [s * BEAM.arm, 0, 0]], 0.08, brass, 6);
      for (const x of [0.8, 1.7, 2.6]) mesh.bar([s * x, -0.3 + x * 0.07, 0], [s * x, 0.46 - x * 0.13, 0], 0.04, brass, 5);
      mesh.lathe(s * BEAM.arm, -0.2, 0, [[0, 0], [0.2, 0.1], [0.2, 0.3], [0, 0.4]], brass, 9);
    }
    mesh.bar([0, 0.4, 0], [0, 2, 0], 0.05, brass, 5);
    mesh.lathe(0, 1.9, 0, [[0, 0], [0.16, 0.2], [0, 0.6]], { color: TINT.gold, glow: 1.4, map: FINE_STROKES, id: mesh.freshId() }, 7);
    return one;
  })(), 1, 1);
  const [sackMesh, sackFalls] = [true, false].map((lit) => thing((() => {
    const one = yard(872);
    const look = (k: number) => ({ color: lit ? scale(AMBER, k) : scale(TINT.rope, k), glow: lit ? 1.15 : 0, map: FINE_STROKES, id: one.mesh.freshId() });
    one.mesh.lathe(0, -0.44, 0, [[0, 0], [0.3, 0.04], [0.42, 0.26], [0.38, 0.52], [0.19, 0.74], [0.1, 0.8], [0.2, 0.95], [0, 0.96]], look(0.9), 12);
    one.mesh.lathe(0, 0.32, 0, [[0.12, 0], [0.15, 0.03], [0.12, 0.07]], { color: scale(TINT.rope, 0.8), map: FINE_STROKES, id: one.mesh.freshId() }, 10);
    for (const y of [-0.24, 0.02]) one.mesh.lathe(0, y, 0, [[0.4, 0], [0.435, 0.02], [0.4, 0.05]], look(0.55), 12);
    return one;
  })(), 3, 1)) as [Thing, Thing];
  let cut: { x: number; y: number; z: number; t: number }[] = [];
  const showScales = ({ mover, w, clock }: Scene, step: number): void => {
    const [a, b] = [mover("pan-a"), mover("pan-b")];
    const middle = (SCALES.high + SCALES.low) / 2;
    const tilt = Math.asin(((a.y - middle) / (SCALES.high - middle)) * 0.55);
    // Where the first pan hangs its arm is up when it is.
    beam.put(at(BEAM.x, BEAM.y, SCALES.z, 0, 0, -tilt));
    const end = (s: number): Vec3 => [BEAM.x + s * BEAM.arm * Math.cos(tilt), BEAM.y - s * BEAM.arm * Math.sin(tilt), SCALES.z];
    for (const [now, s] of [[a, -1], [b, 1]] as const) {
      pans.put(at(now.x, now.y, now.z));
      kit.quick.beam([now.x, now.y + PAN_ROPE, now.z], end(s), 0.07, IRON);
    }
    weight.put(at(b.x, b.y, b.z));
    for (const bolt of w.bolts) if (bolt.kind === "sack") {
      sackMesh.put(at(bolt.x, bolt.y, bolt.z, 0.4 * Math.sin(clock * 0.9 + bolt.id), 0, 0.1 * Math.sin(clock * 2.6 + bolt.id)));
      const to = end(-1);
      kit.quick.beam([bolt.x, bolt.y + 0.45, bolt.z], [bolt.x + (to[0] - bolt.x) * 0.72, to[1] - 0.6, bolt.z + (to[2] - bolt.z) * 0.72], 0.04, TINT.rope);
      kit.quick.beam([bolt.x + (to[0] - bolt.x) * 0.72, to[1] - 0.6, bolt.z + (to[2] - bolt.z) * 0.72], to, 0.05, IRON);
    }
    // Before he stands on the pan they hang there already, unlit.
    for (const one of cut) {
      one.t += step;
      sackFalls.put(at(one.x, one.y - 6 * one.t * one.t, one.z, one.t * 2, one.t * 3));
    }
    cut = cut.filter(({ t }) => t < 2.4);
  };

  // ---------- The yard ----------

  const load = thing((() => {
    const one = yard(880);
    craneLoad(one);
    return one;
  })(), 1, 0.9);
  const lever = thing((() => {
    const one = yard(884);
    one.mesh.bar([0, 0, 0], [0, 0, 0.75], 0.05, plain(one.mesh, TINT.iron), 6);
    return one;
  })(), 1, 1);
  const knob = thing((() => {
    const one = yard(886);
    one.mesh.lathe(0, -0.27, 0, [[0, 0], [0.19, 0.08], [0.27, 0.27], [0.19, 0.46], [0, 0.54]], { color: AMBER, glow: 1.4, map: FINE_STROKES }, 12);
    return one;
  })(), 1, 1);
  const rubble = thing((() => {
    const one = yard(888);
    const { mesh, next } = one;
    for (let i = 0; i < 80; i++) {
      const [a, r] = [next() * 6.28, next() ** 0.7 * 1.9];
      mesh.turnedBox(Math.sin(a) * r, Math.max(0, 0.34 - r * 0.22) * next(), Math.cos(a) * r, 0.26, 0.11, 0.15, next() * 3, { color: scale(TINT.brick, 0.65 + next() * 0.7), map: FINE_STROKES, id: mesh.freshId() });
    }
    for (let i = 0; i < 6; i++) mesh.turnedBox((next() - 0.5) * 2, 0.1 + i * 0.03, (next() - 0.5) * 2, 0.16, 0.04, 1 + next(), next() * 3, { color: TINT.plank, skin: Skin.wood, map: LONG_STROKES, id: mesh.freshId() });
    return one;
  })(), 1, 1);
  const showYard = ({ w, clock }: Scene): void => {
    const { brake } = ownOf(w).under;
    const gone = brake && "gone" in brake ? brake.gone : null;
    const [x, z] = [BRAKE.x, BRAKE.z];
    const top = YARD.y + 7.2;
    const falls = gone === null ? 0 : clamp((gone - 0.3) / (BRAKE.warns - 0.3)) ** 2;
    if (gone === null || gone < BRAKE.warns) {
      load.put(at(x, top - falls * 4.55, z, 0.25 + 0.12 * Math.sin(clock * 0.4), 0.03 * Math.sin(clock * 0.9), 0.03 * Math.sin(clock * 0.7)));
      if (falls === 0) kit.quick.beam([x, top, z], [x, top + 0.2, z], 0.05, IRON);
    } else rubble.put(at(x, YARD.y, z));
    const thrown = gone === null ? 0 : settles(gone / 0.35);
    lever.put(at(x, YARD.y + 1.3, z, 0.5, -0.5 + thrown * 1.25));
    if (w.bolts.some(({ kind }) => kind === "brake")) {
      knob.at(x, BRAKE.y, z, clock, 1 + 0.12 * Math.sin(clock * 5));
      kit.quick.hoop([x, YARD.y + 0.035, z], BRAKE.r, 0.06, AMBER, 0.5 + 0.3 * Math.sin(clock * 4), 34);
    }
    for (const zone of w.zones) if (zone.kind === "bricks" && zone.t < zone.warn) {
      const k = zone.t / zone.warn;
      kit.quick.hoop([zone.x, zone.y + 0.05, zone.z], BRAKE.r, 0.13, hex("#ff4a22"), 1.6, 40);
      kit.quick.hoop([zone.x, zone.y + 0.05, zone.z], BRAKE.r * k, 0.09, hex("#ff4a22"), 1.2, 28);
    }
  };

  // ---------- The crane ----------

  const arm = thing((() => {
    const one = yard(610);
    craneArm(one);
    return one;
  })(), 1, 0.8);
  const block = thing((() => {
    const one = yard(612);
    const iron = plain(one.mesh, TINT.iron);
    one.mesh.box(0, -0.5, 0, 0.42, 0.7, 0.3, plain(one.mesh, blend(TINT.ochre, TINT.rust, 0.5)), "");
    one.mesh.wire([[0, -0.5, 0], [0.2, -0.8, 0], [0, -1.05, 0], [-0.17, -0.86, 0]], 0.06, iron, 6);
    return one;
  })(), 1, 1);
  const lit = thing((() => {
    const one = yard(614);
    lantern(one, [0, 0, 0], { size: 1.35 });
    return one;
  })(), 4, 1);
  /** The neighbours answer: when a foot of the Cistern comes out of the roof, and when it roars, the hook swings on its ropes. */
  const answers = (t: number): number => [...CISTERN_MEETS.feet, CISTERN_MEETS.stamps, CISTERN_MEETS.roars].reduce((sum, one) => sum + (t < one ? 0 : 0.2 * Math.exp(-(t - one) * 1.5) * Math.sin((t - one) * 5)), 0);
  const free = since();
  const showCrane = ({ w, mover, clock }: Scene, step: number): void => {
    const hangs = !w.off.has("hook");
    const t = free(hangs, step);
    const { x, z, high } = CRANE;
    const now = hangs ? mover("hook") : { x: TIPPING.x, y: TIPPING.y, z: TIPPING.z };
    const heading = Math.atan2(now.x - HOOK.x, now.z - HOOK.z);
    // Once it has set him down it draws its hook in, and turns a little with the wind as it always did.
    const back = hangs ? 0 : ease(t / 7);
    const turn = Math.atan2(Math.cos(heading), -Math.sin(heading)) * (1 - back) + (-0.16 + 0.11 * Math.sin(clock * 0.13)) * back;
    const r = HOOK.r + (CRANE.hook - HOOK.r) * back;
    arm.put(at(x, high, z, turn));
    const top: Vec3 = [x - Math.cos(turn) * r, high + 0.4, z + Math.sin(turn) * r];
    const swings = w.meet ? answers(w.meet.t) : 0;
    const low = hangs ? now.y + 6 : TIPPING.y + 6 + (high + 0.4 - CRANE.drop - TIPPING.y - 6) * back;
    const hook: Vec3 = [top[0] + 0.2 * back * Math.sin(clock * 0.8), low, top[2] - swings * CRANE.drop];
    for (const s of [-0.12, 0.12]) kit.quick.beam([top[0] + s, top[1], top[2]], [hook[0] + s, hook[1], hook[2]], 0.04, IRON);
    block.put(at(hook[0], hook[1], hook[2], turn, swings));
    if (!hangs) return;
    const { sway } = ownOf(w).under;
    // Under his feet it leans only as far as they do not notice.
    slab.put(at(now.x, now.y, now.z, 0, -sway.z * 0.3, sway.x * 0.3));
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
      const edge = TIPPING.half - 0.15;
      kit.quick.beam([hook[0], hook[1] - 1, hook[2]], [now.x + sx * edge, now.y + (sx * sway.x + sz * sway.z) * edge * 0.3, now.z + sz * edge], 0.045, TINT.rope);
      const share = 0.27;
      lit.put(at(now.x + sx * edge + (hook[0] - now.x - sx * edge) * share, now.y + (hook[1] - 1 - now.y) * share - 0.1, now.z + sz * edge + (hook[2] - now.z - sz * edge) * share, 0.4 * clock * 0.1, 0.06 * Math.sin(clock * 1.7 + sx), 0.06 * Math.sin(clock * 1.4 + sz)));
      kit.quick.box([now.x + sx * edge, now.y + 0.09, now.z + sz * edge], [0.24, 0.2, 0.24], TINT.rust);
    }
  };

  /** How far the light has changed over to that from below, 0..1. */
  let below = 0;
  /** Doors that somebody knocks at, and for how long the light round them has stood. */
  let knocks: { x: number; y: number; z: number; t: number }[] = [];
  const showKnocks = (step: number): void => {
    for (const one of knocks) {
      one.t += step;
      const k = clamp(one.t * 8) * clamp((1.5 - one.t) * 1.6);
      const jolt = 0.02 * Math.sin(one.t * 60) * Math.exp(-one.t * 5);
      // A thread of candle light on both sides of the leaf, and what of it falls on the floor.
      for (const s of [-1, 1]) {
        for (const u of [-0.58, 0.58]) kit.quick.box([one.x + u + jolt, one.y + 0.08, one.z + s * 0.07], [0.05, 2.12, 0.03], CANDLE, 2.4 * k);
        for (const up of [0.05, 2.2]) kit.quick.box([one.x + jolt, one.y + up, one.z + s * 0.07], [1.2, 0.05, 0.03], CANDLE, 2.4 * k);
        kit.quick.box([one.x, one.y + 0.035, one.z + s * (0.2 + 0.45 * k)], [1.05, 0.012, 0.9 * k], CANDLE, 0.8 * k);
      }
    }
    knocks = knocks.filter(({ t }) => t < 1.4);
  };
  return {
    show(scene, step) {
      const { w, hero } = scene;
      const { turns } = ownOf(w).under;
      const deep = w.part >= 8 && w.part <= 10 && hero.y < 7 && turns !== null && turns > SWAPS ? (w.part === 10 ? 0.6 : 1) : 0;
      below += Math.max(-step * 0.5, Math.min(step * 0.8, deep - below));
      if (below > 0.001) kit.mood?.(BELOW, below);
      showCrane(scene, step);
      if (w.part >= 6 || hero.z > 105) showHouse(scene, step);
      if (hero.x > 30 && hero.z > 125) {
        showHouses(scene);
        showScales(scene, step);
        showKnocks(step);
        showYard(scene);
      }
      if (hero.x > 40 && hero.x < 82 && hero.y < 6) showWater(scene, step);
    },
    happen({ what, x, y, z }) {
      const here = { x, y, z };
      switch (what) {
        case "door-falls":
          kit.sound("boss-snap", here, 1.4, 0.8);
          kit.shake(0.5);
          return true;
        case "turns-over":
          kit.sound("boss-creak", here, 2.4, 0.45);
          kit.sound("boss-whirl", here, 1.5, 0.5);
          kit.sound("stone", here, 1.4, 0.5);
          kit.shake(1.6);
          return true;
        case "door-opens":
          kit.sound("boss-creak", here, 1.2, 1.1);
          kit.sound("boss-land", here, 1.2, 0.6);
          kit.shake(0.8);
          return true;
        case "knock":
          knocks.push({ x, y, z, t: 0 });
          for (const pace of [0.9, 1.05]) kit.sound("stone", here, 0.9, pace);
          return true;
        case "fifth-knock":
          kit.sound("stone", here, 1.5, 0.6);
          kit.sound("teeth-chatter", here, 0.7, 0.7);
          kit.burst([x, y + 0.1, z], 18, hex("#c9a878"), 2.2, 0.08, 1);
          return true;
        case "jet":
          kit.sound("dodge", here, 1.3, 0.5);
          kit.sound("fizzle", here, 0.7, 0.7);
          return true;
        case "swings":
          kit.sound("boss-creak", here, 1.1, 0.7);
          return true;
        case "sack-falls":
          cut.push({ x, y, z, t: 0 });
          kit.sound("boss-snap", here, 1, 1.4);
          kit.burst([x, y, z], 12, AMBER, 2.6, 0.08, 1);
          return true;
        case "pan":
          kit.sound("boss-creak", here, 1.2, 0.9);
          return true;
        case "brake":
          kit.sound("boss-creak", here, 1.6, 1.4);
          kit.sound("boss-strings", here, 1.2, 0.7);
          return true;
        case "bricks":
          for (const pace of [0.5, 0.8, 1.1]) kit.sound("stone", here, 1.5, pace);
          kit.shake(1.3);
          kit.burst([x, y + 0.4, z], 34, TINT.brick, 5, 0.16, 1);
          kit.burst([x, y + 0.2, z], 24, hex("#a9a6ae"), 3.4, 0.14);
          return true;
        case "hook-takes":
        case "hook-goes":
        case "hook-lowers":
          kit.sound("boss-creak", here, 1.5, what === "hook-takes" ? 0.6 : 0.75);
          kit.sound("stone", here, 0.8, 0.6);
          kit.shake(0.3);
          return true;
        default:
          return;
      }
    },
    forget() {
      [cut, knocks, below] = [[], [], 0];
      for (const one of [...Object.values(doors), free]) one.forget();
    },
  };
}
