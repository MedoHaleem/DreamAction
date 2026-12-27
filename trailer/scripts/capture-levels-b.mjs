#!/usr/bin/env node
/**
 * 9-Level Showcase Capture B — Levels 6–9 Coolest Set-Pieces (1920x1080 @ 60 FPS WebGL)
 *
 * Captures:
 *   1. lvl6_bridge.mp4    — The Storm Bridge: sweeping tidal wave + serpent coils + stranded cars (crescent)
 *   2. lvl7_midnight.mp4  — The Puppet Causeway: Midnight Carousel galloping painted horses + Great Clock (mirror)
 *   3. lvl8_opera.mp4     — The Hushed Opera: Grand gilded Opera House set-piece (toy + nightlight)
 *   4. lvl9_shuttered.mp4 — The Shuttered House: Colossal moonlit octagonal breathing shaft / foundry (telescope/lamplighter)
 *
 * Also writes .events.json, levels-b-sheet.jpg (4x4 labeled contact sheet), and manifest-b.json.
 *
 * Usage:
 *   node d:\prog_src\DreamAction\trailer\scripts\capture-levels-b.mjs --probe
 *   node d:\prog_src\DreamAction\trailer\scripts\capture-levels-b.mjs
 *   node d:\prog_src\DreamAction\trailer\scripts\capture-levels-b.mjs --only=lvl6_bridge,lvl7_midnight
 *   node d:\prog_src\DreamAction\trailer\scripts\capture-levels-b.mjs --sheet-only
 */
import { spawn, spawnSync } from "node:child_process";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { servePages } from "../../scripts/lib/arena-page.mjs";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const OUT_DIR = path.resolve(__dirname, "../clips/levels");
mkdirSync(OUT_DIR, { recursive: true });
const PROBE_DIR = "C:\\Users\\Medo\\.gemini\\antigravity\\brain\\27ec382d-86ee-4717-a104-993a485fe1fc\\scratch";

const WIDTH = 1920;
const HEIGHT = 1080;
const FPS = 60;
const DT = 1 / FPS;
const DURATION = 3.5; // 210 frames per clip

const args = process.argv.slice(2);
const onlyArg = args.find((a) => a.startsWith("--only="));
const ONLY = onlyArg ? new Set(onlyArg.slice(7).split(",").filter(Boolean)) : null;
const SHEET_ONLY = args.includes("--sheet-only");
const PROBE = args.includes("--probe");
const PROBE9 = args.includes("--probe9");
const OPERA_BEAT = (args.find((a) => a.startsWith("--opera="))?.slice(8)) || "canon";
const SHUTTERED_BEAT = (args.find((a) => a.startsWith("--shuttered="))?.slice(12)) || "shaft-descent";

const CSS_HUD_OFF = `
  [data-part="cross"], [data-part="mark"], [data-part="threat"],
  [data-part="health"], [data-part="dive-bar"], [data-part="arms"],
  [data-part="hand"], [data-part="trail"], [data-part="banner"],
  [data-part="says"], [data-part="boss"], [data-part="veil"],
  [data-part="skip"], [data-part="upgrade"], [data-part="sting"] {
    visibility: hidden !important;
    opacity: 0 !important;
  }
  [data-part="veil"], [data-part="skip"], [data-part="upgrade"] {
    display: none !important;
  }
`;

function clamp(v, lo, hi) { return Math.max(lo, Math.min(hi, v)); }
function lerp(a, b, k) { return a + (b - a) * k; }
function smooth(a, b, v) {
  const k = clamp((v - a) / Math.max(1e-6, b - a), 0, 1);
  return k * k * (3 - 2 * k);
}
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

function startFfmpegPipe(outPath) {
  const ff = spawn(
    "ffmpeg",
    [
      "-y", "-hide_banner", "-loglevel", "error",
      "-f", "image2pipe", "-vcodec", "mjpeg", "-framerate", String(FPS), "-i", "-",
      "-vf", "scale=in_range=full:out_range=tv,format=yuv420p",
      "-c:v", "libx264", "-preset", "medium", "-crf", "16", "-pix_fmt", "yuv420p",
      "-color_range", "tv", "-colorspace", "bt709", "-color_primaries", "bt709", "-color_trc", "bt709",
      "-movflags", "+faststart",
      outPath,
    ],
    { stdio: ["pipe", "pipe", "pipe"] },
  );
  let stderr = "";
  ff.stderr.on("data", (c) => { stderr += c.toString(); });
  const done = new Promise((resolve, reject) => {
    ff.on("error", reject);
    ff.on("close", (code) => (code === 0 ? resolve() : reject(new Error(`ffmpeg exited ${code} for ${outPath}: ${stderr}`))));
  });
  return {
    async writeFrame(buf) {
      if (!ff.stdin.write(buf)) await new Promise((r) => ff.stdin.once("drain", r));
    },
    async finish() {
      ff.stdin.end();
      await done;
    },
  };
}

function probeMp4(filePath) {
  const res = spawnSync(
    "ffprobe",
    [
      "-v", "error", "-select_streams", "v:0",
      "-show_entries", "stream=codec_name,width,height,r_frame_rate,nb_frames,pix_fmt",
      "-show_entries", "format=duration,size",
      "-of", "json", filePath,
    ],
    { encoding: "utf8" },
  );
  if (res.status !== 0) throw new Error(`ffprobe failed on ${filePath}: ${res.stderr}`);
  const data = JSON.parse(res.stdout);
  const v = data.streams?.[0] ?? {};
  const f = data.format ?? {};
  return {
    codec: v.codec_name ?? "",
    width: Number(v.width ?? 0),
    height: Number(v.height ?? 0),
    rFrameRate: v.r_frame_rate ?? "",
    frames: Number(v.nb_frames ?? 0),
    pixFmt: v.pix_fmt ?? "",
    duration: Number(f.duration ?? 0),
    bytes: Number(f.size ?? 0),
  };
}

function auditDecodeAndBlack(filePath) {
  const dec = spawnSync("ffmpeg", ["-v", "error", "-i", filePath, "-f", "null", "-"], { encoding: "utf8" });
  const decodeClean = dec.status === 0 && (dec.stderr || "").trim() === "";
  const blk = spawnSync(
    "ffmpeg",
    ["-hide_banner", "-i", filePath, "-vf", "blackdetect=d=0.1:pix_th=0.05", "-an", "-f", "null", "-"],
    { encoding: "utf8" },
  );
  const blacks = ((blk.stderr || "").match(/black_start:/g) || []).length;
  return { decodeClean, decodeStderr: (dec.stderr || "").trim(), blacks };
}

