#!/usr/bin/env node
import { spawn, spawnSync } from "node:child_process";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { servePages } from "../../scripts/lib/arena-page.mjs";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const OUT_DIR = path.resolve(__dirname, "../clips/combat");
mkdirSync(OUT_DIR, { recursive: true });

const WIDTH = 1920;
const HEIGHT = 1080;
const FPS = 60;
const DT = 1 / FPS;

const args = process.argv.slice(2);
const onlyArg = args.find((a) => a.startsWith("--only="));
const ONLY = onlyArg ? new Set(onlyArg.slice(7).split(",").filter(Boolean)) : null;
const SHEET_ONLY = args.includes("--sheet-only");
const PROBE = args.includes("--probe");

const CSS_HUD_OFF = `
  [data-part="cross"], [data-part="mark"], [data-part="threat"],
  [data-part="health"], [data-part="dive-bar"], [data-part="arms"],
  [data-part="hand"], [data-part="trail"], [data-part="banner"],
  [data-part="says"], [data-part="boss"], [data-part="veil"],
  [data-part="skip"], [data-part="upgrade"], [data-part="sting"] {
    visibility: hidden !important;
    opacity: 0 !important;
  }
`;

const CSS_HUD_ON = `
  [data-part="veil"], [data-part="skip"], [data-part="banner"],
  [data-part="says"], [data-part="upgrade"] {
    visibility: hidden !important;
    opacity: 0 !important;
  }
`;

function clamp(v, lo, hi) {
  return Math.max(lo, Math.min(hi, v));
}
function lerp(a, b, k) {
  return a + (b - a) * k;
}
function smooth(a, b, v) {
  const k = clamp((v - a) / Math.max(1e-6, b - a), 0, 1);
  return k * k * (3 - 2 * k);
}

function startFfmpegPipe(outPath) {
  const ff = spawn(
    "ffmpeg",
    [
      "-y",
      "-hide_banner",
      "-loglevel",
      "error",
      "-f",
      "image2pipe",
      "-vcodec",
      "mjpeg",
      "-framerate",
      String(FPS),
      "-i",
      "-",
      "-c:v",
      "libx264",
      "-preset",
      "medium",
      "-crf",
      "16",
      "-pix_fmt",
      "yuv420p",
      "-movflags",
      "+faststart",
      outPath,
    ],
    { stdio: ["pipe", "inherit", "inherit"] },
  );
  const done = new Promise((resolve, reject) => {
    ff.on("error", reject);
    ff.on("close", (code) => {
      if (code === 0) resolve();
      else reject(new Error(`ffmpeg exited with code ${code} for ${outPath}`));
    });
  });
  return { ff, done };
}

async function writeFrame(ff, buf) {
  if (!ff.stdin.write(buf)) {
    await new Promise((r) => ff.stdin.once("drain", r));
  }
}

async function openLevelPage(serve, level, part, hudOn) {
  const page = await serve.open(`scripts/levels.html?level=${encodeURIComponent(level)}&part=${part}`, { gpu: true });
  await page.send("Emulation.setDeviceMetricsOverride", {
    width: WIDTH,
    height: HEIGHT,
    deviceScaleFactor: 1,
    mobile: false,
  });
  for (let i = 0; i < 600; i++) {
    if (await page.evaluate("Boolean(window.levels && window.levels.ready)")) break;
    if (i === 599) throw new Error(`Level ${level} did not load within 60s`);
    await new Promise((r) => setTimeout(r, 100));
  }
  await page.evaluate(`(() => {
    const css = ${JSON.stringify(hudOn ? CSS_HUD_ON : CSS_HUD_OFF)};
    const style = document.createElement("style");
    style.id = "trailer-hud-style";
    style.textContent = css;
    document.head.appendChild(style);
    window.levels.begin(${part});
    window.levels.film(${WIDTH}, ${HEIGHT});
    const w = window.levels.w;
    w.skipUpgradeOffer = true;
    // Capture every native event pushed into w.events before page.ts splices it.
    window.__evLog = [];
    window.__evClock = 0;
    const origPush = w.events.push.bind(w.events);
    w.events.push = (...items) => {
      for (const ev of items) {
        try {
          const copy = { t: Number(window.__evClock.toFixed(4)), kind: ev.kind, detail: {} };
          for (const [k, v] of Object.entries(ev)) {
            if (k === "kind") continue;
            if (typeof v === "number") copy.detail[k] = Number(v.toFixed(3));
            else if (typeof v === "string" || typeof v === "boolean") copy.detail[k] = v;
            else if (Array.isArray(v)) copy.detail[k] = v.length <= 4 ? v.map((x) => (typeof x === "number" ? Number(x.toFixed(3)) : x)) : v.length;
          }
          window.__evLog.push(copy);
        } catch {}
      }
      return origPush(...items);
    };
    window.__pressKey = (code) => {
      window.dispatchEvent(new KeyboardEvent("keydown", { code, bubbles: true }));
    };
    window.__releaseKey = (code) => {
      window.dispatchEvent(new KeyboardEvent("keyup", { code, bubbles: true }));
    };
    window.__spawnBeat = null;
    window.__prepareSandbox = (beatId, removeOff = []) => {
      const w = window.levels.w;
      w.skipUpgradeOffer = true;
      for (const id of removeOff) w.off.add(id);
      for (const [id, st] of Object.entries(w.beats)) {
        if (id === beatId) {
          st.begun = 0;
          st.done = null;
          st.queue = [];
        } else {
          st.begun = null;
          st.done = 0;
          st.queue = [];
        }
      }
      const beatDef = w.level.beats.find((b) => b.id === beatId);
      if (beatDef) {
        beatDef.most = 24;
        beatDef.until = { flag: "__never_done__" };
        beatDef.first = undefined;
        beatDef.then = undefined;
      }
      w.foes.length = 0;
      w.bolts.length = 0;
      w.zones.length = 0;
      w.clusters.length = 0;
      window.__spawnBeat = beatId;
    };
    window.__spawn = (who, x, z, opts = {}) => {
      const w = window.levels.w;
      const beatId = window.__spawnBeat;
      if (!beatId) throw new Error("No sandbox beat prepared");
      const entry = { who, x, z, after: 0 };
      if (opts.y !== undefined) entry.y = opts.y;
      if (opts.heading !== undefined) entry.heading = opts.heading;
      if (opts.own !== undefined) entry.own = opts.own;
      w.beats[beatId].queue.push(entry);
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
      h.diveBar = 1; h.lucidity = 3;
      h.reloading = 0; h.cool = 0; h.drawing = 0;
      h.snared = 0; h.tangled = 0; h.bound = 0; h.draped = 0; h.shaken = 0; h.blurred = 0; h.pinned = null;
      h.steady = { x, y, z, yaw };
      window.levels.look(yaw, pitch);
      window.levels.watch(null);
    };
    window.__setGun = (name, upgrade = false) => {
      const w = window.levels.w;
      if (upgrade) window.levels.grantUpgrade(name);
      w.hero.weapon = name;
      w.hero.drawing = 0;
      w.hero.cool = 0;
      w.hero.reloading = 0;
      const maxShots = w.hero.rounds[name] ?? (name === "lamplighter" && upgrade ? 12 : name === "nightlight" && upgrade ? 36 : name === "crescent" && upgrade ? 4 : 6);
      w.hero.shots = maxShots;
    };
    window.__setFoesMood = (mood, minT = 0) => {
      for (const f of window.levels.w.foes) {
        if (f.mood === "rise") {
          f.mood = mood;
          f.t = minT;
        }
      }
    };
    window.__buffFoes = (minHp) => {
      for (const f of window.levels.w.foes) {
        if (f.health < minHp) f.health = minHp;
        if (f.top < minHp) f.top = minHp;
      }
    };
    window.__aimAt = (target, eyeOffsetY = null) => {
      const h = window.levels.w.hero;
      if (!target) return;
      const aimEyeY = h.y + (eyeOffsetY !== null ? eyeOffsetY : h.diving ? 0.92 : 1.5);
      const ty = Math.atan2(target.x - h.x, target.z - h.z);
      const tp = Math.atan2(-((target.y + 1.1) - aimEyeY), Math.hypot(target.x - h.x, target.z - h.z));
      window.levels.look(ty, tp);
    };
    window.__settle = (steps = 4) => {
      for (let i = 0; i < steps; i++) window.levels.frame(${DT}, true);
    };
    window.__resetLog = () => {
      window.__evLog.length = 0;
      window.__evClock = 0;
    };
    window.__stepAndRead = (dt, draw = true) => {
      window.__evClock += dt;
      window.levels.frame(dt, draw);
      const w = window.levels.w;
      const h = w.hero;
      return {
        hero: {
          x: h.x, y: h.y, z: h.z, yaw: h.yaw, pitch: h.pitch,
          health: h.health, shots: h.shots, reloading: h.reloading,
          diving: h.diving ? { t: h.diving.t, phase: h.diving.phase, slowMo: Boolean(h.diving.slowMo), y: h.diving.y } : null,
          diveBar: h.diveBar, lucidity: h.lucidity, weapon: h.weapon,
          leap: h.leap ? { t: h.leap.t, lasts: h.leap.lasts } : null,
          casting: h.casting ? h.casting.spell : null,
        },
        spells: {
          sight: w.sight ? w.sight.t : null,
          angel: w.angel ? w.angel.t : null,
          collapse: w.collapse ? w.collapse.t : null,
          embrace: w.embrace ? w.embrace.t : null,
          blanket: w.blanket ? w.blanket.t : null,
          stand: w.stand ? w.stand.t : null,
        },
        foes: w.foes.map((f) => ({ id: f.id, who: f.who, x: f.x, y: f.y, z: f.z, hp: f.health, mood: f.mood, t: f.t })),
      };
    };
  })()`);
  await page.evaluate(`window.__settle(6)`);
  const veilHidden = await page.evaluate(`document.querySelector('[data-part="veil"]').hidden`);
  if (!veilHidden) {
    throw new Error(`Veil remained visible on ${level} part ${part}`);
  }
  return page;
}

