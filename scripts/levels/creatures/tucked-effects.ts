import * as THREE from "three";
import { tucked } from "../../../src/levels/foes/tucked";
import { footing } from "../../../src/levels/ground";
import { ahead, smooth, type World } from "../../../src/levels/world";
import { PaintMesh, type Vec3 } from "../../../src/ui/campaign/town/mesh";
import { facet } from "../../arena/creatures/rig";
import type { Effects } from "../things";
import { finish } from "./finish";
import { paint, sheet, TURN } from "./terror-kit";

/** What the Tucked-In leaves about: its sheet on whoever it caught, the water that runs out of it, and torn linen. */

const [WATER, DAMP] = [paint("#9fb6cc"), paint("#39496f")];
/** Wet linen, from the bottom of a fold to its crest. */
const LINEN = ["#5b594f", "#77756a", "#929083", "#aba899"].map((one) => paint(one));
const folded = (k: number): (typeof LINEN)[number] => LINEN[Math.min(3, Math.max(0, Math.floor(k * 4)))]!;

/**
 * A wet sheet over a man's shoulders and down past his hips: open in front, where his arms and the weapon come out. Its folds begin
 * anywhere, run into each other and are lost again; it clings to his back and hangs lower on one side.
 */
function theShroud(): PaintMesh {
  const mesh = new PaintMesh();
  const [columns, open] = [30, 0.5];
  const rows = [[1.56, 0.09], [1.535, 0.17], [1.44, 0.27], [1.25, 0.315], [1.02, 0.33], [0.78, 0.355], [0.5, 0.39]] as const;
  const fold = (a: number, k: number): number => k * (0.5 * Math.sin(a * 7 + 1.3 + 0.9 * k) + 0.42 * Math.sin(a * 11.3 - 1.4 * k) * Math.sin(a * 1.7 + 0.6) + 0.35 * Math.sin(a * 4.1 + 2.2 * k + 2));
  sheet(mesh, rows.map(([y, r], row) => Array.from({ length: columns + 1 }, (_, i): Vec3 => {
    const a = open + (i / columns) * (TURN - 2 * open);
    const k = row / (rows.length - 1);
    const wide = r + 0.085 * fold(a, 0.12 + 0.88 * k) * (0.35 + 0.65 * k);
    const hem = k * k * (0.09 * Math.sin(a * 1.6 + 0.8) + 0.05 * Math.sin(a * 5.3)) + 0.2 * k * k * smooth(-0.2, 1, Math.cos(a));
    return [Math.sin(a) * wide * 1.14, y + hem, Math.cos(a) * wide * 0.88 - 0.02];
  })), (row, i) => folded(0.56 + 0.62 * fold(open + ((i + 0.5) / columns) * (TURN - 2 * open), (row + 0.5) / 6)), LINEN[0]);
  return softened(mesh);
}
/** Cloth without facets: the same last coat that the nightmares get. */
const softened = (mesh: PaintMesh): PaintMesh => finish([{ bone: "all", mesh }], { crease: 58, melt: 0.6, hollow: 0.45, wear: 0.1, grain: 0.06, ground: 0.1 })[0]!.mesh;
/** A torn piece of it, `wide` metres, crumpled; `torn` sets how ragged its edge is. */
function theRag(wide: number, many: number, torn: number): PaintMesh {
  const mesh = new PaintMesh();
  const at = (x: number, z: number): Vec3 => {
    const rim = Math.max(Math.abs(x), Math.abs(z)) === 1 ? 1 - torn * Math.abs(Math.sin(x * 7.1 + z * 4.7)) : 1;
    return [x * wide * 0.5 * rim, wide * 0.09 * (Math.sin(x * 4.2 + z * 2) + Math.sin(z * 5.1 - x * 1.7) + 2), z * wide * 0.42 * rim];
  };
  const step = Array.from({ length: many + 1 }, (_, i) => (2 * i) / many - 1);
  sheet(mesh, step.map((z) => step.map((x) => at(x, z))), (r, i) => folded(0.6 + 0.35 * Math.sin(r * 1.3 + i * 0.7)), LINEN[0]);
  return softened(mesh);
}
/** A drop, longer the faster it falls; and the wet patch that it leaves. */
function theDrop(): PaintMesh {
  const mesh = new PaintMesh();
  const ring = [0, 1, 2, 3].map((i): Vec3 => [Math.sin((i / 4) * TURN), 0, Math.cos((i / 4) * TURN)]);
  ring.forEach((p, i) => {
    const q = ring[(i + 1) % 4]!;
    facet(mesh, p, q, [0, 2.6, 0], WATER);
    facet(mesh, q, p, [0, -1, 0], WATER);
  });
  return mesh;
}
function thePatch(): PaintMesh {
  const mesh = new PaintMesh();
  const rim = Array.from({ length: 9 }, (_, i): Vec3 => {
    const r = 0.08 * (0.75 + 0.45 * Math.abs(Math.sin(i * 2.3)));
    return [Math.sin((i / 9) * TURN) * r, 0, Math.cos((i / 9) * TURN) * r];
  });
  rim.forEach((p, i) => facet(mesh, [0, 0.002, 0], p, rim[(i + 1) % 9]!, DAMP));
  return mesh;
}

