import { BUNKS, COFFINS, CORD, FIRST, MAIL, MASTS, TWIN } from "../../../src/levels/places/train-line";
import { CARS, HATCHES, ROOF, VAN_DOOR } from "../../../src/levels/places/train-plan";
import { clamp, type Happening, smooth, type Spot } from "../../../src/levels/world";
import { hex } from "../../../src/ui/campaign/town/mesh";
import type { Thing } from "../things";
import { burntHeaps, burntShell, landing } from "./train-burnt";
import { INK } from "./train-brush";
import { CAR, SIDES } from "./train-cars";
import { banisters, coffin, cordHandle, flap, halfDrape, leapPost, mailClaw, mastLamp, stationBay, tongue } from "./train-hangs";
import { mast, SPAN, span } from "./train-outside";
import { firstAfter, fract, hash, type Now, set, type Tools } from "./train-tools";

/** What his own train and the rear half of the dark one have to move: the second line with its masts, the lamps over the leaps, curtains, the cord, the hook of the mail, coffins, moonlight through the hatches, the ramp, and the carriage that burnt out meanwhile. */

const [GOLD, MOON] = [hex("#ffd75e"), hex("#b9c8ff")];
/** Metres in which the station rushes past, from how far before him, and where the second line goes on after it. */
const STATION = { ahead: 42, long: 330, after: 40 } as const;
const BAY = 12;
/** Small fires that are left in the burnt carriage: x, y, z, size. */
const EMBERS = [[3.1, 1.1, 30.4, 0.5], [-3.4, 1, 35.2, 0.42], [3.4, 0.9, 41.2, 0.55], [-3.3, 1.3, 44.8, 0.5], [3.6, 1.1, 50.2, 0.62], [-4, 1.2, 39.6, 0.4], [4.1, 1.1, 46.4, 0.45], [-3.2, 0.8, 51.8, 0.36], [-1.1, 2.9, 38.8, 0.3], [1.2, 2.9, 45.6, 0.3]] as const;

