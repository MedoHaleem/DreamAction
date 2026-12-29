import * as THREE from "three";
import { hex, type Rgb } from "../../src/ui/campaign/town/mesh";
import { type CameraShot, clearance, ease, turnTo } from "../../src/ui/campaign/town/motion";
import { createPace } from "../../src/ui/campaign/town/pace";
import { createView } from "../../src/ui/campaign/town/view";
import { type Boxes, createBoxes } from "./boxes";
import { CREATURES } from "./creatures";
import { createHerd, type Herd } from "./creatures/herd";
import { type Moment } from "./creatures/rig";
import { DIVE_BAR, divePaceOf, divePostureHeight, HERO, lookOf, type Orders, STEP, type V3 } from "../../src/arena/banisher";
import { type FirstSpell as Spell, paceOf, SPELLS } from "../../src/arena/cards";
import { KINDS, PURSUER, RING } from "../../src/arena/kinds";
import { ATTACKS, BOSS, handAt, type Lane } from "../../src/arena/marionette-acts";
import { advance, type Block, createBossFight, createFight, createRun, type Event, type Fight, isMoving, type Ring, skipMidnight, TUNE } from "../../src/arena/fight";
import { doingOf } from "../../src/arena/shape";
import { arenaFloor, POST_SOLIDS } from "./floor";
import { WEAPON_NAMES, type WeaponName, WEAPONS } from "../../src/arena/weapons";
import { createGunman, type WeaponAct } from "./gunman";
import { isAloft } from "../../src/arena/marionette";
import { leftPalm } from "./creatures/marionette";
import { createBossEffects } from "./marionette/effects";
import { acrossFloor } from "./marionette/needles";
import { FIRST_HOUR, hourOf, MIDNIGHT, WAVES } from "../../src/arena/waves";
import { createGreatClock } from "./midnight/clock";
import { createMidnight, shotAt } from "./midnight/scene";
import { createAmmo } from "./hud/ammo";
import { createCandles } from "./hud/candles";
import { openGallery } from "./hud/glass";
import { createShotEffects } from "./shots";
import { createCombatVfx, type ImpactBurstKind, type RingSyncItem } from "./vfx/combat";
import { createQuarksStage } from "./vfx/pool";
import { createSounds } from "./sound";
import { createAngel } from "./spells/angel";
import { createBlanket } from "./spells/blanket";
import { createCollapse } from "./spells/collapse";
import { createEmbrace } from "./spells/embrace";
import { createSight } from "./spells/sight";
import type { SpellView } from "./spells/spell";
import { createStand } from "./spells/stand";

const SPELL_NAMES: readonly Spell[] = ["sight", "embrace", "angel", "stand", "blanket", "collapse"];

/** The grey arena as a page of its own: `scripts/arena.html` opens it. Nothing in the game leads here. */

const LOOK = 0.0023;
const CAMERA = { side: 0.62, up: 1.62, boom: 3.1, sprintBoom: 3.35, closer: 1.75, fov: 58, sprintFov: 64, aimed: 42, scope: 20, most: 0.95, least: -0.75 } as const;
const MAX_PIXELS = 2_600_000;
const LEAST_LINES = 420;

const GREY = hex("#d9d6cf");
const EMBER = hex("#ff4a22");
const AMBER = hex("#ffb02e");
const GOLD = hex("#ffd75e");
const WHITE = hex("#fff6dc");
const mix = (a: number, b: number, k: number): number => a + (b - a) * k;
const tint = (a: Rgb, b: Rgb, k: number): Rgb => [mix(a[0], b[0], k), mix(a[1], b[1], k), mix(a[2], b[2], k)];
const backDir = (from: V3, to: V3): V3 => [from[0] - to[0], from[1] - to[1], from[2] - to[2]];