async function openLevelAtBeat(serve, level, beatId) {
  const page = await serve.open(`scripts/levels.html?level=${encodeURIComponent(level)}`, { gpu: true });
  await page.send("Emulation.setDeviceMetricsOverride", {
    width: WIDTH, height: HEIGHT, deviceScaleFactor: 1, mobile: false,
  });
  for (let i = 0; i < 900; i++) {
    if (await page.evaluate("Boolean(window.levels && window.levels.ready)")) break;
    if (i === 899) throw new Error(`Level ${level} did not load within 90s: ${page.errors?.join(" | ") ?? ""}`);
    await sleep(100);
  }
  const part = await page.evaluate(`(() => {
    const w = window.levels.w;
    const found = w.level.beats.find((b) => b.id === ${JSON.stringify(beatId)});
    if (!found) {
      throw new Error("Beat not found: " + ${JSON.stringify(beatId)} + " in " + ${JSON.stringify(level)} + ". Available: " + w.level.beats.map(b => b.id).join(", "));
    }
    return found.part;
  })()`);

  await page.evaluate(`(() => {
    const style = document.createElement("style");
    style.id = "trailer-hud-style";
    style.textContent = ${JSON.stringify(CSS_HUD_OFF)};
    document.head.appendChild(style);
    window.levels.begin(${part});
    window.levels.auto(false);
    window.levels.film(${WIDTH}, ${HEIGHT});
    const w = window.levels.w;
    w.skipUpgradeOffer = true;

    window.__evLog = [];
    window.__evClock = 0;
    const origPush = w.events.push.bind(w.events);
    w.events.push = (...items) => {
      for (const ev of items) {
        try {
          const copy = { t: Number(window.__evClock.toFixed(4)), kind: ev.what ? (ev.kind + ":" + ev.what) : ev.kind, detail: {} };
          for (const [k, v] of Object.entries(ev)) {
            if (k === "kind" || k === "what") continue;
            if (typeof v === "number") copy.detail[k] = Number(v.toFixed(3));
            else if (typeof v === "string" || typeof v === "boolean") copy.detail[k] = v;
          }
          window.__evLog.push(copy);
        } catch {}
      }
      return origPush(...items);
    };
    window.__pressKey = (code) => window.dispatchEvent(new KeyboardEvent("keydown", { code, bubbles: true }));
    window.__releaseKey = (code) => window.dispatchEvent(new KeyboardEvent("keyup", { code, bubbles: true }));

    window.__prepareBeat = (id, removeOff = [], addOff = []) => {
      const w = window.levels.w;
      w.skipUpgradeOffer = true;
      for (const oid of removeOff) w.off.delete(oid);
      for (const oid of addOff) w.off.add(oid);
      for (const [bid, st] of Object.entries(w.beats)) {
        if (bid === id) {
          st.begun = w.time;
          st.done = null;
          st.queue = [];
        } else if (st.done === null && st.begun !== null) {
          st.begun = null;
          st.done = w.time;
          st.queue = [];
        } else {
          st.queue = [];
        }
      }
      const def = w.level.beats.find((b) => b.id === id);
      if (def) {
        def.most = 20;
        def.until = { flag: "__showcase_never__" };
        def.first = undefined;
        def.then = undefined;
      }
      w.foes.length = 0;
      w.bolts.length = 0;
      w.zones.length = 0;
      w.clusters.length = 0;
      window.__spawnBeat = id;
    };

    window.__spawn = (who, x, z, opts = {}) => {
      const w = window.levels.w;
      const entry = { who, x, z, after: 0 };
      if (opts.y !== undefined) entry.y = opts.y;
      if (opts.heading !== undefined) entry.heading = opts.heading;
      if (opts.own !== undefined) entry.own = opts.own;
      w.beats[window.__spawnBeat].queue.push(entry);
    };

    window.__placeHero = (x, z, yaw, pitch = 0, y = 0) => {
      const w = window.levels.w;
      const h = w.hero;
      h.x = x; h.y = y; h.z = z;
      h.was = { x, y, z };
      h.vx = 0; h.vz = 0; h.vy = 0;
      h.kx = 0; h.kz = 0;
      h.yaw = yaw; h.pitch = pitch;
      h.health = 100; h.safe = 0;
      h.diving = null; h.dodging = null; h.dodgeWait = 0; h.leap = null;
      h.diveBar = 0; h.lucidity = 3;
      h.reloading = 0; h.cool = 0; h.drawing = 0;
      h.snared = 0; h.tangled = 0; h.bound = 0; h.draped = 0; h.shaken = 0; h.blurred = 0; h.pinned = null;
      h.steady = { x, y, z, yaw };
      window.levels.look(yaw, pitch);
      window.levels.watch(null);
    };

    window.__setGun = (name, upgrade = true) => {
      const w = window.levels.w;
      if (upgrade) window.levels.grantUpgrade(name);
      w.hero.weapon = name;
      w.hero.drawing = 0;
      w.hero.cool = 0;
      w.hero.reloading = 0;
      const cap = w.hero.rounds[name] ?? (name === "lamplighter" && upgrade ? 12 : name === "nightlight" && upgrade ? 36 : name === "crescent" && upgrade ? 4 : name === "mirror" ? 5 : name === "toy" ? 4 : 6);
      w.hero.shots = cap;
      window.__gunCap = cap;
    };

    window.__setFoesMood = (mood, minT = 0.1) => {
      for (const f of window.levels.w.foes) {
        if (f.mood === "rise") { f.mood = mood; f.t = minT; }
      }
    };
    window.__buffFoes = (minHp) => {
      for (const f of window.levels.w.foes) {
        if (f.health < minHp) f.health = minHp;
        if (f.top < minHp) f.top = minHp;
      }
    };
    window.__aimAt = (target, eyeOffsetY = null) => {
      if (!target) return;
      const h = window.levels.w.hero;
      const ey = h.y + (eyeOffsetY !== null ? eyeOffsetY : h.diving ? 0.92 : 1.5);
      const dx = target.x - h.x, dz = target.z - h.z;
      const yaw = Math.atan2(dx, dz);
      const pitch = Math.atan2(-((target.y + 1.05) - ey), Math.max(0.1, Math.hypot(dx, dz)));
      window.levels.look(yaw, pitch);
    };
    window.__settle = (steps = 4, draw = true) => {
      for (let i = 0; i < steps; i++) window.levels.frame(${DT}, draw);
    };
    window.__resetLog = () => { window.__evLog.length = 0; window.__evClock = 0; };
    window.__stepAndRead = (dt, draw = true) => {
      window.__evClock += dt;
      window.levels.frame(dt, draw);
      const w = window.levels.w;
      const h = w.hero;
      return {
        hero: { x: h.x, y: h.y, z: h.z, yaw: h.yaw, pitch: h.pitch, diving: Boolean(h.diving), shots: h.shots, weapon: h.weapon },
        foes: w.foes.length,
        wave: w.own?.wave ? { phase: w.own.wave.phase, t: w.own.wave.t, front: w.own.wave.front } : null,
      };
    };
  })()`);

  await page.evaluate(`window.__settle(6, true)`);
  console.log(`  [OPEN] ${level} beat=${beatId} -> resolved part=${part}`);
  return { page, part };
}

