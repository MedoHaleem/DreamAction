import * as THREE from "three";
import { AIR, NOISE } from "../../../src/ui/campaign/town/shaders";
import type { TownView } from "../../../src/ui/campaign/town/view";
import type { Vec3 } from "../../../src/ui/campaign/town/mesh";
import { glim, type Glim } from "../mood";
import {
  fine,
  frameAt,
  mixTone,
  octCorner,
  PAL,
  SANCTUM,
  type Site,
  Skin,
  vary,
} from "./nightwatch-arena-kit";
import { disc, floorPlane, hoop, stone, stroke } from "./stairwell-kit";

/**
 * Modular floor & flooded ink-dark mirror-water builder for Stage 3's boss arena (Final Pass):
 * - Near-black ink-indigo glossy mirror water with sharp vertical golden sconce reflection streaks (zero wide tan blotches!),
 *   subtle reflected gallery pier silhouettes, crisp silver-white waterline foam hugging the plinth & jetty,
 *   and razor-thin glowing crimson-ember arcane warning rings (zero salmon-pink blur!)
 * - Solid beveled broken-ashlar cobblestone jetty (zero isolated flat dark sticker tiles!)
 */

export function buildSanctumFloor(site: Site): void {
  const { mesh, next } = site;
  const { basinY, boss, hero, rCorner } = SANCTUM;

  // 1. Deep sunken octagonal basin bed beneath water
  const bedLook = { color: PAL.basin, skin: Skin.stone, id: mesh.freshId() };
  const outerR = rCorner + 2.0;
  for (let i = 0; i < 8; i++) {
    const a = octCorner(outerR, i, basinY);
    const b = octCorner(outerR, (i + 1) % 8, basinY);
    mesh.tri(a, b, [0, basinY, 0], [0, 1, 0], [0, 1, 0], [0, 1, 0], bedLook);
  }

  // 2. Wet perimeter masonry curb apron ringing the octagonal walls
  const apronIn = SANCTUM.rInner - 1.12;
  const apronOut = SANCTUM.rWall + 0.5;
  const rInC = apronIn / Math.cos(Math.PI / 8);
  const rOutC = apronOut / Math.cos(Math.PI / 8);
  for (let i = 0; i < 8; i++) {
    const j = (i + 1) % 8;
    const tone = vary(next, PAL.cobbleWet, 0.10);
    stone(
      mesh,
      [octCorner(rInC, i, basinY), octCorner(rOutC, i, basinY), octCorner(rOutC, j, basinY), octCorner(rInC, j, basinY)],
      [octCorner(rInC, i, 0.08), octCorner(rOutC, i, 0.08), octCorner(rOutC, j, 0.08), octCorner(rInC, j, 0.08)],
      { color: tone, skin: Skin.stone, id: mesh.freshId() },
      { bevel: 0.04, edge: 1.20, skip: "0" },
    );
    const sIn = (apronIn - 0.65) / Math.cos(Math.PI / 8);
    stone(
      mesh,
      [octCorner(sIn, i, basinY), octCorner(rInC, i, basinY), octCorner(rInC, j, basinY), octCorner(sIn, j, basinY)],
      [octCorner(sIn, i, -0.055), octCorner(rInC, i, -0.055), octCorner(rInC, j, -0.055), octCorner(sIn, j, -0.055)],
      { color: mixTone(tone, PAL.mossWet, 0.48), skin: Skin.stone, id: mesh.freshId() },
      { bevel: 0.028, edge: 1.14, skip: "0" },
    );
  }

  buildCobbleJetty(site);
  buildBossPlinth(site, boss.x, boss.z);

  // Warm localized jetty lantern light + large soft radial VFX halos (2.5x cage width!)
  for (const s of [-1, 1]) {
    const bx = s * 2.52;
    const bz = hero.z + 1.38;
    site.lamps.push(glim(bx, 1.05, bz, "#f5b868", 0.72, 7.6));
    site.halos.push({ at: [bx, 0.85, bz], size: 0.62, color: PAL.amber });
  }
}

