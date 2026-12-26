import { Matrix4, Quaternion, Vector3 } from "three";
import { FORMALIN, formalin } from "../../../src/levels/foes/formalin";
import { ahead, type World } from "../../../src/levels/world";
import { blend, type Look, PaintMesh, type Vec3 } from "../../../src/ui/campaign/town/mesh";
import { lerp, loft, ring, smooth } from "../../arena/creatures/rig";
import { createActs, type Cues, stretchOf } from "../cues";
import { timing } from "./formalin-rig";
import { createSteam } from "./formalin-steam";
import { paint, SIDES, T, tube, TURN, voiced } from "./terror-kit";

/** The Formalin-Totem, apart from the body: its ampoules, its puddles, its steam and its sounds. */

const pane = { light: paint("#9fb08c"), mid: paint("#78895f"), dark: paint("#637450"), shine: paint("#dfe9da") } as const;
const murk = { light: paint("#8a9355"), mid: paint("#6d7a49"), dark: paint("#4d5a3b") } as const;
/** When its glass strikes the floor as it dies, and where its neck lies then. */
const [LANDS, NECK] = [0.61, -2.15];

/** An ampoule as it flies: glass at both ends, and what stings between them. */
function ampoule(): PaintMesh {
  const mesh = new PaintMesh();
  tube(mesh, [[0, -0.19, 0], [0, -0.13, 0], [0, -0.09, 0]], [0.02, 0.07, 0.092], (_, i) => (i % 2 ? pane.light : pane.shine), 8);
  tube(mesh, [[0, -0.09, 0], [0, 0.09, 0]], [0.092, 0.09], (_, i) => ({ ...T.ember, glow: i % 3 ? 1.5 : 1 }), 8);
  tube(mesh, [[0, 0.09, 0], [0, 0.14, 0], [0, 0.17, 0], [0, 0.3, 0]], [0.09, 0.075, 0.025, 0.014], (_, i) => (i % 2 ? pane.light : pane.shine), 8);
  return mesh;
}
/** A puddle a metre in radius: its rim soft and uneven, thick and dark at the edge, and light lies on it in strokes that run out at both ends. */
function puddle(looks: readonly [light: Look, mid: Look, dark: Look], shine: Look): PaintMesh {
  const mesh = new PaintMesh();
  const wavy = (a: number): number => 0.93 + 0.045 * Math.sin(a * 3 + 0.7) + 0.03 * Math.sin(a * 5 + 2) + 0.018 * Math.sin(a * 9);
  const edge = (k: number, y: number): Vec3[] => ring([0, y, 0], k, k, 36).map(([x, h, z]) => { const o = lerp(1, wavy(Math.atan2(x, z)), Math.min(1, k * 1.3)); return [x * o, h, z * o]; });
  const shade = (k: number, a: number): Look => {
    const lit = 0.5 + 0.3 * Math.sin(a * 2 + k * 5) + 0.2 * Math.sin(a * 5 - k * 7);
    return { ...looks[1], color: blend(looks[2].color, blend(looks[1].color, looks[0].color, lit), smooth(1, 0.82, k)) };
  };
  loft(mesh, [[1, 0.004], [0.95, 0.018], [0.78, 0.022], [0.45, 0.022]].map(([k, y]) => edge(k!, y!)), (r, i) => shade([1, 0.93, 0.7, 0.4][r]!, (i / 36) * TURN), "last");
  for (const [a, far, long, wide] of [[0.5, 0.78, 0.5, 0.05], [1.0, 0.6, 0.28, 0.035], [2.9, 0.7, 0.42, 0.045], [4.1, 0.42, 0.5, 0.05], [5.3, 0.74, 0.3, 0.03]] as const) {
    const at = (n: number, side: number): Vec3 => { const k = n / 6; const [o, r] = [a + (k - 0.5) * 2 * long, far + side * wide * Math.sin(Math.PI * k) + 0.02 * Math.sin(k * 9)]; return [Math.sin(o) * r, 0.027, Math.cos(o) * r]; };
    for (let n = 0; n < 6; n++) mesh.quad(at(n, 0.5), at(n + 1, 0.5), at(n + 1, -0.5), at(n, -0.5), shine, [0, 1, 0]);
  }
  return mesh;
}

