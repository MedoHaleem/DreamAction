import * as THREE from "three";

/**
 * Procedural 4x4 painterly+HDR sprite atlas (1024x1024), seamless glowing ribbon trail texture (256x64),
 * shared Three.js materials (kept minimal to cap BatchedRenderer draw calls <= 9), and 5 sculpted
 * indexed 3D BufferGeometries for `three.quarks` RenderMode.Mesh particles.
 *
 * All sprite tiles are authored in linear-ready grayscale/white + alpha with NoColorSpace so
 * `three.quarks` HDR linear `QVec4` instance colors tint every tile without saturation washout.
 */

export const ATLAS_TILES_U = 4;
export const ATLAS_TILES_V = 4;
export const ATLAS_SIZE = 1024;
export const TILE_SIZE = 256;
export const TRAIL_WIDTH = 256;
export const TRAIL_HEIGHT = 64;

/** 4x4 atlas tile indices (row-major from top-left, matching three.quarks `makeTileTransform`). */
export const Tile = {
  /** Intense white-hot core + exponential atmospheric outer halo. */
  GLOW_ORB: 0,
  /** Razor 4-point celestial cross-flare + hot circular core. */
  STAR_4: 1,
  /** 8-point astronomical compass starburst with alternating long/short needles & iris. */
  STAR_8: 2,
  /** Painterly impasto street-lantern teardrop flame with swirling tip & warm inner filament. */
  FLAME_WISP: 3,
  /** Tapered horizontal spark needle: incandescent leading tip at left (u=0), feathery tail to right (u=1) for StretchedBillBoard. */
  SPARK_STREAK: 4,
  /** Razor curved lunar crescent moon-blade with bright outer edge & subtle inner glow. */
  CRESCENT_ARC: 5,
  /** Jagged faceted diamond glass splinter with bright specular edge bevels. */
  PRISM_SHARD: 6,
  /** Soft painterly Van Gogh swirl cloud/smoke dab with delicate edge falloff. */
  SMOKE_DAB: 7,
  /** Crisp concentric shockwave/sonic ripple ring with double harmonic wave & bristle breakups. */
  SHOCK_RING: 8,
  /** Ornate 8-tooth vintage brass clockwork cog with pierced spokes & inner star hub. */
  CLOCK_GEAR: 9,
  /** Crackling jagged forked electric discharge segment (horizontal) with plasma corona. */
  LIGHTNING_BOLT: 10,
  /** Painted toy-tin beveled diamond/ribbon flake with crisp specular sheen. */
  CONFETTI_DIAMOND: 11,
  /** Horizontal super-bright plasma filament core with silky atmospheric vertical falloff. */
  BEAM_CORE: 12,
  /** Nursery-star glowing bokeh orb with optical outer ring & twinkling highlight. */
  FIREFLY_BOKEH: 13,
  /** Cracked octagonal mirrored prism crystal halo with internal refraction lines. */
  KALEIDOSCOPE_HEX: 14,
  /** Swirling Van Gogh celestial dust mote with curved luminous tail. */
  STARLIGHT_MOTE: 15,
} as const;

export type TileId = (typeof Tile)[keyof typeof Tile];

export interface VfxAtlas {
  /** 4x4 procedural painterly+HDR sprite atlas (1024x1024, NoColorSpace). */
  readonly atlas: THREE.Texture;
  /** 1x1 seamless glowing brushstroke ribbon texture (256x64, NoColorSpace; u=0 tail, u=1 head). */
  readonly trailTex: THREE.Texture;
  /** Additive sprite material sharing `atlas`. */
  readonly matAdd: THREE.MeshBasicMaterial;
  /** Normal-blending alpha sprite material sharing `atlas`. */
  readonly matAlpha: THREE.MeshBasicMaterial;
  /** Additive ribbon trail material sharing `trailTex`. */
  readonly matTrailAdd: THREE.MeshBasicMaterial;
  /** Untextured additive 3D mesh material (glowing astrolabe rings, crescent blades, sonic rings, prisms). */
  readonly matMeshAdd: THREE.MeshBasicMaterial;
  /** Untextured normal-blending depth-writing 3D mesh material (solid clockwork gears, tumbling shards). */
  readonly matMeshSolid: THREE.MeshBasicMaterial;
  /** Sculpted curved 3D sickle/crescent moon-blade (~1m extent, curved in XY, thin in Z). */
  readonly geoCrescentBlade: THREE.BufferGeometry;
  /** Sleek beveled 3D brass orrery ring with 4 cardinal tick lugs (~1m diameter, ring in XY, axis +Z). */
  readonly geoAstrolabeRing: THREE.BufferGeometry;
  /** Sculpted 8-tooth 3D clockwork cogwheel with pierced rim, 4 spokes & central hub (~1m diameter, wheel in XY, axis +Z). */
  readonly geoClockGear: THREE.BufferGeometry;
  /** Faceted asymmetric diamond/octahedral mirror crystal shard (~1m tall along Y, face toward +Z). */
  readonly geoMirrorPrism: THREE.BufferGeometry;
  /** Beveled 3D acoustic/sonic torus ring (~1m diameter, ring in XY, travel axis +Z). */
  readonly geoSonicRing: THREE.BufferGeometry;
  /** Releases all GPU textures, materials, and geometries owned by this atlas. */
  dispose(): void;
}

// ---------- Deterministic PRNG for repeatable painterly brushwork ----------

