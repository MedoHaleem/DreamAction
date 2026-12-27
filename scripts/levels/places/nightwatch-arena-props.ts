import * as THREE from "three";
import { PaintMesh, type Vec3 } from "../../../src/ui/campaign/town/mesh";
import type { Kit, Thing } from "../things";
import {
  fine,
  frameAt,
  mixTone,
  OCT_CORNER_ANGLE,
  octCorner,
  octSpan,
  PAL,
  SANCTUM,
  sideFrame,
  type Site,
  Skin,
  vary,
} from "./nightwatch-arena-kit";
import { drape } from "./shuttered-kit";
import { floorPlane, hoop } from "./stairwell-kit";
import { smooth } from "../meets/camera";

/**
 * Modular props & storytelling dressing for Stage 3's boss arena (Final Pass):
 * - Deeply sagged forged-iron catenary link chains (`sag = 2.6–3.0 m` over wider horizontal spans so the curve reads boldly
 *   from BOTH gallery close-ups and wide shots!) anchored cleanly between pier eye-plates and octagonal stone bollards
 * - Mourning linen banners centered cleanly in mid-bay (`xOff = 0`) well clear of every diagonal chain and railing
 * - Shattered wrought-iron bedframes resting on solid tilted dark-slate boulder mounds (zero flat dark checker squares!)
 */

export function buildSanctumProps(site: Site): void {
  buildGallowsChains(site);
  buildBedframeWreckage(site);
  buildMourningBanners(site);
  buildWaterlineRubble(site);
}

