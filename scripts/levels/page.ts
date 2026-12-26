import { DIVE_BAR, divePaceOf, divePostureHeight, lookOf, type Orders, TUNE, type V3 } from "../../src/arena/fight";
import { paceOf, type Spell, SPELLS, UPGRADED_SPELLS } from "../../src/arena/spells";
import { rollUpgradeChoices, type UpgradeId, UPGRADES } from "../../src/arena/upgrades";
import { WEAPON_NAMES, type WeaponName, weaponStats } from "../../src/arena/weapons";
import { barOf, isBetween } from "../../src/levels/bars";
import { FOES } from "../../src/levels/foes";
import { castRay, type Wall } from "../../src/levels/ground";
import { isAloft, isMoving } from "../../src/levels/hits";
import { LEVELS } from "../../src/levels/index";
import { createPilot, type Pilot, SKILLS, steer } from "../../src/levels/pilot";
import { doingOf } from "../../src/levels/meet";
import { advance, chooseUpgrade, createWorld, grantUpgrade, RULES } from "../../src/levels/play";
import { type Trial, trialOf } from "../../src/levels/trial";
import { type Bolt, chance, type Foe, type FoeName, type Happening, headingTo, type LevelName, STAND, STEP, type World, type Zone } from "../../src/levels/world";
import { hex, PaintMesh, type Rgb } from "../../src/ui/campaign/town/mesh";
import { type CameraShot, ease, turnTo } from "../../src/ui/campaign/town/motion";
import { createPace } from "../../src/ui/campaign/town/pace";
import { createView } from "../../src/ui/campaign/town/view";
import { createBoxes } from "../arena/boxes";
import { createHerd, type Herd } from "../arena/creatures/herd";
import type { Moment } from "../arena/creatures/rig";
import { createGunman, type WeaponAct } from "../arena/gunman";
import { createAmmo } from "../arena/hud/ammo";
import { createCandles } from "../arena/hud/candles";
import { openGallery } from "../arena/hud/glass";
import { createShotEffects } from "../arena/shots";
import { createSounds } from "../arena/sound";
import { createAngel } from "../arena/spells/angel";
import { createBlanket } from "../arena/spells/blanket";
import { createCollapse } from "../arena/spells/collapse";
import { createEmbrace } from "../arena/spells/embrace";
import { createSight } from "../arena/spells/sight";
import type { SpellView } from "../arena/spells/spell";
import { createStand } from "../arena/spells/stand";
import { createGiftCandles } from "./candle";
import { CREATURES, EFFECTS, SOUNDS_STEPS } from "./creatures";
import { greybox } from "./greybox";
import { MEETS } from "./meets";
import { type Met, playMeet } from "./meets/meet";
import { bakeField, mixMood, raise, type Raised, readyMood, setField, setMood, setSky, takeMood } from "./mood";
import { tunesOf } from "./music";
import { PLACES } from "./places";
import { createThing, type Kit, lerpPose, quickOf, type Scene, type Shown, type Stage } from "./things";

/** One level as a page: `scripts/levels.html?level=train&part=0` opens it. It draws what `src/levels` decides. */

const LOOK = 0.0023;
const CAMERA = { side: 0.62, up: 1.62, boom: 3.1, sprintBoom: 3.35, closer: 1.75, fov: 60, sprintFov: 66, aimed: 42, scope: 20, most: 1.05, least: -0.85, off: 0.22, back: 1.7 } as const;
/** Keys that count for as long as they are down. */
const WALKS: ReadonlySet<string> = new Set(["KeyW", "KeyA", "KeyS", "KeyD", "ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", "ShiftLeft", "ShiftRight"]);
/** With a wall at his back the arm has no room: under so many metres the eye rises and looks over his hat, through a wider lens. */
const TIGHT = { arm: 1.6, least: 0.4, rise: 0.62, wider: 12 } as const;
/** Those that leap high and come down on him, and how the camera makes room for them: metres back and down, and degrees wider. */
const HANGS_OVER: ReadonlySet<string> = new Set(["marionette", "bell", "chair"]);
const OVERHEAD = { back: 2.6, down: 0.5, wider: 12 } as const;
/** How fast the camera turns by itself to what he should not miss, and how long after the mouse was moved. */
const GLANCE = { ease: 0.28, after: 0.6 } as const;
/** Metres that the eye keeps from walls beside it. */
const CLEAR = 0.34;
const MAX_PIXELS = 2_600_000;
const LEAST_LINES = 420;
const [EMBER, AMBER, GOLD, DUST] = [hex("#ff4a22"), hex("#ffb02e"), hex("#ffd75e"), hex("#aab2cc")];
const mix = (a: number, b: number, k: number): number => a + (b - a) * k;

interface Bit {
  at: [number, number, number];
  v: [number, number, number];
  size: number;
  spin: number;
  t: number;
  lasts: number;
  color: Rgb;
  weight: number;
  floor: number;
}
interface Acting {
  /** How far a boss's fight has gone, and which of its pieces are gone: its body may show it. */
  phase?: number;
  broken?: readonly string[];
  act: string;
  t: number;
  since: number;
  before?: { act: string; t: number };
  speed: { ahead: number; left: number };
}
interface Gone {
  who: FoeName;
  id: number;
  x: number;
  y: number;
  z: number;
  heading: number;
  way: number;
  t: number;
  speed: Acting["speed"];
  before?: { act: string; t: number } | undefined;
  phase?: number | undefined;
  broken?: readonly string[] | undefined;
}

export interface Opening {
  /** One of the levels, or a bare floor with nightmares of one kind, for trying them out. */
  level: LevelName | Trial;
  part: number;
  /** The bare rules in place of the picture. */
  grey?: boolean;
}

