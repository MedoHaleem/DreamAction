import * as THREE from "three";
import { DEG, TOWER, Y } from "../../../src/levels/places/stairwell-plan";
import { ESCAPEMENT, GALLERY, QUICK, SISTER, SPOKES, WREATH } from "../../../src/levels/places/stairwell-under-plan";
import { S } from "../../../src/levels/places/stairwell-way";
import { FINE_STROKES, hex, type Look, scale, Skin, type Vec3 } from "../../../src/ui/campaign/town/mesh";
import { candles, chain, disc, face, floorPlane, type Four, frameAt, hoop, mixTone, on, P, planeOf, type Site, solid, stone, stoneTone, throwLight, TONE, wallPlane } from "./stairwell-kit";
import { beam, bracket, type Maker, type Moving, railing } from "./stairwell-mason";
import { flight, paved, trail } from "./stairwell-ways";
import { pendulum } from "./stairwell-works";

/** Under the glass of the dial: a gallery round a wreath of gas flames, whose light the vanes of a wheel cut into bars, and the quick stair down. */

const HEAT = mixTone(TONE.step, TONE.red, 0.24);
const IRON: Look = { color: TONE.ironLit, map: FINE_STROKES };
const BRASS: Look = { color: TONE.brass, map: FINE_STROKES };
/** The vanes leave the middle free: there the little sister hangs. */
const VANE = { r0: 3.8, r1: 6.7 } as const;

/** Masonry below a way that keeps to the wall, as far down as `foot`. */
function skirt({ mesh, next }: Site, r: number, from: number, to: number, high: (k: number) => number, foot: number): void {
  const n = Math.round((Math.abs(to - from) * DEG * r) / 1.15);
  for (let i = 0; i < n; i++) {
    const [a, b] = [from + ((to - from) * i) / n, from + ((to - from) * (i + 1)) / n];
    const top = Math.min(high(i / n), high((i + 1) / n)) - 0.3;
    for (let y = foot, row = 0; y < top - 0.05; row++) {
      const y1 = Math.min(top, y + 0.62);
      const shift = (b - a) * (row % 2 ? 0 : -0.45);
      const four = (out: number): Four => [P(r + out, a + shift, y + 0.03), P(r + out, b + shift, y + 0.03), P(r + out, b + shift, y1 - 0.03), P(r + out, a + shift, y1 - 0.03)];
      stone(mesh, four(0.4), four(0.02), { color: stoneTone(next, mixTone(TONE.stone, TONE.warm, 0.2), 0.8), skin: Skin.stone }, { bevel: 0.05, skip: "0" });
      y = y1;
    }
  }
}