// ---------- Clip Specifications ----------

function makeBridgeClip() {
  return {
    name: "lvl6_bridge",
    level: "bridge",
    beat: "waves",
    weapon: "crescent",
    weaponLabel: "Eclipse Barrels (upgraded crescent)",
    signature: "Sweeping storm tidal wave crashing over the car-strewn iron bridge deck with giant Leviathan serpent coils rising beside the deck while Banisher blasts Car-Crab & Lampeel with Eclipse Barrels.",
    async setup(page) {
      await page.evaluate(`(() => {
        const w = window.levels.w;
        window.__prepareBeat("waves", [], ["false-car", "barrier"]);
        // Stand hero in clear roadway lane flanked by stranded cars (z=57..65)
        window.__placeHero(-0.4, 54.4, 0.08, 0.0, 0);
        window.__setGun("crescent", true);
        // Spawn Car-Crab, Lampeel, and Teeth across the deck ahead
        window.__spawn("crab", 0.2, 61.8, { heading: Math.PI });
        window.__spawn("lampeel", -2.2, 63.4, { y: 0, own: { spots: [{ x: -2.2, y: 0, z: 63.4 }, { x: 0.4, y: 0, z: 60.5 }, { x: -3.2, y: 0, z: 58.2 }] } });
        window.__spawn("teeth", 2.4, 59.8, { heading: Math.PI });
        window.__spawn("teeth", -1.4, 58.8, { heading: Math.PI });
        window.__settle(6, true);
        window.__setFoesMood("chase", 0.1);
        window.__buffFoes(260);
        // Pre-warm wave phase so crashing tidal wave sweeps visibly across the deck at t ≈ 0.55..1.25s!
        w.own.wave.phase = "draw";
        w.own.wave.t = 0.95;
        w.own.wave.front = 4.9;
        // Raise coils dramatically in the storm river flanking both sides of the bridge
        if (w.movers["coil-1"]) { w.movers["coil-1"].now.x = 9.0; w.movers["coil-1"].now.z = 60.5; w.movers["coil-1"].now.y = -1.6; }
        if (w.movers["coil-2"]) { w.movers["coil-2"].now.x = -10.2; w.movers["coil-2"].now.z = 61.5; w.movers["coil-2"].now.y = -1.4; }
        if (w.movers["coil-3"]) { w.movers["coil-3"].now.x = -10.8; w.movers["coil-3"].now.z = 54.0; w.movers["coil-3"].now.y = -1.7; }
        window.__settle(4, true);
      })()`);
    },
    async onFrame(page, i, t) {
      await page.evaluate(`(() => {
        const w = window.levels.w;
        const h = w.hero;
        h.health = 100;
        // Keep hero from being shoved off-screen by wave push
        h.kx = 0; h.kz = 0;
        if (h.shots <= 1) h.shots = 4;
        // Keep enemies alive for vibrant sparks & bursts across the full 3.5s clip
        if (${t} < 2.95) {
          for (const f of w.foes) if (f.health < 55) f.health = 180;
        }
        // Trigger a second sweeping crest wave at t ≈ 2.0s so BOTH halves show crashing storm water!
        if (${i} === 112) {
          w.own.wave.phase = "cross";
          w.own.wave.t = 0.02;
          w.own.wave.front = 4.9;
        }
        // Keep massive serpent coils visible flanking both sides of the bridge deck
        if (w.movers["coil-1"]) {
          w.movers["coil-1"].now.x = 8.9;
          w.movers["coil-1"].now.z = 60.5;
          w.movers["coil-1"].now.y = -1.35 + Math.sin(${t} * 1.5) * 0.45;
        }
        if (w.movers["coil-2"]) {
          w.movers["coil-2"].now.x = -10.0;
          w.movers["coil-2"].now.z = 62.0;
          w.movers["coil-2"].now.y = -1.25 + Math.cos(${t} * 1.3) * 0.42;
        }
        const live = w.foes.filter((f) => f.health > 0);
        const pick = live.length ? live[Math.floor(${t} * 1.1) % live.length] : null;
        window.__aimAt(pick);
        window.levels.held.clear();
        window.levels.held.add("Mouse0");
        if (${i} === 58) {
          h.diveBar = 0;
          window.levels.held.add("KeyA");
          window.__pressKey("Space");
        } else if (${t} < 1.9 && ${t} > 0.96) {
          window.__releaseKey("Space");
          window.levels.held.add("KeyA");
        } else {
          window.__releaseKey("Space");
          if (${t} < 0.95) window.levels.held.add("KeyW");
          else window.levels.held.add("KeyD");
        }
        // Low heroic 3/4 wide shot closer to Banisher showing crashing wave crest, cars, BOTH coils, & Eclipse Barrels
        const k = ${smooth(0, 3.5, t)};
        const ex = ${lerp(-3.4, -2.7, smooth(0, 3.5, t))};
        const ey = ${lerp(2.75, 2.35, smooth(0, 3.5, t))};
        const ez = ${lerp(49.6, 51.8, smooth(0, 3.5, t))};
        window.levels.watch({ eye: [ex, ey, ez], at: [0.5 + k * 0.35, 1.3, 61.5], fov: 62 });
      })()`);
    },
  };
}

