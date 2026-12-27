import * as THREE from "three";
import { CHIME_ROOM as ROOM, TUBE, TUBES, TUNE } from "../../../src/levels/places/stairwell-behind-plan";
import { at, Y } from "../../../src/levels/places/stairwell-plan";
import { S } from "../../../src/levels/places/stairwell-way";
import { FINE_STROKES, hex, type Look, scale, Skin, type Vec3 } from "../../../src/ui/campaign/town/mesh";
import { candles, cog, disc, floorPlane, frameAt, hoop, mixTone, planeOf, type Site, TONE, throwLight } from "./stairwell-kit";
import { around, beam, boards, bracket, flags, flanks, lane, type Maker, type Moving, onChain, sideOf } from "./stairwell-mason";
import { trail } from "./stairwell-ways";

/** The chime room: eight tubes on two girders, their hammers, and over the far wall the drum whose pins know the tune. */

const TOP = ROOM.y + ROOM.high;
/** The girder from which the tubes of a row hang, and the drum. */
const GIRDER = ROOM.y + 8.1;
const DRUM = { x: ROOM.x, y: ROOM.y + 6.3, z: ROOM.z + ROOM.hd - 1.3, r: 0.95, long: 8.6 } as const;
const WALL = mixTone(TONE.stone, TONE.plum, 0.16);

