import { BAY, DEEP, DEG, DOORWAYS, TOWER, TURN, Y } from "../../../src/levels/places/stairwell-plan";
import { FINE_STROKES, type Look, random, type Rgb, scale, Skin, type Vec3 } from "../../../src/ui/campaign/town/mesh";
import { chain, face, type Four, frameAt, hoop, mix3, mixTone, on, P, planeOf, type Site, solid, stone, stoneTone, stroke, throwLight, TONE, wallPlane, wedge } from "./stairwell-kit";

/** The shell of the tower: masonry in courses, pointed windows on to the night, the bay with its louvres, and the broken top with the beam that carries the pendulum. */

export interface Hole {
  deg: number;
  /** Height of its sill, half its width, how high it is up to its arch, and the arch. */
  y: number;
  hw: number;
  high: number;
  arch: number;
  r: number;
  /** A `way` is open: he walks through it. */
  kind: "window" | "bay" | "niche" | "door" | "way";
}
const hole = (deg: number, y: number, hw = 0.92, high = 2.3, arch = 1.5, kind: Hole["kind"] = "window", r: number = y < TOWER.ledge ? TOWER.foot : TOWER.r): Hole => ({ deg: ((deg % 360) - 360) % 360, y, hw, high, arch, r, kind });
export const BAYS = [-348, -360, -372, -384] as const;
export const HOLES: readonly Hole[] = [
  // Around the attic, and across from it.
  hole(-29.8, 1.15, 0.85, 2.1, 1.4), hole(-106, -0.4), hole(-127, -1.6, 0.8, 2, 1.3), hole(-182, -2, 1, 2.6, 1.6), hole(-206, -2, 1, 2.6, 1.6),
  hole(-172, 4, 0.7, 1.6, 1.1), hole(-232, 2.2, 0.8, 2, 1.3), hole(-268, 1.6, 1, 2.6, 1.6), hole(-304, 2, 0.8, 2, 1.3), hole(-250, -1.7, 0.85, 1.9, 1.3),
  // Beside the third stair and around the works.
  hole(-401, -7.9, 0.9, 2.2, 1.5), hole(-424, -9.6, 0.8, 2, 1.3),
  hole(-103, -10.7, 1, 2.6, 1.7), hole(-140, -10.7, 1, 2.6, 1.7), hole(-186, -10.7, 1, 2.6, 1.7), hole(-222, -10.7, 1.1, 2.2, 1.6), hole(-258, -10.9, 1, 1.7, 1.4),
  // High in the room of the dial; the first two well above the ledge that runs past outside, or one could step in through them.
  ...[-149, -192].map((deg) => hole(deg, -14.9, 0.7, 1.7, 1.2)), ...[-234, -296, -328].map((deg) => hole(deg, -17.4, 0.7, 1.7, 1.2)),
  // The bay.
  ...BAYS.map((deg) => hole(deg, -13.7, 1.34, 2.45, 1.15, "bay", TOWER.foot)),
  // Niches with candles, and doors that nobody opens any more.
  hole(-20, 1.35, 0.42, 0.8, 0.45, "niche"), hole(-165, -2.3, 0.45, 0.8, 0.5, "niche"), hole(-196, -2.1, 0.4, 0.7, 0.45, "niche"), hole(-312.5, -10.4, 0.42, 0.8, 0.45, "niche"),
  hole(-171, -22, 0.95, 2, 1, "door"), hole(-213, -22, 0.95, 2, 1, "door"), hole(-276, -22, 0.95, 2, 1, "door"), hole(-312, -22, 0.95, 2, 1, "door"),
  // Where one goes through: to the works and back, out to the ledge, and in from the long hand; to the last lift, and from it.
  ...Object.values(DOORWAYS).map(({ deg, y, high }) => hole(deg, y, 1.5, high - 0.85, 0.85, "way")),
  // Under the dial there is one row of slits, and nothing else that looks out.
  ...[-20, -70, -150, -215, -262, -318].map((deg) => hole(deg, -27.4, 0.42, 2, 0.8)),
];
/** Its outline from the left foot over the arch to the right foot, as one looks at it from inside. */
function outline({ hw, high, arch }: Hole, grow = 0): [number, number][] {
  const n = 5;
  const right = Array.from({ length: n + 1 }, (_, i): [number, number] => {
    const t = i / n;
    return [(hw + grow) * Math.cos((t * Math.PI) / 2) ** 0.75 * (1 - 0.06 * Math.sin(t * Math.PI)), high + (arch + grow * 1.15) * Math.sin((t * Math.PI) / 2) ** 1.1];
  });
  right[n] = [0, high + arch + grow * 1.25];
  const left = right.slice(0, -1).map(([x, y]): [number, number] => [-x, y]);
  return [[-(hw + grow), -grow * 0], ...left, right[n]!, ...right.slice(0, -1).reverse(), [hw + grow, 0]];
}
/** Half its width at a height above its sill. */
export function widthAt(one: Pick<Hole, "hw" | "high" | "arch">, up: number): number {
  if (up < 0 || up > one.high + one.arch) return -1;
  if (up <= one.high) return one.hw;
  const t = (up - one.high) / one.arch;
  return one.hw * Math.sqrt(Math.max(0, 1 - t ** 1.7));
}