function makeMidnightClip() {
  return {
    name: "lvl7_midnight",
    level: "midnight",
    beat: "b-gallop",
    weapon: "mirror",
    weaponLabel: "Kaleidoscope Sovereign (upgraded mirror)",
    signature: "Glowing Midnight Carousel spinning at full speed with galloping painted wooden horses on twisted brass poles, warm striped canopy lamps, and the Great Clock towering behind while Banisher fires prismatic ricochet beams at Tin Hussars & Crone.",
    async setup(page) {
      await page.evaluate(`(() => {
        const w = window.levels.w;
        window.__prepareBeat("b-gallop", ["gate-gallop"]);
        // Carousel center (24, 6, -66), radius 14, horse track r=8.6, drum r=2.4
        // Stand hero cleanly inside the track/outside rim facing northwest toward center + clock
        window.__placeHero(28.5, -72.8, -0.45, 0.0, 6);
        window.__setGun("mirror", true);
        // Full gallop speed immediately!
        w.own.gallop = 0.5;
        w.own.turned = 0.4;
        // Spawn foes around the carousel ring (outside/inside the track so they stay visible!)
        window.__spawn("tin_hussar", 22.8, -68.8, { y: 6, heading: 0.7 });
        window.__spawn("crone", 19.8, -63.4, { y: 6, heading: 0.9 });
        window.__spawn("tin_hussar", 26.2, -62.2, { y: 6, heading: 2.2 });
        window.__spawn("teeth", 24.4, -71.2, { y: 6, heading: 0.5 });
        window.__settle(6, true);
        window.__setFoesMood("chase", 0.1);
        window.__buffFoes(260);
        w.own.gallop = 0.5;
        window.__settle(3, true);
      })()`);
    },
    async onFrame(page, i, t) {
      await page.evaluate(`(() => {
        const w = window.levels.w;
        const h = w.hero;
        h.health = 100;
        h.kx = 0; h.kz = 0;
        // Keep horses galloping continuously at vivid speed
        w.own.gallop = 0.55;
        if (h.shots <= 1) h.shots = 5;
        if (${t} < 2.95) {
          for (const f of w.foes) if (f.health < 55) f.health = 200;
        }
        const live = w.foes.filter((f) => f.health > 0);
        const pick = live.length ? live[Math.floor(${t} * 1.25) % live.length] : null;
        window.__aimAt(pick);
        window.levels.held.clear();
        window.levels.held.add("Mouse0");
        if (${i} === 66) {
          h.diveBar = 0;
          window.levels.held.add("KeyA");
          window.__pressKey("Space");
        } else if (${t} > 1.1 && ${t} < 2.2) {
          window.__releaseKey("Space");
          window.levels.held.add("KeyA");
        } else {
          window.__releaseKey("Space");
          window.levels.held.add(${t} < 1.1 ? "KeyD" : "KeyA");
        }
        // Place camera just INSIDE the outer pole ring (r=12.4) at azimuth centered between poles 162° & 198° (zero pole occlusion!)
        const deg = ${lerp(174, 189, smooth(0, 3.5, t))} * Math.PI / 180;
        const r = 12.4;
        const ex = 24 + Math.sin(deg) * r;
        const ez = -66 + Math.cos(deg) * r;
        const ey = ${lerp(9.2, 8.6, smooth(0, 3.5, t))};
        window.levels.watch({ eye: [ex, ey, ez], at: [23.8, 7.9, -63.0], fov: 68 });
      })()`);
    },
  };
}

