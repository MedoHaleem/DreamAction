import * as THREE from "three";
import { DEEP, DEG, DOORWAYS, TOWER, Y } from "../../../src/levels/places/stairwell-plan";
import { CLAWS, ESCAPEMENT, LIFT, PIN, PINS, QUICK } from "../../../src/levels/places/stairwell-under-plan";
import { isUp } from "../../../src/levels/places/stairwell-under-rules";
import { S } from "../../../src/levels/places/stairwell-way";
import { lantern } from "../../../src/ui/campaign/town/buildings";
import { FINE_STROKES, hex, type Look, scale, Skin, type Vec3 } from "../../../src/ui/campaign/town/mesh";
import { chain, cog, disc, face, floorPlane, type Four, frameAt, hoop, mixTone, on, P, planeOf, type Site, solid, stone, stoneTone, throwLight, TONE, wallPlane, WARM, wedge } from "./stairwell-kit";
import { beam, bracket, type Maker, type Moving } from "./stairwell-mason";
import { inlay, paved } from "./stairwell-ways";

/** At the bottom of everything: the wheel that makes the beat, the anchor whose claws hold and let it go, three pins, and the last lift. */

const { y, r0, r1 } = ESCAPEMENT;
/** The anchor hangs from a girder out of the wall, in one plane with its claws. */
const ANCHOR = { deg: 20, r: 4.9, y: y + 5.4, rocks: 0.16 } as const;
const IRON: Look = { color: TONE.ironLit, map: FINE_STROKES };
const STEEL: Look = { color: hex("#8b95b4"), map: FINE_STROKES };
const AMBER = hex("#ffb02e");