const apart = (a: number, b: number): number => ((((a - b + 180) % 360) + 360) % 360) - 180;
/** How high the broken wall still stands: whole where the beam lies on it. */
const topAt = (deg: number): number => {
  const beam = Math.min(Math.abs(apart(deg, -60)), Math.abs(apart(deg, 120)));
  if (beam < 13) return TOWER.top + 0.1;
  const step = Math.floor(deg / 7);
  return 8.2 + 2.6 * Math.sin(step * 1.9) * Math.sin(step * 0.77 + 1) + (beam < 27 ? 2.6 : 0) + (Math.abs(apart(deg, -17)) < 22 ? -1.7 : 0);
};

/** The gallery is boarded over. */
const BOARDED = [TURN.gallery[1] + 0.2, TURN.gallery[0] - 0.2] as const;

function courses({ mesh, next }: Site, from: number, to: number, r: number, low: number, high: number): void {
  let y = low;
  let row = 0;
  while (y < high - 0.05) {
    const tall = Math.min(high - y, 0.6 + ((row * 7) % 5) * 0.075);
    const y1 = high - y - tall < 0.35 ? high : y + tall;
    const cuts = HOLES.filter((one) => one.r === r && y1 > one.y - 0.02 && y < one.y + one.high + one.arch).map((one) => {
      const half = Math.max(widthAt(one, Math.max(0, y - one.y)), widthAt(one, Math.min(one.high, y1 - one.y)));
      const wide = ((half + 0.16) / r) / DEG;
      return [apart(one.deg, 0) - wide, apart(one.deg, 0) + wide] as const;
    });
    // Under a sill the course goes on, only lower.
    for (const one of HOLES) {
      if (one.r !== r || y > one.y - 0.06 || y1 <= one.y - 0.02 || ![one.deg, one.deg + 360].some((deg) => deg >= from && deg < to)) continue;
      const wide = ((one.hw + 0.18) / r) / DEG;
      for (const [a, b] of [[-1, -0.24], [-0.24, 0.4], [0.4, 1]] as const) block(mesh, one.deg + a * wide, one.deg + b * wide, y, one.y - 0.03, r, stoneTone(next), next, false);
    }
    const boarded = r === TOWER.r && y > Y.gallery - 0.3 && y1 < Y.attic - 0.5;
    for (let deg = from + (from === 0 && to === 360 ? next() * 6 : 0), end = deg + (to - from); deg < end - 0.05;) {
      let long = ((0.85 + next() * 1.25) / r) / DEG;
      if (end - deg - long < 2.2) long = end - deg;
      let parts: [number, number][] = [[deg, deg + long]];
      for (const [a, b] of boarded ? [...cuts, BOARDED] : cuts) {
        parts = parts.flatMap(([p, q]) => {
          const [x, z] = [-180, 0, 180, 360].map((turn) => [a + turn * 2, b + turn * 2] as const).find(([s, t]) => q > s && p < t) ?? [9e9, 9e9];
          if (x > 1e9) return [[p, q]];
          return [[p, Math.min(q, x)], [Math.max(p, z), q]].filter(([s, t]) => t! - s! > 0.35) as [number, number][];
        });
      }
      for (const [a, b] of parts) {
        const top = topAt((a + b) / 2);
        if (y < top) block(mesh, a, b, y, y1, r, stoneTone(next, y < -13 ? mixTone(TONE.stone, TONE.dark, 0.25) : TONE.stone), next, y1 > 5.5);
      }
      deg += long;
    }
    y = y1;
    row++;
  }
}
function block(mesh: Site["mesh"], a: number, b: number, y0: number, y1: number, r: number, tone: Rgb, next: () => number, whole: boolean): void {
  const out = next() < 0.12 ? 0.075 : next() * 0.045;
  const bevel = 0.05;
  const side = (bevel / r) / DEG;
  const look: Look = { color: tone, skin: Skin.stone, id: mesh.freshId() };
  const mid: Vec3 = P(-1, (a + b) / 2, 0);
  const [back, front] = [r + 0.05, r - out];
  const f = [P(front, a + side, y0 + bevel), P(front, b - side, y0 + bevel), P(front, b - side, y1 - bevel), P(front, a + side, y1 - bevel)] as const;
  const c = [P(back, a, y0), P(back, b, y0), P(back, b, y1), P(back, a, y1)] as const;
  face(mesh, f, mid, look);
  const rim = (k: number): Look => ({ ...look, color: scale(tone, k), id: mesh.freshId() });
  face(mesh, [c[3], c[2], f[2], f[3]], [mid[0], 1.5, mid[2]], rim(1.35));
  face(mesh, [c[0], c[1], f[1], f[0]], [mid[0], -1.5, mid[2]], rim(0.42));
  face(mesh, [c[0], c[3], f[3], f[0]], mid, rim(0.6));
  face(mesh, [c[1], c[2], f[2], f[1]], mid, rim(0.75));
  if (!whole) return;
  const far = r + 1;
  solid(mesh, [c[0], c[1], P(far, b, y0), P(far, a, y0)], [c[3], c[2], P(far, b, y1), P(far, a, y1)], look, "02");
}