interface Bit { at: Vec3; way: Vec3; floor: number; born: number; size: number }
const [DROPS, PATCHES, SCRAPS] = [70, 60, 30];
const [DRIES, FLUTTERS, SLIPS, COMES] = [2.6, 1.7, 1.1, 0.22];

export const linenOf = (kit: Parameters<Effects>[0]): ReturnType<Effects> => {
  const { thing, sound, shake } = kit;
  const [shroud, cast, scrap, drop, patch] = [thing(theShroud(), 1), thing(theRag(1.4, 8, 0.12), 2), thing(theRag(0.17, 2, 0.4), SCRAPS), thing(theDrop(), DROPS), thing(thePatch(), PATCHES)];
  let [drops, damp, scraps, off]: [Bit[], Bit[], Bit[], Bit[]] = [[], [], [], []];
  /** Seconds since each last dripped, and where in its act it was in the last picture. */
  const wet = new Map<number, { dry: number; act: string; t: number }>();
  let [now, since] = [0, 0];
  const [all, pos, spin, turn, size] = [new THREE.Matrix4(), new THREE.Vector3(), new THREE.Quaternion(), new THREE.Euler(0, 0, 0, "YXZ"), new THREE.Vector3()];
  const placed = (at: Vec3, [x, y, z]: Vec3, [w, h, d]: Vec3): THREE.Matrix4 => all.compose(pos.set(...at), spin.setFromEuler(turn.set(x, y, z)), size.set(w, h, d));
  const add = (list: Bit[], most: number, one: Bit): void => { list.push(one); if (list.length > most) list.shift(); };
  /** Water that is thrown up all round when it comes down. */
  const splash = (w: World, x: number, y: number, z: number, r: number, count: number, fast: number): void => {
    const floor = footing(w, { x, y: y + 0.2, z })?.y ?? y;
    for (let i = 0; i < count; i++) {
      const a = (i / count) * TURN + now;
      add(drops, DROPS, { at: [x + Math.sin(a) * r, floor + 0.05, z + Math.cos(a) * r], way: [Math.sin(a) * fast, 1.6 + 1.3 * Math.abs(Math.sin(i * 5.3)), Math.cos(a) * fast], floor, born: now, size: 0.012 + 0.009 * Math.abs(Math.sin(i * 3.1)) });
    }
  };
  return {
    show({ w, k, hero, dream, dt }) {
      now = dream;
      for (const one of [shroud, cast, scrap, drop, patch]) one.clear();
      const mine = w.foes.filter(({ who }) => who === "tucked");
      for (const id of wet.keys()) if (!mine.some((foe) => foe.id === id)) wet.delete(id);
      for (const foe of mine) {
        const { act, t } = tucked.doing(foe, w);
        const [at, own] = [t ?? 0, wet.get(foe.id) ?? { dry: 0, act: "", t: 0 }];
        wet.set(foe.id, own);
        const beats = act === "pounce" ? [0.37] : act === "broken" ? [0.5, 1, 1.5] : [];
        if (own.act === act && beats.some((beat) => own.t < beat && at >= beat)) splash(w, foe.x, foe.y, foe.z, 0.75, 14, 1.5);
        [own.act, own.t, own.dry] = [act, at, own.dry + dt];
        // It is wet through, and drips from where it hangs lowest; the harder it is wrung, the faster.
        if (act !== "rise" && own.dry > (act === "windup" ? 0.07 : act === "broken" ? 0.1 : 0.3)) {
          own.dry = 0;
          const seen = { ...foe, x: foe.was.x + (foe.x - foe.was.x) * k, y: foe.was.y + (foe.y - foe.was.y) * k, z: foe.was.z + (foe.z - foe.was.z) * k };
          const from = ahead(seen, 0.35 + 0.35 * Math.sin(now * 7.7), -0.06 + 0.16 * Math.sin(now * 5.1), 0.3);
          add(drops, DROPS, { at: [from.x, from.y, from.z], way: [0, 0, 0], floor: footing(w, from)?.y ?? from.y - 9, born: now, size: 0.013 });
        }
      }
      drops = drops.filter(({ at, way: [x, y, z], floor, born, size: wide }) => {
        const age = now - born;
        const high = at[1] + y * age - 4.9 * age * age;
        if (age < 0 || age > 2) return false;
        if (high < floor) {
          add(damp, PATCHES, { at: [at[0] + x * age, floor + 0.012, at[2] + z * age], way: [0, at[0] * 7, 0], floor, born: now, size: 40 * wide });
          return false;
        }
        drop.put(placed([at[0] + x * age, high, at[2] + z * age], [0, 0, 0], [wide, wide * (1 + 0.35 * Math.abs(y - 9.8 * age)), wide]));
        return true;
      });
      damp = damp.filter(({ born }) => now >= born && now - born < DRIES);
      for (const { at, way, born, size: wide } of damp) {
        const r = wide * smooth(0, 0.12, now - born) * (1 - smooth(DRIES * 0.4, DRIES, now - born));
        patch.put(placed(at, way, [r, 1, r]));
      }
      // Torn linen is held up by the air: it is quickly slow, and rocks down from side to side.
      scraps = scraps.filter(({ born }) => now >= born && now - born < FLUTTERS);
      for (const { at, way, born, size: wide, floor } of scraps) {
        const age = now - born;
        const [run, rock, thin] = [(1 - Math.exp(-3.4 * age)) / 3.4, Math.sin(age * 6 + wide * 40), wide * (1 - smooth(FLUTTERS * 0.7, FLUTTERS, age))];
        scrap.put(placed([at[0] + way[0] * run + 0.08 * rock, Math.max(floor + 0.02, at[1] + way[1] * run - 0.55 * age * age), at[2] + way[2] * run], [0.7 * rock, wide * 30 + age, 0.9 * Math.cos(age * 5)], [thin, thin, thin]));
      }
      const { draped } = w.hero;
      if (draped > 0) {
        if (since === 0) {
          sound("blanket-end", hero, 0.8, 0.9);
          splash(w, hero.x, hero.y, hero.z, 0.35, 8, 1.2);
        }
        since += dt;
        // It comes down over him from above, wide open, and closes round him; then it sways with every step, for it is heavy.
        const [down, sway] = [smooth(0, COMES, since), Math.sin(now * 5.3)];
        const wide = 1 + 0.22 * (1 - down) + 0.012 * sway;
        shroud.put(placed([hero.x, hero.y + 0.5 * (1 - down), hero.z], [0.035 * sway, hero.yaw + 0.05 * Math.sin(now * 3.1), 0.03 * Math.cos(now * 4.4)], [wide, 1 + 0.1 * (1 - down), wide]));
      } else if (since > 0) {
        since = 0;
        // However he got rid of it, it flies off behind him and sinks down.
        off = [{ at: [hero.x, hero.y + 1.1, hero.z], way: [-Math.sin(hero.yaw) * 1.7, 1.2, -Math.cos(hero.yaw) * 1.7], floor: hero.y, born: now, size: 1 }];
      }
      off = off.filter(({ born }) => now >= born && now - born < SLIPS);
      for (const { at, way, born, floor } of off) {
        const age = now - born;
        const [run, lies] = [(1 - Math.exp(-3 * age)) / 3, smooth(0.25, 0.75, age)];
        const thin = 1 - smooth(SLIPS * 0.72, SLIPS, age);
        cast.put(placed([at[0] + way[0] * run, Math.max(floor + 0.02, at[1] + way[1] * run * 2 - 2.6 * age * age), at[2] + way[2] * run], [1.3 * (1 - lies), at[0] + 1.5 * age, 0.5 * (1 - lies)], [thin, (1 - 0.6 * lies) * thin + 0.001, thin]));
      }
      for (const one of [shroud, cast, scrap, drop, patch]) one.show();
    },
    happen(event, w) {
      if (event.kind !== "own" || event.what !== "tucked breaks") return undefined;
      // The sheet rips round the bed-warmer: no sparks, but wet linen and water.
      sound("boss-snap", event, 1, 0.9);
      sound("blanket-end", event, 1, 0.7);
      shake(0.2);
      const floor = footing(w, event)?.y ?? event.y - 0.8;
      for (let i = 0; i < 14; i++) {
        const a = i * 2.4;
        add(scraps, SCRAPS, { at: [event.x, event.y, event.z], way: [Math.sin(a) * (2 + (i % 3)), 1.6 + 0.9 * (i % 4), Math.cos(a) * (2 + (i % 3))], floor, born: now, size: 0.8 + 0.3 * (i % 5) });
      }
      splash(w, event.x, floor, event.z, 0.3, 16, 2);
      return true;
    },
  };
};