function seeded(seed: number): () => number {
  let state = (seed * 2654435761) >>> 0 || 1;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = Math.imul(state ^ (state >>> 15), state | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function rgba(luma: number, alpha: number): string {
  const c = Math.max(0, Math.min(255, Math.round(luma * 255)));
  const a = Math.max(0, Math.min(1, alpha));
  return `rgba(${c},${c},${c},${a.toFixed(4)})`;
}

// ---------- Canvas & Headless Fallback Texture Construction ----------

function createCanvas2d(width: number, height: number): { canvas: HTMLCanvasElement; ctx: CanvasRenderingContext2D } | null {
  if (typeof document === "undefined") return null;
  try {
    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext("2d");
    if (!ctx) return null;
    return { canvas, ctx };
  } catch {
    return null;
  }
}

function makeFallbackTexture(): THREE.DataTexture {
  const data = new Uint8Array(16);
  data.fill(255);
  const tex = new THREE.DataTexture(data, 2, 2, THREE.RGBAFormat);
  tex.colorSpace = THREE.NoColorSpace;
  tex.minFilter = THREE.LinearFilter;
  tex.magFilter = THREE.LinearFilter;
  tex.wrapS = THREE.ClampToEdgeWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.needsUpdate = true;
  return tex;
}

function configureCanvasTexture(canvas: HTMLCanvasElement): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.NoColorSpace;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.magFilter = THREE.LinearFilter;
  tex.generateMipmaps = true;
  tex.anisotropy = 4;
  tex.wrapS = THREE.ClampToEdgeWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.needsUpdate = true;
  return tex;
}

// ---------- Shared 2D Drawing Primitives for Tile Craftsmanship ----------

function radialGlow(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  r: number,
  stops: readonly (readonly [number, number, number])[],
): void {
  const g = ctx.createRadialGradient(cx, cy, 0, cx, cy, r);
  for (const [offset, luma, alpha] of stops) {
    g.addColorStop(offset, rgba(luma, alpha));
  }
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.fill();
}

function taperedRay(
  ctx: CanvasRenderingContext2D,
  angle: number,
  length: number,
  halfWidth: number,
  luma: number,
  alpha: number,
): void {
  ctx.save();
  ctx.rotate(angle);
  const g = ctx.createLinearGradient(0, 0, length, 0);
  g.addColorStop(0, rgba(luma, alpha));
  g.addColorStop(0.28, rgba(luma, alpha * 0.72));
  g.addColorStop(0.68, rgba(luma * 0.9, alpha * 0.24));
  g.addColorStop(1, rgba(luma * 0.8, 0));
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.moveTo(0, -halfWidth);
  ctx.quadraticCurveTo(length * 0.35, -halfWidth * 0.32, length, 0);
  ctx.quadraticCurveTo(length * 0.35, halfWidth * 0.32, 0, halfWidth);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

// ---------- All 16 Procedural Painterly + HDR Sprite Tiles ----------

/** Tile 0: GLOW_ORB — hot white core + exponential soft atmospheric halo + velvety painterly shimmer. */
function drawGlowOrb(ctx: CanvasRenderingContext2D): void {
  const rng = seeded(101);
  // Broad velvety exponential outer corona (drops strictly to 0 by r=120 for clean mip border).
  radialGlow(ctx, 0, 0, 120, [
    [0.0, 1.0, 1.0],
    [0.14, 1.0, 0.96],
    [0.3, 0.98, 0.64],
    [0.52, 0.9, 0.26],
    [0.74, 0.82, 0.08],
    [0.9, 0.72, 0.015],
    [1.0, 0.65, 0.0],
  ]);

  // Ultra-soft luminous painterly bloom puffs inside the mid-corona (organic without hard dash seams).
  ctx.save();
  ctx.globalCompositeOperation = "lighter";
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2 + rng() * 0.4;
    const dist = 16 + rng() * 28;
    const r = 26 + rng() * 24;
    radialGlow(ctx, Math.cos(a) * dist, Math.sin(a) * dist, r, [
      [0.0, 0.96, 0.08],
      [0.55, 0.9, 0.03],
      [1.0, 0.85, 0.0],
    ]);
  }
  // Incandescent hot pinpoint heart.
  radialGlow(ctx, 0, 0, 40, [
    [0.0, 1.0, 1.0],
    [0.35, 1.0, 0.88],
    [0.72, 1.0, 0.24],
    [1.0, 1.0, 0.0],
  ]);
  ctx.restore();
}

/** Tile 1: STAR_4 — razor 4-point celestial cross-flare + delicate diagonal glints + hot core. */
function drawStar4(ctx: CanvasRenderingContext2D): void {
  radialGlow(ctx, 0, 0, 96, [
    [0.0, 1.0, 0.95],
    [0.2, 0.98, 0.56],
    [0.48, 0.88, 0.18],
    [0.82, 0.75, 0.03],
    [1.0, 0.7, 0.0],
  ]);

  ctx.save();
  ctx.globalCompositeOperation = "lighter";
  // Soft outer aura blades along cardinals.
  for (let i = 0; i < 4; i++) {
    const a = (i * Math.PI) / 2;
    taperedRay(ctx, a, 118, 17, 0.88, 0.45);
    taperedRay(ctx, a, 118, 7.5, 1.0, 0.95);
    taperedRay(ctx, a, 110, 2.8, 1.0, 1.0);
  }
  // Crisp short 45-deg cross-glint needles.
  for (let i = 0; i < 4; i++) {
    const a = (i * Math.PI) / 2 + Math.PI / 4;
    taperedRay(ctx, a, 50, 5.2, 0.95, 0.58);
    taperedRay(ctx, a, 46, 2.0, 1.0, 0.85);
  }
  // Blazing central star iris.
  radialGlow(ctx, 0, 0, 26, [
    [0.0, 1.0, 1.0],
    [0.4, 1.0, 0.92],
    [0.78, 1.0, 0.28],
    [1.0, 1.0, 0.0],
  ]);
  ctx.restore();
}

/** Tile 2: STAR_8 — 8-point astronomical compass starburst with alternating needles + central iris. */
function drawStar8(ctx: CanvasRenderingContext2D): void {
  radialGlow(ctx, 0, 0, 102, [
    [0.0, 1.0, 0.92],
    [0.22, 0.96, 0.48],
    [0.54, 0.86, 0.14],
    [0.86, 0.75, 0.02],
    [1.0, 0.7, 0.0],
  ]);

  ctx.save();
  ctx.globalCompositeOperation = "lighter";
  // 4 primary long compass needles.
  for (let i = 0; i < 4; i++) {
    const a = (i * Math.PI) / 2;
    taperedRay(ctx, a, 118, 13, 0.9, 0.48);
    taperedRay(ctx, a, 118, 5.5, 1.0, 0.98);
    taperedRay(ctx, a, 112, 2.2, 1.0, 1.0);
  }
  // 4 secondary medium diagonal needles.
  for (let i = 0; i < 4; i++) {
    const a = (i * Math.PI) / 2 + Math.PI / 4;
    taperedRay(ctx, a, 86, 9.5, 0.9, 0.44);
    taperedRay(ctx, a, 84, 4.0, 1.0, 0.9);
  }
  // Astronomical compass iris ring with 8 micro-notch ticks.
  ctx.strokeStyle = rgba(1.0, 0.72);
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.arc(0, 0, 32, 0, Math.PI * 2);
  ctx.stroke();

  ctx.strokeStyle = rgba(0.95, 0.35);
  ctx.lineWidth = 5.5;
  ctx.beginPath();
  ctx.arc(0, 0, 32, 0, Math.PI * 2);
  ctx.stroke();

  // Delicate interstitial filigree ticks at 22.5-deg offsets.
  for (let i = 0; i < 8; i++) {
    const a = (i * Math.PI) / 4 + Math.PI / 8;
    taperedRay(ctx, a, 44, 2.2, 0.9, 0.38);
  }

  radialGlow(ctx, 0, 0, 22, [
    [0.0, 1.0, 1.0],
    [0.45, 1.0, 0.92],
    [0.85, 1.0, 0.25],
    [1.0, 1.0, 0.0],
  ]);
  ctx.restore();
}

/** Tile 3: FLAME_WISP — painterly impasto teardrop street-lantern flame with sinuous swirling tip & inner filament. */
function drawFlameWisp(ctx: CanvasRenderingContext2D): void {
  const rng = seeded(303);
  // Warm atmospheric halo behind lower belly.
  radialGlow(ctx, 0, 26, 98, [
    [0.0, 0.98, 0.68],
    [0.42, 0.88, 0.26],
    [0.78, 0.76, 0.05],
    [1.0, 0.65, 0.0],
  ]);

  // Smooth sinuous S-curved teardrop flame tongue (no pinch or fold).
  const drawFlamePath = (sx: number, sy: number, curl: number, yOff: number): void => {
    ctx.beginPath();
    ctx.moveTo(0, 88 * sy + yOff);
    ctx.bezierCurveTo(
      56 * sx, 86 * sy + yOff,
      62 * sx, 26 * sy + yOff,
      28 * sx, -26 * sy + yOff,
    );
    ctx.bezierCurveTo(
      8 * sx, -56 * sy + yOff,
      -8 * sx + curl * 16, -86 * sy + yOff,
      curl * 14, -114 * sy + yOff,
    );
    ctx.bezierCurveTo(
      -26 * sx + curl * 6, -82 * sy + yOff,
      -54 * sx, -26 * sy + yOff,
      -56 * sx, 34 * sy + yOff,
    );
    ctx.bezierCurveTo(
      -58 * sx, 76 * sy + yOff,
      -28 * sx, 88 * sy + yOff,
      0, 88 * sy + yOff,
    );
    ctx.closePath();
  };

  // Soft atmospheric outer flame sheath.
  const gSheath = ctx.createLinearGradient(0, -114, 0, 92);
  gSheath.addColorStop(0.0, rgba(0.88, 0.0));
  gSheath.addColorStop(0.16, rgba(0.92, 0.36));
  gSheath.addColorStop(0.55, rgba(0.98, 0.72));
  gSheath.addColorStop(0.88, rgba(0.94, 0.34));
  gSheath.addColorStop(1.0, rgba(0.85, 0.0));
  ctx.fillStyle = gSheath;
  drawFlamePath(1.12, 1.02, 1.0, 2);
  ctx.fill();

  // Mid painterly body.
  const gOuter = ctx.createLinearGradient(0, -108, 0, 86);
  gOuter.addColorStop(0.0, rgba(0.92, 0.12));
  gOuter.addColorStop(0.28, rgba(0.96, 0.62));
  gOuter.addColorStop(0.7, rgba(1.0, 0.9));
  gOuter.addColorStop(0.94, rgba(0.96, 0.42));
  gOuter.addColorStop(1.0, rgba(0.88, 0.0));
  ctx.fillStyle = gOuter;
  drawFlamePath(0.86, 0.96, 0.85, 6);
  ctx.fill();

  // Layered Van Gogh impasto bristle licks swirling upward along the flame tongue.
  ctx.save();
  ctx.globalCompositeOperation = "lighter";
  ctx.lineCap = "round";
  for (let i = 0; i < 18; i++) {
    const side = (i / 17) * 2 - 1;
    const x0 = side * (6 + rng() * 28);
    const y0 = 62 - Math.abs(side) * 20 + (rng() - 0.5) * 14;
    const cx = x0 * 0.92 + (rng() - 0.5) * 10;
    const cy = y0 - 46 - rng() * 34;
    const x1 = side * 4 + 9 * (1 - Math.abs(side)) + (rng() - 0.5) * 10;
    const y1 = -38 - rng() * 64;
    const strokeGrad = ctx.createLinearGradient(x0, y0, x1, y1);
    strokeGrad.addColorStop(0, rgba(0.96, 0.04));
    strokeGrad.addColorStop(0.35, rgba(1.0, 0.22 + rng() * 0.16));
    strokeGrad.addColorStop(0.78, rgba(0.95, 0.12));
    strokeGrad.addColorStop(1, rgba(0.9, 0.0));
    ctx.strokeStyle = strokeGrad;
    ctx.lineWidth = 3.0 + rng() * 5.2;
    ctx.beginPath();
    ctx.moveTo(x0, y0);
    ctx.quadraticCurveTo(cx, cy, x1, y1);
    ctx.stroke();
  }

  // Hot incandescent inner lantern filament.
  const gCore = ctx.createLinearGradient(0, -48, 0, 74);
  gCore.addColorStop(0.0, rgba(1.0, 0.18));
  gCore.addColorStop(0.35, rgba(1.0, 0.94));
  gCore.addColorStop(0.76, rgba(1.0, 1.0));
  gCore.addColorStop(1.0, rgba(1.0, 0.0));
  ctx.fillStyle = gCore;
  drawFlamePath(0.42, 0.62, 0.45, 18);
  ctx.fill();

  radialGlow(ctx, 0, 38, 32, [
    [0.0, 1.0, 1.0],
    [0.5, 1.0, 0.62],
    [1.0, 1.0, 0.0],
  ]);
  ctx.restore();
}

/**
 * Tile 4: SPARK_STREAK — tapered directional spark needle for StretchedBillBoard.
 * StretchedBillBoard maps leading head to u=0 (left, x=-128) and trailing tail to u=1 (right, x=+128).
 */
function drawSparkStreak(ctx: CanvasRenderingContext2D): void {
  const rng = seeded(404);
  // Incandescent leading tip halo at left (x = -86).
  radialGlow(ctx, -84, 0, 42, [
    [0.0, 1.0, 1.0],
    [0.25, 1.0, 0.82],
    [0.55, 0.92, 0.26],
    [1.0, 0.8, 0.0],
  ]);

  ctx.save();
  ctx.globalCompositeOperation = "lighter";

  // Soft outer plasma sheath tapering cleanly left -> right.
  const gSheath = ctx.createLinearGradient(-114, 0, 118, 0);
  gSheath.addColorStop(0.0, rgba(1.0, 0.0));
  gSheath.addColorStop(0.12, rgba(1.0, 0.72));
  gSheath.addColorStop(0.32, rgba(0.95, 0.44));
  gSheath.addColorStop(0.7, rgba(0.85, 0.14));
  gSheath.addColorStop(1.0, rgba(0.75, 0.0));
  ctx.fillStyle = gSheath;
  ctx.beginPath();
  ctx.moveTo(-114, 0);
  ctx.quadraticCurveTo(-88, -28, -42, -20);
  ctx.quadraticCurveTo(38, -11, 118, 0);
  ctx.quadraticCurveTo(38, 11, -42, 20);
  ctx.quadraticCurveTo(-88, 28, -114, 0);
  ctx.closePath();
  ctx.fill();

  // Razor-sharp incandescent spearhead & core spine.
  const gCore = ctx.createLinearGradient(-108, 0, 112, 0);
  gCore.addColorStop(0.0, rgba(1.0, 0.0));
  gCore.addColorStop(0.09, rgba(1.0, 1.0));
  gCore.addColorStop(0.24, rgba(1.0, 0.98));
  gCore.addColorStop(0.58, rgba(0.96, 0.56));
  gCore.addColorStop(0.88, rgba(0.88, 0.12));
  gCore.addColorStop(1.0, rgba(0.8, 0.0));
  ctx.fillStyle = gCore;
  ctx.beginPath();
  ctx.moveTo(-108, 0);
  ctx.quadraticCurveTo(-86, -11, -54, -7.5);
  ctx.quadraticCurveTo(26, -3.5, 112, 0);
  ctx.quadraticCurveTo(26, 3.5, -54, 7.5);
  ctx.quadraticCurveTo(-86, 11, -108, 0);
  ctx.closePath();
  ctx.fill();

  // Feathery painterly wind-sheared tail bristles.
  ctx.lineCap = "round";
  for (let i = 0; i < 10; i++) {
    const y0 = (rng() - 0.5) * 14;
    const x0 = -76 + rng() * 34;
    const x1 = 40 + rng() * 72;
    const y1 = y0 * (0.4 + rng() * 0.8);
    const gTail = ctx.createLinearGradient(x0, y0, x1, y1);
    gTail.addColorStop(0, rgba(1.0, 0.36));
    gTail.addColorStop(0.6, rgba(0.9, 0.14));
    gTail.addColorStop(1, rgba(0.8, 0.0));
    ctx.strokeStyle = gTail;
    ctx.lineWidth = 1.6 + rng() * 2.2;
    ctx.beginPath();
    ctx.moveTo(x0, y0);
    ctx.quadraticCurveTo((x0 + x1) * 0.5, (y0 + y1) * 0.5 + (rng() - 0.5) * 6, x1, y1);
    ctx.stroke();
  }
  ctx.restore();
}

/** Tile 5: CRESCENT_ARC — razor curved lunar crescent moon-blade with bright outer edge & inner glow. */
function drawCrescentArc(ctx: CanvasRenderingContext2D): void {
  const buildCrescent = (outerR: number, innerR: number, offsetX: number): void => {
    // Intersection of outer circle centered at (0,0) and inner circle centered at (-offsetX, 0).
    const d = offsetX;
    const cosA = Math.max(-0.98, Math.min(0.98, (outerR * outerR + d * d - innerR * innerR) / (2 * outerR * d)));
    const aOut = Math.acos(cosA);
    const ix = -outerR * cosA;
    const iy = outerR * Math.sin(aOut);
    const aIn = Math.atan2(iy, ix + d);

    ctx.beginPath();
    // Outer convex arc sweeping across +X side from -aOut to +aOut (actually angle measured from -X -> flip to +X).
    ctx.arc(0, 0, outerR, -Math.PI + aOut, Math.PI - aOut, false);
    ctx.arc(-d, 0, innerR, aIn, -aIn, true);
    ctx.closePath();
  };

  // Soft lunar corona hugging the outer blade arc.
  ctx.save();
  ctx.translate(-8, 0);
  const gHalo = ctx.createRadialGradient(22, 0, 30, 12, 0, 114);
  gHalo.addColorStop(0.0, rgba(0.85, 0.0));
  gHalo.addColorStop(0.55, rgba(0.92, 0.24));
  gHalo.addColorStop(0.78, rgba(1.0, 0.36));
  gHalo.addColorStop(0.94, rgba(0.88, 0.08));
  gHalo.addColorStop(1.0, rgba(0.8, 0.0));
  ctx.fillStyle = gHalo;
  ctx.beginPath();
  ctx.arc(0, 0, 114, -Math.PI * 0.72, Math.PI * 0.72);
  ctx.arc(-34, 0, 86, Math.PI * 0.58, -Math.PI * 0.58, true);
  ctx.closePath();
  ctx.fill();

  // Main crescent blade body with luminous radial gradient toward outer edge.
  const gBody = ctx.createLinearGradient(-32, 0, 104, 0);
  gBody.addColorStop(0.0, rgba(0.82, 0.16));
  gBody.addColorStop(0.45, rgba(0.94, 0.68));
  gBody.addColorStop(0.82, rgba(1.0, 0.96));
  gBody.addColorStop(1.0, rgba(1.0, 1.0));
  ctx.fillStyle = gBody;
  buildCrescent(102, 92, 34);
  ctx.fill();

  // Razor-hot beveled specular cutting edge along the convex rim.
  ctx.globalCompositeOperation = "lighter";
  ctx.lineCap = "round";
  const gEdge = ctx.createLinearGradient(0, -96, 0, 96);
  gEdge.addColorStop(0.0, rgba(1.0, 0.0));
  gEdge.addColorStop(0.18, rgba(1.0, 0.85));
  gEdge.addColorStop(0.5, rgba(1.0, 1.0));
  gEdge.addColorStop(0.82, rgba(1.0, 0.85));
  gEdge.addColorStop(1.0, rgba(1.0, 0.0));
  ctx.strokeStyle = gEdge;
  ctx.lineWidth = 6.5;
  ctx.beginPath();
  ctx.arc(0, 0, 99, -Math.PI * 0.6, Math.PI * 0.6);
  ctx.stroke();

  // Secondary painted inner crescent ridge shimmer.
  ctx.strokeStyle = rgba(0.98, 0.42);
  ctx.lineWidth = 3.0;
  ctx.beginPath();
  ctx.arc(-8, 0, 92, -Math.PI * 0.46, Math.PI * 0.46);
  ctx.stroke();
  ctx.restore();
}

/** Tile 6: PRISM_SHARD — jagged faceted diamond glass splinter with bright specular edge bevels. */
function drawPrismShard(ctx: CanvasRenderingContext2D): void {
  // Subtle crystalline aura behind shard.
  radialGlow(ctx, 0, 0, 98, [
    [0.0, 0.95, 0.34],
    [0.5, 0.88, 0.12],
    [1.0, 0.8, 0.0],
  ]);

  // Asymmetric faceted diamond crystal vertices.
  const top: readonly [number, number] = [6, -112];
  const upperRight: readonly [number, number] = [56, -34];
  const lowerRight: readonly [number, number] = [42, 46];
  const bottom: readonly [number, number] = [-10, 114];
  const lowerLeft: readonly [number, number] = [-54, 30];
  const upperLeft: readonly [number, number] = [-46, -44];
  const ridgeTop: readonly [number, number] = [2, -26];
  const ridgeBot: readonly [number, number] = [-4, 34];

  const poly = (pts: readonly (readonly [number, number])[], luma: number, alpha: number): void => {
    ctx.fillStyle = rgba(luma, alpha);
    ctx.beginPath();
    ctx.moveTo(pts[0][0], pts[0][1]);
    for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]);
    ctx.closePath();
    ctx.fill();
  };

  // 6 distinct luminance crystal facets.
  poly([top, upperRight, ridgeTop], 0.96, 0.92);
  poly([top, ridgeTop, upperLeft], 0.72, 0.86);
  poly([upperRight, lowerRight, ridgeBot, ridgeTop], 0.86, 0.9);
  poly([upperLeft, ridgeTop, ridgeBot, lowerLeft], 0.56, 0.82);
  poly([lowerRight, bottom, ridgeBot], 0.78, 0.88);
  poly([lowerLeft, ridgeBot, bottom], 0.46, 0.78);

  // Razor-bright specular facet ridge lines & perimeter bevels.
  ctx.save();
  ctx.globalCompositeOperation = "lighter";
  ctx.lineJoin = "miter";
  ctx.strokeStyle = rgba(1.0, 0.94);
  ctx.lineWidth = 3.2;
  ctx.beginPath();
  ctx.moveTo(top[0], top[1]);
  ctx.lineTo(upperRight[0], upperRight[1]);
  ctx.lineTo(lowerRight[0], lowerRight[1]);
  ctx.lineTo(bottom[0], bottom[1]);
  ctx.lineTo(lowerLeft[0], lowerLeft[1]);
  ctx.lineTo(upperLeft[0], upperLeft[1]);
  ctx.closePath();
  ctx.stroke();

  // Internal refraction ridge bevels.
  ctx.strokeStyle = rgba(1.0, 0.85);
  ctx.lineWidth = 2.6;
  const edges: readonly (readonly [readonly [number, number], readonly [number, number]])[] = [
    [top, ridgeTop],
    [ridgeTop, ridgeBot],
    [ridgeBot, bottom],
    [upperRight, ridgeTop],
    [upperLeft, ridgeTop],
    [lowerRight, ridgeBot],
    [lowerLeft, ridgeBot],
  ];
  for (const [a, b] of edges) {
    ctx.beginPath();
    ctx.moveTo(a[0], a[1]);
    ctx.lineTo(b[0], b[1]);
    ctx.stroke();
  }

  // Pinpoint specular glints at top & upper-right crystal vertices.
  for (const [gx, gy, gr] of [
    [top[0], top[1] + 6, 18],
    [ridgeTop[0], ridgeTop[1], 22],
    [upperRight[0] - 4, upperRight[1], 14],
  ] as const) {
    radialGlow(ctx, gx, gy, gr, [
      [0.0, 1.0, 0.95],
      [0.45, 1.0, 0.35],
      [1.0, 1.0, 0.0],
    ]);
  }
  ctx.restore();
}

