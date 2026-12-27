import * as THREE from "three";
import type { Look, Rgb, Vec3 } from "../../../src/ui/campaign/town/mesh";
import type { TownView } from "../../../src/ui/campaign/town/view";
import { glim } from "../mood";
import {
  face,
  fine,
  type Frame,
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
import { floorPlane, hoop } from "./stairwell-kit";

/**
 * Modular 3-storey octagonal boarding-house shaft-well walls (Final Pass):
 * - Desaturated damp weathered soot-brick piers & muted aged timber galleries
 * - Overlapping 3rd-floor soffit plates & spandrel backing skirts extending past ALL 8 octagonal corners (100% seals the
 *   Panel 5 top-right sky leak behind every brick pier cap!)
 * - Proper `position` + `drawRange` InstancedBufferGeometry on `createSoftHalos` & `createSanctumMist` in `view.vfx`
 *   so all 18 warm golden lantern halos and 16 drifting silver-blue shaft mist ribbons render cleanly with depth testing!
 */

export function buildSanctumWalls(site: Site): void {
  buildCornerPiers(site);
  for (let side = 0; side < 8; side++) {
    buildOctagonSide(site, side);
  }
  buildUpperEaves(site);
  buildGallerySconces(site);
}

/** 8 muted damp-brick corner piers with subtle quoins, stepped wet stone bases & broken battlements. */
function buildCornerPiers(site: Site): void {
  const { mesh, next } = site;
  const { basinY, rCorner, roofY, tiers } = SANCTUM;
  const pierR = rCorner - 0.14;

  for (let c = 0; c < 8; c++) {
    const [cx, , cz] = octCorner(pierR, c, 0);
    const turn = OCT_CORNER_ANGLE(c) + Math.PI;
    const f = frameAt(mesh, cx, 0, cz, turn);

    const brickLow: Look = { color: vary(next, mixTone(PAL.brickDark, PAL.cobbleWet, 0.42), 0.07), skin: Skin.brick, id: mesh.freshId() };
    const brickMid: Look = { color: vary(next, PAL.brickMid, 0.08), skin: Skin.brick, id: mesh.freshId() };
    const brickHigh: Look = { color: vary(next, mixTone(PAL.brickWarm, PAL.plasterShade, 0.30), 0.08), skin: Skin.brick, id: mesh.freshId() };
    const brickQuoin: Look = { color: vary(next, PAL.brickEdge, 0.07), skin: Skin.brick, id: mesh.freshId() };
    const stoneWet: Look = { color: vary(next, PAL.cobbleWet, 0.08), skin: Skin.stone, id: mesh.freshId() };
    const stoneTrim: Look = { color: vary(next, PAL.cobble, 0.08), skin: Skin.stone, id: mesh.freshId() };
    const stoneLit: Look = { color: vary(next, PAL.cobbleLit, 0.08), skin: Skin.stone, id: mesh.freshId() };

    f.box(0, basinY, 0.10, 2.28, 0.85 - basinY, 2.18, stoneWet, { bevel: 0.07, edge: 1.18, skip: "0" });
    f.box(0, 0.82, 0.08, 1.98, 0.54, 1.90, stoneTrim, { bevel: 0.05, edge: 1.20 });
    f.box(0, 1.34, 0.10, 1.84, 0.18, 1.76, stoneLit, { bevel: 0.035, edge: 1.22 });

    const drumSpecs: readonly { y0: number; y1: number; look: Look }[] = [
      { y0: 1.50, y1: tiers[1] - 0.24, look: brickLow },
      { y0: tiers[1] + 0.16, y1: tiers[2] - 0.24, look: brickMid },
      { y0: tiers[2] + 0.16, y1: roofY - 0.16, look: brickHigh },
    ];
    for (let d = 0; d < drumSpecs.length; d++) {
      const { y0, y1, look } = drumSpecs[d]!;
      const taper = 1 - d * 0.04;
      const w = 1.62 * taper;
      const depth = 1.52 * taper;
      f.box(0, y0, 0.04, w, y1 - y0, depth, look, { skip: "01" });

      const rows = Math.max(2, Math.floor((y1 - y0 - 0.18) / 0.52));
      const rowH = (y1 - y0 - 0.16) / rows;
      for (let r = 0; r < rows; r++) {
        const qy = y0 + 0.08 + r * rowH;
        const wide = r % 2 === 0 ? 0.32 : 0.22;
        const proj = r % 2 === 0 ? 0.055 : 0.028;
        for (const s of [-1, 1]) {
          f.box(s * (w * 0.5 - wide * 0.38), qy, depth * 0.48 + proj * 0.25, wide, rowH - 0.05, 0.24 + proj, brickQuoin, {
            bevel: 0.018,
            edge: 1.15,
          });
        }
      }

      f.box(0, y1 - 0.06, 0.08, w + 0.16, 0.14, depth + 0.16, stoneTrim, { bevel: 0.025 });
      f.box(0, y1 + 0.06, 0.10, w + 0.30, 0.26, depth + 0.28, stoneLit, { bevel: 0.04, edge: 1.22 });
    }

    const isNorth = c === 0 || c === 7;
    const capH = isNorth ? 0.48 : 0.68 + (c % 3) * 0.22;
    f.box(0, roofY + 0.16, 0.06, 1.54, capH, 1.46, brickHigh, { bevel: 0.04, edge: 1.16 });
    if (!isNorth) {
      f.box((c % 2 ? 1 : -1) * 0.32, roofY + 0.16 + capH, 0.10, 0.62, 0.34 + (c % 2) * 0.15, 0.58, brickMid, { bevel: 0.035 });
    }
  }
}

/** One flat octagon face across all 3 stacked boarding-house gallery tiers with overlap-sealed corner roof soffits. */
function buildOctagonSide(site: Site, side: number): void {
  const { mesh, next } = site;
  const { rBalcony, rInner, rWall, roofY, storeyH, tiers } = SANCTUM;
  const innerSpan = octSpan(rInner);
  const wallSpan = octSpan(rWall);
  const balcSpan = octSpan(rBalcony);
  const balcDepth = rWall - rBalcony;

  for (let tier = 0; tier < 3; tier++) {
    const y0 = tiers[tier]!;
    const fWall = sideFrame(mesh, side, rWall, y0);
    const plasterColor = tier === 0
      ? mixTone(PAL.cobbleWet, PAL.plasterShade, 0.42)
      : tier === 1
        ? vary(next, PAL.plaster, 0.07)
        : vary(next, mixTone(PAL.plasterCream, PAL.plaster, 0.38), 0.07);
    const dadoColor = tier === 0 ? PAL.mossWet : PAL.plasterShade;

    fWall.box(0, tier === 0 ? SANCTUM.basinY : 0, -0.22, wallSpan + 1.1, (tier === 0 ? 1.15 - SANCTUM.basinY : 1.05), 0.44, {
      color: dadoColor,
      skin: tier === 0 ? Skin.stone : Skin.plaster,
      id: mesh.freshId(),
    }, { skip: "01" });

    // Extend upper wall smoothly past corners & roofY on every side (only dipping in center breach of North side 0!)
    if (side === 0 && tier === 2) {
      for (const s of [-1, 1]) {
        fWall.box(s * (wallSpan * 0.34), 1.05, -0.22, wallSpan * 0.40, storeyH - 0.72, 0.44, {
          color: plasterColor,
          skin: Skin.plaster,
          id: mesh.freshId(),
        }, { skip: "01" });
      }
    } else {
      fWall.box(0, 1.05, -0.22, wallSpan + 1.1, storeyH - 0.70, 0.44, {
        color: plasterColor,
        skin: Skin.plaster,
        id: mesh.freshId(),
      }, { skip: "01" });
    }

    fWall.box(0, 1.02, 0.05, wallSpan - 0.4, 0.13, 0.14, { color: PAL.timber, skin: Skin.wood, id: mesh.freshId() });
    for (const px of [-5.1, -1.72, 1.72, 5.1]) {
      fWall.box(px, 0.04, 0.04, 0.22, storeyH - 0.05, 0.16, { color: PAL.timberDark, skin: Skin.wood, id: mesh.freshId() });
    }

    const bays = [-3.4, 0, 3.4] as const;
    for (let b = 0; b < bays.length; b++) {
      const bx = bays[b]!;
      if (side === 4 && tier === 0 && b === 1) {
        buildEntranceArchway(site, fWall);
      } else if (side === 0 && tier === 2 && b === 1) {
        buildRuinedBreach(site, fWall);
      } else {
        const seed = side * 7 + tier * 5 + b * 3;
        buildShutteredBay(site, fWall, bx, b === 1 && !(side === 4 && tier === 0), tier, seed);
      }
    }
  }

  // Cantilevered Balcony Decks + Timber Knee-Braces + Chunky Timber Balustrades
  for (let tier = 1; tier <= 2; tier++) {
    const y = tiers[tier]!;
    const fDeck = sideFrame(mesh, side, (rWall + rBalcony) * 0.5, y);
    const timberLook: Look = { color: vary(next, PAL.timber, 0.07), skin: Skin.wood, id: mesh.freshId() };
    const fasciaLook: Look = { color: vary(next, PAL.timberLit, 0.07), skin: Skin.wood, id: mesh.freshId() };
    const soffitLook: Look = { color: PAL.plasterDeep, skin: Skin.plaster, id: mesh.freshId() };

    fDeck.box(0, -0.30, 0, balcSpan + 1.8, 0.30, balcDepth + 0.25, soffitLook, { skip: "1" });
    fDeck.box(0, -0.04, 0, balcSpan + 1.6, 0.08, balcDepth + 0.12, timberLook);

    const fEdge = sideFrame(mesh, side, rBalcony, y);
    fEdge.box(0, -0.34, 0.06, balcSpan - 1.0, 0.36, 0.24, fasciaLook, { bevel: 0.03, edge: 1.20 });
    fEdge.box(0, -0.60, -0.02, balcSpan - 1.2, 0.26, 0.16, { color: vary(next, PAL.plasterShade, 0.07), skin: Skin.plaster, id: mesh.freshId() });

    for (const cx of [-4.2, -1.65, 1.65, 4.2]) {
      fEdge.box(cx, -0.38, -0.92, 0.22, 0.24, 1.96, timberLook, { bevel: 0.018 });
      fEdge.bar([cx, -1.24, -1.85], [cx, -0.32, 0.02], 0.115, timberLook, 6);
      fEdge.box(cx, -1.42, -1.96, 0.32, 0.34, 0.28, { color: PAL.cobble, skin: Skin.stone, id: mesh.freshId() }, { bevel: 0.025 });
    }

    const halfRail = balcSpan * 0.5 - 0.88;
    const railSpan = halfRail * 2;
    fEdge.box(0, 0.02, 0.06, railSpan + 0.10, 0.09, 0.12, timberLook, { bevel: 0.015 });
    fEdge.box(0, 0.96, 0.06, railSpan + 0.14, 0.10, 0.15, fasciaLook, { bevel: 0.022, edge: 1.22 });
    fEdge.box(0, 0.78, 0.06, railSpan, 0.055, 0.08, timberLook);
    const balusterCount = 15;
    for (let i = 0; i <= balusterCount; i++) {
      const bx = -halfRail + (railSpan * i) / balusterCount;
      const major = i === 0 || i === balusterCount || i === 5 || i === 10;
      const bw = major ? 0.14 : 0.064;
      fEdge.box(bx, 0.08, 0.06, bw, major ? 1.04 : 0.90, bw, major ? fasciaLook : timberLook, { bevel: major ? 0.02 : 0 });
    }
    if (!(side === 0 && tier === 2)) {
      for (const nx of [-halfRail + (railSpan * 5) / balusterCount, -halfRail + (railSpan * 10) / balusterCount]) {
        fEdge.box(nx, 1.08, 0.06, 0.17, storeyH - 1.32, 0.17, timberLook, { bevel: 0.02 });
      }
    }
  }

  // OVERLAP-SEALED 3RD-FLOOR ROOF SOFFIT & SPANDREL BACKING ON ALL 8 SIDES (100% eliminates sky leak behind corner piers!)
  const fRoofSoffit = sideFrame(mesh, side, (rWall + rBalcony) * 0.5, roofY);
  const fBackSeal = sideFrame(mesh, side, rWall - 0.05, roofY - 0.10);
  if (side === 0) {
    // Seal left & right side-0 bays solidly behind piers 0 & 7 while keeping the central 4.2 m moon breach open!
    for (const s of [-1, 1]) {
      fRoofSoffit.box(s * (balcSpan * 0.36), -0.34, 0, balcSpan * 0.44, 0.46, balcDepth + 0.75, { color: PAL.plasterDeep, skin: Skin.plaster, id: mesh.freshId() });
      fBackSeal.box(s * (wallSpan * 0.36), -0.48, 0, wallSpan * 0.44, 1.15, 0.45, { color: PAL.timberDark, skin: Skin.wood, id: mesh.freshId() });
    }
  } else {
    fRoofSoffit.box(0, -0.34, 0, balcSpan + 2.6, 0.46, balcDepth + 0.75, { color: PAL.plasterDeep, skin: Skin.plaster, id: mesh.freshId() });
    fBackSeal.box(0, -0.48, 0, wallSpan + 2.2, 1.15, 0.45, { color: PAL.timberDark, skin: Skin.wood, id: mesh.freshId() });
  }

  // Ground-floor arcade pillars
  const fGround = sideFrame(mesh, side, rInner, 0);
  const colLook: Look = { color: vary(next, PAL.brickMid, 0.07), skin: Skin.brick, id: mesh.freshId() };
  const stoneCap: Look = { color: PAL.cobbleLit, skin: Skin.stone, id: mesh.freshId() };
  const stoneBase: Look = { color: PAL.cobbleWet, skin: Skin.stone, id: mesh.freshId() };
  for (const px of [-innerSpan * 0.21, innerSpan * 0.21]) {
    fGround.box(px, SANCTUM.basinY, 0.0, 0.72, 0.62 - SANCTUM.basinY, 0.74, stoneBase, { bevel: 0.035, skip: "0" });
    fGround.box(px, 0.60, 0.0, 0.50, 2.95, 0.54, colLook);
    fGround.box(px, 3.55, 0.04, 0.72, 0.36, 0.72, stoneCap, { bevel: 0.035, edge: 1.22 });
  }

  // Uneven broken brick coping parapet (dipped asymmetrically around the North moon opening)
  const fTop = sideFrame(mesh, side, rInner + 0.08, roofY);
  const copingBrick: Look = { color: vary(next, PAL.brickDark, 0.08), skin: Skin.brick, id: mesh.freshId() };
  if (side === 0) {
    // Uneven broken masonry shoulders (no flat identical horizontal plank stubs!)
    fTop.box(-innerSpan * 0.35, -0.42, 0.0, innerSpan * 0.27, 0.54, 0.62, copingBrick, { bevel: 0.045 });
    fTop.box(-innerSpan * 0.24, -0.62, 0.02, innerSpan * 0.12, 0.32, 0.54, copingBrick, { bevel: 0.04, tilt: 0.08 });
    fTop.box(innerSpan * 0.37, -0.42, 0.0, innerSpan * 0.23, 0.48, 0.60, copingBrick, { bevel: 0.045 });
    fTop.box(innerSpan * 0.27, -0.58, 0.02, innerSpan * 0.10, 0.26, 0.52, copingBrick, { bevel: 0.04, tilt: -0.10 });
  } else {
    fTop.box(0, -0.42, 0.0, innerSpan - 0.5, 0.56, 0.64, copingBrick, { bevel: 0.04 });
    for (let k = -2; k <= 2; k++) {
      if ((side + k) % 3 === 0) continue;
      const h = 0.30 + ((Math.abs(k * 3 + side) % 4) * 0.14);
      fTop.box(k * 1.85, 0.12, 0.02, 1.44, h, 0.52, { color: vary(next, PAL.brickMid, 0.09), skin: Skin.brick, id: mesh.freshId() }, { bevel: 0.035 });
    }
  }
}

function buildRuinedBreach(site: Site, f: Frame): void {
  const { mesh } = site;
  const brick: Look = { color: PAL.brickDark, skin: Skin.brick, id: mesh.freshId() };
  const stoneTrim: Look = { color: PAL.cobble, skin: Skin.stone, id: mesh.freshId() };
  f.box(0, 0.0, -0.18, 3.8, 1.15, 0.48, stoneTrim, { bevel: 0.04 });
  f.box(-1.62, 1.15, -0.14, 0.72, 0.92, 0.44, brick, { bevel: 0.04 });
  f.box(-1.22, 1.15, -0.14, 0.42, 0.48, 0.40, brick, { bevel: 0.03 });
  f.box(1.58, 1.15, -0.14, 0.68, 0.74, 0.44, brick, { bevel: 0.04 });
  f.box(1.18, 1.15, -0.14, 0.38, 0.34, 0.40, brick, { bevel: 0.03 });
}

function buildShutteredBay(site: Site, f: Frame, x: number, isDoor: boolean, tier: number, seed: number): void {
  const { mesh, next } = site;
  const w = isDoor ? 1.54 : 1.20;
  const y0 = isDoor ? 0.05 : 1.12;
  const h = isDoor ? 2.75 : 2.02;

  const trimLook: Look = { color: vary(next, PAL.timberDark, 0.09), skin: Skin.wood, id: mesh.freshId() };
  const shutterBase = seed % 4 === 0 ? mixTone(PAL.timber, PAL.plasterShade, 0.25) : PAL.timber;
  const shutterLook: Look = { color: vary(next, shutterBase, 0.10), skin: Skin.wood, id: mesh.freshId() };
  const shutterLit: Look = { color: vary(next, PAL.timberLit, 0.09), skin: Skin.wood, id: mesh.freshId() };
  const recess: Look = { color: PAL.plasterDeep, skin: Skin.plain, id: mesh.freshId() };
  const bronze: Look = fine(PAL.ironLit, { id: mesh.freshId() });

  f.box(x, y0, 0.01, w, h, 0.06, recess);
  f.box(x, y0 + h, 0.14, w + 0.42, 0.24, 0.28, trimLook, { bevel: 0.032, edge: 1.20 });
  if (!isDoor) {
    f.box(x, y0 - 0.15, 0.16, w + 0.36, 0.15, 0.30, { color: PAL.cobbleLit, skin: Skin.stone, id: mesh.freshId() }, { bevel: 0.024 });
  }
  for (const s of [-1, 1]) {
    f.box(x + s * (w * 0.5 + 0.10), y0, 0.11, 0.20, h, 0.22, trimLook, { bevel: 0.018 });
  }

  const leafW = w * 0.46;
  const crookedSide = seed % 5 === 0 ? 1 : seed % 7 === 0 ? -1 : 0;
  for (const s of [-1, 1]) {
    const ajar = s === crookedSide ? 0.055 : 0;
    const lx = x + s * (leafW * 0.52 + 0.025);
    f.box(lx, y0 + 0.04, 0.11 + ajar, leafW, h - 0.08, 0.08, tier === 2 ? shutterLit : shutterLook, { tilt: s * ajar * 0.42 });
    for (let k = 0; k < 4; k++) {
      const sy = y0 + 0.22 + k * ((h - 0.44) / 3);
      f.box(lx, sy, 0.16 + ajar, leafW - 0.08, 0.085, 0.045, trimLook);
    }
    if (isDoor) {
      f.box(x + s * 0.12, y0 + 1.18, 0.19 + ajar, 0.055, 0.055, 0.06, bronze);
    }
  }
  if (seed % 6 === 0 && tier < 2) {
    f.box(x, y0 + h * 0.48, 0.22, w + 0.18, 0.15, 0.06, trimLook, { tilt: (seed % 2 ? 1 : -1) * 0.11 });
  }
}

/** Grand paneled wooden double portal & structured iron transom behind the Banisher's jetty (replaces flat dark bay). */
function buildEntranceArchway(site: Site, f: Frame): void {
  const { mesh } = site;
  const stoneDark: Look = { color: PAL.cobbleWet, skin: Skin.stone, id: mesh.freshId() };
  const stoneTrim: Look = { color: PAL.cobbleLit, skin: Skin.stone, id: mesh.freshId() };
  const doorWood: Look = { color: PAL.timberDark, skin: Skin.wood, id: mesh.freshId() };
  const doorRail: Look = { color: PAL.timber, skin: Skin.wood, id: mesh.freshId() };
  const iron: Look = fine(PAL.iron, { id: mesh.freshId() });
  const ironLit: Look = fine(PAL.ironLit, { id: mesh.freshId() });

  // Recessed studded double-gate wooden doors inside the archway (gives rich relief behind hero in Panel 4!)
  f.box(0, SANCTUM.basinY, -0.02, 3.45, 3.50 - SANCTUM.basinY, 0.14, doorWood);
  for (const s of [-1, 1]) {
    f.box(s * 0.84, 0.12, 0.08, 1.48, 2.74, 0.08, doorRail, { bevel: 0.02 });
    f.box(s * 0.84, 1.48, 0.13, 1.38, 0.14, 0.05, iron);
    f.box(s * 0.84, 0.42, 0.13, 1.38, 0.14, 0.05, iron);
    f.box(s * 0.84, 2.48, 0.13, 1.38, 0.14, 0.05, iron);
    // Stone arch jambs
    f.box(s * 2.02, SANCTUM.basinY, 0.28, 0.68, 3.55 - SANCTUM.basinY, 0.66, stoneDark, { bevel: 0.04, skip: "0" });
    f.box(s * 2.02, 3.42, 0.34, 0.82, 0.28, 0.76, stoneTrim, { bevel: 0.03 });
  }
  f.box(0, 3.54, 0.34, 4.82, 0.46, 0.76, stoneTrim, { bevel: 0.05, edge: 1.22 });
  f.box(0, 3.44, 0.48, 0.56, 0.68, 0.32, stoneTrim, { bevel: 0.04 });
  f.bar([-1.75, 2.92, 0.22], [1.75, 2.92, 0.22], 0.036, ironLit, 5);
  f.bar([-1.75, 3.44, 0.22], [1.75, 3.44, 0.22], 0.036, iron, 5);
  for (let i = -4; i <= 4; i++) {
    f.bar([i * 0.38, 2.92, 0.22], [i * 0.38, 3.46, 0.22], 0.024, iron, 5);
  }
}

/** Weathered jagged roof rafters confined strictly to side bays (`side !== 0`). */
function buildUpperEaves(site: Site): void {
  const { mesh, next } = site;
  const { rInner, roofY } = SANCTUM;
  const span = octSpan(rInner);

  for (let side = 0; side < 8; side++) {
    if (side === 0) continue;
    const f = sideFrame(mesh, side, rInner, roofY);
    const rafterLook: Look = { color: vary(next, PAL.timberDark, 0.09), skin: Skin.wood, id: mesh.freshId() };
    const slateLook: Look = { color: vary(next, PAL.plasterDeep, 0.09), skin: Skin.stone, id: mesh.freshId() };

    const count = 5;
    for (let i = 0; i < count; i++) {
      const rx = ((i / (count - 1)) - 0.5) * (span - 2.6);
      const overhang = 0.26 + (i % 2 === 0 ? 0.20 : 0.06);
      f.bar([rx, 0.28, -1.6], [rx, 0.08, overhang], 0.08, rafterLook, 5);
    }
    const left = -span * 0.5 + 0.85;
    const right = span * 0.5 - 0.85;
    const four: readonly [Vec3, Vec3, Vec3, Vec3] = [
      f.at(left, 0.14, 0.32),
      f.at(right, 0.14, 0.32),
      f.at(right, 0.56, -1.65),
      f.at(left, 0.56, -1.65),
    ];
    face(mesh, four, f.way(0, 0.92, 0.38), slateLook);
    face(mesh, [four[3], four[2], four[1], four[0]], f.way(0, -0.92, -0.38), rafterLook);
  }
}

/** 16 dark wrought-iron 6-bar pier sconces with muted champagne-amber lightmaps & lush additive VFX halos. */
function buildGallerySconces(site: Site): void {
  const { mesh } = site;
  const pierR = SANCTUM.rCorner - 0.96;

  for (let c = 0; c < 8; c++) {
    const [cx, , cz] = octCorner(pierR, c, 0);
    const turn = OCT_CORNER_ANGLE(c) + Math.PI;

    for (const [tierIdx, sy] of [[0, 2.55], [1, 6.65]] as const) {
      const f = frameAt(mesh, cx, sy, cz, turn);
      const iron = fine(PAL.iron, { id: mesh.freshId() });
      const ironLit = fine(PAL.ironLit, { id: mesh.freshId() });

      f.box(0, -0.24, 0.03, 0.20, 0.52, 0.07, iron, { bevel: 0.018 });
      f.bar([0, -0.16, 0.06], [0, -0.24, 0.28], 0.020, ironLit, 5);
      f.bar([0, -0.24, 0.28], [0, -0.04, 0.42], 0.020, ironLit, 5);
      f.bar([0, 0.14, 0.06], [0, 0.24, 0.36], 0.015, iron, 4);

      const [gx, gy, gz] = f.at(0, -0.04, 0.42);
      mesh.lathe(gx, gy, gz, [[0.035, 0], [0.11, 0.05], [0.12, 0.09], [0.05, 0.10]], iron, 8);
      mesh.lathe(gx, gy + 0.09, gz, [[0.095, 0], [0.122, 0.12], [0.102, 0.27], [0.05, 0.34]], fine(PAL.glass, { glow: 1.9 }), 10);
      mesh.lathe(gx, gy + 0.12, gz, [[0, 0], [0.040, 0.06], [0.025, 0.15], [0, 0.22]], fine(PAL.flame, { glow: 2.9 }), 6);
      mesh.lathe(gx, gy + 0.34, gz, [[0.20, 0], [0.145, 0.07], [0.085, 0.14], [0.036, 0.19], [0, 0.22]], iron, 10);
      mesh.lathe(gx, gy + 0.54, gz, [[0.020, 0], [0.034, 0.03], [0.015, 0.07]], ironLit, 6);

      for (let k = 0; k < 6; k++) {
        const a = (k * Math.PI) / 3;
        const rx = Math.cos(a) * 0.136;
        const rz = Math.sin(a) * 0.136;
        mesh.bar([gx + rx, gy + 0.06, gz + rz], [gx + rx * 1.06, gy + 0.21, gz + rz * 1.06], 0.011, ironLit, 4);
        mesh.bar([gx + rx * 1.06, gy + 0.21, gz + rz * 1.06], [gx + rx, gy + 0.36, gz + rz], 0.011, ironLit, 4);
      }
      hoop(mesh, floorPlane([gx, gy + 0.21, gz], 0), 0.134, 0.148, -0.012, 0.012, iron, 10);

      // Localized warm accent without washing the desaturated brick piers orange
      const power = tierIdx === 0 ? 0.68 : 0.48;
      const radius = tierIdx === 0 ? 9.6 : 8.5;
      const [lx, ly, lz] = f.at(0, 0.16, 0.92);
      site.lamps.push(glim(lx, ly, lz, "#f0bd7c", power, radius));
      site.halos.push({ at: [gx, gy + 0.22, gz], size: tierIdx === 0 ? 0.92 : 0.78, color: PAL.amber });
    }
  }
}

// ---------- Soft Additive Lantern Halos & Drifting Mist Ribbons (`view.vfx` with real `position` attribute!) ----------

/**
 * Silky radial-gradient additive amber glow sprites attached to `view.vfx`.
 * Uses a real 3D `position` attribute (6 vertices per quad) + explicit drawRange so Three.js issues
 * all `N` instanced quads cleanly with hardware depth-testing against the painted scene!
 */
export function createSoftHalos(view: TownView, entries: readonly { at: Vec3; size: number; color: Rgb }[]): THREE.Mesh {
  const n = entries.length;
  const geometry = new THREE.InstancedBufferGeometry();
  geometry.setAttribute(
    "position",
    new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, -1, 0, 1, 1, 0, -1, 1, 0], 3),
  );
  geometry.setDrawRange(0, 6);
  const centres = new Float32Array(n * 4);
  const tints = new Float32Array(n * 3);
  entries.forEach(({ at, size, color }, i) => {
    centres.set([at[0], at[1], at[2], size], i * 4);
    tints.set(color, i * 3);
  });
  geometry.setAttribute("centre", new THREE.InstancedBufferAttribute(centres, 4));
  geometry.setAttribute("tint", new THREE.InstancedBufferAttribute(tints, 3));
  geometry.instanceCount = n;

  const material = new THREE.RawShaderMaterial({
    glslVersion: THREE.GLSL3,
    uniforms: view.shared,
    transparent: true,
    depthTest: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    vertexShader: /* glsl */ `
precision highp float;
in vec3 position;
in vec4 centre;
in vec3 tint;
uniform mat4 uVP;
uniform vec3 uEye,uRight,uUp;
uniform float uTime;
out vec2 vQ;
flat out vec3 vT;
flat out float vPulse;
void main(){
  vec3 at=centre.xyz;
  vec3 to=uEye-at;
  float gap=max(length(to),.01);
  float seed=fract(sin(dot(at,vec3(12.9,78.2,37.7)))*43758.5);
  float flick=.93+.07*sin(uTime*5.6+seed*40.)*cos(uTime*3.3+seed*19.);
  float nearFade=.42+.58*smoothstep(1.2,4.8,gap);
  float rad=centre.w*flick*smoothstep(.35,1.3,gap);
  vQ=position.xy;
  vT=tint;
  vPulse=flick*nearFade;
  // Pull billboard cleanly in front of the lantern's 0.215m iron hood so the hood never depth-clips a dark wedge out of its own bloom!
  vec3 p=at+(to/gap)*.36+(uRight*position.x+uUp*position.y)*rad;
  gl_Position=uVP*vec4(p,1.);
}`,
    fragmentShader: /* glsl */ `
precision highp float;
in vec2 vQ;
flat in vec3 vT;
flat in float vPulse;
layout(location=0) out vec4 o0;
void main(){
  float r2=dot(vQ,vQ);
  if(r2>=1.)discard;
  float r=sqrt(r2);
  // Crisp warm golden-amber glow hugging the iron cage without fogging foreground stonework (GRADE-safe)
  float core=exp(-r2*18.0);
  float mid=exp(-r2*5.8)*pow(1.-r,1.55);
  float outer=exp(-r2*2.6)*pow(1.-r,2.2);
  vec3 col=mix(vec3(.86,.24,.035),vec3(1.12,.64,.18),clamp(core*1.1+mid*.35,0.,1.));
  float intensity=(core*.44+mid*.28+outer*.11)*vPulse;
  if(intensity<.004)discard;
  o0=vec4(col*intensity,1.);
}`,
  });

  const mesh = new THREE.Mesh(geometry, material);
  mesh.frustumCulled = false;
  mesh.renderOrder = 20;
  view.vfx.add(mesh);
  return mesh;
}