export function escapement(site: Site): void {
  const { mesh, next } = site;
  const tone = mixTone(TONE.step, TONE.red, 0.2);
  paved(site, { from: QUICK.foot, to: QUICK.landing - 360, r0: r1 + 0.22, r1: TOWER.foot + 0.1, y, bands: 2, arms: 0, tone });
  inlay(mesh, 13.6, QUICK.foot - 1, QUICK.landing - 351, y + 0.014);
  // A kerb of iron around the wheel, bolted down.
  hoop(mesh, floorPlane([0, y - 0.3, 0], 0), r1 + 0.04, r1 + 0.26, 0, 0.32, { color: scale(TONE.iron, 1.1), map: FINE_STROKES }, 60, { bevel: 0.03 });
  for (let i = 0; i < 40; i++) mesh.lathe(...P(r1 + 0.42, i * 9, y), [[0.07, 0], [0.06, 0.05], [0, 0.06]], IRON, 6);
  // The pit in which it runs, glowing from below, with a post in its middle and cross-beams that carry the axle.
  const pit = DEEP.low;
  disc(mesh, floorPlane([0, pit, 0], 0), 0, 16.4, 0, { color: hex("#3a1410"), skin: Skin.stone, glow: 0.25 }, 48);
  for (let i = 0; i < 26; i++) {
    const [a, r] = [next() * 360, next() * 6];
    disc(mesh, floorPlane(P(r, a, pit + 0.02), 0), 0, 0.2 + next() * 0.5, 0, { color: hex("#ff6a22"), glow: 0.8 + next() }, 7);
  }
  mesh.lathe(0, pit, 0, [[1.5, 0], [1.3, 0.3], [0.8, 0.5], [0.7, 0.9]], { color: TONE.brassDark, map: FINE_STROKES }, 20);
  throwLight(site, [0, y + 0.6, 0], "#ff7a30", 2, 15, 7, true);
  // The girder of the anchor, out of the wall and held by two chains.
  const a = P(TOWER.foot, ANCHOR.deg, ANCHOR.y + 0.42);
  const b = P(ANCHOR.r - 0.9, ANCHOR.deg, ANCHOR.y + 0.42);
  for (const dy of [0, 0.62]) beam(mesh, [a[0], a[1] + dy, a[2]], [b[0], b[1] + dy, b[2]], 0.34, 0.14, { color: scale(TONE.iron, 1.15), map: FINE_STROKES }, 0.03);
  for (let i = 0; i < 9; i++) mesh.bar(P(15.4 - i * 1.2, ANCHOR.deg, ANCHOR.y + 0.42 + (i % 2 ? 0.55 : 0)), P(14.2 - i * 1.2, ANCHOR.deg, ANCHOR.y + 0.42 + (i % 2 ? 0 : 0.55)), 0.05, IRON, 5);
  const f = frameAt(mesh, ...P(TOWER.foot, ANCHOR.deg, ANCHOR.y - 0.5), (ANCHOR.deg + 180) * DEG);
  f.box(0, 0, 0.3, 1.3, 0.6, 0.8, { color: stoneTone(next, TONE.step), skin: Skin.stone }, { bevel: 0.07 });
  pinMounts(site);
  shaft(site);
  // Tools for whoever kept it going once: a rack of spare claws, an oil can, and his chair.
  const rack = frameAt(mesh, ...P(15.3, -604, y), (-604 + 180) * DEG);
  for (const s of [-1, 1]) rack.box(s * 1, 0, 0, 0.12, 2, 0.3, { color: TONE.woodDark, skin: Skin.wood }, { bevel: 0.02 });
  for (const h of [0.6, 1.5]) rack.box(0, h, 0, 2, 0.1, 0.24, { color: TONE.wood, skin: Skin.wood }, { bevel: 0.02 });
  for (let i = 0; i < 4; i++) cog(mesh, planeOf(rack.at(-0.7 + i * 0.46, 1.32, 0.16), rack.way(1, 0, 0), [0, 1, 0]), { teeth: 12, r: 0.2 + (i % 2) * 0.05, tall: 0.05, rim: 0.12, thick: 0.05, spokes: 4, hub: 0.05, tone: i % 2 ? TONE.brass : TONE.rust });
  const chair = frameAt(mesh, ...P(14.9, -622, y), (-622 + 160) * DEG);
  for (const [cx, cz] of [[-0.2, -0.2], [0.2, -0.2], [-0.2, 0.2], [0.2, 0.2]] as const) chair.box(cx, 0, cz, 0.06, 0.48, 0.06, { color: TONE.wood, skin: Skin.wood });
  chair.box(0, 0.48, 0, 0.5, 0.06, 0.5, { color: TONE.woodLit, skin: Skin.wood }, { bevel: 0.015 });
  for (const s of [-0.2, 0.2]) chair.box(s, 0.5, -0.22, 0.06, 0.62, 0.06, { color: TONE.wood, skin: Skin.wood });
  chair.box(0, 0.86, -0.22, 0.46, 0.2, 0.04, { color: TONE.woodLit, skin: Skin.wood });
  for (const deg of [-600, -634, -664, -686, -728, -758, -816]) bracket(site, wallPlane(15.95, deg, y), 0, 2.75, 0.85, 8);
  bracket(site, wallPlane(15.95, -848, y), 0, 2.75, 1.2, 9);
}

/** The three pins: a chain from each goes up along the wall to the weight that they hold. */
function pinMounts({ mesh }: Site): void {
  for (const { deg, y: py } of PINS) {
    const plane = wallPlane(15.95, deg, py);
    hoop(mesh, plane, 0.46, 0.78, -0.3, 0.3, { color: TONE.brassDark, map: FINE_STROKES }, 20, { bevel: 0.06 });
    for (let k = 0; k < 8; k++) disc(mesh, plane, 0, 0.05, 0.31, { color: TONE.brassLit, map: FINE_STROKES }, 6, 0, Math.PI * 2, Math.sin(k * 0.785) * 0.62, Math.cos(k * 0.785) * 0.62);
    solid(mesh, [on(plane, -0.3, 0.6, 0), on(plane, 0.3, 0.6, 0), on(plane, 0.3, 0.6, 0.4), on(plane, -0.3, 0.6, 0.4)], [on(plane, -0.14, 1.15, 0), on(plane, 0.14, 1.15, 0), on(plane, 0.14, 1.15, 0.3), on(plane, -0.14, 1.15, 0.3)], { color: scale(TONE.iron, 1.1), map: FINE_STROKES });
    chain(mesh, on(plane, 0, 1.1, 0.2), on(plane, 0, 4.1, 0.2), 0.17, { color: TONE.ironLit });
  }
}