/** The arch of cut stones around an opening, the way through the wall, and what closes it. */
export function opening(site: Site, one: Hole, plane = wallPlane(one.r, one.deg, one.y), through = 1): void {
  const { mesh, next } = site;
  const line = outline(one);
  const pale = one.kind === "window" || one.kind === "bay";
  const deep = one.kind === "niche" ? 0.42 : one.kind === "door" ? 0.8 : one.kind === "way" ? through : 1;
  const splay = one.kind === "niche" || one.kind === "way" ? 1 : 0.8;
  const [wide, wider] = [outline(one, one.kind === "niche" ? 0.16 : 0.34), outline(one, 0.95)];
  const inwards = plane.n;
  const last = line.length - 1;
  // Whatever the cut courses leave open around it.
  const fill: Look = { color: scale(TONE.stone, 0.6), skin: Skin.stone, id: mesh.freshId() };
  for (let i = 0; i < last; i++) face(mesh, [on(plane, ...line[i]!, -0.06), on(plane, ...line[i + 1]!, -0.06), on(plane, ...wider[i + 1]!, -0.06), on(plane, ...wider[i]!, -0.06)], inwards, fill);
  for (let i = 0; i < last; i++) {
    const [a, b, c, d] = [line[i]!, line[i + 1]!, wide[i + 1]!, wide[i]!];
    const n = i === 0 || i === last - 1 ? Math.max(1, Math.round((b[1] - a[1] || one.high) / 0.55)) : 1;
    for (let k = 0; k < Math.abs(n); k++) {
      const cut = (p: readonly [number, number], q: readonly [number, number], t: number): [number, number] => [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t];
      const [p, q, s, t] = [cut(a, b, k / n), cut(a, b, (k + 1) / n), cut(d, c, (k + 1) / n), cut(d, c, k / n)];
      const long = k % 2 && n > 1 ? 1.12 : 1;
      const proud = 0.06 + next() * 0.04;
      const w: Four = [on(plane, ...p, -0.1), on(plane, ...q, -0.1), on(plane, s[0] * long, s[1], -0.1), on(plane, t[0] * long, t[1], -0.1)];
      const f: Four = [on(plane, ...p, proud), on(plane, ...q, proud), on(plane, s[0] * long, s[1], proud), on(plane, t[0] * long, t[1], proud)];
      stone(mesh, w, f, { color: stoneTone(next, TONE.step, 0.6), skin: Skin.stone }, { bevel: 0.05, skip: "0" });
    }
  }
  // Through the wall: moonlight lies on its right side and on the sill.
  const inside = ([x, y]: readonly [number, number]): Vec3 => on(plane, x, y, 0.02);
  const outside = ([x, y]: readonly [number, number]): Vec3 => on(plane, x * splay, one.high * 0.06 * (1 - splay) + y * (pale ? 0.96 : 1), -deep);
  const own = random(Math.round(one.deg * 7 + one.y * 13) + 4001);
  for (let i = 0; i < last; i++) {
    const [a, b] = [line[i]!, line[i + 1]!];
    const right = (a[0] + b[0]) / 2 > 0;
    const color = pale ? (right ? TONE.moon : mixTone(TONE.cool, TONE.dark, 0.3)) : scale(TONE.stone, 0.75);
    const id = mesh.freshId();
    const towards = middleOf(plane, one, [a, b]);
    if (!pale) {
      face(mesh, [inside(a), inside(b), outside(b), outside(a)], towards, { color, skin: Skin.stone, glow: 0, id });
      continue;
    }
    // Cut stones, two deep and laid in turns, with dark joints; the moon lies on those of its right side, less and less towards the room.
    face(mesh, [inside(a), inside(b), outside(b), outside(a)], towards, { color: scale(TONE.dark, 0.7), skin: Skin.stone, id });
    const rows = i === 0 || i === last - 1 ? Math.max(1, Math.round(Math.abs(b[1] - a[1]) / 0.42)) : 1;
    const spot = (up: number, into: number): Vec3 => {
      const p = [a[0] + (b[0] - a[0]) * up, a[1] + (b[1] - a[1]) * up] as const;
      const at = mix3(inside(p), outside(p), into);
      const long = Math.hypot(...towards) || 1;
      return [at[0] + (towards[0] / long) * 0.012, at[1] + (towards[1] / long) * 0.012, at[2] + (towards[2] / long) * 0.012];
    };
    for (let k = 0; k < rows; k++) {
      const cut = (k + i) % 2 ? 0.36 : 0.62;
      const gap = 0.035 / rows + (rows === 1 ? 0.02 : 0);
      for (const [from, to] of [[0, cut - 0.018], [cut + 0.018, 1]] as const) {
        const moon = right ? 0.1 + 0.26 * ((from + to) / 2) ** 1.4 : 0;
        const tone = right ? mixTone(TONE.cool, TONE.moon, 0.3 + 0.45 * ((from + to) / 2) + own() * 0.2) : mixTone(TONE.cool, TONE.dark, 0.2 + own() * 0.3);
        face(mesh, [spot(k / rows + gap, from), spot((k + 1) / rows - gap, from), spot((k + 1) / rows - gap, to), spot(k / rows + gap, to)], towards, { color: scale(tone, 0.86 + own() * 0.24), skin: Skin.stone, glow: moon, id: 1 + ((id + k * 41 + (from ? 97 : 0)) % 253) });
      }
    }
  }
  if (one.kind !== "door" && one.kind !== "way") {
    const sill: Look = { color: pale ? TONE.moon : TONE.step, skin: Skin.stone, glow: pale ? 0.3 : 0, id: mesh.freshId() };
    face(mesh, [inside(line[0]!), inside(line[last]!), outside(line[last]!), outside(line[0]!)], [0, 1, 0], sill);
    const w = one.hw + 0.3;
    stone(mesh, [on(plane, -w, -0.24, -0.1), on(plane, w, -0.24, -0.1), on(plane, w, -0.24, 0.13), on(plane, -w, -0.24, 0.13)], [on(plane, -w, 0, -0.1), on(plane, w, 0, -0.1), on(plane, w, 0, 0.13), on(plane, -w, 0, 0.13)], { color: TONE.edge, skin: Skin.stone }, { bevel: 0.05 });
  }
  if (one.kind === "window") {
    throwLight(site, on(plane, 0, one.high * 0.6, 1.4), "#8fa9ee", 0.6 * one.hw, 5.6, 4.5);
    // Some have kept the iron of their panes.
    if (Math.sin(one.deg * 3.1 + one.y) > 0.1) {
      const iron: Look = { color: TONE.dark, map: FINE_STROKES };
      const bar = (x0: number, y0: number, x1: number, y1: number): void => mesh.bar(on(plane, x0, y0, -deep * 0.8), on(plane, x1, y1, -deep * 0.8), 0.028, iron, 4);
      bar(0, 0, 0, one.high + one.arch);
      for (let y = 0.55; y < one.high + 0.2; y += 0.62) bar(-one.hw, y, one.hw * (y > one.high * 0.7 && one.hw < 0.9 ? 0.05 : 1), y);
    }
  }
  if (one.kind === "niche") {
    for (let i = 1; i < last; i++) face(mesh, [on(plane, ...line[i]!, -deep), on(plane, ...line[i + 1]!, -deep), on(plane, 0, 0, -deep), on(plane, 0, 0, -deep)], inwards, { color: scale(TONE.warm, 0.7), skin: Skin.stone, id: 7 });
    face(mesh, [on(plane, ...line[0]!, -deep), on(plane, ...line[1]!, -deep), on(plane, 0, 0, -deep), on(plane, 0, 0, -deep)], inwards, { color: scale(TONE.warm, 0.7), skin: Skin.stone, id: 7 });
  }
  if (one.kind === "door") {
    const frame = frameAt(mesh, ...on(plane, 0, 0, -deep + 0.1), one.deg * DEG);
    for (let i = 0; i < 6; i++) frame.box(-0.8 + i * 0.32, 0, 0, 0.31, one.high + one.arch, 0.1, { color: scale(TONE.woodDark, 0.8 + next() * 0.5), skin: Skin.wood }, { bevel: 0.02 });
    for (const y of [0.5, 1.7]) frame.box(0, y, -0.07, 1.7, 0.14, 0.05, { color: TONE.iron });
    hoop(mesh, planeOf(frame.at(-0.45, 1.15, -0.1), frame.way(-1, 0, 0), [0, 1, 0]), 0.09, 0.13, 0, 0.04, { color: TONE.brassDark, map: FINE_STROKES }, 10);
  }
  if (one.kind === "bay") {
    // Slats are left high in the arch only; the shutters hang open beside it.
    for (let y = one.high + 0.4; y < one.high + one.arch - 0.25; y += 0.3) {
      const half = widthAt(one, y) - 0.04;
      const [a, b] = [on(plane, -half, y, -0.2), on(plane, half, y, -0.2)];
      const [c, d] = [on(plane, half, y - 0.16, -0.5), on(plane, -half, y - 0.16, -0.5)];
      const up = (p: Vec3): Vec3 => [p[0], p[1] + 0.045, p[2]];
      if (Math.sin(y * 9 + one.deg) < 0.72) solid(mesh, [a, b, c, d], [up(a), up(b), up(c), up(d)], { color: TONE.woodLit, skin: Skin.wood });
    }
    // A low rail keeps whoever looks out from falling.
    const iron: Look = { color: TONE.iron, map: FINE_STROKES };
    mesh.bar(on(plane, -one.hw, 0.62, -0.5), on(plane, one.hw, 0.62, -0.5), 0.03, { ...iron, color: TONE.ironLit }, 6);
    for (let x = -one.hw + 0.17; x < one.hw; x += 0.29) mesh.bar(on(plane, x, 0, -0.5), on(plane, x, 0.62, -0.5), 0.014, iron, 4);
    throwLight(site, on(plane, 0, 1.6, 1.6), "#9db6f6", 0.95, 6.5, 4.5);
  }
}
const middleOf = (plane: ReturnType<typeof wallPlane>, one: Hole, [a, b]: readonly [readonly [number, number], readonly [number, number]]): Vec3 => {
  const [from, to] = [on(plane, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2, 0), on(plane, 0, one.high * 0.6, 0)];
  return [to[0] - from[0], to[1] - from[1], to[2] - from[2]];
};
/** Where the niches are, for whoever puts something into them. */
export const NICHES = HOLES.filter(({ kind }) => kind === "niche");

