import type * as THREE from "three";
import { LOFT, type RoofsOwn } from "../../../src/levels/places/rooftops";
import { AERIAL, BITE, BITES, burns, CINEMA, FOYER, PROJECTOR, REEL, SCREEN, SLIDE } from "../../../src/levels/places/rooftops-heights";
import type { World } from "../../../src/levels/world";
import { WALLS } from "../../../src/ui/campaign/town/kit";
import { blend, FINE_STROKES, hex, LONG_STROKES, type Look, PaintMesh, type Rgb, scale, Skin, type Vec3 } from "../../../src/ui/campaign/town/mesh";
import type { Happening } from "../../../src/levels/world";
import type { Kit, Scene, Thing } from "../things";
import { BULB_SPOTS, PAINTED } from "./rooftops-heights";
import { brokenEdge, roofFloor, settle, STONE } from "./rooftops-house";
import { plain, TINT, type Yard } from "./rooftops-props";
import { SEA } from "./rooftops-sky";

/** What moves in the second turn: the aerial, the bulbs, the doors and the screen of the cinema, reels, and the rim of the loft. */

/** What every stretch gets from the one that draws them all. */
export interface Tools {
  kit: Kit;
  yard(seed: number): Yard;
  /** A thing that is forgotten and shown together with all the others. */
  thing(yard: Pick<Yard, "mesh">, most?: number, dim?: number): Thing;
  at(x: number, y: number, z: number, heading?: number, pitch?: number, roll?: number, size?: readonly [number, number, number]): THREE.Matrix4;
  crumble(x: number, y: number, z: number, hw: number, hd: number, count: number): void;
  chance(i: number, k: number): number;
  /** Goes a little too far before it stays. */
  settles(t: number): number;
}
export interface Moves {
  show(scene: Scene, step: number): void;
  happen(event: Extract<Happening, { kind: "own" }>): boolean | void;
  /** Another try begins. */
  forget(): void;
}
/** A piece painted like what stands still. It writes all its corners anew when it moves, so it only does when it has. */
export function still(kit: Kit, mesh: PaintMesh): (to: Vec3 | null, tip?: number, heading?: number) => void {
  const prop = kit.view.prop(settle(mesh));
  let seen: string | null = null;
  return (to, tip = 0, heading = 0) => {
    const next = to ? [...to, tip, heading].map((v) => v.toFixed(4)).join() : "";
    if (next === seen) return;
    seen = next;
    prop.put(to, tip, heading);
  };
}
/** Counts how long something that the rules switch has been there, or gone. */
export const since = (): { (now: boolean, step: number): number; forget(): void } => {
  let [was, t]: [boolean | null, number] = [null, 99];
  const tells = (now: boolean, step: number): number => {
    if (was !== null && was !== now) t = 0;
    else t += step;
    was = now;
    return t;
  };
  return Object.assign(tells, { forget: () => void ([was, t] = [null, 99]) });
};
const BONE = hex("#cfd6e2");
const ownOf = (w: World): RoofsOwn => w.own as RoofsOwn;