export function under(site: Site): void {
  const { mesh, next } = site;
  // The way: gallery, the stair to the gap, the landing beyond it, and the narrow flight along the wall.
  paved(site, { from: GALLERY.from, to: GALLERY.to, r0: GALLERY.r0, r1: TOWER.foot + 0.1, y: GALLERY.y, tone: HEAT, arms: 13 });
  railing(mesh, Array.from({ length: 34 }, (_, i) => P(GALLERY.r0 + 0.1, GALLERY.from + ((GALLERY.to - GALLERY.from) * i) / 33, GALLERY.y)), 1, 2.4);
  flight(site, { from: GALLERY.to, to: QUICK.gap[0], high: GALLERY.y, low: QUICK.brink, r0: 9, r1: 15.9, tone: HEAT, arms: 12 });
  paved(site, { from: QUICK.gap[1], to: QUICK.landing, r0: 9, r1: TOWER.foot + 0.1, y: QUICK.y, tone: HEAT, broken: [true, false], arms: 9 });
  flight(site, { from: QUICK.landing, to: QUICK.foot, high: QUICK.y, low: ESCAPEMENT.y, r0: QUICK.narrow.r0, r1: QUICK.narrow.r1, tone: HEAT, arms: 0, ragged: 0.1 });
  skirt(site, QUICK.narrow.r0, QUICK.landing, QUICK.foot, (k) => QUICK.y + (ESCAPEMENT.y - QUICK.y) * k, ESCAPEMENT.y);
  // The landing ends over that wall, and its own end is walled up as well.
  const end = frameAt(mesh, ...P((QUICK.narrow.r0 + TOWER.foot) / 2, QUICK.landing - 0.4, ESCAPEMENT.y), (QUICK.landing - 0.4) * DEG);
  for (let y = 0; y < 3.6; y += 0.6) end.box(0, y, 0, 0.3, 0.58, 3.1, { color: stoneTone(next, TONE.stone), skin: Skin.stone }, { bevel: 0.05, skip: "0" });
  // Behind the door on the left the gallery is walled up.
  const shut = frameAt(mesh, ...P((GALLERY.r0 + TOWER.foot) / 2, GALLERY.from + 0.5, GALLERY.y), (GALLERY.from + 0.5) * DEG);
  for (let y = 0, row = 0; y < 4; y += 0.66, row++) for (let z = -4 + (row % 2) * 0.6; z < 3.8; z += 1.3) shut.box(0, y, Math.max(-3.4, Math.min(3.3, z + 0.6)), 0.4, 0.64, 1.28, { color: stoneTone(next), skin: Skin.stone }, { bevel: 0.05, skip: "0" });
  trail(mesh, S.lantern - 1.4, S.sister - 0.5, null);
  trail(mesh, S.sister + 5, S.foot, null);
  ceiling(site);
  // Pipes run round the wall to the wreath, with a cock and a gauge here and there.
  for (const [y, r] of [[-29.6, 0.09], [-29.95, 0.055]] as const) for (let deg = GALLERY.from - 6; deg > -400; deg -= 6) mesh.bar(P(15.7, deg, y), P(15.7, deg - 6, y), r, { color: scale(TONE.brassDark, 1.1), map: FINE_STROKES }, 7);
  for (const deg of [-200, -244, -291, -337, -380]) {
    const plane = wallPlane(15.62, deg, -30.6);
    hoop(mesh, plane, 0.24, 0.32, -0.2, 0.08, BRASS, 16, { bevel: 0.02 });
    disc(mesh, plane, 0, 0.25, 0.02, { color: TONE.cream, glow: 0.4 }, 14);
    face(mesh, [on(plane, -0.02, 0, 0.04), on(plane, 0.02, 0, 0.04), on(plane, 0.13, 0.17, 0.04), on(plane, 0.1, 0.18, 0.04)], plane.n, { color: TONE.ink });
    mesh.bar(P(15.7, deg, -29.95), P(15.7, deg, -30.3), 0.05, BRASS, 6);
    hoop(mesh, floorPlane(P(15.5, deg + 3, -29.35), 0), 0.12, 0.17, 0, 0.04, { color: TONE.red, map: FINE_STROKES }, 12);
    mesh.bar(P(15.7, deg + 3, -29.6), P(15.5, deg + 3, -29.33), 0.035, IRON, 5);
  }
  // Barrels of lamp oil, a ladder and rags: somebody trims these flames.
  for (const [deg, r] of [[-176, 14.9], [-179.6, 15.2], [-311, 15], [-314.4, 15.2], [-393, 14.9], [-486, 14.9]] as const) barrel(site, P(r, deg, deg < -450 ? QUICK.y : GALLERY.y));
  const ladder = frameAt(mesh, ...P(15.1, -268, GALLERY.y), -268 * DEG);
  for (const s of [-0.24, 0.24]) ladder.bar([s, 0, -0.5], [s, 3.6, 0.55], 0.04, { color: TONE.woodLit, skin: Skin.wood }, 5);
  for (let k = 0.08; k < 1; k += 0.095) ladder.bar([-0.24, 3.6 * k, -0.5 + 1.05 * k], [0.24, 3.6 * k, -0.5 + 1.05 * k], 0.024, { color: TONE.wood, skin: Skin.wood }, 5);
  // Light: the flames themselves, a lantern by the door, and the way down.
  for (let i = 0; i < 6; i++) throwLight(site, P(9.5, i * 60, -29.4), "#ff9a4a", 1.7, 12, 7, true);
  throwLight(site, [0, -35, 0], "#ff6a2a", 1, 14, 6, true);
  bracket(site, wallPlane(15.95, -188, GALLERY.y), 0, 2.7, 0.9);
  bracket(site, wallPlane(15.95, -396, GALLERY.y), 0, 2.7, 1);
  bracket(site, wallPlane(15.95, -443, QUICK.brink), 0, 2.9, 1.1, 9);
  bracket(site, wallPlane(15.95, -478, QUICK.y), 0, 2.8, 1.1, 9);
  bracket(site, wallPlane(15.95, -524, -38.6), 0, 2.7, 0.9);
  bracket(site, wallPlane(15.95, -566, ESCAPEMENT.y), 0, 2.8, 1);
  candles(site, P(15.2, -352, GALLERY.y), 4);
}
function barrel({ mesh, next }: Site, [x, y, z]: Vec3): void {
  mesh.lathe(x, y, z, [[0.3, 0], [0.38, 0.28], [0.4, 0.5], [0.38, 0.72], [0.3, 1], [0.27, 0.96], [0, 0.96]], { color: scale(TONE.wood, 0.85 + next() * 0.4), map: 202 }, 14);
  for (const [r, h] of [[0.325, 0.08], [0.395, 0.34], [0.395, 0.62], [0.325, 0.88]] as const) mesh.lathe(x, y + h, z, [[r, 0], [r + 0.02, 0.01], [r + 0.02, 0.07], [r, 0.08]], { color: TONE.iron, map: FINE_STROKES }, 14);
}

