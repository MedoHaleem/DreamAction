import type { Quaternion, Vector3 } from "three";
import { FINE_STROKES, hex, type Look, PaintMesh, Skin, type SkinId, type Vec3 } from "../../../src/ui/campaign/town/mesh";
import { type Bone, facet, type Part, type Rig } from "../../arena/creatures/rig";
import bones from "./chimekeeper-bones.json";

/**
 * The Chime-Keeper as he was modelled for the card game: fifteen stiff pieces on their joints, and his four blows as they were animated there.
 * `scripts/pack-chimekeeper.py` writes both files; the large one is asked for only where he is.
 */

interface Packed {
  span: number;
  fps: number;
  looks: readonly string[];
  different: number;
  corners: number;
  data: string;
  clips: Readonly<Record<string, { seconds: number; frames: number; data: string }>>;
}
export type Clip = "hour_cleave" | "pendulum_sweep" | "mirror_bash" | "chime_stomp";
/** Bytes for a corner: its place, its bone, its colour and its piece, and one that says nothing. */
const BYTES = 10;

export const BONES = bones as unknown as readonly Bone[];
let packed: Packed | undefined;
export async function load(): Promise<void> {
  packed ??= (await import("./chimekeeper-body.json")).default as unknown as Packed;
}
const all = (): Packed => {
  if (!packed) throw new Error("Nobody has waited for the body of the Chime-Keeper");
  return packed;
};
const bytesOf = (text: string): DataView => new DataView(Uint8Array.from(atob(text), (c) => c.charCodeAt(0)).buffer);

/** His woods and metals, a little lighter than they were modelled: a night is darker than a workbench. */
const COLOURS: Readonly<Record<string, readonly [string, SkinId]>> = {
  mahogany: ["#63382a", Skin.wood], mahogany_light: ["#8a563a", Skin.wood], mahogany_dark: ["#3b2621", Skin.wood], worn_edge: ["#94785c", Skin.wood],
  brass: ["#b48235", Skin.plain], brass_bright: ["#e0b566", Skin.plain], brass_dark: ["#7d5c33", Skin.plain], iron: ["#3b4046", Skin.plain], steel: ["#74879a", Skin.plain],
  ivory: ["#e0d2ac", Skin.plain], ivory_shadow: ["#b39c72", Skin.plain], ink: ["#1b1713", Skin.plain], amber: ["#ffb02e", Skin.plain], amber_hot: ["#ffd98a", Skin.plain],
  ember: ["#ff4a22", Skin.plain],
  glass: ["#86adb4", Skin.plain], glass_light: ["#c2dcdc", Skin.plain], cloth: ["#22384f", Skin.awning], cloth_light: ["#3b5570", Skin.awning], cloth_dark: ["#15202f", Skin.awning],
};
export const lookOf = (name: string): Look => {
  const [color, skin] = COLOURS[name]!;
  return { color: hex(color), skin, map: FINE_STROKES };
};

export function parts(): Part[] {
  const { span, looks, different, corners, data } = all();
  const view = bytesOf(data);
  const sorted = new Map<string, Part>();
  const at = (i: number): number => view.getUint16(different * BYTES + i * 2, true) * BYTES;
  const point = (from: number): Vec3 => [0, 2, 4].map((k) => (view.getInt16(from + k, true) / 32767) * span) as unknown as Vec3;
  for (let i = 0; i < corners; i += 3) {
    const from = at(i);
    const [bone, name, id] = [BONES[view.getUint8(from + 6)]!.name, looks[view.getUint8(from + 7)]!, view.getUint8(from + 8)];
    const [a, b, c] = [point(from), point(at(i + 1)), point(at(i + 2))];
    // Only the lamp in his chest is what to shoot at, not the window in the back of his case. What hurts of him are his claw and his dial.
    const lit = name.startsWith("amber") && bone === "pelvis" && a[2] > 0 ? "weak" : name === "brass" && (bone === "hand" || bone === "head") ? "threat" : "plain";
    const key = `${bone} ${lit}`;
    let part = sorted.get(key);
    if (!part) sorted.set(key, (part = { bone, lit, mesh: new PaintMesh() }));
    facet(part.mesh, a, b, c, { ...lookOf(lit === "threat" ? "ember" : name), id: 1 + (id % 250) });
  }
  return [...sorted.values()];
}

/** A clip's numbers, unpacked as they are first asked for. */
const played = new Map<Clip, Int16Array>();
function numbersOf(clip: Clip): Int16Array {
  let numbers = played.get(clip);
  if (!numbers) played.set(clip, (numbers = new Int16Array(bytesOf(all().clips[clip]!.data).buffer)));
  return numbers;
}
const [PELVIS, HEAD] = ["pelvis", "head"].map((name) => BONES.findIndex((bone) => bone.name === name)) as [number, number];
const WIDE = BONES.length * 4 + 6;
/** Puts the bones where they are at second `t` of a clip. */
export function play(rig: Rig, clip: Clip, t: number): void {
  const { fps, clips } = all();
  const numbers = numbersOf(clip);
  const frame = Math.min(clips[clip]!.frames - 1, Math.max(0, t * fps));
  const [from, to, k] = [Math.floor(frame) * WIDE, Math.ceil(frame) * WIDE, frame % 1];
  BONES.forEach((_, i) => {
    const turn: Quaternion = rig.turns[i]!;
    const [a, b] = [from + i * 4, to + i * 4];
    const same = numbers[a]! * numbers[b]! + numbers[a + 1]! * numbers[b + 1]! + numbers[a + 2]! * numbers[b + 2]! + numbers[a + 3]! * numbers[b + 3]! < 0 ? -1 : 1;
    const at = (n: number): number => numbers[a + n]! + (numbers[b + n]! * same - numbers[a + n]!) * k;
    turn.set(at(0), at(1), at(2), at(3)).normalize();
  });
  [PELVIS, HEAD].forEach((bone, n) => {
    const move: Vector3 = rig.moves[bone]!;
    const at = (i: number): number => { const [a, b] = [numbers[from + BONES.length * 4 + n * 3 + i]!, numbers[to + BONES.length * 4 + n * 3 + i]!]; return ((a + (b - a) * k) * 2) / 32767; };
    move.set(at(0), at(1), at(2));
  });
}
