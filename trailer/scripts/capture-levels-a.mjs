/**
 * Trailer 9-Level Showcase Capture Script A — Levels 1–5 (1920x1080 @ 60 FPS WebGL)
 *
 * Captures the single coolest, most unmistakable set-piece of Levels 1–5:
 *   1. lvl1_train.mp4     — Roof run atop the speeding night train with sweeping red signal arms
 *   2. lvl2_street.mp4    — Painted Starry Night street erased by the advancing bare-canvas White wall
 *   3. lvl3_pharmacy.mp4  — Moving conveyor belt, boxes & colossal Stamping Press slamming down
 *   4. lvl4_rooftops.mp4  — Floating drifting rooftop & laundry lines under the colossal crimson Blood Moon
 *   5. lvl5_stairwell.mp4 — Fighting atop the giant interlocking rotating brass clockwork gear wheels
 *
 * Usage:
 *   node d:\prog_src\DreamAction\trailer\scripts\capture-levels-a.mjs
 *   node d:\prog_src\DreamAction\trailer\scripts\capture-levels-a.mjs --only=lvl1_train,lvl4_rooftops
 *   node d:\prog_src\DreamAction\trailer\scripts\capture-levels-a.mjs --sheet-only
 */
import { spawn, spawnSync } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, statSync, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { parseArgs } from "node:util";
import { servePages } from "../../scripts/lib/arena-page.mjs";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const OUT_DIR = path.resolve(__dirname, "../clips/levels");

const W = 1920;
const H = 1080;
const FPS = 60;
const DT = 1 / FPS;
const DURATION = 3.5;

const { values } = parseArgs({
  options: {
    only: { type: "string", default: "" },
    "sheet-only": { type: "boolean", default: false },
    quality: { type: "string", default: "92" },
    crf: { type: "string", default: "16" },
  },
});

const FILTER = values.only
  ? new Set(values.only.split(",").map((s) => s.trim()).filter(Boolean))
  : null;
const JPEG_QUALITY = Number(values.quality);
const X264_CRF = String(values.crf);

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const HUD_OFF_CSS = `
  [data-part="cross"], [data-part="mark"], [data-part="threat"],
  [data-part="health"], [data-part="dive-bar"], [data-part="arms"],
  [data-part="hand"], [data-part="trail"], [data-part="banner"],
  [data-part="says"], [data-part="boss"], [data-part="skip"],
  [data-part="veil"], [data-part="upgrade"], [data-part="sting"] {
    visibility: hidden !important;
    opacity: 0 !important;
  }
  [data-part="veil"], [data-part="skip"], [data-part="upgrade"] {
    display: none !important;
  }
`;

