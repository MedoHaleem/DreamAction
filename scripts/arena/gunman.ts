import * as THREE from "three";
import { addPerson } from "../../src/ui/campaign/town/people-view";
import type { TownView } from "../../src/ui/campaign/town/view";
import { WEAPON_NAMES } from "../../src/arena/weapons";
import { type Bearing, createBearing } from "./bearing";
import { CREATURES } from "./creatures";
import { createHerd } from "./creatures/herd";
import { WEAPON_UPGRADES } from "./creatures/weapon-upgrades";

export type { WeaponAct } from "./bearing";

/** The banisher as a page shows him: his figure, and the weapon in his hand. How he bears himself is told in `bearing.ts`. */
export interface Gunman extends Omit<Bearing, "show"> {
  /** Poses and draws him; see `Bearing`. */
  show(...how: Parameters<Bearing["show"]>): void;
  setVisible(visible: boolean): void;
  /** How much of his colour is gone, 0..1. */
  pale(k: number): void;
  dispose(): void;
}

export async function createGunman(view: TownView): Promise<Gunman> {
  const known = new Set(view.scene.children);
  const figure = await addPerson(view, "banisher", 0);
  const mesh = view.scene.children.find((thing): thing is THREE.Mesh => !known.has(thing) && thing instanceof THREE.Mesh)!;
  const { uniforms } = [mesh.material].flat()[0] as THREE.RawShaderMaterial;
  const bearing = createBearing({
    bones: uniforms.uBones!.value as Float32Array, legs: uniforms.uLegs!.value as Float32Array, drag: uniforms.uDrag!.value as THREE.Vector3, show: figure.show,
  });
  // The Lamplighter may be in both his hands.
  const weapons = WEAPON_NAMES.flatMap((name) => {
    const most = name === "lamplighter" ? 2 : 1;
    return [{ name, added: false, herd: createHerd(view, CREATURES[name]!, most) }, { name, added: true, herd: createHerd(view, WEAPON_UPGRADES[name], most) }];
  });
  let visible = true;
  return {
    act: bearing.act,
    actLeft: bearing.actLeft,
    struck: bearing.struck,
    muzzle: bearing.muzzle,
    muzzleLeft: bearing.muzzleLeft,
    palm: bearing.palm,
    chest: bearing.chest,
    get landed() {
      return bearing.landed;
    },
    pale: (k) => void (uniforms.uPale!.value = k),
    show(...how) {
      const { weapon, upgraded, held, coat } = bearing.show(...how);
      (uniforms.uCoatRide!.value as THREE.Vector2).set(...coat);
      uniforms.uFist!.value = 1;
      for (const { name, added, herd } of weapons) {
        herd.clear();
        if (visible && name === weapon && (upgraded || !added)) for (const { grip, moment } of held) herd.put(grip, moment);
        herd.show();
      }
    },
    setVisible(showIt) {
      visible = showIt;
      figure.setVisible(showIt);
      if (!showIt) for (const { herd } of weapons) {
        herd.clear();
        herd.show();
      }
    },
    dispose() {
      figure.dispose();
      for (const { herd } of weapons) herd.dispose();
    },
  };
}
