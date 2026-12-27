import { CABINETS, FRAMES, GIRDER_TOP, LEDGE, ledgeAt, PLATFORMS, TOP, WIRE, wireAt } from "../../../src/levels/places/bridge-girders";
import { FINE_STROKES, hex, type Look, random, type Vec3 } from "../../../src/ui/campaign/town/mesh";
import { glim } from "../mood";
import { girder, gusset, laced, P, railing, strut } from "./bridge-iron";
import { bollard, cageLamp } from "./bridge-parts";
import type { Site } from "./bridge-road";

/** High over the river: the signalman's foot bridge on its wires, and the way over the top of the girders. */

/** A cupboard full of wires; its door hangs open, or a lamp burns on it. */
function cabinet({ mesh, stuff }: Site, x: number, y: number, z: number, w: number, d: number, high: number, side: 1 | -1, color: string): void {
  const paint: Look = { color: hex(color), map: FINE_STROKES, id: mesh.freshId() };
  mesh.box(x, y, z, w, high, d, paint, "b");
  mesh.box(x, y + high, z, w + 0.14, 0.07, d + 0.14, stuff.dark(1), "");
  mesh.box(x, y, z, w + 0.08, 0.12, d + 0.08, stuff.rust(1), "b");
  const face = z + side * (d / 2 + 0.012);
  mesh.box(x, y + high * 0.2, face, w * 0.82, high * 0.68, 0.02, stuff.dark(3), "");
  for (let i = 0; i < 4; i++) for (let k = 0; k < 3; k++) mesh.box(x - w * 0.27 + k * w * 0.27, y + high * (0.28 + i * 0.14), face + side * 0.02, 0.07, 0.07, 0.03, { color: (i + k) % 5 ? P.lampHot : hex("#ff5a30"), glow: (i * 2 + k) % 3 ? 0 : 1.6, map: FINE_STROKES, id: mesh.freshId() }, "");
  for (const s of [-0.3, 0, 0.3]) mesh.wire([[x + s * w, y + high * 0.24, face], [x + s * w * 1.4, y + 0.3, face + side * 0.16], [x + s * w * 0.6, y + 0.03, face + side * 0.34]], 0.018, { color: s ? hex("#b5533a") : hex("#d3a842"), map: FINE_STROKES, id: mesh.freshId() }, 4);
}
/** The foot bridge hangs from two pairs of pylons that stand in the river. */
function wire(site: Site): void {
  const { mesh, stuff, edge, lamps, halos } = site;
  const next = random(37);
  const { x0, x1, z, half } = WIRE;
  const wide = (x: number): number => (PLATFORMS.some((one) => Math.abs(x - one.x) < one.hw) ? 3.5 : half);
  for (let x = x0; x < x1; x += 0.36) {
    const w = wide(x + 0.17);
    if (w === half && next() < 0.045 && x > 3) continue;
    const [y, y2, a, b] = [wireAt(x) + 0.012, wireAt(x + 0.32) + 0.012, next() * 0.09, next() * 0.09];
    mesh.quad([x, y, z + w - a], [x + 0.32, y2, z + w - a], [x + 0.32, y2, z - w + b], [x, y, z - w + b], stuff.plank(Math.floor(next() * 9)));
    if (Math.floor(x / 0.36) % 2) mesh.quad([x, y - 0.09, z - w + b], [x + 0.32, y2 - 0.09, z - w + b], [x + 0.32, y2 - 0.09, z + w - a], [x, y - 0.09, z + w - a], stuff.plank(2));
  }
  for (const s of [-1, 1]) girder(mesh, [x0, wireAt(x0) - 0.24, z + s * 1.2], [x1, wireAt(x1) - 0.24, z + s * 1.2], 0.16, 0.3, stuff.rust, s + 1);
  for (const { x, hw, half: deep } of PLATFORMS) {
    for (const e of [-hw, 0, hw]) girder(mesh, [x + e, wireAt(x + e) - 0.28, z - deep], [x + e, wireAt(x + e) - 0.28, z + deep], 0.22, 0.38, stuff.iron, e);
    for (const s of [-1, 1]) {
      railing(edge.mesh, edge.stuff, [x - hw, wireAt(x - hw), z + s * deep], [x + hw, wireAt(x + hw), z + s * deep], { every: 1.4, seed: x + s });
      // Where the painters' plank begins the rail leaves a gap.
      for (const e of [-1, 1]) railing(edge.mesh, edge.stuff, [x + e * hw, wireAt(x + e * hw), z + s * half], [x + e * hw, wireAt(x + e * hw), s < 0 && (x + e * hw > LEDGE.x0 - 1 && x + e * hw < LEDGE.x1 + 1) ? LEDGE.z + LEDGE.half + 0.1 : z + s * deep], { every: 1, seed: x + s * 3 + e });
    }
  }
  // Two bearing cables from the lighthouse over the pylons to the bridge, and thin hangers to the planks.
  const pylons = [{ x: 31.2, y: 13.2 }, { x: 17.3, y: 12.4 }] as const;
  const cable: Look = { color: P.ironDark, id: 7, map: FINE_STROKES };
  const ends = [{ x: x1 + 0.2, y: wireAt(x1) + 1.5 }, ...pylons, { x: x0 - 0.2, y: TOP + 1.3 }];
  const high = (x: number): number => {
    const i = Math.max(0, ends.findIndex((one, n) => n < ends.length - 1 && x <= one.x && x >= ends[n + 1]!.x));
    const [a, b] = [ends[i]!, ends[i + 1]!];
    const k = (a.x - x) / (a.x - b.x);
    return Math.max(wireAt(x) + 1.15, a.y + (b.y - a.y) * k - 4 * k * (1 - k) * (i === 1 ? 2.6 : 1.1));
  };
  for (const s of [-1, 1]) {
    edge.mesh.wire(Array.from({ length: 49 }, (_, i): Vec3 => { const x = ends[3]!.x + (i / 48) * (ends[0]!.x - ends[3]!.x); return [x, high(x), z + s * (half + 0.12)]; }), 0.05, cable, 5);
    for (let x = x0 + 1; x < x1; x += 1.55) if (wide(x) === half) edge.mesh.bar([x, wireAt(x) - 0.1, z + s * half], [x, high(x), z + s * (half + 0.1)], 0.018, cable, 4);
    for (const h of [0.55, 1.08]) for (const [a, b] of [[x0, 10.2], [15.8, 24.2], [29.8, x1]] as const) edge.mesh.wire(Array.from({ length: 13 }, (_, i): Vec3 => { const x = a + (i / 12) * (b - a); return [x, wireAt(x) + h - 0.05 * Math.sin(i * 2.6), z + s * half]; }), 0.024, { color: P.rope, map: FINE_STROKES, id: 36 }, 4);
    for (const one of pylons) {
      laced(mesh, [one.x, -4, z + s * 2.4], [one.x, one.y + 0.4, z + s * 1.75], 0.4, 0.4, stuff.rust, 1, [1, 0, 0]);
      mesh.lathe(one.x, one.y + 0.35, z + s * 1.75, [[0.2, 0], [0.26, 0.1], [0, 0.4]], stuff.dark(1), 8);
    }
  }
  for (const one of pylons) for (const y of [2.5, one.y - 0.5]) girder(mesh, [one.x, y, z - 2.15], [one.x, y, z + 2.15], 0.24, 0.34, stuff.rust, 2);
  CABINETS.forEach(({ x, z: at }, i) => cabinet(site, x, wireAt(x), at, 0.84, 0.64, 1.7, at > z ? -1 : 1, ["#4f7b76", "#7b6a45", "#4a6a80", "#7d4a3c"][i]!));
  // Masts of the telephone wire, with cross arms and white bells, and a lamp on each.
  const masts: Vec3[] = [[29.2, wireAt(29), 50], [11, wireAt(11), 54]];
  for (const [x, y, at] of masts) {
    mesh.bar([x, y, at], [x, y + 4, at], 0.12, stuff.plank(1), 8);
    for (const h of [3.1, 3.6]) {
      strut(mesh, [x, y + h, at - 0.8], [x, y + h, at + 0.8], 0.08, 0.1, stuff.plank(3));
      for (const e of [-0.7, -0.35, 0.35, 0.7]) mesh.lathe(x, y + h + 0.05, at + e, [[0.02, 0], [0.06, 0.06], [0.045, 0.14], [0, 0.17]], { color: hex("#cfdcd2"), map: FINE_STROKES, id: mesh.freshId() }, 6);
    }
    const s = at < z ? 1 : -1;
    strut(mesh, [x, y + 2.6, at], [x, y + 2.6, at + s * 0.7], 0.05, 0.06, stuff.iron(1));
    halos.push({ at: cageLamp(mesh, x, y + 2.05, at + s * 0.66, 0.42, stuff.dark(1)), size: 0.8 });
    lamps.push(glim(x, y + 2.3, at + s, "#ffc070", 1, 8.5));
  }
  for (const e of [-0.7, 0.35]) edge.mesh.wire(Array.from({ length: 13 }, (_, i): Vec3 => { const k = i / 12; return [29.2 - 18.2 * k, wireAt(29) + 3.75 - 1 * k - 2.2 * k * (1 - k), 50 + e + 4 * k]; }), 0.014, cable, 4);
}