/** Deeply curved forged-iron catenary link chains: sweeping upper pier-to-pier swags + lower sagging bollard tie-downs. */
function buildGallowsChains(site: Site): void {
  const { mesh, next } = site;
  const iron = fine(PAL.iron, { id: mesh.freshId() });
  const ironLit = fine(PAL.ironLit, { id: mesh.freshId() });
  const { basinY } = SANCTUM;

  const vA = new THREE.Vector3();
  const vB = new THREE.Vector3();
  const vTan = new THREE.Vector3();
  const vSide = new THREE.Vector3();
  const vUp = new THREE.Vector3();
  const worldUp = new THREE.Vector3(0, 1, 0);

  const emitChain = (pts: readonly Vec3[]): void => {
    for (let i = 0; i < pts.length - 1; i++) {
      vA.set(...pts[i]!);
      vB.set(...pts[i + 1]!);
      vTan.subVectors(vB, vA);
      const segLen = vTan.length();
      if (segLen < 1e-4) continue;
      vTan.divideScalar(segLen);
      vSide.crossVectors(vTan, worldUp);
      if (vSide.lengthSq() < 1e-4) vSide.set(1, 0, 0);
      vSide.normalize();
      vUp.crossVectors(vSide, vTan).normalize();

      const planeDir = i % 2 === 0 ? vSide : vUp;
      const halfW = 0.078;
      const rBar = 0.025;
      const midX = (vA.x + vB.x) * 0.5;
      const midY = (vA.y + vB.y) * 0.5;
      const midZ = (vA.z + vB.z) * 0.5;
      const halfL = segLen * 0.62;
      const linkLook = i % 2 === 0 ? iron : ironLit;

      const pt = (along: number, across: number): Vec3 => [
        midX + vTan.x * along + planeDir.x * across,
        midY + vTan.y * along + planeDir.y * across,
        midZ + vTan.z * along + planeDir.z * across,
      ];
      const p0 = pt(-halfL, -halfW);
      const p1 = pt(halfL, -halfW);
      const p2 = pt(halfL, halfW);
      const p3 = pt(-halfL, halfW);
      mesh.bar(p0, p1, rBar, linkLook, 4);
      mesh.bar(p3, p2, rBar, linkLook, 4);
      mesh.bar(p0, p3, rBar * 0.95, linkLook, 4);
      mesh.bar(p1, p2, rBar * 0.95, linkLook, 4);
    }
  };

  const wallEye = (corner: number, y: number): Vec3 => {
    const [tx, , tz] = octCorner(SANCTUM.rCorner - 1.02, corner, y);
    const pf = frameAt(mesh, tx, y, tz, OCT_CORNER_ANGLE(corner) + Math.PI);
    pf.box(0, -0.22, 0.02, 0.44, 0.44, 0.09, iron, { bevel: 0.02 });
    pf.bar([0, -0.02, 0.06], [0, -0.02, 0.26], 0.045, ironLit, 6);
    return pf.at(0, -0.02, 0.24);
  };

  // 1. Upper sweeping pier-to-pier catenary swag chains across the side/rear bays (unmistakable gothic gravity arc
  //    in 5-gallery-closeup.png, 1-hero-pov.png, and 2-shaft-moon.png, clearing the Tier 2 banners below!)
  const upperSwags: readonly { cA: number; yA: number; cB: number; yB: number; sag: number; bowIn: number }[] = [
    { cA: 0, yA: 10.6, cB: 1, yB: 8.6, sag: 2.35, bowIn: 1.35 },
    { cA: 1, yA: 10.4, cB: 2, yB: 8.4, sag: 2.25, bowIn: 1.35 },
    { cA: 7, yA: 10.6, cB: 6, yB: 8.6, sag: 2.35, bowIn: 1.35 },
    { cA: 6, yA: 10.4, cB: 5, yB: 8.4, sag: 2.25, bowIn: 1.35 },
  ];
  for (const sw of upperSwags) {
    const start = wallEye(sw.cA, sw.yA);
    const end = wallEye(sw.cB, sw.yB);
    const links = 32;
    const pts: Vec3[] = [];
    for (let i = 0; i <= links; i++) {
      const k = i / links;
      const arc = 4 * k * (1 - k);
      const xLin = start[0] + (end[0] - start[0]) * k;
      const zLin = start[2] + (end[2] - start[2]) * k;
      const rad = Math.hypot(xLin, zLin) || 1;
      const pull = (arc * sw.bowIn) / rad;
      pts.push([
        xLin * (1 - pull),
        start[1] + (end[1] - start[1]) * k - arc * sw.sag,
        zLin * (1 - pull),
      ]);
    }
    emitChain(pts);
  }

  // 2. Ground-level sagging tie-down chains from Tier 2 corner piers down into sculpted octagonal stone bollards
  const floorChains: readonly { corner: number; topY: number; endX: number; endZ: number; sag: number }[] = [
    { corner: 0, topY: 5.4, endX: 4.2, endZ: 9.0, sag: 2.05 },
    { corner: 7, topY: 5.4, endX: -4.2, endZ: 9.0, sag: 2.05 },
    { corner: 1, topY: 5.2, endX: 8.4, endZ: 5.4, sag: 2.15 },
    { corner: 6, topY: 5.2, endX: -8.4, endZ: 5.4, sag: 2.15 },
  ];
  for (const ch of floorChains) {
    const start = wallEye(ch.corner, ch.topY);
    const end: Vec3 = [ch.endX, 0.28, ch.endZ];
    const bollardPlane = floorPlane([end[0], 0, end[2]], 0);
    const wetStone = { color: vary(next, PAL.cobbleWet, 0.10), skin: Skin.stone, id: mesh.freshId() };
    const topStone = { color: vary(next, PAL.cobble, 0.09), skin: Skin.stone, id: mesh.freshId() };
    hoop(mesh, bollardPlane, 0.0, 0.48, basinY, 0.08, wetStone, 8, { bevel: 0.045 });
    hoop(mesh, bollardPlane, 0.0, 0.34, 0.06, 0.30, topStone, 8, { bevel: 0.04 });
    mesh.lathe(end[0], 0.26, end[2], [[0.20, 0], [0.18, 0.09], [0.11, 0.16], [0.05, 0.19]], iron, 8);

    const links = 24;
    const pts: Vec3[] = [];
    for (let i = 0; i <= links; i++) {
      const k = i / links;
      const drop = 4 * k * (1 - k) * ch.sag;
      pts.push([
        start[0] + (end[0] - start[0]) * k,
        Math.max(0.24, start[1] + (end[1] - start[1]) * k - drop),
        start[2] + (end[2] - start[2]) * k,
      ]);
    }
    emitChain(pts);
  }
}

