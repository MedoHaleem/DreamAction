import { FINE_STROKES, hex, type Look, type PaintMesh, Skin, type SkinId } from "../../../src/ui/campaign/town/mesh";
import type { Part } from "../../arena/creatures/rig";
import { face, piece } from "./opera-chamber";

const paint = (colour: string, skin: SkinId = Skin.stone): Look => ({ color: hex(colour), skin, map: FINE_STROKES });
export const C = {
  ink: paint("#190f29"), plum: paint("#382044", Skin.wood), violet: paint("#593567", Skin.wood), lilac: paint("#835680", Skin.wood),
  bronze: paint("#81462d"), brass: paint("#d29650"), polish: paint("#ffe5a1"),
  wine: paint("#761c39", Skin.awning), red: paint("#b73448", Skin.awning), velvet: paint("#4a122d", Skin.awning),
  ivory: paint("#fff1d9", Skin.plaster), parchment: paint("#d3b59d", Skin.plaster),
  amber: paint("#ffb02e"), fire: paint("#ff4a22"),
};

export function jewel(parts: Part[], bone: string, mount: PaintMesh, y: number, z: number, r: number, facets = 10): void {
  face(mount, 0, y, [[z - 0.05, r * 1.36], [z, r * 1.29], [z + 0.015, r * 1.18]], C.bronze, facets);
  face(mount, 0, y, [[z, r * 1.22], [z + 0.035, r * 1.14], [z + 0.035, r * 0.95]], C.polish, facets, "none");
  face(piece(parts, bone, "weak"), 0, y, [[z, r], [z + 0.039, r], [z + 0.084, r * 0.56]], C.amber, facets);
}