async function captureClip(serve, spec) {
  const outPath = path.join(OUT_DIR, `${spec.name}.mp4`);
  const evPath = path.join(OUT_DIR, `${spec.name}.events.json`);
  const totalFrames = Math.round(spec.duration * FPS);
  console.log(`\n[CLIP] ${spec.name} | level=${spec.level} p${spec.part} | ${spec.duration}s (${totalFrames}f) | hud=${spec.hudOn ? "ON" : "OFF"}`);
  const tStart = Date.now();
  const page = await openLevelPage(serve, spec.level, spec.part, spec.hudOn);
  const { ff, done } = startFfmpegPipe(outPath);

  const keyMoments = [];
  const logEvent = (t, kind, detail = {}) => keyMoments.push({ t: Number(t.toFixed(4)), kind, detail });

  try {
    await spec.setup(page);
    await page.evaluate(`window.__resetLog()`);
    let state = await page.evaluate(`window.__stepAndRead(0, true)`);
    let prev = state;

    for (let i = 0; i < totalFrames; i++) {
      const t = i / FPS;
      if (spec.onFrame) {
        await spec.onFrame(page, i, t, state, logEvent);
      }
      state = await page.evaluate(`window.__stepAndRead(${DT}, true)`);

      if (!prev.hero.diving && state.hero.diving) logEvent(t, "state-dive-start", { slowMo: state.hero.diving.slowMo });
      if (prev.hero.diving && !state.hero.diving) logEvent(t, "state-dive-end");
      if (prev.hero.reloading <= 0 && state.hero.reloading > 0) logEvent(t, "state-reload-start", { weapon: state.hero.weapon });
      if (prev.spells.sight === null && state.spells.sight !== null) logEvent(t, "state-sight-start");
      if (prev.spells.angel === null && state.spells.angel !== null) logEvent(t, "state-angel-start");
      if (prev.spells.angel !== null && state.spells.angel !== null && prev.spells.angel < 0.95 && state.spells.angel >= 0.95) {
        logEvent(t, "state-angel-land");
      }
      if (prev.spells.collapse === null && state.spells.collapse !== null) logEvent(t, "state-collapse-start");
      if (prev.spells.embrace === null && state.spells.embrace !== null) logEvent(t, "state-embrace-start");
      if (prev.spells.blanket === null && state.spells.blanket !== null) logEvent(t, "state-blanket-start");
      if (prev.spells.stand === null && state.spells.stand !== null) logEvent(t, "state-stand-start");
      if (!prev.hero.leap && state.hero.leap) logEvent(t, "state-leap-start");
      if (prev.hero.leap && !state.hero.leap) logEvent(t, "state-leap-end");
      prev = state;

      const shot = await page.send("Page.captureScreenshot", { format: "jpeg", quality: 92 });
      if (!shot || !shot.data) throw new Error(`Empty screenshot on ${spec.name} frame ${i}`);
      const buf = Buffer.from(shot.data, "base64");
      await writeFrame(ff, buf);

      if ((i + 1) % 120 === 0 || i === totalFrames - 1) {
        const elapsed = (Date.now() - tStart) / 1000;
        const fpsRate = (i + 1) / elapsed;
        process.stdout.write(`  frame ${i + 1}/${totalFrames} (${t.toFixed(2)}s) | ${fpsRate.toFixed(1)} fps\r`);
      }
    }
    process.stdout.write("\n");

    const nativeEvents = await page.evaluate(`window.__evLog`);
    const allEvents = [...nativeEvents, ...keyMoments].sort((a, b) => a.t - b.t);
    writeFileSync(
      evPath,
      JSON.stringify({ clip: spec.name, duration: spec.duration, fps: FPS, hudOn: spec.hudOn, level: spec.level, events: allEvents }, null, 2),
      "utf8",
    );

    ff.stdin.end();
    await done;
    const elapsed = ((Date.now() - tStart) / 1000).toFixed(1);
    const shotCount = allEvents.filter((e) => e.kind === "shot").length;
    console.log(`  DONE ${spec.name}.mp4 in ${elapsed}s | events=${allEvents.length} | shots=${shotCount}`);
    return { name: spec.name, outPath, evPath, eventCount: allEvents.length, spec };
  } finally {
    try { ff.stdin.end(); } catch {}
    await page.close();
  }
}

async function stageMidnightArena(page, heroX, heroZ, heroYaw, heroPitch = 0) {
  await page.evaluate(`(() => {
    window.__prepareSandbox("b-bell-hall", ["arena-gate"]);
    const w = window.levels.w;
    if (w.own) {
      w.own.phase = "boss";
      w.own.sceneT = 99;
      w.own.summoned = true;
      w.own.skipAsked = false;
    }
    w.flags.delete("midnight-scene");
    window.__placeHero(${heroX}, ${heroZ}, ${heroYaw}, ${heroPitch}, 0);
  })()`);
}