/** What holds the glass up: a wheel of girders under it, and from this hangs the wreath. */
function ceiling(site: Site): void {
  const { mesh } = site;
  const top = Y.dial - 0.28;
  const iron: Look = { color: scale(TONE.iron, 0.9), map: FINE_STROKES };
  for (let i = 0; i < 12; i++) {
    const deg = i * 30 + 15;
    beam(mesh, P(TOWER.foot, deg, top), P(2.2, deg, top), 0.24, 0.5, iron, 0.03);
    // A foot of stone in the wall, and a strut of iron on it.
    const f = frameAt(mesh, ...P(TOWER.foot, deg, top - 2.3), (deg + 180) * DEG);
    f.box(0, 0, 0.35, 0.66, 0.5, 0.8, { color: stoneTone(site.next, TONE.step), skin: Skin.stone }, { bevel: 0.07 });
    mesh.bar(P(15.4, deg, top - 1.9), P(12.2, deg, top - 0.45), 0.09, iron, 6);
  }
  for (const r of [2.2, 6, 9.6, 13]) hoop(mesh, planeOf([0, top, 0], [1, 0, 0], [0, 0, 1]), r - 0.1, r + 0.1, 0, 0.4, { ...iron, color: r === 6 ? TONE.brassDark : scale(TONE.iron, 0.9) }, 48, { bevel: 0.03 });
  // The wreath: a pipe, its burners, and a dish under each flame.
  for (let i = 0; i < 48; i++) mesh.bar(P(WREATH.r, i * 7.5, WREATH.y), P(WREATH.r, (i + 1) * 7.5, WREATH.y), 0.11, BRASS, 8);
  for (let i = 0; i < 24; i++) {
    const [x, , z] = P(WREATH.r, i * 15, 0);
    mesh.lathe(x, WREATH.y + 0.06, z, [[0.1, 0], [0.06, 0.1], [0.2, 0.18], [0.22, 0.24], [0, 0.22]], { color: TONE.brassLit, map: FINE_STROKES }, 9);
    site.halos.push({ at: [x, WREATH.y + 0.6, z], size: 0.5, color: hex("#ff7a2c") });
  }
  for (let i = 0; i < 6; i++) chain(mesh, P(WREATH.r, i * 60 + 15, WREATH.y + 0.1), P(WREATH.r, i * 60 + 15, top - 0.4), 0.18, { color: TONE.ironLit });
  // From it a ring, in which the vanes run.
  hoop(mesh, floorPlane([0, SPOKES.y + 0.5, 0], 0), VANE.r0 - 0.25, VANE.r0 - 0.05, -0.12, 0.12, BRASS, 40, { bevel: 0.03 });
  for (let i = 0; i < 6; i++) mesh.bar(P(WREATH.r, i * 60, WREATH.y - 0.05), P(VANE.r0 - 0.15, i * 60, SPOKES.y + 0.6), 0.05, IRON, 5);
}