/** The cage of the lift, outside the wall, from a foot of stone up to its pulley. */
function shaft(site: Site): void {
  const { mesh, next } = site;
  const { x, z, hw, hd } = LIFT;
  const turn = DOORWAYS.lift.deg * DEG;
  const f = frameAt(mesh, x, 0, z, turn);
  const top = Y.dial + 3.2;
  for (let h = -46; h < y - 1.4; h += 0.8) f.box(0, h, 0.3, hw * 2 + 1.1, 0.78, hd * 2 + 1.4, { color: stoneTone(next), skin: Skin.stone }, { bevel: 0.06 });
  const iron: Look = { color: scale(TONE.iron, 1.25), map: FINE_STROKES };
  const [w, d] = [hw + 0.08, hd + 0.08];
  for (const [px, pz] of [[-w, -d], [w, -d], [w, d], [-w, d]] as const) f.box(px, y - 0.7, pz, 0.16, top - y + 0.7, 0.16, iron);
  const step = 2.4;
  for (let h = y + 0.1; h < top; h += step) {
    const up = Math.min(step, top - h);
    // Three sides are closed with crosses; the fourth looks at the wall.
    for (const [p, q] of [[[-w, -d], [-w, d]], [[-w, d], [w, d]], [[w, d], [w, -d]]] as const) {
      f.bar([p[0], h, p[1]], [q[0], h, q[1]], 0.055, iron, 5);
      f.bar([p[0], h, p[1]], [q[0], h + up, q[1]], 0.028, IRON, 4);
      f.bar([q[0], h, q[1]], [p[0], h + up, p[1]], 0.028, IRON, 4);
    }
    f.bar([-w, h, -d], [w, h, -d], 0.05, iron, 5);
  }
  for (const pz of [-d, 0, d]) f.box(0, top - 0.1, pz, w * 2 + 0.2, 0.2, 0.2, iron, { bevel: 0.03 });
  for (const px of [-w, w]) f.box(px, top - 0.1, 0, 0.2, 0.2, d * 2, iron, { bevel: 0.03 });
  hoop(mesh, planeOf(f.at(0, top + 0.05, 0), f.way(0, 0, 1), [0, 1, 0]), 0.1, 0.4, -0.1, 0.1, { color: TONE.brass, map: FINE_STROKES }, 18, { bevel: 0.03 });
  // Sills through the wall, below and above.
  for (const h of [y, Y.dial]) {
    for (let i = 0; i < 4; i++) f.box(0, h - 0.24, -hd - 2.95 + i * 0.82, hw * 2 - 0.1, 0.24, 0.8, { color: stoneTone(next, TONE.step, 0.6), skin: Skin.stone }, { bevel: 0.03, skip: "0" });
  }
  // The outer face of its two doors.
  for (const h of [y, Y.dial]) for (const s of [-1, 1]) for (let k = 0; k < 4; k++) f.box(s * 1.72, h + k * 0.7, -hd - 0.35, 0.42, 0.68, 0.5, { color: stoneTone(next, TONE.step), skin: Skin.stone }, { bevel: 0.05 });
  for (const h of [y + 3.1, y + 9, y + 15, Y.dial + 2.8]) {
    const [lx, ly, lz] = f.at(w - 0.3, h, d - 0.3);
    lantern(mesh, lx, ly, lz, 0.45, 2.1);
    site.halos.push({ at: [lx, ly - 0.25, lz], size: 0.36, color: hex("#ff9a3c") });
    throwLight(site, [lx, ly - 0.3, lz], WARM, 0.9, 7, 6, true);
  }
}

