#!/usr/bin/env node
import { spawn, spawnSync } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const TRAILER_DIR = path.resolve(__dirname, "..");
const REPO_DIR = path.resolve(TRAILER_DIR, "..");
const OUT_DIR = path.join(TRAILER_DIR, "overlays");
mkdirSync(OUT_DIR, { recursive: true });

const WIDTH = 1920;
const HEIGHT = 1080;

const chromePath = [
  process.env.CHROME_PATH,
  "C:/Program Files/Google/Chrome/Application/chrome.exe",
  "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe",
  "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
  "/usr/bin/google-chrome",
  "/usr/bin/chromium",
].filter(Boolean).find((c) => existsSync(c));

if (!chromePath) throw new Error("No Chrome or Edge found. Set CHROME_PATH.");

const font700B64 = readFileSync(path.join(REPO_DIR, "src/assets/fonts/cinzel-latin-700.woff2")).toString("base64");
const font600B64 = readFileSync(path.join(REPO_DIR, "src/assets/fonts/cinzel-latin-600.woff2")).toString("base64");

const BASE_CSS = `
  @font-face {
    font-family: "Cinzel";
    font-weight: 700;
    font-style: normal;
    src: url("data:font/woff2;base64,${font700B64}") format("woff2");
  }
  @font-face {
    font-family: "Cinzel";
    font-weight: 600;
    font-style: normal;
    src: url("data:font/woff2;base64,${font600B64}") format("woff2");
  }
  * { box-sizing: border-box; margin: 0; padding: 0; }
  html, body {
    width: ${WIDTH}px;
    height: ${HEIGHT}px;
    overflow: hidden;
    background: transparent;
    -webkit-font-smoothing: antialiased;
  }
  .stage {
    position: relative;
    width: ${WIDTH}px;
    height: ${HEIGHT}px;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
  }
`;