/** The painters' plank hangs beside the bridge: boards on ropes, pots, and a cloth of canvas between it and the wire. */
function paintersPlank({ mesh, stuff, edge }: Site): void {
  const next = random(71);
  const { x0, x1, z, half, cloth } = LEDGE;
  for (let x = x0 - 0.05; x < x1; x += 0.3) {
    const [y, y2, a] = [ledgeAt(x) + 0.012, ledgeAt(x + 0.27) + 0.012, next() * 0.07];
    mesh.quad([x, y, z + half - a], [x + 0.27, y2, z + half - a], [x + 0.27, y2, z - half + a], [x, y, z - half + a], stuff.plank(Math.floor(next() * 9)));
    mesh.quad([x, y - 0.06, z - half + a], [x + 0.27, y2 - 0.06, z - half + a], [x + 0.27, y2 - 0.06, z + half - a], [x, y - 0.06, z + half - a], stuff.plank(2));
  }
  const bends = [x0, x0 + LEDGE.steps, x1 - LEDGE.steps, x1];
  for (const s of [-1, 1]) for (let i = 0; i < 3; i++) strut(mesh, [bends[i]!, ledgeAt(bends[i]!) - 0.1, z + s * 0.45], [bends[i + 1]!, ledgeAt(bends[i + 1]!) - 0.1, z + s * 0.45], 0.1, 0.14, stuff.rust(i + s));
  const rope: Look = { color: P.rope, map: FINE_STROKES, id: 36 };
  const line = (up: number, sag: number): Vec3[] => Array.from({ length: 19 }, (_, i) => { const x = x0 + (i / 18) * (x1 - x0); return [x, ledgeAt(x) + up - sag * Math.abs(Math.sin(i * 1.05)), z - half - 0.03]; });
  for (const [up, sag] of [[1.02, 0.07], [0.55, 0.05]] as const) edge.mesh.wire(line(up, sag), 0.022, rope, 4);
  for (let i = 0; i <= 6; i++) {
    const x = x0 + 0.1 + (i / 6) * (x1 - x0 - 0.2);
    edge.mesh.bar([x, ledgeAt(x) - 0.1, z - half - 0.03], [x, ledgeAt(x) + 1.06, z - half - 0.03], 0.035, stuff.plank(i), 5);
    // It hangs from the girder of the bridge.
    edge.mesh.bar([x, ledgeAt(x) - 0.08, z + half], [x, wireAt(x) - 0.2, 50.8], 0.025, stuff.dark(1), 4);
  }
  // The cloth, in strips with a faded stripe, laced to a frame, and patched.
  const [low, top] = [ledgeAt(20) - 0.1, ledgeAt(20) + cloth.high];
  const strips = 16;
  for (let i = 0; i < strips; i++) {
    const at = (k: number, up: number): Vec3 => [cloth.x0 + (k * (cloth.x1 - cloth.x0)) / strips, up - (up === top ? 0.06 * Math.abs(Math.sin(k * 0.8)) : 0), cloth.z + 0.05 * Math.sin(k * 1.9)];
    const color = i % 4 === 1 ? hex("#8f5a43") : i === 10 ? hex("#5f7f7a") : hex(i % 2 ? "#a8a58a" : "#999c86");
    mesh.twoSided(at(i, low), at(i + 1, low), at(i + 1, top), at(i, top), { color, map: FINE_STROKES, id: mesh.freshId() });
  }
  for (const x of [cloth.x0, (cloth.x0 + cloth.x1) / 2, cloth.x1]) mesh.bar([x, low - 0.1, cloth.z], [x, top + 0.12, cloth.z], 0.045, stuff.plank(1), 6);
  mesh.bar([cloth.x0 - 0.15, top + 0.02, cloth.z], [cloth.x1 + 0.15, top + 0.02, cloth.z], 0.035, stuff.plank(3), 6);
  for (const [dx, color] of [[0, "#7a3f34"], [0.36, "#2f6f6a"]] as const) mesh.lathe(17.2 + dx, ledgeAt(17.2 + dx), z + 0.42, [[0.12, 0], [0.14, 0.24], [0.11, 0.24], [0.11, 0.2], [0, 0.2]], { color: hex(color), map: FINE_STROKES, id: mesh.freshId() }, 9);
}