function buildCobbleJetty(site: Site): void {
  const { mesh, next } = site;
  const { basinY, hero } = SANCTUM;

  // Solid submerged wet basalt foundation skirt descending cleanly to basinY (-0.55 m)
  const core = frameAt(mesh, 0, basinY, -11.95, 0);
  core.box(0, 0, 0, 5.05, -basinY - 0.025, 7.0, { color: PAL.cobbleWet, skin: Skin.stone, id: mesh.freshId() }, { skip: "0" });
  core.box(0, 0, 0.30, 5.36, 0.44, 7.16, { color: PAL.mossWet, skin: Skin.stone, id: mesh.freshId() }, { bevel: 0.04, skip: "0" });

  // Staggered irregular ashlar stone slabs (cohesive weathered wet slate, zero checkerboard!)
  const courses: readonly { z0: number; z1: number; offsetX: number; widths: readonly number[] }[] = [
    { z0: -15.35, z1: -14.12, offsetX: -0.10, widths: [1.32, 0.86, 1.44, 0.92, 1.04] },
    { z0: -14.12, z1: -12.96, offsetX: 0.14, widths: [0.88, 1.38, 0.94, 1.28, 0.92] },
    { z0: -12.96, z1: -11.74, offsetX: -0.08, widths: [1.22, 1.04, 1.30, 0.96, 0.88] },
    { z0: -11.74, z1: -10.56, offsetX: 0.12, widths: [0.94, 1.24, 1.18, 1.14, 0.78] },
    { z0: -10.56, z1: -9.46, offsetX: -0.10, widths: [1.02, 1.22, 1.06, 1.12, 0.74] },
    { z0: -9.46, z1: -8.42, offsetX: 0.08, widths: [0.88, 1.16, 1.26, 0.96, 0.68] },
  ];

  for (let r = 0; r < courses.length; r++) {
    const course = courses[r]!;
    const totalW = course.widths.reduce((a, b) => a + b, 0);
    let cursorX = -totalW * 0.5 + course.offsetX;
    for (let c = 0; c < course.widths.length; c++) {
      const w = course.widths[c]!;
      const cx = cursorX + w * 0.5;
      const cz = (course.z0 + course.z1) * 0.5;
      const d = course.z1 - course.z0 - 0.052;
      cursorX += w;

      const edgeDist = Math.abs(cx) / (totalW * 0.5);
      const isEdge = c === 0 || c === course.widths.length - 1;
      const onHeroFoot = Math.abs(cx - hero.x) < 1.35 && Math.abs(cz - hero.z) < 1.35;
      const topY = onHeroFoot ? 0.0 : isEdge ? -0.012 - next() * 0.012 : (next() - 0.5) * 0.016;
      const yawJitter = onHeroFoot ? 0 : (next() - 0.5) * 0.065;

      const wetK = Math.min(1, Math.max(0, (edgeDist - 0.54) / 0.44));
      const baseTone = mixTone(mixTone(PAL.cobble, PAL.cobbleLit, 0.16 * next()), mixTone(PAL.cobbleWet, PAL.mossWet, 0.35), wetK);
      const tone = vary(next, baseTone, 0.09);
      const f = frameAt(mesh, cx, basinY, cz, yawJitter);
      f.box(0, 0, 0, w - 0.052, topY - basinY, d, { color: tone, skin: Skin.stone, id: mesh.freshId() }, {
        bevel: 0.036,
        edge: isEdge ? 1.15 : 1.22,
        skip: "0",
      });
    }
  }

  // Thick, beveled broken ashlar lip stones emerging cleanly above water (zero isolated flat dark stickers!)
  const brokenStones: readonly { x: number; z: number; w: number; d: number; y: number; turn: number; tilt: number; mossy?: boolean }[] = [
    { x: -1.42, z: -8.14, w: 1.16, d: 0.88, y: 0.012, turn: 0.14, tilt: -0.04 },
    { x: -0.14, z: -7.88, w: 1.28, d: 0.96, y: 0.008, turn: -0.08, tilt: 0.03 },
    { x: 1.18, z: -8.08, w: 1.12, d: 0.86, y: 0.010, turn: -0.16, tilt: 0.04 },
    { x: -2.14, z: -8.84, w: 0.84, d: 0.88, y: 0.024, turn: 0.22, tilt: -0.06, mossy: true },
    { x: 2.18, z: -8.78, w: 0.84, d: 0.86, y: 0.022, turn: -0.24, tilt: 0.06, mossy: true },
    // Thick weathered stepping blocks & cracked rubble stones tucked right against the broken jetty lip
    { x: -0.82, z: -7.36, w: 0.78, d: 0.66, y: 0.048, turn: 0.28, tilt: -0.08, mossy: true },
    { x: 0.56, z: -7.24, w: 0.72, d: 0.62, y: 0.042, turn: -0.26, tilt: 0.07, mossy: true },
    { x: -2.56, z: -9.80, w: 0.58, d: 0.54, y: 0.14, turn: 0.42, tilt: -0.14, mossy: true },
    { x: 2.58, z: -9.65, w: 0.56, d: 0.52, y: 0.12, turn: -0.38, tilt: 0.13, mossy: true },
  ];
  for (const s of brokenStones) {
    const f = frameAt(mesh, s.x, basinY, s.z, s.turn);
    const tone = vary(next, s.mossy ? mixTone(PAL.cobbleWet, PAL.mossWet, 0.45) : PAL.cobble, 0.10);
    f.box(0, 0, 0, s.w, s.y - basinY, s.d, { color: tone, skin: Skin.stone, id: mesh.freshId() }, {
      bevel: 0.042,
      edge: 1.22,
      tilt: s.tilt,
      skip: "0",
    });
  }

  // Two weathered stone mooring bollards topped by dark oxidized wrought-iron 6-bar lanterns
  for (const side of [-1, 1]) {
    const bx = side * 2.52;
    const bz = hero.z + 1.38;
    const f = frameAt(mesh, bx, basinY, bz, side * 0.22);
    const stLook = { color: vary(next, PAL.cobble, 0.08), skin: Skin.stone, id: mesh.freshId() };
    const stWet = { color: PAL.cobbleWet, skin: Skin.stone, id: mesh.freshId() };
    const iron = fine(PAL.iron, { id: mesh.freshId() });
    const ironLit = fine(PAL.ironLit, { id: mesh.freshId() });

    f.box(0, 0, 0, 0.68, 0.52, 0.68, stWet, { bevel: 0.04, skip: "0" });
    f.box(0, 0.50, 0, 0.54, 0.54, 0.54, stLook, { bevel: 0.04, edge: 1.20 });
    f.box(0, 1.02, 0, 0.46, 0.14, 0.46, { color: PAL.cobbleLit, skin: Skin.stone, id: mesh.freshId() }, { bevel: 0.03, edge: 1.22 });

    const ly = 0.61;
    mesh.lathe(bx, ly, bz, [[0.18, 0], [0.19, 0.04], [0.13, 0.07], [0.11, 0.10]], iron, 12);
    // Warm frosted amber glass strictly contained below roof hood (top at ly + 0.325)
    mesh.lathe(bx, ly + 0.08, bz, [[0.092, 0], [0.114, 0.10], [0.100, 0.20], [0.062, 0.245]], fine(PAL.glass, { glow: 1.9 }), 12);
    mesh.lathe(bx, ly + 0.11, bz, [[0, 0], [0.038, 0.05], [0.024, 0.13], [0, 0.19]], fine(PAL.flame, { glow: 2.95 }), 6);
    // Monotonic tapered oxidized-iron roof hood (strictly decreasing radius -> zero normal flips or cap poke-through!)
    mesh.lathe(bx, ly + 0.335, bz, [[0.215, 0], [0.165, 0.075], [0.105, 0.145], [0.048, 0.210], [0, 0.245]], iron, 12);
    mesh.lathe(bx, ly + 0.575, bz, [[0.018, 0], [0.032, 0.028], [0.030, 0.056], [0.010, 0.085]], ironLit, 8);
    // 6-bar slender forged-iron cage terminating cleanly under the roof eave (r = 0.128 < 0.21 at y = ly + 0.335)
    for (let k = 0; k < 6; k++) {
      const a = (k * Math.PI) / 3;
      const rx = Math.cos(a) * 0.134;
      const rz = Math.sin(a) * 0.134;
      mesh.bar([bx + rx * 0.94, ly + 0.05, bz + rz * 0.94], [bx + rx * 1.05, ly + 0.20, bz + rz * 1.05], 0.010, ironLit, 5);
      mesh.bar([bx + rx * 1.05, ly + 0.20, bz + rz * 1.05], [bx + rx * 0.92, ly + 0.332, bz + rz * 0.92], 0.010, ironLit, 5);
    }
    hoop(mesh, floorPlane([bx, ly + 0.20, bz], 0), 0.134, 0.146, -0.010, 0.010, iron, 12);
  }
}