const OVERLAYS = [
  {
    name: "beat_precision.png",
    html: `
      <style>
        ${BASE_CSS}
        .stage {
          background:
            radial-gradient(ellipse 72% 62% at 50% 50%, rgba(12,13,30,0.86) 0%, rgba(4,5,14,0.96) 58%, rgba(2,2,7,1) 100%);
        }
        .wash {
          position: absolute;
          inset: 0;
          background:
            radial-gradient(circle at 50% 48%, rgba(255,215,94,0.08) 0%, rgba(192,26,52,0.05) 32%, transparent 62%);
        }
        .rule-top, .rule-bot {
          width: 720px;
          height: 2px;
          background: linear-gradient(to right, rgba(255,215,94,0), rgba(255,215,94,0.85) 30%, rgba(255,236,185,1) 50%, rgba(255,215,94,0.85) 70%, rgba(255,215,94,0));
          box-shadow: 0 0 18px rgba(255,215,94,0.55);
        }
        .headline {
          position: relative;
          margin: 34px 80px;
          font-family: "Cinzel", Georgia, serif;
          font-weight: 700;
          font-size: 66px;
          line-height: 1.18;
          letter-spacing: 0.14em;
          text-align: center;
          color: #ffe9d2;
          text-shadow:
            0 0 28px rgba(255,215,94,0.45),
            0 0 10px rgba(192,26,52,0.48),
            0 4px 8px #05040d,
            0 0 70px #05040d;
        }
        .ornament {
          position: relative;
          margin-top: -8px;
          width: 10px;
          height: 10px;
          background: #ffe3a3;
          transform: rotate(45deg);
          box-shadow: 0 0 14px rgba(255,215,94,0.9);
        }
      </style>
      <div class="stage">
        <div class="wash"></div>
        <div class="rule-top"></div>
        <div class="headline">EVERY BULLET<br>DEMANDS PRECISION</div>
        <div class="rule-bot"></div>
        <div class="ornament"></div>
      </div>
    `,
  },
  {
    name: "beat_magic.png",
    html: `
      <style>
        ${BASE_CSS}
        .stage {
          background:
            radial-gradient(ellipse 72% 62% at 50% 50%, rgba(9,15,34,0.86) 0%, rgba(4,5,14,0.96) 58%, rgba(2,2,7,1) 100%);
        }
        .wash {
          position: absolute;
          inset: 0;
          background:
            radial-gradient(circle at 50% 48%, rgba(102,216,255,0.10) 0%, rgba(255,215,94,0.06) 35%, transparent 62%);
        }
        .rule-top, .rule-bot {
          width: 760px;
          height: 2px;
          background: linear-gradient(to right, rgba(96,216,255,0), rgba(96,216,255,0.85) 26%, rgba(255,232,175,1) 50%, rgba(255,215,94,0.85) 74%, rgba(255,215,94,0));
          box-shadow: 0 0 18px rgba(120,210,255,0.5), 0 0 26px rgba(255,215,94,0.35);
        }
        .headline {
          position: relative;
          margin: 34px 80px;
          font-family: "Cinzel", Georgia, serif;
          font-weight: 700;
          font-size: 66px;
          line-height: 1.18;
          letter-spacing: 0.14em;
          text-align: center;
          color: #fff0d8;
          text-shadow:
            0 0 28px rgba(102,216,255,0.45),
            0 0 12px rgba(255,215,94,0.42),
            0 4px 8px #05040d,
            0 0 70px #05040d;
        }
        .ornament {
          position: relative;
          margin-top: -8px;
          width: 10px;
          height: 10px;
          background: #9ce6ff;
          transform: rotate(45deg);
          box-shadow: 0 0 16px rgba(110,220,255,0.95);
        }
      </style>
      <div class="stage">
        <div class="wash"></div>
        <div class="rule-top"></div>
        <div class="headline">BIND FORBIDDEN<br>MAGIC TO LEAD</div>
        <div class="rule-bot"></div>
        <div class="ornament"></div>
      </div>
    `,
  },
  {
    name: "title_card.png",
    html: `
      <style>
        ${BASE_CSS}
        .stage {
          justify-content: flex-start;
          padding-top: 575px;
        }
        .halo {
          position: absolute;
          left: 50%;
          top: 690px;
          width: 1380px;
          height: 360px;
          transform: translate(-50%, -50%);
          background: radial-gradient(ellipse at 50% 50%, rgba(192,26,52,0.22) 0%, rgba(255,198,86,0.12) 35%, rgba(5,4,13,0) 70%);
          pointer-events: none;
        }
        .title {
          position: relative;
          font-family: "Cinzel", Georgia, serif;
          font-weight: 700;
          font-size: 132px;
          line-height: 1.05;
          letter-spacing: 0.18em;
          padding-left: 0.18em;
          text-align: center;
          color: #fff2d6;
          text-shadow:
            0 0 38px rgba(192,26,52,0.72),
            0 0 16px rgba(255,204,92,0.55),
            0 0 6px rgba(125,15,34,0.9),
            0 5px 10px #05040d,
            0 0 75px #05040d;
        }
        .divider {
          position: relative;
          margin: 26px 0 28px;
          width: 1020px;
          height: 3px;
          background: linear-gradient(to right, rgba(192,26,52,0), #c8223d 18%, #ffd76c 50%, #c8223d 82%, rgba(192,26,52,0));
          box-shadow: 0 0 18px rgba(255,200,88,0.6), 0 0 24px rgba(192,26,52,0.65);
        }
        .divider::after {
          content: "";
          position: absolute;
          left: 50%;
          top: 50%;
          width: 12px;
          height: 12px;
          background: #fff0c7;
          transform: translate(-50%, -50%) rotate(45deg);
          box-shadow: 0 0 14px #ffd75e, 0 0 26px #c01a34;
        }
        .subtitle {
          position: relative;
          font-family: "Cinzel", Georgia, serif;
          font-weight: 600;
          font-size: 28px;
          line-height: 1.3;
          letter-spacing: 0.22em;
          padding-left: 0.22em;
          text-align: center;
          color: #f4d8aa;
          text-shadow:
            0 0 18px rgba(255,196,92,0.4),
            0 2px 6px #05040d,
            0 0 36px #05040d;
        }
      </style>
      <div class="stage">
        <div class="halo"></div>
        <div class="title">THE BANISHER</div>
        <div class="divider"></div>
        <div class="subtitle">NINE PAINTED NIGHTMARES &nbsp;&middot;&nbsp; A LUCID DREAMING ACTION GAME</div>
      </div>
    `,
  },
  {
    name: "cta_card.png",
    html: `
      <style>
        ${BASE_CSS}
        .stage {
          justify-content: flex-start;
          padding-top: 560px;
        }
        .pill {
          position: relative;
          padding: 26px 76px;
          border: 2px solid rgba(255,215,108,0.85);
          background: linear-gradient(180deg, rgba(28,16,32,0.68) 0%, rgba(10,8,22,0.82) 100%);
          box-shadow:
            0 0 36px rgba(255,204,92,0.28),
            inset 0 0 24px rgba(192,26,52,0.22),
            0 8px 34px rgba(0,0,0,0.65);
        }
        .pill::before, .pill::after {
          content: "";
          position: absolute;
          left: 10px;
          right: 10px;
          height: 1px;
          background: linear-gradient(to right, transparent, rgba(255,222,130,0.65), transparent);
        }
        .pill::before { top: 8px; }
        .pill::after { bottom: 8px; }
        .cta {
          font-family: "Cinzel", Georgia, serif;
          font-weight: 700;
          font-size: 62px;
          line-height: 1.1;
          letter-spacing: 0.16em;
          padding-left: 0.16em;
          text-align: center;
          color: #fff2d6;
          text-shadow:
            0 0 28px rgba(255,204,92,0.55),
            0 0 12px rgba(192,26,52,0.6),
            0 4px 8px #05040d,
            0 0 50px #05040d;
        }
        .secondary {
          margin-top: 40px;
          font-family: "Cinzel", Georgia, serif;
          font-weight: 600;
          font-size: 31px;
          letter-spacing: 0.22em;
          padding-left: 0.22em;
          text-align: center;
          color: #f4d8aa;
          text-shadow:
            0 0 18px rgba(255,200,90,0.38),
            0 2px 6px #05040d,
            0 0 36px #05040d;
        }
        .rule {
          margin: 22px 0 20px;
          width: 480px;
          height: 2px;
          background: linear-gradient(to right, rgba(255,215,94,0), rgba(255,215,94,0.85), rgba(255,215,94,0));
        }
        .tagline {
          font-family: "Cinzel", Georgia, serif;
          font-weight: 600;
          font-size: 21px;
          letter-spacing: 0.28em;
          padding-left: 0.28em;
          text-align: center;
          color: #d9c8ae;
          text-shadow:
            0 2px 6px #05040d,
            0 0 24px #05040d;
        }
      </style>
      <div class="stage">
        <div class="pill">
          <div class="cta">WISHLIST NOW ON STEAM</div>
        </div>
        <div class="secondary">PLAY THE NINE NIGHTS &nbsp;&middot;&nbsp; PC &amp; WEBGL</div>
        <div class="rule"></div>
        <div class="tagline">THIRD-PERSON GUNPLAY &amp; SORCERY</div>
      </div>
    `,
  },
];