export function escapementMoves({ kit, thing }: Maker): Moving {
  const wheel = thing((site) => {
    const { mesh, next } = site;
    // Thirty sectors, each in three plates; on every second one a tooth stands up at the brim.
    const each = 360 / ESCAPEMENT.teeth;
    for (let i = 0; i < ESCAPEMENT.teeth; i++) for (const [p, q, tone] of [[r0, 8.3, TONE.brassDark], [8.3, 10.1, TONE.brass], [10.1, r1 - 0.5, mixTone(TONE.brass, TONE.brassDark, 0.45)]] as const) {
      wedge(mesh, p + 0.02, q - 0.02, i * each + 0.12, (i + 1) * each - 0.12, 0, 0, 0.32, { color: scale(mixTone(tone, hex("#d07a18"), 0.35), 0.85 + next() * 0.35), glow: 0.22, map: FINE_STROKES }, { bevel: 0.035, edge: 1.5 });
    }
    for (let i = 0; i < ESCAPEMENT.teeth; i++) {
      const [a, b] = [i * each, (i + 0.82) * each];
      // Bent forward, the way a tooth of an escapement is.
      const low: Four = [P(r1 - 0.5, a + 0.5, -0.32), P(r1 - 0.5, b, -0.32), P(r1 - 0.02, a + 4, -0.32), P(r1 - 0.02, a + 2, -0.32)];
      const top: Four = [P(r1 - 0.5, a + 0.5, 0.02), P(r1 - 0.5, b, 0.02), P(r1 - 0.02, a + 4, 0.02), P(r1 - 0.02, a + 2, 0.02)];
      stone(mesh, low, top, { color: TONE.brassLit, map: FINE_STROKES }, { bevel: 0.03 });
      if (i % 2) continue;
      // An arrow in the plate says which way it goes.
      const m = (i + 0.5) * each;
      face(mesh, [P(9.6, m + 2.4, 0.012), P(9.2, m - 2.6, 0.012), P(9.2, m - 2.6, 0.012), P(8.8, m + 2.4, 0.012)], [0, 1, 0], { color: TONE.ink });
    }
    const plane = floorPlane([0, 0, 0], 0);
    hoop(mesh, plane, r0 - 0.12, r0 + 0.1, -0.5, 0.05, { color: TONE.brassLit, map: FINE_STROKES }, 60, { bevel: 0.03 });
    for (let i = 0; i < 6; i++) {
      const deg = i * 60 + 6;
      beam(mesh, P(0.9, deg, -0.55), P(r0 + 0.3, deg, -0.34), 0.5, 0.3, { color: TONE.brassDark, map: FINE_STROKES }, 0.05);
    }
    hoop(mesh, floorPlane([0, -0.5, 0], 0), 0, 1.25, -0.35, 0.1, { color: TONE.brass, map: FINE_STROKES }, 24, { bevel: 0.06 });
  });
  const anchor = thing(({ mesh }) => {
    // Drawn as it stands level; both sides are alike.
    const [c, s] = [Math.cos(ANCHOR.rocks), Math.sin(ANCHOR.rocks)];
    const claw = Math.sin(60 * DEG) * Math.hypot(CLAWS[0]!.x, CLAWS[0]!.z);
    /** From where something is while its claw is down. */
    const rest = (x: number, h: number): readonly [number, number] => [x * c - h * s, x * s + h * c];
    const line = [[0.5, 0.25, 0.62], [3, 0.1, 0.5], [6, -0.55, 0.44], [7.9, -1.7, 0.42], [claw + 0.05, -3.3, 0.4], [claw, -4.5, 0.46]] as const;
    for (const side of [-1, 1]) {
      const cut = ([x, h, w]: readonly [number, number, number], i: number): Four => {
        const [px, ph] = rest(x, h);
        const [nx, nh] = i < 3 ? [-s * 0.2, 1] : i === 3 ? [0.6, 0.8] : [1, 0];
        const at = (k: number, z: number): Vec3 => [side * (px + nx * w * k), ph + nh * w * k, z];
        return [at(-0.5, -0.3), at(-0.5, 0.3), at(0.5, 0.3), at(0.5, -0.3)];
      };
      for (let i = 0; i < line.length - 1; i++) stone(mesh, cut(line[i]!, i), cut(line[i + 1]!, i + 1), { ...STEEL, color: scale(STEEL.color, 0.62 + i * 0.05) }, { bevel: 0.05, edge: 1.4 });
      // The claw itself: a heavy foot of bright steel, with an edge that glows as a warning.
      const foot = (x: number, h: number, hx: number, hz: number): Four => [[-hx, -hz], [hx, -hz], [hx, hz], [-hx, hz]].map(([dx, dz]): Vec3 => {
        const [px, ph] = rest(x + dx!, h);
        return [side * px, ph, dz!];
      }) as unknown as Four;
      stone(mesh, foot(claw, -4.4, 0.5, 0.5), foot(claw, -5.0, 1.25, 1.05), { ...STEEL, color: scale(STEEL.color, 0.85) }, { bevel: 0.08, edge: 1.5 });
      solid(mesh, foot(claw, -5.0, 1.27, 1.07), foot(claw, -5.08, 1.27, 1.07), { color: hex("#ff4a22"), glow: 1.7 });
      solid(mesh, foot(claw, -5.08, 1.15, 0.95), foot(claw, -5.38, 0.7, 0.55), { ...STEEL, color: scale(STEEL.color, 1.2) });
      for (const z of [-0.32, 0.32]) mesh.bar([side * rest(2, 0.4)[0], rest(2, 0.4)[1], z], [side * rest(7, -1)[0], rest(7, -1)[1], z], 0.06, { color: TONE.brass }, 5);
    }
    const hub = planeOf([0, 0, 0.32], [1, 0, 0], [0, 1, 0]);
    hoop(mesh, hub, 0, 0.95, -0.7, 0.06, { color: TONE.brass, map: FINE_STROKES }, 24, { bevel: 0.08 });
    hoop(mesh, hub, 0, 0.4, 0.06, 0.3, { color: TONE.brassDark, map: FINE_STROKES }, 16, { bevel: 0.05 });
  });
  const core = thing(({ mesh }) => {
    const plane = planeOf([0, 0, 0], [1, 0, 0], [0, 1, 0]);
    hoop(mesh, plane, 0, PIN.r, -0.1, 0.3, { color: AMBER, glow: 1.6, id: 95 }, 8, { bevel: 0.1 });
    hoop(mesh, plane, 0, 0.13, 0.3, 0.42, { color: hex("#fff0b0"), glow: 2.6 }, 8, { bevel: 0.03 });
  }, 3);
  const lid = thing(({ mesh }) => {
    const plane = planeOf([0, 0, 0], [1, 0, 0], [0, 1, 0]);
    hoop(mesh, plane, 0, 0.5, 0.05, 0.36, { color: scale(TONE.iron, 1.3), map: FINE_STROKES }, 6, { bevel: 0.08 });
    for (let k = 0; k < 3; k++) mesh.bar(on(plane, Math.sin(k * 1.047) * 0.42, Math.cos(k * 1.047) * 0.42, 0.37), on(plane, -Math.sin(k * 1.047) * 0.42, -Math.cos(k * 1.047) * 0.42, 0.37), 0.025, { color: TONE.brass }, 4);
  }, 3);
  const car = thing(({ mesh, next }) => {
    const f = frameAt(mesh, 0, 0, 0, 0);
    const { hw, hd } = LIFT;
    for (let i = 0; i < 9; i++) f.box(-hw + 0.2 + i * 0.3875, -0.1, 0, 0.37, 0.1, hd * 2 - 0.05, { color: scale(TONE.woodLit, 0.75 + next() * 0.45), skin: Skin.wood }, { bevel: 0.015 });
    for (const s of [-1, 1]) {
      f.box(s * (hw - 0.05), -0.2, 0, 0.14, 0.24, hd * 2, { color: TONE.brassDark, map: FINE_STROKES }, { bevel: 0.02 });
      f.box(0, -0.2, s * (hd - 0.05), hw * 2, 0.24, 0.14, { color: TONE.brassDark, map: FINE_STROKES }, { bevel: 0.02 });
      for (const t of [-1, 1]) f.bar([s * (hw - 0.1), 0, t * (hd - 0.1)], [s * (hw - 0.1), 2.7, t * (hd - 0.1)], 0.045, IRON, 6);
      f.bar([s * (hw - 0.1), 1, -hd + 0.1], [s * (hw - 0.1), 1, hd - 0.1], 0.035, { color: TONE.brass }, 5);
    }
    f.bar([-hw + 0.1, 1, hd - 0.1], [hw - 0.1, 1, hd - 0.1], 0.035, { color: TONE.brass }, 5);
    for (const t of [-1, 1]) f.box(0, 2.66, t * (hd - 0.1), hw * 2 - 0.1, 0.1, 0.1, { color: TONE.brassDark, map: FINE_STROKES });
    f.box(0, 2.7, 0, 0.16, 0.14, hd * 2 - 0.1, { color: TONE.brassDark, map: FINE_STROKES });
    // A lever with a red knob, and a lantern.
    f.bar([hw - 0.35, 0, hd - 0.35], [hw - 0.45, 1.05, hd - 0.55], 0.04, IRON, 6);
    mesh.lathe(hw - 0.45, 1.02, hd - 0.55, [[0, 0], [0.09, 0.07], [0, 0.17]], { color: TONE.red, map: FINE_STROKES }, 8);
    lantern(mesh, -hw + 0.45, 2.6, hd - 0.4, 0.42, 2.2);
  });
  const [m, n] = [new THREE.Matrix4(), new THREE.Matrix4()];
  const { quick } = kit;
  const ease = (k: number): number => k * k * (3 - 2 * k);
  const pulley = Y.dial + 3.2;
  return {
    things: [wheel, anchor, core, lid, car], from: S.lantern - 6, to: S.hands,
    show({ w, clock, mover }, tower) {
      const { under, t } = tower;
      const ring = mover("escapement");
      wheel.at(0, ring.y, 0, ring.turn);
      // It falls with the beat, bounces off at once, and hangs between both sides until the next.
      const stands = isUp(under) === PINS.length;
      const [beat, part] = [Math.floor(t), t - Math.floor(t)];
      const side = beat % 2 ? 1 : -1;
      const k = part > 0.76 ? 0.25 - 1.25 * ease((part - 0.76) / 0.24) : 1 - 0.75 * ease(Math.min(1, Math.max(0, part - 0.12) / 0.34));
      const turn = stands ? 0.05 * Math.sin(clock * 0.9) * 0.4 : side * k * ANCHOR.rocks;
      anchor.put(m.makeRotationY(ANCHOR.deg * DEG).multiply(n.makeRotationZ(turn)).setPosition(...P(ANCHOR.r, ANCHOR.deg, ANCHOR.y)));
      for (const [i, { deg, y: py }] of PINS.entries()) {
        const pin = under.pins[i]!;
        if (pin.broken) continue;
        (pin.bolt ? core : lid).put(m.makeRotationY((deg + 180) * DEG).setPosition(...P(15.7, deg, py)));
        if (pin.bolt) quick.hoop(P(15.2, deg, ESCAPEMENT.y + 0.03), 0.5, 0.06, AMBER, 1.1 + 0.4 * Math.sin(clock * 8), 12);
      }
      const at = mover("lift");
      car.at(at.x, at.y, at.z, at.turn);
      for (const s of [-1, 1]) quick.beam([at.x, at.y + 2.75, at.z + s * 0.1], [at.x, pulley, at.z + s * 0.1], 0.05, TONE.ironLit);
      // Where a claw will come down, its place fills up as it falls.
      for (const zone of w.zones) {
        if (zone.kind !== "claw") continue;
        const near = Math.min(1, zone.t / zone.warn);
        quick.hoop([zone.x, y + 0.05, zone.z], zone.r!, 0.1, hex("#ff4a22"), 1.5, 26);
        for (let i = 0; i < 4; i++) quick.hoop([zone.x, y + 0.045, zone.z], (zone.r! * (i + 0.5)) / 4, 0.12 + 0.3 * near, hex("#ff4a22"), 0.35 + 0.9 * near, 20);
      }
    },
  };
}