const CUES: Cues = {
  scuttle: [[0.02, "clock-tick", 0.3, 1.8], [0.19, "clock-tick", 0.26, 1.65]], idle: [[0.4, "wave", 0.1, 1.9], [1.7, "clock-tick", 0.14, 0.5]],
  rise: [[0, "rise", 0.8, 0.95], [0.6, "mirror-bounce", 0.3, 0.55]],
  windup: [[0, "mirror-bounce", 0.45, 0.6], [0.06, "wave", 0.7, 1.6], [0.2, "teeth-chatter", 0.45, 1.5], [0.52, "embrace-call", 0.6, 1.25], [0.54, "fizzle", 0.6, 0.7]],
  pour: [[0.02, "slash", 0.7, 0.8], [0.1, "boss-snap", 0.7, 1.7]], rest: [[0.25, "mirror-bounce", 0.3, 0.7], [0.62, "mirror-bounce", 0.22, 0.75], [0.7, "wave", 0.3, 1.5]],
  broken: [[0.05, "fizzle", 1, 0.55], [0.3, "wave", 0.9, 1.7], [0.7, "teeth-chatter", 0.6, 1.2], [0.95, "fizzle", 0.8, 0.6], [1.5, "clock-tick", 0.6, 0.6]],
  death: [[0.05, "boss-creak", 0.7, 1.3], [LANDS, "boss-snap", 1, 0.8], [LANDS + 0.01, "mirror-bounce", 1, 0.6], [LANDS + 0.05, "wave", 0.9, 1.2], [0.78, "mirror-bounce", 0.5, 0.9], [0.95, "fizzle", 0.8, 0.6]],
};