const CLIPS = [
  // 1. Cold open: purposeful aim-walk through Storm Bridge fog -> one heavy golden shot!
  {
    name: "act1_fog_shot",
    level: "bridge",
    part: 0,
    duration: 4.5,
    hudOn: false,
    description: "Moody teal fog on Storm Bridge; Banisher strides forward in steady aim-walk toward looming nightmares and fires one heavy golden Lamplighter shot at t=2.15s with recoil & follow-through.",
    async setup(page) {
      await page.evaluate(`(() => {
        window.__prepareSandbox("one-walks", ["barrier", "false-lamp", "false-car"]);
        window.__placeHero(0, 4.4, 0.0, 0.0, 0);
        window.__setGun("lamplighter", false);
        window.__spawn("crab", 0.35, 19.2, { heading: Math.PI });
        window.__spawn("intruder", -2.1, 22.4, { heading: Math.PI - 0.12 });
        window.__settle(3);
        window.__setFoesMood("chase", 0.1);
        window.__buffFoes(120);
        window.__settle(2);
      })()`);
    },
    async onFrame(page, i, t) {
      const push = smooth(0, 4.5, t);
      const recoil = t >= 2.15 ? Math.exp(-(t - 2.15) * 14) : 0;
      await page.evaluate(`(() => {
        const w = window.levels.w;
        const h = w.hero;
        h.health = 100;
        const live = w.foes.filter((f) => f.health > 0);
        const target = live[0];
        if (target && ${t} < 2.1) {
          target.z = Math.max(14.8, target.z);
          target.mood = "chase";
        }
        window.__aimAt(target, 1.5);
        window.levels.held.clear();
        window.levels.held.add("Mouse2");
        // Continuous purposeful forward stride through the fog before AND after the shot!
        if (${t} < 2.12 || ${t} > 2.38) window.levels.held.add("KeyW");
        if (${i} === 129) { // t = 2.15s: ONE heavy golden shot!
          window.levels.held.add("Mouse0");
        }
        const ex = h.x - 1.38 + ${push} * 0.28;
        const ey = h.y + 1.58 - ${push} * 0.10 + ${recoil} * 0.06;
        const ez = h.z - 3.35 + ${push} * 0.45 - ${recoil} * 0.12;
        window.levels.watch({ eye: [ex, ey, ez], at: [h.x + 0.18, h.y + 1.42 + ${recoil} * 0.05, h.z + 11.5], fov: 44 - ${push} * 3 });
      })()`);
    },
  },

  // 2. Grounded Souls-like HUD-ON combat skirmish with upgraded Meteor Shower Nightlight!
  {
    name: "act2_hud_skirmish",
    level: "street",
    part: 2,
    duration: 5.5,
    hudOn: true,
    description: "HUD-ON combat proof shot on painted Starry Night street with upgraded Meteor Shower Nightlight: non-stop strafe-fire -> full-speed shootdodge blasting continuously -> stand-up finisher kills!",
    async setup(page) {
      await page.evaluate(`(() => {
        const fx = (side, forth) => [0 + side * Math.cos(0.6) + forth * Math.sin(0.6), 36 - side * Math.sin(0.6) + forth * Math.cos(0.6)];
        const [sx, sz] = fx(0, 54);
        window.__prepareSandbox("dogs", ["cart"]);
        window.__placeHero(sx, sz, 0.6, 0.04, 0);
        window.__setGun("nightlight", true); // Meteor Shower!
        const [b1x, b1z] = fx(-1.4, 62.5);
        const [h1x, h1z] = fx(2.1, 61.2);
        const [b2x, b2z] = fx(0.6, 65.5);
        const [h2x, h2z] = fx(-2.4, 65.0);
        window.__spawn("blank", b1x, b1z, { heading: 0.6 + Math.PI });
        window.__spawn("hound", h1x, h1z, { heading: 0.6 + Math.PI });
        window.__spawn("blank", b2x, b2z, { heading: 0.6 + Math.PI });
        window.__spawn("hound", h2x, h2z, { heading: 0.6 + Math.PI });
        window.__settle(3);
        window.__setFoesMood("chase", 0.1);
        window.__buffFoes(140);
        window.__settle(2);
      })()`);
    },
    async onFrame(page, i, t) {
      await page.evaluate(`(() => {
        const w = window.levels.w;
        const h = w.hero;
        h.health = Math.max(h.health, 76);
        // Full-speed snappy 1.5s shootdodge (1.75..3.25s) so stand-up finisher fills 3.25..5.5s!
        if (!h.diving) h.diveBar = 0.0;
        // Keep targets alive until final finisher beat (t=3.8s) so every dive shot lands & sparks!
        if (${t} < 3.8) {
          for (const f of w.foes) if (f.health < 35) f.health = 95;
        }
        const live = w.foes.filter((f) => f.health > 0);
        const pick = live.length ? live[Math.floor(${t} * 1.15) % live.length] : null;
        window.__aimAt(pick);
        if (h.shots < 8) h.shots = 36;
        window.levels.held.clear();
        // HOLD Mouse0 ON EVERY SINGLE FRAME (strafe -> dive -> stand-up finisher)!
        window.levels.held.add("Mouse0");
        if (${t} < 1.72) {
          window.levels.held.add("KeyD");
          window.levels.held.add("Mouse2");
        } else if (${i} === 105) { // t = 1.75s: launch sideways shootdodge!
          h.diveBar = 0.0;
          window.levels.held.add("KeyA");
          window.__pressKey("Space");
        } else if (${t} < 3.4) {
          window.__releaseKey("Space");
          window.levels.held.add("KeyA");
        } else {
          window.__releaseKey("Space");
          // Hold gentle left-center drift in the open plaza instead of pushing into the right-side shutter wall.
          if (${t} < 4.35) window.levels.held.add("KeyS");
          window.levels.held.add("Mouse2");
        }
      })()`);
    },
  },

  // 3. Bullet Time Shootdodge (HUD-ON — MUST-SHOW!) with Twin Lamplighters!
  {
    name: "act2_bullet_time_hud",
    level: "midnight",
    part: 4,
    duration: 5.0,
    hudOn: true,
    description: "HUD-ON Max Payne Bullet Time shootdodge with upgraded Twin Lamplighters: sideways slow-mo dive blasting continuously every frame with cyan bar pulsing active!",
    async setup(page) {
      await stageMidnightArena(page, 1.8, -5.2, -0.04, 0.04);
      await page.evaluate(`(() => {
        window.__setGun("lamplighter", true); // Twin Lamplighters!
        window.__spawn("tin_hussar", 1.8, 1.8, { heading: Math.PI });
        window.__spawn("teeth", -0.2, 0.8, { heading: Math.PI });
        window.__spawn("tin_hussar", 4.4, 2.6, { heading: Math.PI - 0.35 });
        window.__spawn("pursuer", 0.8, 4.4, { heading: Math.PI });
        window.__settle(4);
        window.__setFoesMood("chase", 0.2);
        window.__buffFoes(220);
        window.__settle(2);
      })()`);
    },
    async onFrame(page, i, t) {
      await page.evaluate(`(() => {
        const w = window.levels.w;
        const h = w.hero;
        h.health = 100;
        // Keep foes alive throughout the slow-mo dive so alternating dual shots spark continuously!
        if (${t} < 4.1) {
          for (const f of w.foes) if (f.health < 45) f.health = 160;
        }
        const live = w.foes.filter((f) => f.health > 0);
        if (${i} === 28 && live[0]) {
          live[0].mood = "windup";
          live[0].t = 0.2;
        }
        // Smoothly cycle aim across active nightmares during the dive.
        const pick = live.length ? live[Math.floor(${t} * 1.1) % live.length] : null;
        window.__aimAt(pick, h.diving ? 0.9 : 1.5);
        // Keep dual revolvers fed so diving never runs dry (banisher does not auto-reload mid-dive!).
        if (h.shots < 6) h.shots = 12;
        window.levels.held.clear();
        // HOLD Mouse0 ON EVERY SINGLE FRAME!
        window.levels.held.add("Mouse0");
        if (${i} < 33) { // 0.00..0.55s firing approach
          window.levels.held.add("KeyD");
          window.levels.held.add("Mouse2");
        } else if (${i} === 33) { // t = 0.55s: launch slow-mo Bullet Time dive!
          h.diveBar = 1.0;
          window.levels.held.add("KeyD");
          window.levels.held.add("KeyW");
          window.__pressKey("Space");
        } else {
          window.__releaseKey("Space");
          window.levels.held.add("KeyD");
        }
      })()`);
    },
  },

  // 4. Bullet Time Shootdodge (HUD-OFF low knee-height sweeping side camera!) with Meteor Shower Nightlight!
  {
    name: "act2_bullet_time_cinematic",
    level: "midnight",
    part: 4,
    duration: 4.5,
    hudOn: false,
    description: "HUD-OFF low knee-height sweeping side camera tracking sideways slow-mo Bullet Time dive firing upgraded Meteor Shower Nightlight continuously!",
    async setup(page) {
      await stageMidnightArena(page, 1.4, -4.4, 0.05, 0.04);
      await page.evaluate(`(() => {
        window.__setGun("nightlight", true); // Meteor Shower starlight streams + 3-star meteor volleys!
        window.__spawn("tin_hussar", 2.4, 2.2, { heading: Math.PI });
        window.__spawn("tin_hussar", -0.2, 3.4, { heading: Math.PI });
        window.__spawn("teeth", 3.6, 1.0, { heading: Math.PI - 0.5 });
        window.__spawn("clacker", 1.2, 4.4, { heading: Math.PI });
        window.__settle(4);
        window.__setFoesMood("chase", 0.2);
        window.__buffFoes(200);
        window.__settle(2);
      })()`);
    },
    async onFrame(page, i, t) {
      const k = smooth(0, 4.5, t);
      await page.evaluate(`(() => {
        const w = window.levels.w;
        const h = w.hero;
        h.health = 100;
        if (${t} < 3.9) {
          for (const f of w.foes) if (f.health < 45) f.health = 150;
        }
        const live = w.foes.filter((f) => f.health > 0);
        const pick = live.length ? live[Math.floor(${t} * 1.35) % live.length] : null;
        window.__aimAt(pick, h.diving ? 0.96 : 1.5);
        if (h.shots < 10) h.shots = 36;
        window.levels.held.clear();
        // HOLD Mouse0 ON EVERY SINGLE FRAME (0.00..4.50s)!
        window.levels.held.add("Mouse0");
        if (${i} === 15) { // t = 0.25s: launch slow-mo Bullet Time dive!
          h.diveBar = 1.0;
          window.levels.held.add("KeyD");
          window.levels.held.add("KeyW");
          window.__pressKey("Space");
        } else if (${i} > 15) {
          window.__releaseKey("Space");
          window.levels.held.add("KeyD");
        }
        const cx = h.x + 3.45 - ${k} * 1.25;
        const cy = h.y + 0.78 + ${Math.sin(t * 1.0) * 0.08};
        const cz = h.z - 2.35 + ${k} * 1.2;
        window.levels.watch({ eye: [cx, cy, cz], at: [h.x - 0.25, h.y + 1.02, h.z + 1.4], fov: 50 });
      })()`);
    },
  },

  // 5. Eclipse Barrels (Upgraded Crescent) Piercing Shotgun Stagger & Execution!
  {
    name: "act2_crescent_stagger",
    level: "midnight",
    part: 4,
    duration: 4.5,
    hudOn: false,
    description: "Upgraded Eclipse Barrels (Crescent) piercing lunar blade volley: point-blank parry staggering charging Tin Hussar, execution follow-up, then turn & blast second foe!",
    async setup(page) {
      await stageMidnightArena(page, 2.2, -3.4, 0.0, 0.02);
      await page.evaluate(`(() => {
        window.__setGun("crescent", true); // Eclipse Barrels!
        window.__spawn("tin_hussar", 2.2, 1.4, { heading: Math.PI, own: { only: "charge" } });
        window.__spawn("tin_hussar", -1.2, 2.0, { heading: Math.PI - 0.35 });
        window.__spawn("teeth", 1.2, 3.6, { heading: Math.PI });
        window.__settle(4);
        window.__setFoesMood("chase", 0.2);
        window.__buffFoes(180);
        window.__settle(2);
      })()`);
    },
    async onFrame(page, i, t) {
      const k = smooth(0, 4.5, t);
      await page.evaluate(`(() => {
        const w = window.levels.w;
        const h = w.hero;
        h.health = 100;
        const foes = w.foes.filter((f) => f.health > 0);
        // Aim at first Tin Hussar for blasts 1 & 2, then snap to second foe for blasts 3 & 4!
        const target = ${t} < 2.25 ? (foes[0] ?? null) : (foes[1] ?? foes[0] ?? null);
        if (${i} === 28 && foes[0]) {
          foes[0].mood = "windup";
          foes[0].t = 0.05;
          foes[0].x = 2.2;
          foes[0].z = 1.2;
          foes[0].heading = Math.PI;
        }
        window.__aimAt(target, 1.42);
        window.levels.held.clear();
        if (${t} < 0.85) {
          window.levels.held.add("KeyW");
          window.levels.held.add("Mouse2");
        } else if (${t} < 1.70) {
          window.levels.held.add("KeyW");
          window.levels.held.add("Mouse2");
        } else if (${t} < 2.65) {
          window.levels.held.add("KeyA");
          window.levels.held.add("Mouse2");
        } else {
          window.levels.held.add("KeyW");
          window.levels.held.add("Mouse2");
        }
        // 4 punchy Eclipse Barrels blasts: 0.90s, 1.75s, 2.70s, 3.60s!
        if ([54, 105, 162, 216].includes(${i})) {
          if (h.shots <= 0) h.shots = 4;
          window.levels.held.add("Mouse0");
        }
        // Yaw-relative 3/4 tracking camera so hero, targets & huge crescent blade wave stay framed (never clipping lens!).
        const bx = Math.sin(h.yaw);
        const bz = Math.cos(h.yaw);
        const sx = Math.cos(h.yaw);
        const sz = -Math.sin(h.yaw);
        const cx = h.x - bx * 3.8 + sx * (1.65 - ${k} * 0.35);
        const cy = h.y + 1.78;
        const cz = h.z - bz * 3.8 + sz * (1.65 - ${k} * 0.35);
        const ax = target ? (h.x * 0.45 + target.x * 0.55) : h.x + bx * 2.5;
        const az = target ? (h.z * 0.45 + target.z * 0.55) : h.z + bz * 2.5;
        window.levels.watch({ eye: [cx, cy, cz], at: [ax, 1.25, az], fov: 52 });
      })()`);
    },
  },

  // 6. Reload Commitment + Razor-Thin Shootdodge Firing Continuously Under the Slash!
  {
    name: "act2_reload_dodge",
    level: "street",
    part: 2,
    duration: 4.5,
    hudOn: false,
    description: "Fire last 2 rounds -> visible manual reload while Blank & Hound charge with red telegraph -> razor-thin sideways shootdodge blasting continuously into both targets!",
    async setup(page) {
      await page.evaluate(`(() => {
        const fx = (side, forth) => [0 + side * Math.cos(0.6) + forth * Math.sin(0.6), 36 - side * Math.sin(0.6) + forth * Math.cos(0.6)];
        const [hx, hz] = fx(0, 56);
        const [bx, bz] = fx(0.3, 62.2);
        const [hdX, hdZ] = fx(2.2, 62.8);
        window.__prepareSandbox("dogs", ["cart"]);
        window.__placeHero(hx, hz, 0.6, 0.03, 0);
        window.__setGun("lamplighter", true); // Twin Lamplighters!
        window.levels.w.hero.shots = 2; // Almost empty!
        window.__spawn("blank", bx, bz, { heading: 0.6 + Math.PI });
        window.__spawn("hound", hdX, hdZ, { heading: 0.6 + Math.PI });
        window.__settle(3);
        window.__setFoesMood("chase", 0.0);
        window.__buffFoes(140);
        window.__settle(2);
      })()`);
    },
    async onFrame(page, i, t) {
      await page.evaluate(`(() => {
        const w = window.levels.w;
        const h = w.hero;
        h.health = 100;
        if (${t} < 3.6) {
          for (const f of w.foes) if (f.health < 30) f.health = 90;
        }
        const live = w.foes.filter((f) => f.health > 0);
        const pick = live.length ? live[Math.floor(${t} * 1.1) % live.length] : null;
        if (${i} === 56 && live[0]) {
          live[0].mood = "windup";
          live[0].t = 0.0;
        }
        window.__aimAt(pick, h.diving ? 0.92 : 1.42);
        window.levels.held.clear();
        if (${i} === 9 || ${i} === 23) {
          window.levels.held.add("Mouse0"); // Burn last 2 shots (0.15s, 0.38s)!
        } else if (${i} === 27) {
          window.__pressKey("KeyR"); // Visible manual reload (0.45s..1.55s)!
        } else if (${i} === 33) {
          window.__releaseKey("KeyR");
        } else if (${i} === 95) { // t = 1.58s: razor-thin sideways shootdodge!
          h.reloading = 0;
          h.shots = 12; // Reload snaps shut right as he leaps!
          h.diveBar = 0.0; // Crisp real-time 1.5s dive!
          window.levels.held.add("KeyA");
          window.__pressKey("Space");
          window.levels.held.add("Mouse0");
        } else if (${i} > 95) {
          window.__releaseKey("Space");
          window.levels.held.add("KeyA");
          // HOLD Mouse0 ON EVERY SINGLE FRAME across entire dive + finisher!
          if (h.shots < 6) h.shots = 12;
          window.levels.held.add("Mouse0");
        }
        const side = { x: Math.cos(h.yaw), z: -Math.sin(h.yaw) };
        const back = { x: Math.sin(h.yaw), z: Math.cos(h.yaw) };
        const ex = h.x - back.x * 3.1 - side.x * 1.4;
        const ey = h.y + 1.38;
        const ez = h.z - back.z * 3.1 - side.z * 1.4;
        window.levels.watch({ eye: [ex, ey, ez], at: [h.x + back.x * 2.2, h.y + 1.15, h.z + back.z * 2.2], fov: 48 });
      })()`);
    },
  },

  // 7. MUST-SHOW: Lucid Sight Giant Golden Eye in the Sky + Astral Rail-Lance Telescope!
  {
    name: "act4_lucid_eye",
    level: "midnight",
    part: 4,
    duration: 6.5,
    hudOn: false,
    description: "All-Seeing Zenith (Lucid Sight) opens the colossal golden painted eye in the starry sky above the Great Clock while Banisher fires 4 Astral Rail-Lance constellation-lightning beams!",
    async setup(page) {
      await stageMidnightArena(page, 2.2, -6.4, 0.0, -0.06);
      await page.evaluate(`(() => {
        window.levels.grantUpgrade("sight");
        window.__setGun("telescope", true); // Astral Rail-Lance!
        window.__spawn("tin_hussar", 0.0, -0.6, { heading: Math.PI });
        window.__spawn("tin_hussar", 4.4, 0.4, { heading: Math.PI });
        window.__spawn("phone", 2.0, 2.8, { heading: Math.PI });
        window.__spawn("teeth", 1.2, -1.8, { heading: Math.PI });
        window.__spawn("clacker", 3.2, 1.8, { heading: Math.PI });
        window.__settle(4);
        window.__setFoesMood("chase", 0.2);
        window.__buffFoes(260);
        window.__settle(2);
      })()`);
    },
    async onFrame(page, i, t) {
      const tiltUp = smooth(0.25, 1.2, t);
      const settleDown = smooth(4.5, 5.7, t);
      const lookY = lerp(lerp(2.8, 6.2, tiltUp), 4.2, settleDown);
      await page.evaluate(`(() => {
        const w = window.levels.w;
        const h = w.hero;
        h.health = 100;
        h.lucidity = 3;
        if (${t} < 5.8) {
          for (const f of w.foes) if (f.health < 70) f.health = 220;
        }
        window.levels.held.clear();
        const live = w.foes.filter((f) => f.health > 0);
        const pick = live.length ? live[Math.floor(${t} / 1.3) % live.length] : null;
        if (${i} === 9) { // t = 0.15s: cast Lucid Sight!
          window.levels.look(0.0, -0.08);
          window.__pressKey("KeyQ");
        } else if (${i} === 15) {
          window.__releaseKey("KeyQ");
        } else if (pick && ${t} > 1.0) {
          window.__aimAt(pick, 1.5);
          // 4 Astral Rail-Lance piercing shots: 1.35s, 2.65s, 3.95s, 5.25s!
          if ([81, 159, 237, 315].includes(${i})) {
            h.reloading = 0;
            h.cool = 0;
            h.shots = 1;
            window.levels.held.add("Mouse0");
          }
        } else {
          window.levels.look(0.0, -0.1);
        }
        const cx = 3.2 - ${smooth(0, 6.5, t)} * 2.2;
        const cy = 1.48;
        const cz = -11.4 + ${smooth(0, 6.5, t)} * 1.1;
        window.levels.watch({ eye: [cx, cy, cz], at: [2.0, ${lookY}, 13.0], fov: 62 });
      })()`);
    },
  },

  // 8. Collapse Vortex + Clockwork Supernova (3D domes & gears!) + Embrace Nova!
  {
    name: "act4_collapse_embrace",
    level: "midnight",
    part: 4,
    duration: 5.5,
    hudOn: false,
    description: "Collapse vortex pulls 6 sturdy nightmares inward, blasted by 2 Clockwork Supernova shots (3D domes + 3D gears!), finished with Embrace radiant starlight arms!",
    async setup(page) {
      await stageMidnightArena(page, 2.2, -5.8, 0.0, 0.04);
      await page.evaluate(`(() => {
        window.levels.grantUpgrade("collapse");
        window.levels.grantUpgrade("embrace");
        window.__setGun("toy", true); // Clockwork Supernova!
        window.__spawn("tin_hussar", -0.6, 0.5, { heading: Math.PI });
        window.__spawn("tin_hussar", 4.8, 0.8, { heading: Math.PI });
        window.__spawn("teeth", 0.8, -0.4, { heading: Math.PI });
        window.__spawn("teeth", 3.6, -0.2, { heading: Math.PI });
        window.__spawn("clacker", 2.1, 2.2, { heading: Math.PI });
        window.__spawn("phone", 2.8, 3.0, { heading: Math.PI });
        window.__settle(4);
        window.__setFoesMood("chase", 0.2);
        window.__buffFoes(280);
        window.__settle(2);
      })()`);
    },
    async onFrame(page, i, t) {
      const k = smooth(0, 5.5, t);
      await page.evaluate(`(() => {
        const w = window.levels.w;
        const h = w.hero;
        h.health = 100;
        h.lucidity = 3;
        // Keep foes alive past the two Toy blasts so Embrace (t=3.2s) always catches a sturdy target!
        if (${t} < 3.4) {
          for (const f of w.foes) if (f.health < 75) f.health = 200;
        }
        window.levels.held.clear();
        const center = w.collapse ? { x: w.collapse.x, z: w.collapse.z } : { x: 2.2, z: 0.4 };
        const aimY = Math.atan2(center.x - h.x, center.z - h.z);
        window.levels.look(aimY, 0.05);
        if (${i} === 9) { // t = 0.15s: cast Collapse!
          window.__pressKey("KeyV");
        } else if (${i} === 15) {
          window.__releaseKey("KeyV");
        } else if ([69, 108].includes(${i})) { // t = 1.15s, 1.80s: 2 Clockwork Supernova blasts!
          h.cool = 0;
          if (h.shots <= 0) h.shots = 4;
          window.levels.held.add("Mouse0");
        } else if (${i} === 192) { // t = 3.20s: cast Embrace!
          const live = w.foes.find((f) => f.health > 0);
          if (live) {
            window.__aimAt(live, 1.5);
          }
          h.lucidity = 3;
          window.__pressKey("KeyE");
        } else if (${i} === 198) {
          window.__releaseKey("KeyE");
        } else if (${i} > 260 && ${i} % 35 === 0) {
          const live = w.foes.find((f) => f.health > 0);
          if (live) window.__aimAt(live, 1.5);
          if (h.shots > 0) window.levels.held.add("Mouse0");
        }
        const cx = 5.4 - ${k} * 2.4;
        const cy = 2.65 - ${k} * 0.4;
        const cz = -10.0 + ${k} * 1.4;
        window.levels.watch({ eye: [cx, cy, cz], at: [2.0, 1.35, 0.5], fov: 52 });
      })()`);
    },
  },

  // 9. Weighted Blanket Aura + Continuous Kaleidoscope Sovereign (Mirror) 5-Bounce Prisms!
  {
    name: "act4_blanket_mirror",
    level: "midnight",
    part: 4,
    duration: 4.5,
    hudOn: false,
    description: "Weighted Blanket protective ward + continuous upgraded Kaleidoscope Sovereign (Mirror) firing 5-bounce jewel prism helices wildly across 5 nightmares!",
    async setup(page) {
      await stageMidnightArena(page, 2.2, -5.6, 0.0, 0.04);
      await page.evaluate(`(() => {
        window.levels.grantUpgrade("blanket");
        window.__setGun("mirror", true); // Kaleidoscope Sovereign!
        window.__spawn("tin_hussar", 0.0, 0.2, { heading: Math.PI });
        window.__spawn("tin_hussar", 4.4, 0.6, { heading: Math.PI });
        window.__spawn("teeth", 2.2, 2.2, { heading: Math.PI });
        window.__spawn("phone", 5.2, 2.8, { heading: Math.PI });
        window.__spawn("clacker", -0.8, 3.0, { heading: Math.PI });
        window.__settle(4);
        window.__setFoesMood("chase", 0.2);
        window.__buffFoes(260);
        window.__settle(2);
      })()`);
    },
    async onFrame(page, i, t) {
      const k = smooth(0, 4.5, t);
      await page.evaluate(`(() => {
        const w = window.levels.w;
        const h = w.hero;
        h.health = 100;
        h.lucidity = 3;
        if (${t} < 4.0) {
          for (const f of w.foes) if (f.health < 60) f.health = 220;
        }
        window.levels.held.clear();
        const live = w.foes.filter((f) => f.health > 0);
        const pick = live.length ? live[Math.floor(${t} * 1.4) % live.length] : null;
        window.__aimAt(pick, 1.5);
        if (${i} === 9) window.__pressKey("KeyG"); // t = 0.15s: Weighted Blanket!
        if (${i} === 15) window.__releaseKey("KeyG");
        if (${i} >= 51 && ${i} <= 258) { // 0.85s..4.30s continuous Mirror prisms!
          if (h.shots < 2) h.shots = 5;
          window.levels.held.add("Mouse0");
        }
        const cx = 5.4 - ${k} * 1.4;
        const cy = 2.15;
        const cz = -9.6 + ${k} * 1.0;
        window.levels.watch({ eye: [cx, cy, cz], at: [2.2, 1.25, 0.4], fov: 50 });
      })()`);
    },
  },

  // 10. Active Combat Rooftop Leap (shoot -> sprint-leap -> Stand Tall shockwave + shoot!)
  {
    name: "act4_aerial_leap",
    level: "rooftops",
    part: 0,
    duration: 4.0,
    hudOn: false,
    description: "Active combat leap on Loose Rooftops: blazing Meteor Shower burst on starting roof -> sprint-leap over golden-marked moonlit abyss -> Stand Tall shockwave & gunfire into waiting nightmares!",
    async setup(page) {
      await page.evaluate(`(() => {
        window.__prepareSandbox("sheet", []);
        window.levels.grantUpgrade("stand");
        window.__setGun("nightlight", true); // Meteor Shower!
        // Start on LAUNDRY clear of sheet-7 (x=-0.6, half=0.85 -> right edge 0.25)
        window.__placeHero(0.65, 8.2, -0.05, 0.0, 0);
        // 2 nightmares on starting roof flanking the leap lane (so hero never stalls on collision)
        window.__spawn("teeth", -1.45, 11.4, { y: 0, heading: Math.PI + 0.25 });
        window.__spawn("washing", 2.05, 11.0, { y: 0, heading: Math.PI - 0.3 });
        // 3 nightmares waiting on the far landing roof LINES_ROOF (y=0.4, z=16.2..30)
        window.__spawn("teeth", -1.1, 19.8, { y: 0.4, heading: Math.PI });
        window.__spawn("washing", 1.2, 20.6, { y: 0.4, heading: Math.PI });
        window.__spawn("teeth", 0.1, 22.8, { y: 0.4, heading: Math.PI });
        window.__settle(4);
        window.__setFoesMood("chase", 0.1);
        window.__buffFoes(140);
        window.__settle(2);
      })()`);
    },
    async onFrame(page, i, t) {
      await page.evaluate(`(() => {
        const w = window.levels.w;
        const h = w.hero;
        h.health = 100;
        h.lucidity = 3;
        if (h.shots < 8) h.shots = 36;
        window.levels.held.clear();
        const live = w.foes.filter((f) => f.health > 0);
        const nearStart = live.filter((f) => f.z < 14);
        const onFar = live.filter((f) => f.z >= 16);
        if (${t} < 0.62) {
          // Opening combat burst on starting roof!
          window.__aimAt(nearStart[0] ?? live[0], 1.45);
          window.levels.held.add("KeyW");
          window.levels.held.add("Mouse0");
        } else if (!h.leap && h.z < 15.0) {
          // Sprint straight onto the golden-marked ledge leap-lines (x=0, z=13)!
          const aimX = (0 - h.x) * 0.6;
          const yaw = Math.atan2(aimX, Math.max(0.5, 13.0 - h.z));
          window.levels.look(yaw, -0.04);
          window.levels.held.add("KeyW");
          window.levels.held.add("ShiftLeft");
        } else if (h.leap) {
          // Mid-air! Keep aim forward toward far-roof foes & fire!
          window.__aimAt(onFar[0] ?? live[0], 1.35);
          window.levels.held.add("Mouse0");
        } else {
          // Landed on far roof! Pop Sovereign Bastion Stand Tall shockwave + blaze away!
          if (!window.__didStand && h.y >= 0.3) {
            window.__didStand = true;
            window.__pressKey("KeyC");
          } else {
            window.__releaseKey("KeyC");
          }
          const pick = onFar.length ? onFar[Math.floor(${t} * 1.6) % onFar.length] : live[0];
          window.__aimAt(pick, 1.45);
          window.levels.held.add("KeyW");
          window.levels.held.add("Mouse0");
        }
        const cx = -5.6 + ${smooth(0, 4.0, t)} * 2.2;
        const cy = 1.65 + ${smooth(0.8, 2.0, t)} * 0.55;
        const cz = Math.max(8.5, h.z - 2.3);
        window.levels.watch({ eye: [cx, cy, cz], at: [h.x, h.y + 1.15, h.z + 1.8], fov: 56 });
      })()`);
    },
  },

  // 11. MUST-SHOW: Guardian Angel Hero Camera (shooting during descent + slam + chain lightning + finishers!)
  {
    name: "act4_guardian_angel_hero",
    level: "midnight",
    part: 4,
    duration: 5.5,
    hudOn: false,
    description: "Elevated 3/4 hero camera: Banisher casts upgraded Guardian Angel, shoots Twin Lamplighters during sky descent, blinding seraph slams down with chain lightning across 6 foes, followed by finishing gunfire!",
    async setup(page) {
      await stageMidnightArena(page, 2.2, -6.4, 0.0, 0.04);
      await page.evaluate(`(() => {
        window.levels.grantUpgrade("angel");
        window.__setGun("lamplighter", true); // Twin Lamplighters!
        window.__spawn("tin_hussar", 2.0, 0.2, { heading: Math.PI });
        window.__spawn("tin_hussar", -0.6, 1.4, { heading: Math.PI });
        window.__spawn("tin_hussar", 4.6, 1.2, { heading: Math.PI });
        window.__spawn("teeth", 0.6, -0.8, { heading: Math.PI });
        window.__spawn("teeth", 3.6, -0.6, { heading: Math.PI });
        window.__spawn("clacker", 2.2, 3.2, { heading: Math.PI });
        window.__settle(4);
        window.__setFoesMood("chase", 0.2);
        window.__buffFoes(200);
        window.__settle(2);
      })()`);
    },
    async onFrame(page, i, t) {
      const k = smooth(0, 5.5, t);
      const impact = t >= 1.15 ? Math.exp(-(t - 1.15) * 6) : 0;
      await page.evaluate(`(() => {
        const w = window.levels.w;
        const h = w.hero;
        h.health = 100;
        h.lucidity = 3;
        if (${t} < 3.6) {
          for (const f of w.foes) if (f.health < 50) f.health = 160;
        }
        window.levels.held.clear();
        const live = w.foes.filter((f) => f.health > 0);
        if (${i} === 12) { // t = 0.20s: summon Guardian Angel!
          window.levels.look(0.0, 0.06);
          window.__pressKey("KeyF");
        } else if (${i} === 18) {
          window.__releaseKey("KeyF");
        } else if (${t} >= 0.55 && ${t} <= 1.12) {
          // Keep firing Twin Lamplighters during the 0.95s sky descent!
          window.__aimAt(live[0], 1.5);
          if (h.shots < 4) h.shots = 12;
          window.levels.held.add("Mouse0");
        } else if (${t} >= 2.15 && ${t} <= 5.1) {
          // Follow-up finishing gunfire!
          const pick = live.length ? live[Math.floor(${t} * 1.4) % live.length] : null;
          window.__aimAt(pick, 1.5);
          if (h.shots < 4) h.shots = 12;
          window.levels.held.add("Mouse0");
        } else {
          window.levels.look(0.0, 0.06);
        }
        const cx = 7.4 - ${k} * 3.0;
        const cy = 2.7 + (1 - ${smooth(0.2, 1.6, t)}) * 0.45 + ${impact} * 0.35;
        const cz = -9.6 + ${k} * 1.4;
        window.levels.watch({ eye: [cx, cy, cz], at: [1.8, ${lerp(3.6, 1.9, smooth(0.4, 1.5, t))}, 0.6], fov: 58 });
      })()`);
    },
  },

  // 12. MUST-SHOW: Guardian Angel Player Camera (HUD-ON spending 3 candles + shooting during descent & aftermath!)
  {
    name: "act4_guardian_angel_player",
    level: "midnight",
    part: 4,
    duration: 5.0,
    hudOn: true,
    description: "HUD-ON over-the-shoulder player view casting upgraded Guardian Angel (3 lit candles spent), shooting Twin Lamplighters during descent, blazing golden slam + chain lightning, follow-up combat shots!",
    async setup(page) {
      await stageMidnightArena(page, 2.2, -6.2, 0.0, 0.02);
      await page.evaluate(`(() => {
        window.levels.grantUpgrade("angel");
        window.__setGun("lamplighter", true); // Twin Lamplighters!
        window.__spawn("tin_hussar", 0.8, 0.8, { heading: Math.PI });
        window.__spawn("tin_hussar", 4.0, 1.2, { heading: Math.PI });
        window.__spawn("teeth", 2.2, -0.4, { heading: Math.PI });
        window.__spawn("clacker", -0.4, 2.2, { heading: Math.PI });
        window.__spawn("phone", 4.6, 2.6, { heading: Math.PI });
        window.__settle(4);
        window.__setFoesMood("chase", 0.2);
        window.__buffFoes(200);
        window.__settle(2);
      })()`);
    },
    async onFrame(page, i, t) {
      await page.evaluate(`(() => {
        const w = window.levels.w;
        const h = w.hero;
        h.health = 100;
        if (${t} < 3.4) {
          for (const f of w.foes) if (f.health < 50) f.health = 150;
        }
        window.levels.held.clear();
        const live = w.foes.filter((f) => f.health > 0);
        if (${i} === 15) { // t = 0.25s: summon Guardian Angel!
          h.lucidity = 3;
          window.levels.look(0.0, -0.14);
          window.__pressKey("KeyF");
        } else if (${i} === 21) {
          window.__releaseKey("KeyF");
        } else if (${t} >= 0.58 && ${t} <= 1.18) {
          window.__aimAt(live[0], 1.5);
          if (h.shots < 4) h.shots = 12;
          window.levels.held.add("Mouse0");
        } else if (${t} >= 1.9 && ${t} <= 4.8) {
          const pick = live.length ? live[Math.floor(${t} * 1.3) % live.length] : null;
          window.__aimAt(pick, 1.5);
          if (h.shots < 4) h.shots = 12;
          window.levels.held.add("Mouse0");
        } else {
          const p = ${t} < 1.25 ? -0.14 : -0.04;
          window.levels.look(0.0, p);
        }
      })()`);
    },
  },
];

