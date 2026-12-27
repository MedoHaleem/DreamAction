import { Matrix4 } from "three";
import { crankAt, cranks, jackAt, liesAt, type MidnightOwn, STONE_AT } from "../../../src/levels/places/midnight";
import { CURTAIN, DOMINO, DOMINOES, HORSES, horseAt, JACK, JACKS, LATCHES, LIMELIGHTS, limelightAt, PAPERS, RING, WAITS, Y } from "../../../src/levels/places/midnight-plan";
import { P } from "../../../src/levels/places/midnight-way";
import type { Happening, World, Zone } from "../../../src/levels/world";
import { hex, PaintMesh, type Rgb, type Vec3 } from "../../../src/ui/campaign/town/mesh";
import type { Mood } from "../mood";
import type { Kit, Scene, Shown, Thing } from "../things";
import { fine, L, type Look, T, tint } from "./midnight-kit";
import { AUDIENCE, DOOR, HANGING, HOUSES, LAMPS_AT } from "./midnight-theatre";
import { AXLE, crank, domino, glove, hand, horse, lampDrum, latch, puppet, puppetHead, screen, shutter, spring } from "./midnight-toys";
import { silk } from "./opera-kit";

/** The toys at play: all on the way to midnight that moves, opens, strikes, falls or listens. The clock and the last scene are in `midnight-moves.ts`. */

const { sin, cos, PI, max, min, abs, floor, hypot, atan2 } = Math;
const [EMBER, CREAM, GOLD, AMBER] = [hex("#ff4a22"), hex("#fff3d2"), hex("#ffd75e"), hex("#ffb02e")];
const clamp = (v: number, low = 0, high = 1): number => max(low, min(high, v));
const smooth = (a: number, b: number, v: number): number => {
  const k = clamp((v - a) / (b - a));
  return k * k * (3 - 2 * k);
};

/** The light of each part. The last is the level's own: the midnight scene leads it. */
const MOODS: readonly Partial<Omit<Mood, "sky">>[] = [
  { air: "#3d2440", below: "#5c3f4c", above: "#76688f", moon: "#b89cc0", haze: { clear: 20, each: 0.01, most: 0.76 } },
  { air: "#1f3059", below: "#3d4468", above: "#5c74b0", moon: "#9db6ea", haze: { clear: 28, each: 0.007, most: 0.68 } },
  { air: "#3a2c3c", below: "#6a4c3c", above: "#8a7a86", moon: "#c4ab9c", haze: { clear: 24, each: 0.009, most: 0.72 } },
  { air: "#33285c", below: "#54406c", above: "#7a70b4", moon: "#b9a6e6", haze: { clear: 28, each: 0.007, most: 0.68 } },
  // The second turn: the cabinet's umber, the house's faded rose, brass, and the carousel gone wrong.
  { air: "#3b2c34", below: "#6a4e3c", above: "#8c7f74", moon: "#d8c4a0", haze: { clear: 26, each: 0.008, most: 0.7 } },
  { air: "#4a2f50", below: "#6c4658", above: "#8a7598", moon: "#cbb6e4", haze: { clear: 26, each: 0.008, most: 0.7 } },
  { air: "#4a3a34", below: "#6e5434", above: "#8c7c68", moon: "#e2c690", haze: { clear: 30, each: 0.007, most: 0.68 } },
  { air: "#4a1c3a", below: "#6a2c44", above: "#8c5478", moon: "#e896a8", haze: { clear: 26, each: 0.008, most: 0.7 } },
  { air: "#1a2e5c", below: "#34406a", above: "#5674b4", moon: "#9cc0f2", haze: { clear: 26, each: 0.007, most: 0.7 } },
  // The third: deep water, a stoker's red, a dark house, and silver above it all.
  { air: "#0c2c48", below: "#164460", above: "#4486a4", moon: "#a4e0f0", haze: { clear: 22, each: 0.01, most: 0.78 } },
  { air: "#34160f", below: "#5a2a1e", above: "#705048", moon: "#8494b4", haze: { clear: 22, each: 0.01, most: 0.74 } },
  { air: "#1c1024", below: "#382438", above: "#4c3c5c", moon: "#7c6ca0", haze: { clear: 24, each: 0.009, most: 0.74 } },
  { air: "#30406f", below: "#3c4a80", above: "#8698cc", moon: "#dfe9ff", haze: { clear: 34, each: 0.006, most: 0.62 } },
  {},
];
/** While thunder is made the whole cellar stands in white light. */
const FLASH = { above: "#c4d2ff", below: "#7c88b8", moon: "#ffffff" } as const;
/** The tune of the carousel, as paces of one bell; 0 is a rest. */
const TUNE = [1, 0, 1.26, 1.5, 0, 1.26, 1.68, 0, 1.5, 1.26, 0, 1.12, 1, 0, 0.84, 1] as const;

