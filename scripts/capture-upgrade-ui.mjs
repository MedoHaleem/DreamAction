/**
 * Captures and verifies the 3-card section-transition upgrade modal, upgraded HUD indicators,
 * retry preservation, and live upgraded dual-wield / spell combat in `scripts/levels.html`.
 *
 *   node scripts/capture-upgrade-ui.mjs [outDir]
 *
 * Needs Chrome or Edge. Writes PNG screenshots into `outDir` (default: `tmp/upgrade-ui`).
 */
import { mkdirSync, writeFileSync } from "node:fs";
import path from "node:path";
import { servePages } from "./lib/arena-page.mjs";

const outDir = path.resolve(process.argv[2] ?? "tmp/upgrade-ui");
mkdirSync(outDir, { recursive: true });

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

const saveScreenshot = async (page, fileName) => {
  const { data } = await page.send("Page.captureScreenshot", { format: "png" });
  const filePath = path.join(outDir, fileName);
  writeFileSync(filePath, Buffer.from(data, "base64"));
  return filePath;
};

const { open, close } = await servePages();
let page;
try {
  page = await open("scripts/levels.html?level=train&part=0");
  await page.send("Emulation.setDeviceMetricsOverride", {
    width: 1440,
    height: 860,
    deviceScaleFactor: 1,
    mobile: false,
  });

  for (let i = 0; !(await page.evaluate("Boolean(window.levels && window.levels.ready)")); i++) {
    if (i === 900) throw new Error("levels.html did not become ready within 90s");
    await sleep(100);
  }

  // Start part 0 cleanly and render a few frames so the 3D train level is live behind the modal.
  await page.evaluate(`(() => {
    window.levels.begin(0);
    for (let i = 0; i < 12; i++) window.levels.frame(1 / 60);
  })()`);
  await sleep(120);

  // 1. Trigger 3-card upgrade modal (simulating entering section 2).
  const modalState = await page.evaluate(`(async () => {
    window.levels.w.part = 1;
    const offered = window.levels.offerUpgrades();
    window.levels.frame(1 / 60);
    await new Promise((r) => setTimeout(r, 520));
    const modal = document.querySelector('[data-part="upgrade"]');
    const veil = document.querySelector('[data-part="veil"]');
    const cards = [...document.querySelectorAll('.upgrade-card')];
    const imgs = cards.map((c) => {
      const img = c.querySelector('img');
      return {
        id: c.dataset.upgradeId,
        kind: c.dataset.kind,
        src: img?.getAttribute('src'),
        complete: Boolean(img?.complete),
        w: img?.naturalWidth ?? 0,
        h: img?.naturalHeight ?? 0,
        title: c.querySelector('.upgrade-title')?.textContent?.trim(),
      };
    });
    return {
      offered,
      modalHidden: modal?.hidden ?? true,
      veilHidden: veil?.hidden ?? false,
      cardCount: cards.length,
      imgs,
      pendingCount: window.levels.w.pendingChoices?.length ?? 0,
    };
  })()`);

  if (modalState.modalHidden) throw new Error("Upgrade modal did not open");
  if (!modalState.veilHidden) throw new Error("Pause veil opened while upgrade modal was active");
  if (modalState.cardCount !== 3) throw new Error(`Expected 3 upgrade cards, got ${modalState.cardCount}`);
  const uniqueIds = new Set(modalState.imgs.map((x) => x.id));
  if (uniqueIds.size !== 3) throw new Error(`Upgrade cards were not distinct: ${JSON.stringify(modalState.imgs)}`);
  for (const img of modalState.imgs) {
    if (!img.complete || img.w <= 0) throw new Error(`Broken upgrade card artwork: ${JSON.stringify(img)}`);
  }

  const shotModal = await saveScreenshot(page, "upgrade-modal.png");

  // 2. Select card 1 via Digit1 key press and verify selection + dismissal + zero pause veil.
  const pickedState = await page.evaluate(`(async () => {
    const firstId = document.querySelector('.upgrade-card')?.dataset.upgradeId;
    window.dispatchEvent(new KeyboardEvent('keydown', { code: 'Digit1', key: '1', bubbles: true }));
    await new Promise((r) => setTimeout(r, 520));
    window.levels.frame(1 / 60);
    return {
      firstId,
      owned: [...window.levels.w.upgrades],
      pending: window.levels.w.pendingChoices,
      modalHidden: document.querySelector('[data-part="upgrade"]')?.hidden ?? false,
      veilHidden: document.querySelector('[data-part="veil"]')?.hidden ?? false,
    };
  })()`);

  if (!pickedState.owned.includes(pickedState.firstId)) {
    throw new Error(`Digit1 did not grant ${pickedState.firstId}: ${JSON.stringify(pickedState)}`);
  }
  if (pickedState.pending !== null) throw new Error("pendingChoices did not clear after picking");
  if (!pickedState.modalHidden) throw new Error("Upgrade modal did not hide after picking");
  if (!pickedState.veilHidden) throw new Error("Pause veil opened after picking upgrade");

  // 3. Grant weapon & ability upgrades and verify upgraded HUD (including the 36 bulbs of the Nightlight).
  const hudNightlight = await page.evaluate(`(async () => {
    for (const id of ['lamplighter', 'nightlight', 'sight', 'angel', 'stand']) {
      window.levels.grantUpgrade(id);
    }
    window.levels.weapon('nightlight');
    // Let draw + celebratory burst settle cleanly so the 3D scene and HUD are crystal clear.
    for (let i = 0; i < 42; i++) window.levels.frame(1 / 60);
    await new Promise((r) => setTimeout(r, 180));
    const shotsEl = document.querySelector('[data-part="shots"]');
    const shotsRect = shotsEl.getBoundingClientRect();
    return {
      weapon: window.levels.w.hero.weapon,
      rounds: Number(shotsEl.dataset.most),
      shotsUpgraded: shotsEl.hasAttribute('data-upgraded'),
      shotsOverflowRight: shotsRect.right > window.innerWidth,
      upgradedWeapons: [...document.querySelectorAll('[data-weapon][data-upgraded]')].map((el) => el.dataset.weapon),
      upgradedCards: [...document.querySelectorAll('[data-card][data-upgraded]')].map((el) => el.dataset.card),
    };
  })()`);

  if (hudNightlight.rounds !== 36) throw new Error(`Expected 36 Nightlight bulbs, got ${hudNightlight.rounds}`);
  if (hudNightlight.shotsOverflowRight) throw new Error("36-bulb Nightlight HUD overflowed viewport");
  if (!hudNightlight.upgradedWeapons.includes("lamplighter") || !hudNightlight.upgradedWeapons.includes("nightlight")) {
    throw new Error(`Missing upgraded weapon HUD badges: ${JSON.stringify(hudNightlight.upgradedWeapons)}`);
  }
  if (!hudNightlight.upgradedCards.includes("sight") || !hudNightlight.upgradedCards.includes("angel")) {
    throw new Error(`Missing upgraded ability HUD badges: ${JSON.stringify(hudNightlight.upgradedCards)}`);
  }

  const shotHud = await saveScreenshot(page, "upgrade-hud-nightlight.png");

  // 4. Switch to upgraded Dual-Wield Lamplighter, finish draw, fire alternating right+left hands, capture live shot!
  const dualState = await page.evaluate(`(async () => {
    const h = window.levels.w.hero;
    // Clear any close foes behind the camera so the Banisher's dual-wield stance is unobstructed.
    window.levels.w.foes = window.levels.w.foes.filter((f) => Math.hypot(f.x - h.x, f.z - h.z) > 6);
    window.levels.weapon('lamplighter');
    // Finish weapon switch draw timer (~0.35s) before pulling trigger.
    for (let i = 0; i < 28; i++) window.levels.frame(1 / 60);
    // Frame the Banisher from a dramatic 3/4 side-front angle showing both Twin Lamplighters firing!
    const [sin, cos] = [Math.sin(h.yaw), Math.cos(h.yaw)];
    window.levels.watch({
      eye: [h.x + sin * 2.1 + cos * 1.55, h.y + 1.58, h.z + cos * 2.1 - sin * 1.55],
      at: [h.x + sin * 0.45, h.y + 1.25, h.z + cos * 0.45],
      fov: 52,
    });
    const shotsEl = document.querySelector('[data-part="shots"]');
    const rounds = Number(shotsEl.dataset.most);
    window.levels.held.add('Mouse0');
    // Fire right then left hand (interval 0.13s -> ~11 frames catches right + left alternating!).
    for (let i = 0; i < 11; i++) window.levels.frame(1 / 60);
    window.levels.held.delete('Mouse0');
    window.levels.frame(1 / 60);
    await new Promise((r) => setTimeout(r, 180));
    return {
      weapon: window.levels.w.hero.weapon,
      rounds,
      roundsLeft: window.levels.w.hero.shots,
      hand: window.levels.w.hero.hand,
    };
  })()`);

  if (dualState.rounds !== 12) throw new Error(`Expected 12 Lamplighter cartridges, got ${dualState.rounds}`);
  if (dualState.roundsLeft >= 12) throw new Error(`Expected Dual Lamplighters to fire, roundsLeft=${dualState.roundsLeft}`);
  const shotDual = await saveScreenshot(page, "upgrade-dual-wield-live.png");

  // 5. Return to live follow camera, cast Upgraded Lucid Sight (9s duration, bigger golden sky-eye) and capture!
  const sightState = await page.evaluate(`(async () => {
    window.levels.watch(null);
    window.levels.w.hero.lucidity = 3;
    window.dispatchEvent(new KeyboardEvent('keydown', { code: 'KeyQ', key: 'q', bubbles: true }));
    for (let i = 0; i < 45; i++) window.levels.frame(1 / 60);
    await new Promise((r) => setTimeout(r, 160));
    return {
      active: Boolean(window.levels.w.sight),
      t: window.levels.w.sight?.t ?? 0,
      cardOn: document.querySelector('[data-card="sight"]')?.hasAttribute('data-on') ?? false,
    };
  })()`);

  if (!sightState.active) throw new Error("Upgraded Lucid Sight did not activate");
  const shotSight = await saveScreenshot(page, "upgrade-sight-live.png");

  // 6. Verify retry preservation vs full restart clearing upgrades.
  const retryCheck = await page.evaluate(`(() => {
    const beforeRetry = [...window.levels.w.upgrades].sort();
    window.levels.w.over = true;
    window.levels.w.won = null;
    window.levels.begin(); // retry current part
    const afterRetry = [...window.levels.w.upgrades].sort();
    window.levels.begin(0); // restart from part 0
    const afterRestart = [...window.levels.w.upgrades].sort();
    return { beforeRetry, afterRetry, afterRestart };
  })()`);

  if (JSON.stringify(retryCheck.beforeRetry) !== JSON.stringify(retryCheck.afterRetry)) {
    throw new Error(`Retry did not preserve upgrades: ${JSON.stringify(retryCheck)}`);
  }
  if (retryCheck.afterRestart.length !== 0) {
    throw new Error(`Restart from part 0 did not clear upgrades: ${JSON.stringify(retryCheck)}`);
  }

  // 7. Verify REAL automatic section transition (part 0 -> part 1) opens the 3-card upgrade modal!
  const autoSectionCheck = await page.evaluate(`(() => {
    const w = window.levels.w;
    for (const beat of w.level.beats) {
      if (beat.part === 0) {
        w.beats[beat.id].begun = 0;
        w.beats[beat.id].done = 0;
        w.beats[beat.id].queue = [];
      }
    }
    // Place hero past section II start on the path and step one frame.
    const nextAt = w.level.parts[1].at;
    w.hero.z = nextAt + 2;
    w.s = nextAt + 2;
    w.most = nextAt + 2;
    window.levels.frame(1 / 60);
    return {
      part: w.part,
      pendingCount: w.pendingChoices?.length ?? 0,
      modalHidden: document.querySelector('[data-part="upgrade"]')?.hidden ?? true,
      veilHidden: document.querySelector('[data-part="veil"]')?.hidden ?? false,
      heading: document.querySelector('[data-upgrade="heading"]')?.textContent?.trim(),
    };
  })()`);

  if (autoSectionCheck.part !== 1 || autoSectionCheck.pendingCount !== 3 || autoSectionCheck.modalHidden || !autoSectionCheck.veilHidden) {
    throw new Error(`Automatic section transition did not open 3-card upgrade modal cleanly: ${JSON.stringify(autoSectionCheck)}`);
  }

  console.log(JSON.stringify({
    ok: true,
    shots: { shotModal, shotHud, shotDual, shotSight },
    modalState,
    pickedState,
    hudNightlight,
    dualState,
    sightState,
    retryCheck,
    autoSectionCheck,
  }, null, 2));
} finally {
  await page?.close();
  await close();
}
