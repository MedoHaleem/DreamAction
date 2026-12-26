import { hex, PaintMesh } from "../../../src/ui/campaign/town/mesh";
import { type Creature, smooth } from "../../arena/creatures/rig";

/** A block with an amber spot, for what is not modelled yet. */
export const standIn = (name: string, height: number, shadow: number): Creature => ({
  name, height, shadow, bones: [{ name: "body", at: [0, 0, 0] }],
  parts() {
    const [body, spot] = [new PaintMesh(), new PaintMesh()];
    body.box(0, 0, 0, shadow * 1.2, height, shadow, { color: hex("#6d7390") }, "");
    spot.box(0, height * 0.62, shadow * 0.52, 0.3, 0.3, 0.12, { color: hex("#ffb02e") }, "");
    return [{ bone: "body", mesh: body }, { bone: "body", lit: "weak", mesh: spot }];
  },
  acts: Object.fromEntries(([["idle", 2, true], ["rise", 1, false], ["windup", 0.6, false], ["lunge", 0.4, false], ["rest", 1, false], ["flinch", 0.3, false], ["stagger", 0.9, false], ["death", 0.8, false]] as const).map(([act, seconds, loops]) => [act, { seconds, loops }])),
  pose(rig, act, t) {
    if (act === "rise") rig.move("body", 0, -height * (1 - smooth(0, 0.9, t)), 0);
    if (act === "windup") rig.turn("body", -0.3 * smooth(0, 0.4, t));
    if (act === "lunge") rig.turn("body", 0.4);
    if (act === "stagger" || act === "flinch") rig.turn("body", -0.25);
  },
  glow: (act, t) => ({ weak: act === "windup" ? 1.6 : 1, threat: act === "windup" ? 1.6 : 0.8, gone: act === "death" ? smooth(0, 0.8, t) : 0 }),
});