function buildBossPlinth(site: Site, cx: number, cz: number): void {
  const { mesh, next } = site;
  const { basinY } = SANCTUM;
  const plane = floorPlane([cx, 0, cz], 0);

  hoop(mesh, plane, 0.0, 3.16, basinY, -0.014, { color: PAL.cobbleWet, skin: Skin.stone, id: mesh.freshId() }, 36, { bevel: 0.04 });
  hoop(mesh, plane, 2.74, 3.12, -0.08, 0.012, { color: mixTone(PAL.cobbleWet, PAL.cobble, 0.24), skin: Skin.stone, id: mesh.freshId() }, 36, { bevel: 0.022 });

  const sectors = 12;
  for (let i = 0; i < sectors; i++) {
    const a0 = (i / sectors) * Math.PI * 2 + 0.012;
    const a1 = ((i + 1) / sectors) * Math.PI * 2 - 0.012;
    const r0 = 0.74;
    const r1 = 2.70;
    const p = (r: number, a: number, y: number): Vec3 => [cx + Math.sin(a) * r, y, cz + Math.cos(a) * r];
    const tone = vary(next, mixTone(PAL.cobbleWet, PAL.cobble, 0.30), 0.09);
    stone(
      mesh,
      [p(r0, a0, -0.06), p(r1, a0, -0.06), p(r1, a1, -0.06), p(r0, a1, -0.06)],
      [p(r0, a0, 0.0), p(r1, a0, 0.0), p(r1, a1, 0.0), p(r0, a1, 0.0)],
      { color: tone, skin: Skin.stone, id: mesh.freshId() },
      { bevel: 0.016, edge: 1.20, skip: "0" },
    );
  }
  hoop(mesh, plane, 0.0, 0.76, -0.06, 0.0, { color: PAL.iron, skin: Skin.stone, id: mesh.freshId() }, 20, { bevel: 0.014 });

  const brass = fine(PAL.brass, { id: mesh.freshId() });
  const brassLit = fine(PAL.brassLit, { id: mesh.freshId() });
  hoop(mesh, plane, 2.66, 2.78, -0.02, 0.012, brass, 36, { bevel: 0.006 });
  hoop(mesh, plane, 0.74, 0.84, -0.02, 0.009, brassLit, 20, { bevel: 0.005 });
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    const major = i % 3 === 0;
    stroke(
      mesh,
      plane,
      Math.sin(a) * (major ? 0.88 : 2.15),
      Math.cos(a) * (major ? 0.88 : 2.15),
      Math.sin(a) * 2.66,
      Math.cos(a) * 2.66,
      major ? 0.085 : 0.042,
      0.007,
      major ? brassLit : brass,
    );
  }
  // Razor-thin recessed crimson-ember bezel hairline
  disc(mesh, plane, 2.84, 2.89, 0.014, fine(PAL.ember, { id: mesh.freshId(), glow: 1.15 }), 48);
}

