import { Matrix4, Vector3 } from "three";
import type { Foe, World } from "../../../src/levels/world";
import { kindOf } from "../../../src/levels/bars";
import type { Vec3 } from "../../../src/ui/campaign/town/mesh";
import { lerp, smooth } from "../../arena/creatures/rig";
import type { Kit, Shown } from "../things";
import { plaitLink, spread, through3 } from "./locket-braids";
import { mix, TURN } from "./terror-kit";

/** The braid by which the Hair-Locket keeps a hurt one of its kind: it runs out from behind the case, winds round whom it wants, and draws. */

const [LINE, ROUND, MOST] = [34, 72, 3];
/** How many seconds it takes to get hold of one, and to let go. */
const [TAKES, LEAVES] = [0.45, 0.3];
interface Hold { one: Foe; much: number }

export function tie({ thing }: Kit): Partial<Shown> {
  const links = thing(plaitLink(), (LINE + ROUND) * MOST);
  const holds = new Map<Foe, Hold>();
  let last = 0;
  const [place, x, y, z, up] = [new Matrix4(), new Vector3(), new Vector3(), new Vector3(), new Vector3(0, 1, 0)];
  const spot = (foe: Foe, k: number, high: number, ahead: number): Vec3 => [
    lerp(foe.was.x, foe.x, k) + Math.sin(foe.heading) * ahead, lerp(foe.was.y, foe.y, k) + high, lerp(foe.was.z, foe.z, k) + Math.cos(foe.heading) * ahead,
  ];
  /** Lays links along a line of places, `from` to `to` of it, thin where it begins to grow. */
  const lay = (line: readonly Vec3[], count: number, much: number): void => {
    const at = spread(line, count + 1);
    for (let i = 0; i < Math.min(count, Math.ceil(much * count)); i++) {
      const [a, b] = [at[i]!, at[i + 1]!];
      z.set(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
      const long = z.length();
      if (long < 1e-4) continue;
      z.normalize();
      x.crossVectors(up, z).normalize();
      y.crossVectors(z, x);
      const thick = smooth(0, 5, much * count - i) * Math.min(1, 0.6 + 0.4 * Math.sqrt(0.1 / long), 0.45 + 6 * long);
      place.makeBasis(x.multiplyScalar(thick), y.multiplyScalar(thick), z.multiplyScalar(long)).setPosition(a[0], a[1], a[2]);
      links.put(place);
    }
  };
  return {
    show({ w, k, clock }: { w: World; k: number; clock: number }) {
      const dt = Math.min(0.1, Math.max(0, clock - last));
      last = clock;
      links.clear();
      for (const foe of w.foes) {
        const id = foe.who === "locket" ? (foe.own as { holds: number | null }).holds : null;
        const one = id === null ? undefined : w.foes.find((other) => other.id === id);
        const old = holds.get(foe);
        if (one && old?.one !== one) holds.set(foe, { one, much: 0 });
        else if (old) old.much += one ? dt / TAKES : -dt / LEAVES;
      }
      let drawn = 0;
      for (const [foe, hold] of holds) {
        hold.much = Math.min(1, hold.much);
        if (hold.much < 0 || !w.foes.includes(foe)) { holds.delete(foe); continue; }
        if (!w.foes.includes(hold.one) || drawn >= MOST) continue;
        drawn++;
        const { tune } = kindOf(hold.one);
        const [wide, high] = [tune.radius * 0.9 + 0.05, Math.min(1.1, tune.tall * 0.42)];
        const [from, middle] = [spot(foe, k, 0.92, -0.2), spot(hold.one, k, high, 0)];
        const way = Math.atan2(from[0] - middle[0], from[2] - middle[2]);
        const about = (a: number, over: number): Vec3 => [middle[0] + Math.sin(way + a) * wide, middle[1] + over + 0.07 * Math.sin(a + 1), middle[2] + Math.cos(way + a) * wide];
        const to = about(0, 0);
        const far = Math.hypot(to[0] - from[0], to[2] - from[2]);
        // It hangs through, less the further it reaches, and every pull runs along it.
        const floor = lerp(foe.was.y, foe.y, k) + 0.07;
        const line = through3(Array.from({ length: 9 }, (_, i): Vec3 => {
          const f = i / 8;
          const p = mix(from, to, f);
          const free = Math.sin(Math.PI * f);
          const pull = 0.05 * free * Math.sin(f * 9 - clock * 8);
          return [p[0] + pull * Math.cos(way), Math.max(floor, p[1] - free * 0.5 * Math.max(0.12, 1 - far / 5) + pull * 0.7), p[2] - pull * Math.sin(way)];
        }), 40);
        lay(line, LINE, smooth(0, 1, hold.much * 1.7));
        const round = Array.from({ length: 41 }, (_, i): Vec3 => { const f = i / 40; return about(f * TURN * 1.9, 0.05 - 0.24 * f); });
        lay(round, ROUND, smooth(0, 1, hold.much * 2 - 1));
      }
      links.show();
    },
  };
}
