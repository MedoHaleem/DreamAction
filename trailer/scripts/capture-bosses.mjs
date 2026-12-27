/**
 * Trailer Bosses & Cutscenes Capture Script v2 (1920x1080 @ 60 FPS WebGL)
 *
 * Re-captures all 9 boss/cutscene clips with upgraded painted levels, three.quarks GPU VFX,
 * real Space-dispatched shootdodge dives, and 100% continuous active gunfire/combat!
 *
 * Produces all 9 boss/cutscene clips + matching .events.json + bosses-sheet.jpg + manifest.json
 * in d:\prog_src\DreamAction\trailer\clips\bosses\.
 *
 * Usage:
 *   node d:\prog_src\DreamAction\trailer\scripts\capture-bosses.mjs
 *   node d:\prog_src\DreamAction\trailer\scripts\capture-bosses.mjs --only=act3_marionette_hud_fight,act5_cistern_bloodmoon
 *   node d:\prog_src\DreamAction\trailer\scripts\capture-bosses.mjs --sheet-only
 */
import { spawn, spawnSync } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, statSync, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { parseArgs } from "node:util";
import { servePages } from "../../scripts/lib/arena-page.mjs";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const OUT_DIR = path.resolve(__dirname, "../clips/bosses");
const REPO_ROOT = path.resolve(__dirname, "../..");
const MIDNIGHT_MP3 = path.join(REPO_ROOT, "scripts/arena/sound/effects/midnight.mp3");

const W = 1920;
const H = 1080;
const FPS = 60;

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
  [data-part="veil"], [data-part="upgrade"] {
    visibility: hidden !important;
  }
  [data-part="veil"], [data-part="skip"], [data-part="upgrade"] {
    display: none !important;
  }