/** Shattered wrought-iron bedframe wreckage seated on solid beveled dark-slate stone mounds along outer arcade bays. */
function buildBedframeWreckage(site: Site): void {
  const { mesh, next } = site;
  const { basinY } = SANCTUM;
  const iron = fine(PAL.iron, { id: mesh.freshId() });
  const ironLit = fine(PAL.ironLit, { id: mesh.freshId() });

  const wrecks: readonly { x: number; z: number; turn: number; tilt: number; scale: number }[] = [
    { x: -12.1, z: 3.4, turn: 0.72, tilt: 0.28, scale: 0.96 },
    { x: 12.2, z: 2.6, turn: -0.82, tilt: -0.25, scale: 0.94 },
    { x: -11.4, z: -5.2, turn: 1.18, tilt: 0.22, scale: 0.88 },
    { x: 11.6, z: -4.8, turn: -1.14, tilt: -0.24, scale: 0.90 },
  ];

  for (const w of wrecks) {
    const f = frameAt(mesh, w.x, basinY, w.z, w.turn);
    const s = w.scale;
    // Substantial beveled stone mounds rising 18–32 cm cleanly above water (zero flat black checker stickers!)
    for (let m = 0; m < 3; m++) {
      const mx = (m - 1) * 0.68 * s;
      const mz = (m === 1 ? 0.16 : -0.14) * s;
      f.box(mx, 0, mz, 0.92 * s, 0.72 + (m === 1 ? 0.14 : 0.04), 0.82 * s, {
        color: vary(next, m === 1 ? PAL.cobble : PAL.cobbleWet, 0.10),
        skin: Skin.stone,
        id: mesh.freshId(),
      }, { bevel: 0.065, edge: 1.20, tilt: (next() - 0.5) * 0.18, skip: "0" });
    }
    for (const side of [-1, 1]) {
      const px = side * 0.88 * s;
      const topH = (side === 1 ? 2.15 : 1.72) * s;
      const lean = w.tilt * topH;
      f.bar([px, 0.15, 0], [px + lean, topH, side * 0.14], 0.042 * s, iron, 6);
      const [fx, fy, fz] = f.at(px + lean, topH, side * 0.14);
      mesh.lathe(fx, fy - 0.04, fz, [[0.02, 0], [0.075 * s, 0.06 * s], [0.065 * s, 0.13 * s], [0, 0.18 * s]], ironLit, 7);
    }
    f.bar([-0.88 * s, 0.82 * s, 0], [0.88 * s + w.tilt * 0.75, 0.88 * s, 0.04], 0.034 * s, ironLit, 5);
    f.bar([-0.88 * s + w.tilt * 1.5, 1.58 * s, -0.06], [0.88 * s + w.tilt * 1.55, 1.44 * s, 0.06], 0.036 * s, iron, 5);
    for (let k = -2; k <= 2; k++) {
      const bx = k * 0.32 * s;
      f.bar([bx, 0.22, 0], [bx + w.tilt * 1.4, (1.48 - Math.abs(k) * 0.07) * s, 0], 0.019 * s, ironLit, 4);
    }
  }
}

/** Split tattered slate-linen mourning streamers centered in mid-bay (`xOff = 0`) cleanly away from all chains & railings! */
function buildMourningBanners(site: Site): void {
  const { mesh, next } = site;
  const iron = fine(PAL.iron, { id: mesh.freshId() });
  const sides = [1, 2, 6, 7] as const;

  for (const side of sides) {
    const fRail = sideFrame(mesh, side, SANCTUM.rBalcony, SANCTUM.tiers[1]);
    // Offset +0.34 m inward from balcony face & centered at xOff = 0 so NO corner chain crosses the banner!
    const fCloth = sideFrame(mesh, side, SANCTUM.rBalcony - 0.34, SANCTUM.tiers[1]);

    for (const sx of [-0.74, 0.74]) {
      fRail.bar([sx, 0.94, 0.08], [sx, 0.94, 0.36], 0.020, iron, 5);
    }
    fCloth.bar([-0.80, 0.94, 0.0], [0.80, 0.94, 0.0], 0.022, iron, 5);

    const strips: readonly { a: number; b: number; low: number }[] = [
      { a: -0.68, b: -0.08, low: -1.62 - (side % 2) * 0.36 },
      { a: 0.06, b: 0.64, low: -1.18 - ((side + 1) % 2) * 0.42 },
    ];
    for (const st of strips) {
      const clothLook = {
        color: vary(next, mixTone(PAL.linenShade, PAL.linen, 0.32), 0.08),
        skin: Skin.plain,
        id: mesh.freshId(),
        sway: ([, y]: Vec3) => Math.max(0, (SANCTUM.tiers[1] + 0.94 - y) * 0.065),
      };
      drape(mesh, fCloth, st.a, st.b, 0.94, st.low, clothLook, {
        folds: 4,
        deep: 0.09,
        torn: 0.48,
        next,
        rows: 6,
      });
    }
  }
}

/** Sculpted wet slate rubble mounds tucked beside the jetty abutment & outer walls (substantial height, zero flat stickers!). */
function buildWaterlineRubble(site: Site): void {
  const { mesh, next } = site;
  const spots: readonly [number, number, number][] = [
    [-3.15, -12.2, 0.45],
    [3.25, -12.4, -0.52],
    [-12.5, -0.6, 0.3],
    [12.6, -0.4, -0.4],
  ];
  for (const [rx, rz, turn] of spots) {
    const f = frameAt(mesh, rx, SANCTUM.basinY, rz, turn);
    for (let k = 0; k < 2; k++) {
      const ox = (k - 0.5) * 0.52;
      const oz = (k === 0 ? -0.18 : 0.22);
      const w = 0.58 + next() * 0.28;
      const h = 0.72 + next() * 0.18; // rises 18–35 cm cleanly above waterY with thick beveled volume!
      const d = 0.52 + next() * 0.24;
      f.box(ox, 0, oz, w, h, d, {
        color: vary(next, k === 1 ? PAL.cobble : PAL.cobbleWet, 0.10),
        skin: Skin.stone,
        id: mesh.freshId(),
      }, { bevel: 0.055, edge: 1.20, tilt: (next() - 0.5) * 0.20, skip: "0" });
    }
  }
}

