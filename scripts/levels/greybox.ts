import * as THREE from "three";
import { type Floor, type Level, outOfPose, type Wall } from "./greybox-shapes";
import { FINE_STROKES, hex, type Look, PaintMesh, Skin, type Vec3 } from "../../src/ui/campaign/town/mesh";
import { glim, NIGHT } from "./mood";
import type { Place, Thing } from "./things";

/** Draws the rules of a level as they are, floors and walls and nothing else: until the level has a picture of its own, and to see what the rules see. */

const STONE = "#9298ab";
export function floorShape(mesh: PaintMesh, floor: Floor, look: Look, thick = 0.35): void {
  const { y, rise = 0 } = floor;
  if (floor.shape === "box") {
    const { x, z, hw, hd, turn = 0 } = floor;
    const [c, s] = [Math.cos(turn), Math.sin(turn)];
    const at = (lx: number, lz: number, down: number): Vec3 => [x + lx * c + lz * s, y + (rise * (lz + hd)) / (2 * hd) - down, z - lx * s + lz * c];
    const corners = [[-hw, hd], [hw, hd], [hw, -hd], [-hw, -hd]] as const;
    const top = corners.map(([lx, lz]) => at(lx, lz, 0)) as [Vec3, Vec3, Vec3, Vec3];
    const low = corners.map(([lx, lz]) => at(lx, lz, thick)) as [Vec3, Vec3, Vec3, Vec3];
    mesh.quad(...top, look);
    mesh.quad(low[3], low[2], low[1], low[0], look);
    for (let i = 0; i < 4; i++) mesh.quad(low[i]!, low[(i + 1) % 4]!, top[(i + 1) % 4]!, top[i]!, look);
    return;
  }
  const { x, z, r0, r1, from = 0, to = Math.PI * 2 } = floor;
  const n = Math.max(4, Math.ceil(((to - from) * r1) / 0.9));
  const at = (i: number, r: number, down: number): Vec3 => {
    const a = from + ((to - from) * i) / n;
    return [x + Math.sin(a) * r, y + (rise * i) / n - down, z + Math.cos(a) * r];
  };
  for (let i = 0; i < n; i++) {
    mesh.quad(at(i, r1, 0), at(i + 1, r1, 0), at(i + 1, r0, 0), at(i, r0, 0), look);
    mesh.quad(at(i, r0, thick), at(i + 1, r0, thick), at(i + 1, r1, thick), at(i, r1, thick), look);
    mesh.quad(at(i, r1, thick), at(i + 1, r1, thick), at(i + 1, r1, 0), at(i, r1, 0), look);
    if (r0 > 0) mesh.quad(at(i + 1, r0, thick), at(i, r0, thick), at(i, r0, 0), at(i + 1, r0, 0), look);
  }
}
export function wallShape(mesh: PaintMesh, wall: Wall, look: Look): void {
  const { x, z, low, high } = wall;
  if (wall.shape === "box") mesh.turnedBox(x, low, z, wall.hw * 2, high - low, wall.hd * 2, wall.turn ?? 0, look);
  else mesh.lathe(x, low, z, [[wall.r, 0], [wall.r, high - low], [0, high - low]], { ...look, map: FINE_STROKES }, 12);
}

export const greybox = (level: Level): Place => ({
  mood: NIGHT,
  build() {
    const mesh = new PaintMesh();
    const floors = ["#9298ab", "#a2a4ae", "#868da2"].map((color): Look => ({ color: hex(color), skin: Skin.stone, id: mesh.freshId() }));
    level.floors.filter(({ id, mover }) => !id && !mover).forEach((floor, i) => floorShape(mesh, floor, floors[i % 3]!));
    for (const wall of level.walls) if (!wall.id && !wall.mover) wallShape(mesh, wall, { color: hex(wall.see ? "#5c6a8c" : "#77809c"), skin: Skin.stone });
    const lamps = level.path.flatMap((a, i) => {
      const b = level.path[i + 1];
      if (!b) return [];
      const n = Math.max(1, Math.round(Math.hypot(b.x - a.x, b.z - a.z) / 9));
      return Array.from({ length: n }, (_, k) => glim(a.x + ((b.x - a.x) * k) / n, a.y + ((b.y - a.y) * k) / n + 4, a.z + ((b.z - a.z) * k) / n, "#ffd9a0", 0.9, 11));
    });
    return { mesh, lamps };
  },
  create(kit) {
    // One thing for each named or carried group of floors and walls.
    const groups = new Map<string, { id: string | undefined; mover: string | undefined; mesh: PaintMesh }>();
    const group = ({ id, mover }: { id?: string; mover?: string }): PaintMesh => {
      const key = `${id ?? ""}|${mover ?? ""}`;
      if (!groups.has(key)) groups.set(key, { id, mover, mesh: new PaintMesh() });
      return groups.get(key)!.mesh;
    };
    for (const floor of level.floors) if (floor.id || floor.mover) floorShape(group(floor), floor, { color: hex(STONE), skin: Skin.stone });
    for (const wall of level.walls) if (wall.id || wall.mover) wallShape(group(wall), wall, { color: hex(wall.id ? "#b08a4a" : "#77809c"), skin: Skin.stone });
    const things: { id: string | undefined; mover: string | undefined; thing: Thing }[] = [...groups.values()].map(({ id, mover, mesh }) => ({ id, mover, thing: kit.thing(mesh) }));
    const place = new THREE.Matrix4();
    return {
      show({ w, mover }) {
        for (const one of things) {
          one.thing.clear();
          if (one.id === undefined || !w.off.has(one.id)) one.thing.put(one.mover ? outOfPose(mover(one.mover), place) : place.identity());
          one.thing.show();
        }
      },
    };
  },
});