export async function openLevel(root: HTMLElement, { level: name, part: firstPart, grey = false }: Opening): Promise<void> {
  const level = typeof name === "string" ? LEVELS[name] : trialOf(name);
  const find = <T extends HTMLElement>(part: string): T => root.querySelector<T>(`[data-part="${part}"]`)!;
  const [made, { place: painted }, scene_] = await Promise.all([createView(), typeof name === "string" ? PLACES[name]() : { place: greybox(level) }, typeof name === "string" && level.meeting ? MEETS[name]?.() : undefined]);
  if (!made) throw new Error("This browser has no WebGL 2");
  const view = made;
  const place = grey ? greybox(level) : painted;

  // ---------- What there is to draw ----------

  readyMood(view);
  const [boxes, spare] = [createBoxes(view), createBoxes(view)];
  const quick = quickOf(spare);
  const own = quickOf(boxes);
  const him = await raise(view, () => createGunman(view));
  const built = place.build(level);
  view.elsewhere({ mesh: built.mesh, lamps: [], walls: [], river: false })(true);
  const xs = level.path.map(({ x }) => x);
  const zs = level.path.map(({ z }) => z);
  setField(view, bakeField(built.lamps, built.shades ?? [], built.bounds ?? [Math.min(...xs) - 16, Math.max(...xs) + 16, Math.min(...zs) - 16, Math.max(...zs) + 16], built.storeys));
  setMood(view, place.mood);
  setSky(view, place.mood.sky);
  const kinds = new Set<FoeName>([...level.beats.flatMap(({ comes = [] }) => comes.map(({ who }) => who)), ...(level.calls ?? [])]);
  const herds = new Map<FoeName, Herd>([...kinds].map((who) => [who, createHerd(view, CREATURES[who], FOES[who].boss ? 2 : 12)]));
  const spells: Record<Spell, Raised<SpellView>> = {
    sight: await raise(view, () => createSight(view, root)),
    embrace: await raise(view, () => createEmbrace(view, root)),
    angel: await raise(view, () => createAngel(view, root)),
    stand: await raise(view, () => createStand(view, root)),
    blanket: await raise(view, () => createBlanket(view, root)),
    collapse: await raise(view, () => createCollapse(view, root)),
  };

  const sounds = createSounds(typeof name === "string" ? tunesOf(name) : undefined);
  let w: World = createWorld(level, { seed: Date.now() % 100_000, part: firstPart });
  let [yaw, pitch] = [w.hero.yaw, 0.06];
  const from = (sound: string, at: { x: number; y?: number; z: number }, loud = 1, pace = 1): (() => void) => {
    const [dx, dz] = [at.x - w.hero.x, at.z - w.hero.z];
    const far = Math.hypot(dx, dz, (at.y ?? w.hero.y) - w.hero.y);
    const side = far > 0.3 ? -Math.sin(Math.atan2(dx, dz) - yaw) : 0;
    return sounds.play(sound, loud / (1 + (far / 7) ** 2), side * 0.7, paceOf(w) * pace);
  };
  let bits: Bit[] = [];
  let shake = 0;
  const burst = (at: V3, count: number, color: Rgb, fast: number, size: number, weight = 9): void => {
    for (let i = 0; i < count; i++) {
      const [a, u] = [Math.random() * Math.PI * 2, Math.random() * 1.6 - 0.5];
      const v = fast * (0.4 + Math.random() * 0.8);
      bits.push({ at: [...at], v: [Math.cos(a) * v, u * v + fast * 0.4, Math.sin(a) * v], size: size * (0.6 + Math.random() * 0.8), spin: Math.random() * 14 - 7, t: 0, lasts: 0.35 + Math.random() * 0.4, color, weight, floor: w.hero.y });
    }
  };
  const kit: Kit = {
    view, level, root, quick, burst, thing: (mesh: PaintMesh, most) => createThing(view, mesh, most),
    sound: (sound, at, loud, pace) => void from(sound, at, loud, pace),
    thump: (sound, loud, pan) => void sounds.thump(sound, loud, pan),
    score: (sound, second) => void sounds.score(sound, second),
    shake: (much) => void (shake = Math.max(shake, much)),
    camera: (toYaw, toPitch, reset) => {
      [yaw, pitch] = [toYaw, toPitch];
      if (reset) [boom, close, sprintCam, camUp, kick, kickLeft, arm, rise] = [CAMERA.boom, 0, 0, CAMERA.up, 0, 0, CAMERA.boom, 0];
    },
    release: () => release(),
    mood(towards, k) {
      setMood(view, mixMood(place.mood, towards, k));
      moody = 2;
    },
  };
  /** Above 0 for as long as a scene has changed the air. */
  let moody = 0;
  const drawn = place.create?.(kit);
  const giftCandles = createGiftCandles(kit, Math.max(1, (level.gifts ?? []).filter(({ what }) => what === "star").length));
  const stageOf = (): Stage | null => met?.stage(w) ?? drawn?.stage?.(w) ?? null;
  const scenery: Shown[] = drawn ? [drawn] : [];
  const draws = new Set<string>(drawn?.draws);
  for (const who of kinds) {
    const effects = EFFECTS[who]?.(kit);
    if (!effects) continue;
    scenery.push(effects);
    for (const one of effects.draws ?? []) draws.add(one);
  }
  // The scene comes last, so that it has the last word on everything.
  const met: Met | null = scene_ ? playMeet(kit, scene_.meet) : null;
  if (met) scenery.push(met);
  takeMood(view);
  await view.warmUp();
  const { canvas } = view;
  root.prepend(canvas);

  // ---------- Numbers on the glass ----------

  const [veil, upgradeModal, health, diveBar, diveFill, shots, cross, mark, sting, banner, says, bossBar, trail, black] = ["veil", "upgrade", "health", "dive-bar", "dive-fill", "shots", "cross", "mark", "sting", "banner", "says", "boss", "trail", "black"].map((one) => find(one)) as
    [HTMLElement, HTMLElement, HTMLElement, HTMLElement, HTMLElement, HTMLElement, HTMLElement, HTMLElement, HTMLElement, HTMLElement, HTMLElement, HTMLElement, HTMLElement, HTMLElement];
  const diveTrack = diveBar.querySelector<HTMLElement>(".dive-track")!;
  const pulseDiveBar = (): void => {
    diveTrack.getAnimations().forEach((a) => a.cancel());
    diveTrack.animate(
      [
        { filter: "brightness(1.85)", boxShadow: "0 0 18px #ffd75ecc, 0 0 10px #7ce8ff" },
        { filter: "brightness(1)", boxShadow: "0 0 0 #0000" },
      ],
      { duration: 320, easing: "ease-out" },
    );
  };
  const upgradeKicker = upgradeModal.querySelector<HTMLElement>('[data-upgrade="kicker"]')!;
  const upgradeHeading = upgradeModal.querySelector<HTMLElement>('[data-upgrade="heading"]')!;
  const upgradeSub = upgradeModal.querySelector<HTMLElement>('[data-upgrade="sub"]')!;
  const upgradeCards = upgradeModal.querySelector<HTMLElement>('[data-upgrade="cards"]')!;
  const ROMAN = ["I", "II", "III", "IV", "V", "VI", "VII", "VIII"] as const;
  let upgradeOpen = false;
  let upgradePicking = false;
  let upgradeCloseTimer: number | null = null;
  let blanketPulseClock = -10;
  const threats = [...root.querySelectorAll<HTMLElement>('[data-part="threat"]')];
  const weapons = [...root.querySelectorAll<HTMLElement>("[data-weapon]")];
  const cards = Object.fromEntries([...root.querySelectorAll<HTMLElement>("[data-card]")].map((card) => [card.dataset.card, card])) as Record<Spell, HTMLElement>;
  const gallery = await openGallery();
  const [candles, ammo] = [createCandles(find("candles"), cards, gallery), createAmmo(shots, gallery)];
  trail.innerHTML = level.parts.map(({ name: title }) => `<i title="${title}"></i>`).join("");
  let playing = false;
  let auto: Pilot | null = null;
  let [clock, dreamClock] = [0, 0];
  const held = new Set<string>();
  let [pulled, loads, leaps] = [0, false, 0];
  let takes: WeaponName | null = null;
  let wish: { spell: Spell; t: number } | null = null;
  /** Seconds of play over all tries, and tries, for the end. */
  let [spent, tries] = [0, 1];

  const closeUpgradeModal = (): void => {
    if (upgradeCloseTimer !== null) {
      window.clearTimeout(upgradeCloseTimer);
      upgradeCloseTimer = null;
    }
    upgradeOpen = false;
    upgradePicking = false;
    upgradeModal.removeAttribute("data-closing");
    upgradeModal.hidden = true;
  };

  const pickUpgradeCard = (id: UpgradeId, instant = false): boolean => {
    if (upgradePicking || !w.pendingChoices || !w.pendingChoices.includes(id)) return false;
    if (!chooseUpgrade(w, id)) return false;
    for (const event of w.events.splice(0)) happen(event);
    showNumbers();
    if (instant) {
      closeUpgradeModal();
      return true;
    }
    upgradePicking = true;
    for (const card of upgradeCards.querySelectorAll<HTMLElement>(".upgrade-card")) {
      if (card.dataset.upgradeId === id) card.dataset.chosen = "";
      else card.dataset.dim = "";
    }
    // Request pointer lock inside the user gesture so action resumes seamlessly when the modal fades.
    void grab();
    upgradeCloseTimer = window.setTimeout(() => {
      upgradeModal.dataset.closing = "";
      upgradeCloseTimer = window.setTimeout(() => {
        closeUpgradeModal();
        showNumbers();
      }, 160);
    }, 240);
    return true;
  };

  const openUpgradeModal = (choices: readonly UpgradeId[], part: number): void => {
    if (choices.length === 0) return;
    closeUpgradeModal();
    upgradeOpen = true;
    upgradePicking = false;
    release();
    if (document.pointerLockElement) document.exitPointerLock();
    const partInfo = level.parts[part];
    const roman = ROMAN[part] ?? String(part + 1);
    upgradeKicker.textContent = partInfo ? `Section ${roman} — ${partInfo.name}` : `Section ${roman}`;
    upgradeHeading.textContent = `Section ${roman} — Choose an Awakening`;
    upgradeSub.textContent = partInfo?.line ?? "Select one awakened gift to carry into the night.";
    upgradeCards.replaceChildren(...choices.map((id, idx) => {
      const def = UPGRADES[id];
      const card = document.createElement("button");
      card.type = "button";
      card.className = "upgrade-card";
      card.dataset.kind = def.kind;
      card.dataset.upgradeId = def.id;
      card.style.setProperty("--i", String(idx));
      card.innerHTML =
        `<div class="upgrade-top"><span class="upgrade-pill">${def.kind === "weapon" ? "Weapon Upgrade" : "Ability Upgrade"}</span><kbd class="upgrade-key">${idx + 1}</kbd></div>` +
        `<div class="upgrade-art"><img src="${def.art}" alt="${def.name}" /></div>` +
        `<div class="upgrade-body"><span class="upgrade-base">${def.baseName}</span><h3 class="upgrade-title">${def.name}</h3><p class="upgrade-tagline">${def.tagline}</p><p class="upgrade-detail">${def.detail}</p></div>` +
        `<div class="upgrade-foot"><span><i class="awake"></i>Awaken<i class="awake"></i></span></div>`;
      card.addEventListener("click", () => {
        pickUpgradeCard(id);
      });
      return card;
    }));
    upgradeModal.hidden = false;
    sounds.play("upgrade-open", 1.15);
  };

  const release = (): void => {
    held.clear();
    [pulled, loads, leaps, wish, takes] = [0, false, 0, null, null];
  };
  const pause = (): void => {
    playing = false;
    sounds.score("midnight", null);
    sounds.song((song = "calm"));
    release();
    if (document.pointerLockElement) document.exitPointerLock();
    showVeil();
  };
  const bossHere = (): Foe | undefined => w.foes.find(({ who }) => FOES[who].boss);
  let song: "calm" | "fight" | "boss" | null = null;
  const music = (override?: "calm" | "fight" | "boss" | null): void => {
    const next = override !== undefined ? override : w.won !== null ? null : bossHere() && !isBetween(bossHere()!) ? "boss" : w.foes.length > 0 ? "fight" : song === "fight" && lull < 6 ? "fight" : "calm";
    if (next !== song) sounds.song((song = next));
  };
  let lull = 0;
  /** Begins the level from one of its parts, or, without one, goes on. After a fall it begins the part again. */
  const begin = (part?: number, meet = false): void => {
    if (part !== undefined || w.over) {
      closeUpgradeModal();
      const at = part ?? (w.won !== null ? 0 : w.part);
      const retryingPart = part === undefined && w.won === null;
      const keepUpgrades = retryingPart ? [...w.upgrades] : [];
      if (retryingPart) tries++;
      else [spent, tries] = [0, 1];
      // Whoever fell to the boss has seen how he arrives, and sees only the end of it.
      const seen = retryingPart && (w.met || (level.meeting !== undefined && w.meet === null && w.beats[level.meeting.beat]!.begun !== null));
      w = createWorld(level, { seed: Date.now() % 100_000, part: at, met: seen, meet, upgrades: keepUpgrades });
      [yaw, pitch] = [w.hero.yaw, 0.06];
      if (auto) auto = createPilot(w, auto.skill, Date.now() % 1000);
      [gone, bits, later] = [[], [], []];
      shotEffects.clear();
      for (const map of [acting, struck, silent, steps]) map.clear();
      hidden.clear();
      [kick, kickLeft, blanketPulseClock] = [0, 0, -10];
      camY = w.hero.y;
      song = null;
      sounds.score("midnight", null);
    }
    sounds.wake();
    playing = true;
    showVeil();
  };
  const clockOf = (t: number): string => `${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, "0")}`;
  const goOn = find<HTMLButtonElement>("go-on");
  const list = find("parts");
  const bossButton = (): HTMLButtonElement => {
    const button = document.createElement("button");
    button.type = "button";
    button.textContent = `Meet ${[...kinds].map((who) => FOES[who].boss?.title).find(Boolean)}`;
    button.addEventListener("click", () => {
      begin(level.parts.length - 1, true);
      void grab();
    });
    return button;
  };
  list.replaceChildren(...level.parts.map(({ name: title }, i) => {
    const button = document.createElement("button");
    button.type = "button";
    button.textContent = `${i + 1} ${title}`;
    button.addEventListener("click", () => {
      begin(i);
      void grab();
    });
    return button;
  }), ...(level.meeting ? [bossButton()] : []));
  const showVeil = (): void => {
    veil.hidden = playing;
    if (playing) return;
    const { name: title } = level.parts[w.part]!;
    veil.querySelector("h1")!.textContent = w.won !== null ? `${level.title}: awake again` : w.over ? `You fell: ${title}` : w.time > 0 ? "Paused" : level.title;
    find("about").textContent = w.won !== null ? `${clockOf(spent)} minutes, ${tries === 1 ? "in one go" : `${tries} tries`}.` : w.over ? `The part begins again, with full health and ${w.part === 0 ? "one candle" : "two candles"} lit.` : level.about;
    goOn.textContent = w.won !== null ? "Again from the start" : w.over ? `Again: ${title}` : w.time > 0 ? "Go on" : "Begin";
    goOn.disabled = false;
    const names = Object.keys(LEVELS) as (keyof typeof LEVELS)[];
    const own = typeof name === "string" ? names.indexOf(name) : -1;
    const next = w.won !== null && own >= 0 && own + 1 < names.length ? LEVELS[names[own + 1]!] : undefined;
    const on = find<HTMLAnchorElement>("next");
    on.hidden = !next;
    if (next) [on.href, on.textContent] = [`?level=${next.name}`, `Next night: ${next.title}`];
  };
  const grab = async (): Promise<void> => {
    try {
      await canvas.requestPointerLock();
    } catch {
      // Refused, as shortly after Esc: the next click in the picture asks again.
    }
    if (!playing && document.pointerLockElement) document.exitPointerLock();
  };
  goOn.addEventListener("click", () => {
    begin();
    void grab();
  });
  document.addEventListener("pointerlockchange", () => {
    if (!document.pointerLockElement && playing && !auto && !upgradeOpen) pause();
  });
  window.addEventListener("blur", () => playing && !auto && !upgradeOpen && pause());
  window.addEventListener("keydown", (event) => {
    if (!playing) return;
    if (upgradeOpen) {
      if (event.repeat) return;
      if (!upgradePicking && w.pendingChoices) {
        const pickIdx = ["Digit1", "Digit2", "Digit3"].indexOf(event.code);
        if (pickIdx >= 0 && pickIdx < w.pendingChoices.length) {
          event.preventDefault();
          pickUpgradeCard(w.pendingChoices[pickIdx]!);
          return;
        }
      }
      if (event.code === "Escape") event.preventDefault();
      return;
    }
    // Whoever holds a key while play goes on, or through a scene, walks at once.
    if (WALKS.has(event.code)) held.add(event.code);
    if (event.repeat) return;
    const stage = stageOf();
    if (stage?.staged !== null && stage?.staged !== undefined) {
      if (["Space", "Enter"].includes(event.code)) stage.skip?.();
      if (event.code === "Escape") pause();
      event.preventDefault();
      return;
    }
    const weapon = WEAPON_NAMES[["Digit1", "Digit2", "Digit3", "Digit4", "Digit5", "Digit6"].indexOf(event.code)];
    if (weapon) takes = weapon;
    held.add(event.code);
    if (event.code === "Space") leaps = 0.14;
    if (event.code === "KeyR") loads = true;
    const spell = ({ KeyQ: "sight", KeyE: "embrace", KeyF: "angel", KeyC: "stand", KeyG: "blanket", KeyV: "collapse" } as const)[event.code];
    if (spell && !event.ctrlKey) wish = { spell, t: 0.3 };
    if (event.code === "Escape") pause();
    if (["Space", "KeyR", "ArrowUp", "ArrowDown"].includes(event.code) && !event.ctrlKey) event.preventDefault();
  });
  window.addEventListener("keyup", (event) => held.delete(event.code));
  canvas.addEventListener("mousedown", (event) => {
    if (!playing || upgradeOpen) return;
    held.add(`Mouse${event.button}`);
    if (event.button === 0) pulled = 0.3;
    if (document.pointerLockElement !== canvas) void grab();
  });
  let wheeled = 0;
  canvas.addEventListener("wheel", (event) => {
    event.preventDefault();
    if (!playing || upgradeOpen || event.timeStamp - wheeled < 180 || event.deltaY === 0) return;
    wheeled = event.timeStamp;
    const at = WEAPON_NAMES.indexOf(takes ?? w.hero.weapon);
    takes = WEAPON_NAMES[(at + (event.deltaY > 0 ? 1 : WEAPON_NAMES.length - 1)) % WEAPON_NAMES.length]!;
  }, { passive: false });
  window.addEventListener("mouseup", (event) => held.delete(`Mouse${event.button}`));
  canvas.addEventListener("contextmenu", (event) => event.preventDefault());
  window.addEventListener("mousemove", (event) => {
    if (!playing || auto || upgradeOpen) return;
    const stage = stageOf();
    if (stage?.staged !== null && stage?.staged !== undefined) return;
    const slow = LOOK * (held.has("Mouse2") ? (w.hero.weapon === "telescope" ? 0.3 : 0.6) : 1);
    yaw -= event.movementX * slow;
    turnedAt = clock;
    pitch = Math.max(CAMERA.least, Math.min(CAMERA.most, pitch + event.movementY * slow));
  });
  const key = (...codes: string[]): number => Number(codes.some((code) => held.has(code)));
  const show = (at: HTMLElement, lasts: number): void => {
    for (const one of at.getAnimations()) one.cancel();
    at.animate([{ opacity: 0, translate: "0 12px" }, { opacity: 1, translate: "0 0", offset: 0.12 }, { opacity: 1, translate: "0 0", offset: 0.8 }, { opacity: 0, translate: "0 -8px" }], { duration: lasts, easing: "ease-out" });
  };

  // ---------- Camera ----------

  /** A boss that hangs in the air above the place where the rules have it: there is nothing on the ground to look past. */
  const isOver = (foe: Foe): boolean => HANGS_OVER.has(foe.who) && foe.attack !== null && isAloft(foe);

  /** Metres by which it stands back from a giant. */
  let back = 0;
  /** How much it makes room for a boss over his head, 0 to 1. */
  let overhead = 0;
  /** When the player last moved the mouse, on the clock that never slows. */
  let turnedAt = -9;
  let [boom, close, sprintCam, camUp, kick, kickLeft, camY] = [CAMERA.boom as number, 0, 0, CAMERA.up as number, 0, 0, w.hero.y];
  let zoomed: number = CAMERA.aimed;
  /** How long the arm of the camera is now: it draws in at once before a wall and comes out again slowly. */
  let arm: number = CAMERA.boom;
  /** How far the eye is above its place, because the arm is short. */
  let rise = 0;
  const lift = (): number => Math.max(kick, kickLeft) * 0.016;
  /** What stops the camera: all that stops a shot, and bars, wire and cloth as high as he is, though he sees through them. */
  let [around, fenced]: [readonly Wall[] | null, Wall[]] = [null, []];
  const lensed = (): World => {
    if (around !== w.walls) {
      around = w.walls;
      fenced = [...w.walls.map((wall) => (wall.see && wall.shape === "box" && wall.high - wall.low > 1.8 ? { ...wall, see: false } : wall)), ...(place.keeps ?? [])];
    }
    return { ...w, walls: fenced };
  };
  const eyeAt = (x: number, y: number, z: number, settle = 0): V3 => {
    const g = lensed();
    const [fx, fy, fz] = lookOf(yaw, pitch - lift());
    const [sx, sz] = [-Math.cos(yaw), Math.sin(yaw)];
    const wish_ = CAMERA.side * mix(1, 0.82, close);
    const ceiling = rise > 0.01 || settle > 0 ? castRay(g, [x, y + camUp, z], [0, 1, 0], TIGHT.rise + CAMERA.off).far - CAMERA.off : 0;
    const up = y + camUp + Math.max(0, Math.min(rise, ceiling));
    const side = Math.max(0, Math.min(wish_, castRay(g, [x, up, z], [sx, 0, sz], wish_ + CAMERA.off).far - CAMERA.off));
    const over: V3 = [x + sx * side, up, z + sz * side];
    // A second look a little lower: a roof just under the lens would fill the picture.
    const room = Math.min(...[0, 0.35].map((low) => castRay(g, [over[0], over[1] - low, over[2]], [-fx, -fy, -fz], boom + CAMERA.off).far));
    let free = Math.max(0.05, Math.min(boom, room - CAMERA.off));
    // It has to see all of him, and not only past his shoulder: it comes nearer until no post stands between.
    const covered = (far: number, low = 0.25): boolean => [0.15, -0.3].some((beside) => {
      const from_: V3 = [x + sx * beside, up - low, z + sz * beside];
      const to: V3 = [over[0] - fx * far - from_[0], over[1] - fy * far - from_[1], over[2] - fz * far - from_[2]];
      const long = Math.hypot(...to);
      return castRay(g, from_, [to[0] / long, to[1] / long, to[2] / long], long).what !== null;
    });
    while (free > 1 && covered(free)) free -= 0.3;
    // Steps back that it only takes for a giant it does not take behind a low wall, or he would stand hidden to the shoulders.
    const usual = Math.max(1, boom - back - overhead * OVERHEAD.back);
    while (free > usual && covered(free, 0.8)) free -= 0.3;
    // It comes in front of a boss that stands behind him, rather than looking through it.
    for (const foe of w.foes) {
      const { boss, tune } = FOES[foe.who];
      if (!boss || up > foe.y + tune.tall || isOver(foe)) continue;
      const [dx, dz, flat] = [foe.x - over[0], foe.z - over[2], Math.hypot(fx, fz) || 1];
      const behind = -(dx * fx + dz * fz) / flat;
      const beside = Math.abs(dx * fz - dz * fx) / flat;
      const wide = tune.radius + 0.3;
      if (behind > 0 && beside < wide) free = Math.min(free, Math.max(0.6, (behind - Math.sqrt(wide * wide - beside * beside)) / flat));
    }
    const far = settle > 0 ? (arm = free < arm ? free : ease(arm, free, 0.12, settle)) : Math.min(arm, free);
    if (settle > 0) rise = ease(rise, TIGHT.rise * Math.max(0, Math.min(1, (TIGHT.arm - free) / (TIGHT.arm - TIGHT.least))), 0.1, settle);
    const eye: V3 = [over[0] - fx * far, over[1] - fy * far, over[2] - fz * far];
    // Along a wall the arm is long and the wall still near: the eye keeps clear of its sills.
    let [pushX, pushZ] = [0, 0];
    for (let i = 0; i < 8; i++) {
      const [dx, dz] = [Math.sin(i * Math.PI / 4), Math.cos(i * Math.PI / 4)];
      const short = CLEAR - castRay(g, eye, [dx, 0, dz], CLEAR).far;
      if (short > Math.hypot(pushX, pushZ)) [pushX, pushZ] = [-dx * short, -dz * short];
    }
    return [eye[0] + pushX, eye[1], eye[2] + pushZ];
  };

  // ---------- What happens ----------

  const shotEffects = createShotEffects();
  let gone: Gone[] = [];
  let later: { t: number; run: () => void }[] = [];
  const acting = new Map<number, Acting>();
  const struck = new Map<number, number>();
  const steps = new Map<number, number>();
  /** Sounds that last, and how to break them off. */
  const silent = new Map<number, () => void>();
  let stop = 0;
  let loading: (() => void) | null = null;
  let shotThisTick = false;
  let diveBarBefore: number = DIVE_BAR.max;
  const showMark = (kind: string): void => {
    mark.dataset.kind = kind;
    mark.getAnimations().forEach((animation) => animation.cancel());
    mark.animate([{ opacity: 1, scale: 1.25 }, { opacity: 1, scale: 1, offset: 0.4 }, { opacity: 0, scale: 1 }], kind === "fall" ? 380 : 220);
  };
  const nextBit = (at: V3): number => Math.atan2(at[0] - w.hero.x, at[2] - w.hero.z);
  const happen = (event: Happening): void => {
    let answered = false;
    // Its body falls, whoever answers to it.
    if (event.kind === "fall") {
      if (event.by !== "embrace" || FOES[event.who].boss) {
        const last = acting.get(event.id);
        gone.push({ who: event.who, id: event.id, x: event.x, y: event.y, z: event.z, heading: event.heading, way: event.way, t: 0, before: last, phase: last?.phase, broken: last?.broken, speed: last?.speed ?? { ahead: 0, left: 0 } });
      }
      acting.delete(event.id);
    }
    for (const one of scenery) if (one.happen?.(event, w)) answered = true;
    if (answered) return;
    switch (event.kind) {
      case "shot": {
        shotThisTick = true;
        const recoil = { lamplighter: 1, crescent: 1.9, telescope: 1.7, nightlight: 0.45, toy: 2.0, mirror: 1.15 }[event.weapon];
        if (event.hand === "left") {
          kickLeft = recoil;
          him.made.actLeft("fire");
        } else {
          kick = recoil;
          him.made.act("fire");
        }
        sounds.play(event.weapon === "lamplighter" ? "shot" : `${event.weapon}-shot`);
        shotEffects.fire({
          ...event,
          upgraded: event.upgraded ?? w.upgrades.has(event.weapon),
        });
        if (event.resonance && event.resonance.length > 0) {
          sounds.play("constellation-arc", 1.15);
          for (const link of event.resonance) {
            burst(link.to, 9, hex("#7ce8ff"), 4.2, 0.07);
            burst(link.to, 4, GOLD, 3.2, 0.06);
          }
        }
        for (const { to, hit, id } of event.more) {
          if (hit === "stone") burst(to, 2, DUST, 2, 0.045);
          else if (hit !== "air") burst(to, hit === "weak" ? 5 : 3, hit === "weak" ? GOLD : AMBER, 3.4, 0.055);
          if (id !== null) struck.set(id, 0);
        }
        if (event.bounces) {
          for (const bounce of event.bounces) {
            burst(bounce.to, 6, hex("#7ce8ff"), 3.8, 0.06);
            from("mirror-bounce", { x: bounce.to[0], y: bounce.to[1], z: bounce.to[2] }, 1.1);
            struck.set(bounce.id, 0);
          }
        }
        const at = { x: event.to[0], y: event.to[1], z: event.to[2] };
        if (event.hit === "stone") {
          burst(event.to, 5, DUST, 2.4, 0.05);
          from("stone", at);
        } else if (event.hit !== "air") {
          const weak = event.hit === "weak";
          const sparkColor = event.weapon === "mirror" ? (weak ? hex("#f4fbff") : hex("#7ce8ff")) : (weak ? GOLD : AMBER);
          burst(event.to, weak ? 14 : 7, sparkColor, weak ? 5 : 3, weak ? 0.075 : 0.055);
          from(weak ? "weak" : "hit", at, 1.2);
          showMark(event.hit);
          if (weak) stop = 0.03;
          if (event.id !== null) struck.set(event.id, 0);
        }
        return;
      }
      case "splash":
        from("toy-burst", event, 1.3);
        shotEffects.splash({ ...event, upgraded: w.upgrades.has("toy") });
        burst([event.x, event.y, event.z], w.upgrades.has("toy") ? 18 : 10, GOLD, w.upgrades.has("toy") ? 5.2 : 4.2, 0.09);
        shake = Math.max(shake, w.upgrades.has("toy") ? 0.72 : 0.55);
        return;
      case "cluster":
        from("cluster-pop", event, 1.25);
        shotEffects.splash({ x: event.x, y: event.y, z: event.z, radius: event.radius, upgraded: true });
        burst([event.x, event.y + 0.2, event.z], 14, GOLD, 4.4, 0.085);
        shake = Math.max(shake, 0.45);
        return;
      case "piece":
        from("boss-creak", event, 1.8);
        from("stone", event, 1.6);
        burst([event.x, event.y, event.z], 34, AMBER, 6, 0.14, 1.5);
        shake = Math.max(shake, 1);
        stop = 0.06;
        return;
      case "bar":
        if (event.step === "breaks") {
          sounds.play("boss-fall", 1);
          from("stone", event, 1.8);
          burst([event.x, event.y + 1.4, event.z], 60, GOLD, 7, 0.18, 1.6);
          shake = Math.max(shake, 1.8);
          stop = 0.1;
        } else {
          sounds.play("boss-rise");
          burst([event.x, event.y + 1.4, event.z], 40, AMBER, 5, 0.15, 1.5);
          shake = Math.max(shake, 0.8);
        }
        return;
      case "fall": {
        silent.get(event.id)?.();
        const { boss } = FOES[event.who];
        if (event.by !== "embrace") burst([event.x, event.y + 0.8, event.z], boss ? 60 : 24, GOLD, boss ? 7 : 4.2, boss ? 0.2 : 0.15, 1.5);
        if (boss) {
          sounds.play("boss-fall", 1.2);
          shake = Math.max(shake, 2);
          stop = 0.12;
        }
        if (event.by === "away") return;
        from(event.by === "embrace" ? "embrace-burst" : "fall", event, event.by === "embrace" ? 1.6 : 1.2);
        showMark("fall");
        if (diveBarBefore < DIVE_BAR.max - 1e-6) pulseDiveBar();
        stop = Math.max(stop, 0.05);
        return;
      }
      case "rise":
        if (FOES[event.who].boss) sounds.play("boss-rise");
        else from("rise", event, 0.9);
        return;
      case "windup":
        from("windup", event, 1.3);
        if (event.who === "phone") silent.set(event.id, from("phone-ring", event, 1.4));
        if (event.who === "teeth") from("teeth-chatter", event);
        return;
      case "lunge":
        if (event.who === "teeth") later.push({ t: 0.3, run: () => from("teeth-bite", event, 1.2) });
        else if (event.who === "phone") from("phone-blast", event, 1.2);
        else if (event.who === "pursuer") from("pursuer-charge", event, 1.2);
        else from("slash", event, 1.2);
        return;
      case "attack":
        if (!event.blow) {
          from("boss-creak", event, 1.6);
          return;
        }
        sounds.thump("pursuer-slam", 0.9, -Math.sin(nextBit([event.x, event.y, event.z]) - yaw) * 0.4);
        burst([event.x, event.y + 0.1, event.z], 26, DUST, 6, 0.13);
        shake = Math.max(shake, 1.1);
        return;
      case "bolt":
        from(event.what === "thrown" ? "slash" : event.what === "broken" ? "weak" : "stone", event, event.what === "thrown" ? 0.7 : 1);
        if (event.what !== "thrown") burst([event.x, event.y, event.z], 9, event.what === "broken" ? GOLD : EMBER, 3.6, 0.07);
        return;
      case "zone":
        from("stone", event, 1.2);
        return;
      case "hurt":
        him.made.struck(event);
        shake = Math.max(shake, 1);
        sounds.play("hurt");
        sting.getAnimations().forEach((animation) => animation.cancel());
        sting.animate([{ opacity: 0.85 }, { opacity: 0 }], 450);
        return;
      case "fell":
        sounds.play("hurt");
        black.animate([{ opacity: 1 }, { opacity: 0 }], 700);
        camY = w.hero.y;
        yaw = w.hero.steady.yaw;
        return;
      case "over":
        sounds.song((song = null));
        sounds.play("over");
        sounds.sting("defeat");
        spent += w.time;
        pause();
        return;
      case "won":
        spent += w.time;
        sounds.sting("victory");
        pause();
        return;
      case "part": {
        const { name: title, line } = level.parts[event.part]!;
        banner.innerHTML = `<b>${title}</b><span>${line}</span>`;
        show(banner, 3600);
        if (w.time > 0.1) sounds.play("wave");
        return;
      }
      case "beat":
        // What still stands there from before would lie over the boss's name when his scene is over.
        if (event.beat === level.meeting?.beat) for (const old of [banner, says]) for (const one of old.getAnimations()) one.cancel();
        if (!event.says) return;
        says.textContent = event.says;
        show(says, 5200);
        return;
      case "done":
        return;
      case "gift":
        sounds.play(event.what === "heart" ? "embrace-close" : "sight-in", 0.7);
        burst([event.x, event.y + 0.6, event.z], 16, event.what === "heart" ? hex("#ff8a6a") : GOLD, 3, 0.1, 2);
        return;
      case "leap":
        sounds.play("dodge", 0.9);
        return;
      case "landed":
        sounds.play("step", event.hard ? 1.4 : 0.9);
        if (event.hard) shake = Math.max(shake, 0.6);
        return;
      case "empty":
        if (!shotThisTick) {
          him.made.act("empty");
          if (w.hero.weapon === "lamplighter" && w.upgrades.has("lamplighter")) him.made.actLeft("empty");
        }
        return;
      case "reload": {
        if (w.hero.shots === 0 && w.hero.weapon !== "telescope") sounds.play("empty");
        const reloadTime = weaponStats(w.hero.weapon, w.upgrades.has(w.hero.weapon)).reload;
        him.made.act("reload", reloadTime);
        if (w.hero.weapon === "lamplighter" && w.upgrades.has("lamplighter")) him.made.actLeft("reload", reloadTime);
        loading = sounds.play(w.hero.weapon === "lamplighter" ? "reload" : `${w.hero.weapon}-reload`);
        return;
      }
      case "loaded":
        return;
      case "switch":
        loading?.();
        sounds.play("weapon-switch");
        return;
      case "cast":
        candles.cast(event.spell);
        if (event.spell === "embrace") from("embrace-call", event, 1.6);
        else if (event.spell === "stand") {
          sounds.play("stand-cast");
          shake = Math.max(shake, 0.8);
        } else sounds.play({ angel: "angel-call", sight: "sight-in", blanket: "blanket-cast", collapse: "collapse-cast" }[event.spell]);
        return;
      case "land":
        sounds.thump("angel-land", 1.15);
        [shake, stop] = [2.4, 0.07];
        return;
      case "angel-chain":
        sounds.thump("angel-lightning", 1.25);
        shake = Math.max(shake, 1.5);
        for (const arc of event.chains) {
          burst(arc.to, 11, hex("#7ce8ff"), 4.6, 0.085, 3);
          burst(arc.to, 5, GOLD, 3.6, 0.07, 4);
        }
        return;
      case "blanket-pulse":
        blanketPulseClock = clock;
        from("blanket-pulse", event, 1.1);
        burst([event.x, event.y + 0.9, event.z], 16, hex("#ffe9a6"), 3.4, 0.075, 1.2);
        return;
      case "stand-wave":
        sounds.play("stand-cast", 0.95);
        burst([event.x, event.y + 0.35, event.z], 20, GOLD, 5.2, 0.095, 2.5);
        shake = Math.max(shake, 0.7);
        return;
      case "upgrade-offer":
        if (!auto) openUpgradeModal(event.choices, event.part);
        return;
      case "upgrade-chosen":
        sounds.play("upgrade-pick", 1.25);
        burst([w.hero.x, w.hero.y + 1.25, w.hero.z], 22, GOLD, 3.6, 0.055, 1.8);
        shake = Math.max(shake, 0.45);
        says.innerHTML = `<i class="awake"></i>Awakened: ${UPGRADES[event.id].name}<i class="awake"></i>`;
        show(says, 2600);
        return;
      case "collapse-burst":
        sounds.thump("collapse-burst", 1.15);
        [shake, stop] = [Math.max(shake, 2.0), 0.06];
        burst([event.x, event.y + 0.5, event.z], 28, GOLD, 5.5, 0.11);
        return;
      case "closed":
        from("embrace-close", event, 1.4);
        return;
      case "sight-ends":
        sounds.play("sight-out");
        return;
      case "blanket-ends":
        sounds.play("blanket-end");
        return;
      case "freed":
        sounds.play("boss-free");
        return;
      case "fizzle":
        sounds.play("fizzle", 0.8);
        if (event.why === "lucidity") candles.sputter();
        cards[event.spell]?.animate([{ translate: "0" }, { translate: "-6px" }, { translate: "6px" }, { translate: "0" }], 180);
        return;
      case "dodge":
        sounds.play("dodge");
        return;
      case "dive":
        loading?.();
        sounds.play("dodge", 1, 0, event.slowMo ? 0.78 : 1);
        return;
      case "diveLand":
        sounds.play("step", 1.1, 0, event.slowMo ? 0.65 : 1);
        burst([event.x, event.y + 0.08, event.z], 14, DUST, 3.2, 0.08);
        shake = Math.max(shake, 0.35);
        return;
      case "own":
    }
  };

  // ---------- Picture ----------

  const hidden = new Set<number>();
  /** Between the eye and him only the middle of a giant counts: it should not vanish because its shoulder is in the way. */
  const slim = (who: FoeName): number => FOES[who].tune.radius * (FOES[who].boss ? 0.5 : 1);
  const hide = (id: number, at: { x: number; y: number; z: number }, radius: number, tall: number, eye: V3, hero: { x: number; z: number }): void => {
    const [fx, fz] = [Math.sin(yaw), Math.cos(yaw)];
    const [dx, dz] = [at.x - eye[0], at.z - eye[2]];
    const [hx, hz] = [hero.x - eye[0], hero.z - eye[2]];
    const [deep, his, long] = [dx * fx + dz * fz, hx * fx + hz * fz, Math.hypot(hx, hz) || 1];
    const beside = Math.min(Math.abs(dx * hz - dz * hx) / long, Math.abs(dx * fz - dz * fx));
    const level_ = eye[1] > at.y - 0.4 && eye[1] < at.y + tall + 0.4;
    const covers = deep > -0.6 && deep < his - 0.25 && beside < radius + (hidden.has(id) ? 0.45 : 0.35);
    if (level_ && (covers || Math.hypot(dx, dz) < radius + 0.5)) hidden.add(id);
    else hidden.delete(id);
  };
  const lifted = (): number => (w.embrace && spells.embrace.made.lifts?.(w.embrace.t)) || 0;
  const showFoes = (k: number, dt: number, eye: V3): void => {
    for (const herd of herds.values()) herd.clear();
    for (const foe of w.foes) {
      const { tune, boss } = FOES[foe.who];
      const { act, t } = doingOf(foe, w);
      const known = acting.get(foe.id);
      const speed = { ahead: ease(known?.speed.ahead ?? foe.pace.ahead, foe.pace.ahead, 0.05, dt), left: ease(known?.speed.left ?? foe.pace.left, foe.pace.left, 0.05, dt) };
      const goes = known?.act === act && (t === null || t >= known.t - 0.05);
      // An act that was only seen for a moment is not worth leading over from: the one before it is.
      const last = known && (known.since < 0.03 && known.before ? known.before : { act: known.act, t: known.t });
      const now: Acting = goes ? { ...known, speed, t: t ?? known.t + dt, since: known.since + dt } : { act, speed, t: t ?? 0, since: 0, ...(last && { before: last }) };
      acting.set(foe.id, now);
      const at = { x: mix(foe.was.x, foe.x, k), y: mix(foe.was.y, foe.y, k) + (foe.mood === "held" ? lifted() : 0), z: mix(foe.was.z, foe.z, k) };
      // Whoever hangs in wait among harmless things is not given away.
      if (foe.mood === "rise" && !boss && !foe.own?.hangs) own.hoop([at.x, at.y + 0.03, at.z], tune.radius * 1.5, 0.09, EMBER, 1.4 + Math.sin(foe.t * 20) * 0.5, 18);
      if (hidden.has(foe.id)) {
        if (Math.hypot(at.x - eye[0], at.z - eye[2]) > 2) own.hoop([at.x, at.y + 0.03, at.z], tune.radius, 0.07, foe.mood === "windup" || foe.attack ? EMBER : AMBER, 1.4, 18);
        continue;
      }
      const moment: Moment = { ...now, time: dreamClock, seed: foe.id, way: foe.way, ...(boss && { phase: (now.phase = foe.own.phase), ...(foe.own.reach !== undefined && { reach: foe.own.reach }), ...(foe.own.pieces && { broken: (now.broken = Object.keys(foe.own.pieces).filter((name) => !(foe.own.pieces[name] > 0))) }) }) };
      herds.get(foe.who)?.add({ ...at, heading: foe.heading }, moment, Math.max(0, 1 - (struck.get(foe.id) ?? 1) / 0.09) * (boss ? 0.45 : 0.8));
    }
    for (const one of gone) {
      if (hidden.has(one.id)) continue;
      herds.get(one.who)?.add(one, { act: "death", t: one.t, ...(one.before && { before: one.before }), time: dreamClock, seed: one.id, way: one.way, speed: one.speed, ...(one.phase !== undefined && { phase: one.phase }), ...(one.broken && { broken: one.broken }) });
    }
    for (const herd of herds.values()) herd.show();
  };
  const showBolt = (bolt: Bolt, k: number): void => {
    const [x, y, z] = [mix(bolt.was.x, bolt.x, k), mix(bolt.was.y, bolt.y, k), mix(bolt.was.z, bolt.z, k)];
    if (bolt.kind === "ring") {
      // A ring of sound: a hoop of ember beads that widens as it comes.
      const wide = Math.min(bolt.r, 0.2 + bolt.t * 1.6);
      const heading = Math.atan2(bolt.vx, bolt.vz);
      for (let i = 0; i < 14; i++) {
        const round = (i / 14) * Math.PI * 2;
        own.box([x + Math.sin(round) * wide * Math.cos(heading), y + Math.cos(round) * wide, z - Math.sin(round) * wide * Math.sin(heading)], [wide * 0.46, 0.07, 0.07], i % 2 ? EMBER : AMBER, 2, [0, heading, -round]);
      }
      return;
    }
    const wide = bolt.r * 1.3;
    for (let i = 0; i < 3; i++) own.box([x, y, z], [wide, wide, wide], i ? EMBER : AMBER, 1.8, [bolt.t * 5 + i, bolt.t * 4 + i * 2, i]);
  };
  const showZone = (zone: Zone): void => {
    const near = Math.min(1, zone.t / Math.max(0.01, zone.warn));
    const on = zone.t >= zone.warn;
    const y = zone.y + 0.03;
    const glow = on ? 1.8 : 0.7 + near * 0.9;
    if (zone.r !== undefined) {
      own.hoop([zone.x, y, zone.z], zone.r, 0.09, EMBER, glow, Math.min(40, Math.ceil(zone.r * 9)));
      if (zone.inner !== undefined) own.hoop([zone.x, y, zone.z], zone.inner, 0.07, EMBER, glow, Math.min(36, Math.ceil(zone.inner * 9)));
      const least = zone.inner ?? 0;
      own.hoop([zone.x, y, zone.z], least + (zone.r - least) * (on ? 0.55 : near), on ? 0.3 : 0.06, on ? EMBER : AMBER, glow, 24);
      return;
    }
    const [hw, hd, turned] = [zone.hw ?? 0, zone.hd ?? 0, zone.turn ?? 0];
    const [c, s] = [Math.cos(turned), Math.sin(turned)];
    const at = (lx: number, lz: number): V3 => [zone.x + lx * c + lz * s, y, zone.z - lx * s + lz * c];
    for (const side of [-1, 1]) {
      own.box(at(side * hw, 0), [0.08, 0.03, hd * 2], EMBER, glow, [0, turned, 0]);
      own.box(at(0, side * hd), [hw * 2, 0.03, 0.08], EMBER, glow, [0, turned, 0]);
    }
    own.box(at(0, 0), [hw * 2 * (on ? 0.9 : near), 0.02, hd * 2 * (on ? 0.9 : near)], on ? EMBER : hex("#7a2a18"), on ? 1.1 : 0.5, [0, turned, 0]);
  };
  const showGifts = (): void => {
    giftCandles.clear();
    for (const [i, gift] of (level.gifts ?? []).entries()) {
      if (w.taken.has(i) || Math.hypot(gift.x - w.hero.x, gift.z - w.hero.z) > 40) continue;
      const y = gift.y + 0.75 + Math.sin(clock * 2.2 + i) * 0.08;
      const round = clock * 1.6 + i;
      if (gift.what === "star") {
        giftCandles.put(gift.x, y - 0.35, gift.z, round, clock, i);
      } else {
        const [cx, cz] = [Math.cos(round) * 0.1, -Math.sin(round) * 0.1];
        for (const side of [-1, 1]) {
          own.box([gift.x + cx * side, y + 0.09, gift.z + cz * side], [0.2, 0.2, 0.13], hex("#ff6a5a"), 1.5, [0, round, side * 0.78]);
          own.box([gift.x + cx * side * 0.6, y - 0.05, gift.z + cz * side * 0.6], [0.13, 0.3, 0.12], hex("#ff6a5a"), 1.5, [0, round, side * -0.7]);
        }
      }
      own.hoop([gift.x, gift.y + 0.03, gift.z], 0.42, 0.05, GOLD, 0.9, 12);
    }
    giftCandles.show();
  };
  const showFlying = (dt: number, eye: V3): void => {
    for (const bit of bits) {
      bit.t += dt;
      bit.v[1] -= bit.weight * dt;
      for (let i = 0; i < 3; i++) bit.at[i]! += bit.v[i]! * dt;
      if (bit.at[1] < bit.floor + 0.03 && bit.v[1] < 0 && bit.at[1] > bit.floor - 0.3) [bit.at[1], bit.v[1]] = [bit.floor + 0.03, Math.abs(bit.v[1]) * 0.35];
      const left = Math.max(0, 1 - bit.t / bit.lasts);
      // What flies past the lens would cover the picture.
      const wide = bit.size * Math.sqrt(left) * Math.min(1, Math.max(0, Math.hypot(bit.at[0] - eye[0], bit.at[1] - eye[1], bit.at[2] - eye[2]) - 0.7));
      own.box(bit.at, [wide * 1.7, wide * 0.6, wide * 0.6], bit.color, bit.color === DUST ? 0 : 1.5, [bit.t * bit.spin, bit.t * bit.spin * 0.7, 0]);
    }
    bits = bits.filter(({ t, lasts }) => t < lasts);
    for (const cluster of w.clusters) {
      const pulse = 1 + 0.3 * Math.sin(cluster.t * 36);
      own.box([cluster.x, cluster.y + 0.12, cluster.z], [0.22 * pulse, 0.22 * pulse, 0.22 * pulse], GOLD, 2.2, [cluster.t * 14, cluster.t * 11, 0]);
      own.box([cluster.x, cluster.y + 0.12, cluster.z], [0.28, 0.08, 0.08], AMBER, 2.4, [0, cluster.t * 18, cluster.t * 9]);
    }
    const [mx, my, mz] = him.made.muzzle();
    const muzzle: V3 = [mx, my + him.y, mz];
    const [lx, ly, lz] = him.made.muzzleLeft();
    const muzzleLeft: V3 = [lx, ly + him.y, lz];
    shotEffects.show(boxes, dt, muzzle, eye, pitch, yaw, w.hero.y, muzzleLeft);
  };
  const shadows = (k: number, y: number): void => {
    view.feet[0]!.w = w.hero.on || w.hero.leap ? y : -99;
    const nearest = w.foes.filter((foe) => foe.mood !== "rise" && !isAloft(foe)).sort((p, q) => Math.hypot(p.x - w.hero.x, p.z - w.hero.z) - Math.hypot(q.x - w.hero.x, q.z - w.hero.z));
    for (let i = 1; i < view.feet.length; i++) {
      const foe = nearest[i - 1];
      if (foe) view.feet[i]!.set(mix(foe.was.x, foe.x, k), mix(foe.was.z, foe.z, k), CREATURES[foe.who].shadow * 1.4, FOES[foe.who].tune.flies ? w.hero.y : foe.y);
      else view.feet[i]!.set(0, 0, 0, -99);
    }
  };

  let shown = "";
  const showNumbers = (): void => {
    const { hero } = w;
    const boss = bossHere();
    const stage = stageOf();
    const inScene = playing && stage?.staged !== null && stage?.staged !== undefined;
    root.toggleAttribute("data-scene", inScene);
    const upgradeKey = [...w.upgrades].sort().join("|");
    const diveState = hero.diving?.slowMo ? "active" : hero.diveBar >= DIVE_BAR.cost - 1e-9 ? "ready" : "charging";
    const now = [playing, w.part, inScene, stage?.bossTitled, stage?.bossPhase, Math.ceil(hero.health), hero.diveBar.toFixed(3), diveState, hero.weapon, hero.shots, hero.reloading > 0, hero.aiming, hero.lucidity.toFixed(2), Boolean(w.sight), Boolean(w.embrace), Boolean(w.angel), Boolean(w.stand), Boolean(w.blanket), Boolean(w.collapse), hero.bound > 0, boss?.who, Math.ceil(boss?.health ?? 0), boss?.own.form, boss?.own.between, Math.round(w.s), upgradeKey, Boolean(w.pendingChoices)].join();
    if (now === shown) return;
    shown = now;
    health.style.setProperty("--full", String(hero.health / TUNE.hero.health));
    diveBar.dataset.state = diveState;
    diveBar.style.setProperty("--full", String(hero.diveBar));
    diveFill.style.width = `${(hero.diveBar * 100).toFixed(2)}%`;
    for (const one of weapons) {
      const wName = one.dataset.weapon as WeaponName;
      one.toggleAttribute("data-held", wName === hero.weapon);
      one.toggleAttribute("data-upgraded", w.upgrades.has(wName));
    }
    cross.toggleAttribute("data-aim", hero.aiming);
    for (const spell of ["sight", "embrace", "angel", "stand", "blanket", "collapse"] as const) {
      cards[spell]?.toggleAttribute("data-ready", hero.lucidity >= SPELLS[spell].cost - 1e-6);
      cards[spell]?.toggleAttribute("data-on", w[spell] !== null);
      cards[spell]?.toggleAttribute("data-upgraded", w.upgrades.has(spell));
    }
    find("hand").toggleAttribute("data-bound", hero.bound > 0);
    [...trail.children].forEach((one, i) => {
      const [start, end] = [level.parts[i]!.at, level.parts[i + 1]?.at ?? level.parts[i]!.at + 30];
      (one as HTMLElement).style.setProperty("--full", String(i < w.part ? 1 : i > w.part ? 0 : Math.max(0.06, Math.min(1, (w.s - start) / (end - start)))));
    });
    bossBar.hidden = !boss || inScene;
    bossBar.toggleAttribute("data-titled", Boolean(stage?.bossTitled));
    if (stage?.bossPhase !== undefined) bossBar.dataset.phase = String(stage.bossPhase);
    trail.hidden = Boolean(boss) || inScene;
    if (!boss) return;
    const { title, marks, health: whole } = barOf(boss);
    const broken = isBetween(boss);
    bossBar.querySelector("b")!.textContent = title;
    bossBar.style.setProperty("--full", String(broken ? 0 : Math.max(0, boss.health / whole)));
    bossBar.querySelector("i")!.innerHTML = broken ? "" : marks.map((at) => `<u style="left:${at * 100}%"></u>`).join("");
    // A seal for every bar he is told of; it cracks as its bar is empty.
    const form = Number(boss.own.form ?? 0);
    const bars = FOES[boss.who].boss!.bars ?? [];
    bossBar.dataset.form = String(form);
    bossBar.querySelector("s")!.innerHTML = bars.map(({ secret }, i) => (secret && i > form ? "" : `<u${i < form || (i === form && broken) ? " data-cracked" : ""}></u>`)).join("");
  };
  /** The candles and the rounds, which move in every picture. */
  const showGlass = (dt: number): void => {
    const { hero } = w;
    const upgraded = w.upgrades.has(hero.weapon);
    const gun = weaponStats(hero.weapon, upgraded);
    candles.show(hero.lucidity, yaw, dt);
    ammo.show({ weapon: hero.weapon, upgraded, shots: hero.shots, most: gun.shots, loading: hero.reloading > 0 ? 1 - hero.reloading / gun.reload : null }, dt);
  };
  /** Red pointers around the crosshair to what is about to hurt him from outside the picture. */
  const showThreats = (eye: V3, fov: number, hero: { x: number; y: number; z: number }): void => {
    const wide = Math.atan(Math.tan((fov * Math.PI) / 360) * (window.innerWidth / window.innerHeight));
    const unseen = (x: number, z: number): boolean => Math.abs(turnTo(yaw, Math.atan2(x - eye[0], z - eye[2]))) > wide;
    const seen: { x: number; z: number; soon: number }[] = [];
    for (const foe of w.foes) {
      const { danger, tune } = FOES[foe.who];
      const soon = danger ? danger(foe) : foe.mood === "windup" ? tune.windup - foe.t : foe.mood === "lunge" && !tune.ranged ? 0 : null;
      if (soon !== null && soon < 1.6 && (hidden.has(foe.id) || unseen(foe.x, foe.z))) seen.push({ x: foe.x, z: foe.z, soon });
    }
    for (const bolt of w.bolts) {
      const [dx, dz] = [hero.x - bolt.x, hero.z - bolt.z];
      const fast = Math.hypot(bolt.vx, bolt.vz) || 1;
      const ahead = (dx * bolt.vx + dz * bolt.vz) / fast;
      if (ahead > 0 && Math.abs(dx * bolt.vz - dz * bolt.vx) / fast < bolt.r + 0.5 && unseen(bolt.x, bolt.z)) seen.push({ x: bolt.x, z: bolt.z, soon: ahead / fast });
    }
    seen.sort((p, q) => p.soon - q.soon);
    threats.forEach((threat, i) => {
      const one = seen[i];
      threat.hidden = !one;
      if (one) threat.style.rotate = `${-turnTo(yaw, Math.atan2(one.x - hero.x, one.z - hero.z))}rad`;
    });
  };

  const pace = createPace();
  let [lines, fixed] = [0, false];
  const fit = (): void => {
    if (fixed) return;
    const [width, height] = [window.innerWidth, window.innerHeight];
    const dense = Math.min(window.devicePixelRatio || 1, 2);
    const [wide, high] = [Math.max(2, Math.round(width * dense)), Math.max(2, Math.round(height * dense))];
    const most = Math.sqrt(Math.min(1, MAX_PIXELS / (wide * high)));
    lines = high * pace.scale * most;
    view.resize(wide, high, pace.scale * most, most);
  };
  window.addEventListener("resize", fit);
  fit();

  let [last, over] = [0, 0];
  let watch: CameraShot | null = null;
  /** One step of the rules, by the player's hands or the machine's. */
  const step = (): void => {
    const { hero } = w;
    const stage = stageOf();
    let orders: Orders;
    if (stage?.staged !== null && stage?.staged !== undefined) {
      orders = { ...STAND, yaw, pitch, eye: eyeAt(hero.x, camY, hero.z) };
    } else if (auto) {
      orders = steer(w, auto);
      yaw = turnTo(yaw, orders.yaw) + yaw;
      pitch = orders.pitch;
    } else {
      orders = {
        ahead: key("KeyW", "ArrowUp") - key("KeyS", "ArrowDown"), right: key("KeyD", "ArrowRight") - key("KeyA", "ArrowLeft"),
        yaw, pitch: pitch - lift(), eye: eyeAt(hero.x, camY, hero.z),
        aim: held.has("Mouse2"), fire: pulled > 0 || held.has("Mouse0"), dodge: leaps > 0, reload: loads, sprint: key("ShiftLeft", "ShiftRight") > 0,
        weapon: takes, cast: hero.dodging === null && !hero.leap && !hero.casting ? (wish?.spell ?? null) : null,
      };
    }
    const { fired } = w;
    diveBarBefore = hero.diveBar;
    advance(w, orders);
    loads = false;
    if (orders.cast) wish = null;
    takes = null;
    if (w.fired > fired || hero.reloading > 0) pulled = 0;
    if (hero.dodging !== null) leaps = 0;
    shotThisTick = false;
    lull = w.foes.length ? 0 : lull + STEP;
    for (const event of w.events.splice(0)) happen(event);
  };
  const frame = (dt: number, draw = true): void => {
    clock += dt;
    if (playing && !auto && !upgradeOpen && w.pendingChoices && w.pendingChoices.length > 0) {
      openUpgradeModal(w.pendingChoices, w.part);
    }
    const holdingUpgrade = w.pendingChoices !== null && !auto;
    const live = playing && !holdingUpgrade ? dt : 0;
    const simPace = divePaceOf(w.hero.diving);
    if (stop > 0) stop -= dt;
    else over += live * simPace;
    kick = ease(kick, 0, 0.055, dt);
    kickLeft = ease(kickLeft, 0, 0.055, dt);
    shake = ease(shake, 0, 0.07, dt);
    close = ease(close, w.hero.aiming ? 1 : 0, 0.045, dt);
    sprintCam = ease(sprintCam, w.hero.sprinting ? 1 : 0, 0.14, dt);
    // The finale's singer is taller than the other giants: lift the eye and pull back farther to keep the face in view.
    const giant = w.foes.find((foe) => FOES[foe.who].boss && FOES[foe.who].tune.tall >= 3.4 && Math.hypot(foe.x - w.hero.x, foe.z - w.hero.z) < 8 && (foe.x - w.hero.x) * Math.sin(yaw) + (foe.z - w.hero.z) * Math.cos(yaw) > 0);
    overhead = ease(overhead, w.foes.some((foe) => isOver(foe) && Math.hypot(foe.x - w.hero.x, foe.z - w.hero.z) < 7) ? 1 : 0, 0.16, dt);
    const operaGiant = giant !== undefined && level.name === "opera";
    const targetUp = 0.84 + (CAMERA.up - 0.84) * divePostureHeight(w.hero.diving) + (w.hero.diving?.y ?? 0) * 0.45 + (operaGiant ? 0.6 : 0) - overhead * OVERHEAD.down;
    camUp = ease(camUp, targetUp, 0.06, dt);
    zoomed = ease(zoomed, w.hero.weapon === "telescope" ? CAMERA.scope : CAMERA.aimed, 0.045, dt);
    // Before a giant the camera steps back, so that its head and arms stay in the picture.
    back = ease(back, giant ? CAMERA.back + (operaGiant ? 1.5 : 0) : 0, 0.3, dt);
    boom = mix(mix(CAMERA.boom, CAMERA.sprintBoom, sprintCam) + back, CAMERA.closer + back * 0.6, close) + overhead * OVERHEAD.back;
    const glance = live > 0 && !auto && !held.has("Mouse2") && clock - turnedAt > GLANCE.after ? drawn?.looks?.(w) : null;
    if (glance) yaw = ease(yaw, yaw + turnTo(yaw, headingTo(w.hero, glance)), GLANCE.ease, dt);
    leaps = Math.max(0, leaps - dt);
    pulled = Math.max(0, pulled - dt);
    // A card asked for in a leap is played when he lands.
    if (wish && !w.hero.leap && (wish.t -= dt) <= 0) wish = null;
    while (over >= STEP && playing && !holdingUpgrade) {
      over -= STEP;
      step();
      if (w.pendingChoices !== null && !auto) break;
    }
    const slowly = live * paceOf(w);
    dreamClock += slowly;
    const stage = stageOf();
    sounds.drag(playing ? paceOf(w) : 1);
    if (playing) music(stage?.song);
    for (const one of later) if ((one.t -= slowly) <= 0) one.run();
    later = later.filter(({ t }) => t > 0);
    for (const [id, silence] of silent) {
      if (w.foes.find((foe) => foe.id === id)?.mood === "windup") continue;
      silence();
      silent.delete(id);
    }
    const k = Math.min(1, over / STEP);
    const { hero } = w;
    for (const foe of w.foes) {
      const { tune, boss } = FOES[foe.who];
      if (!tune.heavy || tune.rooted || foe.mood === "rise" || SOUNDS_STEPS.has(foe.who)) continue;
      const tread = Math.floor(foe.way / (boss ? 1.9 : 1.5));
      if (tread !== (steps.get(foe.id) ?? 0) && isMoving(foe)) from("pursuer-step", foe);
      steps.set(foe.id, tread);
    }
    const at = { x: mix(hero.was.x, hero.x, k), y: mix(hero.was.y, hero.y, k), z: mix(hero.was.z, hero.z, k) };
    // Steps are climbed smoothly; whatever carries him, or a fall, takes the camera along at once.
    camY = Math.abs(at.y - camY) > 1.2 || !hero.on ? ease(camY, at.y, 0.03, dt) : ease(camY, at.y, 0.07, dt);
    if (Math.abs(at.y - camY) > 2.5) camY = at.y;
    for (const [id, t] of struck) {
      if (t > 0.2) struck.delete(id);
      else struck.set(id, t + dt);
    }
    for (const one of gone) one.t += slowly;
    gone = gone.filter(({ who, t }) => t < (CREATURES[who].acts.death?.seconds ?? 0));
    if (!draw) {
      for (const one of acting.values()) [one.t, one.since] = [one.t + slowly, one.since + slowly];
      bits = [];
      shotEffects.clear();
      return;
    }

    boxes.clear();
    spare.clear();
    const staged = stage?.staged ?? null;
    him.y = at.y;
    him.made.show(
      hero,
      at,
      kick,
      clock,
      live * simPace,
      staged !== null && stage?.stare ? stage.stare({ ...at, yaw: hero.yaw }, clock) : staged,
      { owned: w.upgrades, kickLeft, flash: level.name === "opera" ? (bossHere() ? 0.085 : 0.3) : 1 },
    );
    if (him.made.landed && hero.on) sounds.play("step", hero.dodging !== null ? 0.9 : hero.sprinting ? 0.72 : 0.5);
    const eye = eyeAt(at.x, camY, at.z, Math.max(dt, 1e-3));
    const [fx, fy, fz] = lookOf(yaw, pitch - lift());
    const follow: CameraShot = { eye: [...eye], at: [eye[0] + fx * 5, eye[1] + fy * 5, eye[2] + fz * 5], fov: mix(mix(CAMERA.fov, CAMERA.sprintFov, sprintCam) + (rise / TIGHT.rise) * TIGHT.wider + overhead * OVERHEAD.wider, zoomed, close) };
    const shot: CameraShot = watch ?? (staged !== null && stage?.shot ? stage.shot(follow) : follow);
    lens = shot;
    if (watch || staged !== null) hidden.clear();
    else {
      for (const foe of w.foes) {
        if (isOver(foe)) hidden.delete(foe.id);
        else hide(foe.id, foe, slim(foe.who), FOES[foe.who].tune.tall, shot.eye, at);
      }
      for (const one of gone) hide(one.id, one, slim(one.who) * 1.3, FOES[one.who].tune.tall, shot.eye, at);
    }
    showFoes(k, slowly, shot.eye);
    for (const bolt of w.bolts) if (!draws.has(bolt.kind)) showBolt(bolt, k);
    for (const zone of w.zones) if (!draws.has(zone.kind)) showZone(zone);
    if (!w.meet) showGifts();
    showFlying(live, shot.eye);
    const scene: Scene = {
      w, k, hero: { ...at, yaw }, eye: shot.eye, follow, clock, dream: dreamClock, dt: slowly,
      mover: (mover) => lerpPose(w.movers[mover]!.was, w.movers[mover]!.now, k),
    };
    if (moody > 0 && --moody === 0) setMood(view, place.mood);
    for (const one of scenery) one.show(scene);
    const victim = w.embrace && w.foes.find(({ id }) => id === w.embrace!.id);
    const extraVictim = w.embrace?.extraId != null ? w.foes.find(({ id }) => id === w.embrace!.extraId) : undefined;
    const extraHeld = extraVictim
      ? { x: extraVictim.x, z: extraVictim.z, height: Math.min(3, CREATURES[extraVictim.who].height), radius: FOES[extraVictim.who].tune.radius }
      : w.embrace?.extra
        ? { x: w.embrace.extra.x, z: w.embrace.extra.z, height: Math.min(3, CREATURES[w.embrace.extra.who].height), radius: FOES[w.embrace.extra.who].tune.radius }
        : null;
    const [px, py, pz] = him.made.palm();
    for (const spell of ["sight", "embrace", "angel", "stand", "blanket", "collapse"] as const) {
      const cast = w[spell];
      const one = spells[spell];
      const isUpgraded = cast?.upgraded ?? w.upgrades.has(spell);
      one.y = spell === "stand"
        ? (cast ? cast.y : (w.sanctuary ? w.sanctuary.y : at.y))
        : (spell === "sight" || spell === "blanket" || !cast ? at.y : cast.y);
      const duration = cast?.lasts ?? (isUpgraded ? UPGRADED_SPELLS[spell].lasts : SPELLS[spell].lasts);
      const chains = spell === "angel" && w.angel?.chains
        ? w.angel.chains.map((arc) => ({
            hop: arc.hop,
            from: [arc.from[0], arc.from[1] - one.y, arc.from[2]] as V3,
            to: [arc.to[0], arc.to[1] - one.y, arc.to[2]] as V3,
          }))
        : undefined;
      const sanctuary = spell === "stand" && w.sanctuary
        ? { x: w.sanctuary.x, z: w.sanctuary.z, t: w.sanctuary.t, lasts: w.sanctuary.lasts, radius: w.sanctuary.radius }
        : null;
      one.made.show(cast, {
        hero: { x: at.x, z: at.z, yaw }, palm: [px, py + him.y - one.y, pz], chest: him.made.chest(), eye: [shot.eye[0], shot.eye[1] - one.y, shot.eye[2]], clock, dt: live, pace: paceOf(w),
        held: victim ? { x: victim.x, z: victim.z, height: Math.min(3, CREATURES[victim.who].height), radius: FOES[victim.who].tune.radius } : null,
        upgraded: isUpgraded,
        duration,
        ...(chains && { chains }),
        ...(spell === "embrace" && { extraHeld }),
        ...(spell === "stand" && { sanctuary }),
        ...(spell === "blanket" && blanketPulseClock >= 0 && { pulseAt: blanketPulseClock }),
      });
    }
    boxes.show();
    spare.show();
    shadows(k, at.y);
    showNumbers();
    showGlass(dt);
    showThreats(shot.eye, shot.fov, at);
    const [sx, sy] = [Math.sin(clock * 71) * shake * 0.05, Math.sin(clock * 93) * shake * 0.05];
    him.made.setVisible(Math.hypot(shot.eye[0] - at.x, shot.eye[2] - at.z, shot.eye[1] - at.y - 1.5) > 0.75);
    view.draw({ ...shot, eye: [shot.eye[0] + sx, shot.eye[1] + sy, shot.eye[2]], at: [shot.at[0] + sx, shot.at[1] + sy, shot.at[2]] }, clock, 0);
  };
  let still = false;
  let lens: CameraShot | null = null;
  const tick = (now: number): void => {
    requestAnimationFrame(tick);
    const ms = last ? now - last : 16;
    last = now;
    if (still) return;
    frame(Math.min(0.1, ms / 1000));
    if (!document.hidden && ms < 400 && pace.frame(ms, lines > LEAST_LINES)) fit();
  };
  // The first pictures show the start of the level behind the veil.
  showVeil();
  requestAnimationFrame(tick);

  // For trying things out from the console, and for the scripts that film.
  Object.assign(window, {
    levels: {
      get w() {
        return w;
      },
      ready: true, begin, pause, held, frame, rules: RULES,
      /** The machine takes over; false gives it back. */
      auto(skill: keyof typeof SKILLS | false = "good") {
        auto = skill ? createPilot(w, SKILLS[skill], 5) : null;
      },
      weapon: (one?: WeaponName) => (one ? (takes = one) : w.hero.weapon),
      act: (one: WeaponAct) => him.made.act(one),
      look: (toYaw: number, toPitch: number) => ([yaw, pitch] = [toYaw, toPitch]),
      watch: (shot: CameraShot | null) => (watch = shot),
      eye: () => eyeAt(w.hero.x, w.hero.y, w.hero.z),
      /** Stops the page's own clock and paints pictures of this size only when asked. */
      film(width: number, height: number) {
        [still, fixed] = [true, true];
        view.resize(width, height, 1);
      },
      /** Lets it go on by so many seconds without drawing, unless `all` asks for it, and answers a picture of the end. */
      go(seconds: number, all = false): string {
        for (let i = Math.round(seconds * 60); i > 0; i--) frame(1 / 60, all || i <= 3);
        if (seconds <= 0) frame(0);
        return canvas.toDataURL("image/jpeg", 0.9);
      },
      /** Straight into the scene in which he meets the boss; the camera of any of its seconds. */
      meet: () => begin(level.parts.length - 1, true),
      score: () => scene_?.meet.plan.score ?? null,
      /** The camera of the last picture. */
      lens: () => lens,
      shotAt: (t: number, follow: CameraShot) => scene_?.meet.plan.shot(t, follow) ?? null,
      triangles: () => Object.fromEntries([...herds].map(([who, herd]) => [who, herd.triangles])),
      chooseUpgrade(id: UpgradeId): boolean {
        if (upgradeOpen) return pickUpgradeCard(id, true);
        const ok = chooseUpgrade(w, id);
        if (ok) {
          for (const event of w.events.splice(0)) happen(event);
          showNumbers();
        }
        return ok;
      },
      grantUpgrade(id: UpgradeId): boolean {
        const ok = grantUpgrade(w, id);
        if (ok) {
          for (const event of w.events.splice(0)) happen(event);
          showNumbers();
        }
        return ok;
      },
      offerUpgrades(choices?: UpgradeId[]): UpgradeId[] {
        const rolled = choices ? [...choices] : rollUpgradeChoices(w.upgrades, () => chance(w), 3);
        if (rolled.length === 0) return [];
        w.pendingChoices = rolled;
        openUpgradeModal(rolled, w.part);
        showNumbers();
        return rolled;
      },
    },
  });
}