export function chimes(site: Site): void {
  const { mesh, next } = site;
  // Out of the shaft, through its wall.
  const [a, b] = [at(14.7, 60, Y.gears), at(22, 60, Y.gears)];
  lane(site, a, b, 1.6, "stone");
  flanks(site, at(16.9, 60, Y.gears), at(20.4, 60, Y.gears), 1.6, 3.3, { tone: WALL });
  // The room.
  const { x, z, hw, hd, y } = ROOM;
  const door = { hw: 1.7, high: 2.05, arch: 0.9, y: 0, kind: "way", through: 0.7 } as const;
  const window = { hw: 0.72, high: 2.6, arch: 1.3, y: 3.6, kind: "window" } as const;
  around(site, ROOM, [
    { ...door, side: "e", at: 11.2 }, { ...door, side: "w", at: 14 }, { ...window, side: "n", at: 20.7 }, { ...window, side: "n", at: 33.3 }, { ...window, side: "w", at: 8.6, y: 4.4, high: 1.9 },
    { side: "s", at: 21.4, hw: 0.45, high: 0.8, arch: 0.5, y: 1.35, kind: "niche" }, { side: "s", at: 32.6, hw: 0.45, high: 0.8, arch: 0.5, y: 1.35, kind: "niche" },
  ], { tone: WALL }, scale(TONE.stone, 0.72));
  flags(site, x - hw, x + hw, z - hd, z + hd, y, { tone: mixTone(TONE.step, TONE.plum, 0.12) });
  trail(mesh, S.balcony + 0.5, S.chimes, null);
  trail(mesh, S.chimes, S.foundry, null);
  // Its roof: boards on beams, and rafters that lean on the walls.
  boards(site, x - hw, x + hw, z - hd, z + hd, TOP, "x", { down: true, tone: TONE.woodDark, wide: 0.55 });
  for (let i = 0; i < 5; i++) beam(mesh, [x - hw + 1.6 + i * 3.2, TOP, z - hd], [x - hw + 1.6 + i * 3.2, TOP, z + hd], 0.36, 0.42, { color: scale(TONE.wood, 0.75 + next() * 0.3), skin: Skin.wood });
  const roof: Look = { color: hex("#3b3f63"), skin: Skin.stone };
  const f = frameAt(mesh, x, TOP + 0.1, z, 0);
  for (const s of [-1, 1]) f.sheet([[-hw - 1, 0, s * (hd + 1)], [hw + 1, 0, s * (hd + 1)], [hw + 1, 3.4, 0], [-hw - 1, 3.4, 0]], [0, 1, s], roof);
  // Two girders of iron and brass, on brackets, with a collar for every tube.
  const iron: Look = { color: scale(TONE.iron, 1.15), map: FINE_STROKES };
  for (const row of [16.9, 9.1]) {
    for (const [dy, h, w] of [[0, 0.12, 0.42], [-0.12, 0.36, 0.12], [-0.48, 0.12, 0.42]] as const) beam(mesh, [x - hw, GIRDER + dy, row], [x + hw, GIRDER + dy, row], w, h, iron, 0.02);
    for (const s of [-1, 1]) mesh.bar([x + s * hw, GIRDER - 1.8, row], [x + s * (hw - 1.6), GIRDER - 0.5, row], 0.09, { color: TONE.brassDark });
    for (let u = -hw + 0.8; u < hw; u += 0.8) for (const s of [-1, 1]) mesh.box(x + u, GIRDER - 0.35, row + s * 0.07, 0.1, 0.1, 0.05, { color: TONE.brass, map: FINE_STROKES });
  }
  for (const [i, tube] of TUBES.entries()) {
    mesh.lathe(tube.x, GIRDER - 0.95, tube.z, [[0, 0], [0.34, 0.02], [0.4, 0.12], [0.3, 0.2], [0.14, 0.34], [0.1, 0.5]], { color: TONE.brass, map: FINE_STROKES }, 14);
    // Where its sound begins: a plate in the floor, worn bright, with a mark for its place in the tune.
    const plate = floorPlane([tube.x, tube.y, tube.z], tube.z > z ? Math.PI : 0);
    disc(mesh, plate, 0, 0.62, 0.018, { color: scale(TONE.brassDark, 1.1), map: FINE_STROKES }, 20);
    hoop(mesh, plate, 0.6, 0.74, -0.02, 0.03, { color: TONE.brass, map: FINE_STROKES }, 20, { bevel: 0.012 });
    const n = TUNE.indexOf(i as never) + 1;
    for (let k = 0; k < n; k++) disc(mesh, plate, 0, 0.045, 0.024, { color: TONE.ink }, 6, 0, Math.PI * 2, (k - (n - 1) / 2) * 0.12, 0);
    for (let k = 0; k < 24; k += 2) disc(mesh, plate, TUBE.far - 0.03, TUBE.far + 0.03, 0.016, { color: scale(TONE.brassDark, 0.8), map: FINE_STROKES }, 1, (k / 24) * Math.PI * 2, ((k + 0.9) / 24) * Math.PI * 2);
  }
  // The bearings of the drum, the wheels that drive it, and a wire from it to every hammer.
  for (const s of [-1, 1]) {
    const px = DRUM.x + s * (DRUM.long / 2 + 0.3);
    beam(mesh, [px, DRUM.y + 0.3, z + hd], [px, DRUM.y + 0.3, DRUM.z - 0.4], 0.3, 0.6, iron);
    mesh.bar([px, DRUM.y - 1.7, z + hd], [px, DRUM.y - 0.3, DRUM.z - 0.2], 0.08, { color: TONE.brassDark });
  }
  for (const [i, tube] of TUBES.entries()) mesh.bar([DRUM.x - 3.6 + i * 1.03, DRUM.y + 0.9, DRUM.z - 0.7], [tube.x + 0.1, GIRDER + 0.15, tube.z + (tube.z > z ? 0.3 : 0.5)], 0.014, { color: TONE.brassLit }, 3);
  cog(mesh, planeOf([DRUM.x + 5.6, DRUM.y - 0.6, z + hd - 0.35], [1, 0, 0], [0, 1, 0]), { teeth: 26, r: 1.25, tall: 0.18, rim: 0.95, thick: 0.14, spokes: 5, hub: 0.25, tone: TONE.brassDark });
  // Against the south wall: tubes that never were in tune, a tuner's shelf with forks, and his stool.
  const south = sideOf(ROOM, "s").plane;
  for (let i = 0; i < 6; i++) {
    const [px, high] = [24.6 + i * 0.42, 2.3 + ((i * 5) % 4) * 0.55];
    mesh.bar([px, y, z - hd + 0.42], [px + 0.12, y + high, z - hd + 0.06], 0.1, { color: scale(i % 3 ? TONE.brass : TONE.rust, 0.8 + next() * 0.4) }, 9);
  }
  const shelf = frameAt(mesh, 29.4, y, z - hd, 0);
  for (const h of [1.05, 1.65, 2.25]) shelf.box(0, h, 0.2, 2.5, 0.07, 0.36, { color: TONE.woodLit, skin: Skin.wood }, { bevel: 0.015 });
  for (const s of [-1, 1]) shelf.box(s * 1.24, 0.6, 0.2, 0.08, 2, 0.36, { color: TONE.woodDark, skin: Skin.wood });
  for (let i = 0; i < 9; i++) {
    const [u, h, tall] = [-1.05 + i * 0.26, i % 2 ? 1.12 : 1.72, 0.3 + (i % 4) * 0.05];
    shelf.box(u, h, 0.2, 0.03, 0.12, 0.03, { color: TONE.edge, map: FINE_STROKES });
    for (const s of [-1, 1]) shelf.box(u + s * 0.045, h + 0.12, 0.2, 0.025, tall, 0.03, { color: TONE.edge, map: FINE_STROKES });
  }
  for (const [u, h, w, tone] of [[-0.8, 2.32, 0.5, "#6b4a4c"], [-0.2, 2.32, 0.36, "#3f6a78"], [0.6, 2.32, 0.66, "#7a5a3a"]] as const) for (let k = 0; k < 3; k++) shelf.box(u + k * 0.02, h + k * 0.075, 0.2, w, 0.07, 0.27, { color: scale(hex(tone), 0.8 + next() * 0.5) });
  // Light: by the doors, over the middle, and a candle in the corner where nobody looks.
  bracket(site, sideOf(ROOM, "e").plane, sideOf(ROOM, "e").at(8.4), 2.7);
  bracket(site, sideOf(ROOM, "w").plane, sideOf(ROOM, "w").at(16.7), 2.7, 1.1, 9.5);
  bracket(site, sideOf(ROOM, "w").plane, sideOf(ROOM, "w").at(11.4), 2.7, 1, 9.5);
  onChain(site, [27, y + 4.4, 13], TOP - 0.4, 0.7, 0.95, 10);
  for (const [cx, cz] of [[34.4, 6.7], [19.6, 19.3], [26.2, 6.5]] as const) candles(site, [cx, y, cz], 3, 0.55, 6);
  for (const cx of [21.4, 32.6]) candles(site, [cx, y + 1.37, z - hd - 0.22], 2, 0.5, 5.5);
  throwLight(site, [27, y + 5, 17.4], "#8fa9ee", 0.55, 7, 4);
  void south;
  // On to the foundry: down a covered way.
  const [c, d] = [{ x: 35, y: -12, z: 14 }, { x: 42, y: -14, z: 14 }];
  lane(site, c, d, 1.8, "stone", { tone: mixTone(TONE.step, TONE.warm, 0.3) });
  flanks(site, { ...c, x: 35.6 }, { ...d, x: 41.4 }, 1.8, 3.3, { tone: mixTone(TONE.stone, TONE.warm, 0.3) });
  throwLight(site, [38.5, -10.6, 14], "#ff9a50", 0.6, 6, 4);
}

