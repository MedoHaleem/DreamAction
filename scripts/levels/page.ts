import { DIVE_BAR, divePaceOf, HERO, type Orders, type V3 } from "../../src/arena/banisher";
import { type FirstSpell, isNew, paceOf, type Spell, SPELL_NAMES, SPELLS, UPGRADED_SPELLS, withCard } from "../../src/arena/cards";
import { rollUpgradeChoices, type UpgradeId, UPGRADES } from "../../src/arena/upgrades";
import { WEAPON_NAMES, type WeaponName, weaponStats } from "../../src/arena/weapons";
import { barOf, isBetween, kindOf, tuneOf } from "../../src/levels/bars";
import { fallWords, isFurther, type Mark, markOf } from "../../src/levels/fallen";
import { FOES } from "../../src/levels/foes";
import { isAloft, isMoving } from "../../src/levels/hits";
import { LEVELS } from "../../src/levels/index";
import { objectiveOf } from "../../src/levels/objective";
import { createPilot, type Pilot, SKILLS, steer } from "../../src/levels/pilot";
import { doingOf, type Meeting, sceneOf } from "../../src/levels/meet";
import { advance, chooseUpgrade, createWorld, grantUpgrade, RULES, swapCard } from "../../src/levels/play";
import { type Trial, trialOf } from "../../src/levels/trial";
import { type Bolt, chance, type Cluster, dangerOf, DRAPED, floorAt, type Foe, type FoeName, type FoeTune, type Happening, headingTo, type LevelName, STAND, STEP, type World, type Zone } from "../../src/levels/world";
import { isTooSoon } from "../../src/ui/dom";
import { keepSettings, recallSettings } from "../../src/ui/settings";
import { breathe, hex, PaintMesh, type Rgb } from "../../src/ui/campaign/town/mesh";
import { standIn } from "../../src/ui/campaign/town/people-view";
import { type CameraShot, ease, turnTo } from "../../src/ui/campaign/town/motion";
import { createPace } from "../../src/ui/campaign/town/pace";
import { createView } from "../../src/ui/campaign/town/view";
import { createBoxes } from "../arena/boxes";
import { createHerd, type Herd } from "../arena/creatures/herd";
import { type Before, fetched, type Moment } from "../arena/creatures/rig";
import { createGunman, type WeaponAct } from "../arena/gunman";
import { createAmmo } from "../arena/hud/ammo";
import { createCandles } from "../arena/hud/candles";
import { openGallery } from "../arena/hud/glass";
import { createShotEffects } from "../arena/shots";
import { type BoltSyncItem, type ClusterSyncItem, createCombatVfx, type ImpactBurstKind } from "../arena/vfx/combat";
import { createQuarksStage } from "../arena/vfx/pool";
import { createSounds, type Song } from "../arena/sound";
import { createAngel } from "../arena/spells/angel";
import { createBlanket } from "../arena/spells/blanket";
import { createCollapse } from "../arena/spells/collapse";
import { createEmbrace } from "../arena/spells/embrace";
import { createSight } from "../arena/spells/sight";
import type { SpellView } from "../arena/spells/spell";
import { createStand } from "../arena/spells/stand";
import { openDream } from "./campaign";
import { createGiftCandles } from "./candle";
import { CAMERA, createCamera, type Look } from "./camera";
import { CREATURES, EFFECTS, LEAPERS, SOUNDS_STEPS, tellsOf } from "./creatures";
import { goesOn } from "./cues";
import { artUrl, cardOn, createPicker, keysLine, placesOf } from "./hand";
import { greybox } from "./greybox";
import { MEETS } from "./meets";
import { type Met, playMeet } from "./meets/meet";
import { bakeField, mixMood, raise, type Raised, readyMood, setField, setMood, setSky, takeMood, wearMood } from "./mood";
import { tunesOf } from "./music";
import { createNewCards } from "./new-cards";
import { PLACES } from "./places";
import { fitGlass } from "./glass-fit";
import { createFallBar } from "./fall-bar";
import { createSettingsPanel } from "./settings-panel";
import { createToast } from "./toasts";
import { createThing, type Kit, lerpPose, quickOf, type Scene, type Shown, type Stage } from "./things";
import { createWaypoint } from "./waypoint";

/** One level as a page: `scripts/levels.html?level=train&part=0` opens it. It draws what `src/levels` decides. */

const LOOK = 0.0023;
/** Keys that count for as long as they are down. */
const WALKS: ReadonlySet<string> = new Set(["KeyW", "KeyA", "KeyS", "KeyD", "ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", "ShiftLeft", "ShiftRight"]);
const SPRINTS: ReadonlySet<string> = new Set(["ShiftLeft", "ShiftRight"]);
const POINTS: ReadonlySet<string> = new Set(["AltLeft", "AltRight"]);
/** How fast the camera turns by itself to what he should not miss, and how long after the mouse was moved. */
const GLANCE = { ease: 0.28, after: 0.6 } as const;
/** The share of his health from which the glass warns him. */
const LOW = 0.3;
const MAX_PIXELS = 2_600_000;
const LEAST_LINES = 420;
const [EMBER, AMBER, GOLD, DUST] = [hex("#ff4a22"), hex("#ffb02e"), hex("#ffd75e"), hex("#aab2cc")];
const mix = (a: number, b: number, k: number): number => a + (b - a) * k;
const backDir = (from: V3, to: V3): V3 => [from[0] - to[0], from[1] - to[1], from[2] - to[2]];

interface Acting {
  /** How far a boss's fight has gone, and which of its pieces are gone: its body may show it. */
  phase?: number;
  broken?: readonly string[];
  /** What its kind told of it last; it falls as it stood. */
  own?: unknown;
  /** Its numbers in the form it has. */
  tune: FoeTune;
  act: string;
  t: number;
  since: number;
  before?: Before;
  speed: { ahead: number; left: number };
  turning: number;
  surge: { ahead: number; left: number };
  heading: number;
  /** Metres it has gone in whatever direction. */
  trod?: number;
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
  trod?: number | undefined;
  phase?: number | undefined;
  broken?: readonly string[] | undefined;
  own?: unknown;
  tune: FoeTune;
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
  // Asked first: a night of the campaign that does not open still needs its way back to the town.
  const dream = openDream(root, name);
  let settings = recallSettings();
  /** Sizes and places on the glass, for this window and as he has set them. */
  const fitWords = (): void => {
    const { hud, menu, side, foot } = fitGlass(window.innerWidth, window.innerHeight, settings);
    for (const [is, value] of Object.entries({ "--hud": hud.toFixed(3), "--menu": menu.toFixed(3), "--text": String(settings.text), "--side": `${side.toFixed(1)}px`, "--foot": `${foot.toFixed(1)}px` })) root.style.setProperty(is, value);
    root.toggleAttribute("data-contrast", settings.contrast);
    root.toggleAttribute("data-gentle", settings.gentle);
  };
  window.addEventListener("resize", fitWords);
  fitWords();
  root.querySelector<HTMLDetailsElement>('[data-panel="controls"]')!.open = !settings.knows;
  const [made, { place: painted }, scene_] = await Promise.all([createView(), typeof name === "string" ? PLACES[name]() : { place: greybox(level) }, typeof name === "string" && level.meeting ? MEETS[name]?.() : undefined]);
  if (!made) throw new Error("This browser does not support WebGL 2.");
  const view = made;
  const place = grey ? greybox(level) : painted;

  // ---------- What there is to draw ----------