function probeClip(mp4Path) {
  const res = spawnSync(
    "ffprobe",
    [
      "-v", "error",
      "-select_streams", "v:0",
      "-show_entries", "stream=width,height,r_frame_rate,nb_frames,duration",
      "-show_entries", "format=size,duration",
      "-of", "json",
      mp4Path,
    ],
    { encoding: "utf8" },
  );
  if (res.status !== 0) throw new Error(`ffprobe failed on ${mp4Path}: ${res.stderr}`);
  const data = JSON.parse(res.stdout);
  const s = data.streams?.[0] ?? {};
  const f = data.format ?? {};
  return {
    width: s.width,
    height: s.height,
    r_frame_rate: s.r_frame_rate,
    nb_frames: Number(s.nb_frames ?? 0),
    duration: Number(s.duration ?? f.duration ?? 0),
    size_bytes: Number(f.size ?? 0),
  };
}

function buildContactSheets() {
  console.log(`\n[SHEET] Building combat-sheet.jpg + dive-qa-sheet.jpg with Python PIL...`);
  const script = `
import json, subprocess, tempfile
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont

out_dir = Path(r"${OUT_DIR.replace(/\\/g, "\\\\")}")
manifest = json.loads((out_dir / "manifest.json").read_text(encoding="utf-8"))
clips = manifest["clips"]

try:
    font = ImageFont.truetype("C:/Windows/Fonts/consolab.ttf", 16)
    font_sm = ImageFont.truetype("C:/Windows/Fonts/consola.ttf", 13)
except Exception:
    font = ImageFont.load_default()
    font_sm = font

# 1. Main 12-clip combat-sheet.jpg
TW, TH = 480, 270
PAD = 6
HEADER = 28
COLS = 4
ROWS = len(clips)
W = COLS * (TW + PAD) + PAD
H = ROWS * (TH + HEADER + PAD) + PAD
sheet = Image.new("RGB", (W, H), (10, 14, 28))
draw = ImageDraw.Draw(sheet)

with tempfile.TemporaryDirectory() as tmp:
    for r, clip in enumerate(clips):
        mp4 = out_dir / f"{clip['name']}.mp4"
        dur = max(0.5, clip["duration"])
        fracs = [0.12, 0.36, 0.62, 0.86]
        if clip["name"] == "act1_fog_shot":
            times = [0.6, 1.9, 2.20, 3.6]
        elif clip["name"] == "act2_hud_skirmish":
            times = [0.6, 2.0, 2.7, 4.4]
        elif clip["name"] == "act2_bullet_time_hud":
            times = [0.65, 1.25, 1.95, 3.2]
        elif clip["name"] == "act2_bullet_time_cinematic":
            times = [0.35, 0.95, 1.65, 2.7]
        elif clip["name"] == "act2_crescent_stagger":
            times = [0.95, 1.80, 2.75, 3.65]
        elif clip["name"] == "act2_reload_dodge":
            times = [0.42, 1.15, 1.85, 2.85]
        elif clip["name"] == "act4_lucid_eye":
            times = [0.9, 1.45, 2.75, 4.05]
        elif clip["name"] == "act4_collapse_embrace":
            times = [0.7, 1.25, 1.95, 3.55]
        elif clip["name"] == "act4_blanket_mirror":
            times = [0.6, 1.35, 2.35, 3.6]
        elif clip["name"] == "act4_aerial_leap":
            times = [0.35, 1.25, 1.95, 3.0]
        elif clip["name"] == "act4_guardian_angel_hero":
            times = [0.75, 1.18, 1.42, 2.7]
        elif clip["name"] == "act4_guardian_angel_player":
            times = [0.85, 1.24, 1.52, 2.6]
        else:
            times = [round(dur * f, 2) for f in fracs]

        y0 = PAD + r * (TH + HEADER + PAD)
        label = f"{clip['name']}  |  {clip['width']}x{clip['height']} @ {clip['r_frame_rate']}  |  {dur:.2f}s  |  HUD={'ON' if clip['hudOn'] else 'OFF'}  |  {clip['events']} ev"
        draw.text((PAD + 4, y0 + 5), label, fill=(255, 218, 110), font=font)

        for c, ts in enumerate(times):
            ts = min(max(0.05, ts), max(0.05, dur - 0.1))
            img_path = Path(tmp) / f"{r}_{c}.jpg"
            subprocess.run(
                ["ffmpeg", "-y", "-hide_banner", "-loglevel", "error", "-ss", f"{ts:.3f}", "-i", str(mp4), "-frames:v", "1", "-vf", f"scale={TW}:{TH}", str(img_path)],
                check=True,
            )
            im = Image.open(img_path).convert("RGB")
            x0 = PAD + c * (TW + PAD)
            sheet.paste(im, (x0, y0 + HEADER))
            draw.rectangle([x0 + 4, y0 + HEADER + 4, x0 + 68, y0 + HEADER + 22], fill=(0, 0, 0))
            draw.text((x0 + 8, y0 + HEADER + 6), f"t={ts:.2f}s", fill=(160, 235, 255), font=font_sm)

    out_sheet = out_dir / "combat-sheet.jpg"
    sheet.save(out_sheet, quality=90)
    print(f"SAVED {out_sheet} ({W}x{H})")

    # 2. Dense Dive QA Sheet (every 0.25s across each dive window!)
    dive_names = ["act2_hud_skirmish", "act2_bullet_time_hud", "act2_bullet_time_cinematic", "act2_reload_dodge"]
    dive_rows = [c for c in clips if c["name"] in dive_names]
    if dive_rows:
        DTW, DTH = 320, 180
        DCOLS = 8
        DW = DCOLS * (DTW + PAD) + PAD
        DH = len(dive_rows) * (DTH + HEADER + PAD) + PAD
        dsheet = Image.new("RGB", (DW, DH), (12, 12, 22))
        ddraw = ImageDraw.Draw(dsheet)
        for r, clip in enumerate(dive_rows):
            ev_path = out_dir / f"{clip['name']}.events.json"
            ev_data = json.loads(ev_path.read_text(encoding="utf-8"))
            evs = ev_data["events"]
            d_starts = [e["t"] for e in evs if e["kind"] == "state-dive-start"]
            d_ends = [e["t"] for e in evs if e["kind"] == "state-dive-end"]
            dt0 = d_starts[0] if d_starts else 0.5
            dt1 = d_ends[0] if d_ends else min(clip["duration"], dt0 + 1.5)
            shots_in_15 = [e["t"] for e in evs if e["kind"] == "shot" and dt0 <= e["t"] <= dt0 + 1.5]
            shots_all = [e["t"] for e in evs if e["kind"] == "shot" and dt0 <= e["t"] <= dt1]
            y0 = PAD + r * (DTH + HEADER + PAD)
            ddraw.text((PAD + 4, y0 + 5), f"{clip['name']}  |  dive={dt0:.2f}..{dt1:.2f}s  |  shots(1.5s)={len(shots_in_15)}  |  shots(full)={len(shots_all)}", fill=(130, 255, 190), font=font)
            mp4 = out_dir / f"{clip['name']}.mp4"
            for c in range(DCOLS):
                ts = min(max(0.05, dt0 + c * 0.25), max(0.05, clip["duration"] - 0.08))
                img_path = Path(tmp) / f"d_{r}_{c}.jpg"
                subprocess.run(
                    ["ffmpeg", "-y", "-hide_banner", "-loglevel", "error", "-ss", f"{ts:.3f}", "-i", str(mp4), "-frames:v", "1", "-vf", f"scale={DTW}:{DTH}", str(img_path)],
                    check=True,
                )
                im = Image.open(img_path).convert("RGB")
                x0 = PAD + c * (DTW + PAD)
                dsheet.paste(im, (x0, y0 + HEADER))
                ddraw.rectangle([x0 + 4, y0 + HEADER + 4, x0 + 66, y0 + HEADER + 20], fill=(0, 0, 0))
                ddraw.text((x0 + 7, y0 + HEADER + 5), f"{ts:.2f}s", fill=(255, 225, 120), font=font_sm)
        out_dsheet = out_dir / "dive-qa-sheet.jpg"
        dsheet.save(out_dsheet, quality=90)
        print(f"SAVED {out_dsheet} ({DW}x{DH})")
`;
  const res = spawnSync("python", ["-"], { input: script, encoding: "utf8", stdio: ["pipe", "inherit", "inherit"] });
  if (res.status !== 0) throw new Error(`Failed building contact sheets (exit ${res.status})`);
}