/** `east` is what stood on the eastern wall of the loft and goes down with it, told from the wall's foot in the middle. */
export function heightsMoves(tools: Tools, east: PaintMesh): Moves {
  const { kit, yard, thing, at, chance, settles } = tools;

  // ---------- The aerial ----------

  const slant = Math.atan2(AERIAL.to.y - AERIAL.from.y, Math.hypot(AERIAL.to.x - AERIAL.from.x, AERIAL.to.z - AERIAL.from.z));
  const mastLong = Math.hypot(AERIAL.to.x - AERIAL.from.x, AERIAL.to.y - AERIAL.from.y);
  const mast = thing((() => {
    const one = yard(700);
    const { mesh } = one;
    const steel = plain(mesh, blend(TINT.steel, TINT.rust, 0.25));
    const [long, half] = [mastLong + 0.7, AERIAL.half - 0.05];
    // It lies along +z from its foot in the garden, with its walking side up.
    for (const s of [-1, 1]) for (const up of [-0.04, -0.5]) mesh.bar([s * half, up, -0.35], [s * half * 0.92, up, long], 0.05, steel, 6);
    const bays = 11;
    for (let i = 0; i <= bays; i++) {
      const z = -0.35 + ((long + 0.35) * i) / bays;
      mesh.bar([-half, -0.04, z], [half, -0.04, z], 0.034, steel, 4);
      for (const s of [-1, 1]) {
        mesh.bar([s * half, -0.04, z], [s * half, -0.5, z], 0.028, steel, 4);
        if (i < bays) mesh.bar([s * half, i % 2 ? -0.5 : -0.04, z], [s * half, i % 2 ? -0.04 : -0.5, z + (long + 0.35) / bays], 0.024, steel, 3);
      }
    }
    // Three rows of boards wired on to it, of which some are gone.
    for (const x of [-0.46, 0, 0.46]) for (let i = 0; i < 9; i++) {
      if (chance(i, x * 7 + 3) < 0.1) continue;
      mesh.box(x, -0.03, 0.05 + ((i + 0.5) * long) / 9 - 0.2, 0.42, 0.045, long / 9 - 0.04, { color: scale(TINT.plank, 0.75 + chance(i, x * 9) * 0.45), skin: Skin.wood, map: LONG_STROKES, id: mesh.freshId() }, "");
    }
    // Its old antennas stand out to both sides.
    for (const [z, wide] of [[1.4, 1.9], [2.6, 1.5], [3.8, 1.7], [5, 1.2]] as const) for (const s of [-1, 1]) mesh.bar([s * half, -0.25, z], [s * (half + wide * 0.5), -0.2, z + 0.1], 0.02, steel, 3);
    mesh.lathe(0, -0.35, long, [[0, 0], [0.09, 0.05], [0.09, 0.14], [0, 0.2]], { color: PAINTED.velvet, glow: 2.4, map: FINE_STROKES, id: mesh.freshId() }, 7);
    return one;
  })(), 1, 0.95);
  const showMast = ({ w, clock }: Scene): void => {
    const t = ownOf(w).laid.aerial ?? null;
    if (t === null && w.beats.champion!.begun !== null) return;
    // Until the wind has brought it down it stands at the edge of the garden, and shivers.
    const [up, lies] = [1.42, -slant];
    const k = t === null ? 0 : Math.min(1, t / 0.85);
    const after = t === null ? 0 : Math.max(0, t - 0.85);
    const { sign, force } = ownOf(w).wind;
    const a = up + (lies - up) * k ** 2.2 + 0.1 * Math.abs(Math.sin(after * 8)) * Math.exp(-after * 5) + (t === null ? (0.02 + 0.06 * sign + 0.05 * force) * Math.sin(clock * 5) : 0);
    // In every gust it rolls to one side.
    const rolls = t !== null && t > 1 && w.beats.garden!.begun === null ? ownOf(w).heights.rolls * force * 0.13 * (0.8 + 0.2 * Math.sin(clock * 9)) : 0;
    mast.put(at(AERIAL.to.x, AERIAL.to.y, AERIAL.to.z, Math.PI / 2, -a, rolls));
  };

  // ---------- The billboard ----------

  const bulb = [true, false].map((lit) => thing((() => {
    const one = yard(710);
    one.mesh.lathe(0, 0, 0, [[0, -0.09], [0.08, -0.03], [0.085, 0.03], [0.045, 0.1], [0.045, 0.15], [0, 0.15]], lit ? { color: TINT.gold, glow: 2.6, map: FINE_STROKES } : { color: hex("#4b5474"), map: FINE_STROKES }, 7);
    return one;
  })(), BULB_SPOTS.length));
  const showBulbs = ({ w, clock }: Scene): void => {
    const poster = w.beats.poster!;
    const lit = poster.begun === null || poster.done !== null || burns(ownOf(w));
    const { bulbs } = ownOf(w).heights;
    for (const [i, [x, y, z]] of BULB_SPOTS.entries()) {
      // They flicker before they fail, and one of them has failed for good.
      const fails = poster.begun !== null && poster.done === null && lit && bulbs > 2.9 && Math.sin(clock * 60 + i * 3) > 0.2;
      bulb[lit && !fails && i !== 13 ? 0 : 1]!.put(at(x, y, z));
    }
  };

  // ---------- The cinema ----------

  const leaf = [1, -1].map((s) => {
    const one = yard(720 + s);
    const { mesh } = one;
    const velvet: Look = { color: PAINTED.velvet, skin: Skin.plain, map: LONG_STROKES, id: mesh.freshId() };
    mesh.box((-s * FOYER.hw) / 2, 0.03, 0, FOYER.hw - 0.02, 2.36, 0.08, velvet, "");
    for (const f of [-1, 1]) {
      for (let row = 0; row < 4; row++) for (let i = 0; i < 3; i++) mesh.lathe(-s * (0.3 + i * 0.5), 0.35 + row * 0.55, f * 0.045, [[0, -0.03], [0.035, 0], [0, 0.03]], plain(mesh, TINT.ochre), 5);
      mesh.box(-s * (FOYER.hw - 0.18), 0.8, f * 0.08, 0.05, 0.7, 0.05, plain(mesh, TINT.gold), "");
      mesh.box((-s * FOYER.hw) / 2, 0.03, f * 0.05, FOYER.hw - 0.02, 0.2, 0.03, plain(mesh, TINT.ochre), "");
    }
    return thing(one, 1, 1);
  });
  const shut = since();
  const sheet = thing((() => {
    const one = yard(730);
    const { mesh } = one;
    const [w, h] = [SCREEN.hw, SCREEN.high];
    const wood = (k: number): Look => ({ color: scale(TINT.wood, k), skin: Skin.wood, map: LONG_STROKES, id: mesh.freshId() });
    // Sewn from lengths of cloth, laced into a frame of beams, with struts behind it. It looks towards +z.
    for (let i = 0; i < 8; i++) mesh.box(-w + 0.2 + ((i + 0.5) * (w * 2 - 0.4)) / 8, 0.25, -0.02, (w * 2 - 0.4) / 8 - 0.015, h - 0.4, 0.05, { color: scale(BONE, 0.82 + (i % 2) * 0.05), glow: 0.34, map: LONG_STROKES, id: mesh.freshId() }, "");
    for (const s of [-1, 1]) mesh.box(s * (w - 0.08), 0, 0, 0.2, h + 0.1, 0.2, wood(0.7), "");
    for (const y of [0, h - 0.15]) mesh.box(0, y, 0, w * 2, 0.22, 0.2, wood(0.75), "");
    for (const x of [-4.6, -1.5, 1.5, 4.6]) mesh.box(x, 0, -0.12, 0.13, h, 0.12, wood(0.55), "");
    return one;
  })(), 1, 1);
  /** What is thrown on it: the water tower from above, the same from farther up, the roof without it, two eyes, and nothing. */
  const film = ["near", "far", "gone", "eyes"].map((name, n) => thing((() => {
    const one = yard(740 + n);
    const { mesh } = one;
    const grey = (k: number, glow = 0.75): Look => ({ color: scale(hex("#d6dbe8"), k), glow, map: FINE_STROKES, id: mesh.freshId() });
    const [w, h] = [SCREEN.hw - 0.5, SCREEN.high - 0.75];
    const flat = (x: number, y: number, hw: number, hh: number, look: Look, z = 0): void => mesh.quad([x - hw, y - hh, z], [x + hw, y - hh, z], [x + hw, y + hh, z], [x - hw, y + hh, z], look, [0, 0, 1]);
    const disc = (x: number, y: number, rx: number, ry: number, look: Look, z: number): void => {
      for (let i = 0; i < 26; i++) {
        const [a, b] = [(i / 26) * Math.PI * 2, ((i + 1) / 26) * Math.PI * 2];
        mesh.tri([x, y, z], [x + Math.cos(a) * rx, y + Math.sin(a) * ry, z], [x + Math.cos(b) * rx, y + Math.sin(b) * ry, z], [0, 0, 1], [0, 0, 1], [0, 0, 1], look);
      }
    };
    const mid = h / 2 + 0.33;
    if (name === "eyes") {
      flat(0, mid, w, h / 2, grey(0.12, 0.4));
      for (const s of [-1, 1]) {
        disc(s * 2.6, mid + 0.25, 1.9, 1.15, grey(0.95, 1.1), 0.01);
        disc(s * 2.6 - 0.2, mid + 0.2, 0.85, 0.95, grey(0.35), 0.02);
        disc(s * 2.6 - 0.2, mid + 0.2, 0.42, 0.55, { ...grey(0.05), color: PAINTED.night }, 0.03);
        for (let i = 0; i < 5; i++) mesh.bar([s * 2.6 + (i - 2) * 0.62, mid + 1.25 - Math.abs(i - 2) * 0.16, 0.02], [s * 2.6 + (i - 2) * 0.78, mid + 1.75 - Math.abs(i - 2) * 0.2, 0.02], 0.05, grey(0.9), 3);
      }
      return one;
    }
    // From above: water, and a square of roof with its wall; the tower is a round lid on four feet and its long shadow.
    flat(0, mid, w, h / 2, grey(0.2, 0.45));
    for (let i = 0; i < 12; i++) flat(-w + 0.8 + chance(i, n) * (w * 2 - 1.6), mid - h / 2 + 0.2 + chance(i, n + 4) * (h - 0.4), 0.3 + chance(i, 7) * 0.4, 0.02, grey(0.42, 0.6), 0.005);
    const far = name === "far" ? 0.62 : 1;
    flat(0.2, mid, 2.15 * far, 2.15 * far, grey(0.95), 0.01);
    flat(0.2, mid, 1.95 * far, 1.95 * far, grey(0.62), 0.015);
    if (name !== "gone") {
      for (let i = 0; i < 6; i++) flat(0.2 + (0.5 + i * 0.22) * far, mid - (0.45 + i * 0.2) * far, 0.55 * far, 0.18 * far, grey(0.18), 0.02);
      disc(0.2, mid + 0.1, 0.95 * far, 0.95 * far, grey(0.12), 0.03);
      disc(0.14, mid + 0.16, 0.8 * far, 0.8 * far, grey(0.9, 1), 0.04);
      disc(0.02, mid + 0.26, 0.22 * far, 0.22 * far, grey(0.1), 0.05);
    } else {
      // Four prints of feet, and four more that lead out of the picture.
      for (const [x, y] of [[-0.5, 0.8], [0.9, 0.8], [0.9, -0.6], [-0.5, -0.6], [2.7, -0.2], [3.4, 1], [4.4, 0], [5.1, 1.3]] as const) disc(x, mid + y, 0.2, 0.2, grey(0.1), 0.03);
    }
    for (const x of [-w + 0.12, w - 0.12]) flat(x, mid, 0.05, h / 2, grey(1), 0.03);
    return one;
  })(), 1, 1));
  // Down the screen: the same cloth, nailed over its beams, which lie lengthwise now.
  const slideLong = Math.hypot(SLIDE.to.x - SLIDE.from.x, SLIDE.to.y - SLIDE.from.y, SLIDE.to.z - SLIDE.from.z);
  const slide = thing((() => {
    const one = yard(750);
    const { mesh } = one;
    const half = SLIDE.half;
    for (let i = 0; i < 13; i++) {
      const [a, b] = [(i / 13) * slideLong, ((i + 1) / 13) * slideLong - 0.02];
      const tone = scale(BONE, 0.72 + chance(i, 5) * 0.16);
      mesh.box(0, -0.06, (a + b) / 2, half * 2, 0.06, b - a, { color: tone, map: LONG_STROKES, id: mesh.freshId() }, "");
      for (const s of [-1, 1]) mesh.lathe(s * (half - 0.1), -0.005, a + 0.1, [[0.05, 0], [0.045, 0.02], [0, 0.025]], plain(mesh, TINT.ochre), 6);
    }
    // One of the painted eyes still lies on it.
    const eye = (r: number, k: number, y: number, color: Rgb): void => {
      for (let i = 0; i < 18; i++) {
        const [a, b] = [(i / 18) * Math.PI * 2, ((i + 1) / 18) * Math.PI * 2];
        mesh.tri([0.1, y, 5.6], [0.1 + Math.cos(b) * r, y, 5.6 + Math.sin(b) * r * k], [0.1 + Math.cos(a) * r, y, 5.6 + Math.sin(a) * r * k], [0, 1, 0], [0, 1, 0], [0, 1, 0], { color, map: FINE_STROKES });
      }
    };
    eye(1.15, 1.6, 0.006, scale(BONE, 0.95));
    eye(0.62, 1.2, 0.012, PAINTED.night);
    for (const x of [-half + 0.06, half - 0.06]) mesh.box(x, -0.26, slideLong / 2, 0.2, 0.24, slideLong + 0.1, { color: scale(TINT.wood, 0.72), skin: Skin.wood, map: LONG_STROKES, id: mesh.freshId() }, "");
    for (let i = 0; i <= 5; i++) mesh.box(0, -0.24, (i / 5) * (slideLong - 0.2) + 0.1, half * 2, 0.16, 0.16, { color: scale(TINT.wood, 0.55), skin: Skin.wood, map: LONG_STROKES, id: mesh.freshId() }, "");
    return one;
  })(), 1, 0.95);
  const down = since();
  const reel = thing((() => {
    const one = yard(760);
    const { mesh } = one;
    const tin = plain(mesh, scale(TINT.steel, 1.05));
    const dark = plain(mesh, hex("#20263c"));
    // Its axle lies along x, and it stands on its rim.
    const disc = (x: number): void => {
      const n = 20;
      const on = (i: number, r: number): Vec3 => [x, Math.cos((i / n) * Math.PI * 2) * r, Math.sin((i / n) * Math.PI * 2) * r];
      for (let i = 0; i < n; i++) {
        mesh.twoSided(on(i, 0.41), on(i, 0.5), on(i + 1, 0.5), on(i + 1, 0.41), tin);
        if (i % 4 < 2) mesh.twoSided(on(i, 0.1), on(i, 0.42), on(i + 1, 0.42), on(i + 1, 0.1), tin);
      }
    };
    for (const x of [-0.13, 0.13]) disc(x);
    const n = 16;
    const on = (i: number, x: number, r: number): Vec3 => [x, Math.cos((i / n) * Math.PI * 2) * r, Math.sin((i / n) * Math.PI * 2) * r];
    for (let i = 0; i < n; i++) for (const [r, look] of [[0.36, dark], [0.12, tin]] as const) mesh.twoSided(on(i, -0.13, r), on(i, 0.13, r), on(i + 1, 0.13, r), on(i + 1, -0.13, r), look);
    return one;
  })(), 8, 1);
  const showCinema = (scene: Scene, step: number): void => {
    const { w, clock } = scene;
    const own = ownOf(w);
    const { newsreel, matinee } = w.beats;
    const closed = !w.off.has("foyer");
    const k = Math.min(1, shut(closed, step) / (closed ? 0.4 : 0.9));
    const open = closed ? 1 - settles(k) : settles(k);
    for (const [i, s] of [1, -1].entries()) leaf[i]!.put(at(FOYER.x + s * FOYER.hw, CINEMA.y, FOYER.z, s * 1.45 * open));
    const stands = !w.off.has("screen");
    const t = down(!stands, step);
    const front: Vec3 = [SCREEN.x, CINEMA.y, SCREEN.z];
    if (stands || t < 1.3) {
      // It bows, and goes over the edge.
      const tip = stands ? 0 : -1.75 * Math.min(1, t / 0.8) ** 2;
      const sinks = stands ? 0 : 8 * Math.max(0, t - 0.75) ** 2;
      sheet.put(at(front[0], front[1] - sinks, front[2], 0, tip));
      if (stands && newsreel!.begun !== null) {
        const s = w.time - newsreel!.begun;
        const plays = matinee!.begun === null ? (s < 1.3 ? 0 : s < 2.7 ? 1 : 2) : w.time - matinee!.begun > 6.2 ? 3 : null;
        // Between two pictures the light goes out for a blink.
        const blinks = matinee!.begun === null && [1.3, 2.7].some((cut) => Math.abs(s - cut) < 0.07);
        const shakes = 0.02 * Math.sin(clock * 47) * (Math.sin(clock * 3.1) > 0.7 ? 1 : 0.2);
        if (plays !== null && !blinks) film[plays]!.put(at(front[0], front[1] + shakes, front[2] + 0.09));
        else if (matinee!.begun !== null) {
          // The arrow of the cock, thrown on it as large as a house.
          const cock = w.foes.find(({ who }) => who === "weathercock");
          const way = own.wind.way + (cock ? 0.05 * Math.sin(clock * 6) : 0);
          const [ux, uy] = [Math.sin(way) || 0, Math.cos(way) * 0.62];
          const [cx, cy, z] = [front[0] + 0.3 * Math.sin(clock * 0.7), front[1] + 3, front[2] + 0.1];
          const long = Math.hypot(ux, uy) || 1;
          const [dx, dy] = [ux / long, uy / long];
          const dark = hex("#1a2140");
          kit.quick.beam([cx - dx * 3.4, cy - dy * 1.9, z], [cx + dx * 3.2, cy + dy * 1.7, z], 0.22, dark);
          for (const s of [-1, 1]) {
            kit.quick.beam([cx + dx * 4, cy + dy * 2, z], [cx + dx * 2.9 - dy * s * 0.75, cy + dy * 1.3 + dx * s * 0.75, z], 0.24, dark);
            for (let i = 0; i < 3; i++) kit.quick.beam([cx - dx * (2.6 + i * 0.35), cy - dy * (1.4 + i * 0.2), z], [cx - dx * (3.2 + i * 0.35) - dy * s * 0.6, cy - dy * (1.8 + i * 0.2) + dx * s * 0.6, z], 0.13, dark);
          }
        }
      }
    }
    if (!w.off.has("slide")) {
      // The cloth unrolls as it falls, and comes to lie aslant to the loft.
      const falls = Math.min(1, t / 0.9);
      const after = Math.max(0, t - 0.9);
      const lies = Math.asin((SLIDE.from.y - SLIDE.to.y) / slideLong);
      const a = -1.25 + (lies + 1.25) * falls ** 2 - 0.06 * Math.abs(Math.sin(after * 8)) * Math.exp(-after * 4);
      slide.put(at(SLIDE.from.x, SLIDE.from.y, SLIDE.from.z, Math.atan2(SLIDE.to.x - SLIDE.from.x, SLIDE.to.z - SLIDE.from.z), a, 0, [1, 1, 0.45 + 0.55 * falls]));
    }
    const heading = Math.atan2(SLIDE.to.x - SLIDE.from.x, SLIDE.to.z - SLIDE.from.z);
    for (const zone of w.zones) if (zone.kind === "reel") {
      const run = Math.max(0, zone.t - zone.warn) * (REEL.speed / REEL.r);
      reel.put(at(zone.x, zone.y + REEL.r, zone.z, heading + 0.05 * Math.sin(clock * 9), run));
    }
    // The reels of the projector turn as long as it shows something.
    if (matinee!.done === null) for (const [i, dz] of [-0.28, 0.42].entries()) reel.put(at(PROJECTOR.x, CINEMA.y + 1.95, PROJECTOR.z + dz, 0, newsreel!.begun !== null ? -clock * 2.4 + i : i));
  };

  // ---------- The loft, as he comes back to it ----------

  const wall = still(kit, east);
  const wallGone = since();
  const bites = BITES.map(({ id, edges }, i) => {
    const one = yard(770 + i * 13);
    const { mesh } = one;
    const [w, d] = [edges.x1 - edges.x0, edges.z1 - edges.z0];
    roofFloor(mesh, { x0: 0, x1: w, z0: 0, z1: d, y: 0 }, 780 + i, scale(STONE.roof, 0.96));
    mesh.box(w / 2, -0.36, d / 2, w, 0.35, d, { color: TINT.concrete, skin: Skin.stone }, "t");
    mesh.box(w - 0.04, -0.2, d / 2, 0.16, 0.2, d, { color: STONE.coping, skin: Skin.stone }, "");
    // It is a cornice on struts; when it goes, they go with it.
    for (const z of [0.5, d - 0.5]) mesh.bar([w - 0.35, -0.34, z], [0.05, -2, z], 0.1, { color: scale(TINT.wood, 0.7), skin: Skin.wood, map: LONG_STROKES }, 5);
    brokenEdge(mesh, { x: [0.12, w - 0.12], z: [0.12, d - 0.12] }, -0.34, WALLS.brick, one.next, 0.6);
    return { id, edges, put: still(kit, mesh) };
  });
  const seam = (x: number, z0: number, z1: number, y: number, t: number, clock: number): void => {
    const steps = 9;
    for (let k = 0; k < steps; k++) {
      const wide = Math.min(1, (t - Math.abs(k - steps / 2) * 0.05) / 0.9);
      if (wide <= 0) continue;
      const on = (i: number, up: number): Vec3 => [x + (i % steps === 0 ? 0 : (chance(i, z0) - 0.5) * 0.4), y + up, z0 + ((z1 - z0) * i) / steps];
      kit.quick.beam(on(k, 0.02), on(k + 1, 0.02), 0.05 + 0.08 * wide, hex("#0b1030"));
      kit.quick.beam(on(k, 0.05), on(k + 1, 0.05), 0.02 + 0.035 * wide, hex("#ff4a22"), 1.1 + 0.4 * Math.sin(clock * 22 + k));
    }
  };
  const showRim = (scene: Scene, step: number): void => {
    const { w, clock } = scene;
    const gone = w.off.has("loft-east");
    const t = wallGone(gone, step);
    // The first gust of the other wind takes the wall and all that stood on it.
    const fell = gone ? 5 * t * t : 0;
    wall(gone && (t > 3 || LOFT.y - fell < SEA) ? null : [LOFT.x1 - 0.15 + (gone ? t * 2.2 : 0), LOFT.y - fell, (LOFT.z0 + LOFT.z1) / 2], gone ? -Math.min(1.4, t * 1.3) : 0, gone ? -Math.PI / 2 : 0);
    const { bites: broke } = ownOf(w).heights;
    for (const { id, edges, put } of bites) {
      const s = broke[id] ?? null;
      const falls = w.off.has(id) ? Math.max(0, (s ?? 99) - BITE.holds) : 0;
      const y = edges.y - 6 * falls * falls + (s !== null && !w.off.has(id) ? 0.02 * Math.sin(clock * 67) : 0);
      put(y < SEA ? null : [edges.x0 + falls * 0.8, y, edges.z0], 0, falls * 0.12);
      if (s !== null && !w.off.has(id)) seam(edges.x0, edges.z0, edges.z1, edges.y, s, clock);
    }
  };

  return {
    show(scene, step) {
      const { hero } = scene;
      const near = (z0: number, z1: number, x0 = -60, x1 = 60): boolean => hero.z > z0 && hero.z < z1 && hero.x > x0 && hero.x < x1;
      if (near(20, 125)) showMast(scene);
      if (near(50, 145, -40, 45)) showBulbs(scene);
      if (near(20, 145, -40, 50)) showCinema(scene, step);
      showRim(scene, step);
    },
    happen({ what, x, y, z }) {
      const here = { x, y, z };
      switch (what) {
        case "bulbs-out":
          kit.sound("fizzle", here, 1.1, 0.7);
          return true;
        case "bulbs-on":
          kit.sound("sight-in", here, 0.8, 1.6);
          return true;
        case "reel":
          kit.sound("stone", here, 0.7, 1.7);
          return true;
        default:
          return;
      }
    },
    forget() {
      for (const one of [shut, down, wallGone]) one.forget();
    },
  };
}