  readyMood(view);
  const [boxes, spare] = [createBoxes(view), createBoxes(view)];
  const quick = quickOf(spare);
  const own = quickOf(boxes);
  const vfxStage = createQuarksStage(view.vfx);
  const shotEffects = createShotEffects(undefined, view, vfxStage);
  const combatVfx = createCombatVfx(vfxStage);
  const onPageHide = (event: PageTransitionEvent): void => {
    if (event.persisted) return;
    window.removeEventListener("pagehide", onPageHide);
    shotEffects.dispose?.();
    combatVfx.clear();
    vfxStage.dispose();
  };
  window.addEventListener("pagehide", onPageHide);
  // The graphics card needs seconds for its shaders. It begins on each as soon as it is there, while the rest is built.
  const soon = async (more: Parameters<typeof view.rehearse>[0] = [], later = false): Promise<void> => {
    view.rehearse(more, (twin) => wearMood(view, twin), later);
    await breathe();
  };
  const person = standIn(view);
  await soon([...person.meshes, ...(place.early?.(view) ?? [])]);
  const him = await raise(view, () => createGunman(view));
  await soon();
  const built = place.build(level);
  view.elsewhere({ mesh: built.mesh, lamps: [], walls: [], river: false })(true);
  const xs = level.path.map(({ x }) => x);
  const zs = level.path.map(({ z }) => z);
  setField(view, bakeField(built.lamps, built.shades ?? [], built.bounds ?? [Math.min(...xs) - 16, Math.max(...xs) + 16, Math.min(...zs) - 16, Math.max(...zs) + 16], built.storeys));
  setMood(view, place.mood);
  await breathe();
  setSky(view, place.mood.sky);
  await breathe();
  await soon();
  const spells: Record<FirstSpell, Raised<SpellView>> = {
    sight: await raise(view, () => createSight(view, root)),
    embrace: await raise(view, () => createEmbrace(view, root)),
    angel: await raise(view, () => createAngel(view, root)),
    stand: await raise(view, () => createStand(view, root)),
    blanket: await raise(view, () => createBlanket(view, root)),
    collapse: await raise(view, () => createCollapse(view, root)),
  };
  // Nobody casts one in the first seconds, and together they take two: they are finished behind the title.
  await soon([], true);
  const kinds = new Set<FoeName>([...level.beats.flatMap(({ comes = [] }) => comes.map(({ who }) => who)), ...(level.calls ?? [])]);
  await Promise.all([...kinds].map((who) => fetched(CREATURES[who])));
  const herds = new Map<FoeName, Herd>();
  for (const who of kinds) {
    herds.set(who, createHerd(view, CREATURES[who], FOES[who].boss ? 2 : 12));
    await soon();
  }

