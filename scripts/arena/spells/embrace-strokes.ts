import { Vector3 } from "three";
import type { V3 } from "../../../src/arena/banisher";
import { SPELLS } from "../../../src/arena/cards";
import { lerp, Rig, smooth } from "../creatures/rig";
import { drawKeeper, MOST_KEEPER } from "./embrace-keeper";
import { ARRIVES, type Body, BONES, chance, chestOf, END, lifts, drawn, poseArm, sizeFor, starWay, type Stroke } from "./embrace-pose";

/** The long loose strokes of Embrace: sleeves, threads, swirls and the tail of the star, each a curve through four points. */

const { closes, bursts } = SPELLS.embrace;
const TAU = Math.PI * 2;
/** Of every kind, at the most. */
const COUNT = { sleeve: 30, thread: 4, link: 6, gather: 22, shell: 104, bloom: 18, whorl: 5, curl: 8, accent: 15, ring: 52, strand: 4, braid: 6, home: 26 } as const;
export const MOST_STROKES = 960 + MOST_KEEPER;

/** How far back in time each point of a sleeve looks, so that it streams behind the arm. */
const LAGS = [0, 0.035, 0.075, 0.125] as const;

export class Strokes {
  private readonly rig = new Rig(BONES);
  private readonly p = new Float32Array(12);
  private readonly way = new Vector3();
  /** Where the forearm was at each of the lags. */
  private readonly fore = LAGS.map(() => new Float32Array(16));
  private readonly upper = new Float32Array(16);