export function underMoves({ kit, thing }: Maker): Moving {
  const flames = thing(({ mesh, next }) => {
    for (let i = 0; i < 24; i++) {
      const [x, , z] = P(WREATH.r, i * 15, 0);
      const tall = 0.75 + next() * 0.5;
      mesh.lathe(x, 0, z, [[0.05, 0], [0.17, tall * 0.25], [0.12, tall * 0.55], [0, tall]], { color: hex("#ff7a1e"), glow: 2.3, map: FINE_STROKES }, 7);
      mesh.lathe(x, 0.02, z, [[0.04, 0], [0.1, tall * 0.2], [0, tall * 0.62]], { color: hex("#ffe08a"), glow: 3, map: FINE_STROKES }, 6);
    }
  });
  const vanes = thing(({ mesh, next }) => {
    const plane = floorPlane([0, 0, 0], 0);
    hoop(mesh, plane, VANE.r0 - 0.04, VANE.r0 + 0.2, -0.14, 0.14, BRASS, 40, { bevel: 0.03 });
    hoop(mesh, plane, VANE.r1 - 0.1, VANE.r1, -0.06, 0.06, IRON, 48);
    for (let i = 0; i < SPOKES.count; i++) for (let k = 0; k < 4; k++) {
      const [a, b] = [i * 60 - 12 + k * 6 + 0.25, i * 60 - 6 + k * 6 - 0.25];
      solid(mesh, [P(VANE.r0, a, -0.03), P(VANE.r1, a, -0.03), P(VANE.r1, b, -0.03), P(VANE.r0, b, -0.03)], [P(VANE.r0, a, 0.03), P(VANE.r1, a, 0.03), P(VANE.r1, b, 0.03), P(VANE.r0, b, 0.03)], { color: scale(hex("#4a251c"), 0.8 + next() * 0.4), glow: 0.4, map: FINE_STROKES });
    }
  });
  // One narrow strip of shadow, over the floor and up the wall; so many of them side by side make a bar.
  const EACH = 3;
  const strip = thing(({ mesh }) => {
    const h = EACH / 2 + 0.05;
    const dark: Look = { color: hex("#3b1c2b"), glow: 0.9, id: 71 };
    const cuts = [GALLERY.r0 + 0.15, 11, 13.4, 15.7];
    for (let i = 0; i < 3; i++) face(mesh, [P(cuts[i]!, -h, 0.035), P(cuts[i + 1]!, -h, 0.035), P(cuts[i + 1]!, h, 0.035), P(cuts[i]!, h, 0.035)], [0, 1, 0], dark);
  }, 60);
  const upright = thing(({ mesh }) => {
    const h = EACH / 2 + 0.05;
    face(mesh, [P(15.72, -h, 0.02), P(15.72, h, 0.02), P(15.72, h, 1.9), P(15.72, -h, 1.9)], [0, 0, -1], { color: hex("#352033"), glow: 0.9, id: 71 });
  }, 60);
  const blade = [kit.thing(pendulum(true, SISTER.long, 0.78), 1), kit.thing(pendulum(false, SISTER.long, 0.78), 1)] as const;
  const [m, n] = [new THREE.Matrix4(), new THREE.Matrix4()];
  const { quick } = kit;
  return {
    things: [flames, vanes, strip, upright, ...blade], from: S.hand + 8, to: S.dial + 4,
    show({ clock }, tower) {
      const { spokes, out, hurried } = tower.under;
      flames.put(m.makeScale(1, 0.9 + 0.12 * Math.sin(clock * 11) + 0.08 * Math.sin(clock * 17.3), 1).setPosition(0, WREATH.y + 0.26, 0));
      vanes.put(m.makeRotationY(spokes * DEG).setPosition(0, SPOKES.y + 0.5, 0));
      for (let i = 0; i < SPOKES.count; i++) for (let k = 0; k < SPOKES.wide / EACH; k++) {
        const deg = spokes + i * 60 - SPOKES.wide / 2 + (k + 0.5) * EACH;
        const on = -((((-deg + GALLERY.from) % 360) + 360) % 360) + GALLERY.from;
        if (on <= GALLERY.to + EACH / 2 || on >= GALLERY.from - EACH / 2) continue;
        strip.put(m.makeRotationY(deg * DEG).setPosition(0, GALLERY.y, 0));
        // There is no wall where the door is.
        if (Math.abs(on + 180) > 8) upright.put(m);
      }
      // Away from the gap it swings less far: there hang the anchor and the vanes.
      const seen = out > 0 ? out : -4.6 * (1 - Math.exp(out / 4.6));
      blade[out > 0 ? 0 : 1].put(m.makeRotationY(SISTER.deg * DEG).multiply(n.makeRotationX(-Math.asin(seen / SISTER.long))).setPosition(0, SISTER.pivot, 0));
      // Whoever hurries it: sand runs down along it.
      if (hurried) for (let i = 0; i < 9; i++) {
        const k = (clock * 1.6 + i / 9) % 1;
        const far = SISTER.long * k;
        const a = Math.asin(seen / SISTER.long);
        const [r, y] = [Math.sin(a) * far, SISTER.pivot - Math.cos(a) * far];
        quick.box(P(r, SISTER.deg, y), [0.1, 0.3, 0.1], hex("#ffd75e"), 1.6);
      }
    },
  };
}
