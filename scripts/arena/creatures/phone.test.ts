import { Matrix4, Vector3 } from "three";
import { describe, expect, it } from "vitest";
import type { Vec3 } from "../../../src/ui/campaign/town/mesh";
import { phone } from "./phone";
import { BONES, coil, COILS, FEET, FOOT_BONES, HANDSET, onCasing, PIECES, SOCKET, WIRES } from "./phone-shape";
import { cornersOf, type Moment, Rig, strike } from "./rig";

const parts = phone.parts();
const rig = new Rig(phone.bones);
const moment = (act: string, t: number, more: Partial<Moment> = {}): Moment => ({ act, t, time: t, seed: 0, way: 0, speed: { ahead: 0, left: 0 }, ...more });
const at = (act: string, t: number, more?: Partial<Moment>): Rig => {
  strike(phone, rig, moment(act, t, more));
  return rig;
};
const lowest = (only?: RegExp): number => Math.min(...cornersOf(phone, rig, parts.filter(({ bone }) => !only || only.test(bone))).flatMap(({ points }) => points.map((p) => p[1])));
const apart = (a: Vec3, b: Vec3): number => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
const joints = (): Vec3[] => Array.from({ length: COILS + WIRES + 1 }, (_, i) => rig.point(coil(i), BONES.find(({ name }) => name === coil(i))!.at));
const speeds = [{ ahead: 2, left: 0 }, { ahead: -2, left: 0 }, { ahead: 0, left: 2 }, { ahead: -1.4, left: -1.4 }];