/** Tile 7: SMOKE_DAB — soft painterly Van Gogh swirl cloud/smoke dab with delicate edge falloff. */
function drawSmokeDab(ctx: CanvasRenderingContext2D): void {
  const rng = seeded(707);
  // Soft organic billowy base puff built from overlapping off-center cloud lobes.
  for (let i = 0; i < 14; i++) {
    const a = (i / 14) * Math.PI * 2 + rng() * 0.4;
    const dist = 12 + rng() * 38;
    const r = 42 + rng() * 32;
    const cx = Math.cos(a) * dist;
    const cy = Math.sin(a) * dist;
    const luma = 0.78 + rng() * 0.2;
    const alpha = 0.16 + rng() * 0.14;
    radialGlow(ctx, cx, cy, r, [
      [0.0, luma, alpha],
      [0.48, luma * 0.95, alpha * 0.65],
      [0.82, luma * 0.88, alpha * 0.16],
      [1.0, luma * 0.8, 0.0],
    ]);
  }

  // Swirling Van Gogh impasto curved brush ribbons woven through the cloud.
  ctx.save();
  ctx.lineCap = "round";
  for (let i = 0; i < 24; i++) {
    const spiralT = i / 24;
    const r = 14 + spiralT * 66;
    const a0 = spiralT * Math.PI * 5.2 + rng() * 0.5;
    const span = 0.55 + rng() * 0.65;
    const fade = 1 - spiralT * 0.75;
    ctx.strokeStyle = rgba(0.86 + rng() * 0.14, (0.14 + rng() * 0.14) * fade);
    ctx.lineWidth = 7 + (1 - spiralT) * 10 + rng() * 4;
    ctx.beginPath();
    ctx.arc((rng() - 0.5) * 10, (rng() - 0.5) * 10, r, a0, a0 + span);
    ctx.stroke();
  }

  // Soft circular envelope mask so outer edges drop cleanly to alpha=0 before r=118.
  ctx.globalCompositeOperation = "destination-in";
  radialGlow(ctx, 0, 0, 118, [
    [0.0, 1.0, 1.0],
    [0.52, 1.0, 0.92],
    [0.78, 1.0, 0.42],
    [0.94, 1.0, 0.06],
    [1.0, 1.0, 0.0],
  ]);
  ctx.restore();
}