async function main() {
  if (PROBE) {
    const serve = await servePages();
    try {
      const page = await openLevelPage(serve, "midnight", 4, false);
      await stageMidnightArena(page, 0, -7.8, 0, 0);
      await page.evaluate(`(() => { window.__spawn("tin_hussar", 0, 1.5, { heading: Math.PI }); window.__settle(3); })()`);
      const t0 = Date.now();
      for (let i = 0; i < 30; i++) {
        await page.evaluate(`window.__stepAndRead(${DT}, true)`);
        const shot = await page.send("Page.captureScreenshot", { format: "jpeg", quality: 92 });
        if (i === 15) writeFileSync(path.join(OUT_DIR, "_probe.jpg"), Buffer.from(shot.data, "base64"));
      }
      const ms = Date.now() - t0;
      console.log(`PROBE 30 frames @ 1920x1080 took ${ms}ms (${(ms / 30).toFixed(1)} ms/frame, ${(30000 / ms).toFixed(1)} fps)`);
      await page.close();
    } finally {
      await serve.close();
    }
    return;
  }

  const results = [];
  if (!SHEET_ONLY) {
    const serve = await servePages();
    try {
      for (const spec of CLIPS) {
        if (ONLY && !ONLY.has(spec.name)) continue;
        await captureClip(serve, spec);
      }
    } finally {
      await serve.close();
    }
  }

  for (const spec of CLIPS) {
    const mp4Path = path.join(OUT_DIR, `${spec.name}.mp4`);
    const evPath = path.join(OUT_DIR, `${spec.name}.events.json`);
    if (!existsSync(mp4Path)) {
      console.log(`[WARN] Missing ${mp4Path}`);
      continue;
    }
    const info = probeClip(mp4Path);
    let evCount = 0;
    if (existsSync(evPath)) {
      try { evCount = JSON.parse(readFileSync(evPath, "utf8")).events?.length ?? 0; } catch {}
    }
    results.push({
      name: spec.name,
      file: `${spec.name}.mp4`,
      eventsFile: `${spec.name}.events.json`,
      level: spec.level,
      part: spec.part,
      hudOn: spec.hudOn,
      description: spec.description,
      ...info,
      events: evCount,
    });
  }

  const manifest = {
    generatedAt: new Date().toISOString(),
    resolution: `${WIDTH}x${HEIGHT}`,
    targetFps: FPS,
    clipCount: results.length,
    totalDuration: Number(results.reduce((s, c) => s + c.duration, 0).toFixed(2)),
    clips: results,
  };
  writeFileSync(path.join(OUT_DIR, "manifest.json"), JSON.stringify(manifest, null, 2), "utf8");
  console.log(`\n[MANIFEST] ${results.length} clips, total ${manifest.totalDuration}s`);
  for (const c of results) {
    console.log(`  - ${c.name}.mp4 | ${c.width}x${c.height} @ ${c.r_frame_rate} | ${c.duration.toFixed(2)}s (${c.nb_frames}f) | ${(c.size_bytes / 1e6).toFixed(2)} MB | ${c.events} events`);
  }

  if (results.length > 0) {
    buildContactSheets();
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