export const effects = voiced({
  who: "formalin", timing,
  cues: CUES,
  breaks: [[0, "boss-snap", 0.9, 1.2], [0.0, "embrace-burst", 0.7, 1.1]],
  draws: [FORMALIN.ampoule.kind, FORMALIN.puddle.kind, FORMALIN.fluid.kind],
  more: (kit) => {
    const { thing, burst, sound, shake } = kit;
    const steam = createSteam(kit);
    const acts = createActs(sound, CUES);
    const [vials, stings, spilt] = [thing(ampoule(), 12), thing(puddle([murk.light, murk.mid, murk.dark], { ...T.ember, glow: 1.3 }), 16), thing(puddle([pane.mid, murk.light, pane.dark], pane.shine), 8)];
    const place3 = new Matrix4();
    /** Those who have died, for as long as anything comes out of them. */
    let falls: { x: number; y: number; z: number; heading: number; t: number }[] = [];
    const v = ({ x, y, z }: { x: number; y: number; z: number }, up = 0): Vector3 => new Vector3(x, y + up, z);
    const lands = (w: World, { x, y, z, vx, vy, vz, weight }: World["bolts"][number]): Vector3 => {
      const s = (vy + Math.sqrt(Math.max(0, vy * vy + 2 * weight * Math.max(0, y - w.hero.y)))) / weight;
      return new Vector3(x + vx * s, w.hero.y + 0.04, z + vz * s);
    };
    const circle = (at: Vector3, r: number, turn: number): void => steam.put("aim", at, [r, 1, r], turn);
    /** While it is broken, steam stands above its neck and hisses out under both collars. */
    const boils = (foe: World["foes"][number], t: number): void => {
      const there = smooth(0.02, 0.25, t) * smooth(FORMALIN.broken, FORMALIN.broken - 0.45, t);
      const top = 2.42 - (foe.own as { jars: number }).jars * 0.6;
      for (let i = 0; i < 9; i++) {
        const k = (t * 0.95 + i / 9) % 1;
        const [a, big] = [i * 2.4 + k * 1.6, there * (0.3 + 1.1 * k) * smooth(1, 0.72, k) * smooth(0, 0.12, k)];
        steam.put("puff", v(ahead(foe, Math.cos(a) * (0.03 + 0.3 * k), Math.sin(a) * (0.03 + 0.3 * k), top + 1.15 * k)), [big, big, big], a);
      }
      for (let i = 0; i < 18; i++) {
        const [k, jet] = [(t * 1.9 + i * 0.29) % 1, i % 6];
        const [a, big] = [jet * 1.05 + 0.4, there * 0.62 * k ** 0.45 * smooth(1, 0.35, k)];
        const [far, low] = [0.36 + 0.34 * k ** 0.7, jet % 2 || top < 1.76 ? 1.2 : 1.76];
        steam.put("puff", v(ahead(foe, Math.cos(a) * far, Math.sin(a) * far, low + 0.22 * k * k)), [big, big * 0.8, big], i * 1.7);
      }
      if (t < 0.4) { const r = FORMALIN.boils.r * smooth(0, 0.26, t); steam.put("blast", v(foe, 0.05), [r, 1, r], t); }
    };
    return {
      show({ w, k, clock, hero, dt }) {
        for (const one of [vials, stings, spilt]) one.clear();
        steam.begin();
        for (const foe of w.foes) {
          if (foe.who !== "formalin") continue;
          const { act, t } = formalin.doing(foe, w);
          if (t === null) continue;
          if (act === "broken") boils(foe, t);
          // Two circles close in on both sides of him.
          const done = act === "windup" ? smooth(0.22, formalin.tune.windup, t) : 0;
          const aim = { ...hero, heading: foe.heading };
          if (done > 0) for (const s of SIDES) circle(v(ahead(aim, 0, s * FORMALIN.ampoule.apart * 0.5, 0.04)), lerp(1.5, FORMALIN.puddle.r, done), s * clock);
        }
        for (const one of falls) {
          const stretch = stretchOf(one.t, (one.t += dt));
          acts.play("death", one, stretch);
          // The neck bursts on the floor: glass and murk fly on the way it fell, and its steam goes up out of it.
          if (stretch.passes(LANDS)) {
            const { x, y, z } = ahead(one, 0.06, NECK, 0.2);
            steam.throws("shard", [x, y, z], 14, { fast: 3.4, rise: 3, big: 0.15, lasts: 0.8, floor: one.y + 0.04 });
            steam.throws("murk", [x, y, z], 26, { fast: 3, rise: 2.4, big: 0.085, lasts: 0.8, floor: one.y + 0.03 });
            shake(0.14);
          }
          for (const [i, at] of [LANDS + 0.04, 0.75, 0.88, 1.02].entries()) if (stretch.passes(at)) {
            const { x, y, z } = ahead(one, 0.05, NECK + i * 0.55, 0.3);
            steam.throws("puff", [x, y, z], 3, { fast: 0.35, rise: 1.2 + 0.5 * (i % 2), big: 0.95 - 0.12 * i, lasts: 1.05, falls: -0.5, r: 0.12 });
          }
          const pool = smooth(LANDS, LANDS + 0.3, one.t) * smooth(1.6, 1.15, one.t);
          if (pool > 0.02) { const { x, y, z } = ahead(one, 0.06, NECK + 0.1); spilt.at(x, y, z, 1.3, 0.8 * pool); }
        }
        falls = falls.filter(({ t }) => t < 1.7);
        for (const bolt of w.bolts) {
          if (bolt.kind !== FORMALIN.ampoule.kind) continue;
          const [x, y, z] = [lerp(bolt.was.x, bolt.x, k), lerp(bolt.was.y, bolt.y, k), lerp(bolt.was.z, bolt.z, k)];
          const across = new Vector3(bolt.vz, 0, -bolt.vx).normalize();
          vials.put(place3.makeRotationFromQuaternion(new Quaternion().setFromAxisAngle(across, bolt.t * 13)).setPosition(x, y, z));
          // What it loses hangs behind it along the way it came, so that the throw is seen as one line that flows.
          for (let i = 0; i < 11; i++) {
            const s = 0.018 + i * 0.021;
            if (s > bolt.t) break;
            const way = new Vector3(bolt.vx, bolt.vy + bolt.weight * s, bolt.vz);
            const [thin, wave] = [0.13 * (1 - i / 11) ** 0.8, 0.012 * i * Math.sin(clock * 17 - i * 1.1)];
            steam.put("sting", new Vector3(x - bolt.vx * s + across.x * wave, y - bolt.vy * s - 0.5 * bolt.weight * s * s, z - bolt.vz * s + across.z * wave), [thin, 0.3, thin], 0, way);
          }
          circle(lands(w, bolt), FORMALIN.puddle.r, clock);
        }
        for (const zone of w.zones) {
          const [sting, slick] = [zone.kind === FORMALIN.puddle.kind, zone.kind === FORMALIN.fluid.kind];
          if (!sting && !slick) continue;
          const left = smooth(zone.warn + zone.lasts, zone.warn + zone.lasts - 0.5, zone.t);
          const r = (zone.r ?? 1) * smooth(-0.04, sting ? 0.2 : 0.3, zone.t) * (0.3 + 0.7 * left);
          (sting ? stings : spilt).at(zone.x, zone.y, zone.z, zone.id * 1.9, r);
          if (!sting) continue;
          circle(v(zone, 0.03), r, zone.id);
          if (zone.t < dt * 1.5) steam.throws("sting", [zone.x, zone.y + 0.1, zone.z], 9, { fast: 1.7, rise: 3, big: 0.1, lasts: 0.5, floor: zone.y });
          // It seethes: drops leap out of it, and thin steam stands over it.
          const live = smooth(zone.warn * 0.6, zone.warn, zone.t) * left;
          for (let i = 0; i < 6; i++) {
            const run = clock * 1.5 + i * 0.27 + zone.id * 0.4;
            const [k, a, far] = [run % 1, i * 2.4 + Math.floor(run) * 1.7, r * (0.2 + 0.11 * i)];
            const big = (i % 3 ? 0.1 : 0.07) * Math.sin(Math.PI * k) * live;
            const at = new Vector3(zone.x + Math.sin(a) * far, zone.y + 0.03 + 1.1 * k * (1 - k), zone.z + Math.cos(a) * far);
            if (i % 3) steam.put(i % 2 ? "sting" : "murk", at, [big, big * 1.6, big], 0, new Vector3(Math.sin(a) * 0.3, 1 - 2 * k + 1e-3, Math.cos(a) * 0.3));
            else steam.put("wisp", at.setY(zone.y + 0.05 + 0.25 * k), [big * 9, big * 8, big * 9], a);
          }
        }
        for (const one of [vials, stings, spilt]) one.show();
        steam.end(dt);
      },
      happen(event) {
        if (event.kind === "fall" && event.who === "formalin" && event.by !== "embrace") falls.push({ x: event.x, y: event.y, z: event.z, heading: event.heading, t: 0 });
        if (event.kind !== "own" || event.what !== "formalin cracks") return undefined;
        steam.throws("shard", [event.x, event.y, event.z], 18, { fast: 2.8, rise: 2.2, big: 0.17, lasts: 0.8, r: 0.3 });
        steam.throws("murk", [event.x, event.y, event.z], 24, { fast: 1.8, rise: 1.4, big: 0.085, lasts: 0.8, r: 0.3 });
        steam.throws("puff", [event.x, event.y, event.z], 5, { fast: 0.6, rise: 1.2, big: 0.5, lasts: 0.9, falls: -0.4 });
        burst([event.x, event.y, event.z], 8, pane.shine.color, 4, 0.03, 8);
        sound("mirror-bounce", event, 1.2, 0.85);
        sound("wave", event, 0.7, 1.5);
        shake(0.12);
        return true;
      },
    };
  },
});