describe("the phone", () => {
  it("has no more triangles than a crowd can afford", () => {
    expect(parts.reduce((sum, { mesh }) => sum + mesh.triangles, 0)).toBeLessThanOrEqual(3000);
  });

  it("stays above the floor in every act but the one that brings it out of it", () => {
    for (const [act, { seconds }] of Object.entries(phone.acts)) {
      if (act === "rise") continue;
      for (const seed of [0, 1, 5]) {
        for (let i = 0; i <= 12; i++) {
          at(act, (seconds * i) / 12, { seed, speed: speeds[i % 4]! });
          expect(lowest(), `${act} ${i}`).toBeGreaterThan(-0.02);
        }
      }
    }
    for (const t of [0.02, 0.06, 0.1]) {
      for (const act of ["flinch", "idle", "death", "stagger"]) {
        at(act, t, { before: { act: "stagger", t: 0.4 } });
        expect(lowest(), `stagger to ${act}`).toBeGreaterThan(-0.02);
      }
    }
    at("rise", 0);
    expect(Math.max(...cornersOf(phone, rig, parts).flatMap(({ points }) => points.map((p) => p[1])))).toBeLessThan(0);
  });

  it("lies on the floor when it staggers, on feet that do not slide, with the handset beside it", () => {
    const stands = (t: number): Vec3[] => {
      at("stagger", t);
      return FEET.map((foot, i) => rig.point(FOOT_BONES[i]!, foot));
    };
    const first = stands(0.4);
    for (const t of [0.5, 0.6, 0.7, 0.78]) {
      stands(t).forEach((foot, i) => {
        expect(Math.abs(foot[1])).toBeLessThan(0.01);
        expect(apart(foot, first[i]!)).toBeLessThan(0.01);
      });
      expect(lowest(/handset/)).toBeGreaterThan(-0.01);
      expect(lowest(/handset/)).toBeLessThan(0.02);
      expect(rig.point("handset", HANDSET)[0]).toBeGreaterThan(0.6);
    }
    at("stagger", 1.2);
    expect(apart(rig.point("handset", HANDSET), HANDSET)).toBeLessThan(0.06);
  });

  it("lifts the handset well clear to wind up and slams it onto the cradle to ring", () => {
    const horn = onCasing(14, 46.8, -26);
    const gap = (act: string, t: number): number => {
      at(act, t);
      return rig.point("handset", [0.14, 2.09, HANDSET[2]])[1] - rig.point("cheekL", horn)[1];
    };
    expect(gap("windup", 0.8)).toBeGreaterThan(gap("idle", 0) + 0.2);
    expect(Math.abs(gap("ring", 0.06))).toBeLessThan(0.05);
  });

  it("warns early: well before half of the windup the handset is up and the eye white", () => {
    at("windup", 0.36);
    const up = rig.point("handset", HANDSET)[1];
    expect(up).toBeGreaterThan(HANDSET[1] + 0.3);
    expect(rig.sizes[rig.at("heat")]!.x).toBeGreaterThan(0.95);
    expect(phone.glow("windup", 0.36, moment("windup", 0.36)).weak).toBeGreaterThan(1.8);
  });

  it("never puts the handset through the casing", () => {
    // Its base and its front wedge: half the width, front and back by height, in the casing's own centimetres.
    const solids = [
      [[0, 30.4, 35.6, -36.5], [11.4, 30.5, 35.3, -36.9], [14.7, 29.6, 26, -36.7], [21.5, 19.5, 8, -32]],
      [[11.4, 30.6, 35.5, -5], [17, 28, 30, -5.5], [38.5, 22.8, 0.7, -8], [42.4, 16.5, -4.4, -9]],
    ];
    const inside = ([x, y, z]: Vec3): boolean => solids.some((rows) => {
      const i = rows.findIndex(([up]) => up! > y);
      if (i < 1) return false;
      const k = (y - rows[i - 1]![0]!) / (rows[i]![0]! - rows[i - 1]![0]!);
      const [half, front, back] = [1, 2, 3].map((n) => rows[i - 1]![n]! + (rows[i]![n]! - rows[i - 1]![n]!) * k);
      return Math.abs(x) < half! - 1 && z < front! - 1 && z > back! + 1;
    });
    const casing = new Matrix4().makeBasis(...([[1, 0, 0], [0, 1, 0], [0, 0, 1]] as Vec3[]).map((p) => new Vector3(...onCasing(...p)).sub(new Vector3(...onCasing(0, 0, 0)))) as [Vector3, Vector3, Vector3])
      .setPosition(...onCasing(0, 0, 0));
    const handset = parts.filter(({ bone }) => /handset/.test(bone));
    for (const [act, { seconds }] of Object.entries(phone.acts)) {
      if (act === "death") continue;
      for (let i = 0; i <= 48; i++) {
        at(act, (seconds * i) / 48);
        // From where it is now back to where the body was modelled, and from there into the casing's measurements.
        const back = rig.world("body").multiply(new Matrix4().makeTranslation(...(phone.bones[0]!.at.map((v) => -v) as [number, number, number]))).multiply(casing).invert();
        const deep = cornersOf(phone, rig, handset).flatMap(({ points }) => points.filter((p) => inside(new Vector3(...p).applyMatrix4(back).toArray())));
        expect(deep.length, `${act} ${((seconds * i) / 48).toFixed(2)}`).toBe(0);
      }
    }
  });

  it("draws the trailing cord up and down, not round, so that it is no ring from behind", () => {
    at("drift", 0, { speed: { ahead: 2, left: 0 } });
    const tail = joints().slice(8, COILS);
    const spread = (k: 0 | 1): number => Math.max(...tail.map((p) => p[k])) - Math.min(...tail.map((p) => p[k]));
    expect(spread(0)).toBeLessThan(spread(1) * 0.6);
  });

  it("keeps the cord on the casing and in one piece", () => {
    for (const [act, { seconds }] of Object.entries(phone.acts)) {
      for (const speed of speeds) {
        for (let i = 0; i <= 10; i++) {
          at(act, (seconds * i) / 10, { speed });
          const cord = joints();
          expect(apart(cord[0]!, rig.point("body", SOCKET)), act).toBeLessThan(0.03);
          for (let k = 1; k < cord.length; k++) expect(apart(cord[k]!, cord[k - 1]!), `${act} ${i} ${k}`).toBeLessThan(0.3);
        }
      }
    }
  });

  it("throws the plug forward in a whip and trails it behind in a drift", () => {
    const plug = (): Vec3 => joints().at(-1)!;
    at("whip", 0.28);
    expect(plug()[2]).toBeGreaterThan(1.2);
    at("drift", 0, { speed: { ahead: 2, left: 0 } });
    expect(plug()[2]).toBeLessThan(-1.2);
    at("drift", 0, { speed: { ahead: 0, left: 2 } });
    expect(plug()[0]).toBeLessThan(-1.2);
  });

  it("ends its loops where they begin", () => {
    for (const act of ["idle", "drift"] as const) {
      for (const seed of [0, 3]) {
        const all = (t: number): Vec3[] => {
          at(act, t, { time: 0, seed, speed: speeds[0]! });
          return cornersOf(phone, rig, parts).flatMap(({ points }) => points);
        };
        const first = all(0);
        expect(Math.max(...all(phone.acts[act]!.seconds).map((p, i) => apart(p, first[i]!))), act).toBeLessThan(0.001);
      }
    }
  });

  it("never lets the body leap within an act", () => {
    for (const [act, { seconds }] of Object.entries(phone.acts)) {
      const where = (t: number): Vec3[] => [at(act, t).point("body", phone.bones[0]!.at), rig.point("handset", HANDSET), joints().at(-1)!];
      let last = where(0);
      for (let t = 1 / 120; t <= seconds; t += 1 / 120) {
        const next = where(t);
        next.forEach((p, i) => expect(apart(p, last[i]!), `${act} ${t.toFixed(3)} ${i}`).toBeLessThan(0.36));
        last = next;
      }
    }
  });

  it("breaks apart when it dies, and is gone by the end", () => {
    const spread = (t: number): number => {
      at("death", t);
      const spots = PIECES.map(({ bone, at: p }) => rig.point(bone, p));
      const middle = [0, 1, 2].map((k) => spots.reduce((sum, p) => sum + p[k]!, 0) / spots.length) as unknown as Vec3;
      return spots.reduce((sum, p) => sum + apart(p, middle), 0) / spots.length;
    };
    expect(spread(0.6)).toBeGreaterThan(spread(0) + 0.2);
    expect(phone.glow("death", 0, moment("death", 0)).gone).toBe(0);
    expect(phone.glow("death", 0.9, moment("death", 0.9)).gone).toBe(1);
  });
});