function makeOperaClip(beatId) {
  if (beatId === "downbeat") {
    return {
      name: "lvl8_opera",
      level: "opera",
      beat: "downbeat",
      weapon: "toy",
      weaponLabel: "Clockwork Supernova (toy) + Meteor Shower (nightlight)",
      signature: "Curved grand gilded Opera House balcony overlooking the illuminated auditorium as ember-red piano keys strike on the beat while Banisher blasts Harps & Horns with Clockwork Supernova & Meteor Shower.",
      async setup(page) {
        await page.evaluate(`(() => {
          const w = window.levels.w;
          window.__prepareBeat("downbeat", [], ["silk-downbeat"]);
          // Balcony ring HOUSE: (0, 320), r0=22, r1=31, mid=26.5, deg ~ 238..268, y=6
          const deg = 242 * Math.PI / 180;
          const hx = Math.sin(deg) * 26.5, hz = 320 + Math.cos(deg) * 26.5;
          window.__placeHero(hx, hz, 0.2, 0.0, 6);
          window.__setGun("toy", true);
          const sp = (d, r) => [Math.sin(d * Math.PI / 180) * r, 320 + Math.cos(d * Math.PI / 180) * r];
          const [h1x, h1z] = sp(254, 24.4);
          const [h2x, h2z] = sp(256, 28.6);
          const [o1x, o1z] = sp(261, 26.2);
          const [o2x, o2z] = sp(249, 25.0);
          window.__spawn("harp", h1x, h1z, { y: 6, heading: 0.4 });
          window.__spawn("harp", h2x, h2z, { y: 6, heading: 0.4 });
          window.__spawn("horn", o1x, o1z, { y: 6, heading: 0.4 });
          window.__spawn("masque", o2x, o2z, { y: 6, heading: 0.4 });
          window.__settle(6, true);
          window.__setFoesMood("chase", 0.1);
          window.__buffFoes(280);
          // Trigger red piano keys immediately!
          w.own.wait = 0.05;
          window.__settle(4, true);
        })()`);
      },
      async onFrame(page, i, t) {
        await page.evaluate(`(() => {
          const w = window.levels.w;
          const h = w.hero;
          h.health = 100;
          if (${t} > 1.85 && h.weapon !== "nightlight") window.__setGun("nightlight", true);
          if (h.weapon === "toy" && h.shots <= 1) h.shots = 4;
          if (h.weapon === "nightlight" && h.shots <= 6) h.shots = 36;
          if (${t} < 2.95) for (const f of w.foes) if (f.health < 60) f.health = 240;
          if (${i} === 75 || ${i} === 145) w.own.wait = 0.01;
          const live = w.foes.filter((f) => f.health > 0);
          window.__aimAt(live.length ? live[Math.floor(${t} * 1.1) % live.length] : null);
          window.levels.held.clear();
          window.levels.held.add("Mouse0");
          window.levels.held.add(${t} < 1.7 ? "KeyD" : "KeyA");
          const d = ${lerp(236, 241, smooth(0, 3.5, t))} * Math.PI / 180;
          const ex = Math.sin(d) * 29.5, ez = 320 + Math.cos(d) * 29.5;
          const td = 256 * Math.PI / 180;
          window.levels.watch({ eye: [ex, 9.6, ez], at: [Math.sin(td) * 21.5, 6.2, 320 + Math.cos(td) * 21.5], fov: 66 });
        })()`);
      },
    };
  }
  // Default: grand spinning waltz ballroom (`canon`) with painted forests, mirrors, & orchestra!
  return {
    name: "lvl8_opera",
    level: "opera",
    beat: "canon",
    weapon: "toy",
    weaponLabel: "Clockwork Supernova (toy) + Meteor Shower (nightlight)",
    signature: "Grand crimson-and-gold turning waltz ballroom of The Hushed Opera with rising painted forest scenery, mirrored walls, and orchestra nightmares (Horns, Masques, Drums) blasted by 3D Clockwork Supernova domes & Meteor Shower starlight.",
    async setup(page) {
      await page.evaluate(`(() => {
        const w = window.levels.w;
        window.__prepareBeat("canon", ["flat-0", "flat-1", "flat-2"], ["silk-canon", "silk-unmasked"]);
        // Ballroom center DANCE = (0, 0, 405), r=16, revolving floor r=10
        window.__placeHero(-4.6, 400.2, 0.72, 0.0, 0);
        window.__setGun("toy", true);
        w.own.turning = 0.22;
        window.__spawn("horn", 3.6, 409.5, { y: 0, heading: -2.4 });
        window.__spawn("masque", 5.8, 403.5, { y: 0, heading: -1.8 });
        window.__spawn("drum", -0.6, 411.2, { y: 0, heading: -2.8 });
        window.__spawn("horn", 2.2, 401.2, { y: 0, heading: -2.1 });
        window.__spawn("locket", 8.2, 407.6, { y: 0, heading: -2.2 });
        window.__settle(6, true);
        window.__setFoesMood("chase", 0.1);
        window.__buffFoes(320);
        w.own.turning = 0.24;
        window.__settle(3, true);
      })()`);
    },
    async onFrame(page, i, t) {
      await page.evaluate(`(() => {
        const w = window.levels.w;
        const h = w.hero;
        h.health = 100;
        h.kx = 0; h.kz = 0;
        w.own.turning = 0.24;
        if (${t} > 1.85 && h.weapon !== "nightlight") window.__setGun("nightlight", true);
        if (h.weapon === "toy" && h.shots <= 1) h.shots = 4;
        if (h.weapon === "nightlight" && h.shots <= 6) h.shots = 36;
        if (${t} < 2.95) for (const f of w.foes) if (f.health < 65) f.health = 260;
        const live = w.foes.filter((f) => f.health > 0);
        window.__aimAt(live.length ? live[Math.floor(${t} * 1.15) % live.length] : null);
        window.levels.held.clear();
        window.levels.held.add("Mouse0");
        if (${i} === 72) {
          h.diveBar = 0;
          window.levels.held.add("KeyD");
          window.__pressKey("Space");
        } else if (${t} > 1.2 && ${t} < 2.15) {
          window.__releaseKey("Space");
          window.levels.held.add("KeyD");
        } else {
          window.__releaseKey("Space");
          window.levels.held.add(${t} < 1.2 ? "KeyA" : "KeyD");
        }
        // Wide sweeping interior ballroom shot framing turning crimson/gold floor, painted forest flats, mirrors, chandelier & Banisher
        const a = ${lerp(-2.52, -2.08, smooth(0, 3.5, t))};
        const ex = Math.sin(a) * 12.8;
        const ez = 405 + Math.cos(a) * 12.8;
        const ey = ${lerp(4.4, 3.6, smooth(0, 3.5, t))};
        window.levels.watch({ eye: [ex, ey, ez], at: [1.4, 2.05, 405.8], fov: 70 });
      })()`);
    },
  };
}