export function walls(site: Site): void {
  const { mesh, next } = site;
  const [bayTo, bayFrom] = [BAY.to + 360, BAY.from + 360];
  courses(site, 0, 360, TOWER.r, BAY.high, TOWER.top);
  courses(site, bayFrom, bayTo + 360, TOWER.r, TOWER.ledge, BAY.high);
  courses(site, bayTo, bayFrom, TOWER.foot, TOWER.ledge, BAY.high);
  courses(site, 0, 360, TOWER.foot, Y.dial, TOWER.ledge);
  courses(site, 0, 360, TOWER.foot, DEEP.low, Y.dial);
  for (const one of HOLES) opening(site, one);

  // Where the tower grows wider: a cornice, and the ceiling of the bay with its two cheeks.
  const under: Look = { color: scale(TONE.stone, 0.5), skin: Skin.stone, id: mesh.freshId() };
  const ceiling = (a: number, b: number, y: number): void => {
    for (let deg = a; deg < b - 0.01; deg += 4) face(mesh, [P(TOWER.r - 0.02, deg, y), P(TOWER.r - 0.02, deg + 4, y), P(TOWER.foot + 0.1, deg + 4, y), P(TOWER.foot + 0.1, deg, y)], [0, -1, 0], under);
  };
  const cornice = (a: number, b: number, y: number, r: number): void => {
    for (let deg = a; deg < b - 0.5; deg += 4.8) wedge(mesh, r - 0.16, r + 0.1, deg, Math.min(b, deg + 4.7), y + 0.34, y + 0.34, 0.34, { color: stoneTone(next, TONE.step, 0.6), skin: Skin.stone }, { bevel: 0.06 });
  };
  ceiling(bayFrom, bayTo + 360, TOWER.ledge);
  ceiling(bayTo, bayFrom, BAY.high);
  cornice(bayFrom, bayTo + 360, TOWER.ledge, TOWER.r);
  cornice(bayTo, bayFrom, BAY.high, TOWER.r);
  for (const [deg, to] of [[bayTo, 1], [bayFrom, -1]] as const) {
    for (let y = TOWER.ledge; y < BAY.high - 0.05; y += 0.58) face(mesh, [P(TOWER.r - 0.05, deg, y), P(TOWER.foot + 0.1, deg, y), P(TOWER.foot + 0.1, deg, y + 0.58), P(TOWER.r - 0.05, deg, y + 0.58)], [Math.cos(deg * DEG) * to, 0, -Math.sin(deg * DEG) * to], { color: stoneTone(next), skin: Skin.stone });
  }
  // The shutters of the bay stand open against its piers.
  for (const deg of BAYS) {
    for (const side of [-1, 1]) {
      const plane = wallPlane(TOWER.foot, deg + side * 5.15, -13.65);
      if (deg === -372 && side === 1) continue;
      const tone = scale(TONE.teal, 0.8 + next() * 0.3);
      const f = frameAt(mesh, ...on(plane, 0, 0, 0.1), (deg + side * 5.15) * DEG);
      for (const x of [-0.17, 0.17]) f.box(x, 0, 0, 0.06, 2.55, 0.07, { color: tone, skin: Skin.wood });
      for (let y = 0.05; y < 2.5; y += 0.17) f.box(0, y, 0, 0.3, 0.1, 0.045, { color: scale(tone, 0.8 + next() * 0.4), skin: Skin.wood });
    }
  }

  // What the pendulum has cut into the wall where it swings furthest.
  const scar = wallPlane(TOWER.r - 0.1, -150, -2.2);
  for (const [x, y, long, lean] of [[-0.9, 0.5, 1.7, 0.25], [-0.2, -0.1, 2.2, 0.18], [0.5, 0.8, 1.4, 0.3], [1, -0.4, 1, 0.12]] as const) stroke(mesh, scar, x, y - long / 2, x + lean, y + long / 2, 0.09, 0.02, { color: scale(TONE.dark, 0.5), id: mesh.freshId() }, 0.02);

  beams(site);
}