/** Tile 8: SHOCK_RING — crisp concentric shockwave/sonic ripple ring with double harmonic wave & bristle breakups. */
function drawShockRing(ctx: CanvasRenderingContext2D): void {
  const rng = seeded(808);
  // Primary outer shockwave band with sharp outer leading crest & trailing interior falloff.
  const gOuter = ctx.createRadialGradient(0, 0, 56, 0, 0, 118);
  gOuter.addColorStop(0.0, rgba(0.8, 0.0));
  gOuter.addColorStop(0.32, rgba(0.9, 0.16));
  gOuter.addColorStop(0.6, rgba(1.0, 0.88));
  gOuter.addColorStop(0.7, rgba(1.0, 1.0));
  gOuter.addColorStop(0.82, rgba(0.95, 0.34));
  gOuter.addColorStop(0.95, rgba(0.85, 0.04));
  gOuter.addColorStop(1.0, rgba(0.8, 0.0));
  ctx.fillStyle = gOuter;
  ctx.beginPath();
  ctx.arc(0, 0, 118, 0, Math.PI * 2);
  ctx.fill();

  ctx.save();
  ctx.globalCompositeOperation = "lighter";
  // Secondary inner harmonic echo ring.
  const gInner = ctx.createRadialGradient(0, 0, 34, 0, 0, 74);
  gInner.addColorStop(0.0, rgba(0.85, 0.0));
  gInner.addColorStop(0.45, rgba(0.95, 0.14));
  gInner.addColorStop(0.68, rgba(1.0, 0.56));
  gInner.addColorStop(0.82, rgba(0.95, 0.18));
  gInner.addColorStop(1.0, rgba(0.85, 0.0));
  ctx.fillStyle = gInner;
  ctx.beginPath();
  ctx.arc(0, 0, 74, 0, Math.PI * 2);
  ctx.fill();

  // Painterly curved bristle energy arcs & harmonic breakups around the main crest.
  ctx.lineCap = "round";
  for (let i = 0; i < 28; i++) {
    const a0 = (i / 28) * Math.PI * 2 + (rng() - 0.5) * 0.14;
    const span = 0.14 + rng() * 0.24;
    const r = 90 + (rng() - 0.5) * 14;
    ctx.strokeStyle = rgba(1.0, 0.28 + rng() * 0.34);
    ctx.lineWidth = 2.0 + rng() * 3.8;
    ctx.beginPath();
    ctx.arc(0, 0, r, a0, a0 + span);
    ctx.stroke();
  }
  ctx.restore();
}

/** Tile 9: CLOCK_GEAR — ornate 8-tooth vintage brass clockwork cog with pierced spokes & inner star hub. */
function drawClockGear(ctx: CanvasRenderingContext2D): void {
  const teeth = 8;
  const tipR = 112;
  const rootR = 85;
  const innerRimR = 64;
  const hubR = 30;

  // Soft warm ambient halo under gear silhouette.
  radialGlow(ctx, 0, 0, 118, [
    [0.0, 0.9, 0.18],
    [0.72, 0.85, 0.14],
    [1.0, 0.8, 0.0],
  ]);

  // Outer cog body with 8 crisp trapezoidal gear teeth.
  const gMetal = ctx.createRadialGradient(-18, -22, 8, 0, 0, tipR);
  gMetal.addColorStop(0.0, rgba(1.0, 0.98));
  gMetal.addColorStop(0.55, rgba(0.9, 0.96));
  gMetal.addColorStop(0.88, rgba(0.76, 0.94));
  gMetal.addColorStop(1.0, rgba(0.95, 0.95));

  ctx.save();
  ctx.beginPath();
  for (let i = 0; i < teeth; i++) {
    const base = (i / teeth) * Math.PI * 2;
    const step = (Math.PI * 2) / teeth;
    const a0 = base - step * 0.24;
    const a1 = base - step * 0.15;
    const a2 = base + step * 0.15;
    const a3 = base + step * 0.24;
    const p0x = Math.cos(a0) * rootR;
    const p0y = Math.sin(a0) * rootR;
    if (i === 0) ctx.moveTo(p0x, p0y);
    else ctx.lineTo(p0x, p0y);
    ctx.lineTo(Math.cos(a1) * tipR, Math.sin(a1) * tipR);
    ctx.lineTo(Math.cos(a2) * tipR, Math.sin(a2) * tipR);
    ctx.lineTo(Math.cos(a3) * rootR, Math.sin(a3) * rootR);
  }
  ctx.closePath();

  // Carve out 4 pierced clockwork windows between spokes (evenodd winding).
  for (let i = 0; i < 4; i++) {
    const a0 = (i * Math.PI) / 2 + 0.22;
    const a1 = ((i + 1) * Math.PI) / 2 - 0.22;
    ctx.moveTo(Math.cos(a0) * innerRimR, Math.sin(a0) * innerRimR);
    ctx.arc(0, 0, innerRimR, a0, a1, false);
    ctx.lineTo(Math.cos(a1) * hubR, Math.sin(a1) * hubR);
    ctx.arc(0, 0, hubR, a1, a0, true);
    ctx.closePath();
  }
  // Small center axle pinhole.
  ctx.moveTo(10, 0);
  ctx.arc(0, 0, 10, 0, Math.PI * 2, true);

  ctx.fillStyle = gMetal;
  ctx.fill("evenodd");

  // Engraved recessed groove & beveled specular edge highlights.
  ctx.strokeStyle = rgba(1.0, 0.86);
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.arc(0, 0, 74, 0, Math.PI * 2);
  ctx.stroke();

  ctx.strokeStyle = rgba(1.0, 0.9);
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.arc(0, 0, hubR, 0, Math.PI * 2);
  ctx.stroke();

  // Inner embossed 4-point star hub detail.
  ctx.globalCompositeOperation = "lighter";
  for (let i = 0; i < 4; i++) {
    taperedRay(ctx, (i * Math.PI) / 2, 26, 4.5, 1.0, 0.72);
  }
  ctx.restore();
}

/** Tile 10: LIGHTNING_BOLT — organic jagged high-voltage forked electric discharge (horizontal) with plasma corona. */
function drawLightningBolt(ctx: CanvasRenderingContext2D): void {
  // Asymmetric chaotic midpoint-displaced primary plasma bolt (not a regular sawtooth!).
  const mainPts: readonly (readonly [number, number])[] = [
    [-116, 4],
    [-98, -2],
    [-84, 8],
    [-70, -14],
    [-58, -8],
    [-42, -26],
    [-29, -6],
    [-18, 12],
    [-4, 4],
    [9, 22],
    [22, -4],
    [35, -18],
    [48, -11],
    [64, 14],
    [79, 5],
    [94, -9],
    [106, -3],
    [116, 1],
  ];
  const branches: readonly (readonly (readonly [number, number])[])[] = [
    [[-42, -26], [-30, -48], [-16, -54], [-2, -74], [12, -84]],
    [[-30, -48], [-44, -66], [-38, -82]],
    [[9, 22], [20, 44], [38, 52], [50, 74], [64, 84]],
    [[20, 44], [6, 62], [-6, 78]],
    [[35, -18], [52, -40], [66, -42], [82, -62]],
    [[-70, -14], [-58, -36], [-64, -52]],
    [[-18, 12], [-34, 34], [-26, 52], [-40, 68]],
    [[64, 14], [80, 36], [96, 42]],
  ];

  const tracePath = (pts: readonly (readonly [number, number])[]): void => {
    ctx.beginPath();
    ctx.moveTo(pts[0][0], pts[0][1]);
    for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]);
  };

  ctx.save();
  ctx.lineCap = "round";
  ctx.lineJoin = "miter";

  // Soft wide electric plasma corona along main bolt.
  const gMain = ctx.createLinearGradient(-118, 0, 118, 0);
  gMain.addColorStop(0.0, rgba(0.85, 0.0));
  gMain.addColorStop(0.08, rgba(0.95, 0.28));
  gMain.addColorStop(0.5, rgba(1.0, 0.42));
  gMain.addColorStop(0.92, rgba(0.95, 0.28));
  gMain.addColorStop(1.0, rgba(0.85, 0.0));
  ctx.strokeStyle = gMain;
  ctx.lineWidth = 26;
  tracePath(mainPts);
  ctx.stroke();

  ctx.globalCompositeOperation = "lighter";
  // Mid plasma sheath.
  ctx.strokeStyle = gMain;
  ctx.lineWidth = 10;
  tracePath(mainPts);
  ctx.stroke();

  // Fractal forked lightning offshoots (corona + razor-thin crisp discharge arcs).
  for (const branch of branches) {
    const last = branch[branch.length - 1];
    const gb = ctx.createLinearGradient(branch[0][0], branch[0][1], last[0], last[1]);
    gb.addColorStop(0.0, rgba(1.0, 0.78));
    gb.addColorStop(0.55, rgba(0.92, 0.34));
    gb.addColorStop(1.0, rgba(0.85, 0.0));
    ctx.strokeStyle = gb;
    ctx.lineWidth = 6.5;
    tracePath(branch);
    ctx.stroke();

    ctx.strokeStyle = gb;
    ctx.lineWidth = 2.0;
    tracePath(branch);
    ctx.stroke();
  }

  // Razor-sharp white-hot central filament.
  const gCore = ctx.createLinearGradient(-116, 0, 116, 0);
  gCore.addColorStop(0.0, rgba(1.0, 0.0));
  gCore.addColorStop(0.06, rgba(1.0, 1.0));
  gCore.addColorStop(0.94, rgba(1.0, 1.0));
  gCore.addColorStop(1.0, rgba(1.0, 0.0));
  ctx.strokeStyle = gCore;
  ctx.lineWidth = 3.2;
  tracePath(mainPts);
  ctx.stroke();

  // Crackling plasma bursts at key discharge fork junctions.
  for (const [jx, jy] of [[-42, -26], [-18, 12], [9, 22], [35, -18], [64, 14]] as const) {
    radialGlow(ctx, jx, jy, 15, [
      [0.0, 1.0, 0.82],
      [0.45, 0.96, 0.28],
      [1.0, 0.9, 0.0],
    ]);
  }
  ctx.restore();
}