  const sounds = createSounds(typeof name === "string" ? tunesOf(name) : undefined);
  const LOUD = { effects: 0.9, music: 0.5 } as const;
  const setLoud = (): void => sounds.setVolumes({ effects: LOUD.effects * settings.effects, music: LOUD.music * settings.music });
  setLoud();
  createSettingsPanel(find("settings"), settings, (now) => {
    // That he knows the keys is no setting of the panel's: it may have changed since the panel was made.
    settings = { ...now, knows: settings.knows };
    keepSettings(settings);
    fitWords();
    setLoud();
  });
  dream?.sound((off) => {
    sounds.mute(off);
    sounds.wake();
  });
  // A level may have lost its last parts since then.
  const stillOpen = dream?.from && dream.from.part < level.parts.length ? dream.from : null;
  let w: World = createWorld(level, { seed: Date.now() % 100_000, part: stillOpen?.part ?? firstPart, upgrades: stillOpen?.upgrades ?? dream?.upgrades ?? [], choices: stillOpen?.choices, hand: stillOpen?.hand });
  let [yaw, pitch] = [w.hero.yaw, 0.06];
  /** Steps have been played without a picture, by a test or a film. */
  let unseen = false;
  const from = (sound: string, at: { x: number; y?: number; z: number }, loud = 1, pace = 1): (() => void) => {
    const [dx, dz] = [at.x - w.hero.x, at.z - w.hero.z];
    const far = Math.hypot(dx, dz, (at.y ?? w.hero.y) - w.hero.y);
    const side = far > 0.3 ? -Math.sin(Math.atan2(dx, dz) - yaw) : 0;
    return sounds.play(sound, loud / (1 + (far / 7) ** 2), side * 0.7, paceOf(w) * pace);
  };
  let shake = 0;
  const burst = (at: V3, count: number, color: Rgb, fast: number, size: number, weight = 9): void => {
    const isDust =
      color === DUST ||
      (Math.abs(color[0] - DUST[0]) < 0.03 && Math.abs(color[1] - DUST[1]) < 0.03 && Math.abs(color[2] - DUST[2]) < 0.03);
    const kind: ImpactBurstKind = isDust ? (size >= 0.1 ? "slam" : "dust") : weight <= 2 && count >= 20 ? "fall" : "hit";
    const scale = Math.max(0.55, Math.min(1.85, (size / 0.08) * (0.75 + Math.min(1.5, fast / 6) * 0.25)));
    combatVfx.burst(at, kind, { color, scale, count: Math.max(4, Math.min(40, count)) });
  };
  const kit: Kit = {
    view, level, root, quick, vfx: vfxStage, burst, thing: (mesh: PaintMesh, most) => createThing(view, mesh, most),
    sound: (sound, at, loud, pace) => void from(sound, at, loud, pace),
    tune: from,
    thump: (sound, loud, pan) => void sounds.thump(sound, loud, pan),
    score: (sound, second) => void sounds.score(sound, second),
    shake: (much) => void (shake = Math.max(shake, much)),
    camera: (toYaw, toPitch, reset) => {
      [yaw, pitch] = [toYaw, toPitch];
      if (!reset) return;
      [kick, kickLeft] = [0, 0];
      camera.rest();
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
  await soon();
  const giftCandles = createGiftCandles(kit, Math.max(1, (level.gifts ?? []).filter(({ what }) => what === "star").length));
  const stageOf = (): Stage | null => met.reduce<Stage | null>((found, one) => found ?? one.stage(w), null) ?? drawn?.stage?.(w) ?? null;
  const scenery: Shown[] = drawn ? [drawn] : [];
  const draws = new Set<string>(drawn?.draws);
  for (const who of kinds) {
    const effects = EFFECTS[who]?.(kit);
    if (!effects) continue;
    scenery.push(effects);
    for (const one of effects.draws ?? []) draws.add(one);
  }
  const newCards = await createNewCards(kit);
  await soon();
  scenery.push(newCards);
  // The scene comes last, so that it has the last word on everything.
  const scenes = [[scene_?.meet, level.meeting], [scene_?.second, level.second]] as const;
  const met: readonly Met[] = scenes.flatMap(([meet, rules]) => (meet && rules ? [playMeet(kit, meet, rules)] : []));
  scenery.push(...met);
  takeMood(view);
  await view.warmUp();
  person.dispose();
  const { canvas } = view;
  root.prepend(canvas);

  // ---------- Numbers on the glass ----------

  const [veil, upgradeModal, health, diveBar, diveFill, shots, cross, mark, sting, banner, says, bossBar, trail, black, haze] = ["veil", "upgrade", "health", "dive-bar", "dive-fill", "shots", "cross", "mark", "sting", "banner", "says", "boss", "trail", "black", "haze"].map((one) => find(one)) as
    [HTMLElement, HTMLElement, HTMLElement, HTMLElement, HTMLElement, HTMLElement, HTMLElement, HTMLElement, HTMLElement, HTMLElement, HTMLElement, HTMLElement, HTMLElement, HTMLElement, HTMLElement];
  const perfect = find("perfect");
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
  const healthSays = find("health-says");
  /** When the awakenings were laid out: a shot or a change of weapon that was still under way chooses none. */
  let laidAt = 0;
  const upgradeKicker = upgradeModal.querySelector<HTMLElement>('[data-upgrade="kicker"]')!;
  const upgradeHeading = upgradeModal.querySelector<HTMLElement>('[data-upgrade="heading"]')!;
  const upgradeSub = upgradeModal.querySelector<HTMLElement>('[data-upgrade="sub"]')!;
  const upgradeCards = upgradeModal.querySelector<HTMLElement>('[data-upgrade="cards"]')!;
  const ROMAN = ["I", "II", "III", "IV", "V", "VI", "VII", "VIII", "IX", "X", "XI", "XII", "XIII", "XIV", "XV", "XVI", "XVII", "XVIII", "XIX", "XX"] as const;
  let upgradeOpen = false;
  let upgradePicking = false;
  let upgradeCloseTimer: number | null = null;
  let blanketPulseClock = -10;
  const threats = [...root.querySelectorAll<HTMLElement>('[data-part="threat"]')];
  const weapons = [...root.querySelectorAll<HTMLElement>("[data-weapon]")];
  const { cards, deal } = placesOf(root);
  const gallery = await openGallery();
  const [candles, ammo] = [createCandles(find("candles"), cards, gallery), createAmmo(shots, gallery)];
  trail.innerHTML = level.parts.map(({ name: title }) => `<i title="${title}"></i>`).join("");
  const [line, headline] = [createToast(says), createToast(banner)];
  const waypoint = createWaypoint(find("way"), find("objective"), (at) => {
    const { x, y, ahead } = view.project(at);
    return { x: x / canvas.width, y: y / canvas.height, ahead };
  });
  let playing = false;
  let auto: Pilot | null = null;
  let [clock, dreamClock] = [0, 0];
  const held = new Set<string>();
  let [pulled, loads, leaps] = [0, false, 0];
  let takes: WeaponName | null = null;
  let wish: { spell: Spell; t: number } | null = null;
  /** Seconds of play over all tries, and tries, for the end. */
  let [spent, tries] = [stillOpen?.spent ?? 0, stillOpen?.tries ?? 1];
  /** The furthest he came in each part before he fell there, for as long as this page is open. */
  const bests = new Map<number, Mark>();
  const showFall = createFallBar(find("fell"));
  const diveLabel = diveBar.querySelector<HTMLElement>(".dive-label")!;
  const usualLabel = diveLabel.textContent;
  let calmLabel = 0;
  /** Keeps what the campaign goes on from if this page closes now. */
  const reach = (seconds = spent + w.time, count = tries): void =>
    dream?.reach(w.part > 0 ? { part: w.part, upgrades: [...w.upgrades], ...(w.pendingChoices ? { choices: [...w.pendingChoices] } : {}), ...(w.hand.some(isNew) ? { hand: [...w.hand] } : {}), spent: Math.round(seconds), tries: count } : null);

  /** Swaps a card for another on its key, wherever that may be done now. */
  const swap = (spell: Spell): void => {
    // Over a night that is won lies the beginning of the next try.
    if (w.won !== null) w.hand = withCard(w.hand, spell);
    else if (!upgradePicking && swapCard(w, spell)) {
      for (const event of w.events.splice(0)) happen(event);
      reach();
    } else return;
    sounds.play("weapon-switch");
    showHand();
    if (!upgradeOpen) return;
    if (w.pendingChoices) dealUpgrades(w.pendingChoices);
    else {
      // He has everything that could have been offered with this hand.
      closeUpgradeModal();
      void grab();
    }
  };
  const [atBeginning, atAwakening] = [createPicker(find("deck"), swap), createPicker(upgradeModal.querySelector<HTMLElement>('[data-upgrade="deck"]')!, swap)];
  /** What he holds, wherever the page shows it. */
  const showHand = (): void => {
    deal(w.hand);
    find("keys").innerHTML = keysLine(w.hand);
    if (!playing && (w.won !== null ? w.over : w.time === 0)) atBeginning.show(w.hand, w.upgrades);
    else atBeginning.hide();
    if (upgradeOpen) atAwakening.show(w.hand, w.upgrades);
    showNumbers();
  };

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
    upgradeHeading.textContent = "Choose Your Awakening";
    upgradeSub.textContent = partInfo?.line ?? "Choose one awakened gift to carry into the night.";
    dealUpgrades(choices);
    upgradeModal.hidden = false;
    laidAt = performance.now();
    showHand();
    sounds.play("upgrade-open", 1.15);
  };
  const dealUpgrades = (choices: readonly UpgradeId[]): void => {
    // Those that stay on the table are not dealt again.
    const lay = new Map([...upgradeCards.querySelectorAll<HTMLElement>(".upgrade-card")].map((card) => [card.dataset.upgradeId, card]));
    if (upgradeModal.hidden) lay.clear();
    upgradeCards.replaceChildren(...choices.map((id, idx) => {
      const there = lay.get(id);
      if (there) return there;
      const def = UPGRADES[id];
      const card = document.createElement("button");
      card.type = "button";
      card.className = "upgrade-card";
      card.dataset.kind = def.kind;
      card.dataset.upgradeId = def.id;
      card.style.setProperty("--i", String(idx));
      card.innerHTML =
        `<div class="upgrade-top"><span class="upgrade-pill">${def.kind === "weapon" ? "Weapon Awakening" : "Card Awakening"}</span><kbd class="upgrade-key">${idx + 1}</kbd></div>` +
        `<div class="upgrade-art"><img src="${artUrl(def.art)}" alt="${def.name}" /></div>` +
        `<div class="upgrade-body"><span class="upgrade-base">${def.baseName}</span><h3 class="upgrade-title">${def.name}</h3><p class="upgrade-tagline">${def.tagline}</p><p class="upgrade-detail">${def.detail}</p></div>` +
        `<div class="upgrade-foot"><span><i class="awake"></i>Awaken<i class="awake"></i></span></div>`;
      card.addEventListener("click", ({ detail }) => {
        if (detail > 0 && isTooSoon(laidAt)) return;
        pickUpgradeCard(id);
      });
      return card;
    }));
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
  const bossHere = (): Foe | undefined => w.foes.find((foe) => kindOf(foe).boss);
  let song: Song | null = null;
  /** Its second form has a piece of its own where somebody has written one. */
  const theirs = typeof name === "string" && tunesOf(name).under ? (boss: Foe): Song => (boss.own.form ? "under" : "boss") : (): Song => "boss";
  const music = (override?: "calm" | "fight" | "boss" | null): void => {
    const boss = bossHere();
    const next: Song | null = override === "boss" && boss ? theirs(boss) : override !== undefined ? override : w.won !== null ? null : boss && !isBetween(boss) ? theirs(boss) : w.foes.length > 0 ? "fight" : song === "fight" && lull < 6 ? "fight" : "calm";
    if (next !== song) sounds.song((song = next));
  };
  let lull = 0;
  /** Begins the level from one of its parts, or, without one, goes on. After a fall it begins the part again. */
  const begin = (part?: number, meet: boolean | "second" = false): void => {
    if (part !== undefined || w.over) {
      closeUpgradeModal();
      const at = part ?? (w.won !== null ? 0 : w.part);
      const retryingPart = part === undefined && w.won === null;
      const keepUpgrades = retryingPart ? [...w.upgrades] : (dream?.upgrades ?? []);
      if (retryingPart) tries++;
      else [spent, tries] = [0, 1];
      // Whoever fell to the boss has seen how he arrives, and sees only the end of it.
      const seen = (scene: Meeting | undefined): boolean => retryingPart && scene !== undefined && w.meet?.plan !== scene && w.beats[scene.beat]!.begun !== null;
      const [knew, returned] = [seen(level.meeting) || (retryingPart && w.met), seen(level.second) || (retryingPart && w.returned)];
      w = createWorld(level, { seed: Date.now() % 100_000, part: at, met: knew, returned, meet, upgrades: keepUpgrades, hand: w.hand });
      [yaw, pitch] = [w.hero.yaw, 0.06];
      if (auto) auto = createPilot(w, auto.skill, Date.now() % 1000);
      [gone, later] = [[], []];
      shotEffects.clear();
      combatVfx.clear();
      vfxStage.clear();
      for (const map of [acting, struck, silent, steps, painAt]) map.clear();
      hidden.clear();
      [kick, kickLeft, blanketPulseClock] = [0, 0, -10];
      camera.jump(w.hero.y);
      hush();
      waypoint.hide();
      song = null;
      sounds.score("midnight", null);
    }
    sounds.wake();
    if (!settings.knows) {
      keepSettings((settings = { ...settings, knows: true }));
      root.querySelector<HTMLDetailsElement>('[data-panel="controls"]')!.open = false;
    }
    if (veil.contains(document.activeElement)) (document.activeElement as HTMLElement).blur();
    playing = true;
    showVeil();
    showHand();
  };
  const clockOf = (t: number): string => `${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, "0")}`;
  const goOn = find<HTMLButtonElement>("go-on");
  const anew = find<HTMLButtonElement>("anew");
  const list = find("parts");
  /** What gives up a run that still goes on asks once more: the first press only says so. */
  const surely = (button: HTMLButtonElement, loses: () => boolean, run: () => void): void => {
    let calm: number | null = null;
    const usual = button.textContent;
    const rest = (): void => {
      if (calm !== null) window.clearTimeout(calm);
      calm = null;
      button.textContent = usual;
      delete button.dataset.sure;
    };
    button.addEventListener("click", () => {
      if (calm === null && loses()) {
        button.dataset.sure = "";
        button.textContent = "Lose this run? Press again";
        calm = window.setTimeout(rest, 4000);
        return;
      }
      rest();
      run();
      void grab();
    });
  };
  const underWay = (): boolean => w.time > 0 && w.won === null;
  const bossButton = (scene: true | "second"): HTMLButtonElement => {
    const button = document.createElement("button");
    button.type = "button";
    // What the second form is called the fight itself tells.
    button.textContent = scene === true ? `Face ${[...kinds].map((who) => FOES[who].boss?.title).find(Boolean) ?? "the Boss"}` : "Face the Second Form";
    surely(button, underWay, () => begin(level.parts.length - 1, scene));
    return button;
  };
  list.replaceChildren(...level.parts.map(({ name: title }, i) => {
    const button = document.createElement("button");
    button.type = "button";
    button.textContent = `${i + 1}. ${title}`;
    surely(button, underWay, () => begin(i));
    return button;
  }), ...(level.meeting ? [bossButton(true)] : []), ...(level.second ? [bossButton("second")] : []));
  let veiledAt = -Infinity;
  const showVeil = (): void => {
    if (!playing && veil.hidden) veiledAt = performance.now();
    veil.hidden = playing;
    if (playing) return;
    if (!w.over || w.won !== null) showFall(null);
    showHand();
    const { name: title } = level.parts[w.part]!;
    veil.querySelector("h1")!.textContent = w.won !== null ? `${level.title} — Banished` : w.over ? `Fallen in ${title}` : w.time > 0 ? "Paused" : level.title;
    /** A dream that was left open, before he has gone on with it. */
    const waits = stillOpen !== null && w.part > 0 && w.time === 0;
    anew.hidden = !waits;
    find("about").textContent = waits ? `This dream is still open. You reached Section ${w.part + 1} of ${level.parts.length}: ${title}.` : w.won !== null ? `Cleared in ${clockOf(spent)} (${tries === 1 ? "first attempt" : `${tries} attempts`}).` : w.over ? `Press Enter to restart this section with full health and ${w.part === 0 ? "one Candle" : "two Candles"} lit.` : level.about;
    goOn.textContent = w.won !== null ? "Replay from Start" : w.over ? `Retry: ${title}` : w.time > 0 ? "Resume" : waits ? "Continue Dream" : "Begin";
    goOn.disabled = false;
    const names = Object.keys(LEVELS) as (keyof typeof LEVELS)[];
    const own = typeof name === "string" ? names.indexOf(name) : -1;
    const next = w.won !== null && own >= 0 && own + 1 < names.length ? LEVELS[names[own + 1]!] : undefined;
    const on = find<HTMLAnchorElement>("next");
    on.hidden = !next;
    if (next) [on.href, on.textContent] = [`?level=${next.name}`, `Next Night: ${next.title}`];
    const objective = w.time > 0 ? objectiveOf(w) : null;
    find("goal").hidden = !objective;
    find("goal-part").textContent = `Section ${w.part + 1} of ${level.parts.length}: ${title}`;
    find("goal-does").textContent = objective?.does ?? "";
    find("goal-says").textContent = objective?.says ?? "";
    dream?.veil(w);
    // Enter goes on, and Tab begins from there.
    [on, goOn].find((one) => !one.hidden)?.focus({ preventScroll: true });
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
    // The cards that were still on the table come first, and need the pointer.
    if (!w.pendingChoices) void grab();
  });
  // It is only offered while a dream is still open.
  surely(anew, () => true, () => begin(0));
  // Whoever still shoots, dives or skips as the screen comes up has not chosen anything on it.
  veil.addEventListener("keydown", (event) => {
    if (["Space", "Enter", "NumpadEnter"].includes(event.code) && (event.repeat || isTooSoon(veiledAt))) event.preventDefault();
  }, true);
  veil.addEventListener("click", (event) => {
    if (event.detail === 0 || !isTooSoon(veiledAt)) return;
    event.preventDefault();
    event.stopPropagation();
  }, true);
  document.addEventListener("pointerlockchange", () => {
    if (!document.pointerLockElement && playing && !auto && !upgradeOpen) pause();
  });
  window.addEventListener("blur", () => playing && !auto && !upgradeOpen && pause());
  window.addEventListener("keydown", (event) => {
    if (!playing) {
      if (!event.repeat && !event.ctrlKey && !event.altKey && !event.metaKey && !find("deck").hidden && atBeginning.press(event.code)) event.preventDefault();
      return;
    }
    if (upgradeOpen) {
      if (event.repeat || isTooSoon(laidAt)) return;
      if (!upgradePicking && w.pendingChoices) {
        const step = Number(event.code === "ArrowRight") - Number(event.code === "ArrowLeft");
        if (step) {
          const all = [...upgradeCards.querySelectorAll<HTMLElement>(".upgrade-card")];
          const at = all.indexOf(document.activeElement as HTMLElement);
          all[at < 0 ? 0 : (at + step + all.length) % all.length]?.focus();
          event.preventDefault();
          return;
        }
        const pickIdx = ["Digit1", "Digit2", "Digit3"].indexOf(event.code);
        if (pickIdx >= 0 && pickIdx < w.pendingChoices.length) {
          event.preventDefault();
          pickUpgradeCard(w.pendingChoices[pickIdx]!);
          return;
        }
        if (!event.ctrlKey && atAwakening.press(event.code)) {
          event.preventDefault();
          return;
        }
      }
      if (event.code === "Escape") event.preventDefault();
      return;
    }
    // With Alt the browser has uses of its own for the keys he walks and casts with: its menu, its address, the page before.
    if ((event.altKey || POINTS.has(event.code)) && event.code !== "F4") event.preventDefault();
    // Whoever holds a key while play goes on, or through a scene, walks at once.
    const latches = settings.sprintToggle && SPRINTS.has(event.code);
    if (WALKS.has(event.code) && !latches) held.add(event.code);
    if (event.repeat) return;
    if (latches && !held.delete("ShiftLeft")) held.add("ShiftLeft");
    const stage = stageOf();
    if (stage?.staged !== null && stage?.staged !== undefined) {
      if (["Space", "Enter"].includes(event.code)) stage.skip?.();
      if (event.code === "Escape") pause();
      event.preventDefault();
      return;
    }
    const weapon = WEAPON_NAMES[["Digit1", "Digit2", "Digit3", "Digit4", "Digit5", "Digit6"].indexOf(event.code)];
    if (weapon) takes = weapon;
    if (!latches) held.add(event.code);
    if (POINTS.has(event.code)) waypoint.call();
    if (event.code === "Space") leaps = 0.14;
    if (event.code === "KeyR") loads = true;
    const spell = cardOn(w.hand, event.code);
    if (spell && !event.ctrlKey) wish = { spell, t: 0.3 };
    if (event.code === "Escape") pause();
    if (["Space", "KeyR", "ArrowUp", "ArrowDown"].includes(event.code) && !event.ctrlKey) event.preventDefault();
  });
  window.addEventListener("keyup", (event) => {
    if (playing && POINTS.has(event.code)) event.preventDefault();
    if (!(settings.sprintToggle && SPRINTS.has(event.code))) held.delete(event.code);
  });
  canvas.addEventListener("mousedown", (event) => {
    if (!playing || upgradeOpen) return;
    if (!(event.button === 2 && settings.aimToggle && held.delete("Mouse2"))) held.add(`Mouse${event.button}`);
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
  window.addEventListener("mouseup", (event) => {
    if (!(event.button === 2 && settings.aimToggle)) held.delete(`Mouse${event.button}`);
  });
  canvas.addEventListener("contextmenu", (event) => event.preventDefault());
  window.addEventListener("mousemove", (event) => {
    if (!playing || auto || upgradeOpen) return;
    const stage = stageOf();
    if (stage?.staged !== null && stage?.staged !== undefined) return;
    const slow = LOOK * settings.look * (held.has("Mouse2") ? (w.hero.weapon === "telescope" ? 0.3 : 0.6) : 1) * (w.hero.draped > 0 ? DRAPED : 1);
    yaw -= event.movementX * slow;
    turnedAt = clock;
    pitch = Math.max(CAMERA.least, Math.min(CAMERA.most, pitch + event.movementY * slow * (settings.invert ? -1 : 1)));
  });
  const key = (...codes: string[]): number => Number(codes.some((code) => held.has(code)));

  /** Lines wait for one another: that of a beat comes at once, and what is said of a nightmare after it. `who` is null for a beat's. */
  interface Line {
    who: FoeName | null;
    text: string;
  }
  const waiting: Line[] = [];
  const told = new Set<string>();
  /** The one that is being read. */
  let reading: Line | null = null;
  const tellNow = (html: string, next: Line | null = null): void => {
    // Cut off before he can have read it, it comes again afterwards.
    if (reading && !line.isRead()) waiting.unshift(reading);
    reading = next;
    line.show(`<span>${html}</span>`);
  };
  const tellBeat = (text: string): void => {
    tellNow(text, { who: null, text });
    // What the beat before it said holds no longer.
    for (let i = waiting.length; i-- > 0; ) if (waiting[i]!.who === null) waiting.splice(i, 1);
  };
  const tellOf = (who: FoeName): void => {
    const text = FOES[who].says;
    if (!text || told.has(who)) return;
    told.add(who);
    waiting.push({ who, text });
  };
  /** Forgets what still waits: he is told it when the next of its kind comes. */
  const hush = (): void => {
    for (const { who } of waiting.splice(0)) if (who) told.delete(who);
    reading = null;
    line.hide();
    headline.hide();
  };
  /** Moves on what there is to read, only while he can read it: no pause, no choice of an upgrade, no scene and no name of a boss takes time from it. */
  const readOn = (dt: number): void => {
    while (!line.isOn() && waiting.length > 0) {
      const next = waiting.shift()!;
      if (next.who === null || w.foes.some(({ who }) => who === next.who)) {
        reading = next;
        line.show(`<span>${next.text}</span>`);
      } else told.delete(next.who);
    }
    line.step(dt);
    headline.step(dt);
  };

  // ---------- Camera ----------

  /** When the player last moved the mouse, on the clock that never slows. */
  let turnedAt = -9;
  const camera = createCamera({ ...(place.keeps && { keeps: place.keeps }), ...(place.giants && { giants: place.giants }), leapers: LEAPERS }, w.hero.y);
  /** How hard the weapons in his right and left hand kick, and how far that lifts his view. */
  let [kick, kickLeft] = [0, 0];
  const lift = (): number => Math.max(kick, kickLeft) * 0.016;
  const look = (): Look => ({ yaw, pitch: pitch - lift() });

  // ---------- What happens ----------

  /** Stable per-cluster IDs so bouncing bomblets keep continuous fuse trails across frames. */
  const clusterIds = new WeakMap<Cluster, number>();
  let nextClusterId = 1;
  const clusterIdOf = (cluster: Cluster): number => {
    let id = clusterIds.get(cluster);
    if (id === undefined) {
      id = nextClusterId++;
      clusterIds.set(cluster, id);
    }
    return id;
  };
  let gone: Gone[] = [];
  let later: { t: number; run: () => void }[] = [];
  const acting = new Map<number, Acting>();
  const struck = new Map<number, number>();
  const steps = new Map<number, number>();
  /** Sounds that last, and how to break them off. */
  const silent = new Map<number, () => void>();
  /** When each foe last cried out in pain, to keep rapid hits from stacking screams. */
  const painAt = new Map<number, number>();
  const pain = (id: number | null, at: { x: number; y?: number; z: number }, weak: boolean): void => {
    if (id === null) return;
    const foe = w.foes.find((one) => one.id === id);
    if (!foe) return;
    const isBoss = Boolean(FOES[foe.who].boss);
    const cool = isBoss ? (weak ? 0.55 : 1.1) : weak ? 0.18 : 0.34;
    const prev = painAt.get(id) ?? -Infinity;
    if (clock - prev < cool) return;
    painAt.set(id, clock);
    if (isBoss) from("boss-pain", at, weak ? 1.35 : 0.85);
    else if (weak) from("foe-pain-weak", at, 1.15);
    else from("foe-pain", at, 0.95);
  };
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
        gone.push({ who: event.who, id: event.id, x: event.x, y: event.y, z: event.z, heading: event.heading, way: event.way, t: 0, before: last, trod: last?.trod, phase: last?.phase, broken: last?.broken, own: last?.own, tune: last?.tune ?? FOES[event.who].tune, speed: last?.speed ?? { ahead: 0, left: 0 } });
      }
      acting.delete(event.id);
    }
    if (event.kind === "rise") tellOf(event.who);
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
            combatVfx.burst(link.to, "weak", { dir: backDir(link.from, link.to), color: hex("#7ce8ff"), scale: 0.85 });
          }
        }
        for (const { to, hit, id } of event.more) {
          const dir = backDir(event.from, to);
          if (hit === "stone") combatVfx.burst(to, "stone", { dir, scale: 0.72, count: 6 });
          else if (hit !== "air") {
            combatVfx.burst(to, hit === "weak" ? "weak" : "hit", { dir, color: hit === "weak" ? GOLD : AMBER, scale: hit === "weak" ? 0.92 : 0.78 });
            pain(id, { x: to[0], y: to[1], z: to[2] }, hit === "weak");
          }
          if (id !== null) struck.set(id, 0);
        }
        if (event.bounces) {
          let prev = event.to;
          for (const bounce of event.bounces) {
            const weak = bounce.hit === "weak";
            combatVfx.burst(bounce.to, "mirror", { dir: backDir(prev, bounce.to), color: weak ? hex("#f4fbff") : hex("#7ce8ff"), scale: weak ? 1.15 : 0.9 });
            from("mirror-bounce", { x: bounce.to[0], y: bounce.to[1], z: bounce.to[2] }, 1.1);
            pain(bounce.id, { x: bounce.to[0], y: bounce.to[1], z: bounce.to[2] }, weak);
            struck.set(bounce.id, 0);
            prev = bounce.to;
          }
        }
        const at = { x: event.to[0], y: event.to[1], z: event.to[2] };
        const hitDir = backDir(event.from, event.to);
        if (event.hit === "stone") {
          combatVfx.burst(event.to, "stone", { dir: hitDir, scale: 0.9 });
          from("stone", at);
        } else if (event.hit !== "air") {
          const weak = event.hit === "weak";
          const sparkColor = event.weapon === "mirror" ? (weak ? hex("#f4fbff") : hex("#7ce8ff")) : (weak ? GOLD : AMBER);
          const kind: ImpactBurstKind = event.weapon === "mirror" ? "mirror" : weak ? "weak" : "hit";
          combatVfx.burst(event.to, kind, { dir: hitDir, color: sparkColor, scale: weak ? 1.15 : 0.95 });
          from(weak ? "weak" : "hit", at, 1.2);
          pain(event.id, at, weak);
          showMark(event.hit);
          if (weak) stop = 0.03;
          if (event.id !== null) struck.set(event.id, 0);
        }
        return;
      }
      case "splash":
        from("toy-burst", event, 1.3);
        shotEffects.splash({ ...event, floorY: floorAt(w, event, 0.1), upgraded: w.upgrades.has("toy") });
        burst([event.x, event.y, event.z], w.upgrades.has("toy") ? 18 : 10, GOLD, w.upgrades.has("toy") ? 5.2 : 4.2, 0.09);
        shake = Math.max(shake, w.upgrades.has("toy") ? 0.72 : 0.55);
        return;
      case "cluster":
        from("cluster-pop", event, 1.25);
        shotEffects.splash({ x: event.x, y: event.y, z: event.z, radius: event.radius, floorY: floorAt(w, event, 0.1), upgraded: true });
        burst([event.x, event.y + 0.2, event.z], 14, GOLD, 4.4, 0.085);
        shake = Math.max(shake, 0.45);
        return;
      case "piece":
        from("boss-creak", event, 1.8);
        pain(event.id, event, true);
        from("stone", event, 1.6);
        burst([event.x, event.y, event.z], 34, AMBER, 6, 0.14, 1.5);
        shake = Math.max(shake, 1);
        stop = 0.06;
        return;
      case "bar":
        if (event.step === "breaks") {
          sounds.play("boss-fall", 1);
          pain(event.id, event, true);
          from("stone", event, 1.8);
          burst([event.x, event.y + 1.4, event.z], 60, GOLD, 7, 0.18, 1.6);
          shake = Math.max(shake, 1.8);
          stop = 0.1;
        } else if (!w.meet) {
          sounds.play("boss-rise");
          burst([event.x, event.y + 1.4, event.z], 40, AMBER, 5, 0.15, 1.5);
          shake = Math.max(shake, 0.8);
        }
        return;
      case "fall": {
        silent.get(event.id)?.();
        painAt.delete(event.id);
        const { boss } = FOES[event.who];
        if (event.by !== "embrace") combatVfx.burst([event.x, event.y + 0.8, event.z], "fall", { color: GOLD, scale: boss ? 1.8 : 1.1 });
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
      case "deflect":
        combatVfx.burst([event.x, event.y, event.z], "stone", { scale: 0.95 });
        from("armor-deflect", event, 1.05);
        return;
      case "bark": {
        const loud = event.tier === 1 ? 0.75 : event.tier === 2 ? 0.52 : 0.34;
        const soundName =
          event.bark === "flank" ? "foe-bark-flank" : event.bark === "answer" ? "foe-bark-answer" : "foe-bark-alert";
        from(soundName, event, loud);
        return;
      }
      case "attack": {
        const tellKind =
          /sweep|slash|rake|swipe|cut|whip|spin|whirl/i.test(event.attack)
            ? "sweep"
            : /leap|drop|charge|lunge|rush|pounce|jump|slam|stomp/i.test(event.attack)
              ? "leap"
              : /cast|toll|ring|pour|flood|spray|wave|beam|song|call|chime|vent|steam/i.test(event.attack)
                ? "cast"
                : "heavy";
        if (!event.blow) {
          const tellSound =
            tellKind === "sweep" ? "boss-tell-sweep" : tellKind === "leap" ? "boss-tell-leap" : tellKind === "cast" ? "boss-tell-cast" : "boss-creak";
          from(tellSound, event, 1.6);
          combatVfx.burst([event.x, event.y + 1.4, event.z], "bolt-pop", {
            color: tellKind === "cast" ? AMBER : EMBER,
            scale: tellKind === "leap" ? 1.3 : 1.0,
          });
          return;
        }
        const pan = -Math.sin(nextBit([event.x, event.y, event.z]) - yaw) * 0.4;
        const thumpLoud = tellKind === "leap" ? 1.0 : tellKind === "sweep" ? 0.85 : tellKind === "cast" ? 0.82 : 0.9;
        sounds.thump("pursuer-slam", thumpLoud, pan);
        if (tellKind === "sweep") from("slash", event, 1.05, 0.9);
        else if (tellKind === "leap") from("pursuer-charge", event, 0.85, 1.08);
        else if (tellKind === "cast") from("boss-tell-cast", event, 0.7, 0.82);
        combatVfx.burst([event.x, event.y + 0.1, event.z], "slam", { scale: tellKind === "leap" ? 1.45 : 1.2 });
        shake = Math.max(shake, tellKind === "leap" ? 1.25 : 1.0);
        return;
      }
      case "bolt":
        from(event.what === "thrown" ? "slash" : event.what === "broken" ? "weak" : "stone", event, event.what === "thrown" ? 0.7 : 1);
        if (event.what !== "thrown") combatVfx.burst([event.x, event.y, event.z], "bolt-pop", { color: event.what === "broken" ? GOLD : EMBER, scale: event.what === "broken" ? 1.1 : 0.95 });
        return;
      case "zone":
        from("stone", event, 1.2);
        return;
      case "hurt":
        him.made.struck(event);
        shake = Math.max(shake, 1);
        sounds.play("hurt");
        sting.getAnimations().forEach((animation) => animation.cancel());
        sting.animate([{ opacity: settings.gentle ? 0.3 : 0.85 }, { opacity: 0 }], 450);
        return;
      case "fell":
        sounds.play("hurt");
        black.animate([{ opacity: 1 }, { opacity: 0 }], 700);
        camera.jump(w.hero.y);
        yaw = w.hero.steady.yaw;
        return;
      case "over":
        sounds.song((song = null));
        sounds.play("over");
        sounds.sting("defeat");
        spent += w.time;
        reach(spent, tries + 1);
        {
          const [now, before] = [markOf(w), bests.get(w.part) ?? null];
          if (!before || isFurther(now, before)) bests.set(w.part, now);
          showFall(fallWords(now, before));
        }
        pause();
        return;
      case "won":
        spent += w.time;
        sounds.sting("victory");
        dream?.won();
        pause();
        return;
      case "part": {
        const { name: title, line: under } = level.parts[event.part]!;
        headline.show(`<b>${title}</b><span>${under}</span>`);
        if (w.time > 0.1) sounds.play("wave");
        reach();
        return;
      }
      case "beat":
        // What still stands there from before would lie over the boss's name when his scene is over.
        if (sceneOf(level, event.beat)) hush();
        if (event.says) tellBeat(event.says);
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
        } else if (event.spell === "moon") {
          sounds.play("dodge", 1.1, 0, 0.8);
          sounds.play("sight-in", 0.6, 0, 1.4);
        } else {
          sounds.play({
            angel: "angel-call", sight: "sight-in", blanket: "blanket-cast", collapse: "collapse-cast",
            walker: "sight-in", thread: "constellation-arc", catcher: "blanket-cast", lamp: "angel-call", sheep: "embrace-call",
            minutes: "sight-out", cranes: "embrace-call", wish: "angel-call", kite: "dodge", milk: "blanket-cast", musicbox: "sight-in",
          }[event.spell]);
        }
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
        reach();
        tellNow(`<i class="awake"></i>Awakened: ${UPGRADES[event.id].name}<i class="awake"></i>`);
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
      case "perfect":
        sounds.play("weak", 0.9, 0, 1.5);
        sounds.play("sight-in", 0.7, 0, 1.6);
        burst([event.x, event.y + 0.9, event.z], 18, GOLD, 4.2, 0.07, 1.5);
        stop = Math.max(stop, 0.05);
        perfect.getAnimations().forEach((animation) => animation.cancel());
        perfect.animate([{ opacity: settings.gentle ? 0.25 : 0.75 }, { opacity: 0 }], { duration: 480, easing: "ease-out" });
        pulseDiveBar();
        diveLabel.textContent = "Perfect Dive";
        diveBar.dataset.perfect = "";
        window.clearTimeout(calmLabel);
        calmLabel = window.setTimeout(() => {
          diveLabel.textContent = usualLabel;
          delete diveBar.dataset.perfect;
        }, 1300);
        return;
      case "diveLand":
        sounds.play("step", 1.1, 0, event.slowMo ? 0.65 : 1);
        combatVfx.burst([event.x, event.y + 0.08, event.z], "dust", { scale: 0.95 });
        shake = Math.max(shake, 0.35);
        return;
      case "own":
    }
  };

  // ---------- Picture ----------

  const hidden = new Set<number>();
  /** Between the eye and him only the middle of a giant counts: it should not vanish because its shoulder is in the way. */
  const slim = (who: FoeName, { radius }: FoeTune): number => radius * (FOES[who].boss ? 0.5 : 1);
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
      const { tune, boss } = kindOf(foe);
      const { act, t } = doingOf(foe, w);
      const known = acting.get(foe.id);
      const speed = { ahead: ease(known?.speed.ahead ?? foe.pace.ahead, foe.pace.ahead, 0.05, dt), left: ease(known?.speed.left ?? foe.pace.left, foe.pace.left, 0.05, dt) };
      const goes = known !== undefined && goesOn(known, act, t);
      // An act that was only seen for a moment is not worth leading over from: the one before it is.
      const last = known && (known.since < 0.03 && known.before ? known.before : { act: known.act, t: known.t, since: known.since, ...(known.since < 0.4 && known.before && { before: { act: known.before.act, t: known.before.t } }) });
      const spun = known ? Math.atan2(Math.sin(foe.heading - known.heading), Math.cos(foe.heading - known.heading)) / Math.max(dt, 1e-3) : 0;
      const carried = {
        heading: foe.heading, turning: ease(known?.turning ?? 0, Math.max(-9, Math.min(9, spun)), 0.12, dt),
        surge: { ahead: ease(known?.surge.ahead ?? 0, (speed.ahead - (known?.speed.ahead ?? speed.ahead)) / Math.max(dt, 1e-3), 0.1, dt), left: ease(known?.surge.left ?? 0, (speed.left - (known?.speed.left ?? speed.left)) / Math.max(dt, 1e-3), 0.1, dt) },
      };
      const now: Acting = goes ? { ...known, tune, speed, t: t ?? known.t + dt, since: known.since + dt, ...carried } : { act, tune, ...carried, speed, t: t ?? 0, since: 0, ...(last && { before: last }) };
      now.trod = (known?.trod ?? 0) + Math.hypot(speed.ahead, speed.left) * dt;
      now.own = tellsOf(foe, w, k);
      acting.set(foe.id, now);
      const at = { x: mix(foe.was.x, foe.x, k), y: mix(foe.was.y, foe.y, k) + (foe.mood === "held" ? lifted() : 0), z: mix(foe.was.z, foe.z, k) };
      // Whoever hangs in wait among harmless things is not given away.
      if (foe.mood === "rise" && !boss && !foe.own?.hangs && !foe.own?.hides) own.hoop([at.x, at.y + 0.03, at.z], tune.radius * 1.5, 0.09, EMBER, 1.4 + Math.sin(foe.t * 20) * 0.5, 18);
      if (hidden.has(foe.id)) {
        if (Math.hypot(at.x - eye[0], at.z - eye[2]) > 2) own.hoop([at.x, at.y + 0.03, at.z], tune.radius, 0.07, foe.mood === "windup" || foe.attack ? EMBER : AMBER, 1.4, 18);
        continue;
      }
      const { tune: _, ...shown } = now;
      const moment: Moment = { ...shown, time: dreamClock, seed: foe.id, way: foe.way, ...(boss && { phase: (now.phase = foe.own.phase), ...(foe.own.reach !== undefined && { reach: foe.own.reach }), ...(foe.own.pieces && { broken: (now.broken = Object.keys(foe.own.pieces).filter((name) => !(foe.own.pieces[name] > 0))) }) }) };
      herds.get(foe.who)?.add({ ...at, heading: foe.heading }, moment, Math.max(0, 1 - (struck.get(foe.id) ?? 1) / 0.09) * (boss ? 0.45 : 0.8));
    }
    for (const one of gone) {
      if (hidden.has(one.id)) continue;
      herds.get(one.who)?.add(one, { act: "death", t: one.t, ...(one.before && { before: one.before }), time: dreamClock, seed: one.id, way: one.way, speed: one.speed, ...(one.trod !== undefined && { trod: one.trod }), ...(one.phase !== undefined && { phase: one.phase }), ...(one.broken && { broken: one.broken }), own: one.own });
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
    const clusterItems: ClusterSyncItem[] = w.clusters.map((cluster) => ({
      id: clusterIdOf(cluster),
      pos: [cluster.x, cluster.y + 0.12, cluster.z],
      age: cluster.t,
    }));
    combatVfx.syncClusters(clusterItems);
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
      if (foe) view.feet[i]!.set(mix(foe.was.x, foe.x, k), mix(foe.was.z, foe.z, k), CREATURES[foe.who].shadow * 1.4, kindOf(foe).tune.flies ? w.hero.y : foe.y);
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
    const now = [playing, w.part, inScene, stage?.bossTitled, stage?.bossPhase, Math.ceil(hero.health), Math.ceil(hero.shield ?? 0), hero.diveBar.toFixed(3), diveState, hero.weapon, hero.shots, hero.reloading > 0, hero.aiming, hero.lucidity.toFixed(2), ...w.hand, ...w.hand.map((spell) => Boolean(w[spell])), hero.bound > 0, boss?.who, Math.ceil(boss?.health ?? 0), boss?.own.form, boss?.own.between, Math.round(w.s), upgradeKey, Boolean(w.pendingChoices)].join();
    if (now === shown) return;
    shown = now;
    health.style.setProperty("--full", String(hero.health / HERO.health));
    health.toggleAttribute("data-low", hero.health > 0 && hero.health <= HERO.health * LOW);
    healthSays.textContent = `${Math.ceil(hero.health)}${hero.health > 0 && hero.health <= HERO.health * LOW ? " Low" : ""}`;
    health.style.setProperty("--shield", String((hero.shield ?? 0) / HERO.health));
    diveBar.dataset.state = diveState;
    diveBar.style.setProperty("--full", String(hero.diveBar));
    diveFill.style.width = `${(hero.diveBar * 100).toFixed(2)}%`;
    for (const one of weapons) {
      const wName = one.dataset.weapon as WeaponName;
      one.toggleAttribute("data-held", wName === hero.weapon);
      one.toggleAttribute("data-upgraded", w.upgrades.has(wName));
    }
    cross.toggleAttribute("data-aim", hero.aiming);
    cross.toggleAttribute("data-shaken", hero.shaken > 0);
    for (const spell of w.hand) {
      cards[spell]?.toggleAttribute("data-ready", hero.lucidity >= SPELLS[spell].cost - 1e-6);
      cards[spell]?.toggleAttribute("data-on", w[spell] !== null);
      cards[spell]?.toggleAttribute("data-upgraded", w.upgrades.has(spell));
    }
    find("hand").toggleAttribute("data-bound", hero.bound > 0);
    haze.style.opacity = `${Math.min(1, hero.blurred / 0.5)}`;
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
    const bars = kindOf(boss).boss!.bars ?? [];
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
      const soon = dangerOf(foe, kindOf(foe), hero, { includeLunge: true });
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
      orders = { ...STAND, yaw, pitch, eye: camera.eye(w, look()) };
    } else if (auto) {
      orders = steer(w, auto);
      yaw = turnTo(yaw, orders.yaw) + yaw;
      pitch = orders.pitch;
    } else {
      orders = {
        ahead: key("KeyW", "ArrowUp") - key("KeyS", "ArrowDown"), right: key("KeyD", "ArrowRight") - key("KeyA", "ArrowLeft"),
        ...look(), eye: camera.eye(w, look()),
        aim: held.has("Mouse2"), fire: pulled > 0 || held.has("Mouse0"), dodge: leaps > 0, reload: loads, sprint: key("ShiftLeft", "ShiftRight") > 0,
        weapon: takes, cast: hero.dodging === null && !hero.leap && !hero.casting ? (wish?.spell ?? null) : null,
      };
    }
    // A sprint that was switched on ends where he stops.
    if (settings.sprintToggle && !auto && orders.ahead === 0 && orders.right === 0) held.delete("ShiftLeft");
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
    camera.ready(w, look(), dt);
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
    if (live > 0 && (stage?.staged ?? null) === null && !stage?.bossTitled) readOn(dt);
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
      const { tune, boss } = kindOf(foe);
      if (!tune.heavy || tune.rooted || foe.mood === "rise" || SOUNDS_STEPS.has(foe.who)) continue;
      const tread = Math.floor(foe.way / (boss ? 1.9 : 1.5));
      if (tread !== (steps.get(foe.id) ?? 0) && isMoving(foe)) from("pursuer-step", foe);
      steps.set(foe.id, tread);
    }
    const at = { x: mix(hero.was.x, hero.x, k), y: mix(hero.was.y, hero.y, k), z: mix(hero.was.z, hero.z, k) };
    camera.follow(w, at.y, dt);
    for (const [id, t] of struck) {
      if (t > 0.2) struck.delete(id);
      else struck.set(id, t + dt);
    }
    for (const one of gone) one.t += slowly;
    gone = gone.filter(({ who, t }) => t < (CREATURES[who].acts.death?.seconds ?? 0));
    if (!draw) {
      for (const one of acting.values()) [one.t, one.since] = [one.t + slowly, one.since + slowly];
      unseen = true;
      return;
    }
    // Nobody saw what was fired in the steps that were not drawn. Once is enough: emptying the effects is slow.
    if (unseen) {
      shotEffects.clear();
      combatVfx.clear();
      vfxStage.clear();
      unseen = false;
    }

    boxes.clear();
    spare.clear();
    const staged = stage?.staged ?? null;
    him.y = at.y;
    him.made.pale(Math.max(0, ...scenery.map((one) => one.pale?.(w) ?? 0)));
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
    const follow = camera.shot(w, look(), at, dt);
    const shot: CameraShot = watch ?? (staged !== null && stage?.shot ? stage.shot(follow) : follow);
    lens = shot;
    if (watch || staged !== null) hidden.clear();
    else {
      for (const foe of w.foes) {
        if (camera.isOver(foe)) hidden.delete(foe.id);
        else hide(foe.id, foe, slim(foe.who, tuneOf(foe)), tuneOf(foe).tall, shot.eye, at);
      }
      for (const one of gone) hide(one.id, one, slim(one.who, one.tune) * 1.3, one.tune.tall, shot.eye, at);
    }
    showFoes(k, slowly, shot.eye);
    const boltItems: BoltSyncItem[] = [];
    for (const bolt of w.bolts) {
      const hasCustom = draws.has(bolt.kind);
      if (bolt.by >= 0) {
        boltItems.push({
          id: bolt.id,
          kind: bolt.kind,
          by: bolt.by,
          pos: [mix(bolt.was.x, bolt.x, k), mix(bolt.was.y, bolt.y, k), mix(bolt.was.z, bolt.z, k)],
          vel: [bolt.vx, bolt.vy, bolt.vz],
          radius: bolt.kind === "ring" ? Math.min(bolt.r, 0.2 + bolt.t * 1.6) : bolt.r,
          age: bolt.t,
          hasCustomMesh: hasCustom,
        });
      } else if (!hasCustom) {
        // Static shootable goals (bolt.by < 0) without a custom renderer still draw via showBolt.
        showBolt(bolt, k);
      }
    }
    combatVfx.syncBolts(boltItems);
    for (const zone of w.zones) if (!draws.has(zone.kind)) showZone(zone);
    if (!w.meet) showGifts();
    showFlying(live, shot.eye);
    const scene: Scene = {
      w, k, hero: { ...at, yaw }, eye: shot.eye, follow, clock, dream: dreamClock, dt: slowly,
      mover: (mover) => lerpPose(w.movers[mover]!.was, w.movers[mover]!.now, k),
    };
    if (moody > 0 && --moody === 0) setMood(view, place.mood);
    const reached = him.made.palm();
    newCards.palm = [reached[0], reached[1] + him.y, reached[2]];
    for (const one of scenery) one.show(scene);
    combatVfx.update(live);
    vfxStage.update(live);
    const victim = w.embrace && w.foes.find(({ id }) => id === w.embrace!.id);
    const extraVictim = w.embrace?.extraId != null ? w.foes.find(({ id }) => id === w.embrace!.extraId) : undefined;
    const extraHeld = extraVictim
      ? { x: extraVictim.x, z: extraVictim.z, height: Math.min(3, CREATURES[extraVictim.who].height), radius: tuneOf(extraVictim).radius }
      : w.embrace?.extra
        ? { x: w.embrace.extra.x, z: w.embrace.extra.z, height: Math.min(3, CREATURES[w.embrace.extra.who].height), radius: FOES[w.embrace.extra.who].tune.radius }
        : null;
    const [px, py, pz] = him.made.palm();
    for (const spell of SPELL_NAMES) {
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
        held: victim ? { x: victim.x, z: victim.z, height: Math.min(3, CREATURES[victim.who].height), radius: tuneOf(victim).radius } : null,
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
    const [sx, sy] = [Math.sin(clock * 71) * shake * settings.shake * 0.05, Math.sin(clock * 93) * shake * settings.shake * 0.05];
    // Between two moons there is only light.
    const between = w.moon !== null && !w.moon.landed && hero.leap !== null;
    him.made.setVisible(!between && Math.hypot(shot.eye[0] - at.x, shot.eye[2] - at.z, shot.eye[1] - at.y - 1.5) > 0.75);
    view.draw({ ...shot, eye: [shot.eye[0] + sx, shot.eye[1] + sy, shot.eye[2]], at: [shot.at[0] + sx, shot.at[1] + sy, shot.at[2]] }, clock, 0);
    // Last: it stands where this picture has its place.
    waypoint.show(() => objectiveOf(w), live, [...POINTS].some((code) => held.has(code)));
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
  void view.rest();

  // For trying things out from the console, and for the scripts that film.
  const pictures = () => (w.meet && w.meet.plan === level.second ? scene_?.second : scene_?.meet);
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
      eye: () => camera.eye(w, look(), w.hero.y),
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
      /** Straight into the scene in which he meets the boss, or the second one; the camera of any of its seconds. */
      meet: (scene: true | "second" = true) => begin(level.parts.length - 1, scene),
      score: () => pictures()?.plan.score ?? null,
      /** The camera of the last picture. */
      lens: () => lens,
      shotAt: (t: number, follow: CameraShot) => pictures()?.plan.shot(t, follow) ?? null,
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
      /** Takes this card in place of its partner, as the picker does. */
      swapCard(spell: Spell): Spell[] {
        swap(spell);
        return [...w.hand];
      },
      cast: (spell: Spell) => void (wish = { spell, t: 0.3 }),
      grantUpgrade(id: UpgradeId): boolean {
        const ok = grantUpgrade(w, id);
        if (ok) {
          for (const event of w.events.splice(0)) happen(event);
          showNumbers();
        }
        return ok;
      },
      offerUpgrades(choices?: UpgradeId[]): UpgradeId[] {
        const rolled = choices ? [...choices] : rollUpgradeChoices(w.upgrades, () => chance(w), 3, w.hand);
        if (rolled.length === 0) return [];
        w.pendingChoices = rolled;
        openUpgradeModal(rolled, w.part);
        showNumbers();
        return rolled;
      },
    },
  });
}
