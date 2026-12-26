import { describe, expect, it } from "vitest";
import { cross, type Vec3 } from "../../../src/ui/campaign/town/mesh";
import { SCORE } from "../../../src/levels/foes/scream";
import { type Part, Rig, strike } from "../../arena/creatures/rig";
import { creature } from "./scream";
import { head, place } from "./scream-face";
import { robe } from "./scream-robe";
import { egg, grid, skin } from "./sculpt";

const at = (act: string, t: number): Rig => {
  const rig = new Rig(creature.bones);
  strike(creature, rig, { act, t, time: 0, seed: 0, way: 0, speed: { ahead: 0, left: 0 } });
  return rig;
};
/** How far apart her lips are, in metres: the lower one goes with the jaw. */
const gape = (rig: Rig): number => {
  const [upper, lower] = [rig.point("head", place([0, -6.7, 9.2])), rig.point("jaw", place([0, -10.4, 8.4]))];
  return Math.hypot(...upper.map((v, i) => v - lower[i]!));
};

describe("sculpting", () => {
  const net = skin((x, y, z) => egg(x, y, z, 0, 0, 0, 2, 3, 2.5), grid(0.15, 3, () => 0.3), grid(-3.6, 3.6, () => 0.3), grid(-3.2, 3.2, () => 0.3));

  it("covers a shape without a hole: every edge belongs to two patches, once in each direction", () => {
    const edges = new Map<string, number>();
    for (const patch of net.patches) patch.forEach((a, i) => {
      const key = `${a}>${patch[(i + 1) % 4]}`;
      edges.set(key, (edges.get(key) ?? 0) + 1);
    });
    expect(edges.size).toBeGreaterThan(1000);
    for (const [key, times] of edges) {
      const [a, b] = key.split(">");
      expect(times, key).toBe(1);
      expect(edges.get(`${b}>${a}`), key).toBe(1);
    }
  });

  it("lays its points on the shape, facing outwards", () => {
    for (const p of net.points) expect(Math.abs((p[0] / 2) ** 2 + (p[1] / 3) ** 2 + (p[2] / 2.5) ** 2 - 1)).toBeLessThan(0.02);
    for (const [a, b, c] of net.patches) {
      const [p, q, r] = [net.points[a]!, net.points[b]!, net.points[c]!];
      const out = cross([q[0] - p[0], q[1] - p[1], q[2] - p[2]], [r[0] - p[0], r[1] - p[1], r[2] - p[2]]);
      const n = net.normals[a]!;
      expect(out[0] * n[0] + out[1] * n[1] + out[2] * n[2]).toBeGreaterThan(0);
    }
  });
});

describe("the Silent Scream's face", () => {
  it("is the same on both sides, with an open mouth, closed eyes and a nose before them", () => {
    for (const [x, y, z] of [[3, 0, 7], [1, -4, 9], [5, -6, 3]] as Vec3[]) expect(head(x, y, z)).toBe(head(-x, y, z));
    expect(head(0, -8.5, 7)).toBeGreaterThan(0);
    expect(head(3.3, -0.2, 7)).toBeLessThan(0);
    expect(head(0, -3.5, 10.5)).toBeLessThan(0);
  });

  it("only parts its lips at rest, almost shuts them to draw breath, and opens them wide for the note", () => {
    const [rest, breath, note] = [gape(at("idle", 0)), gape(at("aria", SCORE.aria.warn - 0.3)), gape(at("aria", SCORE.aria.warn + 0.1))];
    expect(breath).toBeLessThan(rest);
    expect(note).toBeGreaterThan(rest * 1.4);
  });

  it("stays within 75,000 triangles", () => {
    expect(creature.parts().reduce((sum, { mesh }) => sum + mesh.triangles, 0)).toBeLessThan(75_000);
  });
});

describe("the Silent Scream's robe", () => {
  const parts: Part[] = [];
  robe(parts);
  const cloth = parts.find((part) => part.lit === "sculpt")!.mesh.data;
  const corners = Array.from({ length: cloth.length / 14 }, (_, i) => cloth.slice(i * 14, i * 14 + 6));

  it("stands on the floor and keeps to the breadth of the reference", () => {
    expect(Math.abs(corners.reduce((low, p) => Math.min(low, p[1]!), 9))).toBeLessThan(0.005);
    expect(corners.reduce((wide, p) => Math.max(wide, Math.abs(p[0]!)), 0)).toBeLessThan(2.45);
  });

  it("is smooth cloth that faces outwards everywhere, with folds and no edge that turns under itself", () => {
    for (let i = 0; i < corners.length; i += 3) {
      const [a, b, c] = [corners[i]!, corners[i + 1]!, corners[i + 2]!];
      const out = cross([b[0]! - a[0]!, b[1]! - a[1]!, b[2]! - a[2]!], [c[0]! - a[0]!, c[1]! - a[1]!, c[2]! - a[2]!]);
      expect(out[0] * a[3]! + out[1] * a[4]! + out[2] * a[5]!).toBeGreaterThan(-1e-6);
      expect(a.every(Number.isFinite)).toBe(true);
    }
  });
});