/** Tile 11: CONFETTI_DIAMOND — painted toy-tin beveled diamond/ribbon flake with crisp specular edge. */
function drawConfettiDiamond(ctx: CanvasRenderingContext2D): void {
  const rng = seeded(1111);
  // Crisp slightly bowed toy-tin kite-diamond flake.
  const traceDiamond = (sx: number, sy: number): void => {
    ctx.beginPath();
    ctx.moveTo(0, -104 * sy);
    ctx.quadraticCurveTo(46 * sx, -42 * sy, 76 * sx, 0);
    ctx.quadraticCurveTo(44 * sx, 46 * sy, 0, 104 * sy);
    ctx.quadraticCurveTo(-44 * sx, 46 * sy, -76 * sx, 0);
    ctx.quadraticCurveTo(-46 * sx, -42 * sy, 0, -104 * sy);
    ctx.closePath();
  };

  // Metallic painted tin base gradient with diagonal sheen.
  const gTin = ctx.createLinearGradient(-72, -88, 72, 88);
  gTin.addColorStop(0.0, rgba(0.92, 0.98));
  gTin.addColorStop(0.32, rgba(0.76, 0.98));
  gTin.addColorStop(0.5, rgba(1.0, 1.0));
  gTin.addColorStop(0.68, rgba(0.78, 0.98));
  gTin.addColorStop(1.0, rgba(0.64, 0.96));
  ctx.fillStyle = gTin;
  traceDiamond(1.0, 1.0);
  ctx.fill();

  // Subtle painted brush grain clipped inside diamond.
  ctx.save();
  traceDiamond(0.96, 0.96);
  ctx.clip();
  ctx.lineCap = "round";
  for (let i = 0; i < 16; i++) {
    const y = -90 + i * 12 + (rng() - 0.5) * 6;
    ctx.strokeStyle = rgba(0.85 + rng() * 0.15, 0.14);
    ctx.lineWidth = 3 + rng() * 4;
    ctx.beginPath();
    ctx.moveTo(-80, y - 24);
    ctx.lineTo(80, y + 24);
    ctx.stroke();
  }
  ctx.restore();

  // Raised stamped tin bevel rim & bright central diamond crease.
  ctx.strokeStyle = rgba(1.0, 0.96);
  ctx.lineWidth = 5.0;
  traceDiamond(0.9, 0.9);
  ctx.stroke();

  ctx.strokeStyle = rgba(1.0, 0.72);
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.moveTo(0, -90);
  ctx.lineTo(0, 90);
  ctx.stroke();
}

/** Tile 12: BEAM_CORE — horizontal super-bright plasma filament core with elliptical atmospheric falloff. */
function drawBeamCore(ctx: CanvasRenderingContext2D): void {
  const rng = seeded(1212);
  // Elliptical atmospheric glow envelope (zero rectangular corners!).
  ctx.save();
  ctx.scale(1.0, 0.62);
  radialGlow(ctx, 0, 0, 116, [
    [0.0, 1.0, 0.95],
    [0.24, 0.98, 0.65],
    [0.52, 0.92, 0.26],
    [0.82, 0.84, 0.06],
    [1.0, 0.75, 0.0],
  ]);
  ctx.restore();

  // Razor-hot central horizontal plasma core tapering smoothly to needle tips at x=+-116.
  ctx.save();
  ctx.globalCompositeOperation = "lighter";
  const drawSpine = (halfW: number, halfH: number, alpha: number): void => {
    const g = ctx.createLinearGradient(-halfW, 0, halfW, 0);
    g.addColorStop(0.0, rgba(1.0, 0.0));
    g.addColorStop(0.16, rgba(1.0, alpha * 0.88));
    g.addColorStop(0.5, rgba(1.0, alpha));
    g.addColorStop(0.84, rgba(1.0, alpha * 0.88));
    g.addColorStop(1.0, rgba(1.0, 0.0));
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(-halfW, 0);
    ctx.quadraticCurveTo(0, -halfH, halfW, 0);
    ctx.quadraticCurveTo(0, halfH, -halfW, 0);
    ctx.closePath();
    ctx.fill();
  };
  drawSpine(118, 28, 0.78);
  drawSpine(116, 13, 0.98);
  drawSpine(112, 5.5, 1.0);

  // Fine longitudinal plasma filament streaks along the beam spine.
  ctx.lineCap = "round";
  for (let i = 0; i < 10; i++) {
    const y = (rng() - 0.5) * 18;
    const x0 = -98 + rng() * 34;
    const x1 = 36 + rng() * 62;
    const gLine = ctx.createLinearGradient(x0, y, x1, y);
    gLine.addColorStop(0, rgba(1.0, 0.0));
    gLine.addColorStop(0.3, rgba(1.0, 0.26));
    gLine.addColorStop(0.7, rgba(1.0, 0.26));
    gLine.addColorStop(1, rgba(1.0, 0.0));
    ctx.strokeStyle = gLine;
    ctx.lineWidth = 1.6 + rng() * 2.0;
    ctx.beginPath();
    ctx.moveTo(x0, y);
    ctx.quadraticCurveTo((x0 + x1) * 0.5, y + (rng() - 0.5) * 3, x1, y);
    ctx.stroke();
  }
  ctx.restore();
}

/** Tile 13: FIREFLY_BOKEH — nursery-star glowing bokeh orb with twinkling halo ring. */
function drawFireflyBokeh(ctx: CanvasRenderingContext2D): void {
  // Soft luminous atmosphere + creamy bokeh disc + brighter optical rim.
  radialGlow(ctx, 0, 0, 118, [
    [0.0, 1.0, 0.92],
    [0.24, 0.98, 0.72],
    [0.44, 0.92, 0.42],
    [0.58, 0.98, 0.62],
    [0.66, 1.0, 0.74],
    [0.74, 0.9, 0.28],
    [0.88, 0.8, 0.06],
    [1.0, 0.7, 0.0],
  ]);

  ctx.save();
  ctx.globalCompositeOperation = "lighter";
  // Crisp delicate twinkling bokeh rim ring.
  ctx.strokeStyle = rgba(1.0, 0.55);
  ctx.lineWidth = 3.2;
  ctx.beginPath();
  ctx.arc(0, 0, 74, 0, Math.PI * 2);
  ctx.stroke();

  // Twinkling miniature 4-point nursery star nestled slightly off-center.
  ctx.translate(-14, -14);
  for (let i = 0; i < 4; i++) {
    taperedRay(ctx, (i * Math.PI) / 2, 34, 4.2, 1.0, 0.9);
  }
  radialGlow(ctx, 0, 0, 14, [
    [0.0, 1.0, 1.0],
    [0.5, 1.0, 0.65],
    [1.0, 1.0, 0.0],
  ]);
  ctx.restore();
}