const ONLY_LEVELS = process.argv.includes("--levels-only");

const LEVEL_TITLES = [
  ["01", "I", "THE NIGHT TRAIN"],
  ["02", "II", "THE ERASED STREET"],
  ["03", "III", "THE ENDLESS PHARMACY"],
  ["04", "IV", "THE LOOSE ROOFTOPS"],
  ["05", "V", "THE CLOCK TOWER"],
  ["06", "VI", "THE STORM BRIDGE"],
  ["07", "VII", "THE PUPPET CAUSEWAY"],
  ["08", "VIII", "THE HUSHED OPERA"],
  ["09", "IX", "THE SHUTTERED HOUSE"],
];

const LEVEL_OVERLAYS = [
  {
    name: "beat_worlds.png",
    html: `
      <style>
        ${BASE_CSS}
        .stage {
          background:
            radial-gradient(ellipse 74% 64% at 50% 50%, rgba(12,13,30,0.88) 0%, rgba(4,5,14,0.96) 58%, rgba(2,2,7,1) 100%);
        }
        .wash {
          position: absolute;
          inset: 0;
          background:
            radial-gradient(circle at 50% 48%, rgba(255,215,94,0.09) 0%, rgba(192,26,52,0.09) 34%, transparent 64%);
        }
        .rule-top, .rule-bot {
          width: 820px;
          height: 2px;
          background: linear-gradient(to right, rgba(192,26,52,0), #c8223d 20%, #ffd76c 50%, #c8223d 80%, rgba(192,26,52,0));
          box-shadow: 0 0 18px rgba(255,215,94,0.55), 0 0 22px rgba(192,26,52,0.45);
        }
        .headline {
          position: relative;
          margin: 34px 80px;
          font-family: "Cinzel", Georgia, serif;
          font-weight: 700;
          font-size: 68px;
          line-height: 1.18;
          letter-spacing: 0.14em;
          padding-left: 0.14em;
          text-align: center;
          color: #fff0d6;
          text-shadow:
            0 0 30px rgba(255,215,94,0.48),
            0 0 14px rgba(192,26,52,0.56),
            0 4px 8px #05040d,
            0 0 70px #05040d;
        }
        .ornament {
          position: relative;
          margin-top: -8px;
          width: 11px;
          height: 11px;
          background: #ffe3a3;
          transform: rotate(45deg);
          box-shadow: 0 0 14px rgba(255,215,94,0.9), 0 0 22px rgba(192,26,52,0.65);
        }
      </style>
      <div class="stage">
        <div class="wash"></div>
        <div class="rule-top"></div>
        <div class="headline">NINE PAINTED<br>NIGHTMARES</div>
        <div class="rule-bot"></div>
        <div class="ornament"></div>
      </div>
    `,
  },
  ...LEVEL_TITLES.map(([num, roman, title]) => ({
    name: `lvl_${num}.png`,
    html: `
      <style>
        ${BASE_CSS}
        .stage {
          align-items: flex-start;
          justify-content: flex-end;
        }
        .plate {
          position: relative;
          margin-left: 60px;
          margin-bottom: 56px;
          padding: 14px 104px 15px 24px;
          background: linear-gradient(90deg, rgba(6,9,26,0.82) 0%, rgba(6,9,26,0.56) 68%, rgba(6,9,26,0) 100%);
          border-left: 3px solid rgba(255,215,94,0.92);
        }
        .label {
          font-family: "Cinzel", Georgia, serif;
          font-weight: 700;
          font-size: 32px;
          line-height: 1.15;
          letter-spacing: 0.14em;
          white-space: nowrap;
          color: #fff3d8;
          text-shadow:
            0 2px 6px rgba(3,4,12,0.95),
            0 0 18px rgba(3,4,12,0.85),
            0 0 12px rgba(255,204,92,0.28);
        }
        .num {
          color: #ffd75e;
          text-shadow:
            0 0 16px rgba(255,215,94,0.65),
            0 2px 6px rgba(3,4,12,0.95);
        }
        .sep {
          color: rgba(255,215,94,0.75);
          padding: 0 12px;
        }
        .underline {
          margin-top: 8px;
          height: 2px;
          width: 100%;
          min-width: 340px;
          background: linear-gradient(90deg, rgba(255,215,94,0.92) 0%, rgba(200,34,61,0.58) 55%, rgba(255,215,94,0) 100%);
          box-shadow: 0 0 10px rgba(255,215,94,0.35);
        }
      </style>
      <div class="stage">
        <div class="plate">
          <div class="label"><span class="num">${roman}</span><span class="sep">&middot;</span>${title}</div>
          <div class="underline"></div>
        </div>
      </div>
    `,
  })),
];

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function main() {
  const profile = mkdtempSync(path.join(tmpdir(), "banisher-overlays-"));
  const chrome = spawn(
    chromePath,
    [
      "--headless=new",
      "--no-first-run",
      "--no-default-browser-check",
      "--disable-gpu",
      "--hide-scrollbars",
      "--remote-debugging-port=0",
      `--user-data-dir=${profile}`,
      `--window-size=${WIDTH},${HEIGHT}`,
      "about:blank",
    ],
    { stdio: "ignore" },
  );

  try {
    const portFile = path.join(profile, "DevToolsActivePort");
    for (let i = 0; i < 200 && !existsSync(portFile); i++) await sleep(50);
    await sleep(150);
    const debug = readFileSync(portFile, "utf8").split("\n")[0];
    const target = await (
      await fetch(`http://127.0.0.1:${debug}/json/new?about:blank`, { method: "PUT" })
    ).json();
    const socket = new WebSocket(target.webSocketDebuggerUrl);
    await new Promise((r) => (socket.onopen = r));

    let id = 0;
    const waiting = new Map();
    socket.onmessage = (ev) => {
      const msg = JSON.parse(ev.data);
      if (msg.id) {
        waiting.get(msg.id)?.(msg);
        waiting.delete(msg.id);
      }
    };
    const send = (method, params = {}) =>
      new Promise((resolve, reject) => {
        const reqId = ++id;
        waiting.set(reqId, (msg) => {
          if (msg.error) reject(new Error(`${method}: ${JSON.stringify(msg.error)}`));
          else resolve(msg.result);
        });
        socket.send(JSON.stringify({ id: reqId, method, params }));
      });

    await send("Page.enable");
    await send("Emulation.setDeviceMetricsOverride", {
      width: WIDTH,
      height: HEIGHT,
      deviceScaleFactor: 1,
      mobile: false,
    });
    await send("Emulation.setDefaultBackgroundColorOverride", {
      color: { r: 0, g: 0, b: 0, a: 0 },
    });

    const targets = ONLY_LEVELS ? LEVEL_OVERLAYS : [...OVERLAYS, ...LEVEL_OVERLAYS];
    for (const ov of targets) {
      const doc = `<!doctype html><html><head><meta charset="utf-8"></head><body>${ov.html}</body></html>`;
      const { frameTree } = await send("Page.getFrameTree");
      await send("Page.setDocumentContent", { frameId: frameTree.frame.id, html: doc });
      await send("Runtime.evaluate", {
        expression: "document.fonts.ready.then(() => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r))))",
        awaitPromise: true,
        returnByValue: true,
      });
      const fontStatus = await send("Runtime.evaluate", {
        expression: "[...document.fonts].map(f => f.family + ':' + f.weight + ':' + f.status)",
        returnByValue: true,
      });
      const shot = await send("Page.captureScreenshot", {
        format: "png",
        fromSurface: true,
        clip: { x: 0, y: 0, width: WIDTH, height: HEIGHT, scale: 1 },
      });
      const outPath = path.join(OUT_DIR, ov.name);
      writeFileSync(outPath, Buffer.from(shot.data, "base64"));
      console.log(`Rendered ${ov.name} (${Buffer.from(shot.data, "base64").length} bytes) fonts=${JSON.stringify(fontStatus.result.value)}`);
    }

    socket.close();
  } finally {
    chrome.kill();
    await sleep(300);
    try {
      rmSync(profile, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 });
    } catch {
      // temp dir cleanup best-effort on Windows
    }
  }

  if (!ONLY_LEVELS) {
    // Build 2x2 inspection sheet compositing transparent title/cta over real title_embers_bg frame
    const bgFrame = path.join(OUT_DIR, "_bg_preview.jpg");
    spawnSync(
      "ffmpeg",
      [
        "-y", "-hide_banner", "-loglevel", "error",
        "-ss", "5.0", "-i", path.join(TRAILER_DIR, "cinematics/title_embers_bg.mp4"),
        "-frames:v", "1", bgFrame,
      ],
      { stdio: "inherit" },
    );

    const sheetPath = path.join(OUT_DIR, "overlays-sheet.png");
    const filter = [
      "[0:v]scale=960:540[p0]",
      "[1:v]scale=960:540[p1]",
      "[4:v][2:v]overlay=0:0,scale=960:540[p2]",
      "[4:v][3:v]overlay=0:0,scale=960:540[p3]",
      "[p0][p1]hstack=inputs=2[top]",
      "[p2][p3]hstack=inputs=2[bot]",
      "[top][bot]vstack=inputs=2[out]",
    ].join(";");

    const res = spawnSync(
      "ffmpeg",
      [
        "-y", "-hide_banner", "-loglevel", "error",
        "-i", path.join(OUT_DIR, "beat_precision.png"),
        "-i", path.join(OUT_DIR, "beat_magic.png"),
        "-i", path.join(OUT_DIR, "title_card.png"),
        "-i", path.join(OUT_DIR, "cta_card.png"),
        "-i", bgFrame,
        "-filter_complex", filter,
        "-map", "[out]",
        sheetPath,
      ],
      { stdio: "inherit" },
    );
    try { rmSync(bgFrame, { force: true }); } catch {}
    if (res.status !== 0) throw new Error(`ffmpeg sheet failed with code ${res.status}`);
    console.log(`Built ${sheetPath}`);
  }

  // Build 5x2 inspection sheet for beat_worlds.png + lvl_01..lvl_09 over dark cobalt/slate preview
  const lvlSheet = path.join(OUT_DIR, "levels-overlays-sheet.png");
  const lvlInputs = ["-f", "lavfi", "-i", "color=c=#12203b:s=1920x1080:d=1"];
  for (const ov of LEVEL_OVERLAYS) {
    lvlInputs.push("-i", path.join(OUT_DIR, ov.name));
  }
  const lf = [];
  for (let i = 0; i < LEVEL_OVERLAYS.length; i++) {
    if (i === 0) {
      lf.push(`[1:v]scale=640:360[t0]`);
    } else {
      lf.push(`[0:v][${i + 1}:v]overlay=0:0,scale=640:360[t${i}]`);
    }
  }
  lf.push(`[t0][t1][t2][t3][t4]hstack=inputs=5[row0]`);
  lf.push(`[t5][t6][t7][t8][t9]hstack=inputs=5[row1]`);
  lf.push(`[row0][row1]vstack=inputs=2[out]`);
  const lr = spawnSync(
    "ffmpeg",
    ["-y", "-hide_banner", "-loglevel", "error", ...lvlInputs, "-filter_complex", lf.join(";"), "-map", "[out]", "-frames:v", "1", lvlSheet],
    { stdio: "inherit" },
  );
  if (lr.status !== 0) throw new Error(`ffmpeg levels sheet failed with code ${lr.status}`);
  console.log(`Built ${lvlSheet}`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