const HOT = hex("#ffb648");
export function chimesMoves({ kit, thing }: Maker): Moving {
  const long = GIRDER - 0.8 - (ROOM.y + TUBE.low);
  /** It hangs from 0 down: a tube of brass with rings, cut slantwise at its end. */
  const tube = (hot: boolean) => ({ mesh }: Site): void => {
    const look: Look = hot ? { color: hex("#ffcf70"), glow: 0.95 } : { color: scale(TONE.brass, 1.12) };
    mesh.lathe(0, -long, 0, [[TUBE.r * 0.7, 0.02], [TUBE.r, 0], [TUBE.r, long * 0.5], [TUBE.r, long - 0.1], [TUBE.r * 0.6, long]], { ...look, map: 202 }, 14);
    mesh.lathe(0, -long, 0, [[0, 0.05], [TUBE.r * 0.7, 0.05]], { color: TONE.ink }, 12);
    for (const k of [0.06, 0.5, 0.92]) mesh.lathe(0, -long + long * k, 0, [[TUBE.r, 0], [TUBE.r + 0.05, 0.03], [TUBE.r + 0.05, 0.1], [TUBE.r, 0.13]], { color: hot ? HOT : TONE.brassLit, glow: hot ? 1.3 : 0, map: FINE_STROKES }, 14);
  };
  const [cold, hot] = [thing(tube(false), 8), thing(tube(true), 8)];
  const hammer = thing(({ mesh }) => {
    const f = frameAt(mesh, 0, 0, 0, 0);
    f.box(0, -0.9, 0, 0.07, 0.95, 0.07, { color: TONE.wood, skin: Skin.wood });
    mesh.bar([0, -0.9, -0.28], [0, -0.9, 0.2], 0.13, { color: TONE.woodDark }, 9);
    mesh.bar([0, -0.9, -0.34], [0, -0.9, -0.28], 0.11, { color: TONE.red }, 9);
  }, 8);
  const drum = thing(({ mesh, next }) => {
    const [half, r] = [DRUM.long / 2, DRUM.r];
    mesh.bar([-half - 0.6, 0, 0], [half + 0.6, 0, 0], 0.12, { color: TONE.ironLit }, 8);
    const n = 20;
    for (let i = 0; i < n; i++) {
      const [p, q] = [(i / n) * Math.PI * 2, ((i + 1) / n) * Math.PI * 2];
      const at = (t: number, px: number): Vec3 => [px, Math.cos(t) * r, Math.sin(t) * r];
      const m = (p + q) / 2;
      mesh.quad(at(p, -half), at(p, half), at(q, half), at(q, -half), { color: scale(TONE.wood, 0.8 + next() * 0.45), skin: Skin.wood }, [0, Math.cos(m), Math.sin(m)]);
      for (const s of [-1, 1]) mesh.twoSided([s * half, 0, 0], at(p, s * half), at(q, s * half), [s * half, 0, 0], { color: TONE.woodDark, skin: Skin.wood });
      for (let k = 0; k < 8; k++) if ((i * 3 + k * 7) % 5 < 2) mesh.bar(at(m, -3.6 + k * 1.03), [-3.6 + k * 1.03, Math.cos(m) * (r + 0.14), Math.sin(m) * (r + 0.14)], 0.045, { color: TONE.brassLit }, 5);
    }
    for (const k of [-0.97, -0.33, 0.33, 0.97]) for (let i = 0; i < n; i++) mesh.bar([k * half, Math.cos((i / n) * 6.2832) * (r + 0.03), Math.sin((i / n) * 6.2832) * (r + 0.03)], [k * half, Math.cos(((i + 1) / n) * 6.2832) * (r + 0.03), Math.sin(((i + 1) / n) * 6.2832) * (r + 0.03)], 0.05, { color: TONE.brass }, 4);
  });
  const m = new THREE.Matrix4();
  const e = new THREE.Euler();
  return {
    things: [cold, hot, hammer, drum], from: S.balcony - 4, to: S.foundry + 6,
    show(_, tower) {
      const { works, t } = tower;
      const soon = TUNE[works.next]!;
      const beat = t - Math.floor(t);
      for (const [i, { x, z }] of TUBES.entries()) {
        const since = works.rung[i]!;
        const out = z > ROOM.z ? 1 : -1;
        // Struck from behind it swings into the room, and dies away.
        const swing = since < 5 ? -out * 0.1 * Math.sin(since * 5.2) * Math.exp(-since * 0.75) : 0;
        const [glows, shiver] = [i === soon || since < 0.4, since < 0.5 ? Math.sin(since * 90) * 0.012 * (1 - since * 2) : 0];
        (glows ? hot : cold).put(m.makeRotationFromEuler(e.set(swing, 0, shiver)).setPosition(x + shiver, GIRDER - 0.8, z));
        const lifts = i === soon ? 0.75 * Math.min(1, beat * 1.4) : since < 0.12 ? -0.1 : 0.12;
        hammer.put(m.makeRotationFromEuler(e.set(lifts, out > 0 ? 0 : Math.PI, 0)).setPosition(x, GIRDER - 0.5, z + out * 0.62));
        // Where somebody hangs beside it, its heart can be shot.
        const heart = works.hearts[i];
        if (heart) kit.quick.hoop([x, heart.y, z], 0.36, 0.16, hex("#ffb02e"), 1.9 + 0.4 * Math.sin(t * 9), 10);
      }
      drum.put(m.makeRotationX((Math.floor(t) + Math.min(1, beat / 0.2)) * (Math.PI / 4)).setPosition(DRUM.x, DRUM.y, DRUM.z));
    },
  };
}