/** Tile 14: KALEIDOSCOPE_HEX — cracked octagonal mirrored prism crystal halo with internal refraction lines. */
function drawKaleidoscopeHex(ctx: CanvasRenderingContext2D): void {
  const sides = 8;
  const outerR = 104;
  const innerR = 64;

  // Luminous prism mist halo.
  radialGlow(ctx, 0, 0, 116, [
    [0.0, 0.95, 0.48],
    [0.36, 0.9, 0.26],
    [0.68, 0.95, 0.22],
    [0.9, 0.85, 0.06],
    [1.0, 0.8, 0.0],
  ]);

  const ringPoints = (r: number, rot: number): [number, number][] =>
    Array.from({ length: sides }, (_, i) => {
      const a = (i / sides) * Math.PI * 2 + rot;
      return [Math.cos(a) * r, Math.sin(a) * r];
    });

  const outer = ringPoints(outerR, Math.PI / 8);
  const inner = ringPoints(innerR, 0);

  // Alternating faceted mirror segments between outer & inner octagons.
  for (let i = 0; i < sides; i++) {
    const j = (i + 1) % sides;
    const luma = i % 2 === 0 ? 0.92 : 0.68;
    const alpha = i % 2 === 0 ? 0.48 : 0.3;
    ctx.fillStyle = rgba(luma, alpha);
    ctx.beginPath();
    ctx.moveTo(outer[i][0], outer[i][1]);
    ctx.lineTo(outer[j][0], outer[j][1]);
    ctx.lineTo(inner[j][0], inner[j][1]);
    ctx.lineTo(inner[i][0], inner[i][1]);
    ctx.closePath();
    ctx.fill();
  }

  ctx.save();
  ctx.globalCompositeOperation = "lighter";
  ctx.lineJoin = "miter";

  // Crisp outer & inner mirrored crystal rings.
  const traceLoop = (pts: readonly [number, number][]): void => {
    ctx.beginPath();
    ctx.moveTo(pts[0][0], pts[0][1]);
    for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]);
    ctx.closePath();
  };

  ctx.strokeStyle = rgba(1.0, 0.94);
  ctx.lineWidth = 4.2;
  traceLoop(outer);
  ctx.stroke();

  ctx.strokeStyle = rgba(1.0, 0.82);
  ctx.lineWidth = 3.0;
  traceLoop(inner);
  ctx.stroke();

  // Internal crystal fracture & refraction lines connecting outer to inner & center.
  ctx.strokeStyle = rgba(0.98, 0.62);
  ctx.lineWidth = 2.0;
  for (let i = 0; i < sides; i++) {
    const j = (i + 1) % sides;
    ctx.beginPath();
    ctx.moveTo(outer[i][0], outer[i][1]);
    ctx.lineTo(inner[i][0], inner[i][1]);
    ctx.lineTo(outer[j][0], outer[j][1]);
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(inner[i][0], inner[i][1]);
    ctx.lineTo(inner[i][0] * 0.36, inner[i][1] * 0.36);
    ctx.stroke();

    // Specular corner sparkle at every outer vertex.
    radialGlow(ctx, outer[i][0], outer[i][1], 12, [
      [0.0, 1.0, 0.9],
      [0.5, 1.0, 0.32],
      [1.0, 1.0, 0.0],
    ]);
  }

  // Luminous central prism core glint.
  radialGlow(ctx, 0, 0, 32, [
    [0.0, 1.0, 0.95],
    [0.45, 0.96, 0.42],
    [1.0, 0.9, 0.0],
  ]);
  ctx.restore();
}

/** Tile 15: STARLIGHT_MOTE — swirling Van Gogh celestial dust mote with unified tapered spiral tail. */
function drawStarlightMote(ctx: CanvasRenderingContext2D): void {
  const rng = seeded(1515);
  // Single unified parametric spiral curve for BOTH the soft glow ribbon and Van Gogh brush dashes.
  const spiralPoint = (t: number): readonly [number, number, number] => {
    const angle = -0.55 + t * Math.PI * 1.48;
    const rad = 46 + t * 44;
    const x = -6 + Math.cos(angle) * rad;
    const y = 4 + Math.sin(angle) * rad;
    return [x, y, angle];
  };

  ctx.save();
  ctx.lineCap = "round";

  // Smoothly tapered soft luminous swirl wake along exact spiral curve (zero blunt ends!).
  const segs = 36;
  for (let i = 0; i < segs; i++) {
    const t0 = i / segs;
    const t1 = (i + 1) / segs;
    const [x0, y0] = spiralPoint(t0);
    const [x1, y1] = spiralPoint(t1);
    const fade = Math.pow(1 - t0, 1.45);
    ctx.strokeStyle = rgba(0.95, 0.36 * fade);
    ctx.lineWidth = 22 * fade + 1.2;
    ctx.beginPath();
    ctx.moveTo(x0, y0);
    ctx.lineTo(x1, y1);
    ctx.stroke();
  }

  // Layered painterly swirling Van Gogh brush dashes & twinkling dust flecks along the same spiral.
  ctx.globalCompositeOperation = "lighter";
  const samples = 24;
  for (let i = 0; i < samples; i++) {
    const t = i / (samples - 1);
    const [cx, cy, angle] = spiralPoint(t);
    const tx = -Math.sin(angle);
    const ty = Math.cos(angle);
    const nx = Math.cos(angle);
    const ny = Math.sin(angle);
    const jitter = (rng() - 0.5) * 9 * (1 - t * 0.4);
    const px = cx + nx * jitter;
    const py = cy + ny * jitter;
    const fade = Math.pow(1 - t, 1.2);
    const len = fade * (14 + rng() * 9);
    ctx.strokeStyle = rgba(0.98, fade * (0.48 + rng() * 0.34));
    ctx.lineWidth = fade * (5.2 + rng() * 3.2) + 0.8;
    ctx.beginPath();
    ctx.moveTo(px - tx * len * 0.5, py - ty * len * 0.5);
    ctx.lineTo(px + tx * len * 0.5, py + ty * len * 0.5);
    ctx.stroke();

    if (i % 3 === 1 && t > 0.15) {
      radialGlow(ctx, px + nx * (rng() - 0.5) * 14, py + ny * (rng() - 0.5) * 14, 6 + fade * 6, [
        [0.0, 1.0, 0.72 * fade],
        [0.5, 0.92, 0.22 * fade],
        [1.0, 0.85, 0.0],
      ]);
    }
  }

  // Blazing celestial star head anchored cleanly at spiral start (t = 0).
  const [headX, headY] = spiralPoint(0);
  radialGlow(ctx, headX, headY, 46, [
    [0.0, 1.0, 1.0],
    [0.24, 1.0, 0.9],
    [0.56, 0.94, 0.34],
    [1.0, 0.85, 0.0],
  ]);
  ctx.translate(headX, headY);
  for (let i = 0; i < 4; i++) {
    taperedRay(ctx, (i * Math.PI) / 2 + 0.22, 44, 4.8, 1.0, 0.95);
  }
  ctx.restore();
}

const TILE_DRAWERS: readonly ((ctx: CanvasRenderingContext2D) => void)[] = [
  drawGlowOrb,
  drawStar4,
  drawStar8,
  drawFlameWisp,
  drawSparkStreak,
  drawCrescentArc,
  drawPrismShard,
  drawSmokeDab,
  drawShockRing,
  drawClockGear,
  drawLightningBolt,
  drawConfettiDiamond,
  drawBeamCore,
  drawFireflyBokeh,
  drawKaleidoscopeHex,
  drawStarlightMote,
];

function buildAtlasTexture(): THREE.Texture {
  const surface = createCanvas2d(ATLAS_SIZE, ATLAS_SIZE);
  if (!surface) return makeFallbackTexture();
  const { canvas, ctx } = surface;
  ctx.clearRect(0, 0, ATLAS_SIZE, ATLAS_SIZE);

  for (let i = 0; i < TILE_DRAWERS.length; i++) {
    const col = i % ATLAS_TILES_U;
    const row = Math.floor(i / ATLAS_TILES_U);
    const ox = col * TILE_SIZE;
    const oy = row * TILE_SIZE;
    ctx.save();
    ctx.beginPath();
    ctx.rect(ox, oy, TILE_SIZE, TILE_SIZE);
    ctx.clip();
    ctx.translate(ox + TILE_SIZE * 0.5, oy + TILE_SIZE * 0.5);
    TILE_DRAWERS[i](ctx);
    ctx.restore();
  }

  return configureCanvasTexture(canvas);
}

/**
 * 1x1 seamless glowing brushstroke ribbon texture (`256x64`) for `TrailBatch`.
 * `u=0` (left) is the oldest tail vertex; `u=1` (right) is the newest leading head.
 * `v=0..1` spans ribbon width with incandescent core at `v=0.5` and zero-alpha feathery vertical edges.
 */
function buildTrailTexture(): THREE.Texture {
  const surface = createCanvas2d(TRAIL_WIDTH, TRAIL_HEIGHT);
  if (!surface) return makeFallbackTexture();
  const { canvas, ctx } = surface;
  const rng = seeded(4096);
  ctx.clearRect(0, 0, TRAIL_WIDTH, TRAIL_HEIGHT);

  // Base silky vertical core-to-feather glow spanning the full ribbon.
  const gVert = ctx.createLinearGradient(0, 0, 0, TRAIL_HEIGHT);
  gVert.addColorStop(0.0, rgba(0.75, 0.0));
  gVert.addColorStop(0.14, rgba(0.86, 0.14));
  gVert.addColorStop(0.32, rgba(0.95, 0.56));
  gVert.addColorStop(0.45, rgba(1.0, 0.96));
  gVert.addColorStop(0.5, rgba(1.0, 1.0));
  gVert.addColorStop(0.55, rgba(1.0, 0.96));
  gVert.addColorStop(0.68, rgba(0.95, 0.56));
  gVert.addColorStop(0.86, rgba(0.86, 0.14));
  gVert.addColorStop(1.0, rgba(0.75, 0.0));
  ctx.fillStyle = gVert;
  ctx.fillRect(0, 0, TRAIL_WIDTH, TRAIL_HEIGHT);

  // Subtle painterly brushstroke streak modulation along U so ribbons feel handcrafted & luminous.
  ctx.save();
  ctx.globalCompositeOperation = "lighter";
  ctx.lineCap = "round";
  for (let i = 0; i < 24; i++) {
    const y = TRAIL_HEIGHT * 0.5 + (rng() - 0.5) * (TRAIL_HEIGHT * 0.42);
    const x0 = rng() * (TRAIL_WIDTH * 0.55);
    const len = 36 + rng() * 110;
    const x1 = Math.min(TRAIL_WIDTH - 4, x0 + len);
    const distNorm = Math.abs(y - TRAIL_HEIGHT * 0.5) / (TRAIL_HEIGHT * 0.25);
    const alpha = (0.14 + rng() * 0.16) * Math.max(0.2, 1 - distNorm * 0.7);
    const gStroke = ctx.createLinearGradient(x0, y, x1, y);
    gStroke.addColorStop(0.0, rgba(0.95, 0.0));
    gStroke.addColorStop(0.3, rgba(1.0, alpha));
    gStroke.addColorStop(0.75, rgba(1.0, alpha * 0.9));
    gStroke.addColorStop(1.0, rgba(0.95, 0.0));
    ctx.strokeStyle = gStroke;
    ctx.lineWidth = 1.4 + rng() * 2.6;
    ctx.beginPath();
    ctx.moveTo(x0, y);
    ctx.quadraticCurveTo((x0 + x1) * 0.5, y + (rng() - 0.5) * 2.4, x1, y);
    ctx.stroke();
  }

  // Hot streamlined incandescent core boost near leading tip (no vertical bulge).
  const gTip = ctx.createLinearGradient(TRAIL_WIDTH - 48, 0, TRAIL_WIDTH - 2, 0);
  gTip.addColorStop(0.0, rgba(1.0, 0.0));
  gTip.addColorStop(0.6, rgba(1.0, 0.42));
  gTip.addColorStop(1.0, rgba(1.0, 0.0));
  ctx.fillStyle = gTip;
  ctx.fillRect(TRAIL_WIDTH - 48, TRAIL_HEIGHT * 0.38, 46, TRAIL_HEIGHT * 0.24);

  // Longitudinal alpha envelope: feathery tail taper at u=0, full ribbon body, silky rounded tip at u=1.
  ctx.globalCompositeOperation = "destination-in";
  const gLon = ctx.createLinearGradient(0, 0, TRAIL_WIDTH, 0);
  gLon.addColorStop(0.0, rgba(1.0, 0.0));
  gLon.addColorStop(0.14, rgba(1.0, 0.78));
  gLon.addColorStop(0.3, rgba(1.0, 1.0));
  gLon.addColorStop(0.92, rgba(1.0, 1.0));
  gLon.addColorStop(0.98, rgba(1.0, 0.55));
  gLon.addColorStop(1.0, rgba(1.0, 0.0));
  ctx.fillStyle = gLon;
  ctx.fillRect(0, 0, TRAIL_WIDTH, TRAIL_HEIGHT);
  ctx.restore();

  return configureCanvasTexture(canvas);
}