function makeShutteredClip(beatId) {
  if (beatId === "great-flues") {
    return {
      name: "lvl9_shuttered",
      level: "shuttered",
      beat: "great-flues",
      weapon: "lamplighter",
      weaponLabel: "Twin Lamplighters (upgraded lamplighter) + Clockwork Supernova",
      signature: "The roaring Six-Flue Foundry inside The Shuttered House with 6 brick furnace flues inhaling soot & Night Terrors while Banisher fires Twin Lamplighters & Clockwork Supernova amid amber furnace firelight.",
      async setup(page) {
        await page.evaluate(`(() => {
          const w = window.levels.w;
          window.__prepareBeat("great-flues", [], ["ramp-gate"]);
          // Foundry: x=16..42, z=16..56, y=-28.5; 6 flues along east wall x=42 at z=21,26,31,36,41,46
          window.__placeHero(28.5, 29.0, 1.15, 0.0, -28.5);
          window.__setGun("lamplighter", true);
          window.__spawn("wheezer", 36.8, 34.8, { y: -28.5, heading: -2.0 });
          window.__spawn("sootling", 38.0, 31.2, { y: -28.5, heading: -2.2 });
          window.__spawn("latchjaw", 34.5, 38.0, { y: -28.5, heading: -2.4 });
          window.__spawn("warder", 36.2, 26.8, { y: -28.5, heading: -1.8 });
          window.__spawn("eyewall", 35.4, 33.5, { y: -26.7, heading: -2.2 });
          window.__settle(6, true);
          window.__setFoesMood("chase", 0.1);
          window.__buffFoes(320);
          // Open ALL 6 roaring flues dramatically so furnace glow & inhale drafts blaze!
          if (w.own?.flues) {
            for (const flue of w.own.flues) {
              flue.open = 1;
              flue.until = w.time + 15;
            }
          }
          window.__settle(3, true);
        })()`);
      },
      async onFrame(page, i, t) {
        await page.evaluate(`(() => {
          const w = window.levels.w;
          const h = w.hero;
          h.health = 100;
          h.kx = 0; h.kz = 0;
          if (${t} > 1.75 && h.weapon !== "toy") window.__setGun("toy", true);
          if (h.weapon === "lamplighter" && h.shots <= 2) h.shots = 12;
          if (h.weapon === "toy" && h.shots <= 1) h.shots = 4;
          if (${t} < 2.95) for (const f of w.foes) if (f.health < 60) f.health = 240;
          if (w.own?.flues) {
            for (const flue of w.own.flues) {
              flue.open = 1;
              flue.until = w.time + 10;
            }
          }
          const live = w.foes.filter((f) => f.health > 0);
          window.__aimAt(live.length ? live[Math.floor(${t} * 1.2) % live.length] : null);
          window.levels.held.clear();
          window.levels.held.add("Mouse0");
          if (${i} === 64) {
            h.diveBar = 0;
            window.levels.held.add("KeyD");
            window.__pressKey("Space");
          } else if (${t} > 1.06 && ${t} < 2.05) {
            window.__releaseKey("Space");
            window.levels.held.add("KeyD");
          } else {
            window.__releaseKey("Space");
            window.levels.held.add(${t} < 1.06 ? "KeyW" : "KeyA");
          }
          // Heroic low-mid 3/4 view framing Banisher in foreground & ALL roaring brick flues + piers across the background!
          const ex = ${lerp(24.0, 25.4, smooth(0, 3.5, t))};
          const ez = ${lerp(23.6, 25.6, smooth(0, 3.5, t))};
          window.levels.watch({ eye: [ex, -25.8, ez], at: [37.8, -26.8, 34.5], fov: 66 });
        })()`);
      },
    };
  }
  // Default: Colossal 50m tall × 32m wide octagonal moonlit shaft with descending 12x12m lift (`shaft-descent`)
  return {
    name: "lvl9_shuttered",
    level: "shuttered",
    beat: "shaft-descent",
    weapon: "telescope",
    weaponLabel: "Astral Rail-Lance (upgraded telescope) + Twin Lamplighters",
    signature: "Descending the 12×12m shaft lift straight down The Shuttered House's colossal moonlit octagonal breathing shaft lined with hundreds of breathing iron shutters while blasting Night Terrors with Astral Rail-Lance & Twin Lamplighters.",
    async setup(page) {
      await page.evaluate(`(() => {
        const w = window.levels.w;
        window.__prepareBeat("shaft-descent", [], ["lift-gate"]);
        if (w.movers.lift) w.movers.lift.now.y = -35.8;
        if (w.own) w.own.lift = 5.5;
        window.__placeHero(-1.0, 25.6, 0.2, 0.0, -35.8);
        window.__setGun("lamplighter", true);
        // Spawn foes squarely on the center of the lift (z=27..30.5) so they are HUGE & unmistakably readable!
        window.__spawn("warder", 2.2, 29.0, { y: -35.8, heading: -2.6 });
        window.__spawn("eyewall", -2.2, 29.2, { y: -34.1, heading: -2.6 });
        window.__spawn("tucked", 0.3, 29.8, { y: -35.8, heading: Math.PI });
        window.__spawn("clacker", 3.4, 27.6, { y: -35.8, heading: -2.2 });
        window.__settle(6, true);
        window.__setFoesMood("chase", 0.1);
        window.__buffFoes(340);
        window.__settle(3, true);
      })()`);
    },
    async onFrame(page, i, t) {
      await page.evaluate(`(() => {
        const w = window.levels.w;
        const h = w.hero;
        h.health = 100;
        h.kx = 0; h.kz = 0;
        const ly = w.movers.lift ? w.movers.lift.now.y : -36.5;
        h.y = Math.max(h.y, ly);
        // Keep lift foes pinned cleanly on the descending platform!
        for (const f of w.foes) {
          if (f.who === "eyewall") f.y = Math.max(f.y, ly + 1.3);
          else f.y = Math.max(f.y, ly);
          f.z = Math.min(Math.max(f.z, 23.0), 31.0);
          f.x = Math.min(Math.max(f.x, -5.0), 5.0);
        }
        if (${t} > 1.7 && h.weapon !== "telescope") window.__setGun("telescope", true);
        if (h.weapon === "telescope" && h.shots < 1 && h.reloading > 0.35) {
          h.reloading = 0; h.cool = 0; h.shots = 1;
        }
        if (h.weapon === "lamplighter" && h.shots <= 2) h.shots = 12;
        if (${t} < 2.95) for (const f of w.foes) if (f.health < 75) f.health = 280;
        const live = w.foes.filter((f) => f.health > 0);
        window.__aimAt(live.length ? live[Math.floor(${t} * 1.1) % live.length] : null);
        window.levels.held.clear();
        window.levels.held.add("Mouse0");
        window.levels.held.add(${t} < 1.8 ? "KeyD" : "KeyA");
        // Tight heroic tracking camera right behind Banisher's flank looking across ALL 4 foes & UP the towering red/amber octagonal shuttered shaft!
        const ex = h.x + ${lerp(-2.5, -2.0, smooth(0, 3.5, t))};
        const ez = Math.max(20.2, h.z - 4.7);
        const ey = ly + ${lerp(2.35, 2.05, smooth(0, 3.5, t))};
        window.levels.watch({ eye: [ex, ey, ez], at: [0.0, ly + ${lerp(2.7, 3.5, smooth(0, 3.5, t))}, 33.5], fov: 80 });
      })()`);
    },
  };
}

function getAllClips() {
  return [
    makeBridgeClip(),
    makeMidnightClip(),
    makeOperaClip(OPERA_BEAT),
    makeShutteredClip(SHUTTERED_BEAT),
  ];
}

