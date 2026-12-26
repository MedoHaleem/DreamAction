import { describe, expect, it } from "vitest";
import { rooftops, TOP, TOWER } from "../../../src/levels/places/rooftops";
import { STRIDE } from "../../../src/ui/campaign/town/mesh";
import { buildParts, PIVOT } from "./rooftops-parts";

const built = buildParts(rooftops);
const triangles = ({ data }: { data: readonly number[] }): number => data.length / STRIDE / 3;

describe("the scenery of the rooftops", () => {
  it("keeps to its triangles, the house that leans counted in", () => {
    expect(triangles(built.mesh) + triangles(built.crown.mesh)).toBeLessThanOrEqual(350_000);
    expect(triangles(built.crown.mesh)).toBeLessThanOrEqual(45_000);
  });
  it("turns the last house about the middle of its roof, and leaves nothing of it behind", () => {
    const ups = Array.from({ length: built.crown.mesh.data.length / STRIDE }, (_, i) => built.crown.mesh.data.slice(i * STRIDE, i * STRIDE + 3));
    // Its floor lies on the plane that the rules lean.
    const floor = ups.filter(([x, y, z]) => Math.abs(y!) < 0.01 && Math.abs(x!) < 9 && Math.abs(z!) < 9);
    expect(floor.length).toBeGreaterThan(500);
    expect(ups.reduce((least, one) => Math.min(least, one[2]!), 0) + PIVOT[2]).toBeGreaterThan(TOP.z0 - 1.5);
    expect(ups.reduce((most, one) => Math.max(most, one[0]!), 0) + PIVOT[0]).toBeLessThan(TOWER.x1);
    const { data } = built.mesh;
    for (let i = 0; i < data.length; i += STRIDE) {
      const [x, y, z] = [data[i]!, data[i + 1]!, data[i + 2]!];
      if (x > TOP.x0 + 0.5 && x < TOP.x1 - 0.5 && z > TOP.z0 + 0.5 && z < TOP.z1 - 0.5 && y > TOWER.y - 8 && y < TOWER.y + 4) throw new Error(`Something still stands at ${x}, ${y}, ${z}`);
    }
  });
});
