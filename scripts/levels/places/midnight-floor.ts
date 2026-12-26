import { HALL } from "../../../src/levels/places/midnight-plan";
import { hex, type Look, type PaintMesh, random, Skin } from "../../../src/ui/campaign/town/mesh";
import { fine, L, T, tint } from "./midnight-kit";
import { disc, floorPlane } from "./stairwell-kit";

/**
 * The floor of the bell hall: marble cut to eight sides with dark lozenges between, a border inlaid with brass, and a star
 * under every bell. It lies as flat as before, because the last scene is told on it and what hurts is drawn on top.
 */

const { sin, cos, PI } = Math;
const [EDGE, OUT, BACK, FRONT, GATE, DOOR] = [6.44, HALL.hw - 0.3, HALL.z - HALL.hd + 0.28, HALL.z + HALL.hd - 0.26, -16.4, 3.9];

export function layHall(m: PaintMesh): void {
  const next = random(907);
  const marble = ["#8c90a6", "#a4a3b2", "#979ab0", "#b0aab3"].map((c): Look => ({ color: hex(c), skin: Skin.stone, id: m.freshId() }));
  const dark: Look = { color: hex("#3c4569"), skin: Skin.stone, id: m.freshId() };
  const grout: Look = { color: hex("#4b5273"), skin: Skin.stone, id: m.freshId() };
  const flat = (x0: number, x1: number, z0: number, z1: number, y: number, look: Look): void => m.quad([x0, y, z1], [x1, y, z1], [x1, y, z0], [x0, y, z0], look, [0, 1, 0]);
  const lozenge = (x: number, z: number, w: number, d: number, y: number, look: Look): void => m.quad([x - w, y, z], [x, y, z + d], [x + w, y, z], [x, y, z - d], look, [0, 1, 0]);
  flat(-HALL.hw, HALL.hw, BACK - 0.28, FRONT + 0.26, -0.02, grout);

  /** Eight-sided slabs over a field, with a dark lozenge wherever four of them meet. */
  const field = (x0: number, x1: number, z0: number, z1: number, y: number): void => {
    const [nx, nz] = [Math.round((x1 - x0) / 1.29), Math.max(1, Math.round((z1 - z0) / 1.29))];
    const [dx, dz] = [(x1 - x0) / nx, (z1 - z0) / nz];
    for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) {
      const [cx, cz, hx, hz, c] = [x0 + (i + 0.5) * dx, z0 + (j + 0.5) * dz, dx / 2 - 0.022, dz / 2 - 0.022, 0.25];
      const look = marble[(i + j) % 2 ? 1 + 2 * Math.floor(next() * 2) : 2 * Math.floor(next() * 2)]!;
      m.quad([cx - hx + c, y, cz + hz], [cx + hx - c, y, cz + hz], [cx + hx - c, y, cz - hz], [cx - hx + c, y, cz - hz], look, [0, 1, 0]);
      for (const s of [-1, 1]) {
        const [a, b] = [cx + s * (hx - c), cx + s * hx];
        if (s > 0) m.quad([a, y, cz + hz], [b, y, cz + hz - c], [b, y, cz - hz + c], [a, y, cz - hz], look, [0, 1, 0]);
        else m.quad([a, y, cz - hz], [b, y, cz - hz + c], [b, y, cz + hz - c], [a, y, cz + hz], look, [0, 1, 0]);
      }
    }
    for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) {
      const [x, z] = [x0 + i * dx, z0 + j * dz];
      // At the border only half a lozenge shows.
      const [l, r, f, b] = [i ? 0.225 : 0, i < nx ? 0.225 : 0, j ? 0.225 : 0, j < nz ? 0.225 : 0];
      m.quad([x - l, y, z], [x, y, z + b], [x + r, y, z], [x, y, z - f], (i + j) % 3 ? dark : tint(T.berry, 0.8), [0, 1, 0]);
    }
  };
  field(-EDGE, EDGE, BACK + 0.86, GATE, 0);
  for (const s of [-1, 1]) field(s > 0 ? DOOR : -EDGE, s > 0 ? EDGE : -DOOR, GATE, FRONT - 0.5, 0);
  field(-DOOR + 0.2, DOOR - 0.2, GATE + 0.02, -13.7, 0.005);

  // The border: a dark band between two lines of brass, with lozenges of brass and pearl in it by turns.
  const own = (look: Look): Look => ({ ...fine(look), id: m.freshId() });
  const brass = [own(tint(L.brass, 0.92)), own(tint(L.gilt, 0.95))] as const;
  const [pearl, berry] = [own(tint(T.sugar, 0.8)), own(tint(T.berry, 0.8))];
  const rays = [own(T.sugar), own(tint(T.paperBlue, 0.9)), own(tint(L.brass, 1.1)), own(tint(L.brass, 0.7))] as const;
  const band = (x: number, z: number, long: number, deep: number, along: "x" | "z"): void => {
    const [w, d] = along === "x" ? [long, deep] : [deep, long];
    flat(x - w / 2, x + w / 2, z - d / 2, z + d / 2, -0.004, dark);
    for (const s of [-1, 1]) {
      const [ox, oz] = along === "x" ? [0, s * (deep / 2 - 0.05)] : [s * (deep / 2 - 0.05), 0];
      flat(x + ox - (along === "x" ? w / 2 : 0.035), x + ox + (along === "x" ? w / 2 : 0.035), z + oz - (along === "x" ? 0.035 : d / 2), z + oz + (along === "x" ? 0.035 : d / 2), 0.004, brass[0]);
    }
    const n = Math.round(long / 0.86);
    for (let i = 0; i < n; i++) {
      const k = ((i + 0.5) / n - 0.5) * long;
      const [px, pz] = along === "x" ? [x + k, z] : [x, z + k];
      if (i % 2) lozenge(px, pz, 0.075, 0.075, 0.004, pearl);
      else {
        lozenge(px, pz, along === "x" ? 0.34 : 0.17, along === "x" ? 0.17 : 0.34, 0.004, brass[1]);
        lozenge(px, pz, along === "x" ? 0.22 : 0.09, along === "x" ? 0.09 : 0.22, 0.008, berry);
      }
    }
  };
  for (const s of [-1, 1]) band(s * ((EDGE + OUT) / 2 + 0.02), (BACK + FRONT) / 2, FRONT - BACK, OUT - EDGE, "z");
  band(0, BACK + 0.43, EDGE * 2, 0.8, "x");

  // Under every bell a star, so that one sees on the floor where it hangs.
  for (const x of [-5.2, 5.2]) for (const z of [-33, -25]) {
    const plane = floorPlane([x, 0, z], 0);
    disc(m, plane, 0, 1.12, 0.005, dark, 28);
    disc(m, plane, 1.02, 1.12, 0.009, brass[0], 28);
    disc(m, plane, 0.44, 0.49, 0.009, brass[0], 24);
    for (let i = 0; i < 16; i++) {
      const a = (i * PI) / 8;
      const [r, half, near] = i % 2 ? [0.66, 0.11, 0.3] : [0.97, 0.15, 0.32];
      const p = (turn: number, far: number): [number, number, number] => [x + sin(turn) * far, 0.012 + (i % 2 ? 0 : 0.003), z + cos(turn) * far];
      // Each ray is cut in two, light on one side and dark on the other.
      m.quad(p(a, 0), p(a - half * 2, near), p(a, r), p(a, 0), rays[i % 2 ? 2 : 0], [0, 1, 0]);
      m.quad(p(a, 0), p(a, r), p(a + half * 2, near), p(a, 0), rays[i % 2 ? 3 : 1], [0, 1, 0]);
    }
  }
}