// ---------- Sculpted Indexed 3D BufferGeometry Builders (~1m unit scale) ----------

interface MeshBuilder {
  readonly pos: number[];
  readonly norm: number[];
  readonly uv: number[];
  readonly idx: number[];
  addVert(x: number, y: number, z: number, nx: number, ny: number, nz: number, u: number, v: number): number;
  addTri(a: number, b: number, c: number): void;
  addFlatTri(
    ax: number, ay: number, az: number,
    bx: number, by: number, bz: number,
    cx: number, cy: number, cz: number,
    ua: number, va: number, ub: number, vb: number, uc: number, vc: number,
  ): void;
  addFlatQuad(
    ax: number, ay: number, az: number,
    bx: number, by: number, bz: number,
    cx: number, cy: number, cz: number,
    dx: number, dy: number, dz: number,
  ): void;
  build(): THREE.BufferGeometry;
}

function createMeshBuilder(): MeshBuilder {
  const pos: number[] = [];
  const norm: number[] = [];
  const uv: number[] = [];
  const idx: number[] = [];

  const addVert = (x: number, y: number, z: number, nx: number, ny: number, nz: number, u: number, v: number): number => {
    const len = Math.hypot(nx, ny, nz);
    const inv = len > 1e-6 ? 1 / len : 0;
    const index = pos.length / 3;
    pos.push(x, y, z);
    norm.push(len > 1e-6 ? nx * inv : 0, len > 1e-6 ? ny * inv : 1, len > 1e-6 ? nz * inv : 0);
    uv.push(u, v);
    return index;
  };

  const addTri = (a: number, b: number, c: number): void => {
    idx.push(a, b, c);
  };

  const addFlatTri = (
    ax: number, ay: number, az: number,
    bx: number, by: number, bz: number,
    cx: number, cy: number, cz: number,
    ua: number, va: number, ub: number, vb: number, uc: number, vc: number,
  ): void => {
    const abx = bx - ax, aby = by - ay, abz = bz - az;
    const acx = cx - ax, acy = cy - ay, acz = cz - az;
    const nx = aby * acz - abz * acy;
    const ny = abz * acx - abx * acz;
    const nz = abx * acy - aby * acx;
    const i0 = addVert(ax, ay, az, nx, ny, nz, ua, va);
    const i1 = addVert(bx, by, bz, nx, ny, nz, ub, vb);
    const i2 = addVert(cx, cy, cz, nx, ny, nz, uc, vc);
    idx.push(i0, i1, i2);
  };

  const addFlatQuad = (
    ax: number, ay: number, az: number,
    bx: number, by: number, bz: number,
    cx: number, cy: number, cz: number,
    dx: number, dy: number, dz: number,
  ): void => {
    const abx = bx - ax, aby = by - ay, abz = bz - az;
    const acx = cx - ax, acy = cy - ay, acz = cz - az;
    const nx = aby * acz - abz * acy;
    const ny = abz * acx - abx * acz;
    const nz = abx * acy - aby * acx;
    const i0 = addVert(ax, ay, az, nx, ny, nz, 0, 0);
    const i1 = addVert(bx, by, bz, nx, ny, nz, 1, 0);
    const i2 = addVert(cx, cy, cz, nx, ny, nz, 1, 1);
    const i3 = addVert(dx, dy, dz, nx, ny, nz, 0, 1);
    idx.push(i0, i1, i2, i0, i2, i3);
  };

  const build = (): THREE.BufferGeometry => {
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
    geo.setAttribute("normal", new THREE.Float32BufferAttribute(norm, 3));
    geo.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
    geo.setIndex(idx);
    geo.computeBoundingBox();
    geo.computeBoundingSphere();
    return geo;
  };

  return { pos, norm, uv, idx, addVert, addTri, addFlatTri, addFlatQuad, build };
}

/**
 * Sculpted curved 3D sickle/crescent moon-blade (~1m diameter, curved in XY plane).
 * Razor-tapered horns at both ends, raised central ridge on +Z/-Z, sharp cutting edge on outer arc.
 */
function buildCrescentBladeGeometry(): THREE.BufferGeometry {
  const b = createMeshBuilder();
  const segments = 18;
  const arcHalf = Math.PI * 0.66;
  const outerR = 0.48;
  const centerShiftX = -0.1;

  // For each ring along the arc, 4 cross-section vertices: outer edge, front ridge, inner edge, back ridge.
  const rings: number[][] = [];
  for (let i = 0; i <= segments; i++) {
    const t = i / segments;
    const theta = -arcHalf + t * (arcHalf * 2);
    const cos = Math.cos(theta);
    const sin = Math.sin(theta);

    // Smooth crescent taper: widest at center (t=0.5), razor needle tips at t=0 and t=1.
    const profile = Math.pow(Math.sin(t * Math.PI), 0.78);
    const width = 0.22 * profile;
    const ridgeZ = 0.052 * profile;

    const rOuter = outerR;
    const rMid = outerR - width * 0.42;
    const rInner = outerR - width;

    const ox = centerShiftX + cos * rOuter;
    const oy = sin * rOuter;
    const mx = centerShiftX + cos * rMid;
    const my = sin * rMid;
    const ix = centerShiftX + cos * rInner;
    const iy = sin * rInner;

    const vOuter = b.addVert(ox, oy, 0, cos, sin, 0, t, 1.0);
    const vFront = b.addVert(mx, my, ridgeZ, cos * 0.25, sin * 0.25, 1, t, 0.5);
    const vInner = b.addVert(ix, iy, 0, -cos, -sin, 0, t, 0.0);
    const vBack = b.addVert(mx, my, -ridgeZ, cos * 0.25, sin * 0.25, -1, t, 0.5);
    rings.push([vOuter, vFront, vInner, vBack]);
  }

  for (let i = 0; i < segments; i++) {
    const r0 = rings[i];
    const r1 = rings[i + 1];
    for (let k = 0; k < 4; k++) {
      const kn = (k + 1) % 4;
      b.addTri(r0[k], r1[k], r1[kn]);
      b.addTri(r0[k], r1[kn], r0[kn]);
    }
  }

  return b.build();
}

/**
 * Helper: swept closed 3D ring in XY plane with arbitrary closed cross-section profile `[(dr, dz, nr, nz), ...]`.
 */
function addSweptRing(
  b: MeshBuilder,
  majorR: number,
  segments: number,
  profile: readonly (readonly [number, number, number, number])[],
): void {
  const nProf = profile.length;
  const ringIds: number[][] = [];
  for (let i = 0; i <= segments; i++) {
    const u = i / segments;
    const a = u * Math.PI * 2;
    const cos = Math.cos(a);
    const sin = Math.sin(a);
    const ids: number[] = [];
    for (let p = 0; p < nProf; p++) {
      const [dr, dz, nr, nz] = profile[p];
      const r = majorR + dr;
      ids.push(b.addVert(cos * r, sin * r, dz, cos * nr, sin * nr, nz, u, p / nProf));
    }
    ringIds.push(ids);
  }
  for (let i = 0; i < segments; i++) {
    const r0 = ringIds[i];
    const r1 = ringIds[i + 1];
    for (let p = 0; p < nProf; p++) {
      const pn = (p + 1) % nProf;
      b.addTri(r0[p], r1[p], r1[pn]);
      b.addTri(r0[p], r1[pn], r0[pn]);
    }
  }
}

/**
 * Sleek beveled 3D brass orrery/astrolabe ring with 4 cardinal sight-tick lugs (~1m diameter, XY plane, axis +Z).
 */