export interface SanctumWater {
  show(t: number, emberPulse: number, shockWave?: number): void;
  readonly mesh: THREE.Mesh;
}

/**
 * Near-black ink-indigo reflective mirror-water shader at `SANCTUM.waterY = -0.032 m`:
 * - Glossy near-black obsidian base (`#02050c`) with crisp Fresnel sky reflection & subtle vertical pier reflections
 * - Narrow vertical golden specular reflection streaks beneath each sconce/lantern (ZERO broad beige floor blotches!)
 * - Razor-crisp thin glowing crimson-ember arcane warning rings (zero peach/salmon airbrush wash!)
 * - Crisp silver-white waterline ripple/foam collars hugging the boss plinth rim and broken jetty perimeter
 */
export function createSanctumWater(view: TownView, lamps: readonly Glim[]): SanctumWater {
  const y = SANCTUM.waterY;
  const r = SANCTUM.rCorner + 1.8;
  const verts: number[] = [];
  for (let i = 0; i < 8; i++) {
    const a = octCorner(r, i, y);
    const b = octCorner(r, (i + 1) % 8, y);
    verts.push(0, y, 0, a[0], a[1], a[2], b[0], b[1], b[2]);
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.Float32BufferAttribute(verts, 3));

  const unique: Glim[] = [];
  for (const l of lamps) {
    if (l.y > 8.5) continue;
    if (unique.some((o) => Math.hypot(o.x - l.x, o.z - l.z) < 1.2)) continue;
    unique.push(l);
    if (unique.length === 12) break;
  }
  const uLamp = {
    value: Array.from({ length: 12 }, (_, i) =>
      unique[i] ? new THREE.Vector3(unique[i]!.x, unique[i]!.y, unique[i]!.z) : new THREE.Vector3(0, -999, 0),
    ),
  };
  const uPulse = { value: 1.0 };
  const uShock = { value: 0.0 };
  const uClock = { value: 0.0 };

  const material = new THREE.RawShaderMaterial({
    glslVersion: THREE.GLSL3,
    side: THREE.DoubleSide,
    blending: THREE.NoBlending,
    uniforms: { ...view.shared, uLamp, uPulse, uShock, uClock },
    vertexShader: "precision highp float;in vec3 position;uniform mat4 uVP;out vec3 vP;void main(){vP=position;gl_Position=uVP*vec4(position,1.);}",
    fragmentShader: `precision highp float;precision highp int;precision highp sampler2D;
${NOISE}${AIR}
in vec3 vP;
uniform float uTime,uPulse,uShock,uClock;
uniform vec3 uLamp[12];
uniform vec4 uFeet[8];
layout(location=0) out vec4 o0;
layout(location=1) out vec4 o1;
void main(){
  vec2 p=vP.xz;
  float slow=uClock*.18;
  float w1=vn(p*.72+vec2(slow,-slow*.60));
  float w2=vn(vec2(p.x*2.4-slow*1.7,p.y*2.9+slow*1.3)+w1*1.8);
  float fine=vn(vec2(p.x*6.2+slow*2.0,p.y*6.8-slow*1.6)+w2*1.5);
  // Grazing Fresnel reflection on near-black ink-dark water
  vec3 toEye=normalize(uEye-vP);
  float fresnel=pow(1.-clamp(toEye.y,0.,1.),3.2);
  // Near-black obsidian-indigo base (stays ink-dark even after RELIEF blue boost + GRADE curve!)
  vec3 c=mix(vec3(.0008,.0018,.0050),vec3(.0035,.0075,.0165),w1*.5+w2*.5);
  // Subtle reflected night-sky sheen + faint darkened gallery-wall mirror gradient near outer ring
  float wallDist=length(p);
  float skyMirror=smoothstep(13.5,6.5,wallDist);
  c+=vec3(.018,.034,.070)*fresnel*skyMirror*(.35+.65*fine);
  // Subtle upside-down brick pier & gallery reflection shimmer near perimeter water
  float pierAngle=atan(p.x,p.y);
  float pierBands=.5+.5*cos(pierAngle*8.0+w1*.8);
  c+=vec3(.014,.009,.011)*smoothstep(8.5,13.2,wallDist)*pierBands*(.3+.7*fine);
  // Boss plinth radial coordinates at (0, 4.2)
  vec2 rel=p-vec2(${SANCTUM.boss.x.toFixed(1)},${SANCTUM.boss.z.toFixed(1)});
  float r=length(rel);
  float ang=atan(rel.y,rel.x);
  // Crisp thin silver-white waterline ripple & foam collar wrapping tightly around the boss plinth rim (r ≈ 3.18 m)
  float foam1=exp(-pow((r-3.22)/.065,2.))*(.52+.48*smoothstep(.25,.82,fine));
  float foam2=exp(-pow((r-3.48+.05*sin(ang*8.+uClock*2.2))/.045,2.))*.48*(.4+.6*w2);
  float rippleWave=.5+.5*sin(r*4.6-uClock*2.8+w1*1.8);
  float subtleRipple=exp(-abs(r-4.3)*.55)*smoothstep(.74,1.,rippleWave*.75+fine*.35)*.22;
  c+=vec3(.24,.36,.52)*(foam1*.72+foam2*.48+subtleRipple);
  // Crisp thin waterline foam collar hugging the broken cobblestone jetty perimeter
  float jDx=max(abs(p.x)-2.42,0.);
  float jDz=max(p.y+7.62,max(-15.0-p.y,0.));
  float jDist=length(vec2(jDx,jDz));
  float jettyFoam=exp(-pow((jDist-.07)/.085,2.))*(.48+.52*smoothstep(.25,.80,fine));
  c+=vec3(.20,.30,.44)*jettyFoam*.58;
  // Focused shimmering silver-blue full-moon reflection streak down the central water channel
  float moonX=(p.x-.12)*.48+(w1-.5)*.55;
  float moonZ=(p.y+1.6)*.095;
  float moonSpec=exp(-moonX*moonX-moonZ*moonZ)*smoothstep(.42,.88,w2*.55+fine*.45);
  c+=vec3(.24,.34,.52)*moonSpec*(.45+.85*fresnel);
  // Pure deep ruby-crimson concentric warning rings on dark ink water (low green/blue -> crisp crimson, never tan/orange!)
  float swirl=.075*sin(ang*3.+uClock*.85+w1*1.8)+.035*cos(ang*7.-uClock*.55);
  float arcBreak=.78+.22*smoothstep(.20,.80,vn(vec2(ang*2.8+uClock*.14,r*.9)));
  float e0=exp(-pow((r-3.42+swirl*.7)/.062,2.));
  float e1=exp(-pow((r-4.35+swirl)/.072,2.))*.96;
  float e2=exp(-pow((r-5.75-swirl*.85)/.082,2.))*.90;
  float e3=exp(-pow((r-7.45+swirl*1.05)/.090,2.))*.72;
  float thinCore=exp(-pow((r-3.42+swirl*.7)/.024,2.))+exp(-pow((r-4.35+swirl)/.028,2.))*.90+exp(-pow((r-5.75-swirl*.85)/.030,2.))*.82;
  float emberMask=(e0+e1+e2+e3)*arcBreak*(.76+.24*fine);
  c+=(vec3(1.52,.042,.012)*emberMask+vec3(1.68,.12,.025)*thinCore*arcBreak*.55)*uPulse;
  // Expanding shockwave ring during the awakening roar
  if(uShock>.01){
    float sw=exp(-pow((r-uShock*14.5)/.35,2.))*smoothstep(1.,0.,uShock);
    c+=vec3(1.36,.42,.08)*sw*(.55+.45*fine);
  }
  // NARROW shimmering vertical golden specular reflection streaks under each sconce & jetty lantern (ZERO wide tan blotches!)
  for(int i=0;i<12;i++){
    vec3 l=uLamp[i];
    if(l.y<-900.)continue;
    vec2 toL=l.xz-uEye.xz;
    float far=max(length(toL),.1);
    vec2 d=toL/far;
    vec2 dp=p-l.xz;
    float along=dot(dp,-d);
    float side=dot(dp,vec2(-d.y,d.x))+(w1-.5)*.38;
    float distFade=exp(-dot(dp,dp)*.024);
    float streak=exp(-side*side*18.0)*smoothstep(-.35,.55,along)*exp(-max(along,0.)*.28);
    float shimmer=smoothstep(.34,.84,w2*.45+fine*.55);
    c+=vec3(1.10,.54,.12)*streak*distFade*(.28+.92*shimmer)*(.55+.65*fresnel);
  }
  // Grounded contact shadows beneath hero & boss
  float k=1.;
  for(int i=0;i<8;i++){
    vec4 s=uFeet[i];
    if(s.z<=0.)continue;
    vec2 d=p-s.xy;
    float e=dot(d,d),z=s.z*s.z;
    k*=1.-.68*exp(-e/z*2.2)*smoothstep(1.6,0.,abs(vP.y-s.w));
  }
  c*=k;
  c=mix(c,HORIZON*.20,air(vP)*.32);
  float reliefH=.36+.30*w2+.16*fine;
  o0=vec4(c/(1.+.35*c),0.);
  o1=vec4(octE(vec3(0.,1.,0.)),1.,reliefH);
}`,
  });

  const mesh = new THREE.Mesh(geometry, material);
  mesh.frustumCulled = false;
  view.scene.add(mesh);

  return {
    mesh,
    show(t, emberPulse, shockWave = 0) {
      uClock.value = t;
      uPulse.value = emberPulse;
      uShock.value = shockWave;
    },
  };
}