/** The timbers over the shaft, which carry the pendulum. */
function beams({ mesh, next }: Site): void {
  const timber = (a: Vec3, b: Vec3, wide: number, high: number, tone: Rgb): void => {
    const heading = Math.atan2(b[0] - a[0], b[2] - a[2]);
    const [px, pz] = [Math.cos(heading) * wide / 2, -Math.sin(heading) * wide / 2];
    const end = (p: Vec3, y: number): [Vec3, Vec3] => [[p[0] - px, p[1] + y, p[2] - pz], [p[0] + px, p[1] + y, p[2] + pz]];
    const [a0, a1] = end(a, -high);
    const [b0, b1] = end(b, -high);
    const [a2, a3] = end(a, 0);
    const [b2, b3] = end(b, 0);
    stone(mesh, [a0, a1, b1, b0], [a2, a3, b3, b2], { color: tone, skin: Skin.wood }, { bevel: 0.06, edge: 1.4 });
  };
  const n = 8;
  for (let i = 0; i < n; i++) for (const side of [-0.52, 0.52]) {
    const p = (k: number): Vec3 => {
      const [x, , z] = P(15.8 - (31.6 * k) / n, -60, 0);
      const [ox, , oz] = P(side, 30, 0);
      return [x + ox, 14.9, z + oz];
    };
    timber(p(i), p(i + 1), 0.5, 0.75, scale(TONE.wood, 0.8 + next() * 0.4));
  }
  for (const [r, deg] of [[11, -60], [6, -60], [5.5, 120], [10.6, 120]] as const) {
    const [x, , z] = P(r, deg, 0);
    const [ox, , oz] = P(1.15, 30, 0);
    timber([x - ox, 15.25, z - oz], [x + ox, 15.25, z + oz], 0.4, 0.4, scale(TONE.woodDark, 1.2));
  }
  // Braces from the wall, and the iron yoke in which the chain turns.
  for (const deg of [-60, 120]) for (const side of [-3, 3]) {
    const [a, b] = [P(15, deg + side, 9.8), P(9.6, deg + side * 0.6, 14.3)];
    mesh.bar(a, b, 0.2, { color: scale(TONE.wood, 0.9), skin: Skin.wood, map: 0 }, 4);
  }
  hoop(mesh, planeOf([0, 15, 0], P(1, 30, 0), [0, 1, 0]), 0.16, 0.34, -0.8, 0.8, { color: TONE.ironLit, map: FINE_STROKES }, 14, { bevel: 0.05 });
  // Ropes and chains that nobody has pulled for a long time.
  for (const [r, deg, y0, y1, w] of [[7.4, 124, 14.4, -5.6, 0.2], [5.4, 114, 14.4, 1.2, 0.16], [10.2, 117, 14.4, 5, 0.16], [9, -57, 14.2, 8.2, 0.16]] as const) {
    const [x, , z] = P(r, deg, 0);
    chain(mesh, [x, y0, z], [x, y1, z], w, { color: TONE.ironLit });
    if (y1 < 2) {
      mesh.lathe(x, y1 - 1.5, z, [[0, 0], [0.3, 0.06], [0.36, 0.2], [0.36, 1.2], [0.28, 1.36], [0.1, 1.44], [0.06, 1.56], [0, 1.58]], { color: TONE.brassDark, map: FINE_STROKES }, 14);
      for (const y of [0.3, 1.05]) mesh.lathe(x, y1 - 1.5 + y, z, [[0.36, 0], [0.4, 0.03], [0.4, 0.09], [0.36, 0.12]], { color: TONE.brass, map: FINE_STROKES }, 14);
    }
  }
}
