import { FURNACE as T, HIMSELF } from "../../../src/levels/meets/train";
import { createHerd } from "../../arena/creatures/herd";
import { createStrokes } from "../../arena/midnight/scene-strokes";
import { firebox } from "../places/train-moving";
import type { Meet } from "./meet";
import { layAir } from "./train-air";
import { CUTS, shot, stare } from "./train-cameras";
import { createIron } from "./train-iron";
import { createLight, fireboxAt } from "./train-light";
import { createMaw } from "./train-maw";
import { CURTAIN, TITLE } from "./train-name";
import { arriving, lightsBehind, momentAt, placeAt } from "./train-stoker";

/** He meets the Stoker. The story is told in `src/levels/meets/train.ts`; the files beside this one draw it. */
export const meet: Meet = {
  plan: { cuts: CUTS, shot, stare, title: TITLE, curtain: CURTAIN, score: "meet-stoker" },
  create(kit) {
    const layer = createStrokes(kit.view);
    const [iron, light, him] = [createIron(kit), createLight(kit), createHerd(kit.view, arriving, 1)];
    const [maw, lit] = [createMaw(kit), lightsBehind(him.meshes)];
    firebox.leads = fireboxAt;
    return {
      show({ t, clock }) {
        layer.strokes.clear();
        layAir(layer.strokes, t);
        maw.show(layer.strokes, t, clock);
        layer.show();
        light.show(t);
        iron.show(t);
        him.clear();
        if (t >= T.looms && t < HIMSELF) him.put(placeAt(t), momentAt(t, clock));
        him.show();
        lit(t);
      },
      hide() {
        layer.strokes.clear();
        layer.show();
        light.hide();
        iron.hide();
        him.clear();
        him.show();
        maw.hide();
      },
    };
  },
};