  /** `home` is his heart and `palm` his open hand, in the same metres as everything here. */
  draw(
    t: number,
    body: Body,
    home: V3,
    palm: V3,
    stroke: Stroke,
    upgraded = false,
    extraLocal: { x: number; z: number; body: Body } | null = null,
  ): void {
    if (t <= 0 || t >= END) return;
    const { p } = this;
    const s = sizeFor(body);
    const put = (i: number, x: number, y: number, z: number): void => {
      p[i * 3] = x;
      p[i * 3 + 1] = Math.max(0.03, y);
      p[i * 3 + 2] = z;
    };
    /** A stretch of a spiral about an upright axis. */
    const spiral = (cx: number, cz: number, r0: number, r1: number, a0: number, a1: number, y0: number, y1: number, sag = 0): void => {
      for (let i = 0; i < 4; i++) {
        const k = i / 3;
        const [a, r] = [lerp(a0, a1, k), lerp(r0, r1, k)];
        put(i, cx + Math.sin(a) * r, lerp(y0, y1, k) + sag * Math.sin(k * Math.PI), cz + Math.cos(a) * r);
      }
    };

    const star = starWay(t, body, palm);
    drawKeeper(t, body, star, stroke);

    // Sleeves of light: they hang from the forearms, stream after them, and are the last to go.
    const worn = smooth(0.1, 0.3, t) * (1 - smooth(1.6, END - 0.08, t));
    if (worn > 0.02) for (const side of [1, -1] as const) {
      LAGS.forEach((lag, i) => {
        poseArm(this.rig, side, Math.max(0, t - lag), body);
        this.fore[i]!.set(this.rig.world("fore").elements);
        if (i === 0) this.upper.set(this.rig.world("upper").elements);
      });
      // Threads of light wind up the arm out of the pool, all the way to the wrist.
      const climbs = 2.1 * smooth(0.14, 0.62, t);
      for (let i = 0; i < COUNT.thread * COUNT.link; i++) {
        const thread = i % COUNT.thread;
        const y0 = 0.3 + 1.62 * ((Math.floor(i / COUNT.thread) / COUNT.link + t * 0.42 + thread * 0.05) % 1);
        const size = smooth(0.3, 0.6, y0) * (1 - smooth(1.62, 1.84, y0)) * smooth(0, 0.3, climbs - y0) * (1 - smooth(1.45, 1.7, t));
        if (size < 0.05) continue;
        for (let j = 0; j < 4; j++) {
          const y = y0 + j * 0.1;
          const r = lerp(0.245, 0.135, smooth(0.6, 1.9, y));
          const turn = side * (y * 6.5 + (thread / COUNT.thread) * TAU) + t * 2;
          const [x, z, k] = [Math.cos(turn) * r, Math.sin(turn) * r, smooth(0.85, 1.15, y)];
          const [u, f] = [this.upper, this.fore[0]!];
          const axis = (n: number): number => lerp(u[n]! * x + u[n + 4]! * y + u[n + 8]! * z + u[n + 12]!, f[n]! * x + f[n + 4]! * (y - 1) + f[n + 8]! * z + f[n + 12]!, k);
          put(j, side * axis(0), axis(1), axis(2));
        }
        if (p[1]! > 0.05) stroke(p, 0.022 * s * size, [-1, 0.95, 0.4, 0.9][thread]!, false);
      }
      for (let i = 0; i < COUNT.sleeve; i++) {
        const n = i + (side > 0 ? 0 : 100);
        const inner = i % 3 === 0;
        const y = 0.74 * chance(n, 1) - 0.22;
        const a = ((i + chance(n, 2)) / COUNT.sleeve) * TAU * 5;
        const r = inner ? 0.13 : 0.165;
        const long = s * (0.34 + 0.5 * chance(n, 3)) * (0.75 + 0.25 * worn);
        let root = 0;
        for (let j = 0; j < 4; j++) {
          const m = this.fore[j]!;
          const [x, z] = [Math.cos(a) * r, Math.sin(a) * r];
          const k = j / 3;
          const wave = Math.sin(t * 5.5 + n * 1.7 - k * 2.6) * 0.07 * s * k;
          // Down, back along the arm, and a little away from it.
          const [ox, oz] = [m[0]! * x + m[8]! * z, m[2]! * x + m[10]! * z];
          const py = m[1]! * x + m[5]! * y + m[9]! * z + m[13]! - long * k * (0.72 + 0.28 * k) - (m[5]! / s) * long * 0.25 * k;
          put(j, side * (m[0]! * x + m[4]! * y + m[8]! * z + m[12]! - (m[4]! / s) * long * 0.4 * k + ox * 1.4 * k + wave), py, m[2]! * x + m[6]! * y + m[10]! * z + m[14]! - (m[6]! / s) * long * 0.4 * k + oz * 1.4 * k - wave * 0.6);
          if (j === 0) root = py;
        }
        const size = worn * smooth(0.02, 0.22 * s, root);
        if (size > 0.05) stroke(p, s * (0.02 + 0.017 * chance(n, 4)) * size, inner ? 0.1 + 0.14 * chance(n, 5) : i % 7 === 1 ? -1 : 0.28 + 0.3 * chance(n, 5), false);
      }
    }

    // While it is held, light comes in long curves out of the night into the star.
    for (let i = 0; i < COUNT.gather; i++) {
      const starts = lerp(closes, bursts - 0.26, i / COUNT.gather);
      const k = (t - starts) / 0.34;
      if (k <= 0 || k >= 1) continue;
      const turn = i * 2.4 + 0.6 * chance(i, 12);
      for (let j = 0; j < 4; j++) {
        const far = Math.max(0, 1 - k * 1.05 + j * 0.13);
        const a = turn - far * 1.5;
        const r = s * (0.2 + 0.85 * far ** 1.3);
        put(j, star[0] + Math.cos(a) * r, star[1] + Math.sin(a) * r * 0.8 + 0.1 * s, star[2] - far * 0.15 * s);
      }
      stroke(p, 0.017 * s * Math.sin(k * Math.PI), i % 4 === 0 ? -1 : 0.45 + 0.45 * k, false);
    }

    // It turns to light where it stands: strokes wrap it, thick and close on the side he sees, and are drawn up out of it from the floor on.
    for (let i = 0; i < COUNT.shell; i++) {
      const level = (i + 0.5) / COUNT.shell;
      const born = (t - (bursts - 0.2) - 0.16 * Math.abs(level - 0.55) - 0.04 * chance(i, 20)) / 0.07;
      if (born <= 0) continue;
      const free = Math.max(0, (t - bursts - 0.13 - 0.3 * level - 0.07 * chance(i, 21)) / 0.36);
      if (free >= 1) continue;
      const rises = free * free;
      const out = 1 + 0.12 * smooth(bursts, bursts + 0.08, t);
      const a = (((i * 0.618) % 1) - 0.5) * 4.4 + (t - bursts) * 1.1 + rises * 2.2;
      // Narrow at the feet, broad at the shoulders, narrow at the head.
      const r = out * (body.radius * (0.8 + 0.5 * smooth(0, 0.35, level) - 0.45 * smooth(0.72, 1, level)) + 0.07 * s) * (1 + 0.5 * rises) + 0.1 * s * rises;
      const y = lifts(Math.min(t, bursts)) + body.height * (0.03 + 0.95 * level) + s * 0.6 * rises;
      const high = (0.1 + 0.12 * chance(i, 27)) * s;
      const lean = chance(i, 23) - 0.35;
      spiral(0, 0, r, r * (0.94 + 0.12 * chance(i, 26)), a, a + 0.75 * lean + 0.35, y - high, y + high, (chance(i, 28) - 0.5) * 0.08 * s);
      drawn(p, star, 1.3 * s * rises);
      stroke(p, (0.034 + 0.026 * chance(i, 24)) * s * Math.min(1, born) * (1 - rises), i % 7 === 0 ? 0.2 : i % 7 === 3 ? -1 : 0.31 + 0.36 * chance(i, 25) + (i % 11 === 0 ? 0.3 : 0), false);
    }
    // The moment it is free: broad strokes spring from the star all around, and are gone again at once.
    const flash = (t - bursts + 0.012) / 0.2;
    if (flash > 0 && flash < 1) for (let i = 0; i < COUNT.accent; i++) {
      const a = ((i + 0.4 * chance(i, 36)) / COUNT.accent) * TAU;
      const [near, far] = [0.22 + 0.75 * flash, 0.42 + (0.8 + 0.35 * (i % 2)) * (1 - (1 - flash) ** 2)];
      for (let j = 0; j < 4; j++) {
        const r = s * lerp(near, far, j / 3);
        put(j, star[0] + Math.cos(a + j * 0.05) * r, star[1] + Math.sin(a + j * 0.05) * r, star[2] + 0.05 * s);
      }
      stroke(p, 0.055 * s * (1 - flash ** 2), i % 3 === 0 ? 0.42 : i % 3 === 1 ? 0.95 : 0.66, false);
    }
    // Great curls open out of it like petals.
    for (let i = 0; i < COUNT.bloom; i++) {
      const k = (t - bursts - 0.02 - 0.12 * chance(i, 31)) / (0.5 + 0.2 * chance(i, 32));
      if (k <= 0 || k >= 1) continue;
      const out = 1 - (1 - k) ** 2.4;
      const [turn, level] = [i * 2.4, chance(i, 33)];
      const spin = i % 2 ? 1 : -1;
      const long = 0.62 * Math.sin(Math.min(1, k * 1.7) * Math.PI * 0.5) * (1 - 0.4 * k);
      for (let j = 0; j < 4; j++) {
        const f = j / 3;
        const a = turn + spin * (out * 0.7 + f * f * long * 1.5);
        const r = body.radius * 0.7 + s * (0.95 * out * (0.55 + 0.45 * level) + f * long * 0.42);
        put(j, Math.sin(a) * r, lifts(t) + body.height * (0.2 + 0.75 * level) + s * (0.42 * out * level + 0.3 * f * f * long), Math.cos(a) * r);
      }
      stroke(p, 0.03 * s * smooth(0, 0.15, k) * (1 - k ** 2.5), i % 5 === 0 ? -1 : i % 5 === 2 ? 0.2 : 0.36 + 0.5 * chance(i, 34) * (1 - k), false);
    }
    // Whorls like those of the night sky roll out of it, one after the other.
    for (let i = 0; i < COUNT.whorl; i++) {
      const k = (t - bursts - 0.05 - 0.035 * i) / 0.62;
      if (k <= 0 || k >= 1) continue;
      const out = 1 - (1 - k) ** 2.2;
      const spin = i % 2 ? 1 : -1;
      const way = spin * (0.35 + 0.42 * i);
      const [cx, cy] = [Math.sin(way) * s * (0.25 + 0.95 * out), chestOf(body) + 0.25 * s + Math.cos(way) * s * (0.1 + 0.85 * out)];
      const wide = s * (0.1 + 0.3 * out) * (1 - 0.12 * (i % 3));
      for (let c = 0; c < COUNT.curl; c++) {
        const [arm, step] = [c % 2, c >> 1];
        for (let j = 0; j < 4; j++) {
          const u = (step + (j / 3) * 1.12) / (COUNT.curl / 2);
          const a = spin * (4.6 * u + t * 4) + arm * Math.PI;
          const r = wide * (0.08 + 0.92 * u);
          put(j, cx + Math.cos(a) * r, cy + Math.sin(a) * r, body.radius + 0.12 * s * (1 + 0.5 * Math.sin(a)));
        }
        stroke(p, wide * (0.06 + 0.05 * step) * smooth(0, 0.12, k) * (1 - k ** 2.6), arm ? [0.9, 0.66, 0.44, 0.36][step]! : step === 3 ? 0.24 : step === 2 ? -1 : 0.8 - 0.2 * step, false);
      }
    }
    // One slow ring runs out over the floor, gold ahead and violet behind it.
    for (let i = 0; i < COUNT.ring; i++) {
      const violet = i % 2 === 1;
      const k = (t - bursts - (violet ? 0.07 : 0)) / 0.72;
      if (k <= 0 || k >= 1) continue;
      const r = s * (0.45 + (violet ? 1.35 : 1.75) * (1 - (1 - k) ** 2.2)) * (0.95 + 0.1 * chance(i, 41));
      const a = ((i + 0.6 * chance(i, 42)) / COUNT.ring) * TAU + k * 0.5;
      spiral(0, 0, r, r * 1.05, a, a + 0.3 + 0.14 * chance(i, 43), 0.05, 0.05);
      stroke(p, 0.055 * s * smooth(0, 0.12, k) * (1 - k * k), violet ? (i % 4 === 1 ? -1 : 0.22) : 0.42 + 0.3 * chance(i, 44) * (1 - k), true);
    }

    // The star draws a braid of light behind it, to him.
    for (let strand = 0; strand < COUNT.strand; strand++) for (let link = 0; link < COUNT.braid; link++) {
      const [near, far] = [0.012 + link * 0.036, 0.012 + (link + 1.25) * 0.036];
      if (t - near > ARRIVES + 0.02 || t - far < bursts + 0.02) continue;
      for (let j = 0; j < 4; j++) {
        const then = t - lerp(near, far, j / 3);
        const at = starWay(then, body, palm);
        const next = starWay(then + 0.01, body, palm);
        this.way.set(next[0] - at[0], next[1] - at[1], next[2] - at[2]).normalize();
        const turn = then * 17 + (strand / COUNT.strand) * TAU;
        const r = (0.09 + (t - then) * 0.55) * smooth(ARRIVES + 0.02, ARRIVES - 0.12, then) * smooth(bursts, bursts + 0.2, then);
        // Across the way and upright, which is nearly the plane he sees.
        const [ax, az] = [this.way.z, -this.way.x];
        const flat = Math.hypot(ax, az) || 1;
        put(j, at[0] + (Math.cos(turn) * r * (Math.abs(az) < 0.05 && Math.abs(ax) < 0.05 ? 1 : ax / flat)), at[1] + Math.sin(turn) * r, at[2] + (Math.cos(turn) * r * az) / flat);
      }
      const size = (1 - (link / COUNT.braid) ** 1.5) * smooth(bursts + 0.05, bursts + 0.3, t - near) * (1 - smooth(ARRIVES - 0.02, ARRIVES + 0.14, t));
      if (size > 0.05) stroke(p, 0.034 * size, strand === 1 ? 0.36 : strand === 3 ? -1 : 0.9 - 0.07 * link, false);
    }

    // Then it winds up around him, close to his coat, and goes in at the heart.
    for (let i = 0; i < COUNT.home; i++) {
      const k = (t - (ARRIVES - 0.08) - 0.08 * chance(i, 51)) / (END - ARRIVES);
      if (k <= 0 || k >= 1) continue;
      const a = i * 2.4 + k * 1.6;
      const r = 0.42 + 0.2 * chance(i, 52) - 0.1 * k;
      const y = 0.06 + 1.2 * chance(i, 53) + 0.7 * k;
      // Steep and short: long ones across his back would look like blows.
      spiral(home[0], home[2], r, r * 0.94, a, a + 0.2, y, y + 0.16 + 0.22 * chance(i, 56), 0.02);
      stroke(p, 0.013 * Math.sin(k * Math.PI), i % 6 === 0 ? 0.24 : i % 6 === 3 ? -1 : 0.36 + 0.34 * chance(i, 55), false);
    }

    if (!upgraded) return;

    // --- UPGRADED EMBRACE ("Astral Chorus") ---
    // 1. Swirling golden-ivory constellation ribbons spiraling up around the target.
    const ribEnv = smooth(0.12, 0.45, t) * (1 - smooth(bursts + 0.35, END - 0.1, t));
    if (ribEnv > 0.02) {
      for (let strand = 0; strand < 6; strand++) {
        for (let seg = 0; seg < 6; seg++) {
          const frac = (seg / 6 + t * 0.45 + strand * 0.11) % 1;
          const fade = Math.sin(frac * Math.PI) * ribEnv;
          if (fade < 0.06) continue;
          const r = body.radius + s * (0.48 + 0.28 * Math.sin(frac * Math.PI + strand));
          const a0 = (strand / 6) * TAU + frac * 5.2 + t * 1.4;
          const y0 = 0.12 + (body.height + 1.15 * s) * frac;
          spiral(0, 0, r, r * 0.95, a0, a0 + 0.78, y0, y0 + 0.36 * s, 0.06 * s);
          stroke(p, (0.032 + 0.016 * (strand % 2)) * s * fade, strand % 3 === 0 ? 0.96 : strand % 3 === 1 ? 0.72 : -1, false);
        }
      }
    }

    // 2. Her halo, painted as he paints the light around a star: rings of short dabs, warm within and night-blue at the
    // edge, that open one after another and turn against each other.
    const haloEnv = smooth(0.28, 0.5, t) * (1 - smooth(bursts + 0.25, bursts + 0.72, t));
    if (haloEnv > 0.02) {
      const haloY = lifts(Math.min(t, bursts)) + body.height * 0.7 + s * (0.5 + 0.28 * smooth(closes, bursts, t));
      const haloZ = -body.radius - 0.34 * s;
      const haloR = s * (1 + 0.16 * smooth(closes, bursts, t));
      const breath = 1 + 0.025 * Math.sin(t * 3.4);
      const heats = [0.98, 0.9, 0.78, 0.64, 0.5, -1, -1, -2] as const;
      heats.forEach((heat, ring) => {
        const open = smooth(0.28 + ring * 0.05, 0.52 + ring * 0.05, t) * haloEnv;
        if (open < 0.03) return;
        const many = 11 + ring * 2;
        const turn = t * (ring % 2 ? -0.32 : 0.4) + ring * 1.7;
        for (let i = 0; i < many; i++) {
          const at = ((i + 0.35 * chance(i, 151 + ring)) / many) * TAU + turn;
          const span = (TAU / many) * (1.15 + 0.6 * chance(i, 161 + ring));
          const rad = haloR * (0.7 + ring * 0.115 + 0.06 * (chance(i, 171 + ring) - 0.5)) * breath * lerp(0.8, 1, open);
          // What would lie in the ground is left out, or it would pile up along the floor.
          if (haloY + Math.cos(at) * rad * 1.08 < 0.25) continue;
          for (let j = 0; j < 4; j++) {
            const k = j / 3;
            const r = rad * (1 + 0.09 * (k - 0.5));
            put(j, Math.sin(at + span * k) * r, haloY + Math.cos(at + span * k) * r * 1.08, haloZ - 0.03 * ring * s);
          }
          // Here and there one dab of the next colour.
          const other = heats[Math.min(ring + 1, heats.length - 1)]!;
          stroke(p, (0.023 + 0.017 * chance(i, 181 + ring) + 0.0015 * ring) * s * open, chance(i, 191 + ring) > 0.8 ? other : heat, false);
        }
      });
    }

    // 3. Massive supernova bloom of star-petals & 6m astral nova floor ring on burst!
    const novaK = (t - bursts) / 0.82;
    if (novaK > 0 && novaK < 1) {
      const out = 1 - (1 - novaK) ** 2.3;
      const novaEnv = smooth(0, 0.08, novaK) * (1 - novaK ** 2.1);
      // 36 grand star-petals exploding outward in 3D
      for (let i = 0; i < 36; i++) {
        const az = (i / 36) * TAU + novaK * 0.55 * (i % 2 ? 1 : -1);
        const elev = lerp(-0.1, 0.85, chance(i, 71));
        const reach = (1.6 + 3.6 * out) * (0.8 + 0.35 * chance(i, 72));
        const near = reach * 0.42;
        for (let j = 0; j < 4; j++) {
          const f = j / 3;
          const r = lerp(near, reach, f);
          const curl = az + (i % 2 ? 1 : -1) * f * f * 0.35;
          put(j, Math.sin(curl) * Math.cos(elev) * r, chestOf(body) + Math.sin(elev) * r + 0.55 * f * f, Math.cos(curl) * Math.cos(elev) * r);
        }
        stroke(p, (0.062 + 0.036 * (i % 3)) * novaEnv, i % 4 === 0 ? 0.98 : i % 4 === 1 ? -1 : 0.72, false);
      }
      // Wide 6 m astral nova floor ring matching upgraded simulation radius!
      for (let i = 0; i < 40; i++) {
        const a = (i / 40) * TAU + novaK * 0.4;
        const r = 0.8 + 5.2 * out;
        spiral(0, 0, r, r * 1.03, a, a + 0.24, 0.065, 0.065);
        stroke(p, 0.09 * novaEnv, i % 3 === 0 ? 0.95 : i % 3 === 1 ? -1 : 0.62, true);
      }
    }

    // 4. Astral Chorus constellation tether connecting primary target & extraHeld target!
    if (extraLocal && ribEnv > 0.04) {
      const ex = extraLocal.x;
      const ez = extraLocal.z;
      const ey = chestOf(extraLocal.body) + lifts(Math.min(t, bursts));
      const py0 = chestOf(body) + lifts(Math.min(t, bursts));
      for (let b = 0; b < 4; b++) {
        for (let j = 0; j < 4; j++) {
          const k = j / 3;
          const sway = Math.sin(k * Math.PI);
          const ang = k * 5.5 + t * 5 + (b / 4) * TAU;
          put(j, lerp(0, ex, k) + Math.cos(ang) * 0.26 * sway, lerp(py0, ey, k) + (0.45 + Math.sin(ang) * 0.24) * sway, lerp(0, ez, k) + Math.sin(ang) * 0.26 * sway);
        }
        stroke(p, 0.038 * s * ribEnv, b % 2 === 0 ? 0.94 : -1, false);
      }
    }
  }
}
