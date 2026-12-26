import { hex } from "../../../src/ui/campaign/town/mesh";
import { type Part, smooth } from "../../arena/creatures/rig";
import { piece } from "./opera-chamber";
import { SIDES } from "./terror-kit";
import { bodice, sash, skirt, sleeve } from "./warder-dress";
import { coif, mask } from "./warder-face";
import { arm, hand, leg, thermometer } from "./warder-limbs";
import { hood, veil } from "./warder-linen";
import { cord, neck, ribcage, vial } from "./warder-ribs";
import { wash } from "./warder-bones";

/** The body of the Night-Nurse, put together: which part hangs on which bone, and which bone draws the cloth between two of them. */
export function parts(): Part[] {
  const list: Part[] = [];
  // Each half of the skirt goes with its leg, before it with the shin and behind it with the knee, from which it hangs down again; its middle only swings.
  const gown = piece(list, "gown", "plain", ([x, y, z]) => ({ bone: `${z > 0 ? "gown" : "tail"}${x > 0 ? 1 : -1}`, share: (z > 0 ? smooth(1.4, 0.75, y) : smooth(1.44, 1.1, y) - 0.1 * smooth(0.8, 0.45, y)) * (z > 0 ? smooth(-0.03, 0.12, Math.abs(x)) : smooth(-0.08, 0.15, Math.abs(x))) * smooth(z > 0 ? -0.06 : 0, z > 0 ? 0.06 : 0.13, Math.abs(z)) }));
  skirt(gown);
  sash(piece(list, "hips"), gown);
  const chest = piece(list, "chest");
  ribcage(chest);
  // Its hem is tucked into the sash, and stays there when she bends back.
  bodice(piece(list, "chest", "plain", ([, y]) => ({ bone: "hips", share: smooth(1.86, 1.66, y) })));
  cord(chest);
  vial(piece(list, "vial"), piece(list, "vial", "weak"));
  neck(piece(list, "neck", "plain", ([x, , z]) => ({ bone: "nape", share: smooth(0.1, 0.34, x + z) })));
  const head = piece(list, "head");
  coif(head);
  mask(head);
  hood(piece(list, "nape"));
  veil(piece(list, "veil", "plain", ([, y]) => (y > 2.16 ? { bone: "nape", share: smooth(2.16, 2.36, y) } : { bone: "veiltip", share: smooth(2.12, 1.8, y) })));
  for (const s of SIDES) {
    const [upper, fore, palm, thigh, shin] = [piece(list, `arm${s}`), piece(list, `fore${s}`), piece(list, `hand${s}`), piece(list, `thigh${s}`), piece(list, `shin${s}`)];
    sleeve(piece(list, `arm${s}`, "plain", ([, y]) => ({ bone: `cuff${s}`, share: smooth(1.98, 1.72, y) })), s);
    arm(upper, fore, s);
    hand(palm, s);
    leg(thigh, shin, s);
    // Shadow under sleeve and dress, dirt on her soles and fingertips.
    wash(fore, hex("#3a2a2a"), ([, y]) => 0.5 * smooth(1.46, 1.62, y));
    wash(thigh, hex("#2a2020"), ([, y]) => 0.45 * smooth(0.8, 1.0, y));
    wash(shin, hex("#3a2c2b"), ([, y]) => 0.34 * smooth(0.36, 0.52, y) * smooth(0.7, 0.6, y) + 0.5 * smooth(0.07, 0, y));
    wash(palm, hex("#33231f"), ([, y]) => 0.4 * smooth(0.8, 0.68, y));
  }
  thermometer(piece(list, "hand-1"), piece(list, "mercury", "threat"));
  return list;
}