/** Over the cars: an old way of plates on the frames of the road, with holes through which one sees the lamps below. */
function girderTop(site: Site): void {
  const { mesh, stuff, lamps, halos } = site;
  const next = random(47);
  const { half, z0, z1 } = GIRDER_TOP;
  for (let z = z0; z < z1 - 0.05; z += 0.95) {
    for (let k = 0; k < 4; k++) {
      const [a, b] = [-half + k * 0.9 + 0.02, -half + (k + 1) * 0.9 - 0.02];
      const end = Math.min(z1 - (k % 2) * 0.24, z + 0.92);
      const frame = FRAMES.some((at) => Math.abs(z + 0.47 - at) < 0.95);
      const look = frame ? stuff.lit(k) : next() < 0.36 ? stuff.rust(Math.floor(next() * 5)) : stuff.iron(Math.floor(next() * 5));
      // Between the frames every fourth plate is a grating.
      if (!frame && next() < 0.27) for (let i = 0; i < 6; i++) mesh.box(a + 0.07 + i * 0.145, TOP - 0.05, (z + end) / 2, 0.045, 0.06, end - z, look, "b");
      else {
        mesh.quad([a, TOP + 0.012, end], [b, TOP + 0.012, end], [b, TOP + 0.012, z], [a, TOP + 0.012, z], look, [0, 1, 0]);
        mesh.quad([a, TOP - 0.06, z], [b, TOP - 0.06, z], [b, TOP - 0.06, end], [a, TOP - 0.06, end], stuff.dark(k));
      }
    }
  }
  for (const x of [-half, half]) {
    girder(mesh, [x, TOP - 0.18, z0], [x, TOP - 0.18, z1 - 0.2], 0.16, 0.32, stuff.iron, x);
    mesh.box(x * 1.01, TOP, (z0 + z1) / 2, 0.07, 0.12, z1 - z0, stuff.rust(x + 4), "b");
  }
  // Each frame is wider than the way, painted, and has a bollard at both ends: here it is dry.
  for (const z of FRAMES) {
    for (const e of [-0.72, 0.72]) mesh.box(0, TOP + 0.012, z + e, half * 2, 0.014, 0.1, { color: P.mark, map: FINE_STROKES, id: 39 }, "b");
    for (const s of [-1, 1]) {
      girder(mesh, [s * half, TOP - 0.2, z], [s * 4.8, TOP - 0.2, z], 0.4, 0.4, stuff.iron, z);
      if (z > z0) gusset(mesh, [s * 1.95, TOP - 0.22, z], 0.34, 0.06, stuff.rust(z), stuff.dark(1), s as 1 | -1);
      if (z > z0 || s < 0) bollard(mesh, s * 2.15, TOP, z, stuff.rust(z + s), 0.55);
    }
  }
  cabinet(site, -1.3, TOP, 55.8, 0.9, 1.2, 1.5, 1, "#7d4a3c");
  for (const [x, z] of [[-2.2, 54], [2.2, 63], [-2.2, 72]] as const) {
    strut(mesh, [x, TOP - 0.1, z], [x, TOP + 2.3, z], 0.08, 0.08, stuff.iron(1));
    halos.push({ at: cageLamp(mesh, x, TOP + 2.3, z, 0.42, stuff.dark(1)), size: 0.8 });
    lamps.push(glim(x * 0.8, TOP + 2.5, z, "#ffc070", z > 70 ? 1.15 : 0.95, 8.5));
  }
}
export function buildHeights(site: Site): void {
  wire(site);
  paintersPlank(site);
  girderTop(site);
}