async function runProbe9(serve) {
  mkdirSync(PROBE_DIR, { recursive: true });
  const candidates = [
    { label: "shaft_tracked", clip: makeShutteredClip("shaft-descent") },
    { label: "flues_hero", clip: makeShutteredClip("great-flues") },
  ];
  const imgPaths = [];
  for (const { label, clip } of candidates) {
    const { page } = await openLevelAtBeat(serve, clip.level, clip.beat);
    try {
      await clip.setup(page);
      for (let i = 0; i < 60; i++) {
        await clip.onFrame(page, i, i / FPS);
        await page.evaluate(`window.__stepAndRead(${DT}, ${i % 5 === 0 || i > 52})`);
      }
      const { data } = await page.send("Page.captureScreenshot", { format: "jpeg", quality: 92, fromSurface: true });
      const out = path.join(PROBE_DIR, `lvl9_${label}.jpg`);
      writeFileSync(out, Buffer.from(data, "base64"));
      imgPaths.push({ label, path: out });
    } finally {
      await page.close();
    }
  }
  const sheetPath = path.join(PROBE_DIR, "probe-lvl9-compare.jpg");
  const inputs = imgPaths.flatMap((p) => ["-i", p.path]);
  const filters = imgPaths.map(
    (p, i) => `[${i}:v]scale=960:540,drawtext=text='${p.label}':x=16:y=16:fontsize=28:fontcolor=white:box=1:boxcolor=black@0.75:boxborderw=6[v${i}]`,
  );
  const r = spawnSync("ffmpeg", ["-y", "-hide_banner", "-loglevel", "error", ...inputs, "-filter_complex", [...filters, "[v0][v1]hstack=inputs=2[out]"].join(";"), "-map", "[out]", "-q:v", "2", sheetPath], { encoding: "utf8" });
  if (r.status !== 0) throw new Error(r.stderr);
  console.log(`PROBE9 READY: ${sheetPath}`);
}

async function runProbe(serve) {
  mkdirSync(PROBE_DIR, { recursive: true });
  const candidates = [
    { label: "lvl6_bridge_waves", clip: makeBridgeClip() },
    { label: "lvl7_midnight_gallop", clip: makeMidnightClip() },
    { label: "lvl8_opera_canon", clip: makeOperaClip("canon") },
    { label: "lvl8_opera_downbeat", clip: makeOperaClip("downbeat") },
    { label: "lvl9_shuttered_shaft", clip: makeShutteredClip("shaft-descent") },
    { label: "lvl9_shuttered_flues", clip: makeShutteredClip("great-flues") },
  ];
  const imgPaths = [];
  for (const { label, clip } of candidates) {
    console.log(`\n[PROBE] ${label} (${clip.level} / ${clip.beat})`);
    const { page } = await openLevelAtBeat(serve, clip.level, clip.beat);
    try {
      await clip.setup(page);
      // Advance to t=1.2s peak action
      for (let i = 0; i < 72; i++) {
        await clip.onFrame(page, i, i / FPS);
        await page.evaluate(`window.__stepAndRead(${DT}, ${i % 6 === 0 || i > 65})`);
      }
      const { data } = await page.send("Page.captureScreenshot", { format: "jpeg", quality: 92, fromSurface: true });
      const out = path.join(PROBE_DIR, `${label}.jpg`);
      writeFileSync(out, Buffer.from(data, "base64"));
      imgPaths.push({ label, path: out });
      console.log(`  saved ${out}`);
    } finally {
      await page.close();
    }
  }
  // Stitch 3x2 labeled probe sheet
  const sheetPath = path.join(PROBE_DIR, "probe-b-sheet.jpg");
  const inputs = imgPaths.flatMap((p) => ["-i", p.path]);
  const filters = imgPaths.map(
    (p, idx) =>
      `[${idx}:v]scale=640:360,drawtext=text='${p.label}':x=12:y=12:fontsize=22:fontcolor=white:box=1:boxcolor=black@0.7:boxborderw=6[v${idx}]`,
  );
  const layout = imgPaths.map((_, idx) => `${(idx % 3) * 640}_${Math.floor(idx / 3) * 360}`).join("|");
  const xstack = `${imgPaths.map((_, i) => `[v${i}]`).join("")}xstack=inputs=${imgPaths.length}:layout=${layout}[out]`;
  const r = spawnSync("ffmpeg", ["-y", "-hide_banner", "-loglevel", "error", ...inputs, "-filter_complex", [...filters, xstack].join(";"), "-map", "[out]", "-q:v", "2", sheetPath], { encoding: "utf8" });
  if (r.status !== 0) throw new Error(`probe sheet ffmpeg failed: ${r.stderr}`);
  console.log(`\nPROBE SHEET READY: ${sheetPath}`);
}

async function captureClip(serve, spec) {
  const outMp4 = path.join(OUT_DIR, `${spec.name}.mp4`);
  const evPath = path.join(OUT_DIR, `${spec.name}.events.json`);
  const totalFrames = Math.round(DURATION * FPS);
  console.log(`\n[CAPTURE] ${spec.name} | ${spec.level} beat=${spec.beat} | ${DURATION.toFixed(2)}s (${totalFrames}f)`);
  const t0 = Date.now();
  const { page, part } = await openLevelAtBeat(serve, spec.level, spec.beat);
  const pipe = startFfmpegPipe(outMp4);
  try {
    await spec.setup(page);
    await page.evaluate(`window.__resetLog()`);
    await page.evaluate(`window.__stepAndRead(0, true)`);
    for (let i = 0; i < totalFrames; i++) {
      const t = i / FPS;
      await spec.onFrame(page, i, t);
      await page.evaluate(`window.__stepAndRead(${DT}, true)`);
      const shot = await page.send("Page.captureScreenshot", { format: "jpeg", quality: 92, fromSurface: true });
      if (!shot?.data) throw new Error(`Empty frame ${i} on ${spec.name}`);
      await pipe.writeFrame(Buffer.from(shot.data, "base64"));
      if ((i + 1) % 70 === 0 || i === totalFrames - 1) {
        const el = ((Date.now() - t0) / 1000).toFixed(1);
        process.stdout.write(`  frame ${i + 1}/${totalFrames} (${t.toFixed(2)}s) | ${el}s wall\n`);
      }
    }
    await pipe.finish();
    const events = await page.evaluate(`window.__evLog`);
    const shotTimes = events.filter((e) => e.kind === "shot").map((e) => e.t);
    let maxGap = 0;
    if (shotTimes.length > 0) {
      maxGap = Math.max(shotTimes[0], DURATION - shotTimes[shotTimes.length - 1]);
      for (let i = 1; i < shotTimes.length; i++) maxGap = Math.max(maxGap, shotTimes[i] - shotTimes[i - 1]);
    } else {
      maxGap = DURATION;
    }
    const payload = {
      clip: spec.name,
      level: spec.level,
      beat: spec.beat,
      resolvedPart: part,
      weapon: spec.weaponLabel,
      duration: DURATION,
      fps: FPS,
      frames: totalFrames,
      shotCount: shotTimes.length,
      maxShotGapSec: Number(maxGap.toFixed(4)),
      events,
    };
    writeFileSync(evPath, JSON.stringify(payload, null, 2), "utf8");
    const probe = probeMp4(outMp4);
    const audit = auditDecodeAndBlack(outMp4);
    console.log(
      `  DONE ${spec.name}.mp4 | ${probe.width}x${probe.height} @ ${probe.rFrameRate} | ${probe.duration.toFixed(2)}s (${probe.frames}f) | ${(probe.bytes / 1e6).toFixed(2)}MB | shots=${shotTimes.length} maxGap=${maxGap.toFixed(3)}s | decode=${audit.decodeClean ? "CLEAN" : "ERR"} blacks=${audit.blacks}`,
    );
    return { spec, part, outMp4, evPath, probe, audit, shotCount: shotTimes.length, maxShotGapSec: Number(maxGap.toFixed(4)) };
  } finally {
    await page.close();
  }
}