/**
 * Curling pale silver-indigo mist ribbons drifting slowly down the shaft corners and low over the dark water
 * (`view.vfx`, real 3D `position` attribute + explicit drawRange, hardware depth-tested!).
 */
export function createSanctumMist(view: TownView): { mesh: THREE.Mesh; show(t: number, density?: number): void } {
  const count = 16;
  const geometry = new THREE.InstancedBufferGeometry();
  geometry.setAttribute(
    "position",
    new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, -1, 0, 1, 1, 0, -1, 1, 0], 3),
  );
  geometry.setDrawRange(0, 6);

  const data = new Float32Array(count * 4);
  for (let i = 0; i < count; i++) {
    if (i < 8) {
      // High-shaft curling mist plumes nestled in the octagonal gallery corners above the Tier 2 linen banners
      const a = ((i + 0.5) / 8) * Math.PI * 2;
      const rad = 11.4 + (i % 2) * 0.8;
      const h = 5.8 + (i % 3) * 1.6;
      data.set([Math.sin(a) * rad, h, Math.cos(a) * rad, i], i * 4);
    } else {
      // Low ethereal mist ribbons framing the outer flooded ring (well outside the central crimson-ember rings!)
      const k = i - 8;
      const a = (k / 8) * Math.PI * 2 + 0.35;
      const rad = 9.4 + (k % 2) * 1.4;
      const h = 0.78 + (k % 3) * 0.32;
      data.set([Math.sin(a) * rad, h, Math.cos(a) * rad, i], i * 4);
    }
  }
  geometry.setAttribute("band", new THREE.InstancedBufferAttribute(data, 4));
  geometry.instanceCount = count;

  const uDensity = { value: 1.0 };
  const uClock = { value: 0.0 };

  const material = new THREE.RawShaderMaterial({
    glslVersion: THREE.GLSL3,
    uniforms: { ...view.shared, uDensity, uClock },
    transparent: true,
    depthTest: true,
    depthWrite: false,
    blending: THREE.NormalBlending,
    vertexShader: /* glsl */ `
precision highp float;
in vec3 position;
in vec4 band;
uniform mat4 uVP;
uniform vec3 uEye;
uniform float uClock;
out vec2 vQ;
flat out float vId;
out float vFar;
void main(){
  float id=band.w;
  float ang=uClock*.05*(mod(id,2.)>.5?1.:-1.)+id*1.7;
  vec3 at=band.xyz+vec3(cos(ang)*.95,sin(uClock*.28+id)*.26,sin(ang)*.95);
  vec2 to=uEye.xz-at.xz;
  vec2 side=normalize(vec2(to.y,-to.x)+vec2(1e-4,0.));
  float w=id<8.?6.4+mod(id,3.)*1.2:4.6+mod(id,2.)*1.1;
  float h=id<8.?2.4+mod(id,2.)*.9:1.15+mod(id,2.)*.45;
  vec3 p=at+vec3(side.x,0.,side.y)*position.x*w+vec3(0.,position.y*h,0.);
  vQ=position.xy;
  vId=id;
  vFar=length(uEye-p);
  gl_Position=uVP*vec4(p,1.);
}`,
    fragmentShader: /* glsl */ `
precision highp float;
in vec2 vQ;
flat in float vId;
in float vFar;
uniform float uDensity,uClock;
layout(location=0) out vec4 o0;
float h(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
void main(){
  float edge=(1.-vQ.x*vQ.x)*(1.-vQ.y*vQ.y);
  if(edge<=.002)discard;
  // Curved wind-swept ribbon wisps echoing the concept art's pale silver-blue mist
  float curve=vQ.y+.24*sin(vQ.x*2.6+vId+uClock*.22);
  float ribbon=exp(-curve*curve*3.6);
  float swirl=vn(vec2(vQ.x*2.1+uClock*.14+vId*3.7,curve*2.8-uClock*.07+vId));
  float fine=vn(vec2(vQ.x*4.6-uClock*.20,vQ.y*4.8+vId*2.1));
  float wisps=smoothstep(.28,.86,swirl*.65+fine*.35);
  float a=edge*edge*(.38+.62*ribbon)*wisps*.15*uDensity*smoothstep(2.6,6.8,vFar);
  if(a<.004)discard;
  vec3 col=mix(vec3(.12,.22,.38),vec3(.32,.46,.66),fine);
  o0=vec4(col,a);
}`,
  });

  const mesh = new THREE.Mesh(geometry, material);
  mesh.frustumCulled = false;
  mesh.renderOrder = 8;
  view.vfx.add(mesh);

  return {
    mesh,
    show(t, density = 1.0) {
      uClock.value = t;
      uDensity.value = density;
      mesh.visible = density > 0.01;
    },
  };
}