export async function openArena(root: HTMLElement): Promise<void> {
  const view = await createView();
  if (!view) throw new Error("This browser does not support WebGL 2.");
  const boxes = createBoxes(view);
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
  const him = await createGunman(view);
  view.elsewhere(arenaFloor())(true);
  const herds: Record<string, Herd> = Object.fromEntries(["intruder", "teeth", "phone", "pursuer", "marionette"].map((name) => [name, createHerd(view, CREATURES[name]!, name === "marionette" ? 2 : 20)]));
  const spells: Record<Spell, SpellView> = {
    sight: createSight(view, root),
    embrace: createEmbrace(view, root),
    angel: createAngel(view, root),
    stand: createStand(view, root),
    blanket: createBlanket(view, root),
    collapse: createCollapse(view, root),
  };
  const bossEffects = createBossEffects(view, root);
  const greatClock = createGreatClock(view);
  const midnight = createMidnight(view, root);
  await view.warmUp();
  const { canvas } = view;
  root.prepend(canvas);

  const part = <T extends HTMLElement>(name: string): T => root.querySelector<T>(`[data-part="${name}"]`)!;
  const [veil, health, diveBar, diveFill, shots, score, cross, mark, sting] = ["veil", "health", "dive-bar", "dive-fill", "shots", "score", "cross", "mark", "sting"].map((name) => part(name)) as
    [HTMLElement, HTMLElement, HTMLElement, HTMLElement, HTMLElement, HTMLElement, HTMLElement, HTMLElement, HTMLElement];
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
  const threats = [...root.querySelectorAll<HTMLElement>('[data-part="threat"]')];
  const bossBar = part("boss");
  const weapons = [...root.querySelectorAll<HTMLElement>("[data-weapon]")];
  const cards = Object.fromEntries([...root.querySelectorAll<HTMLElement>("[data-card]")].map((card) => [card.dataset.card, card])) as Record<Spell, HTMLElement>;
  const gallery = await openGallery();
  const [candles, ammo] = [createCandles(part("candles"), cards, gallery), createAmmo(shots, gallery)];

  const sounds = createSounds();
  /** A sound from a place: quieter with the distance, and on the side it comes from. */
  const from = (name: string, x: number, z: number, loud = 1): (() => void) => {
    const [dx, dz] = [x - fight.hero.x, z - fight.hero.z];
    const far = Math.hypot(dx, dz);
    const side = far > 0.3 ? -Math.sin(Math.atan2(dx, dz) - yaw) : 0;
    return sounds.play(name, loud / (1 + (far / 7) ** 2), side * 0.7, paceOf(fight));
  };
  /** The run, midnight and what follows, grey blocks; and for trying things out, nightmares without end and the boss without its scene. */
  type Choice = "run" | "midnight" | "grey" | "endless" | "marionette";
  let choice: Choice = "grey";
  let fight: Fight = createFight(Date.now() % 100_000);
  let [yaw, pitch] = [0, 0.04];
  let playing = false;
  /** Seconds since the page opened, and the same for the nightmares, whose time Lucid Sight slows. */
  let [clock, dreamClock] = [0, 0];
  const held = new Set<string>();
  /** Pressed since the last step, so that a quick tap is never missed; seconds for which a shot and a dodge are still wanted when they had to wait. */
  let [pulled, loads, leaps] = [0, false, 0];
  /** The weapon he reaches for. */
  let takes: WeaponName | null = null;
  /** A card he wants to play, and for how much longer. */
  let wish: { spell: Spell; t: number } | null = null;

  // ---------- Controls ----------

  const release = (): void => {
    held.clear();
    [pulled, loads, leaps] = [0, false, 0];
    [wish, takes] = [null, null];
  };
  const pause = (): void => {
    playing = false;
    sounds.score("midnight", null);
    sounds.song("calm");
    release();
    if (document.pointerLockElement) document.exitPointerLock();
    showVeil();
  };
  /** `now` chooses a new fight; without it the last one goes on, or starts again. True and false stand for nightmares without end and grey blocks. */
  const begin = (now?: Choice | boolean): void => {
    if (fight.over || now !== undefined) {
      // Who fell at midnight tries again from there, and need not hear all twelve strokes again.
      const again = now === undefined && fight.run?.phase === "boss";
      if (now !== undefined) choice = now === true ? "endless" : now === false ? "grey" : now;
      else if (again && fight.won !== null) choice = "run";
      const seed = Date.now() % 100_000;
      if (choice === "marionette") fight = createBossFight(seed);
      else if (again && fight.won === null) fight = createRun(seed, WAVES.length, MIDNIGHT.rises);
      else if (choice === "run" || choice === "midnight") fight = createRun(seed, choice === "run" ? 0 : WAVES.length);
      else fight = createFight(seed, choice === "endless");
      // It comes down in front of him.
      if (choice !== "grey" && choice !== "endless") [yaw, pitch] = [0, -0.08];
      sounds.score("midnight", null);
      struckAt = null;
      for (const one of banner.getAnimations()) one.cancel();
      gone = [];
      later = [];
      steps.clear();
      acting.clear();
      hidden.clear();
      ringing.clear();
      struck.clear();
      painAt.clear();
      slammedLanes = new WeakSet();
      bossTrailTimer = 0;
      shotEffects.clear();
      combatVfx.clear();
      vfxStage.clear();
    }
    sounds.wake();
    if (fight.run?.phase !== "midnight") sounds.song(fight.boss ? "puppet" : "fight");
    else sounds.song(null);
    playing = true;
    showVeil();
  };
  /** When the great clock last struck, and how loudly. */
  let struckAt: { t: number; loud: number } | null = null;
  const skip = (): void => {
    // Not by the key that was still held down from the last wave.
    if (fight.run!.t < 0.6) return;
    sounds.score("midnight", null);
    skipMidnight(fight);
  };
  const HOURS = ["eight", "nine", "ten", "eleven", "twelve"];
  const banner = part("banner");
  const announce = (title: string, more: string): void => {
    banner.innerHTML = `<b>${title}</b><span>${more}</span>`;
    for (const one of banner.getAnimations()) one.cancel();
    banner.animate([{ opacity: 0, translate: "0 12px" }, { opacity: 1, translate: "0 0", offset: 0.14 }, { opacity: 1, translate: "0 0", offset: 0.78 }, { opacity: 0, translate: "0 -8px" }], { duration: 2900, easing: "ease-out" });
  };
  const showVeil = (): void => {
    veil.hidden = playing;
    if (playing) return;
    veil.querySelector("h1")!.textContent = fight.won !== null ? `The Marionette fell in ${Math.round((fight.run?.t ?? fight.time) - BOSS.ends)}s` : fight.over && fight.boss ? `The Marionette survived with ${Math.ceil(((fight.blocks[0]?.health ?? 0) / KINDS.marionette.health) * 100)}% health` : fight.over ? fight.run ? `Fallen at ${HOURS[fight.run.wave]} o'clock` : `${fight.felled} ${choice === "endless" ? "nightmares" : "blocks"} banished in ${Math.round(fight.time)}s` : fight.time > 0 ? "Paused" : "Until Midnight";
    goOn.hidden = fight.time === 0;
    goOn.textContent = !fight.over ? "Resume" : fight.boss && fight.won === null ? "Retry from Midnight" : "Retry";
  };
  const grab = async (): Promise<void> => {
    try {
      await canvas.requestPointerLock();
    } catch {
      // Refused, as shortly after Esc: the next click in the picture asks again.
    }
    if (!playing && document.pointerLockElement) document.exitPointerLock();
  };
  const [goOn, grey, nightmares, marionette] = ["go-on", "grey", "nightmares", "marionette"].map((name) => part<HTMLButtonElement>(name)) as [HTMLButtonElement, HTMLButtonElement, HTMLButtonElement, HTMLButtonElement];
  for (const [button, one] of [[goOn, undefined], [grey, "grey"], [nightmares, "run"], [marionette, "midnight"]] as const) {
    button.addEventListener("click", () => {
      begin(one);
      void grab();
    });
  }
  document.addEventListener("pointerlockchange", () => {
    if (!document.pointerLockElement && playing) pause();
  });
  window.addEventListener("blur", () => playing && pause());
  window.addEventListener("keydown", (event) => {
    if (event.repeat) return;
    if (!playing) return;
    if (fight.run?.phase === "midnight") {
      if (["Space", "Enter"].includes(event.code)) skip();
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
    if (!playing) return;
    held.add(`Mouse${event.button}`);
    if (event.button === 0) pulled = 0.3;
    if (document.pointerLockElement !== canvas) void grab();
  });
  let wheeled = 0;
  canvas.addEventListener("wheel", (event) => {
    event.preventDefault();
    // A trackpad sends many small turns for one.
    if (!playing || event.timeStamp - wheeled < 180 || event.deltaY === 0) return;
    wheeled = event.timeStamp;
    const at = WEAPON_NAMES.indexOf(takes ?? fight.hero.weapon);
    const n = WEAPON_NAMES.length;
    takes = WEAPON_NAMES[(at + (event.deltaY > 0 ? 1 : n - 1)) % n]!;
  }, { passive: false });
  window.addEventListener("mouseup", (event) => held.delete(`Mouse${event.button}`));
  canvas.addEventListener("contextmenu", (event) => event.preventDefault());
  window.addEventListener("mousemove", (event) => {
    if (!playing || fight.run?.phase === "midnight") return;
    // Through a glass the same movement of the hand turns him less.
    const slow = LOOK * (held.has("Mouse2") ? (fight.hero.weapon === "telescope" ? 0.3 : 0.6) : 1);
    yaw -= event.movementX * slow;
    pitch = Math.max(CAMERA.least, Math.min(CAMERA.most, pitch + event.movementY * slow));
  });
  const key = (...codes: string[]): number => Number(codes.some((code) => held.has(code)));

  // ---------- Camera ----------

  let [boom, close, sprintCam, camUp, kick, shake] = [CAMERA.boom as number, 0, 0, CAMERA.up as number, 0, 0];
  let zoomed: number = CAMERA.aimed;
  /** The kick of the weapon lifts the aim a little and lets it sink back. */
  const lift = (): number => kick * 0.016;
  const eyeAt = (x: number, z: number): V3 => {
    const [fx, fy, fz] = lookOf(yaw, pitch - lift());
    const side = CAMERA.side * mix(1, 0.82, close);
    const over: V3 = [x - Math.cos(yaw) * side, camUp, z + Math.sin(yaw) * side];
    const free = clearance(over, [over[0] - fx * boom, over[1] - fy * boom, over[2] - fz * boom], POST_SOLIDS);
    const far = Math.max(0.3, boom * free);
    return [over[0] - fx * far, Math.max(0.25, over[1] - fy * far), over[2] - fz * far];
  };

  // ---------- What flies about ----------

  /** Seconds since a block was last hit, to make it flash. */
  let struck = new Map<number, number>();
  /** What follows a moment after something happened, in the nightmares' own seconds, and only if that one is still there. */
  let later: { t: number; id: number; run: (block: Block) => void }[] = [];
  /** The Phones that ring before they send, and how to silence them. */
  const ringing = new Map<number, () => void>();
  /** When each nightmare last cried out in pain, to keep rapid hits from stacking screams. */
  const painAt = new Map<number, number>();
  const pain = (id: number | null, atX: number, atZ: number, weak: boolean, boss = false): void => {
    if (id === null) return;
    const block = fight.blocks.find((one) => one.id === id);
    if (!block || block.kind === "block") return;
    const isBoss = boss || block.kind === "marionette";
    const cool = isBoss ? (weak ? 0.55 : 1.1) : weak ? 0.18 : 0.34;
    const prev = painAt.get(id) ?? -Infinity;
    if (clock - prev < cool) return;
    painAt.set(id, clock);
    if (isBoss) from("boss-pain", atX, atZ, weak ? 1.35 : 0.85);
    else if (weak) from("foe-pain-weak", atX, atZ, 1.15);
    else from("foe-pain", atX, atZ, 0.95);
  };
  /** Stable per-ring IDs so Phone sonic rings keep continuous trails across frames. */
  const ringIds = new WeakMap<Ring, number>();
  let nextRingId = 1;
  const ringIdOf = (ring: Ring): number => {
    let id = ringIds.get(ring);
    if (id === undefined) {
      id = nextRingId++;
      ringIds.set(ring, id);
    }
    return id;
  };
  /** Tracks which Marionette needle lanes have already triggered their floor-slam eruption. */
  let slammedLanes = new WeakSet<Lane>();
  let bossTrailTimer = 0;
  /** Seconds for which the picture holds still after a good hit. */
  let stop = 0;
  const burst = (at: V3, kind: ImpactBurstKind, opts?: { dir?: V3; color?: Rgb; scale?: number; count?: number }): void => {
    combatVfx.burst(at, kind, opts);
  };
  const showMark = (kind: string): void => {
    mark.dataset.kind = kind;
    mark.getAnimations().forEach((animation) => animation.cancel());
    mark.animate([{ opacity: 1, scale: 1.25 }, { opacity: 1, scale: 1, offset: 0.4 }, { opacity: 0, scale: 1 }], kind === "fall" ? 380 : 220);
  };
  /** What the Marionette does, as heard and felt. */
  const befall = ({ what, blow, x, z }: Extract<Event, { kind: "boss" }>): void => {
    if (what in ATTACKS && !blow) {
      from("boss-creak", x, z, 1.8);
      return;
    }
    switch (what) {
      case "drop":
        sounds.thump("boss-land", 1.05, -Math.sin(Math.atan2(x - fight.hero.x, z - fight.hero.z) - yaw) * 0.35);
        burst([x, 0.12, z], "boss-snap", { scale: 1.35 });
        burst([x, 0.08, z], "slam", { scale: 1.25 });
        shake = Math.max(shake, 2);
        stop = 0.05;
        break;
      case "snap":
        sounds.play("boss-snap", 1.2);
        pain(fight.blocks.find((one) => one.kind === "marionette")?.id ?? null, x, z, true, true);
        burst([x, 1.4, z], "boss-snap", { scale: 1.25 });
        shake = Math.max(shake, 1);
        break;
      case "tangled":
        from("boss-tangled", x, z, 2);
        pain(fight.blocks.find((one) => one.kind === "marionette")?.id ?? null, x, z, true, true);
        burst([x, 1.0, z], "boss-snap", { scale: 0.95 });
        shake = Math.max(shake, 0.8);
        break;
      case "slump":
        from("boss-slump", x, z, 2);
        pain(fight.blocks.find((one) => one.kind === "marionette")?.id ?? null, x, z, true, true);
        break;
      case "lane":
        from("boss-strings", x, z, 1.5);
        shake = Math.max(shake, 0.5);
        break;
      case "snared":
        sounds.play("boss-snared");
        break;
      case "free":
        sounds.play("boss-free");
        break;
      case "embraced":
        from("embrace-burst", x, z, 1.8);
        break;
      default:
        from(`boss-${what}`, x, z, 2);
    }
  };
  let shotThisTick = false;
  let diveBarBefore: number = DIVE_BAR.max;
  /** Breaks off the sound of loading. */
  let loading: (() => void) | null = null;
  const happen = (event: Event): void => {
    switch (event.kind) {
      case "shot": {
        shotThisTick = true;
        kick = { lamplighter: 1, crescent: 1.9, telescope: 1.7, nightlight: 0.55, toy: 2.1, mirror: 1.25 }[event.weapon];
        him.act("fire");
        sounds.play(event.weapon === "lamplighter" ? "shot" : `${event.weapon}-shot`);
        shotEffects.fire(event);
        for (const { to, hit, id } of event.more) {
          const dir = backDir(event.from, to);
          if (hit === "stone") burst(to, "stone", { dir, scale: 0.72, count: 6 });
          else if (hit !== "air") {
            burst(to, hit === "weak" ? "weak" : "hit", { dir, color: hit === "weak" ? GOLD : AMBER, scale: hit === "weak" ? 0.92 : 0.78 });
            pain(id, to[0], to[2], hit === "weak");
            if (id !== null) struck.set(id, 0);
          }
        }
        if (event.bounces?.length) {
          let prev = event.to;
          for (const bounce of event.bounces) {
            const weak = bounce.hit === "weak";
            burst(bounce.to, "mirror", { dir: backDir(prev, bounce.to), color: weak ? hex("#f4fbff") : hex("#7ce8ff"), scale: weak ? 1.15 : 0.9 });
            from("mirror-bounce", bounce.to[0], bounce.to[2], 1.15);
            pain(bounce.id, bounce.to[0], bounce.to[2], weak);
            struck.set(bounce.id, 0);
            prev = bounce.to;
          }
        }
        const hitDir = backDir(event.from, event.to);
        if (event.hit === "stone") {
          burst(event.to, "stone", { dir: hitDir, scale: 0.9 });
          from("stone", event.to[0], event.to[2]);
        } else if (event.hit !== "air") {
          const weak = event.hit === "weak";
          const sparkColor = event.weapon === "mirror" ? (weak ? hex("#f4fbff") : hex("#7ce8ff")) : (weak ? GOLD : AMBER);
          const kind: ImpactBurstKind = event.weapon === "mirror" ? "mirror" : weak ? "weak" : "hit";
          burst(event.to, kind, { dir: hitDir, color: sparkColor, scale: weak ? 1.15 : 0.95 });
          from(weak ? "weak" : "hit", event.to[0], event.to[2], 1.2);
          pain(event.id, event.to[0], event.to[2], weak);
          showMark(event.hit);
          if (weak) stop = 0.03;
          if (event.id !== null) struck.set(event.id, 0);
        }
        break;
      }
      case "splash":
        from("toy-burst", event.x, event.z, 1.35);
        shotEffects.splash(event);
        burst([event.x, Math.max(0.25, event.y), event.z], "hit", { color: GOLD, scale: 1.15, count: 14 });
        shake = Math.max(shake, 0.45);
        break;
      case "fall":
        ringing.get(event.id)?.();
        painAt.delete(event.id);
        if (event.by === "shot" && event.who !== "marionette") burst([event.x, 0.8, event.z], "fall", { color: GOLD, scale: event.who === "teeth" ? 0.85 : 1.15 });
        if (event.who === "block") burst([event.x, 0.7, event.z], "stone", { color: GREY, scale: 1.1 });
        // A shape of gold takes the place of a nightmare that is embraced; the Marionette dies its own death.
        else if (event.by !== "embrace" || event.who === "marionette") gone.push({ who: event.who, id: event.id, x: event.x, z: event.z, heading: event.heading, way: event.way, t: 0, before: acting.get(event.id), speed: acting.get(event.id)?.speed ?? { ahead: 0, left: 0 }, up: event.by === "embrace" ? lifted() : 0 });
        acting.delete(event.id);
        if (event.who === "marionette") {
          sounds.song(null);
          sounds.play("boss-fall", 1.2);
        }
        from(event.by === "embrace" ? "embrace-burst" : "fall", event.x, event.z, event.by === "embrace" ? 1.6 : 1.2);
        showMark("fall");
        if (diveBarBefore < DIVE_BAR.max - 1e-6) pulseDiveBar();
        stop = 0.05;
        break;
      case "windup":
        from("windup", event.x, event.z, 1.3);
        if (event.who === "phone") ringing.set(event.id, from("phone-ring", event.x, event.z, 1.4));
        if (event.who === "teeth") from("teeth-chatter", event.x, event.z);
        break;
      case "hurt":
        shake = 1;
        him.struck(event);
        sounds.play("hurt");
        sting.getAnimations().forEach((animation) => animation.cancel());
        sting.animate([{ opacity: 0.85 }, { opacity: 0 }], 450);
        break;
      case "over":
        sounds.play("over");
        sounds.sting("defeat");
        pause();
        break;
      case "won":
        sounds.song(null);
        sounds.sting("victory");
        pause();
        break;
      case "boss":
        befall(event);
        break;
      case "wave":
        announce(`${HOURS[event.wave]![0]!.toUpperCase()}${HOURS[event.wave]!.slice(1)} o'clock`, `Wave ${event.wave + 1} of ${WAVES.length}`);
        sounds.play("wave");
        break;
      case "hour":
        struckAt = { t: clock, loud: 0.4 };
        sounds.play("hour", 1.1);
        shake = Math.max(shake, 0.5);
        break;
      case "midnight":
        sounds.song(null);
        release();
        break;
      case "staged":
        [yaw, pitch] = [0, -0.08];
        [boom, close, sprintCam, camUp, kick] = [CAMERA.boom, 0, 0, CAMERA.up, 0];
        break;
      case "strike": {
        const loud = event.nth === 12 ? 1 : 0.45 + event.nth * 0.03;
        struckAt = { t: clock, loud };
        sounds.thump(event.nth === 12 ? "twelve" : "strike", event.nth === 12 ? 1.1 : 0.7 + event.nth * 0.02);
        shake = Math.max(shake, event.nth === 12 ? 2.6 : 0.3 + event.nth * 0.05);
        break;
      }
      case "boss-fight":
        [yaw, pitch] = [0, -0.08];
        sounds.song("puppet");
        break;
      case "rise":
        if (event.who === "marionette") sounds.play("boss-rise");
        else from("rise", event.x, event.z, 0.9);
        break;
      case "lunge": {
        if (event.who === "teeth") {
          later.push({ t: 0.3, id: event.id, run: ({ x, z }) => from("teeth-bite", x, z, 1.2) }); // the jaws close when it lands
          break;
        }
        ringing.delete(event.id);
        if (event.who === "pursuer" && event.slams) {
          later.push({
            t: 0.12, id: event.id, run: ({ x, z, heading: facing }) => {
              from("pursuer-slam", x, z, 1.2);
              burst([x + Math.sin(facing) * PURSUER.slamAhead, 0.1, z + Math.cos(facing) * PURSUER.slamAhead], "slam", { scale: 1.2 });
              shake = Math.max(shake, 0.8);
            },
          });
          break;
        }
        from({ block: "dodge", intruder: "slash", phone: "phone-blast", pursuer: "pursuer-charge", marionette: "slash" }[event.who], event.x, event.z, 1.2);
        break;
      }
      case "empty":
        if (!shotThisTick) him.act("empty");
        break; // the shot itself is heard; the click comes when he pulls again
      case "reload":
        if (fight.hero.shots === 0 && fight.hero.weapon !== "telescope") sounds.play("empty");
        him.act("reload", WEAPONS[fight.hero.weapon].reload);
        loading = sounds.play(fight.hero.weapon === "lamplighter" ? "reload" : `${fight.hero.weapon}-reload`);
        break;
      case "loaded":
        break;
      case "switch":
        loading?.();
        sounds.play("weapon-switch");
        break;
      case "cast":
        candles.cast(event.spell);
        if (event.spell === "embrace") from("embrace-call", event.x, event.z, 1.6);
        else if (event.spell === "angel") sounds.play("angel-call");
        else if (event.spell === "sight") sounds.play("sight-in");
        else if (event.spell === "stand") {
          sounds.play("stand-cast");
          shake = Math.max(shake, 0.55);
        } else if (event.spell === "blanket") sounds.play("blanket-cast");
        else if (event.spell === "collapse") sounds.play("collapse-cast");
        break;
      case "land":
        // Heard as strongly from across the arena: it shakes the whole floor.
        sounds.thump("angel-land", 1.15, -Math.sin(Math.atan2(event.x - fight.hero.x, event.z - fight.hero.z) - yaw) * 0.35);
        shake = 2.4;
        stop = 0.07;
        break;
      case "collapse-burst":
        sounds.thump("collapse-burst", 1.05, -Math.sin(Math.atan2(event.x - fight.hero.x, event.z - fight.hero.z) - yaw) * 0.35);
        shake = Math.max(shake, 1.4);
        stop = 0.04;
        break;
      case "closed":
        from("embrace-close", event.x, event.z, 1.4);
        break;
      case "sight-ends":
        sounds.play("sight-out");
        break;
      case "blanket-ends":
        sounds.play("blanket-end");
        break;
      case "fizzle":
        sounds.play("fizzle", 0.8);
        if (event.why === "lucidity") candles.sputter();
        cards[event.spell as Spell].animate([{ translate: "0" }, { translate: "-6px" }, { translate: "6px" }, { translate: "0" }], 180);
        break;
      case "dive":
        loading?.();
        sounds.play("dodge", 1, 0, event.slowMo ? 0.78 : 1);
        break;
      case "diveLand":
        sounds.play("step", 1.1, 0, event.slowMo ? 0.65 : 1);
        burst([event.x, 0.08, event.z], "dust", { scale: 0.95 });
        shake = Math.max(shake, 0.35);
        break;
      default:
        sounds.play(event.kind);
    }
  };

  // ---------- Picture ----------

  const [place, tilt, size, all] = [new THREE.Matrix4(), new THREE.Matrix4(), new THREE.Matrix4(), new THREE.Matrix4()];
  const turn = new THREE.Euler();
  /** A box standing in a block's own metres. */
  const piece = (own: Boxes, base: THREE.Matrix4, [x, y, z]: V3, [w, h, d]: V3, color: Rgb, glow = 0): void =>
    own.add(all.multiplyMatrices(base, size.makeScale(w, h, d).setPosition(x, y, z)), color, glow);

  /** Those that stand between the camera and him, where they would cover him or what he aims at. */
  const hidden = new Set<number>();
  const hide = (id: number, x: number, z: number, radius: number, eye: V3, own: { x: number; z: number }): void => {
    const [fx, fz] = [Math.sin(yaw), Math.cos(yaw)];
    const [dx, dz] = [x - eye[0], z - eye[2]];
    const deep = dx * fx + dz * fz;
    const [hx, hz] = [own.x - eye[0], own.z - eye[2]];
    const his = hx * fx + hz * fz;
    const long = Math.hypot(hx, hz) || 1;
    // How far beside the line to him, and beside the line to the crosshair. It stays away a little longer than it came, so as not to flicker.
    const beside = Math.min(Math.abs(dx * hz - dz * hx) / long, Math.abs(dx * fz - dz * fx));
    const covers = deep > -0.6 && deep < his - 0.25 && beside < radius + (hidden.has(id) ? 0.45 : 0.35);
    if (covers || Math.hypot(dx, dz) < radius + 0.65) hidden.add(id);
    else hidden.delete(id);
  };
  const showBlock = (block: Block, k: number, flat: boolean, eyeNow: V3): void => {
    const { mood, t, id } = block;
    const [x, z] = [mix(block.was.x, block.x, k), mix(block.was.z, block.z, k)];
    const { block: own } = TUNE;
    if (mood === "rise") {
      // A red light on the floor says where, and then it comes up.
      const grown = Math.min(1, t / own.rise);
      place.makeRotationY(block.heading).setPosition(x, 0.02, z);
      piece(boxes, place, [0, 0, 0], [1.5 * (1 - grown * 0.4), 0.02, 1.5 * (1 - grown * 0.4)], EMBER, 1.2 + Math.sin(t * 20) * 0.5);
      if (grown < 0.6) return;
    }
    if (flat) {
      if (Math.hypot(x - eyeNow[0], z - eyeNow[2]) < 2) return;
      const warns = mood === "windup" || mood === "lunge";
      place.makeRotationY(block.heading).setPosition(x, 0.02, z);
      piece(boxes, place, [0, 0, 0], [0.8, 0.02, 0.8], warns ? EMBER : AMBER, warns ? 2 : 0.8);
      return;
    }
    let [lean, tall, wide, hot] = [0, 1, 1, 0];
    const bob = Math.abs(Math.sin(fight.time * 9 + id)) * 0.09;
    let high = mood === "chase" ? bob : 0;
    if (mood === "rise") high = -1.9 * (1 - (t / own.rise - 0.6) / 0.4);
    if (mood === "windup") {
      const wound = Math.min(1, t / 0.3);
      [lean, tall, wide, hot] = [-0.38 * wound, 1 + 0.16 * wound, 1 - 0.06 * wound, 0.6 + 0.4 * (t / own.windup)];
    }
    if (mood === "lunge") [lean, tall, wide, hot] = [0.62, 0.86, 1.12, 1];
    if (mood === "rest") [lean, tall] = [0.26 * (1 - t / own.rest), 0.92];
    if (mood === "flinch") lean = -0.3 * (1 - t / own.flinch);
    if (mood === "stagger") [lean, tall] = [-0.5 * Math.max(0, 1 - t / own.stagger) + 0.08 * Math.sin(t * 26) * (1 - t / own.stagger), 0.94];
    const since = struck.get(id) ?? 1;
    const lit = Math.max(0, 1 - since / 0.09);
    const hurt = 1 - block.health / own.health;
    place.makeRotationY(block.heading).setPosition(x, high, z);
    place.multiply(tilt.makeRotationFromEuler(turn.set(lean, 0, 0)));
    const skin = tint(tint(GREY, hex("#8a7f86"), hurt * 0.7), EMBER, Math.min(1, hot * 1.3));
    const shine = lit > 0 ? 1.6 * lit + 0.3 : hot > 0 ? 0.35 + hot * 0.7 : 0;
    const body = lit > 0 ? tint(skin, WHITE, lit) : skin;
    piece(boxes, place, [0, 0.72 * tall, 0], [0.72 * wide, 1.16 * tall, 0.6 * wide], body, shine);
    piece(boxes, place, [0, 0.98 * tall, 0.31 * wide], [0.5, 0.09, 0.04], hot > 0 ? WHITE : EMBER, 1.6);
    const beat = 1 + 0.07 * Math.sin(fight.time * 7 + id);
    piece(boxes, place, [0, 1.55 * tall, 0], [0.31 * beat, 0.31 * beat, 0.31 * beat], lit > 0 ? WHITE : AMBER, 1.5);
  };

  interface Acting {
    act: string;
    t: number;
    /** Seconds it has been seen in this act. */
    since: number;
    before?: { act: string; t: number };
    /** Its speed, smoothed: what leans into it does not snap upright when it stops. */
    speed: { ahead: number; left: number };
  }
  /** Which act each one is in, since when, and the one before; and those that are burning away. */
  const acting = new Map<number, Acting>();
  let gone: { who: string; id: number; x: number; z: number; heading: number; way: number; t: number; up: number; speed: Acting["speed"]; before?: { act: string; t: number } | undefined }[] = [];
  /** How far Embrace has lifted the one it holds. */
  const lifted = (): number => (fight.embrace && spells.embrace.lifts?.(fight.embrace.t)) || 0;
  const showNightmares = (k: number, dt: number, eye: V3): void => {
    for (const herd of Object.values(herds)) herd.clear();
    for (const block of fight.blocks) {
      if (block.kind === "block") continue;
      const { act, t } = doingOf(block, isMoving(block));
      const known = acting.get(block.id);
      const speed = {
        ahead: ease(known?.speed.ahead ?? block.pace.ahead, block.pace.ahead, 0.05, dt),
        left: ease(known?.speed.left ?? block.pace.left, block.pace.left, 0.05, dt),
      };
      // The rules say how far an act has come; a second blow starts the same one again.
      const goes = known?.act === act && (t === null || t >= known.t - 0.05);
      // An act that was only seen for a moment is not worth leading over from: the one before it is.
      const last = known && (known.since < 0.03 && known.before ? known.before : { act: known.act, t: known.t });
      const now: Acting = goes ? { ...known, speed, t: t ?? known.t + dt, since: known.since + dt } : { act, speed, t: t ?? 0, since: 0, ...(last && { before: last }) };
      acting.set(block.id, now);
      const [x, z] = [mix(block.was.x, block.x, k), mix(block.was.z, block.z, k)];
      // The Marionette brings warnings of its own.
      if (block.kind !== "marionette" && (block.mood === "rise" || hidden.has(block.id))) {
        const warns = block.mood !== "chase" && block.mood !== "rest";
        const wide = KINDS[block.kind].radius * (block.mood === "rise" ? 2.6 : 1.5);
        // Right beneath the camera a mark would fill the picture; the red pointer warns of that one.
        if (block.mood !== "rise" && Math.hypot(x - eye[0], z - eye[2]) < 2) continue;
        place.makeRotationY(block.heading).setPosition(x, 0.02, z);
        piece(boxes, place, [0, 0, 0], [wide, 0.02, wide], warns ? EMBER : AMBER, warns ? 1.6 : 0.8);
        if (block.mood !== "rise") continue;
      }
      const moment: Moment = { ...now, time: dreamClock, seed: block.id, way: block.way, ...(fight.boss && { reach: fight.boss.reach, phase: fight.boss.phase }) };
      if (block.kind === "marionette") {
        bossMoment = moment;
        if (hidden.has(block.id)) continue;
      }
      herds[block.kind]!.add({ x, y: block.mood === "held" ? lifted() : 0, z, heading: block.heading }, moment, Math.max(0, 1 - (struck.get(block.id) ?? 1) / 0.09) * 0.8);
    }
    for (const one of gone) {
      one.t += dt;
      if (hidden.has(one.id)) continue;
      herds[one.who]!.add({ x: one.x, y: one.up, z: one.z, heading: one.heading }, { act: "death", t: one.t, ...(one.before && { before: one.before }), time: dreamClock, seed: one.id, way: one.way, speed: one.speed, ...(fight.boss && { phase: fight.boss.phase }) });
    }
    gone = gone.filter(({ who, t }) => t < (CREATURES[who]!.acts.death?.seconds ?? 0));
    for (const herd of Object.values(herds)) herd.show();
    // Phone sonic rings: pulsing 3D HDR acoustic hoops & spark wakes via three.quarks.
    const ringItems: RingSyncItem[] = fight.rings.map((ring) => ({
      id: ringIdOf(ring),
      pos: [mix(ring.was.x, ring.x, k), RING.up, mix(ring.was.z, ring.z, k)],
      heading: ring.heading,
      radius: Math.min(RING.radius, 0.2 + ring.t * 1.6),
      age: ring.t,
    }));
    combatVfx.syncRings(ringItems);
  };

  let bossMoment: Moment | null = null;
  const showBoss = (k: number, dt: number, eye: V3, own: { x: number; z: number }): void => {
    const { boss, hero } = fight;
    const block = fight.blocks.find(({ kind }) => kind === "marionette") ?? null;
    if (!boss) {
      bossEffects.show(null);
      return;
    }
    const at = block ? { x: mix(block.was.x, block.x, k), z: mix(block.was.z, block.z, k) } : boss.target;
    let palm: V3 = [at.x, 2, at.z];
    if (block && bossMoment) {
      const [x, y, z] = leftPalm(bossMoment);
      const [sin, cos] = [Math.sin(block.heading), Math.cos(block.heading)];
      palm = [at.x + x * cos + z * sin, y, at.z - x * sin + z * cos];
    }
    bossEffects.show({ boss, block, at, palm, k, eye, clock: dreamClock, dt, hero: { ...own, tangled: hero.tangled, bound: hero.bound } });
    // Trigger HDR metallic-crimson spark & dust eruptions the exact moment needle lanes stab the floor.
    for (const lane of boss.lanes) {
      if (lane.t >= ATTACKS.strings.falls && !slammedLanes.has(lane)) {
        slammedLanes.add(lane);
        const [fromDist, untilDist] = acrossFloor(lane);
        const span = untilDist - fromDist;
        const [sin, cos] = [Math.sin(lane.heading), Math.cos(lane.heading)];
        for (let i = 0; i < 4; i++) {
          const d = fromDist + ((i + 0.5) / 4) * span;
          combatVfx.burst([lane.x + sin * d, 0.06, lane.z + cos * d], "needle-slam", { scale: 1.0 });
        }
      }
    }
    if (dt > 0) {
      bossTrailTimer += dt;
      if (bossTrailTimer >= 0.035) {
        bossTrailTimer = 0;
        if (boss.snare && !boss.snare.caught) {
          const { snare } = boss;
          combatVfx.bossTrail(
            [mix(snare.was.x, snare.x, k), ATTACKS.snare.up, mix(snare.was.z, snare.z, k)],
            [Math.sin(snare.heading) * ATTACKS.snare.speed, 0, Math.cos(snare.heading) * ATTACKS.snare.speed],
            1.0,
          );
        }
        if (block && block.attack === "hand") {
          const far = handAt(block.at ?? 0, boss.reach);
          if (far !== null) {
            const sign = (block.at ?? 0) < ATTACKS.hand.back[0] ? 1 : -1;
            const [sin, cos] = [Math.sin(block.heading), Math.cos(block.heading)];
            combatVfx.bossTrail([at.x + sin * far, 1.2, at.z + cos * far], [sin * 12 * sign, 0, cos * 12 * sign], 1.15);
          }
        }
      }
    }
  };

  const showFlying = (dt: number, eye: V3): void => {
    shotEffects.show(boxes, dt, him.muzzle(), eye, pitch, yaw, 0);
  };

  const shadows = (k: number): void => {
    // There is room for eight soft shadows, and the first is his.
    const nearest = [...fight.blocks].filter((block) => block.mood !== "rise" && !isAloft(block)).sort((p, q) => Math.hypot(p.x - fight.hero.x, p.z - fight.hero.z) - Math.hypot(q.x - fight.hero.x, q.z - fight.hero.z));
    for (let i = 1; i < view.feet.length; i++) {
      const block = nearest[i - 1];
      if (block) view.feet[i]!.set(mix(block.was.x, block.x, k), mix(block.was.z, block.z, k), KINDS[block.kind].radius * 1.5, 0);
      else view.feet[i]!.set(0, 0, 0, 0);
    }
  };

  let shown = "";
  const showNumbers = (): void => {
    const { hero, felled, time } = fight;
    const { run } = fight;
    const left = run ? run.queue.length + fight.blocks.length : 0;
    root.toggleAttribute("data-scene", run?.phase === "midnight");
    const diveState = hero.diving?.slowMo ? "active" : hero.diveBar >= DIVE_BAR.cost - 1e-9 ? "ready" : "charging";
    const now = [run?.phase, run?.wave, left, Math.ceil(hero.health), hero.diveBar.toFixed(3), diveState, hero.weapon, hero.shots, hero.reloading > 0, felled, Math.floor(time), hero.aiming, hero.lucidity.toFixed(2), Boolean(fight.sight), Boolean(fight.embrace), Boolean(fight.angel), Boolean(fight.stand), Boolean(fight.blanket), Boolean(fight.collapse), hero.bound > 0, fight.boss?.phase, Math.ceil(fight.blocks[0]?.health ?? 0)].join();
    if (now === shown) return;
    shown = now;
    health.style.setProperty("--full", String(hero.health / HERO.health));
    diveBar.dataset.state = diveState;
    diveBar.style.setProperty("--full", String(hero.diveBar));
    diveFill.style.width = `${(hero.diveBar * 100).toFixed(2)}%`;
    for (const one of weapons) one.toggleAttribute("data-held", one.dataset.weapon === hero.weapon);
    cross.toggleAttribute("data-aim", hero.aiming);
    for (const spell of SPELL_NAMES) {
      cards[spell].toggleAttribute("data-ready", hero.lucidity >= SPELLS[spell].cost - 1e-6);
      cards[spell].toggleAttribute("data-on", fight[spell] !== null);
    }
    bossBar.hidden = !fight.boss || run?.phase === "midnight";
    // The scene's own title still stands there.
    bossBar.toggleAttribute("data-titled", run?.phase === "boss" && fight.won === null && run.t < 1.7);
    if (fight.boss) {
      bossBar.style.setProperty("--full", String(Math.max(0, fight.won === null ? (fight.blocks[0]?.health ?? 0) / KINDS.marionette.health : 0)));
      bossBar.dataset.phase = String(fight.boss.phase);
    }
    part("hand").toggleAttribute("data-bound", hero.bound > 0);
    score.hidden = Boolean(fight.boss);
    score.textContent = run ? (run.phase === "fight" ? `Wave ${run.wave + 1} of ${WAVES.length} · ${left} remaining` : "") : `${felled} · ${Math.floor(time / 60)}:${String(Math.floor(time % 60)).padStart(2, "0")}`;
  };

  /** The candles and the rounds, which move in every picture. */
  const showGlass = (dt: number): void => {
    const { hero } = fight;
    const { shots: most, reload } = WEAPONS[hero.weapon];
    candles.show(hero.lucidity, yaw, dt);
    ammo.show({ weapon: hero.weapon, upgraded: false, shots: hero.shots, most, loading: hero.reloading > 0 ? 1 - hero.reloading / reload : null }, dt);
  };
  /** Red pointers around the crosshair to what is about to hurt him from outside the picture. */
  const showThreats = (eye: V3, own: { x: number; z: number }): void => {
    const wide = Math.atan(Math.tan((CAMERA.fov * Math.PI) / 360) * (window.innerWidth / window.innerHeight));
    const unseen = (x: number, z: number): boolean => Math.abs(turnTo(yaw, Math.atan2(x - eye[0], z - eye[2]))) > wide;
    const list = fight.blocks
      .filter(({ mood, kind, id, x, z }) => (mood === "windup" || (mood === "lunge" && kind !== "phone")) && (hidden.has(id) || unseen(x, z)))
      .map(({ x, z, mood, t, kind }) => ({ x, z, soon: mood === "lunge" ? 0 : KINDS[kind].windup - t }));
    for (const { x, z, heading } of fight.rings) {
      // A ring flies straight on: only one that will meet him is worth a warning.
      const [dx, dz] = [own.x - x, own.z - z];
      const ahead = dx * Math.sin(heading) + dz * Math.cos(heading);
      const aside = Math.abs(dx * Math.cos(heading) - dz * Math.sin(heading));
      if (ahead > 0 && aside < RING.radius + 0.4 && unseen(x, z)) list.push({ x, z, soon: ahead / RING.speed });
    }
    list.sort((p, q) => p.soon - q.soon);
    threats.forEach((threat, i) => {
      const one = list[i];
      threat.hidden = !one;
      if (one) threat.style.rotate = `${-turnTo(yaw, Math.atan2(one.x - own.x, one.z - own.z))}rad`;
    });
  };

  const pace = createPace();
  let lines = 0;
  const fit = (): void => {
    const [width, height] = [window.innerWidth, window.innerHeight];
    const dense = Math.min(window.devicePixelRatio || 1, 2);
    const [w, h] = [Math.max(2, Math.round(width * dense)), Math.max(2, Math.round(height * dense))];
    const most = Math.sqrt(Math.min(1, MAX_PIXELS / (w * h)));
    lines = h * pace.scale * most;
    view.resize(w, h, pace.scale * most, most);
  };
  window.addEventListener("resize", fit);
  fit();

  let [last, over] = [0, 0];
  /** Footfalls of the heavy ones so far. */
  const steps = new Map<number, number>();
  /** Another camera, for looking at a pose from the side. */
  let watch: CameraShot | null = null;
  /** Lets the fight go on by so many seconds and draws it. */
  const frame = (dt: number): void => {
    clock += dt;
    const live = playing ? dt : 0;
    const simPace = divePaceOf(fight.hero.diving);
    if (stop > 0) stop -= dt;
    else over += live * simPace;
    kick = ease(kick, 0, 0.055, dt);
    shake = ease(shake, 0, 0.07, dt);
    close = ease(close, fight.hero.aiming ? 1 : 0, 0.045, dt);
    sprintCam = ease(sprintCam, fight.hero.sprinting ? 1 : 0, 0.14, dt);
    const targetUp = 0.84 + (CAMERA.up - 0.84) * divePostureHeight(fight.hero.diving) + (fight.hero.diving?.y ?? 0) * 0.45;
    camUp = ease(camUp, targetUp, 0.06, dt);
    zoomed = ease(zoomed, fight.hero.weapon === "telescope" ? CAMERA.scope : CAMERA.aimed, 0.045, dt);
    boom = mix(mix(CAMERA.boom, CAMERA.sprintBoom, sprintCam), CAMERA.closer, close);
    leaps = Math.max(0, leaps - dt);
    pulled = Math.max(0, pulled - dt);
    if (wish && (wish.t -= dt) <= 0) wish = null;
    while (over >= STEP && playing) {
      over -= STEP;
      const { hero } = fight;
      const orders: Orders = {
        ahead: key("KeyW", "ArrowUp") - key("KeyS", "ArrowDown"), right: key("KeyD", "ArrowRight") - key("KeyA", "ArrowLeft"),
        yaw, pitch: pitch - lift(), eye: eyeAt(hero.x, hero.z),
        aim: held.has("Mouse2"), fire: pulled > 0 || held.has("Mouse0"), dodge: leaps > 0, reload: loads, sprint: key("ShiftLeft", "ShiftRight") > 0,
        weapon: takes, cast: hero.dodging === null && !hero.casting ? (wish?.spell ?? null) : null,
      };
      const { fired } = fight;
      diveBarBefore = hero.diveBar;
      advance(fight, orders);
      loads = false;
      if (orders.cast) wish = null;
      takes = null;
      // An empty revolver loads itself, and the pull is spent on that.
      if (fight.fired > fired || hero.reloading > 0) pulled = 0;
      if (hero.dodging !== null) leaps = 0;
      shotThisTick = false;
      for (const event of fight.events.splice(0)) happen(event);
    }
    const slowly = live * paceOf(fight);
    dreamClock += slowly;
    sounds.drag(playing ? paceOf(fight) : 1);
    for (const one of later) {
      const block = (one.t -= slowly) <= 0 && fight.blocks.find(({ id }) => id === one.id);
      if (block) one.run(block);
    }
    for (const [id, silence] of ringing) {
      if (fight.blocks.find((block) => block.id === id)?.mood === "windup") continue;
      silence();
      ringing.delete(id);
    }
    later = later.filter(({ t }) => t > 0);
    const k = Math.min(1, over / STEP);
    const { hero } = fight;
    for (const { kind, id, way, x, z, mood } of fight.blocks) {
      if (kind !== "pursuer" || mood === "rise") continue;
      const step = Math.floor(way / 1.5);
      if (step !== (steps.get(id) ?? 0)) from("pursuer-step", x, z);
      steps.set(id, step);
    }
    const at = { x: mix(hero.was.x, hero.x, k), z: mix(hero.was.z, hero.z, k) };
    for (const [id, t] of struck) struck.set(id, t + dt);
    struck = new Map([...struck].filter(([, t]) => t < 0.2));

    boxes.clear();
    him.show(hero, at, kick, clock, live * simPace, fight.run?.phase === "midnight" ? fight.run.t : null);
    if (him.landed) sounds.play("step", hero.dodging !== null ? 0.9 : hero.sprinting ? 0.72 : 0.5);
    const own = eyeAt(at.x, at.z);
    const [fx, fy, fz] = lookOf(yaw, pitch - lift());
    const follow: CameraShot = { eye: [...own], at: [own[0] + fx * 5, own[1] + fy * 5, own[2] + fz * 5], fov: mix(mix(CAMERA.fov, CAMERA.sprintFov, sprintCam), zoomed, close) };
    const staged = fight.run?.phase === "midnight" ? fight.run.t : null;
    const shot = staged === null ? follow : shotAt(staged, follow);
    const eye: V3 = shot.eye;
    if (staged !== null) hidden.clear();
    else for (const { id, x, z, kind } of fight.blocks) hide(id, x, z, KINDS[kind].radius, eye, at);
    if (staged === null) for (const { id, x, z, who } of gone) hide(id, x, z, KINDS[who as Block["kind"]].radius * 1.4, eye, at);
    for (const block of fight.blocks) if (block.kind === "block") showBlock(block, k, hidden.has(block.id), eye);
    showNightmares(k, slowly, eye);
    showBoss(k, slowly, eye, at);
    showFlying(live, eye);
    combatVfx.update(live);
    vfxStage.update(live);
    const victim = fight.embrace && fight.blocks.find(({ id }) => id === fight.embrace!.id);
    const scene = {
      hero: { ...at, yaw }, palm: him.palm(), chest: him.chest(), eye, clock, dt: live, pace: paceOf(fight),
      held: victim ? { x: victim.x, z: victim.z, height: victim.kind === "block" ? 1.7 : victim.kind === "marionette" ? 2.3 : CREATURES[victim.kind]!.height, radius: KINDS[victim.kind].radius } : null,
    };
    for (const spell of SPELL_NAMES) spells[spell].show(fight[spell], scene);
    greatClock.show({
      hour: fight.run ? hourOf(fight.run) : fight.boss ? 12 : FIRST_HOUR, struck: struckAt && { t: clock - struckAt.t, loud: struckAt.loud },
      midnight: staged, boss: fight.boss?.phase ?? null, fallen: fight.won, eye, clock, dt,
    });
    if (playing && staged !== null) sounds.score("midnight", staged);
    midnight.show(staged === null ? null : { t: staged, hero: at, block: fight.blocks.find(({ kind }) => kind === "marionette") ?? null, shot, clock, dt: live });
    boxes.show();
    shadows(k);
    showNumbers();
    showGlass(dt);
    showThreats(eye, at);

    const [sx, sy] = [Math.sin(clock * 71) * shake * 0.05, Math.sin(clock * 93) * shake * 0.05];
    him.setVisible(Math.hypot(eye[0] - at.x, eye[2] - at.z) > 0.7 || eye[1] > 2.2);
    const shaken: CameraShot = { ...shot, eye: [shot.eye[0] + sx, shot.eye[1] + sy, shot.eye[2]], at: [shot.at[0] + sx, shot.at[1] + sy, shot.at[2]] };
    view.draw(watch ?? shaken, clock, 0);
  };
  const tick = (now: number): void => {
    requestAnimationFrame(tick);
    const ms = last ? now - last : 16;
    last = now;
    frame(Math.min(0.1, ms / 1000));
    if (!document.hidden && ms < 400 && pace.frame(ms, lines > LEAST_LINES)) fit();
  };
  for (const button of [grey, nightmares, marionette]) button.disabled = false;
  showVeil();
  requestAnimationFrame(tick);

  // For trying things out from the console.
  Object.assign(window, {
    arena: {
      get fight() {
        return fight;
      },
      begin, pause, held, frame, shotAt,
      midnight: MIDNIGHT,
      weapon: (name?: WeaponName) => (name ? (takes = name) : fight.hero.weapon),
      act: (name: WeaponAct) => him.act(name),
      look: (toYaw: number, toPitch: number) => ([yaw, pitch] = [toYaw, toPitch]),
      watch: (from: CameraShot | null) => (watch = from),
      eye: () => eyeAt(fight.hero.x, fight.hero.z),
      tune: TUNE,
      spells: SPELLS,
      pace,
    },
  });
}