`;

const HUD_ON_CSS = `
  [data-part="veil"], [data-part="skip"], [data-part="upgrade"],
  [data-part="says"], [data-part="banner"] {
    display: none !important;
    visibility: hidden !important;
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

function probeDuration(filePath) {
  const res = spawnSync(
    "ffprobe",
    ["-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", filePath],
    { encoding: "utf8" },
  );
  if (res.status !== 0) return null;
  return Number(res.stdout.trim());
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

async function openLevelPage(open, level, hudOn) {
  const page = await open(`scripts/levels.html?level=${level}`);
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
    style.id = "__trailer_hud__";
    style.textContent = ${JSON.stringify(hudOn ? HUD_ON_CSS : HUD_OFF_CSS)};
    document.head.appendChild(style);
    const veil = document.querySelector('[data-part="veil"]');
    if (veil) veil.hidden = true;
    const skip = document.querySelector('[data-part="skip"]');
    if (skip) skip.hidden = true;
    window.levels.film(${W}, ${H});
    window.__evLog = [];
    window.__evT0 = 0;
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
              ...(e.damage != null ? { damage: e.damage } : {}),
              ...(e.weak != null ? { weak: e.weak } : {}),
              ...(e.card ? { card: e.card } : {}),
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
    // Properly trigger real Max Payne shootdodge dives via Space keydown (sets leaps = 0.14 in page.ts).
    window.__triggerDive = () => {
      window.dispatchEvent(new KeyboardEvent("keydown", { code: "Space", bubbles: true }));
      window.dispatchEvent(new KeyboardEvent("keyup", { code: "Space", bubbles: true }));
    };
    // Trigger spell card via real keydown/keyup.
    window.__castKey = (code) => {
      window.dispatchEvent(new KeyboardEvent("keydown", { code, bubbles: true }));
      window.dispatchEvent(new KeyboardEvent("keyup", { code, bubbles: true }));
    };
    // Aim hero cleanly at a world point.
    window.__aimAt = (tx, ty, tz, eyeOffsetY = 1.55) => {
      const h = window.levels.w.hero;
      const dx = tx - h.x, dz = tz - h.z;
      const yaw = Math.atan2(dx, dz);
      const pitch = Math.atan2((h.y + eyeOffsetY) - ty, Math.max(0.05, Math.hypot(dx, dz)));
      window.levels.look(yaw, pitch);
    };
    // Snap weapon immediately with full ammo & no draw delay when choreographing trailer cuts.
    window.__equip = (name, shots) => {
      const h = window.levels.w.hero;
      h.weapon = name;
      h.drawing = 0;
      h.reloading = 0;
      h.cool = 0;
      h.shots = shots;
      if (h.rounds) h.rounds[name] = shots;
    };
    // Helper to snap HUD transitions immediately during pre-roll setup only.
    window.__snapHud = () => {
      const tmp = document.createElement("style");
      tmp.textContent = "*, *::before, *::after { transition-duration: 0s !important; }";
      document.head.appendChild(tmp);
      window.levels.frame(0, true);
      document.body.offsetHeight;
      tmp.remove();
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
      window.levels.frame(1 / ${FPS}, true);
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
    if ((i + 1) % 120 === 0 || i === totalFrames - 1) {
      const el = ((Date.now() - tStart) / 1000).toFixed(1);
      process.stdout.write(`  [${path.basename(outMp4)}] ${i + 1}/${totalFrames} frames (${el}s wall)\n`);
    }
  }
  await pipe.finish();
  const capturedEvents = await page.evaluate("window.__evLog");
  const allEvents = [...extraEvents, ...capturedEvents].sort((a, b) => a.t - b.t);
  writeFileSync(evPath, JSON.stringify(allEvents, null, 2));
  const probe = probeMp4(outMp4);
  console.log(`  DONE ${path.basename(outMp4)}: ${probe.width}x${probe.height} @ ${probe.rFrameRate}fps, ${probe.duration.toFixed(2)}s, ${(probe.bytes / 1e6).toFixed(2)} MB, ${allEvents.length} events`);
  if (page.errors?.length) {
    console.warn(`  WARN page errors on ${path.basename(outMp4)}:\n    ${page.errors.slice(0, 5).join("\n    ")}`);
  }
  return { probe, events: allEvents };
}

/** Ensures the midnight boss fight has started, `bossTitled` is cleared, and returns the boss ready to act. */
const SKIP_MIDNIGHT_TO_BOSS = `
  const L = window.levels;
  const bp = L.w.level.beats.find(b => b.id === "b-midnight")?.part ?? (L.w.level.parts.length - 1);
  L.begin(bp);
  L.auto(false);
  L.held.add("KeyW");
  for (let s = 0; s < 400 && L.w.own.phase !== "midnight"; s++) L.frame(1 / 60, false);
  L.held.delete("KeyW");
  if (L.w.own.phase !== "midnight") throw new Error("Midnight scene did not begin, phase=" + L.w.own.phase + " z=" + L.w.hero.z.toFixed(2));
  L.w.own.skipAsked = true;
  for (let s = 0; s < 10 && L.w.own.phase !== "boss"; s++) L.frame(1 / 60, false);
  // IMPORTANT: draw=true advances midnightMoves bossTime past 1.7s so bossTitled clears and "The Marionette" title renders!
  for (let s = 0; s < 115; s++) L.frame(1 / 60, s % 10 === 0 || s > 105);
  const boss = L.w.foes.find(f => f.who === "marionette");
  if (!boss) throw new Error("Marionette boss missing after skip!");
`;

/** All 9 clip definitions. */
const CLIPS = [
  // 1. MUST-SHOW PUPPETEER BOSS CUTSCENE (13.0s)
  {
    name: "act3_marionette_cutscene",
    level: "midnight",
    hud: false,
    isCombat: false,
    duration: 13.0,
    notes: "Full 12.5s Midnight cutscene: Great Clock strikes 12, crimson strings, 4m Marionette descent, THE MARIONETTE Cinzel title reveal + 0.5s fight stance.",
    extraEvents: [
      { t: 0.0, kind: "cutscene:midnight_start", detail: { audio: "scripts/arena/sound/effects/midnight.mp3" } },
      { t: 1.5, kind: "cutscene:staged", detail: { note: "banisher placed facing Great Clock" } },
      { t: 7.6, kind: "cutscene:twelfth_stroke", detail: { note: "great clock opens, crimson flash" } },
      { t: 8.9, kind: "cutscene:marionette_rises", detail: { note: "puppet hauled down in three pulls" } },
      { t: 11.3, kind: "cutscene:marionette_lands", detail: { note: "feet hit clock dial, flash" } },
      { t: 11.66, kind: "cutscene:title_reveal", detail: { text: "THE MARIONETTE", font: "Cinzel 700" } },
      { t: 12.5, kind: "cutscene:midnight_ends", detail: { note: "transitions into fight stance" } },
    ],
    async setup(page) {
      await page.evaluate(`(() => {
        const L = window.levels;
        const bp = L.w.level.beats.find(b => b.id === "b-midnight")?.part ?? (L.w.level.parts.length - 1);
        L.begin(bp);
        L.auto(false);
        L.held.add("KeyW");
        for (let s = 0; s < 400 && L.w.own.phase !== "midnight"; s++) {
          L.frame(1 / 60, false);
        }
        L.held.delete("KeyW");
        if (L.w.own.phase !== "midnight") throw new Error("Midnight scene failed to start, phase=" + L.w.own.phase + " z=" + L.w.hero.z.toFixed(2));
        // Reset cleanly to exact t=0.00 so timestamps align with MIDNIGHT constants.
        L.w.own.sceneT = 0;
        L.w.own.struck = 0;
        L.w.own.stagedHero = false;
        L.w.own.summoned = false;
        L.frame(0, true);
      })()`);
    },
    perFrame: `
      window.levels.held.clear();
    `,
  },

  // 2. HUD-ON PROOF SHOT #2: Marionette armored hits -> shootdodge-while-firing -> Astral Rail-Lance weak-point stagger (6.5s)
  {
    name: "act3_marionette_hud_fight",
    level: "midnight",
    hud: true,
    isCombat: true,
    duration: 6.5,
    notes: "HUD-ON proof shot: THE MARIONETTE bar + HP + Bullet Time + ammo + 6 spell cards + candles. Continuous Meteor Shower Nightlight gunfire sparking armor -> slow-mo shootdodge-while-firing under red sweep -> Astral Rail-Lance weak-point crits into stagger slump.",
    async setup(page) {
      await page.evaluate(`(() => {
        ${SKIP_MIDNIGHT_TO_BOSS}
        const h = L.w.hero;
        L.grantUpgrade("nightlight");
        L.grantUpgrade("telescope");
        window.__equip("nightlight", 36);
        Object.assign(h, {
          x: -0.6, y: 0, z: -6.2, was: { x: -0.6, y: 0, z: -6.2 },
          health: 86, lucidity: 3, shots: 36, reloading: 0, diveBar: 1,
          diving: null, dodging: null, dodgeWait: 0,
        });
        Object.assign(boss, {
          x: 0.4, y: 0, z: 2.2, heading: Math.PI, health: 1980, mood: "chase", attack: null, at: 0, t: 0,
        });
        boss.own.phase = 0;
        boss.own.crawls = false;
        boss.own.wait = 99;
        boss.own.sore = 0;
        window.__aimAt(boss.x, boss.y + 1.85, boss.z, 1.65);
        L.watch(null);
        for (let s = 0; s < 20; s++) L.frame(1 / 60, false);
        for (let s = 0; s < 15; s++) L.frame(1 / 60, true);
        Object.assign(h, {
          x: -0.6, y: 0, z: -6.2, was: { x: -0.6, y: 0, z: -6.2 },
          health: 86, lucidity: 3, shots: 36, reloading: 0, diveBar: 1,
          diving: null, dodging: null, dodgeWait: 0,
        });
        Object.assign(boss, { x: 0.4, y: 0, z: 2.2, heading: Math.PI, health: 1980, mood: "chase", attack: null, at: 0, t: 0 });
        window.__equip("nightlight", 36);
        window.__snapHud();
        const bossEl = document.querySelector('[data-part="boss"]');
        if (bossEl) bossEl.removeAttribute("data-titled");
      })()`);
    },
    perFrame: `
      const L = window.levels;
      const h = L.w.hero;
      const boss = L.w.foes.find(f => f.who === "marionette");
      L.held.clear();
      // ALWAYS HOLD Mouse0 continuously throughout combat & shootdodge!
      L.held.add("Mouse0");
      h.reloading = 0;
      if (boss) {
        // Keep boss alive & centered near reasonable distance
        if (boss.health < 450) boss.health = 1200;
        // Phase A (0.0-1.65s): Upgraded Meteor Shower Nightlight blazing into armored torso!
        if (t < 1.65) {
          boss.own.wait = 99;
          window.__aimAt(boss.x, boss.y + 1.85, boss.z, 1.65);
          if (h.shots < 8) h.shots = 36;
          L.held.add("KeyD");
        }
        // Phase B (1.65-3.6s): Boss sweeps, hero executes REAL slow-mo shootdodge dive WHILE continuously firing Meteor Shower Nightlight!
        else if (t < 3.6) {
          if (i === Math.round(1.65 * 60)) {
            boss.attack = "sweep";
            boss.at = 0.0;
            boss.mood = "chase";
            boss.own.wait = 0;
            window.__pushEv("boss:sweep_start", { attack: "sweep" });
          }
          window.__aimAt(boss.x, boss.y + 2.1, boss.z, 1.55);
          L.held.add("KeyA");
          if (h.shots < 8) h.shots = 36;
          if (i === Math.round(1.75 * 60)) {
            h.diveBar = 1.0;
            h.dodgeWait = 0;
            window.__triggerDive();
            window.__pushEv("hero:dodge", { weapon: "nightlight" });
          }
        }
        // Phase C (3.6-6.5s): Upgraded Astral Rail-Lance (telescope) weak-point snipes into violent stagger slump!
        else {
          if (i === Math.round(3.6 * 60)) {
            window.__equip("telescope", 1);
            window.__pushEv("weapon:rail_lance", {});
          }
          // Keep Rail-Lance loaded for relentless piercing beams!
          if (h.shots < 1) h.shots = 1;
          const headY = boss.mood === "stagger" ? boss.y + 1.55 : boss.y + 3.12;
          window.__aimAt(boss.x, headY, boss.z, 1.6);
          if (i === Math.round(4.35 * 60)) {
            boss.mood = "stagger";
            boss.attack = null;
            boss.t = 0;
            boss.own.dazed = 3.2;
            boss.own.down = "slump";
            boss.health = Math.max(920, boss.health - 320);
            L.w.events.push({ kind: "own", what: "boss-slump", x: boss.x, y: 1.8, z: boss.z });
            L.w.events.push({ kind: "hit", weak: true, x: boss.x, y: 3.1, z: boss.z, damage: 180 });
          }
          L.held.add(t < 5.0 ? "KeyD" : "KeyA");
        }
      }
    `,
  },

  // 3. ACT 3 STOKER IMPACT: Tearing open the furnace doors -> tender slam -> blazing roar (5.0s)
  {
    name: "act3_stoker_impact",
    level: "train",
    hud: false,
    isCombat: false,
    duration: 5.0,
    notes: "The Stoker meet scene 9.35s->14.35s with upgraded train visuals: iron hands rip open the furnace doors at 9.5s, colossal silhouette looms in flames, slams tender car at 12.32s, roars with open belly.",
    extraEvents: [
      { t: 0.15, kind: "cutscene:stoker_bursts", detail: { meetT: 9.5, note: "tears open furnace doors" } },
      { t: 1.0, kind: "cutscene:stoker_looms", detail: { meetT: 10.35 } },
      { t: 2.97, kind: "cutscene:stoker_lands", detail: { meetT: 12.32, note: "tender slams on springs" } },
      { t: 4.5, kind: "cutscene:stoker_faces", detail: { meetT: 13.85 } },
      { t: 4.95, kind: "cutscene:stoker_roars", detail: { meetT: 14.3 } },
    ],
    async setup(page) {
      await page.evaluate(`(() => {
        const L = window.levels;
        L.auto(false);
        L.meet(true);
        for (let i = 0; !L.w.meet && i < 600; i++) L.frame(1 / 60, false);
        if (!L.w.meet) throw new Error("Stoker meet scene did not start!");
        for (let i = 0; L.w.meet && L.w.meet.t < 9.35; i++) L.frame(1 / 60, i % 10 === 0);
        L.frame(0, true);
      })()`);
    },
    perFrame: `
      window.levels.held.clear();
    `,
  },

  // 4. ACT 5 MARIONETTE PHASE 2/3 SPIDER: Continuous Kaleidoscope Mirror + Twin Lamplighters shootdodge (5.0s)
  {
    name: "act5_marionette_p2_spider",
    level: "midnight",
    hud: false,
    isCombat: true,
    duration: 5.0,
    notes: "Marionette Phase 2/3 Spider (4 spools snapped, cross collapsed on back) doing wild flail whirl ribbons while Banisher continuously fires upgraded Kaleidoscope Mirror & Twin Lamplighters, shootdodging mid-air!",
    async setup(page) {
      await page.evaluate(`(() => {
        ${SKIP_MIDNIGHT_TO_BOSS}
        for (const k of Object.keys(boss.own.pieces)) {
          boss.own.pieces[k].health = 0;
        }
        boss.own.phase = 2;
        boss.own.crawls = true;
        boss.own.down = "slump";
        boss.own.dazed = null;
        boss.own.wait = 99;
        boss.health = Math.round(2200 * 0.35);
        boss.mood = "chase";
        boss.attack = null;
        boss.at = 0.0;
        boss.t = 0;
        Object.assign(boss, { x: 0, y: 0, z: 2.8, was: { x: 0, y: 0, z: 2.8 }, heading: Math.PI });
        Object.assign(L.w.hero, {
          x: -2.4, y: 0, z: -4.8, was: { x: -2.4, y: 0, z: -4.8 },
          health: 78, lucidity: 2, diveBar: 0.0, diving: null, dodging: null, dodgeWait: 0,
        });
        L.grantUpgrade("mirror");
        L.grantUpgrade("lamplighter");
        window.__equip("lamplighter", 12);
        window.__aimAt(boss.x, boss.y + 1.1, boss.z, 1.45);
        L.watch({ eye: [-5.6, 2.25, -7.8], at: [-0.4, 1.25, 1.6], fov: 49 });
        for (let s = 0; s < 10; s++) L.frame(1 / 60, false);
        window.__snapHud();
      })()`);
    },
    perFrame: `
      const L = window.levels;
      const boss = L.w.foes.find(f => f.who === "marionette");
      const h = L.w.hero;
      const a = -0.58 + t * 0.22;
      const r = 9.0;
      L.watch({
        eye: [Math.sin(a) * r, 2.15 + Math.sin(t * 0.9) * 0.18, 0.8 - Math.cos(a) * r],
        at: [(boss ? boss.x : 0) * 0.65 + h.x * 0.35, 1.15, (boss ? boss.z : 2.2) * 0.65 + h.z * 0.35],
        fov: 49,
      });
      L.held.clear();
      L.held.add("Mouse0");
      h.health = 78;
      h.reloading = 0;
      if (boss) {
        if (boss.health < 250) boss.health = 700;
        boss.own.crawls = true;
        window.__aimAt(boss.x, boss.y + 1.1, boss.z, 1.4);
        // 0.0-2.6s: Twin Lamplighters blazing continuously + REAL shootdodge dive at 1.15s (non-slowMo so spider whirls fast!)
        if (t < 2.6) {
          if (h.shots < 3) h.shots = 12;
          L.held.add("KeyD");
          if (i === Math.round(0.65 * 60)) {
            boss.attack = "flail";
            boss.at = 0.0;
            boss.mood = "chase";
            boss.own.wait = 0;
            window.__pushEv("boss:spider_flail", {});
          }
          if (i === Math.round(1.15 * 60)) {
            h.diveBar = 0.0; // crisp full-speed airborne shootdodge while spider flails!
            h.dodgeWait = 0;
            window.__triggerDive();
          }
        }
        // 2.6-5.0s: Upgraded Kaleidoscope Mirror jewel prism ricochets continuously!
        else {
          if (i === Math.round(2.6 * 60)) {
            window.__equip("mirror", 5);
            window.__pushEv("weapon:kaleidoscope_mirror", {});
          }
          if (h.shots < 2) h.shots = 5;
          L.held.add("KeyA");
          if (i === Math.round(3.85 * 60)) {
            boss.attack = null;
            boss.mood = "chase";
            boss.own.wait = 99;
            window.__pushEv("boss:spider_crawl", {});
          }
        }
      }
    `,
  },

  // 5. ACT 5 HUD-ON PROOF SHOT #3: Silent Scream — Final Cadenza (20 HP sliver + continuous Meteor Shower dive!) (5.5s)
  {
    name: "act5_scream_p2_cadenza_hud",
    level: "opera",
    hud: true,
    isCombat: true,
    duration: 5.5,
    notes: "HUD-ON Proof Shot #3: Silent Scream — Final Cadenza (Second Form under stage, cracked 1st seal, glowing harp wings, chord ribbons/gliss) while Banisher at 20 HP sliver continuously fires upgraded Meteor Shower Nightlight through desperation Bullet Time shootdodge!",
    async setup(page) {
      await page.evaluate(`(async () => {
        const L = window.levels;
        const { bring } = await import("/src/levels/play.ts");
        const bp = L.w.level.beats.find(b => b.id === "silent-scream")?.part ?? (L.w.level.parts.length - 1);
        L.begin(bp);
        L.auto(false);
        const w1 = L.w.beats["wings"]; if (w1) { w1.begun = L.w.time; w1.done = L.w.time; }
        L.w.flags.add("wings");
        let boss = L.w.foes.find(f => f.who === "scream");
        if (!boss) {
          const b = L.w.beats["silent-scream"];
          if (b) { b.begun = L.w.time; b.done = null; b.queue = []; }
          boss = bring(L.w, { who: "scream", x: 0, y: 0, z: 350, heading: Math.PI }, "silent-scream");
        }
        for (let s = 0; s < 5; s++) L.frame(1 / 60, false);
        boss = L.w.foes.find(f => f.who === "scream") ?? boss;
        if (!boss) throw new Error("Silent Scream did not spawn!");
        if (L.w.movers.pit) {
          L.w.movers.pit.now.y = -5;
          L.w.movers.pit.was.y = -5;
        }
        Object.assign(boss.own, {
          form: 1, between: false, shows: 0, phase: 1, last: null, sore: 0,
          dazed: null, wait: 99, pieces: {}, heard: {}, calls: true, flare: null,
          cross: { x: 0, y: -5, z: 345, heading: Math.PI },
        });
        boss.health = 1640;
        boss.mood = "chase";
        boss.attack = null;
        boss.at = 0;
        boss.t = 0;
        Object.assign(boss, { x: 0, y: -5, z: 349.5, was: { x: 0, y: -5, z: 349.5 }, home: { x: 0, y: -5, z: 345 }, heading: Math.PI, beat: "last-cadenza" });
        L.w.flags.add("wings");
        L.w.flags.add("boss-stage-1-broken");
        L.w.flags.add("pit");
        const b1 = L.w.beats["wings"]; if (b1) b1.done = L.w.time;
        const b2 = L.w.beats["silent-scream"]; if (b2) { b2.begun = L.w.time; b2.done = L.w.time; }
        const b3 = L.w.beats["curtain-drop"]; if (b3) { b3.begun = L.w.time; b3.done = L.w.time; }
        const b4 = L.w.beats["last-cadenza"]; if (b4) { b4.begun = L.w.time; b4.done = null; }
        L.w.own.finale.curtain = 99;
        L.w.own.finale.sinks = 99;
        const h = L.w.hero;
        Object.assign(h, {
          x: -2.0, y: -5, z: 339.2, was: { x: -2.0, y: -5, z: 339.2 },
          health: 20, lucidity: 2, diveBar: 1, reloading: 0, shots: 36,
          diving: null, dodging: null, dodgeWait: 0,
        });
        L.grantUpgrade("nightlight");
        window.__equip("nightlight", 36);
        L.watch(null);
        window.__aimAt(boss.x, boss.y + 2.8, boss.z, 1.65);
        for (let s = 0; s < 15; s++) L.frame(1 / 60, false);
        h.health = 20;
        boss.health = 1640;
        window.__equip("nightlight", 36);
        window.__snapHud();
      })()`);
    },
    perFrame: `
      const L = window.levels;
      const boss = L.w.foes.find(f => f.who === "scream");
      const h = L.w.hero;
      L.held.clear();
      L.held.add("Mouse0"); // NON-STOP firing across the entire clip & dives!
      h.health = 20;
      h.reloading = 0;
      if (h.shots < 8) h.shots = 36;
      if (boss) {
        if (boss.health < 500) boss.health = 1200;
        if (i === Math.round(0.05 * 60)) {
          boss.attack = "gliss";
          boss.at = 0;
          boss.mood = "chase";
          boss.own.wait = 0;
          window.__pushEv("boss:scream_gliss", {});
        }
        if (i === Math.round(2.65 * 60)) {
          boss.attack = "slash";
          boss.at = 0;
          boss.mood = "chase";
          window.__pushEv("boss:scream_slash", {});
        }
        window.__aimAt(boss.x, boss.y + 2.8, boss.z, 1.65);
        L.held.add(t < 2.4 ? "KeyD" : "KeyA");
        if (i === Math.round(1.0 * 60)) {
          h.diveBar = 1.0;
          h.dodgeWait = 0;
          window.__triggerDive();
          window.__pushEv("hero:desperation_dive", { weapon: "nightlight" });
        }
        if (i === Math.round(4.15 * 60)) {
          h.diveBar = 0.0;
          h.dodgeWait = 0;
          window.__triggerDive();
          window.__pushEv("hero:desperation_dodge", { weapon: "nightlight" });
        }
      }
    `,
  },

  // 6. ACT 5 LEVIATHAN: Form 2 Beached Leviathan vs Clockwork Supernova (toy) + Astral Rail-Lance (5.0s)
  {
    name: "act5_leviathan_p2_beached",
    level: "bridge",
    hud: false,
    isCombat: true,
    duration: 5.0,
    notes: "The Leviathan Form 2 (Beached Leviathan, 17m glowing serpent in drained stone dock) pounded continuously by upgraded Clockwork Supernova 3D domes/gears & Astral Rail-Lance!",
    async setup(page) {
      await page.evaluate(`(async () => {
        const L = window.levels;
        const { bring } = await import("/src/levels/play.ts");
        const { turned } = await import("/src/levels/foes/leviathan-beached.ts");
        const bp = L.w.level.beats.find(b => b.id === "leviathan")?.part ?? (L.w.level.parts.length - 1);
        L.begin(bp);
        L.auto(false);
        let boss = L.w.foes.find(f => f.who === "leviathan");
        if (!boss) {
          const def = L.w.level.beats.find(b => b.id === "leviathan");
          const spec = def?.comes?.[0];
          const b = L.w.beats["leviathan"];
          if (b) { b.begun = L.w.time; b.done = null; b.queue = []; }
          boss = bring(L.w, spec ?? { who: "leviathan", x: 95.2, y: -1, z: 110.5 }, "leviathan");
        }
        const b1 = L.w.beats["leviathan"]; if (b1) b1.done = L.w.time;
        const b2 = L.w.beats["span-collapse"]; if (b2) { b2.begun = L.w.time; b2.done = L.w.time; }
        const b3 = L.w.beats["leviathan-beached"]; if (b3) { b3.begun = L.w.time; b3.done = null; }
        L.w.flags.add("boss-stage-1-broken");
        L.w.flags.add("lock-shut");
        L.w.off.delete("lock-gate");
        for (let k = 0; k < (L.w.level.gifts?.length ?? 0); k++) L.w.taken.add(k);
        const dockY = -2.6;
        Object.assign(boss, {
          x: 90.5, y: dockY, z: 149.2, was: { x: 90.5, y: dockY, z: 149.2 },
          home: { x: 90.5, y: dockY, z: 153.6 }, heading: Math.PI, beat: "leviathan-beached",
          health: 1500, mood: "chase", attack: null, at: 0, t: 0,
        });
        boss.own.form = 1;
        boss.own.between = false;
        boss.own.shows = 0;
        boss.own.phase = 1;
        boss.own.pours = null;
        boss.own.shown = true;
        boss.own.wait = 99;
        boss.own.basin = { x0: 78, x1: 102, z0: 133.8, z1: 155.8, y: dockY };
        const way = [];
        for (let k = 0; k < 140; k++) {
          const s = k * 0.25;
          way.push({ x: 90.5 + Math.sin(s * 0.42) * 5.2, y: dockY, z: 149.2 + Math.cos(s * 0.12) * s * 0.45 });
        }
        boss.own.way = way;
        boss.own.come = 18;
        const h = L.w.hero;
        Object.assign(h, {
          x: 88.2, y: -2.1, z: 139.2, was: { x: 88.2, y: -2.1, z: 139.2 },
          health: 80, lucidity: 2, diveBar: 0.0, diving: null, dodging: null, dodgeWait: 0,
        });
        L.grantUpgrade("toy");
        L.grantUpgrade("telescope");
        window.__equip("toy", 4);
        window.__aimAt(boss.x, boss.y + 1.8, boss.z - 0.5, 1.5);
        turned(boss);
        L.watch({ eye: [81.6, 1.8, 136.4], at: [90.8, -0.5, 146.5], fov: 52 });
        for (let s = 0; s < 12; s++) L.frame(1 / 60, false);
        window.__snapHud();
      })()`);
    },
    perFrame: `
      const L = window.levels;
      const boss = L.w.foes.find(f => f.who === "leviathan");
      const h = L.w.hero;
      L.held.clear();
      L.held.add("Mouse0"); // CONTINUOUS Clockwork Supernova & Rail-Lance barrage!
      h.health = 80;
      h.reloading = 0;
      const eyeX = 81.2 + Math.sin(t * 0.45) * 3.0;
      L.watch({
        eye: [eyeX, 2.2 + Math.sin(t * 0.6) * 0.3, 136.6 + t * 0.6],
        at: [boss ? boss.x * 0.72 + h.x * 0.28 : 90.0, -0.35, boss ? boss.z - 1.5 : 147.0],
        fov: 52,
      });
      if (boss) {
        if (boss.health < 400) boss.health = 1200;
        window.__aimAt(boss.x, boss.y + 1.85, boss.z - 0.5, 1.55);
        if (i === Math.round(0.1 * 60)) {
          boss.attack = "thrash";
          boss.at = 0;
          boss.mood = "chase";
          boss.own.wait = 0;
          window.__pushEv("boss:leviathan_thrash", {});
        }
        if (i === Math.round(2.7 * 60)) {
          boss.attack = "flood";
          boss.at = 0;
          boss.mood = "chase";
          boss.own.calm = 99;
          window.__pushEv("boss:leviathan_flood", {});
        }
        if (t < 3.35) {
          if (h.shots < 2) h.shots = 4;
          L.held.add("KeyD");
        } else {
          if (i === Math.round(3.35 * 60)) {
            window.__equip("telescope", 1);
            window.__pushEv("weapon:rail_lance", {});
          }
          if (h.shots < 1) h.shots = 1;
          L.held.add("KeyA");
        }
      }
    `,
  },

  // 7. ACT 5 CISTERN + CRIMSON BLOOD MOON: Continuous Meteor Shower Nightlight + shootdodge! (4.5s)
  {
    name: "act5_cistern_bloodmoon",
    level: "rooftops",
    hud: false,
    isCombat: true,
    duration: 4.5,
    notes: "The Cistern (5.2m living water tower) silhouetted under the huge crimson eclipse moon blasting twin water jets while Banisher strafes, shootdodges mid-air, and pelts it with upgraded Meteor Shower Nightlight!",
    async setup(page) {
      await page.evaluate(`(async () => {
        const L = window.levels;
        const { bring } = await import("/src/levels/play.ts");
        const bp = L.w.level.beats.find(b => b.id === "cistern")?.part ?? (L.w.level.parts.length - 1);
        L.begin(bp);
        L.auto(false);
        let boss = L.w.foes.find(f => f.who === "cistern");
        if (!boss) {
          const b = L.w.beats["cistern"];
          if (b) { b.begun = L.w.time; b.done = null; b.queue = []; }
          boss = bring(L.w, { who: "cistern", x: 13.7, y: 4.4, z: 177.0, heading: Math.PI }, "cistern");
        }
        L.w.off.add("plank-4");
        Object.assign(boss, { x: 13.7, y: 4.4, z: 177.0, was: { x: 13.7, y: 4.4, z: 177.0 }, heading: Math.PI, health: 1450, mood: "chase", attack: null, at: 0, t: 0 });
        boss.own.phase = 1;
        boss.own.wait = 99;
        const h = L.w.hero;
        Object.assign(h, {
          x: 11.4, y: 4.4, z: 168.4, was: { x: 11.4, y: 4.4, z: 168.4 },
          health: 80, lucidity: 2, diveBar: 0.0, diving: null, dodging: null, dodgeWait: 0,
        });
        L.grantUpgrade("nightlight");
        window.__equip("nightlight", 36);
        window.__aimAt(boss.x, boss.y + 3.0, boss.z, 1.6);
        // Slightly elevated framing so BOTH the firing/diving Banisher AND the Cistern + crimson eclipse moon read heroically!
        L.watch({ eye: [16.8, 6.4, 164.8], at: [13.0, 7.6, 176.2], fov: 56 });
        for (let s = 0; s < 15; s++) L.frame(1 / 60, false);
        window.__snapHud();
      })()`);
    },
    perFrame: `
      const L = window.levels;
      const boss = L.w.foes.find(f => f.who === "cistern");
      const h = L.w.hero;
      L.held.clear();
      L.held.add("Mouse0"); // CONTINUOUS blazing Meteor Shower Nightlight!
      h.health = 80;
      h.reloading = 0;
      if (h.shots < 8) h.shots = 36;
      L.watch({
        eye: [16.8 - t * 0.5, 6.4 + Math.sin(t * 0.7) * 0.14, 164.8 + t * 0.2],
        at: [13.0, 7.6, 176.2],
        fov: 56,
      });
      if (boss) {
        if (boss.health < 400) boss.health = 1200;
        window.__aimAt(boss.x, boss.y + 3.0, boss.z, 1.6);
        if (i === Math.round(0.05 * 60)) {
          boss.attack = "jets";
          boss.at = 0.2;
          boss.mood = "chase";
          boss.own.wait = 0;
          window.__pushEv("boss:cistern_jets", {});
        }
        L.held.add(t < 2.15 ? "KeyD" : "KeyA");
        if (i === Math.round(1.35 * 60)) {
          h.diveBar = 0.0; // crisp full-speed airborne shootdodge firing Meteor Shower!
          h.dodgeWait = 0;
          window.__triggerDive();
        }
      }
    `,
  },

  // 8. ACT 5 THE TOLL ON CLOCK DIAL: Twelve ember rings + continuous Kaleidoscope Mirror + shootdodge! (4.5s)
  {
    name: "act5_toll_clockdial",
    level: "stairwell",
    hud: false,
    isCombat: true,
    duration: 4.5,
    notes: "The Toll (4.2m brass bell boss) on the updated glowing glass clock dial unleashing Twelve radiating ember lines while Banisher circles, shootdodges, and blasts upgraded Kaleidoscope Mirror & Eclipse Barrels!",
    async setup(page) {
      await page.evaluate(`(async () => {
        const L = window.levels;
        const { bring } = await import("/src/levels/play.ts");
        const bp = L.w.level.beats.find(b => b.id === "toll")?.part ?? (L.w.level.parts.length - 1);
        L.begin(bp);
        L.auto(false);
        const hb = L.w.beats["hands"]; if (hb) { hb.begun = L.w.time; hb.done = L.w.time; }
        let boss = L.w.foes.find(f => f.who === "bell");
        if (!boss) {
          const tb = L.w.beats["toll"];
          if (tb) { tb.begun = L.w.time; tb.done = null; tb.queue = []; }
          boss = bring(L.w, { who: "bell", x: 0, y: -22, z: 0, heading: 0 }, "toll");
        }
        const dialY = -22;
        Object.assign(boss, { x: 0, y: dialY, z: 0, was: { x: 0, y: dialY, z: 0 }, heading: 0, health: 1150, mood: "chase", attack: null, at: 0, t: 0 });
        boss.own.phase = 2;
        boss.own.must = "twelve";
        boss.own.wait = 99;
        boss.own.home = { x: 0, y: dialY, z: 0 };
        const h = L.w.hero;
        Object.assign(h, {
          x: 2.8, y: dialY, z: 6.8, was: { x: 2.8, y: dialY, z: 6.8 },
          health: 80, lucidity: 2, diveBar: 0.0, diving: null, dodging: null, dodgeWait: 0,
        });
        L.grantUpgrade("mirror");
        L.grantUpgrade("crescent");
        window.__equip("mirror", 5);
        window.__aimAt(boss.x, dialY + 2.1, boss.z, 1.55);
        L.watch({ eye: [8.4, dialY + 5.2, 10.6], at: [0.5, dialY + 1.8, 1.0], fov: 51 });
        for (let s = 0; s < 15; s++) L.frame(1 / 60, false);
        boss.attack = "twelve";
        boss.at = 0.0;
        boss.mood = "chase";
        boss.own.wait = 0;
        for (let s = 0; s < 55; s++) L.frame(1 / 60, false);
        window.__snapHud();
      })()`);
    },
    perFrame: `
      const L = window.levels;
      const boss = L.w.foes.find(f => f.who === "bell");
      const h = L.w.hero;
      const dialY = -22;
      L.held.clear();
      L.held.add("Mouse0"); // NON-STOP Kaleidoscope Mirror / Eclipse Barrels!
      h.health = 80;
      h.reloading = 0;
      const ang = 0.62 + t * 0.24;
      L.watch({
        eye: [Math.sin(ang) * 12.6, dialY + 5.1 + Math.sin(t * 0.8) * 0.35, Math.cos(ang) * 12.6],
        at: [boss ? boss.x * 0.72 + h.x * 0.28 : 0, dialY + 1.75, boss ? boss.z * 0.72 + h.z * 0.28 : 0],
        fov: 51,
      });
      if (boss) {
        if (boss.health < 350) boss.health = 950;
        window.__aimAt(boss.x, dialY + 2.1, boss.z, 1.55);
        if (i === Math.round(0.05 * 60)) window.__pushEv("boss:toll_twelve", {});
        L.held.add("KeyD");
        if (t < 2.95) {
          if (h.shots < 2) h.shots = 5;
          if (i === Math.round(1.1 * 60)) {
            h.diveBar = 0.0; // full-speed dive firing Kaleidoscope Mirror (>=4 shots over 1.5s dive!)
            h.dodgeWait = 0;
            window.__triggerDive();
          }
        } else {
          if (i === Math.round(2.95 * 60)) {
            window.__equip("crescent", 4);
            window.__pushEv("weapon:eclipse_barrels", {});
          }
          if (h.shots < 2) h.shots = 4;
        }
      }
    `,
  },

  // 9. ACT 5 SHUTTERED FINALE: What Slept Under + continuous Astral Rail-Lance + Guardian Angel + Clockwork Supernova (5.5s)
  {
    name: "act5_shuttered_p2_climax",
    level: "shuttered",
    hud: false,
    isCombat: true,
    duration: 5.5,
    notes: "Massively upgraded Level 9 finale in the flooded sub-cistern: What Slept Under vs continuous Astral Rail-Lance + Guardian Angel + Clockwork Supernova 3D dome explosions into posture-break stagger!",
    async setup(page) {
      await page.evaluate(`(async () => {
        const L = window.levels;
        const { bring } = await import("/src/levels/play.ts");
        const bp = L.w.level.beats.find(b => b.id === "kept-bed")?.part ?? (L.w.level.parts.length - 1);
        L.begin(bp);
        L.auto(false);
        let boss = L.w.foes.find(f => f.who === "sleeper");
        if (!boss) {
          const b0 = L.w.beats["kept-bed"];
          if (b0) { b0.begun = L.w.time; b0.done = null; b0.queue = []; }
          boss = bring(L.w, { who: "sleeper", x: 0, y: 0, z: 40.5, heading: Math.PI }, "kept-bed");
        }
        const b1 = L.w.beats["kept-bed"]; if (b1) b1.done = L.w.time;
        const b2 = L.w.beats["grate-collapse"]; if (b2) { b2.begun = L.w.time; b2.done = L.w.time; }
        const b3 = L.w.beats["what-slept-under"]; if (b3) { b3.begun = L.w.time; b3.done = null; }
        L.w.flags.add("boss-stage-1-broken");
        L.w.off.delete("cistern-door");
        const cisY = -10;
        const under = L.w.level.beats.find(b => b.id === "what-slept-under")?.turns ?? { x: 0, y: cisY, z: 78, heading: Math.PI };
        Object.assign(boss, {
          x: under.x, y: under.y, z: under.z - 2.0, was: { x: under.x, y: under.y, z: under.z - 2.0 },
          home: { x: under.x, y: under.y, z: under.z }, heading: Math.PI, beat: "what-slept-under",
          health: 1500, mood: "chase", attack: null, at: 0, t: 0,
        });
        Object.assign(boss.own, {
          form: 1, between: false, shows: 0, phase: 1, last: null, sore: 0, dazed: null, wait: 99,
          pieces: {}, goal: null, caught: false, due: null,
        });
        const h = L.w.hero;
        Object.assign(h, {
          x: -1.8, y: under.y, z: under.z - 9.2, was: { x: -1.8, y: under.y, z: under.z - 9.2 },
          health: 88, lucidity: 3, diveBar: 0.0, reloading: 0,
          diving: null, dodging: null, dodgeWait: 0,
        });
        L.grantUpgrade("telescope");
        L.grantUpgrade("toy");
        L.grantUpgrade("angel");
        window.__equip("telescope", 1);
        window.__aimAt(boss.x, boss.y + 1.65, boss.z, 1.5);
        L.watch({ eye: [-5.6, under.y + 2.4, under.z - 12.0], at: [0, under.y + 1.5, under.z - 3.5], fov: 50 });
        for (let s = 0; s < 15; s++) L.frame(1 / 60, false);
        window.__snapHud();
      })()`);
    },
    perFrame: `
      const L = window.levels;
      const boss = L.w.foes.find(f => f.who === "sleeper");
      const h = L.w.hero;
      L.held.clear();
      L.held.add("Mouse0"); // NON-STOP Rail-Lance & Clockwork Supernova barrage!
      h.health = 88;
      h.reloading = 0;
      if (boss) {
        if (boss.health < 350) boss.health = 1100;
        const y0 = boss.y;
        L.watch({
          eye: [-5.4 + t * 0.65, y0 + 2.55 - t * 0.08, boss.z - 9.8 + Math.sin(t * 0.5) * 0.6],
          at: [boss.x * 0.78 + h.x * 0.22, y0 + 1.55, boss.z - 1.2],
          fov: 50,
        });
        window.__aimAt(boss.x, boss.y + 1.65, boss.z, 1.5);
        if (i === Math.round(0.05 * 60)) {
          boss.attack = "scissor";
          boss.at = 0;
          boss.mood = "chase";
          boss.own.wait = 0;
          window.__pushEv("boss:slept_scissor", {});
        }
        // Cast upgraded Guardian Angel at 1.35s!
        if (i === Math.round(1.35 * 60)) {
          h.lucidity = 3;
          L.w.events.push({ kind: "own", what: "trailer-cast-angel" });
          window.__castKey("KeyF");
          window.__pushEv("spell:guardian_angel", { upgraded: true });
        }
        // 0.0-2.85s: Continuous Astral Rail-Lance piercing beams!
        if (t < 2.85) {
          if (h.shots < 1) h.shots = 1;
          L.held.add("KeyD");
        }
        // 2.85-5.5s: Switch cleanly to upgraded Clockwork Supernova (toy) for giant 3D domes & gears explosion!
        else {
          if (i === Math.round(2.85 * 60)) {
            window.__equip("toy", 4);
            window.__pushEv("weapon:clockwork_supernova", {});
          }
          if (h.shots < 2) h.shots = 4;
          L.held.add("KeyA");
        }
        // Massive posture-break stagger at 4.05s while Clockwork Supernova keeps erupting!
        if (i === Math.round(4.05 * 60)) {
          boss.mood = "stagger";
          boss.attack = null;
          boss.t = 0;
          boss.own.dazed = 3.0;
          boss.health = Math.max(120, boss.health - 520);
          window.__pushEv("boss:posture_break", { x: boss.x, y: boss.y + 1.5, z: boss.z });
        }
      }
    `,
  },
];

function auditClipEvents(spec, events) {
  const shots = events.filter((e) => e.kind === "shot");
  const casts = events.filter((e) => e.kind === "cast" || e.kind === "spell:guardian_angel");
  const dives = [];
  let open = null;
  for (const e of events) {
    if (e.kind === "hero:dive_start") open = e.t;
    else if (e.kind === "hero:dive_end" && open !== null) {
      dives.push([open, e.t]);
      open = null;
    }
  }
  if (open !== null) dives.push([open, spec.duration]);
  const diveShots = dives.map(([t0, t1]) => ({
    window: `${t0.toFixed(2)}-${t1.toFixed(2)}s`,
    shots: shots.filter((s) => s.t >= t0 - 0.02 && s.t <= t1 + 0.02).length,
  }));
  const maxGap = (() => {
    if (!spec.isCombat || shots.length === 0) return 0;
    const pts = [0, ...shots.map((s) => s.t), spec.duration];
    let worst = 0;
    for (let k = 1; k < pts.length; k++) worst = Math.max(worst, pts[k] - pts[k - 1]);
    return Number(worst.toFixed(2));
  })();
  return {
    shotCount: shots.length,
    castCount: casts.length,
    diveCount: dives.length,
    diveShots,
    maxShotGapSec: maxGap,
  };
}

function buildSheetAndManifest() {
  const sheetPath = path.join(OUT_DIR, "bosses-sheet.jpg");
  const manifestPath = path.join(OUT_DIR, "manifest.json");
  const rows = [];
  const manifest = {
    generatedAt: new Date().toISOString(),
    resolution: `${W}x${H}`,
    fps: FPS,
    midnightAudioDuration: probeDuration(MIDNIGHT_MP3),
    clips: [],
  };

  console.log("\n=== ACTION DENSITY & FFPROBE AUDIT ===");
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
    const events = existsSync(ev) ? JSON.parse(readFileSync(ev, "utf8")) : [];
    const audit = auditClipEvents(spec, events);
    const badRes = probe.width !== W || probe.height !== H || probe.rFrameRate !== `${FPS}/1`;
    const badDive = audit.diveShots.some((d) => d.shots < 4);
    const badShots = spec.isCombat && audit.shotCount < 6;
    if (badRes || badDive || badShots) allOk = false;
    const diveStr = audit.diveShots.length
      ? `dives=[${audit.diveShots.map((d) => `${d.window}:${d.shots}sh`).join(", ")}]`
      : "dives=none";
    console.log(
      `  ${badRes || badDive || badShots ? "FAIL" : "PASS"} ${spec.name.padEnd(28)} ${probe.width}x${probe.height}@${probe.rFrameRate} ${probe.duration.toFixed(2)}s shots=${String(audit.shotCount).padStart(2)} casts=${audit.castCount} maxGap=${audit.maxShotGapSec.toFixed(2)}s ${diveStr}`,
    );
    manifest.clips.push({
      name: spec.name,
      file: `${spec.name}.mp4`,
      eventsFile: `${spec.name}.events.json`,
      level: spec.level,
      hud: spec.hud,
      targetDuration: spec.duration,
      ...probe,
      eventCount: events.length,
      audit,
      notes: spec.notes,
    });
    rows.push({ name: spec.name, mp4, duration: probe.duration, hud: spec.hud });
  }

  writeFileSync(manifestPath, JSON.stringify(manifest, null, 2));
  console.log(`\nWrote ${manifestPath} (${manifest.clips.length} clips)`);

  if (rows.length > 0) {
    const tmpDir = mkdtempSync(path.join(os.tmpdir(), "bosses-sheet-"));
    try {
      const inputs = [];
      const filterParts = [];
      const rowLabels = [];
      rows.forEach((row, r) => {
        const times =
          row.name === "act3_marionette_cutscene"
            ? [1.8, 7.62, 10.6, 12.1]
            : row.name === "act3_stoker_impact"
              ? [0.25, 1.35, 3.05, 4.75]
              : [0.1, 0.36, 0.66, 0.90].map((k) => Number((row.duration * k).toFixed(2)));
        const frameTags = [];
        times.forEach((ts, c) => {
          const idx = r * 4 + c;
          const tile = path.join(tmpDir, `t_${r}_${c}.jpg`);
          const hudTag = row.hud ? "HUD" : "CLEAN";
          const label = `${row.name} [${hudTag}] ${ts.toFixed(2)}s`.replaceAll(":", "\\:");
          const ex = spawnSync(
            "ffmpeg",
            [
              "-y", "-v", "error",
              "-ss", String(ts),
              "-i", row.mp4,
              "-frames:v", "1",
              "-vf", `scale=480:270,drawtext=text='${label}':x=8:y=h-26:fontsize=14:fontcolor=white:box=1:boxcolor=black@0.68:boxborderw=4`,
              "-q:v", "3",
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
      const ffArgs = [
        "-y", "-v", "error",
        ...inputs,
        "-filter_complex", filterParts.join(";"),
        "-map", "[out]",
        "-frames:v", "1",
        "-q:v", "3",
        sheetPath,
      ];
      const res = spawnSync("ffmpeg", ffArgs, { encoding: "utf8" });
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
  const midnightDur = probeDuration(MIDNIGHT_MP3);
  console.log(`Output: ${OUT_DIR}`);
  console.log(`midnight.mp3 duration: ${midnightDur?.toFixed(3) ?? "MISSING"} s`);

  if (!values["sheet-only"]) {
    const todo = CLIPS.filter((c) => !FILTER || FILTER.has(c.name));
    console.log(`Capturing ${todo.length} clip(s) at ${W}x${H} @ ${FPS} FPS (JPEG q=${JPEG_QUALITY}, x264 crf=${X264_CRF})...`);
    const { open, close } = await servePages();
    try {
      for (const spec of todo) {
        console.log(`\n=== ${spec.name} (${spec.level}, ${spec.hud ? "HUD-ON" : "HUD-OFF"}, ${spec.duration}s) ===`);
        let page;
        try {
          page = await openLevelPage(open, spec.level, spec.hud);
          await spec.setup(page);
          const outMp4 = path.join(OUT_DIR, `${spec.name}.mp4`);
          const evPath = path.join(OUT_DIR, `${spec.name}.events.json`);
          await captureFrames(page, outMp4, evPath, spec.duration, spec.perFrame, spec.extraEvents ?? []);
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