function buildAstrolabeRingGeometry(): THREE.BufferGeometry {
  const b = createMeshBuilder();
  const majorR = 0.44;
  const rx = 0.042;
  const rz = 0.036;

  // Beveled 6-sided machined brass ring cross-section.
  const profile: readonly (readonly [number, number, number, number])[] = [
    [rx, 0, 1, 0],
    [rx * 0.55, rz, 0.5, 0.86],
    [-rx * 0.55, rz, -0.5, 0.86],
    [-rx, 0, -1, 0],
    [-rx * 0.55, -rz, -0.5, -0.86],
    [rx * 0.55, -rz, 0.5, -0.86],
  ];
  addSweptRing(b, majorR, 32, profile);

  // 4 sculpted cardinal astronomical sight-tick lugs protruding at 0, 90, 180, 270 deg.
  const rBase = majorR + rx * 0.72;
  const rTip = 0.53;
  const halfW = 0.034;
  const halfZ = 0.028;

  for (let i = 0; i < 4; i++) {
    const a = (i * Math.PI) / 2;
    const c = Math.cos(a);
    const s = Math.sin(a);
    const tx = -s;
    const ty = c;

    const tipX = c * rTip;
    const tipY = s * rTip;
    const bx = c * rBase;
    const by = s * rBase;

    const pL = [bx + tx * halfW, by + ty * halfW, 0] as const;
    const pR = [bx - tx * halfW, by - ty * halfW, 0] as const;
    const pF = [bx, by, halfZ] as const;
    const pB = [bx, by, -halfZ] as const;

    // 4 faceted pyramid faces converging to crisp cardinal sight pointer.
    b.addFlatTri(pL[0], pL[1], pL[2], pF[0], pF[1], pF[2], tipX, tipY, 0, 0, 0, 0.5, 0, 0.5, 1);
    b.addFlatTri(pF[0], pF[1], pF[2], pR[0], pR[1], pR[2], tipX, tipY, 0, 0.5, 0, 1, 0, 0.5, 1);
    b.addFlatTri(pR[0], pR[1], pR[2], pB[0], pB[1], pB[2], tipX, tipY, 0, 1, 0, 0.5, 0, 0.5, 1);
    b.addFlatTri(pB[0], pB[1], pB[2], pL[0], pL[1], pL[2], tipX, tipY, 0, 0.5, 0, 0, 0, 0.5, 1);
  }

  return b.build();
}

/**
 * Helper: extruded rectangular prism aligned along angle `a` from `r0` to `r1` with width `w` and thickness `thick`.
 */
function addRadialBar(
  b: MeshBuilder,
  angle: number,
  r0: number,
  r1: number,
  halfW0: number,
  halfW1: number,
  halfZ: number,
): void {
  const c = Math.cos(angle);
  const s = Math.sin(angle);
  const tx = -s;
  const ty = c;

  const p00f: readonly [number, number, number] = [c * r0 - tx * halfW0, s * r0 - ty * halfW0, halfZ];
  const p01f: readonly [number, number, number] = [c * r0 + tx * halfW0, s * r0 + ty * halfW0, halfZ];
  const p11f: readonly [number, number, number] = [c * r1 + tx * halfW1, s * r1 + ty * halfW1, halfZ];
  const p10f: readonly [number, number, number] = [c * r1 - tx * halfW1, s * r1 - ty * halfW1, halfZ];

  const p00b: readonly [number, number, number] = [p00f[0], p00f[1], -halfZ];
  const p01b: readonly [number, number, number] = [p01f[0], p01f[1], -halfZ];
  const p11b: readonly [number, number, number] = [p11f[0], p11f[1], -halfZ];
  const p10b: readonly [number, number, number] = [p10f[0], p10f[1], -halfZ];

  // Front & back faces.
  b.addFlatQuad(...p00f, ...p10f, ...p11f, ...p01f);
  b.addFlatQuad(...p01b, ...p11b, ...p10b, ...p00b);
  // Left & right side walls.
  b.addFlatQuad(...p00b, ...p10b, ...p10f, ...p00f);
  b.addFlatQuad(...p01f, ...p11f, ...p11b, ...p01b);
  // Outer cap.
  b.addFlatQuad(...p10f, ...p10b, ...p11b, ...p11f);
}

/**
 * Sculpted 8-tooth 3D clockwork cogwheel with pierced rim, 4 spokes & raised central hub (~1m diameter, XY plane, axis +Z).
 */
function buildClockGearGeometry(): THREE.BufferGeometry {
  const b = createMeshBuilder();
  const halfZ = 0.044;

  // 1. Pierced outer wheel rim (rectangular beveled cross-section, innerR=0.29, outerR=0.39).
  const rimProfile: readonly (readonly [number, number, number, number])[] = [
    [0.05, halfZ, 0.7, 0.7],
    [-0.05, halfZ, -0.7, 0.7],
    [-0.05, -halfZ, -0.7, -0.7],
    [0.05, -halfZ, 0.7, -0.7],
  ];
  addSweptRing(b, 0.34, 24, rimProfile);

  // 2. 8 sculpted trapezoidal involute-style gear teeth around perimeter (r=0.38..0.50).
  const teeth = 8;
  for (let i = 0; i < teeth; i++) {
    const a = (i / teeth) * Math.PI * 2;
    addRadialBar(b, a, 0.375, 0.5, 0.068, 0.042, halfZ * 0.96);
  }

  // 3. 4 vintage clockwork spokes connecting hub to inner rim.
  for (let i = 0; i < 4; i++) {
    const a = (i * Math.PI) / 2;
    addRadialBar(b, a, 0.11, 0.31, 0.036, 0.028, halfZ * 0.74);
  }

  // 4. Raised pierced central brass hub collar (r=0.055..0.145, slightly proud of the wheel).
  const hubZ = halfZ * 1.38;
  const hubProfile: readonly (readonly [number, number, number, number])[] = [
    [0.045, hubZ, 0.7, 0.7],
    [-0.045, hubZ, -0.7, 0.7],
    [-0.045, -hubZ, -0.7, -0.7],
    [0.045, -hubZ, 0.7, -0.7],
  ];
  addSweptRing(b, 0.1, 16, hubProfile);

  return b.build();
}

/**
 * Faceted asymmetric diamond/octahedral mirror crystal shard (~1m tall along Y, flattened reflective face along +Z).
 */
function buildMirrorPrismGeometry(): THREE.BufferGeometry {
  const b = createMeshBuilder();
  const top: readonly [number, number, number] = [0.02, 0.51, 0.0];
  const bot: readonly [number, number, number] = [-0.03, -0.49, 0.0];

  // Asymmetric 6-point crystal girdle slightly flattened in Z like a broken mirror prism.
  const girdle: readonly (readonly [number, number, number])[] = [
    [0.27, 0.06, 0.02],
    [0.14, 0.12, 0.13],
    [-0.16, 0.09, 0.12],
    [-0.26, -0.04, 0.01],
    [-0.13, -0.1, -0.12],
    [0.15, -0.08, -0.13],
  ];

  const n = girdle.length;
  for (let i = 0; i < n; i++) {
    const a = girdle[i];
    const c = girdle[(i + 1) % n];
    const u0 = i / n;
    const u1 = (i + 1) / n;
    // Upper spire facet.
    b.addFlatTri(top[0], top[1], top[2], a[0], a[1], a[2], c[0], c[1], c[2], 0.5, 1, u0, 0.5, u1, 0.5);
    // Lower crystal spire facet.
    b.addFlatTri(bot[0], bot[1], bot[2], c[0], c[1], c[2], a[0], a[1], a[2], 0.5, 0, u1, 0.5, u0, 0.5);
  }

  return b.build();
}

/**
 * Beveled 3D acoustic/sonic torus ring for Phone & Earhorn sonic waves (~1m diameter, ring in XY, travel axis +Z).
 * Aerodynamic fluted diamond cross-section catches additive edge layering sharply from every angle.
 */
function buildSonicRingGeometry(): THREE.BufferGeometry {
  const b = createMeshBuilder();
  const majorR = 0.455;
  const profile: readonly (readonly [number, number, number, number])[] = [
    [0.052, 0.0, 1.0, 0.0],
    [0.012, 0.048, 0.25, 0.96],
    [-0.048, 0.022, -0.88, 0.46],
    [-0.056, -0.022, -0.88, -0.46],
    [0.012, -0.048, 0.25, -0.96],
  ];
  addSweptRing(b, majorR, 32, profile);
  return b.build();
}

// ---------- Public Factory ----------

/**
 * Creates all shared procedural VFX textures, minimal shared materials, and sculpted 3D particle meshes.
 * Safe in both WebGL2 browsers and headless/happy-dom Vitest environments.
 */
export function createVfxAtlas(): VfxAtlas {
  const atlas = buildAtlasTexture();
  const trailTex = buildTrailTexture();

  const matAdd = new THREE.MeshBasicMaterial({
    map: atlas,
    transparent: true,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide,
  });

  const matAlpha = new THREE.MeshBasicMaterial({
    map: atlas,
    transparent: true,
    blending: THREE.NormalBlending,
    depthWrite: false,
    side: THREE.DoubleSide,
  });

  const matTrailAdd = new THREE.MeshBasicMaterial({
    map: trailTex,
    transparent: true,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide,
  });

  const matMeshAdd = new THREE.MeshBasicMaterial({
    color: 0xffffff,
    transparent: true,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide,
  });

  const matMeshSolid = new THREE.MeshBasicMaterial({
    color: 0xffffff,
    transparent: true,
    blending: THREE.NormalBlending,
    depthWrite: true,
    side: THREE.DoubleSide,
  });

  const geoCrescentBlade = buildCrescentBladeGeometry();
  const geoAstrolabeRing = buildAstrolabeRingGeometry();
  const geoClockGear = buildClockGearGeometry();
  const geoMirrorPrism = buildMirrorPrismGeometry();
  const geoSonicRing = buildSonicRingGeometry();

  let disposed = false;

  return {
    atlas,
    trailTex,
    matAdd,
    matAlpha,
    matTrailAdd,
    matMeshAdd,
    matMeshSolid,
    geoCrescentBlade,
    geoAstrolabeRing,
    geoClockGear,
    geoMirrorPrism,
    geoSonicRing,
    dispose() {
      if (disposed) return;
      disposed = true;
      matAdd.dispose();
      matAlpha.dispose();
      matTrailAdd.dispose();
      matMeshAdd.dispose();
      matMeshSolid.dispose();
      atlas.dispose();
      trailTex.dispose();
      geoCrescentBlade.dispose();
      geoAstrolabeRing.dispose();
      geoClockGear.dispose();
      geoMirrorPrism.dispose();
      geoSonicRing.dispose();
    },
  };
}