function probeMp4(filePath) {
  const res = spawnSync(
    "ffprobe",
    [
      "-v", "error",
      "-select_streams", "v:0",
      "-show_entries", "stream=codec_name,width,height,r_frame_rate,nb_frames,pix_fmt",
      "-show_entries", "format=duration,size",
      "-of", "json",
      filePath,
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

function checkDecodeAndBlack(filePath) {
  const dec = spawnSync("ffmpeg", ["-v", "error", "-i", filePath, "-f", "null", "-"], { encoding: "utf8" });
  const decodeClean = dec.status === 0 && (dec.stderr ?? "").trim().length === 0;
  const blk = spawnSync(
    "ffmpeg",
    ["-v", "info", "-i", filePath, "-vf", "blackdetect=d=0.05:pix_th=0.08", "-an", "-f", "null", "-"],
    { encoding: "utf8" },
  );
  const blackMatches = (blk.stderr ?? "").match(/black_start:/g) ?? [];
  return { decodeClean, decodeErr: (dec.stderr ?? "").trim(), blacks: blackMatches.length };
}

function startFfmpegPipe(outPath) {
  const args = [
    "-y",
    "-v", "error",
    "-f", "image2pipe",
    "-vcodec", "mjpeg",
    "-framerate", String(FPS),
    "-i", "-",
    "-c:v", "libx264",
    "-preset", "medium",
    "-crf", X264_CRF,
    "-pix_fmt", "yuv420p",
    "-movflags", "+faststart",
    outPath,
  ];
  const proc = spawn("ffmpeg", args, { stdio: ["pipe", "pipe", "pipe"] });
  let stderr = "";
  proc.stderr.on("data", (chunk) => { stderr += chunk.toString(); });
  const done = new Promise((resolve, reject) => {
    proc.on("error", reject);
    proc.on("close", (code) => {
      if (code === 0) resolve();
      else reject(new Error(`ffmpeg exited ${code}: ${stderr}`));
    });
  });
  return {
    async writeFrame(jpegBuf) {
      if (!proc.stdin.write(jpegBuf)) {
        await new Promise((r) => proc.stdin.once("drain", r));
      }
    },
    async finish() {
      proc.stdin.end();
      await done;
    },
  };
}

async function openLevelPage(open, level) {
  const page = await open(`scripts/levels.html?level=${encodeURIComponent(level)}`, { gpu: true });
  await page.send("Emulation.setDeviceMetricsOverride", {
    width: W,
    height: H,
    deviceScaleFactor: 1,
    mobile: false,
  });
  for (let i = 0; ; i++) {
    const ready = await page.evaluate("Boolean(window.levels && window.levels.ready)");
    if (ready) break;
    if (i > 900) throw new Error(`Level ${level} did not become ready. ${page.errors?.join("\n") ?? ""}`);
    await sleep(100);
  }
  await page.evaluate(`(async () => {
    await document.fonts.ready;
    const style = document.createElement("style");
    style.id = "__trailer_levels_hud__";
    style.textContent = ${JSON.stringify(HUD_OFF_CSS)};
    document.head.appendChild(style);
    const veil = document.querySelector('[data-part="veil"]');
    if (veil) veil.hidden = true;
    const skip = document.querySelector('[data-part="skip"]');
    if (skip) skip.hidden = true;
    window.levels.film(${W}, ${H});
    window.levels.w.skipUpgradeOffer = true;

    window.__evLog = [];
    window.__evT = 0;
    window.__wasDiving = false;
    window.__installEventTap = () => {
      const ev = window.levels.w.events;
      if (ev.__tapped) return;
      const origPush = ev.push.bind(ev);
      ev.push = function(...items) {
        for (const e of items) {
          if (!e || typeof e !== "object") continue;
          const kind = e.what ? (e.kind + ":" + e.what) : String(e.kind || "event");
          window.__evLog.push({
            t: Number(window.__evT.toFixed(4)),
            kind,
            detail: {
              ...(e.who ? { who: e.who } : {}),
              ...(e.step ? { step: e.step } : {}),
              ...(e.damage != null ? { damage: Number(e.damage) } : {}),
              ...(e.weak != null ? { weak: e.weak } : {}),
              ...(e.weapon ? { weapon: e.weapon } : {}),
              ...(e.attack ? { attack: e.attack } : {}),
              ...(e.upgraded != null ? { upgraded: e.upgraded } : {}),
              ...(e.x != null ? { x: Number(e.x.toFixed(2)), y: Number((e.y ?? 0).toFixed(2)), z: Number(e.z.toFixed(2)) } : {}),
            },
          });
        }
        return origPush(...items);
      };
      ev.__tapped = true;
    };
    window.__pushEv = (kind, detail = {}) => {
      window.__evLog.push({ t: Number(window.__evT.toFixed(4)), kind, detail });
    };
    window.__triggerDive = () => {
      window.dispatchEvent(new KeyboardEvent("keydown", { code: "Space", bubbles: true }));
      window.dispatchEvent(new KeyboardEvent("keyup", { code: "Space", bubbles: true }));
    };
    window.__equip = (name, shots, upgrade = true) => {
      const L = window.levels;
      if (upgrade) L.grantUpgrade(name);
      const h = L.w.hero;
      h.weapon = name;
      h.drawing = 0;
      h.reloading = 0;
      h.cool = 0;
      const maxS = shots ?? h.rounds?.[name] ?? 12;
      h.shots = maxS;
      if (h.rounds) h.rounds[name] = maxS;
    };
    window.__aimAt = (tx, ty, tz, eyeOffsetY = 1.5) => {
      const h = window.levels.w.hero;
      const dx = tx - h.x, dz = tz - h.z;
      const yaw = Math.atan2(dx, dz);
      const pitch = Math.atan2((h.y + eyeOffsetY) - ty, Math.max(0.05, Math.hypot(dx, dz)));
      window.levels.look(yaw, pitch);
    };
    window.__prepareBeat = (beatId, clearOff = []) => {
      const L = window.levels;
      const w = L.w;
      const part = w.level.beats.find(b => b.id === beatId)?.part ?? 0;
      L.begin(part);
      L.auto(false);
      w.skipUpgradeOffer = true;
      for (const id of clearOff) w.off.delete(id);
      for (const [id, st] of Object.entries(w.beats)) {
        if (id === beatId) {
          st.begun = w.time;
          st.done = null;
          st.queue = [];
        } else {
          st.done = st.done ?? 0;
          st.queue = [];
        }
      }
      const bd = w.level.beats.find(b => b.id === beatId);
      if (bd) {
        bd.most = 24;
        bd.until = { flag: "__trailer_never__" };
      }
      w.foes.length = 0;
      w.bolts.length = 0;
      w.zones.length = 0;
      w.clusters.length = 0;
      window.__spawnBeat = beatId;
      return part;
    };
    window.__spawn = (who, x, y, z, opts = {}) => {
      const w = window.levels.w;
      const beatId = window.__spawnBeat;
      const entry = { who, x, y, z, after: 0 };
      if (opts.heading !== undefined) entry.heading = opts.heading;
      if (opts.own !== undefined) entry.own = opts.own;
      w.beats[beatId].queue.push(entry);
    };
    window.__placeHero = (x, y, z, yaw, pitch = 0) => {
      const L = window.levels;
      const h = L.w.hero;
      Object.assign(h, {
        x, y, z,
        was: { x, y, z },
        vx: 0, vy: 0, vz: 0,
        kx: 0, kz: 0,
        yaw, pitch,
        health: 100, safe: 0, lucidity: 3, diveBar: 1,
        diving: null, dodging: null, dodgeWait: 0, leap: null,
        reloading: 0, cool: 0, drawing: 0,
        snared: 0, tangled: 0, bound: 0, draped: 0, shaken: 0, blurred: 0, pinned: null,
        steady: { x, y, z, yaw },
      });
      L.look(yaw, pitch);
      L.watch(null);
    };
    window.__wakeAndBuff = (minHp = 320) => {
      for (const f of window.levels.w.foes) {
        if (f.mood === "rise") { f.mood = "chase"; f.t = 0.2; }
        if (f.health < minHp) f.health = minHp;
        if (f.top < minHp) f.top = minHp;
      }
    };
    window.__settle = (n = 6, draw = true) => {
      for (let i = 0; i < n; i++) window.levels.frame(${DT}, draw);
    };
  })()`);
  return page;
}

async function captureFrames(page, outMp4, evPath, durationSec, perFrameJs, extraEvents = []) {
  const totalFrames = Math.round(durationSec * FPS);
  const pipe = startFfmpegPipe(outMp4);
  const tStart = Date.now();
  await page.evaluate(`(() => { window.__evLog = []; window.__evT = 0; window.__wasDiving = false; window.__installEventTap(); })()`);
  for (let i = 0; i < totalFrames; i++) {
    const t = i / FPS;
    await page.evaluate(`(() => {
      window.__evT = ${t};
      const i = ${i};
      const t = ${t};
      ${perFrameJs}
      window.levels.frame(${DT}, true);
      const divingNow = Boolean(window.levels.w.hero.diving);
      if (divingNow && !window.__wasDiving) {
        window.__pushEv("hero:dive_start", { slowMo: Boolean(window.levels.w.hero.diving?.slowMo), step: window.levels.w.hero.diving?.step });
      } else if (!divingNow && window.__wasDiving) {
        window.__pushEv("hero:dive_end", {});
      }
      window.__wasDiving = divingNow;
    })()`);
    const { data } = await page.send("Page.captureScreenshot", {
      format: "jpeg",
      quality: JPEG_QUALITY,
      fromSurface: true,
    });
    await pipe.writeFrame(Buffer.from(data, "base64"));
    if ((i + 1) % 70 === 0 || i === totalFrames - 1) {
      const el = ((Date.now() - tStart) / 1000).toFixed(1);
      process.stdout.write(`  [${path.basename(outMp4)}] ${i + 1}/${totalFrames} frames (${el}s wall)\n`);
    }
  }
  await pipe.finish();
  const capturedEvents = await page.evaluate("window.__evLog");
  const allEvents = [...extraEvents, ...capturedEvents].sort((a, b) => a.t - b.t);
  writeFileSync(evPath, JSON.stringify(allEvents, null, 2));
  const probe = probeMp4(outMp4);
  console.log(`  DONE ${path.basename(outMp4)}: ${probe.width}x${probe.height} @ ${probe.rFrameRate}fps, ${probe.duration.toFixed(2)}s, ${probe.frames}f, ${(probe.bytes / 1e6).toFixed(2)} MB, ${allEvents.length} events`);
  if (page.errors?.length) {
    console.warn(`  WARN page errors on ${path.basename(outMp4)}:\n    ${page.errors.slice(0, 5).join("\n    ")}`);
  }
  return { probe, events: allEvents };
}

/**
 * The 5 coolest set-pieces for Levels 1–5.
 */
const CLIPS = [
  // 1. LEVEL 1 — The Night Train: Roof run with sweeping ember-red signal arms!
  {
    name: "lvl1_train",
    level: "train",
    beatId: "hatches",
    duration: DURATION,
    weaponHint: "lamplighter (upgraded Twin Lamplighters)",
    setpiece: "Moonlit speeding passenger roof run with sweeping ember-red signal arms & Conductor duel",
    async setup(page) {
      await page.evaluate(`(() => {
        const ROOF = 3.6;
        const part = window.__prepareBeat("hatches");
        window.__pushEv("meta:part", { part });
        const L = window.levels;
        const w = L.w;
        const o = w.own;
        o.speed = 18; // fast dramatic parallax while keeping sweeping signal arms super readable!
        o.dark = 0;
        o.next = 0;
        o.signals = 0;
        o.arms = [];
        // Keep roof hatches slightly open for unmistakable train silhouette
        o.lids = [0.6, 0.25, 0.9, 0.4];
        window.__placeHero(0.4, ROOF, 87.2, 0.0, 0.03);
        window.__equip("lamplighter", 12, true);
        // Conductor on roof + two Teeth swarming along the speeding carriage roof
        const hatches = [{ x: -2.3, y: ROOF, z: 88.5 }, { x: 2.3, y: ROOF, z: 92.5 }, { x: -2.3, y: ROOF, z: 97 }, { x: 2.3, y: ROOF, z: 101 }];
        window.__spawn("conductor", -0.8, ROOF, 96.4, { heading: Math.PI, own: { doors: hatches, hatch: true } });
        window.__spawn("teeth", 2.1, ROOF, 93.8, { heading: Math.PI });
        window.__spawn("teeth", -2.2, ROOF, 94.6, { heading: Math.PI });
        window.__settle(4, false);
        window.__wakeAndBuff(420);
        // Pre-seed two visible sweeping red signal arms ahead on the roof lanes!
        const seedArm = (mover, laneIdx, z) => {
          const laneX = [2.6, 0, -2.6][laneIdx];
          o.arms.push({ mover, lane: laneIdx, y: ROOF, z, high: false, t: 0.4 });
          if (w.movers[mover]) {
            w.movers[mover].now.x = 0;
            w.movers[mover].now.y = ROOF;
            w.movers[mover].now.z = z;
            w.movers[mover].was.x = 0;
            w.movers[mover].was.y = ROOF;
            w.movers[mover].was.z = z;
          }
          w.zones.push({ id: 9000 + Math.floor(Math.random() * 999), by: -1, kind: "signal", x: laneX, y: ROOF, z: Math.min(102, z - 6), hw: 1.25, hd: 6.5, warn: 1.1, lasts: 0.8, damage: 0, every: null, t: 0.2, hit: null });
        };
        seedArm("arm left 0", 0, 106);
        seedArm("arm right 0", 2, 118);
        o.next = 0.85;
        window.__settle(2, true);
      })()`);
    },
    perFrame: `
      const L = window.levels;
      const w = L.w;
      const h = w.hero;
      const o = w.own;
      const ROOF = 3.6;
      h.health = 100;
      h.reloading = 0;
      if (h.shots < 4) h.shots = 12;
      // Keep speeding train moving briskly with steady signal arms across all 3 roof lanes
      o.speed = 18;
      o.dark = 0;
      // Continuously respawn sweeping arms right down the roof so at least 1–2 ember arms fill every moment!
      if (i === 75 || i === 145) {
        const laneIdx = i === 75 ? 1 : 0;
        const laneX = [2.6, 0, -2.6][laneIdx];
        const mover = i === 75 ? "arm middle 0" : "arm left 1";
        if (!o.arms.some(a => a.mover === mover)) {
          o.arms.push({ mover, lane: laneIdx, y: ROOF, z: 108, high: false, t: 0.2 });
          if (w.movers[mover]) {
            w.movers[mover].now.x = 0; w.movers[mover].now.y = ROOF; w.movers[mover].now.z = 108;
            w.movers[mover].was.x = 0; w.movers[mover].was.y = ROOF; w.movers[mover].was.z = 108;
          }
        }
        w.zones.push({ id: 9200 + i, by: -1, kind: "signal", x: laneX, y: ROOF, z: 95.5, hw: 1.25, hd: 7.5, warn: 1.2, lasts: 0.5, damage: 0, every: null, t: 0.1, hit: null });
        window.__pushEv("train:signal_arm", { lane: laneIdx, z: 108 });
      }
      // Keep conductor & teeth on the roof so gunfire always connects with golden sparks!
      const live = w.foes.filter(f => f.health > 0);
      for (const f of live) {
        if (f.health < 160) f.health = 380;
        if (f.y < ROOF - 0.1) f.y = ROOF;
        f.z = Math.max(91.5, Math.min(100.5, f.z));
      }
      const target = live.find(f => f.who === "conductor") ?? live[0];
      if (target) {
        const aimY = target.y + (target.who === "conductor" ? 1.45 : 0.75);
        window.__aimAt(target.x, aimY, target.z, h.diving ? 0.95 : 1.5);
      }
      L.held.clear();
      L.held.add("Mouse0");
      // Lateral dodge/strafe rhythm across the roof lanes
      if (t < 1.35) L.held.add("KeyA");
      else if (t < 2.6) L.held.add("KeyD");
      else L.held.add("KeyA");
      if (i === 82) {
        h.diveBar = 1.0; h.dodgeWait = 0;
        window.__triggerDive();
        window.__pushEv("hero:dodge", { weapon: "lamplighter" });
      }
      // Wide sweeping 3/4 camera over the speeding train roof showing rails, sky, signal gantry & golden fire!
      const sweep = Math.sin(t * 0.9) * 0.55;
      const eye = [h.x - 3.9 + sweep, ROOF + 2.85 + Math.sin(t * 0.7) * 0.25, h.z - 5.2];
      const at = [0.2, ROOF + 1.55, 96.2];
      L.watch({ eye, at, fov: 50 });
    `,
  },

  // 2. LEVEL 2 — The Erased Street: Advancing bare-canvas White erasure wall erasing painted street & cars!
  {
    name: "lvl2_street",
    level: "street",
    beatId: "cover",
    duration: DURATION,
    weaponHint: "nightlight (upgraded Meteor Shower Nightlight)",
    setpiece: "Luminous bare-canvas White wall erasing the painted Starry Night street & parked cars behind Blanks & Hounds",
    async setup(page) {
      await page.evaluate(`(() => {
        const part = window.__prepareBeat("cover");
        window.__pushEv("meta:part", { part });
        const L = window.levels;
        const w = L.w;
        // STREET frame: origin (0, 36), turn 0.6 rad along +forth
        const turn = 0.6;
        const put = (side, forth) => ({
          x: side * Math.cos(turn) + forth * Math.sin(turn),
          z: 36 - side * Math.sin(turn) + forth * Math.cos(turn),
        });
        // Place hero ahead at forth=21.2 facing BACK/3/4 toward the approaching White erasure wall & parked cars!
        const hp = put(-1.6, 21.8);
        window.__placeHero(hp.x, 0, hp.z, turn + Math.PI, 0.02);
        window.__equip("nightlight", 36, true);
        // Set white erasure wall right inside view behind the first parked car (s=36+7.5=43.5) and advancing smoothly!
        const wh = w.own.white;
        wh.sleeps = false;
        wh.front = 43.0;
        wh.speed = 2.6;
        wh.runs = false;
        wh.inside = 0;
        // Spawn Blanks & Hounds between hero and the advancing white wall right next to the painted parked cars
        const f1 = put(1.0, 14.5);
        const f2 = put(-1.8, 12.2);
        const f3 = put(2.5, 17.0);
        const f4 = put(0.1, 10.6);
        window.__spawn("blank", f1.x, 0, f1.z, { heading: turn });
        window.__spawn("hound", f2.x, 0, f2.z, { heading: turn });
        window.__spawn("blank", f3.x, 0, f3.z, { heading: turn });
        window.__spawn("hound", f4.x, 0, f4.z, { heading: turn });
        window.__settle(4, false);
        window.__wakeAndBuff(360);
        window.__settle(2, true);
      })()`);
    },
    perFrame: `
      const L = window.levels;
      const w = L.w;
      const h = w.hero;
      const turn = 0.6;
      const put = (side, forth) => ({
        x: side * Math.cos(turn) + forth * Math.sin(turn),
        z: 36 - side * Math.sin(turn) + forth * Math.cos(turn),
      });
      h.health = 100;
      h.reloading = 0;
      if (h.shots < 10) h.shots = 36;
      // Smoothly advance the bare-canvas White wall right across the painted cars (forth=9.2 -> 17.6)!
      const wh = w.own.white;
      wh.sleeps = false;
      wh.front = 45.2 + t * 2.4;
      wh.speed = 2.4;
      wh.inside = 0;
      // Keep foes fighting in front of the white wall so starlight streams hit against stark white contrast
      const live = w.foes.filter(f => f.health > 0);
      for (const f of live) {
        if (f.health < 140) f.health = 320;
      }
      const target = live[Math.floor(t * 1.1) % Math.max(1, live.length)];
      if (target) {
        window.__aimAt(target.x, target.y + (target.who === "hound" ? 0.72 : 1.25), target.z, h.diving ? 0.92 : 1.5);
      }
      L.held.clear();
      L.held.add("Mouse0");
      if (t < 1.7) L.held.add("KeyD");
      else L.held.add("KeyA");
      if (i === 95) {
        h.diveBar = 1.0; h.dodgeWait = 0;
        window.__triggerDive();
        window.__pushEv("hero:dodge", { weapon: "nightlight" });
      }
      // Heroic 3/4 street angle from past the hero looking past the painted cars STRAIGHT into the blazing White wall!
      const camPos = put(-3.8 + Math.sin(t * 0.65) * 0.4, 26.2 - t * 0.35);
      const lookAt = put(0.6, 11.8 + t * 0.9);
      L.watch({ eye: [camPos.x, 2.55, camPos.z], at: [lookAt.x, 1.85, lookAt.z], fov: 50 });
    `,
  },

  // 3. LEVEL 3 — The Endless Pharmacy: Moving conveyor belt, boxes & colossal Stamping Press slamming down!
  {
    name: "lvl3_pharmacy",
    level: "pharmacy",
    beatId: "the press",
    duration: DURATION,
    weaponHint: "mirror (upgraded Kaleidoscope Sovereign)",
    setpiece: "Moving conveyor belt with traveling boxes, glowing pharmacy shelves, and colossal Stamping Press slam at t=1.60s",
    async setup(page) {
      await page.evaluate(`(() => {
        const part = window.__prepareBeat("the press");
        window.__pushEv("meta:part", { part });
        const L = window.levels;
        const w = L.w;
        // Stage hero right between Belt B (z=105..117) and the Press (z=123..127)
        window.__placeHero(-1.8, 0, 116.8, 0.16, 0.02);
        window.__equip("mirror", 12, true);
        // Sync Stamping Press cycle (every=4.0, warns=1.5, falls=2.35, lands=2.50, lifts=3.60)
        // Setting own.press = 0.90 means: warns at clip t=0.60s, SLAMS at t=1.60s, lifts at t=2.70s!
        w.own.press = 0.90;
        // Spawn Queuers & Blister near/under the Press and around Belt B!
        window.__spawn("queuer", 0.1, 0, 124.8, { heading: Math.PI });
        window.__spawn("blister", 1.8, 0, 121.8, { heading: Math.PI });
        window.__spawn("queuer", -1.2, 0, 120.4, { heading: Math.PI });
        window.__spawn("phoropter", 2.9, 0, 119.2, { heading: Math.PI });
        window.__settle(4, false);
        window.__wakeAndBuff(360);
        // Re-sync press accurately after settle
        w.own.press = 0.90;
        window.__settle(1, true);
      })()`);
    },
    perFrame: `
      const L = window.levels;
      const w = L.w;
      const h = w.hero;
      h.health = 100;
      h.reloading = 0;
      if (h.shots < 3) h.shots = 12;
      // Keep the room lit (no dark blink)
      if (w.own.blink !== undefined) w.own.blink = 0;
      // Log exact press slam moment for audio sync!
      if (i === Math.round(1.60 * 60)) {
        window.__pushEv("pharmacy:press_slam", { z: 125, x: 0 });
      }
      // Keep foes lively around the press & aisles
      const live = w.foes.filter(f => f.health > 0);
      for (const f of live) {
        if (f.health < 140) f.health = 320;
      }
      const target = live[Math.floor(t * 0.95) % Math.max(1, live.length)];
      if (target) {
        window.__aimAt(target.x, target.y + 1.25, target.z, 1.5);
      }
      L.held.clear();
      L.held.add("Mouse0");
      if (t < 1.55) L.held.add("KeyD");
      else if (t < 2.65) L.held.add("KeyA");
      else L.held.add("KeyD");
      // Diagonal elevated 3/4 view framing Belt B (with moving boxes) + glowing pharmacy shelves + colossal Stamping Press!
      const shake = (t >= 1.58 && t <= 1.88) ? Math.sin((t - 1.58) * 65) * 0.22 * (1 - (t - 1.58) / 0.30) : 0;
      const push = t / 3.5;
      const eye = [-3.6 + push * 0.35 + shake * 0.5, 3.30 - push * 0.18 + shake, 112.9 + push * 0.65];
      const at = [0.6, 1.85, 124.2];
      L.watch({ eye, at, fov: 56 });
    `,
  },

  // 4. LEVEL 4 — The Loose Rooftops: Floating drifting rooftop under the colossal crimson Blood Moon!
  {
    name: "lvl4_rooftops",
    level: "rooftops",
    beatId: "washing-day",
    duration: DURATION,
    weaponHint: "toy (upgraded Clockwork Supernova) -> lamplighter (upgraded Twin Lamplighters)",
    setpiece: "Drifting floating painted rooftop & hanging laundry lines directly framed against the colossal crimson Blood Moon",
    async setup(page) {
      await page.evaluate(`(() => {
        const part = window.__prepareBeat("washing-day", ["rope-front", "rope-back"]);
        window.__pushEv("meta:part", { part });
        const L = window.levels;
        const w = L.w;
        const RF = { x: 21, y: 3.3, z: 116 };
        // Lock the drifting large roof-c at ROOF_FIGHTS so floors, masts, & laundry ropes align!
        w.own.carries = 4.5;
        w.own.lands = 0;
        if (w.movers["roof-c"]) {
          Object.assign(w.movers["roof-c"].now, { x: RF.x, y: RF.y, z: RF.z, turn: 0 });
          Object.assign(w.movers["roof-c"].was, { x: RF.x, y: RF.y, z: RF.z, turn: 0 });
        }
        window.__placeHero(RF.x + 1.4, RF.y, RF.z - 2.6, -0.22, -0.05);
        window.__equip("toy", 6, true);
        // Dish + Washing + Teeth fighting across the drifting moonlit rooftop
        window.__spawn("dish", RF.x + 2.8, RF.y, RF.z + 3.8, { heading: Math.PI });
        window.__spawn("washing", RF.x - 2.4, RF.y + 1.5, RF.z + 2.2, { heading: Math.PI });
        window.__spawn("washing", RF.x + 0.4, RF.y + 1.8, RF.z + 4.4, { heading: Math.PI });
        window.__spawn("teeth", RF.x - 3.6, RF.y, RF.z - 0.2, { heading: 0.6 });
        window.__spawn("teeth", RF.x + 3.4, RF.y, RF.z + 0.8, { heading: -0.9 });
        window.__settle(4, false);
        window.__wakeAndBuff(420);
        window.__settle(2, true);
      })()`);
    },
    perFrame: `
      const L = window.levels;
      const w = L.w;
      const h = w.hero;
      const RF = { x: 21, y: 3.3, z: 116 };
      h.health = 100;
      h.reloading = 0;
      // Keep roof-c gently hovering/drifting right around ROOF_FIGHTS so it feels alive & airborne!
      const bob = Math.sin(t * 1.4) * 0.22;
      if (w.movers["roof-c"]) {
        w.movers["roof-c"].now.x = RF.x + Math.sin(t * 0.6) * 0.35;
        w.movers["roof-c"].now.y = RF.y + bob;
        w.movers["roof-c"].now.z = RF.z;
      }
      w.own.carries = 4.5;
      // Keep hero safely on the floating roof
      if (h.y < RF.y - 1.5) { h.y = RF.y; h.vy = 0; }
      // Swap from Clockwork Supernova (giant 3D domes & gears!) to Twin Lamplighters at t=1.80s!
      if (i === Math.round(1.80 * 60)) {
        window.__equip("lamplighter", 12, true);
        window.__pushEv("weapon:swap", { weapon: "lamplighter" });
      }
      if (t < 1.80 && h.shots < 2) h.shots = 6;
      if (t >= 1.80 && h.shots < 4) h.shots = 12;
      const live = w.foes.filter(f => f.health > 0);
      for (const f of live) {
        if (f.health < 160) f.health = 380;
      }
      const target = live[Math.floor(t * 1.0) % Math.max(1, live.length)];
      if (target) {
        window.__aimAt(target.x, target.y + (target.who === "washing" ? 1.2 : 1.15), target.z, 1.5);
      }
      L.held.clear();
      L.held.add("Mouse0");
      if (t < 1.65) L.held.add("KeyA");
      else L.held.add("KeyD");
      // Low heroic wide angle looking straight toward heading = -0.2 rad (colossal crimson BLOOD MOON dead in sky!)
      const sway = Math.sin(t * 0.65) * 0.5;
      const eye = [RF.x + 2.8 + sway, RF.y + 1.55, RF.z - 8.2];
      // Aim toward heading -0.20 rad & up ~0.24 rad so the giant red moon crowns the drifting rooftop & laundry!
      const dx = Math.sin(-0.20) * 28;
      const dz = Math.cos(-0.20) * 28;
      const at = [eye[0] + dx, eye[1] + 5.2, eye[2] + dz];
      L.watch({ eye, at, fov: 56 });
    `,
  },

  // 5. LEVEL 5 — The Clock Tower: Fighting atop the giant interlocking rotating brass gear wheels!
  {
    name: "lvl5_stairwell",
    level: "stairwell",
    beatId: "wheel",
    duration: DURATION,
    weaponHint: "nightlight (upgraded Meteor Shower Nightlight) -> telescope (upgraded Astral Rail-Lance)",
    setpiece: "Three massive interlocking rotating toothed brass clockwork gear wheels inside the cavernous vertical clock tower shaft",
    async setup(page) {
      await page.evaluate(`(() => {
        const part = window.__prepareBeat("wheel");
        window.__pushEv("meta:part", { part });
        const L = window.levels;
        const w = L.w;
        // Exact wheel coordinates from stairwell-plan.ts:
        // a: at(9, -112, -12) r=4.6 | b: at(9, -173, -12) r=4.6 | c: at(8.5, -247, -12) r=6.0
        const deg = Math.PI / 180;
        const cPos = { x: Math.sin(-247 * deg) * 8.5, y: -12, z: Math.cos(-247 * deg) * 8.5 };
        // Place hero cleanly atop giant solid Wheel C facing across toward Wheel B & A!
        window.__placeHero(cPos.x - 1.2, cPos.y, cPos.z - 1.8, -1.75, 0.04);
        window.__equip("nightlight", 36, true);
        // Spawn Winders & Metronomes riding the rotating brass gears
        window.__spawn("winder", cPos.x + 2.4, cPos.y, cPos.z + 1.8, { heading: -2.0 });
        window.__spawn("metronome", cPos.x + 0.6, cPos.y, cPos.z + 3.2, { heading: -2.4 });
        const bPos = { x: Math.sin(-173 * deg) * 9, y: -12, z: Math.cos(-173 * deg) * 9 };
        window.__spawn("winder", bPos.x - 0.8, bPos.y, bPos.z + 3.2, { heading: 1.2 });
        window.__spawn("cuckoo", cPos.x - 2.6, cPos.y + 1.8, cPos.z + 2.4, { heading: -1.8 });
        window.__settle(4, false);
        window.__wakeAndBuff(380);
        window.__settle(2, true);
      })()`);
    },
    perFrame: `
      const L = window.levels;
      const w = L.w;
      const h = w.hero;
      const deg = Math.PI / 180;
      const cPos = { x: Math.sin(-247 * deg) * 8.5, y: -12, z: Math.cos(-247 * deg) * 8.5 };
      h.health = 100;
      h.reloading = 0;
      // Keep hero safely riding on top of Wheel C
      if (h.y < -13.2) { h.y = -12; h.vy = 0; }
      // Switch to upgraded Astral Rail-Lance at t=1.90s for dramatic piercing beams across the gear shaft!
      if (i === Math.round(1.90 * 60)) {
        window.__equip("telescope", 2, true);
        window.__pushEv("weapon:swap", { weapon: "telescope" });
      }
      if (t < 1.90 && h.shots < 8) h.shots = 36;
      if (t >= 1.90 && h.shots < 1) h.shots = 2;
      const live = w.foes.filter(f => f.health > 0);
      for (const f of live) {
        if (f.health < 160) f.health = 360;
      }
      const target = live[Math.floor(t * 0.9) % Math.max(1, live.length)];
      if (target) {
        window.__aimAt(target.x, target.y + 1.2, target.z, 1.5);
      }
      L.held.clear();
      L.held.add("Mouse0");
      if (t < 1.6) L.held.add("KeyD");
      else L.held.add("KeyA");
      // Completely unobstructed camera inside the open central void of the shaft (r < 5m, clear of chains/beams/pendulum!)
      // Framing ALL THREE giant interlocking rotating toothed brass gears + glowing Roman clock dial below!
      const push = t / 3.5;
      const eye = [-0.4 + push * 1.4, -5.8 - push * 0.35, 3.8 - push * 0.7];
      const at = [2.2, -11.8, -5.4];
      L.watch({ eye, at, fov: 62 });
    `,
  },
];

function auditClipEvents(events, duration) {
  const shots = events.filter((e) => e.kind === "shot");
  const dives = [];
  let open = null;
  for (const e of events) {
    if (e.kind === "hero:dive_start") open = e.t;
    else if (e.kind === "hero:dive_end" && open !== null) {
      dives.push([open, e.t]);
      open = null;
    }
  }
  if (open !== null) dives.push([open, duration]);
  const pts = [0, ...shots.map((s) => s.t), duration];
  let maxGap = 0;
  for (let k = 1; k < pts.length; k++) maxGap = Math.max(maxGap, pts[k] - pts[k - 1]);
  return {
    shotCount: shots.length,
    diveCount: dives.length,
    maxShotGapSec: Number(maxGap.toFixed(2)),
    peakActionWindow: shots.length ? `${shots[0].t.toFixed(2)}s-${shots[shots.length - 1].t.toFixed(2)}s` : "none",
  };
}

function buildSheetAndManifest() {
  const sheetPath = path.join(OUT_DIR, "levels-a-sheet.jpg");
  const manifestPath = path.join(OUT_DIR, "manifest-a.json");
  const rows = [];
  const manifest = {
    generatedAt: new Date().toISOString(),
    resolution: `${W}x${H}`,
    fps: FPS,
    targetDuration: DURATION,
    clips: [],
  };

  console.log("\n=== LEVELS A: FFPROBE, DECODE, BLACKDETECT & ACTION AUDIT ===");
  let allOk = true;
  for (const spec of CLIPS) {
    const mp4 = path.join(OUT_DIR, `${spec.name}.mp4`);
    const ev = path.join(OUT_DIR, `${spec.name}.events.json`);
    if (!existsSync(mp4)) {
      console.warn(`  MISSING: ${mp4}`);
      allOk = false;
      continue;
    }
    const probe = probeMp4(mp4);
    const check = checkDecodeAndBlack(mp4);
    const events = existsSync(ev) ? JSON.parse(readFileSync(ev, "utf8")) : [];
    const audit = auditClipEvents(events, spec.duration);
    const badRes = probe.width !== W || probe.height !== H || probe.rFrameRate !== `${FPS}/1`;
    const badDur = Math.abs(probe.duration - DURATION) > 0.05;
    const badShots = audit.shotCount < 6;
    const badGap = audit.maxShotGapSec > 0.65;
    const badDec = !check.decodeClean || check.blacks > 0;
    const ok = !badRes && !badDur && !badShots && !badGap && !badDec;
    if (!ok) allOk = false;
    console.log(
      `  ${ok ? "PASS" : "FAIL"} ${spec.name.padEnd(16)} ${probe.width}x${probe.height}@${probe.rFrameRate} ${probe.duration.toFixed(2)}s (${probe.frames}f) decode=${check.decodeClean ? "CLEAN" : "ERR"} blacks=${check.blacks} shots=${String(audit.shotCount).padStart(2)} maxGap=${audit.maxShotGapSec.toFixed(2)}s`,
    );
    if (!check.decodeClean) console.log(`       decodeErr: ${check.decodeErr}`);
    manifest.clips.push({
      name: spec.name,
      file: `${spec.name}.mp4`,
      eventsFile: `${spec.name}.events.json`,
      level: spec.level,
      beatId: spec.beatId,
      weapon: spec.weaponHint,
      setpiece: spec.setpiece,
      ...probe,
      decodeClean: check.decodeClean,
      blacks: check.blacks,
      eventCount: events.length,
      audit,
    });
    rows.push({ name: spec.name, mp4 });
  }

  writeFileSync(manifestPath, JSON.stringify(manifest, null, 2));
  console.log(`\nWrote ${manifestPath} (${manifest.clips.length} clips)`);

  if (rows.length > 0) {
    const tmpDir = mkdtempSync(path.join(os.tmpdir(), "levels-a-sheet-"));
    try {
      const inputs = [];
      const filterParts = [];
      const rowLabels = [];
      const times = [0.4, 1.3, 2.2, 3.1];
      rows.forEach((row, r) => {
        const frameTags = [];
        times.forEach((ts, c) => {
          const idx = r * 4 + c;
          const tile = path.join(tmpDir, `t_${r}_${c}.jpg`);
          const label = `${row.name} t=${ts.toFixed(1)}s`.replaceAll(":", "\\:");
          const ex = spawnSync(
            "ffmpeg",
            [
              "-y", "-v", "error",
              "-ss", String(ts),
              "-i", row.mp4,
              "-frames:v", "1",
              "-vf", `scale=480:270,drawtext=text='${label}':x=8:y=h-26:fontsize=15:fontcolor=white:box=1:boxcolor=black@0.72:boxborderw=4`,
              "-q:v", "2",
              tile,
            ],
            { encoding: "utf8" },
          );
          if (ex.status !== 0) throw new Error(`tile ffmpeg failed (${row.name} @ ${ts}): ${ex.stderr}`);
          inputs.push("-i", tile);
          frameTags.push(`[${idx}:v]`);
        });
        filterParts.push(`${frameTags.join("")}hstack=inputs=4[row${r}]`);
        rowLabels.push(`[row${r}]`);
      });
      if (rowLabels.length === 1) {
        filterParts.push(`${rowLabels[0]}copy[out]`);
      } else {
        filterParts.push(`${rowLabels.join("")}vstack=inputs=${rowLabels.length}[out]`);
      }
      const res = spawnSync(
        "ffmpeg",
        ["-y", "-v", "error", ...inputs, "-filter_complex", filterParts.join(";"), "-map", "[out]", "-frames:v", "1", "-q:v", "2", sheetPath],
        { encoding: "utf8" },
      );
      if (res.status !== 0) throw new Error(`contact sheet ffmpeg failed: ${res.stderr}`);
      const sz = (statSync(sheetPath).size / 1e3).toFixed(0);
      console.log(`Wrote ${sheetPath} (${rows.length}x4 frames, ${sz} KB)`);
    } finally {
      rmSync(tmpDir, { recursive: true, force: true });
    }
  }

  if (!allOk) {
    process.exitCode = 1;
    console.error("AUDIT FAILED — inspect FAIL rows above!");
  }
}

async function main() {
  mkdirSync(OUT_DIR, { recursive: true });
  console.log(`Output: ${OUT_DIR}`);
  if (!values["sheet-only"]) {
    const todo = CLIPS.filter((c) => !FILTER || FILTER.has(c.name));
    console.log(`Capturing ${todo.length} clip(s) at ${W}x${H} @ ${FPS} FPS, ${DURATION}s (JPEG q=${JPEG_QUALITY}, x264 crf=${X264_CRF})...`);
    const { open, close } = await servePages();
    try {
      for (const spec of todo) {
        console.log(`\n=== ${spec.name} (${spec.level}, beat=${spec.beatId}, ${spec.duration}s) ===`);
        let page;
        try {
          page = await openLevelPage(open, spec.level);
          await spec.setup(page);
          const outMp4 = path.join(OUT_DIR, `${spec.name}.mp4`);
          const evPath = path.join(OUT_DIR, `${spec.name}.events.json`);
          await captureFrames(page, outMp4, evPath, spec.duration, spec.perFrame, []);
        } finally {
          await page?.close();
        }
      }
    } finally {
      await close();
    }
  }
  buildSheetAndManifest();
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