export interface Beside {
  show(now: Now): void;
  /** The carriage that burnt out, once it has: it rolls away with the tail. */
  burnt(now: Now, tail: number): void;
  /** Whether the second line runs beside his at this place along the train. */
  isDouble(z: number): boolean;
  happen(event: Extract<Happening, { kind: "own" }>): boolean;
}
export function createBeside({ kit, thing, far }: Tools, lamp: { gold: Thing; dull: Thing }): Beside {
  const { quick } = kit;
  const spans = far((b) => span(b.in({ x: TWIN.x }), { half: 4.9, sides: [-1], rails: [-2.3, 2.3] }), 38);
  const masts = thing((b) => mast(b, -1, true), 5);
  const [red, gold] = [thing(mastLamp(false), 10), thing(mastLamp(true), 10)];
  const bays = [1, -1].map((side) => far((b) => stationBay(b.in({ turn: side > 0 ? 0 : Math.PI })), 34));
  const posts = thing(leapPost, 4);
  const drapes = thing(halfDrape, BUNKS.berths.length * 4);
  const [lit, dead] = [thing(cordHandle(true), 3), thing(cordHandle(false), 3)];
  const claw = thing(mailClaw, 2);
  const coffins = thing(coffin, COFFINS.rows.length);
  const [ramp, rails] = [thing(flap), thing(banisters)];
  const [shell, heaps, after] = [far(burntShell), thing(burntHeaps), far(landing)];
  const flames = thing(tongue, EMBERS.length);
  let known: Now["w"] | null = null;
  /** Metres of the line between which there is no second one, and where the station lies. */
  let [ends, begins, stops, rolled, falls]: [number, number, number, number, number] = [Infinity, -Infinity, -Infinity, 0, 0];
  const isDouble = (z: number): boolean => z + rolled < ends || z + rolled > begins;

  function line({ w, hero, eye }: Now): void {
    const { own: o } = w;
    if (ends === Infinity && w.beats.quiet!.begun !== null) ends = o.rolled + hero.z + 30;
    if (stops === -Infinity && w.beats.station!.begun !== null && w.beats.station!.done === null) stops = o.rolled + hero.z + STATION.ahead;
    if (begins === -Infinity && w.beats.quiet!.begun !== null) begins = Infinity;
    if (begins === Infinity && w.beats.station!.begun !== null) begins = stops === -Infinity ? -1e9 : stops + STATION.long + STATION.after;
    for (let z = firstAfter(eye[2] - 130, SPAN, -o.rolled); z < eye[2] + 330; z += SPAN) if (isDouble(z) && o.dark < 0.9) spans.at(0, 0, z);
    for (let z = firstAfter(eye[2] - 100, MASTS.every, -o.rolled); z < eye[2] + 260; z += MASTS.every) {
      if (!isDouble(z) || o.dark > 0.5) continue;
      masts.at(0, 0, z);
      // Red for whoever stands at a gap while it comes nearer; gold once it is past him.
      for (const x of [-0.42, 0.42]) (z < hero.z - 1 ? gold : red).at(TWIN.masts + x, 5.55, z);
    }
    for (let z = Math.max(stops - o.rolled + BAY / 2, firstAfter(eye[2] - 100, BAY, stops - o.rolled + BAY / 2)); z < Math.min(eye[2] + 300, stops + STATION.long - o.rolled); z += BAY) for (const one of bays) one.at(0, 0, z);
  }

  /** Two lamps at the edge from which he leaps, and strokes that point across. Gold only while no mast is near. */
  function leaps({ w, clock, rear }: Now): void {
    const over = (id: string): boolean => w.beats[id]!.begun !== null && w.beats[id]!.done === null;
    const ways: readonly { id: string; on: boolean; x: number; y: number; z: number; half: number; back?: number; stands: boolean }[] = [
      { id: "over", on: over("robbed"), x: -3.72, y: ROOF, z: 100, half: 1.9, stands: true },
      { id: "back", on: over("samedoor"), x: -8.12, y: 0, z: VAN_DOOR.z, half: 1.28, back: rear, stands: false },
      { id: "fire", on: over("firetrain"), x: -3.86, y: 0, z: 186, half: 1.5, stands: true },
    ];
    for (const { id, on, x, y, z, half, back = 0, stands } of ways) {
      if (!on) continue;
      const free = !w.off.has(id);
      for (const s of SIDES) {
        if (stands) posts.at(x, y, z + s * half);
        (free ? lamp.gold : lamp.dull).at(x, y + (stands ? 1.14 : 2.2), z - back + s * half, 0, 1.1);
      }
      if (!free) continue;
      const glow = 1.5 + 0.7 * Math.sin(clock * 14);
      const way = id === "back" ? 1 : -1;
      quick.box([x - way * 0.1, y + 0.03, z - back], [0.1, 0.03, half * 2 - 0.3], GOLD, glow);
      for (const s of SIDES) for (const n of [0, 1]) quick.box([x - way * (0.55 + n * 0.5), y + 0.03, z - back + s * 0.3], [0.1, 0.03, 0.8], GOLD, glow * (n ? 0.6 : 1), [0, s * way * 0.75, 0]);
    }
  }

  function sleeps({ w, rear, dream, mover }: Now): void {
    const { own: o } = w;
    o.curtains.forEach((open, i) => {
      const [s, z] = [i < 4 ? -1 : 1, BUNKS.berths[i % 4]!];
      const wide = 1.04 - 0.8 * smooth(0, 1, open);
      const blows = 0.05 * Math.sin(dream * 2.3 + i * 1.7);
      for (const e of SIDES) drapes.put(set(TWIN.x + s * (BUNKS.from - 0.02), BUNKS.high - 0.05, z + e * BUNKS.half - rear, e * (Math.PI / 2), 0, 0, [wide, 1, 1 + open * 0.7 + blows]));
    });
    CORD.at.forEach(([x, z], i) => (o.ambers[`cord ${i}`]?.bolt != null ? lit : dead).put(set(x, CORD.y, z - rear, 0, 0.14 * Math.sin(dream * 2.1 + i), 0.1 * Math.sin(dream * 1.7 + i * 2))));
    COFFINS.rows.forEach((_, i) => {
      const { x, z } = mover(`coffin ${i}`);
      coffins.at(x, 0, z - rear);
    });
    // The hook: it looks in at the door for as long as it warns, and is through in the wink of an eye.
    const { warns, lasts, half } = MAIL.hook;
    if (o.hook > 0 && w.beats.mailhook!.done === null) {
      const [comes, goes] = [clamp((o.hook - warns) / 0.12, 0, 1), smooth(warns + lasts, warns + lasts + 0.7, o.hook)];
      const x = TWIN.x - 9 + 4.2 * smooth(0, 0.5, o.hook) + 9.2 * comes * (1 - goes) - 4.2 * goes;
      const shakes = o.hook < warns ? 0.05 * Math.sin(dream * 50) : 0;
      if (goes < 1) claw.put(set(x, 1.2 + shakes, MAIL.doors.z - rear, 0, 0, 0, [1, 1, half / MAIL.hook.half]));
    }
  }

  /** Whoever took the brake van holds it by its side. */
  function robbery({ w, rear, mover }: Now): void {
    const t = w.own.clocks.robbed;
    if (t === undefined || rear > 60 || w.beats.gap!.begun !== null) return;
    const { x } = mover("brake van");
    const reach = clamp((t - 1.2) / 0.9, 0, 1);
    const tip = TWIN.x + 3 + (x - 2 - TWIN.x - 3) * reach;
    const long = Math.max(0.4, (tip - TWIN.x + 3.5) / 7);
    claw.put(set(tip, 2.35, (CARS.brake[0] + CARS.brake[1]) / 2 - rear, 0, 0, 0, [long, 1, 1]));
  }

  function firstClass({ w, dt, clock }: Now): void {
    const { z: [, hinge], half } = FIRST.ramp;
    const isDown = w.off.has("roof piece");
    falls = isDown ? falls + dt : 0;
    const k = isDown ? Math.min(1, (falls / 0.75) ** 2) : 0;
    const angle = -Math.atan2(CAR.roof, hinge - FIRST.ramp.z[0]) * k + (k >= 1 ? 0.03 * Math.exp(-(falls - 0.75) * 5) * Math.sin((falls - 0.75) * 24) : 0);
    // It is longer than the hole that it leaves: shut, it lies that much shorter.
    const long = Math.hypot(hinge - FIRST.ramp.z[0], CAR.roof);
    ramp.put(set(0, CAR.roof + 0.002, hinge, 0, angle, 0, [1, 1, ((hinge - FIRST.ramp.z[0]) / long) * (1 - k) + k]));
    if (isDown && falls > 0.7) rails.at(0, 0, 0);
    // Moonlight through a hatch before somebody comes down through it.
    w.own.shafts.forEach((since, i) => {
      if (since === null || since > 2) return;
      const { x, z } = HATCHES[i] as Spot;
      const glow = 1.5 * smooth(0, 0.12, since) * (1 - smooth(1.3, 2, since));
      if (glow < 0.03) return;
      for (const s of SIDES) for (const e of SIDES) quick.beam([x + s * 0.6, 3.28, z + 0.2 + e * 0.52], [x + s * 0.78, 0.03, z + 0.2 + e * 0.7], 0.03, MOON, glow);
      for (let n = 0; n < 5; n++) quick.box([x, 0.02, z - 0.34 + n * 0.27], [1.5, 0.02, 0.2], MOON, glow * 0.5);
      for (let n = 0; n < 12; n++) {
        const age = fract(hash(n + i * 9) + clock * 0.35);
        quick.box([x + (hash(n) - 0.5) * 1.3, 3.2 * (1 - age), z + 0.2 + (hash(n + 40) - 0.5) * 1.2], [0.02, 0.02, 0.02], MOON, glow);
      }
      quick.hoop([x, 0.035, z + 0.2], half * 0.85, 0.05, MOON, glow, 20);
    });
  }

  return {
    isDouble,
    show(now) {
      const { w, rear } = now;
      rolled = w.own.rolled;
      if (w !== known) {
        known = w;
        falls = 9;
        [ends, begins, stops] = [Infinity, -Infinity, -Infinity];
      }
      line(now);
      leaps(now);
      if (rear < 300) sleeps(now);
      robbery(now);
      firstClass(now);
    },
    burnt({ w, clock }, tail) {
      if (w.off.has("burnt") || tail > 900) return;
      for (const one of [shell, heaps, after]) one.at(0, 0, -tail);
      EMBERS.forEach(([x, y, z, size], i) => flames.put(set(x, y, z - tail, i * 1.3, 0.1 * Math.sin(clock * 3 + i), 0, [size, size * (0.75 + 0.3 * Math.sin(clock * (7 + (i % 4)) + i * 2)), size])));
    },
    happen({ what, x, y, z, loud = 1 }) {
      const from = { x, y, z };
      switch (what) {
        case "other train":
          kit.sound("phone-blast", from, 1.1, 0.38);
          kit.sound("boss-sweep", from, 1.6, 0.5);
          kit.shake(0.6);
          break;
        case "brakes":
          kit.sound("boss-creak", from, 2.2, 1.7);
          kit.sound("boss-snap", from, 1.2, 1.3);
          kit.sound("pursuer-slam", { x, y: 0, z: z + 6 }, 1.4, 0.7);
          for (let i = 0; i < 6; i++) kit.burst([TWIN.x + (i % 2 ? 4.6 : -4.6), -1.2, 32 + i * 4], 10, hex("#ffb35c"), 7, 0.07);
          kit.shake(1.5);
          break;
        case "hook":
          kit.sound("boss-sweep", from, 1.8, 1.2);
          kit.sound("clock-bell", from, 1.4, 0.5);
          kit.burst([TWIN.x - 4, 1.4, z], 12, hex("#ffd9a0"), 6, 0.07);
          kit.shake(0.8);
          break;
        case "curtains":
          kit.sound("boss-creak", from, 1.2, 1.5);
          for (let i = 0; i < 4; i++) kit.sound("weapon-switch", { x: x + (i % 2 ? 2 : -2), y: 2.3, z: BUNKS.berths[i]! }, 0.9, 0.7 + i * 0.12);
          break;
        case "ramp":
          kit.sound("boss-creak", from, 1.6 * loud, 0.8);
          kit.sound("pursuer-slam", from, 1.4, 0.8);
          kit.burst([x, 0.1, z - 2], 18, INK.edge.color, 4, 0.1);
          kit.shake(0.9);
          break;
        default:
          return false;
      }
      return true;
    },
  };
}
