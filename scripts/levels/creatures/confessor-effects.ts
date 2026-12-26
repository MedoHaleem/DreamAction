import { Euler, Matrix4, Quaternion, Vector3 } from "three";
import { FOES } from "../../../src/levels/foes";
import { CONFESSOR } from "../../../src/levels/foes/confessor";
import { ahead, type Foe } from "../../../src/levels/world";
import { hex, PaintMesh, type Vec3 } from "../../../src/ui/campaign/town/mesh";
import { facet, lerp, smooth } from "../../arena/creatures/rig";
import type { Effects } from "../things";
import { ease } from "./motion";
import { mix, SIDES, T, type Timing, TURN, voiced } from "./terror-kit";

/** What the Whisper-Grille is heard by, its beam, and the stars that it draws out of him. */

const [STAR, POINT] = [{ color: hex("#fff3d0"), glow: 1.5 }, { color: hex("#e8d8b0"), glow: 0.9 }];
/** A star with four long points and four short ones, bright in the middle. */
function starMesh(): PaintMesh {
  const mesh = new PaintMesh();
  const ring = Array.from({ length: 8 }, (_, i): Vec3 => { const [a, r] = [(i / 8) * TURN, i % 2 ? 0.26 : i % 4 ? 0.72 : 1]; return [Math.sin(a) * r, Math.cos(a) * r, 0]; });
  ring.forEach((p, i) => {
    const q = ring[(i + 1) % 8]!;
    facet(mesh, [0, 0, 0.2], q, p, i % 2 ? STAR : POINT);
    facet(mesh, [0, 0, -0.2], p, q, i % 2 ? STAR : POINT);
  });
  return mesh;
}