export function play(kit: Kit): Pick<Shown, "show" | "happen"> {
  const { quick } = kit;
  const all: Thing[] = [];
  const of = (build: (m: PaintMesh) => void, most = 1): Thing => {
    const mesh = new PaintMesh();
    build(mesh);
    const thing = kit.thing(mesh, most);
    all.push(thing);
    return thing;
  };
  const horses = [of((m) => horse(m), 3), of((m) => horse(m, T.candy, L.silver), 3)];
  const keys = [false, true].map((hot) => of((m) => crank(m, hot), 3));
  const latches = [false, true].map((shut) => of((m) => latch(m, shut), 2));
  const [gloves, springs] = [of(glove, 3), of(spring, 3)];
  const palm = of(hand);
  const drums = of(lampDrum, 2);
  const stones = DOMINOES.map(({ pips }) => of((m) => domino(m, pips)));
  const papers = [false, true].map((torn) => of((m) => screen(m, PAPERS[0].hw, torn), PAPERS.length));
  const heads = [0, 1, 2].map((kind) => of((m) => puppetHead(m, kind), max(HANGING.filter((one) => one.kind % 3 === kind).length, AUDIENCE.filter((one) => one.kind % 3 === kind).length)));
  const bodies = [0, 1, 2, 3, 4].map((kind) => of((m) => puppet(m, kind, 0.03 * (kind % 3)), 4));
  // On each hook a bit of cut string, and on the one that was free from the beginning four, in his size.
  const hooks = of((m) => {
    for (const { x, y, z } of HANGING) {
      m.bar([x, y + 1.6, z], [x, y + 12, z], 0.018, T.string, 3);
      m.wire([[x, y + 1.64, z], [x + 0.12, y + 1.5, z], [x, y + 1.36, z], [x - 0.12, y + 1.46, z]], 0.03, L.iron, 5);
      for (const s of [-1, 1]) m.bar([x, y + 1.4, z], [x + s * 0.1, y + 0.9 - 0.12 * s, z + 0.05], 0.01, T.string, 3);
    }
    const [x, z] = [33, -130];
    m.box(x, 3, z, 1.2, 0.08, 0.14, T.umber, "");
    m.box(x, 3, z, 0.14, 0.08, 0.9, T.umber, "");
    m.bar([x, 3, z], [x, 14, z], 0.03, T.string, 4);
    for (const [dx, dz, low] of [[-0.55, 0, 1.25], [0.55, 0, 1.25], [0, -0.4, 0.62], [0, 0.4, 0.62]] as const) {
      m.bar([x + dx, 3, z + dz], [x + dx, low, z + dz], 0.022, { ...L.scarlet, glow: 0.5 }, 4);
      m.wire(Array.from({ length: 9 }, (_, i): Vec3 => [x + dx + sin((i * PI) / 4) * 0.09, low - 0.09 + cos((i * PI) / 4) * 0.09, z + dz]), 0.018, { ...L.scarlet, glow: 0.5 }, 4);
    }
  });
  const doors = of(shutter, HOUSES.length * 2);
  const cloth = of((m) => {
    const { hw } = CURTAIN;
    silk(m, hw, CURTAIN.high, 13, [L.wine, L.crimson, tint(L.scarlet, 0.92)], { swell: 0.24 });
  });
  // A pool of light: rays of cream that lie on the boards, bright at the rim.
  const pool = of((m) => {
    const look: Look = { ...fine(T.cream), glow: 0.5 };
    for (let i = 0; i < 28; i++) {
      const [a, b] = [(i * PI) / 14, ((i + 0.55) * PI) / 14];
      const p = (t: number, r: number): Vec3 => [sin(t) * r, 0.018, cos(t) * r];
      m.quad(p(a, 2.25), p(b, 2.25), p(b, 1.1 + (i % 3) * 0.3), p(a, 1.1 + (i % 3) * 0.3), look, [0, 1, 0]);
    }
  });
  // Shadows on the paper: a tin soldier with his tall shako, the drum before him, and the bayonet over his shoulder.
  const shadow = of((m) => {
    const ink: Look = { ...fine(L.ink), id: m.freshId() };
    const flat = (points: readonly (readonly [number, number])[]): void => {
      for (let i = 1; i < points.length - 1; i++) m.twoSided([0, points[0]![1], points[0]![0]], [0, points[i]![1], points[i]![0]], [0, points[i + 1]![1], points[i + 1]![0]], [0, points[0]![1], points[0]![0]], ink);
    };
    for (const x of [-0.19, 0.19]) flat([[x - 0.13, 0], [x + 0.13, 0], [x + 0.12, 0.9], [x - 0.12, 0.9]]);
    flat([[-0.32, 0.8], [0.32, 0.8], [0.4, 1.42], [-0.4, 1.42]]);
    flat(Array.from({ length: 12 }, (_, i) => [sin((i * PI) / 6) * 0.4, 0.98 + cos((i * PI) / 6) * 0.3] as const));
    flat(Array.from({ length: 10 }, (_, i) => [sin((i * PI) / 5) * 0.16, 1.55 + cos((i * PI) / 5) * 0.17] as const));
    flat([[-0.2, 1.64], [0.2, 1.64], [0.24, 2.02], [-0.24, 2.02]]);
    flat([[-0.05, 2.02], [0.05, 2.02], [0.08, 2.3], [-0.08, 2.3]]);
    for (const s of [-1, 1]) flat([[s * 0.34, 1.32], [s * 0.54, 1.3], [s * 0.52, 1.44], [s * 0.34, 1.46]]);
    flat([[0.4, 0.7], [0.47, 0.7], [0.6, 2.1], [0.57, 2.1]]);
  }, 9);
  const fleck = (look: Look, w: number, h: number): Thing => of((m) => m.twoSided([-w, 0, 0], [0, -h * 0.6, 0.04], [w, 0, 0], [0, h, 0.02], look), 60);
  const [dust, stars, bits] = [fleck({ ...T.cream, glow: 0.35 }, 0.03, 0.04), fleck({ ...T.paper, glow: 1.1 }, 0.05, 0.08), fleck({ ...T.sugar, glow: 0.9 }, 0.045, 0.06)];

  const [m1, m2, m3] = [new Matrix4(), new Matrix4(), new Matrix4()];
  const turns = HANGING.map(({ turn }) => turn);
  let [part, led, from, rose, note, last, flash] = [-1, 1, 0, 0, -1, 0, 0];

  function mood(w: World, dt: number, staged: boolean): void {
    if (w.part !== part) [from, part, led] = [part < 0 ? w.part : part, w.part, part < 0 ? 1 : 0];
    led = min(1, led + dt / 2.5);
    if (staged || !kit.mood) return;
    flash = max(0, flash - dt * 2.2);
    const [at, k] = led < 0.5 ? [MOODS[from]!, 1 - led * 2] : [MOODS[part]!, led * 2 - 1];
    // Twice, as lightning does.
    kit.mood(flash > 0.7 || (flash > 0.25 && flash < 0.5) ? { ...at, ...FLASH } : at, k);
  }

  function theatre({ w, hero, dt, dream }: Scene): void {
    // Later every hook is empty, and they who hung there are the house before which he plays.
    const house = w.part === P.wings && hero.y < 6;
    if (w.part >= P.wings) hooks.put(m1.identity());
    if (w.part < P.bench || house) {
      (house ? AUDIENCE : HANGING).forEach(({ x, y, z, kind, turn }, i) => {
        // They look after him, each in its own time, and never while he stands right before them.
        const gap = hypot(hero.x - x, hero.z - z);
        const wish = gap < 16 ? atan2(hero.x - x, hero.z - z) : turn;
        const off = atan2(sin(wish - turns[i]!), cos(wish - turns[i]!));
        turns[i] = turns[i]! + off * min(1, dt * (0.35 + (i % 4) * 0.3));
        heads[kind % 3]!.put(m1.makeRotationY(turns[i]!).multiply(m2.makeRotationZ(0.16 * sin(dream * 0.5 + i))).setPosition(x, y, z));
        bodies[kind % 5]!.put(m1.makeRotationY(turn).setPosition(x, y, z));
      });
    }
    // The great curtain is flown up into the arch.
    // It is nearly up when he may pass.
    const { begun } = w.beats["b-reveal"]!;
    rose = w.part > 0 ? 1 : begun !== null && w.time - begun > WAITS.curtain - 2.2 ? min(1, rose + dt / 2.6) : 0;
    const up = smooth(0, 1, rose);
    if (w.part === P.wings) cloth.put(m1.makeTranslation(CURTAIN.x, 0, CURTAIN.z));
    if (w.part < P.carousel) cloth.put(m1.makeScale(1, max(0.06, 1 - up * 0.94), 1).setPosition(CURTAIN.x, CURTAIN.high * up * 0.94, CURTAIN.z));
  }

  function limelights({ w, dream, eye }: Scene): void {
    LIMELIGHTS.forEach(({ beats, r }, i) => {
      const on = beats.some((beat) => w.beats[beat]!.begun !== null && w.beats[beat]!.done === null);
      const at = on ? limelightAt(i, dream) : { x: LIMELIGHTS[i]!.x, y: 0, z: LIMELIGHTS[i]!.z };
      const [x, y, z] = [LAMPS_AT[i]![0], LAMPS_AT[i]![1] + AXLE, LAMPS_AT[i]![2] - (i ? 1.2 : 0)];
      const [dx, dy, dz] = [at.x - x, at.y - y, at.z - z];
      drums.put(m1.makeRotationY(atan2(dx, dz)).multiply(m2.makeRotationX(atan2(-dy, hypot(dx, dz)))).setPosition(x, y, z));
      if (!on) return;
      pool.at(at.x, at.y + 0.02, at.z, dream * 0.3);
      quick.hoop([at.x, at.y + 0.04, at.z], r, 0.09, CREAM, 0.95, 30);
      const far = hypot(dx, dy, dz);
      for (let k = 0; k < 9; k++) {
        const a = (k * PI * 2) / 9 + dream * 0.12;
        const start = 1 / far;
        const [ex, ez] = [at.x + sin(a) * r * 0.96, at.z + cos(a) * r * 0.96];
        // None right before the lens, where a ray would be a bar.
        const along = clamp(((eye[0] - x) * (ex - x) + (eye[1] - y) * dy + (eye[2] - z) * (ez - z)) / (far * far));
        if (hypot(x + (ex - x) * along - eye[0], y + dy * along - eye[1], z + (ez - z) * along - eye[2]) < 4.5) continue;
        quick.beam([x + (ex - x) * start, y + dy * start, z + (ez - z) * start], [ex, at.y + 0.05, ez], 0.022, CREAM, 0.42);
      }
    });
  }

  function bench({ w, dream }: Scene, own: MidnightOwn): void {
    if (w.part < 1 || w.part > 3) return;
    HOUSES.forEach(({ x, z, turn }, i) => {
      const { begun } = w.beats["b-duel"]!;
      const t = begun === null ? -1 : w.time - begun - [3.4, 6.4][i]!;
      const open = 2 * smooth(0, 0.18, t) * (1 - smooth(3, 3.8, t)) + 0.04 * sin(dream * 9) * (t > 0.2 && t < 3 ? 1 : 0);
      for (const s of [-1, 1]) {
        const [ox, oz] = [s * DOOR.half, DOOR.z + 0.02];
        doors.put(m1.makeRotationY(turn + (s > 0 ? PI + open : -open)).setPosition(x + ox * cos(turn) + oz * sin(turn), Y.bench + DOOR.y, z - ox * sin(turn) + oz * cos(turn)));
      }
    });
    JACKS.forEach(({ x, z, turn, reach }, i) => {
      const jammed = own.jammed[i]!;
      const playing = w.beats["b-jacks"]!.begun !== null && w.beats["b-jacks"]!.done === null;
      const t = playing && !jammed ? jackAt(i, own.jacks) : null;
      const { warn, lasts, back } = JACK;
      const winds = t !== null && t < warn ? t / warn : 0;
      let out = 0;
      if (t !== null && t >= warn) out = t < warn + 0.09 ? (t - warn) / 0.09 : t < warn + lasts ? 1 : 1 - smooth(warn + lasts, warn + lasts + back, t);
      const shake = winds * 0.03 * sin(dream * 60);
      const place = m3.makeRotationY(turn).setPosition(x, Y.bench + JACK.r, z);
      const hot = playing && cranks(own, i);
      const key = crankAt(i);
      // It spins as it winds up, runs back as the glove flies, and sticks askew once it is jammed.
      keys[hot ? 1 : 0]!.put(m1.makeRotationZ(jammed ? 0.34 : 0).multiply(m2.makeRotationY(turn + (jammed ? 0.5 : winds * winds * 26 - out * 5))).setPosition(key.x, key.y + shake, key.z));
      if (hot) quick.hoop([key.x, key.y, key.z], 0.72 + 0.07 * sin(dream * 12), 0.07, AMBER, 0.8, 18);
      const tip = jammed ? 1.5 : 0.42 - winds * 0.4 + out * (reach - 0.9) + shake;
      // Out of a jammed box it hangs down to the boards.
      if (jammed) place.multiply(m2.makeRotationX(0.3));
      gloves.put(m1.copy(place).multiply(m2.makeRotationZ(0.06 * sin(dream * 2 + i)).setPosition(shake, 0, tip)));
      springs.put(m1.copy(place).multiply(m2.makeScale(1, 1, max(0.3, tip + JACK.r - 0.15)).setPosition(0, 0, -JACK.r + 0.15)));
    });
  }

  function latched({ w, clock }: Scene, own: MidnightOwn): void {
    if (w.part > 2) return;
    const on = w.beats["b-lured"]!.begun !== null && w.beats["b-lured"]!.done === null;
    // They sit on the posts of the gate, and are gone up with it.
    if (!on) return;
    LATCHES.forEach(({ x, y, z }, i) => {
      const shut = i >= own.latches;
      latches[shut ? 1 : 0]!.put(m1.makeRotationY(PI / 2).setPosition(x, y, z));
      if (shut) quick.hoop([x + 0.1, y - 1.88, z], 0.5 + 0.06 * sin(clock * 4), 0.08, GOLD, 0.9, 18);
    });
    // The blow runs along the bridge to the latch.
    const t = own.sprung ? (w.time - own.sprung.at) / 0.45 : 1;
    if (t >= 1) return;
    const [{ from }, to] = [own.sprung!, LATCHES[own.latches - 1]!];
    const spot = (k: number): Vec3 => [from.x + (to.x - from.x) * k, from.y + (to.y - from.y) * k + sin(k * PI) * 1.6, from.z + (to.z - from.z) * k];
    for (let k = 0; k < 6; k++) quick.beam(spot(max(0, t - 0.05 * k - 0.05)), spot(max(0, t - 0.05 * k)), 0.13 - k * 0.018, GOLD, 1.3 - k * 0.15);
  }

  function gallery({ w, dream }: Scene): void {
    if (w.part < 1 || w.part > 3) return;
    let count = 0;
    for (const { id, x, z, hw } of PAPERS) {
      const torn = w.off.has(id);
      papers[torn ? 1 : 0]!.at(x, Y.bench, z);
      if (torn) continue;
      for (const foe of w.foes) {
        const behind = foe.x - x;
        if (behind < 0.4 || behind > 7 || count >= 9 || abs(foe.y - Y.bench) > 1.5) continue;
        const k = 1.06 + behind * 0.06;
        const at = z + (foe.z - z) * k;
        if (abs(at - z) > hw - 0.4) continue;
        count++;
        shadow.put(m1.makeScale(1, k * (1 + 0.02 * sin(dream * 5 + foe.id)), k).setPosition(x - 0.05, Y.bench + 0.12, at));
      }
    }
  }

  function carousel({ w, dream, clock }: Scene, own: MidnightOwn): void {
    if (w.part < 1 || w.part > 8) return;
    const runs = own.gallop / HORSES.pace;
    for (let i = 0; i < HORSES.count; i++) {
      const at = horseAt(i, own.turned);
      const bob = 0.28 * sin(dream * 5.2 * (runs > 0.05 ? 1 : 0) + i * 2.1) * (0.35 + 0.65 * runs);
      horses[i % 2]!.put(m1.makeRotationY(at.turn).multiply(m2.makeRotationX(-0.12 * runs * cos(dream * 5.2 + i * 2.1))).setPosition(at.x, at.y + 0.12 + bob, at.z));
      // Behind each a streak, so that it is seen which way they run.
      if (runs > 0.5) for (let k = 1; k < 4; k++) {
        const past = horseAt(i, own.turned - 0.1 - k * 0.055);
        quick.box([past.x, at.y + 0.5 + k * 0.32, past.z], [0.04, 0.04, 0.7], i % 2 ? L.silver.color : GOLD, 0.5, [0, past.turn, 0]);
      }
    }
    const state = w.beats["b-gallop"]!;
    if (state.begun !== null && state.done === null) {
      const hot = runs < 0.95 ? 0.5 + 0.5 * abs(sin(clock * 9)) : 0.85;
      for (const s of [-1, 1]) quick.hoop([RING.x, Y.carousel + 0.03, RING.z], HORSES.r + s * 1.15, 0.12, EMBER, hot, 64);
    }
    // A music box, that wakes and runs down with them.
    if (own.gallop > 0.06) {
      const beat = floor(own.turned / 0.19);
      if (beat !== note) {
        const pace = TUNE[((beat % TUNE.length) + TUNE.length) % TUNE.length]!;
        if (pace) kit.sound("clock-bell", { x: RING.x, y: Y.carousel + 3, z: RING.z }, 0.28, pace * 1.5 * (0.6 + 0.4 * runs));
      }
      note = beat;
    }
  }

  function bridge({ w, mover, clock }: Scene, own: MidnightOwn): void {
    if (w.part > 2 && w.part < 9) {
      const at = mover("hand");
      palm.put(m1.makeRotationY(at.turn).setPosition(at.x, at.y, at.z));
      // Until he stands on it, a ring of gold on the palm.
      const state = w.beats["b-hand"]!;
      if (state.begun !== null && own.ride === null) quick.hoop([at.x, at.y + 0.05, at.z], 1.5 + 0.25 * sin(clock * 3), 0.1, GOLD, 1, 24);
    }
    if (w.part < 3) return;
    DOMINOES.forEach(({ x, y, z, turn }, i) => {
      const t = own.falling === null ? -1 : own.falling - liesAt(i);
      const k = clamp(1 + t / DOMINO.falls);
      // It falls as things do, faster and faster, and jumps once when it lies.
      const rocks = i === 0 && own.falling === null && own.leans > 0 ? 0.05 * (own.leans / WAITS.push) * (1 - cos((own.leans / 0.7) * PI * 2)) : 0;
      const lean = (PI / 2) * (k * k * k) - (t > 0 && t < 0.3 ? 0.045 * sin((t / 0.3) * PI) : 0) + rocks;
      const back = DOMINO.long / 2;
      stones[i]!.put(m1.makeRotationY(turn).multiply(m2.makeRotationX(lean)).setPosition(x - sin(turn) * back, y - DOMINO.thick * (1 - k / 2), z - cos(turn) * back));
    });
  }

  function push({ w, clock }: Scene, own: MidnightOwn): void {
    const { begun, done } = w.beats["b-dominoes"]!;
    if (begun === null || done !== null || own.falling !== null) return;
    // Here he leans on it: a ring of gold that fills as it gives way.
    const at: Vec3 = [STONE_AT.x, STONE_AT.y + 0.04, STONE_AT.z - 1.1];
    quick.hoop(at, 0.8 + 0.05 * sin(clock * 3), 0.08, GOLD, 0.8, 26);
    if (own.leans > 0) quick.hoop(at, 0.55, 0.2, GOLD, 1.2, 26, 0, (own.leans / WAITS.push) * PI * 2);
  }

  function lanes(zone: Zone): void {
    if (zone.kind !== "jack") return;
    const { x, y, z, hw = 1, hd = 1, turn = 0 } = zone;
    const warm = min(1, zone.t / zone.warn);
    const hot = zone.t < zone.warn ? 0.5 + warm * 0.6 : 1.4;
    const at = (a: number, b: number): Vec3 => [x + a * cos(turn) + b * sin(turn), y + 0.05, z - a * sin(turn) + b * cos(turn)];
    for (const s of [-1, 1]) {
      quick.box(at(s * hw, 0), [0.08, 0.04, hd * 2], EMBER, hot, [0, turn, 0]);
      quick.box(at(0, s * hd), [hw * 2, 0.04, 0.08], EMBER, hot, [0, turn, 0]);
    }
    // It fills from the box on, and is full when the glove comes.
    for (let i = 0; i < 7; i++) {
      const b = -hd + ((i + 0.6) / 7) * hd * 2;
      if ((i + 0.6) / 7 > warm) break;
      for (const s of [-1, 1]) quick.beam(at(0, b + 0.35), at(s * hw * 0.75, b - 0.1), 0.09, EMBER, hot * 0.85);
    }
  }

  function air({ w, hero, dream }: Scene): void {
    if (w.part > P.crosses) return;
    const falls = (thing: Thing, count: number, wide: number, high: number, speed: number, seed: number): void => {
      for (let i = 0; i < count; i++) {
        const t = dream * (speed + (i % 4) * speed * 0.2) + i * 7.71 + seed;
        const span = (v: number, mid: number): number => mid - wide + ((((v - mid + wide) % (wide * 2)) + wide * 2) % (wide * 2));
        const [px, pz] = [span(i * 19.3 + seed + sin(t * 1.3) * 0.7, hero.x), span(i * 31.7 + seed + cos(t) * 0.8, hero.z)];
        if (hypot(px - hero.x, pz - hero.z) > 3) thing.at(px, hero.y - 1 + high - (t % high), pz, t * 2.4);
      }
    };
    if (w.part === P.theatre || w.part === P.bench || w.part === P.house || w.part === P.cellar || w.part === P.wings) falls(dust, 46, 11, 7, 0.18, 0);
    if (w.part === P.walk || w.part === P.dominoes || w.part === P.works || w.part === P.crosses) falls(stars, 40, 16, 11, 0.4, 3);
    if (w.part === P.carousel || w.part === P.backwards || w.part === P.sea) falls(bits, 36, 14, 10, 0.55, 7);
  }

  return {
    show(scene) {
      const { w, dt } = scene;
      const own = w.own as MidnightOwn;
      if (w.time < last) [note, rose] = [-1, 0];
      last = w.time;
      for (const thing of all) thing.clear();
      const staged = own.phase !== "before";
      mood(w, dt, staged);
      theatre(scene);
      limelights(scene);
      bench(scene, own);
      latched(scene, own);
      push(scene, own);
      gallery(scene);
      carousel(scene, own);
      bridge(scene, own);
      for (const zone of w.zones) lanes(zone);
      air(scene);
      for (const thing of all) thing.show();
    },
    happen(event: Happening) {
      if (event.kind !== "own") return;
      const at: Vec3 = [event.x, event.y, event.z];
      const done = (..._: void[]): true => true;
      const puff = (color: Rgb, count: number, fast: number, size = 0.08): void => kit.burst(at, count, color, fast, size, 7);
      if (event.what === "thunder-rumbles") return void (flash = 1);
      if (/^domino-\d$/.test(event.what)) {
        const i = Number(event.what.slice(7));
        kit.sound("stone", event, 1.1, 0.8 + i * 0.045);
        kit.shake(0.16);
        kit.burst([at[0], at[1] + 0.1, at[2]], 8, T.bone.color, 3, 0.07, 9);
        return true;
      }
      switch (event.what) {
        case "limelit": return done(kit.sound("sight-in", event, 0.4, 1.5), puff(CREAM, 6, 2.4, 0.05));
        case "jack-crank": return done(kit.sound("windup", event, 0.7, 1.1));
        case "jack-jams": return done(kit.sound("boss-snap", event, 1.2, 1.3), kit.sound("strike", event, 0.9, 0.6), kit.shake(0.14), puff(AMBER, 22, 5));
        case "latch-springs": return done(kit.sound("clock-bell", event, 0.9, 1.7), kit.sound("boss-snap", event, 0.8, 1.5), puff(GOLD, 24, 4.5));
        case "shutter-up": return done(kit.sound("boss-creak-1", event, 0.9, 0.8));
        case "domino-leans": return done(kit.sound("stone", event, 0.5, 1.3), kit.shake(0.06));
        case "jack-strike": return done(kit.sound("boss-snap", event, 1.1, 0.75), kit.shake(0.2), puff(T.leather.color, 8, 4));
        case "jack-hit": return done(kit.sound("strike", event, 1.1, 0.7), puff(GOLD, 12, 4));
        case "paper-hit": return done(kit.sound("dodge", event, 0.7, 1.7), puff(T.paper.color, 6, 2.4));
        case "paper-tears": return done(kit.sound("slash", event, 1, 0.8), puff(T.paper.color, 34, 4, 0.13));
        case "horse-hit": return done(kit.sound("pursuer-slam", event, 1, 1.2), kit.shake(0.25), puff(GOLD, 14, 5));
        case "hand-lifts": return done(kit.sound("boss-creak-2", event, 1.2, 0.6), kit.shake(0.2));
        case "hand-lands": return done(kit.sound("boss-creak-1", event, 1.1, 0.7), kit.shake(0.2));
        case "domino-push": return done(kit.sound("boss-creak-3", event, 1.2, 0.8), kit.shake(0.1));
      }
    },
  };
}