// ---------- Animated Colossal Upper Storm Shutters (Cutscene Shots 1–2) ----------

/** Colossal tapered octagonal iris skywell storm shutter petal sealing the entire roof aperture when closed! */
function buildSkyShutterLeaf(): PaintMesh {
  const mesh = new PaintMesh();
  const wOuter = octSpan(SANCTUM.rInner) * 0.94;
  const d = 13.8; // spans all the way from r = 14.2 m right to the center octagonal oculus!
  const iron = fine(PAL.iron, { id: mesh.freshId() });
  const ironLit = fine(PAL.ironLit, { id: mesh.freshId() });
  const wood = { color: PAL.timberDark, skin: Skin.wood, id: mesh.freshId() };
  const woodLit = { color: PAL.timber, skin: Skin.wood, id: mesh.freshId() };

  // Build 4 stepped tapering slatted panels from outer hinge (z = 0) toward center oculus (z = d)
  const segs = 4;
  for (let s = 0; s < segs; s++) {
    const z0 = (s / segs) * d;
    const z1 = ((s + 1) / segs) * d;
    const kMid = (s + 0.5) / segs;
    const w = wOuter * (1 - 0.84 * kMid);
    const len = z1 - z0 - 0.14;
    const zMid = (z0 + z1) * 0.5;
    // Slight gap between slats so dramatic silver moonlight shafts bleed through before shatter!
    mesh.box(0, -0.14, zMid, w, 0.14, len, s % 2 === 0 ? wood : woodLit, "");
    // Heavy wrought-iron cross-ribs & side rails visible from straight below!
    mesh.box(0, -0.24, z0 + 0.16, w + 0.12, 0.14, 0.24, ironLit, "");
    for (const side of [-1, 1]) {
      mesh.box(side * (w * 0.5 - 0.12), -0.22, zMid, 0.20, 0.18, len + 0.12, iron, "");
    }
  }
  // Center wrought-iron spine beam running full petal length
  mesh.box(0, -0.25, d * 0.48, 0.28, 0.20, d * 0.94, ironLit, "");
  return mesh;
}

export interface SanctumShutters {
  show(t: number, shatter: readonly [number, number, number]): void;
  openAll(): void;
  hide(): void;
}

export function createSanctumShutters(kit: Kit): SanctumShutters {
  const leaves: Thing = kit.thing(buildSkyShutterLeaf(), 8);
  const m = new THREE.Matrix4();
  const q = new THREE.Quaternion();
  const e = new THREE.Euler(0, 0, 0, "YXZ");
  const pos = new THREE.Vector3();
  const scl = new THREE.Vector3(1, 1, 1);

  // Wave 0 (1.80s): sides 2, 3, 5 blow open -> Wave 1 (2.50s): sides 1, 4, 6 -> Wave 2 (3.20s): North moon petals 0 & 7!
  const waveOf = [2, 1, 0, 0, 1, 0, 1, 2] as const;

  const placeAt = (side: number, openK: number, rattle = 0): void => {
    if (openK >= 0.99) return;
    const a = (side * Math.PI) / 4;
    const r = SANCTUM.rInner - 0.15 + openK * 1.8;
    const hx = Math.sin(a) * r;
    const hz = Math.cos(a) * r;
    const turn = a + Math.PI;
    // Closed: pitch = +0.06 rad sealing the overhead skywell iris -> blasts violently upward/outward to -2.75 rad!
    const pitch = 0.06 - 2.85 * openK + rattle;
    pos.set(hx, SANCTUM.roofY - 0.20 - openK * 0.9, hz);
    e.set(pitch, turn, 0, "YXZ");
    const shrink = 1 - Math.max(0, (openK - 0.68) / 0.32);
    scl.set(1, 1, Math.max(0.05, shrink));
    leaves.put(m.compose(pos, q.setFromEuler(e), scl));
  };

  return {
    show(t, shatter) {
      leaves.clear();
      for (let side = 0; side < 8; side++) {
        const at = shatter[waveOf[side]!]!;
        const since = t - at;
        const preShake = since < 0 && since > -1.2 ? 0.028 * Math.sin(t * 44 + side * 2.1) * (1 + since / 1.2) : 0;
        // Snappy 0.24 s blast swing so Wave 2 (3.20 s) clears 100% by 3.44 s, unveiling the blazing full moon at 3.45 s!
        const swing = smooth(0, 0.24, since);
        placeAt(side, swing, preShake);
      }
      leaves.show();
    },
    openAll() {
      leaves.clear();
      leaves.show();
    },
    hide() {
      leaves.clear();
      leaves.show();
    },
  };
}
