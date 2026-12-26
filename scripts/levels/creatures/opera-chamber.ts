import type { FoeTune } from "../../../src/levels/world";
import { FINE_STROKES, hex, type Look, PaintMesh, Skin, type SkinId, type Vec3 } from "../../../src/ui/campaign/town/mesh";
import { type Act, type Glow, loft, type Part, smooth } from "../../arena/creatures/rig";

const paint = (color: string, skin: SkinId = Skin.plaster): Look => ({ color: hex(color), skin, map: FINE_STROKES });
export const C = {
  black: paint("#211529"), shadow: paint("#322039", Skin.wood), wood: paint("#543664", Skin.wood),
  bevel: paint("#8b5e8d", Skin.wood), velvet: paint("#761d40", Skin.awning), fold: paint("#aa3751", Skin.awning),
  bronze: paint("#814835"), brass: paint("#c48a4c"), gilt: paint("#f2c477"),
  bone: paint("#d4ad91"), ivory: paint("#fff0c9"), steel: paint("#9d9abc"),
  amber: paint("#ffb02e"), ember: paint("#ff4a22"),
};
export const SIDES = [-1, 1] as const;
export const TURN = Math.PI * 2;

export function piece(parts: Part[], bone: string, lit: Part["lit"] = "plain", bend?: Part["bend"]): PaintMesh {
  const mesh = new PaintMesh();
  parts.push({ bone, mesh, lit, bend });
  return mesh;
}

/** A profile turned about the forward axis, from the back towards the player; reverse it for the inside of a bell. */
export function face(mesh: PaintMesh, x: number, y: number, profile: readonly (readonly [z: number, radius: number])[], look: Look | ((band: number, panel: number) => Look), sides = 12, caps: "none" | "both" = "both"): void {
  loft(mesh, profile.map(([z, r]) => Array.from({ length: sides }, (_, i): Vec3 => {
    const a = i * TURN / sides;
    return [x + r * Math.cos(a), y + r * Math.sin(a), z];
  })), look, caps);
}

/** A chamfered brass pin with the cut across the head still visible. */
export function pin(mesh: PaintMesh, x: number, y: number, z: number, r: number): void {
  face(mesh, x, y, [[z - r * 0.55, r], [z, r], [z + r * 0.25, r * 0.72]], band => band ? C.gilt : C.bronze, 8);
  mesh.bar([x - r * 0.48, y - r * 0.2, z + r * 0.25], [x + r * 0.48, y + r * 0.2, z + r * 0.25], r * 0.1, C.bronze);
}

export function jewel(parts: Part[], mesh: PaintMesh, bone: string, y: number, z: number, r: number): void {
  face(mesh, 0, y, [[z - 0.05, r], [z, r * 1.2], [z + 0.016, r], [z + 0.016, r * 0.88]], band => band === 0 ? C.bronze : band === 1 ? C.gilt : C.black, 10);
  face(piece(parts, bone, "weak"), 0, y, [[z, r * 0.86], [z + 0.032, r * 0.86], [z + 0.068, r * 0.48]], C.amber, 10);
}

export function acts(tune: FoeTune, gait: string, period: number, attack: string, death = 1.1): Record<string, Act> {
  return {
    idle: { seconds: 2.4, loops: true }, [gait]: { seconds: period, loops: true },
    rise: { seconds: tune.rise, loops: false }, windup: { seconds: tune.windup, loops: false },
    [attack]: { seconds: tune.lunge, loops: false }, rest: { seconds: tune.rest, loops: false },
    flinch: { seconds: tune.flinch, loops: false }, stagger: { seconds: tune.stagger, loops: false },
    death: { seconds: death, loops: false },
  };
}

export function light(act: string, t: number, tune: FoeTune, attack: string, hit: number): Glow {
  const gone = act === "death" ? smooth(0.16, 1.08, t) : 0;
  const open = act === "rest" || act === "stagger";
  const threat = act === "windup" ? 0.8 + smooth(0, tune.windup, t) * 0.95
    : act === attack ? 2 * (1 - smooth(hit, hit + 0.16, t)) : 0;
  return { weak: (open ? 1.85 : 1.16) * (1 - gone), threat, gone };
}