function buildContactSheet(clipNames) {
  const times = [0.4, 1.3, 2.2, 3.1];
  const sheetPath = path.join(OUT_DIR, "levels-b-sheet.jpg");
  const tmpDir = path.join(PROBE_DIR, "sheet_tiles_b");
  mkdirSync(tmpDir, { recursive: true });
  const tiles = [];
  for (const name of clipNames) {
    const mp4 = path.join(OUT_DIR, `${name}.mp4`);
    if (!existsSync(mp4)) continue;
    for (const t of times) {
      const jpg = path.join(tmpDir, `${name}_${t.toFixed(1)}.jpg`);
      const r = spawnSync(
        "ffmpeg",
        ["-y", "-hide_banner", "-loglevel", "error", "-ss", String(t), "-i", mp4, "-frames:v", "1", "-q:v", "2", jpg],
        { encoding: "utf8" },
      );
      if (r.status !== 0) throw new Error(`tile extract failed for ${name} t=${t}: ${r.stderr}`);
      tiles.push({ label: `${name} t=${t.toFixed(1)}s`, path: jpg });
    }
  }
  const cols = 4;
  const tw = 480, th = 270;
  const inputs = tiles.flatMap((x) => ["-i", x.path]);
  const filters = tiles.map(
    (x, i) =>
      `[${i}:v]scale=${tw}:${th},drawtext=text='${x.label}':x=10:y=10:fontsize=18:fontcolor=white:box=1:boxcolor=black@0.72:boxborderw=5[v${i}]`,
  );
  const layout = tiles.map((_, i) => `${(i % cols) * tw}_${Math.floor(i / cols) * th}`).join("|");
  const xstack = `${tiles.map((_, i) => `[v${i}]`).join("")}xstack=inputs=${tiles.length}:layout=${layout}[out]`;
  const r = spawnSync(
    "ffmpeg",
    ["-y", "-hide_banner", "-loglevel", "error", ...inputs, "-filter_complex", [...filters, xstack].join(";"), "-map", "[out]", "-q:v", "2", sheetPath],
    { encoding: "utf8" },
  );
  if (r.status !== 0) throw new Error(`contact sheet failed: ${r.stderr}`);
  console.log(`\nCONTACT SHEET READY: ${sheetPath}`);
  return sheetPath;
}

function writeManifest(allClips) {
  const entries = [];
  for (const spec of allClips) {
    const outMp4 = path.join(OUT_DIR, `${spec.name}.mp4`);
    const evPath = path.join(OUT_DIR, `${spec.name}.events.json`);
    if (!existsSync(outMp4)) continue;
    const probe = probeMp4(outMp4);
    const audit = auditDecodeAndBlack(outMp4);
    const ev = existsSync(evPath) ? JSON.parse(readFileSync(evPath, "utf8")) : {};
    entries.push({
      name: spec.name,
      file: `trailer/clips/levels/${spec.name}.mp4`,
      eventsFile: `trailer/clips/levels/${spec.name}.events.json`,
      level: spec.level,
      beat: spec.beat,
      resolvedPart: ev.resolvedPart ?? null,
      weapon: spec.weaponLabel,
      signature: spec.signature,
      width: probe.width,
      height: probe.height,
      fps: probe.rFrameRate,
      frames: probe.frames,
      durationSec: Number(probe.duration.toFixed(3)),
      bytes: probe.bytes,
      decodeClean: audit.decodeClean,
      blackSegments: audit.blacks,
      shotCount: ev.shotCount ?? 0,
      maxShotGapSec: ev.maxShotGapSec ?? null,
      peakActionWindowSec: [1.0, 2.5],
    });
  }
  const manifestPath = path.join(OUT_DIR, "manifest-b.json");
  writeFileSync(
    manifestPath,
    JSON.stringify({
      generatedAt: new Date().toISOString(),
      suite: "levels-b (levels 6-9)",
      resolution: `${WIDTH}x${HEIGHT}`,
      fps: FPS,
      clipDurationSec: DURATION,
      hudOff: true,
      contactSheet: "trailer/clips/levels/levels-b-sheet.jpg",
      clips: entries,
    }, null, 2),
    "utf8",
  );
  console.log(`MANIFEST READY: ${manifestPath}`);
}

async function main() {
  const allClips = getAllClips();
  if (SHEET_ONLY) {
    buildContactSheet(allClips.map((c) => c.name));
    writeManifest(allClips);
    return;
  }
  const serve = await servePages();
  try {
    if (PROBE9) {
      await runProbe9(serve);
      return;
    }
    if (PROBE) {
      await runProbe(serve);
      return;
    }
    const targetClips = ONLY ? allClips.filter((c) => ONLY.has(c.name)) : allClips;
    for (const spec of targetClips) {
      await captureClip(serve, spec);
    }
    buildContactSheet(allClips.map((c) => c.name));
    writeManifest(allClips);
  } finally {
    await serve.close();
  }
}

main().catch((err) => {
  console.error("FATAL:", err);
  process.exit(1);
});