export const effectsOf = (timing: Timing): Effects => voiced({
  who: "confessor", timing,
  cues: {
    // Two strides to a round: a hand and the foot across from it come down together, wood upon stone.
    crawl: [[0.02, "step", 0.6, 0.6], [0.09, "stone", 0.2, 1.5], [0.29, "step", 0.5, 0.52], [0.56, "step", 0.6, 0.57], [0.62, "boss-creak", 0.22, 1.2], [0.83, "step", 0.5, 0.54], [0.9, "stone", 0.16, 1.7]],
    idle: [[0.4, "clock-tick", 0.16, 0.6], [0.52, "clock-tick", 0.16, 0.64], [0.64, "clock-tick", 0.16, 0.68], [1.7, "sight-out", 0.16, 0.55]],
    rise: [[0, "rise", 0.8, 0.8], [0.2, "step", 0.7, 0.5], [0.6, "boss-creak", 0.8, 0.8]], windup: [[0, "boss-creak", 1, 0.75], [0.05, "sight-in", 1, 0.55], [0.3, "stone", 0.9, 0.75], [0.62, "boss-snap", 0.5, 1.4]],
    penance: [[0.04, "sight-out", 0.9, 1.3], [0.08, "mirror-shot", 0.9, 0.7]], rest: [[0.55, "clock-tick", 0.4, 0.7], [0.65, "clock-tick", 0.4, 0.75], [0.75, "clock-tick", 0.4, 0.8], [1, "boss-creak", 0.5, 1]],
    broken: [[0.22, "stone", 1, 0.6], [0.3, "boss-creak", 0.8, 0.6], [1.1, "fizzle", 0.6, 0.6], [1.75, "boss-creak", 0.8, 0.8]],
  },
  breaks: [[0, "toy-burst", 0.9, 1.2], [0, "weak", 1, 0.7]],
  warns(quick, foe, done) {
    // As wide as he himself is where it leaves the lamp, and a little wider far off.
    const [near, far] = [0.3, 0.3 + CONFESSOR.reach * CONFESSOR.half];
    const spot = (forth: number, side: number): Vec3 => { const p = ahead(foe, forth, side, 0.05); return [p.x, p.y, p.z]; };
    for (const s of SIDES) quick.beam(spot(0.7, s * near), spot(CONFESSOR.reach, s * far), 0.022 + 0.022 * done, T.ember.color, 0.8 + done);
    for (const [k, wide] of [[1, 0.05], [done, 0.07]] as const) quick.beam(spot(CONFESSOR.reach * k, -lerp(near, far, k)), spot(CONFESSOR.reach * k, lerp(near, far, k)), wide, T.ember.color, 0.8 + done);
  },
  more: ({ quick, thing }) => {
    const sparks = thing(starMesh(), 72);
    let stars: { id: number; from: Vec3; t: number }[] = [];
    let struck: { x: number; z: number } | null = null;
    const near = (foe: Foe, forth: number, side: number, up: number): Vec3 => { const p = ahead(foe, forth, side, up); return [p.x, p.y, p.z]; };
    const lampOf = (foe: Foe): Vec3 => near(foe, 0.36, 0, 1.06);
    const [place, spin] = [new Matrix4(), new Quaternion()];
    const star = (at: Vec3, big: number, turns: number, i: number): void => {
      spin.setFromEuler(new Euler(0.5 * Math.sin(turns * 0.7 + i), turns + i, 0.8 * turns + i * 1.7));
      sparks.put(place.compose(new Vector3(...at), spin, new Vector3(big, big, big)));
    };
    return {
      show({ w, hero, dt }) {
        sparks.clear();
        for (const foe of w.foes) {
          if (foe.who !== "confessor") continue;
          if (struck && Math.hypot(foe.x - struck.x, foe.z - struck.z) < 0.6) stars.push({ id: foe.id, from: [hero.x, hero.y + 1.2, hero.z], t: 0 });
          const { act, t } = FOES.confessor.doing(foe, w);
          if (act === "broken" && t !== null) {
            // What it had taken comes out through the lattice: a handful at once, then one after another, slower and slower.
            for (let i = 0; i < 26; i++) {
              const since = t - (i < 12 ? 0 : (i - 11) * 0.1);
              const k = since / (0.8 + 0.05 * (i % 7));
              if (k <= 0 || k >= 1) continue;
              const [side, up, far] = [((i * 0.755) % 1) - 0.5, (i * 0.57) % 1, (1 - (1 - k) ** 3) * (0.7 + 0.5 * ((i * 0.27) % 1))];
              star(near(foe, 0.45 + far, side * (0.5 + far * 1.2), 0.65 + 0.6 * up + 0.5 * far * up + 0.25 * k * k), (i % 3 ? 0.085 : 0.15) * Math.min(1, k * 8) * (1 - k) ** 0.7, t * 4, i);
            }
          }
          if (foe.mood !== "lunge" || foe.t < CONFESSOR.speaks - 0.02) continue;
          const since = foe.t - CONFESSOR.speaks;
          const left = 1 - smooth(0.14, 0.3, since);
          if (left <= 0) continue;
          const [from, end] = [lampOf(foe), near(foe, CONFESSOR.reach, 0, 1.15)];
          quick.beam(from, end, 0.05 * left, T.ember.color, 2.4);
          // Two threads wind about it and run outwards, closest at the lamp.
          const aim = Math.atan2(end[0] - from[0], end[2] - from[2]);
          const thread = (k: number, n: number): Vec3 => {
            const [a, out] = [k * 26 - since * 34 + n * Math.PI, (0.05 + 0.09 * k) * (0.6 + since * 3)];
            const [x, y, z] = mix(from, end, k);
            return [x + Math.cos(aim) * Math.cos(a) * out, y + Math.sin(a) * out, z - Math.sin(aim) * Math.cos(a) * out];
          };
          for (const n of [0, 1]) for (let i = 0; i < 26; i++) quick.beam(thread(i / 26, n), thread((i + 1) / 26, n), 0.016 * left, T.ember.color, 1.5);
        }
        struck = null;
        // The light it takes out of him runs back along the beam into its lamp.
        for (const one of stars) {
          one.t += dt;
          const foe = w.foes.find(({ id }) => id === one.id);
          if (!foe) continue;
          const to = lampOf(foe);
          for (let i = 0; i < 12; i++) {
            const k = ease(i * 0.035, 0.42 + i * 0.035, one.t);
            if (k <= 0 || k >= 1) continue;
            const [x, y, z] = mix(one.from, to, k);
            const [a, out] = [i * 2.4 + one.t * 6, 0.24 * Math.sin(k * Math.PI)];
            star([x + Math.cos(a) * out, y + Math.sin(a) * out, z + Math.sin(a) * out], (i % 3 ? 0.11 : 0.18) * (0.5 + 0.5 * Math.sin(k * Math.PI)), one.t * 9, i);
          }
        }
        stars = stars.filter(({ t }) => t < 0.85);
        sparks.show();
      },
      happen(event) {
        if (event.kind === "hurt") struck = { x: event.x, z: event.z };
        // The page answers a blow with dust that flies up where it lands. Here is light, not a fist: no dust.
        return event.kind === "attack" && event.blow === true && event.who === "confessor";
      },
    };
  },
});
