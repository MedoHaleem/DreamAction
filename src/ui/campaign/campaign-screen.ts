import { type UpgradeId, UPGRADES } from "../../arena/upgrades";
import {
  actIsDue,
  actSeen,
  agreed,
  browserStorage,
  endingIsDue,
  endingSeen,
  entered,
  hasStarted,
  isOpen,
  isWon,
  type Journey,
  type JourneyStorage,
  loadJourney,
  openAct,
  prologueSeen,
  restart,
  resumed,
  saveJourney,
  told,
  woke,
  wonCount,
} from "../../game/campaign/journey";
import { NIGHT_STORIES, SCENES } from "../../game/campaign/night-stories";
import { dreamOf, type Gift, type NightStory, type PaintedLine, type SceneLine, type Waking } from "../../game/campaign/night-story";
import { type Act, isLevel, type NeighbourId, type Night, nightAt, nightOf, NIGHTS } from "../../game/campaign/nights";
import { isPatient, type Speaker, type StoryLine } from "../../game/campaign/story";
import { chatWith, TOWNSPEOPLE, type TownspersonId } from "../../game/campaign/townspeople";
import type { LevelName } from "../../levels/world";
import { escapeHtml, hasOnlyTouch, prefersReducedMotion } from "../dom";
import { campaignArtUrl, dreamArtUrl, heartOf } from "./campaign-art";
import { Conversation } from "./conversation";
import { confirmChoice, openDialog } from "./dialogs";
import { PadMenu } from "./pad-menu";
import { type SoundOutput, TownSound } from "./town-sound";
import type { Standing, TownStage, TownStageFactory, TownState } from "./town-stage";

export interface CampaignScreenOptions {
  /** Draws the walkable town. Without it, or when it resolves to null, the notebook stands in. */
  createTown?: TownStageFactory;
  /** The player enters this dream with this memory. It is saved already; the screen stays dark from here on. */
  onDream(level: LevelName, gift: UpgradeId): void;
  /** Turns the sound on or off and returns whether it is now muted. */
  onMute(): boolean;
  isMuted(): boolean;
  sound: SoundOutput;
  /** Where progress is kept; the browser's local storage unless given. */
  storage?: JourneyStorage | null;
  reducedMotion?: boolean;
}

/** Milliseconds that a scene waits for a town that is still being drawn. */
const LONGEST_WAIT = 15_000;
/** How near morning the town comes before the last night is won. */
const LATEST_NIGHT = 0.35;
/** Share of the windows across the river that are still lit, besides his own. The boatman who opens act three counts one. */
const STILL_LIT: Record<Act, number> = { 1: 1, 2: 0.5, 3: 0, 4: 0 };
const ACT_NAMES: Record<Act, string> = { 1: "Act One", 2: "Act Two", 3: "Act Three", 4: "Act Four" };

/** A scene that is played: its lines hold a painting or a shot by the river until another line names one. */
interface Playing {
  picture: string | null;
  shot: number | null;
  /** Whom he stands beside while it has the street behind it. */
  who: NeighbourId | null;
  begun: boolean;
}

/** What he goes into a new dream with, that he goes on with the one still open, or that the night is to be told instead of played. */
type WayIn = UpgradeId | "continue" | "told";

/** Every painting that these lines may put on the screen. */
const paintingsOf = (lines: readonly PaintedLine[]): string[] => lines.flatMap(({ picture }) => (picture && campaignArtUrl(picture)) ?? []);

/** That waking has been told, unless another tab has written a newer one meanwhile. */
const heard = ({ level, how }: { level: LevelName; how: Waking }) => (now: Journey): Journey =>
  now.waking?.level === level && now.waking.how === how ? told(now) : now;

/** The town or the notebook, the talks, and the scenes between the acts: everything outside a dream. */
export class CampaignScreen {
  private readonly storage: JourneyStorage | null;
  private readonly sound: TownSound;
  private pad: PadMenu | null = null;
  private journey: Journey = restart();
  /** Whether the browser holds the journey as it is now. */
  private kept = true;
  private root: HTMLElement | null = null;
  private talk: Conversation | null = null;
  private stage: TownStage | null = null;
  private loading = false;
  private listOpen = true;
  /** He comes out of a dream, and that waking has not been told to its end. */
  private rising = false;
  private scene: Playing | null = null;
  /** The dream that somebody is telling, and the line of it. */
  private telling: { night: Night; line: number } | null = null;
  /** A painting that a line of this talk put over the street. He does not fall asleep on his feet under it. */
  private painted: string | null = null;
  /** Whose line is being written out, who had the last one, and whether its recording still plays. */
  private writing: Speaker | null = null;
  private speaking: Speaker | null = null;
  private voicing = false;
  /** Settles when the town has been drawn, or could not be. */
  private built: Promise<void> = Promise.resolve();
  /** Why there is no street to walk, if there was meant to be one: this device cannot draw it, it did not load, or it was lost on the way. */
  private missing: "never" | "failed" | "lost" | null = null;
  /** Where he stands the next time the street comes up, beside nobody at its beginning; without one he is where he was. */
  private place: { beside: NeighbourId | null; hold: boolean } | null = null;
  /** The paintings of this talk or scene, held so that none of them has to be waited for. */
  private ahead: HTMLImageElement[] = [];
  /** Whom the camera is on. */
  private facing: NeighbourId | null = null;
  /** How often somebody was spoken to before their night came. */
  private readonly chats = new Map<TownspersonId, number>();
  /** False once a dream has the player. */
  private present = false;
  /** Bumped by every opening and closing; work that outlives one checks it and stops. */
  private visit = 0;

  constructor(private readonly options: CampaignScreenOptions) {
    this.storage = options.storage === undefined ? browserStorage() : options.storage;
    this.sound = new TownSound(options.sound);
  }

  // ── Coming and going ────────────────────────────────────────────────────────

  open(): void {
    this.close();
    this.journey = loadJourney(this.storage);
    // The page of the dream was closed before it ended.
    if (this.journey.inside) this.keep((now) => (now.inside ? woke(now, now.inside, "left") : now));
    const { waking } = this.journey;
    this.rising = waking?.news === true;
    this.place = waking && { beside: nightAt(waking.level).who, hold: waking.how === "won" && waking.news };
    this.mount();
    this.present = true;
    // Somebody who asked for less movement starts on the page; the street is one button away.
    this.listOpen = !this.options.createTown || prefersReducedMotion();
    this.missing = null;
    this.pad = new PadMenu({ page: () => this.page(), onStart: () => this.onStart() });
    document.addEventListener("keydown", this.onKeyDown);
    if (this.options.createTown) this.built = this.buildStage(this.options.createTown);
    this.refresh();
    void this.arrive();
  }

  close(): void {
    this.visit += 1;
    this.pad?.dispose();
    this.pad = null;
    document.removeEventListener("keydown", this.onKeyDown);
    this.talk?.close();
    this.stage?.dispose();
    this.root?.remove();
    this.talk = null;
    this.stage = null;
    this.root = null;
    this.loading = false;
    this.scene = null;
    this.telling = null;
    this.painted = null;
    this.place = null;
    this.ahead = [];
    this.facing = null;
    this.present = false;
  }

  /** What is owed to the player first: the beginning, or the waking from the dream he comes out of. */
  private async arrive(): Promise<void> {
    const { waking } = this.journey;
    if (waking?.news) {
      if (!(await this.wake(waking.level, waking.how))) return;
    } else {
      // Whoever slept well before has already told their story.
      if (waking) this.keep(heard(waking));
      if (!this.owed) {
        this.sound.arrive(this.listOpen);
        this.settleFocus(waking?.level);
      }
    }
    await this.goOn(waking ? nightAt(waking.level).who : null);
  }

  /** A scene comes next, before the player can go anywhere. */
  private get owed(): boolean {
    return !this.journey.prologueSeen || actIsDue(this.journey) || endingIsDue(this.journey);
  }

  /** Plays whatever is owed; `who` is the person he stands beside. */
  private async goOn(who: NeighbourId | null): Promise<void> {
    if (!this.journey.prologueSeen) {
      if (!(await this.playScene("prologue", "Before the First Night", SCENES.prologue, null))) return;
      this.keep(prologueSeen);
      this.refresh();
    }
    if (actIsDue(this.journey)) {
      const act = openAct(this.journey) as Exclude<Act, 1>;
      const before = NIGHTS.filter((night) => night.act === act - 1).at(-1)!.who;
      if (!(await this.playScene("act", ACT_NAMES[act], SCENES.acts[act], who ?? before))) return;
      this.keep(actSeen);
    }
    if (endingIsDue(this.journey)) await this.playEnding(who);
  }

  private get reducedMotion(): boolean {
    return this.options.reducedMotion ?? prefersReducedMotion();
  }

  /** Goes on from what the browser holds now: another tab may have won a night meanwhile. Where nothing is kept, this page's own copy is all there is. */
  private keep(change: (now: Journey) => Journey): void {
    this.journey = change(this.kept ? loadJourney(this.storage) : this.journey);
    this.kept = saveJourney(this.storage, this.journey);
  }

  // ── The town behind it ──────────────────────────────────────────────────────

  /** True when the player is out walking rather than on a page. */
  private get onStreet(): boolean {
    return this.stage !== null && !this.listOpen && !this.scene;
  }

  /** Somebody is talking, or is about to as soon as the town is there. */
  private get busy(): boolean {
    return this.talk?.isOpen || this.scene !== null || this.rising;
  }

  /** True while a scene has the town in its picture; the others are read over a painting. */
  private get staged(): boolean {
    return this.stage !== null && this.scene !== null && (this.scene.shot !== null || (!this.scene.picture && !this.listOpen));
  }

  private async buildStage(createTown: TownStageFactory): Promise<void> {
    const visit = this.visit;
    this.loading = true;
    let stage: TownStage | null = null;
    let lost = false;
    let failed = false;
    try {
      stage = await createTown({
        root: this.part(".town__stage"),
        onTalk: (who) => {
          if (this.present && this.onStreet && !this.talk?.isOpen) void this.talkTo(who);
        },
        onStep: (step) => this.sound.step(step),
        onHear: (mix) => this.sound.hear(mix),
        onApproach: (who, side) => this.sound.approach(who, side, this.standing(who) === "rests"),
        onLost: () => {
          lost = true;
          if (visit === this.visit && this.stage) this.loseStage();
        },
      });
    } catch (error) {
      failed = true;
      console.warn("The town could not be loaded; falling back to the notebook.", error);
    }
    if (visit !== this.visit) {
      stage?.dispose();
      return;
    }
    if (lost) {
      stage?.dispose();
      stage = null;
    }
    this.loading = false;
    this.missing = stage ? null : lost ? "lost" : failed ? "failed" : "never";
    this.changeStage(stage);
  }

  /** The town arrived, failed or was lost. A player who is already using the notebook is left alone. */
  private changeStage(stage: TownStage | null): void {
    const browsing = this.listOpen;
    this.stage = stage;
    this.facing = null;
    if (!stage) this.listOpen = true;
    this.updateStage();
    this.refreshBar();
    this.refreshNotice();
    if (browsing || this.scene) return;
    this.refreshList();
    if (this.talk?.isOpen) return;
    if (!stage && this.present) this.sound.settle(true);
    if (this.present && !openDialog()) this.settleFocus();
  }

  /** The graphics card dropped the town; the notebook carries on without it. */
  private loseStage(): void {
    this.stage?.dispose();
    this.missing = "lost";
    this.changeStage(null);
  }

  /** The town is worth a wait, but no scene is lost without it: then the notebook has it. */
  private async townIsThere(): Promise<void> {
    if (!this.loading) return;
    this.refresh();
    const { visit } = this;
    await Promise.race([this.built, new Promise((resolve) => setTimeout(resolve, LONGEST_WAIT))]);
    if (visit === this.visit && this.loading) this.listOpen = true;
  }

  private standing(who: NeighbourId): Standing {
    const night = nightOf(who);
    if (!night || !isOpen(this.journey, night.level)) return "later";
    const { status } = this.journey.nights[night.level];
    return status === "won" ? "rests" : status === "agreed" ? "agreed" : "waiting";
  }

  private get town(): TownState {
    const won = wonCount(this.journey);
    return {
      people: Object.fromEntries(NIGHTS.map(({ who }) => [who, this.standing(who)])) as TownState["people"],
      // Each night brings the morning a little nearer; it only comes when the last of them sleeps.
      dawn: won === NIGHTS.length ? 1 : (LATEST_NIGHT * won) / (NIGHTS.length - 1),
      awake: STILL_LIT[openAct(this.journey)],
      lamp: !this.journey.endingSeen,
    };
  }

  /** The street moves only while the player is out in it, or a scene shows it. */
  private updateStage(): void {
    if (!this.stage || this.scene?.begun === false) return;
    if (this.present && this.staged) {
      const { shot, who } = this.scene!;
      if (shot !== null) {
        this.face(null);
        this.stage.playRiver(shot);
      } else if (!this.facing) {
        this.showStreet();
        // A close-up takes walking away for as long as the scene lasts.
        this.face(who);
      }
    } else if (this.present && this.onStreet) this.showStreet();
    else {
      this.face(null);
      this.stage.suspend();
    }
  }

  private showStreet(): void {
    this.face(null);
    this.stage!.resume(this.town, this.place ?? undefined);
    this.place = null;
  }

  private face(who: NeighbourId | null): void {
    if (who === this.facing) return;
    this.facing = who;
    this.stage?.focus(who);
  }

  // ── Talking ─────────────────────────────────────────────────────────────────

  private async talkTo(who: NeighbourId): Promise<void> {
    const { visit } = this;
    const night = nightOf(who);
    if (!isPatient(who) && this.standing(who) === "later") return this.passTheTime(who);
    const { level } = night!;
    const story = NIGHT_STORIES[level];
    const { status } = this.journey.nights[level];
    const gift = await this.converse(story, async (talk) => {
      if (status === "won") {
        if (!(await talk.say(story.healed))) return null;
        const chosen = await talk.choose([
          { id: "later", label: "Good night", primary: true },
          { id: "enter", label: "Walk the dream again" },
        ]);
        return chosen === "enter" ? this.wayIn(talk, story) : null;
      }
      if (status === "agreed") return (await talk.say(story.again)) ? this.wayIn(talk, story) : null;
      return (await talk.say(story.opening)) && (await this.askAround(talk, story)) && (await talk.say(story.consent))
        ? this.offerDream(talk, story)
        : null;
    });
    await this.goFrom(level, gift, visit);
  }

  /** After a talk: into the dream, or on with whatever a night won in another tab has brought up. */
  private async goFrom(level: LevelName, gift: WayIn | null, visit: number): Promise<void> {
    if (gift) await this.enterDream(level, gift);
    else if (visit === this.visit && !this.busy) await this.goOn(nightAt(level).who);
  }

  /** A few words with somebody whose night has not come: nothing to choose, nothing to keep. */
  private async passTheTime(who: TownspersonId): Promise<void> {
    const { talk, visit } = this;
    if (!talk) return;
    // This page is new after every night, and they would begin again with what they said before it.
    const turn = (this.chats.get(who) ?? 0) + wonCount(this.journey);
    this.chats.set(who, (this.chats.get(who) ?? 0) + 1);
    talk.open(TOWNSPEOPLE[who].name, `portrait_${who}`);
    this.sound.greet(who);
    this.refresh();
    this.face(who);
    await talk.say(chatWith(who, turn));
    if (visit !== this.visit) return;
    talk.close();
    // The town may have been lost during the talk.
    if (!this.stage) this.sound.settle(true);
    this.face(null);
    this.refresh();
    this.settleFocus();
  }

  /** He opens his eyes beside them. Resolves false when he goes straight back in, or the screen was closed. */
  private async wake(level: LevelName, how: Waking): Promise<boolean> {
    const { visit } = this;
    if (!this.listOpen) await this.townIsThere();
    if (visit !== this.visit) return false;
    const story = NIGHT_STORIES[level];
    const gift = await this.converse(
      story,
      async (talk) => {
        const listened = await talk.say(story.waking[how]);
        if (visit !== this.visit) return null;
        this.keep(heard({ level, how }));
        this.rising = false;
        return listened && how === "left" ? this.wayIn(talk, story) : null;
      },
      how,
    );
    if (visit !== this.visit) return false;
    if (gift) await this.enterDream(level, gift);
    else if (how === "won") {
      // Their place in town has changed, however much of it he listened to.
      if (this.place) this.place.hold = false;
      this.stage?.settle(story.who);
    }
    return !gift;
  }

  /** Runs one conversation from open to close. Resolves with the memory he goes in with, when it ends in the dream. */
  private async converse(
    { who, name, level, consent, offer, waking: wakings }: NightStory,
    script: (talk: Conversation) => Promise<WayIn | null>,
    waking?: Waking,
  ): Promise<WayIn | null> {
    const { talk, visit } = this;
    if (!talk || talk.isOpen) return null;
    talk.open(name, `portrait_${who}`);
    this.fetchAhead([...paintingsOf([...consent, ...offer, ...(waking ? wakings[waking] : [])]), campaignArtUrl(`entry_${who}`), dreamArtUrl(level)]);
    if (waking) this.sound.wake(who, waking);
    else this.sound.talk(who);
    this.refresh();
    if (this.onStreet) this.face(who);
    const gift = await script(talk);
    if (visit !== this.visit) return null;
    talk.close();
    // On the way into the dream it stays, so that the street does not flash up in between.
    if (!gift) this.painted = null;
    this.refresh();
    if (gift) return gift;
    // A scene that follows at once has the same street behind it.
    if (this.owed) return null;
    this.updateStage();
    this.sound.leave(who, this.listOpen);
    this.settleFocus(level);
    return null;
  }

  /** Questions in any order; after the first answer the player may ask to look, unless the story needs all of them. */
  private async askAround(talk: Conversation, { level, questions, hearAll }: NightStory): Promise<boolean> {
    const asked = new Set<string>();
    const enough = hearAll ? questions.length : 1;
    for (;;) {
      const chosen = await talk.choose(
        [
          ...questions.map(({ id, ask }) => ({ id, label: ask, asked: asked.has(id) })),
          { id: "look", label: "May I look?", disabled: asked.size < enough, primary: asked.size >= enough },
        ],
        true,
      );
      if (chosen === "look") {
        this.sound.ask();
        return true;
      }
      const question = questions.find(({ id }) => id === chosen);
      if (!question) return false;
      const { visit } = this;
      if (question.id === "dream") this.telling = { night: nightAt(level), line: 0 };
      const heard = await talk.say(question.answer);
      if (visit !== this.visit) return false;
      if (this.telling) this.stopTelling();
      if (!heard) return false;
      asked.add(question.id);
    }
  }

  /** Back into the dream that is still open, or into a new one; without one still open, straight to the memories. */
  private async wayIn(talk: Conversation, story: NightStory): Promise<WayIn | null> {
    if (!this.isStillOpen(story.level)) return this.offerDream(talk, story);
    const chosen = await talk.choose([
      { id: "continue", label: "Continue Dream", detail: `Resume from Section ${this.journey.nights[story.level].reached!.part + 1} with your awakened gifts.`, primary: true },
      { id: "new", label: "Start a New Dream", detail: "Abandons your current progress in this dream." },
      { id: "later", label: "Not right now" },
    ]);
    return chosen === "continue" ? chosen : chosen === "new" ? this.offerDream(talk, story) : null;
  }

  /** He can go on with their dream where he woke. Fingers cannot play it, so they are not asked. */
  private isStillOpen(level: LevelName): boolean {
    return this.journey.nights[level].reached !== undefined && !hasOnlyTouch();
  }

  /** The way in: with one of their two memories, or not now. Fingers cannot play a level, so there the night can also be told. */
  private async offerDream(talk: Conversation, { level, who, offer, gifts }: NightStory): Promise<WayIn | null> {
    this.keep((now) => agreed(now, level));
    if (!(await talk.say(offer))) return null;
    // One of it is enough where it already fills the screen.
    if (this.painted !== campaignArtUrl(`entry_${who}`)) talk.showPicture(`entry_${who}`);
    this.sound.offer(who);
    const canBeTold = hasOnlyTouch() && !isWon(this.journey, level);
    const chosen = await talk.choose([
      ...gifts.map(({ upgrade, memory }) => ({
        id: upgrade,
        label: `Enter with ${memory}`,
        detail: `${UPGRADES[upgrade].name}. ${UPGRADES[upgrade].tagline}`,
        primary: true,
      })),
      // Four answers would cover the face on a phone, so there the button at the top is the way out.
      canBeTold ? { id: "told", label: "No keyboard — hear how the night unfolds" } : { id: "later", label: "Not right now" },
    ], canBeTold);
    if (chosen === "told") return chosen;
    return gifts.find(({ upgrade }) => upgrade === chosen)?.upgrade ?? null;
  }

  /** The memory he last carried into this dream. */
  private carried(level: LevelName): Gift | undefined {
    return NIGHT_STORIES[level].gifts.find(({ upgrade }) => upgrade === this.journey.nights[level].gift);
  }

  private async enterDream(level: LevelName, gift: WayIn): Promise<void> {
    const { visit, stage, onStreet, journey } = this;
    const { who } = nightAt(level);
    if (gift === "told") return this.passOver(level);
    this.keep((now) => (gift === "continue" ? resumed(now, level) : entered(now, level, gift)));
    if (!this.kept) {
      // The level is another page and would not know him, nor the town how it ended. He stays, and the notebook says why.
      this.journey = journey;
      this.painted = null;
      this.listOpen = true;
      this.updateStage();
      this.sound.leave(who, true);
      this.refresh();
      this.settleFocus();
      this.part(".town__list").scrollTop = 0;
      return;
    }
    this.present = false;
    this.sound.asleep(who);
    this.part(".town__hud").inert = true;
    this.root!.dataset.asleep = "true";
    if (stage && onStreet && !this.painted && !this.reducedMotion) await stage.fallAsleep();
    if (visit !== this.visit) return;
    this.updateStage();
    this.options.onDream(level, this.journey.nights[level].gift!);
  }

  /** A night that is told and not played: he is beside them again, as if he came out of it. */
  private async passOver(level: LevelName): Promise<void> {
    const { who } = nightAt(level);
    this.keep((now) => woke(entered(now, level, this.carried(level)?.upgrade ?? NIGHT_STORIES[level].gifts[0].upgrade), level, "won"));
    this.rising = this.journey.waking?.news === true;
    this.painted = null;
    this.place = { beside: who, hold: this.rising };
    this.updateStage();
    await this.arrive();
  }

  // ── Scenes ──────────────────────────────────────────────────────────────────

  /** Resolves false when the screen was closed meanwhile. */
  private async playScene(
    which: "prologue" | "act" | "ending", label: string, lines: readonly SceneLine[], who: NeighbourId | null, close?: (talk: Conversation, read: boolean) => Promise<void>,
  ): Promise<boolean> {
    const { talk, visit } = this;
    if (!talk) return false;
    // Before the first night there is nobody to stand beside yet.
    this.scene = { picture: who ? null : campaignArtUrl("town_night"), shot: null, who, begun: false };
    if (who && this.facing !== who) this.place = { beside: who, hold: false };
    this.fetchAhead(paintingsOf(lines));
    this.sound.scene(which);
    if (who && (!this.listOpen || lines.some(({ shot }) => shot !== undefined))) await this.townIsThere();
    if (visit !== this.visit) return false;
    talk.open(label, "", "Skip");
    const reading = talk.say(lines);
    this.refresh();
    const read = await reading;
    if (visit === this.visit) await close?.(talk, read);
    if (visit !== this.visit) return false;
    talk.close();
    this.scene = null;
    this.updateStage();
    this.sound.arrive(this.listOpen);
    this.refresh();
    this.settleFocus();
    return true;
  }

  private async playEnding(who: NeighbourId | null): Promise<void> {
    let again = false;
    const closed = await this.playScene("ending", "First Light", SCENES.ending, who ?? NIGHTS.at(-1)!.who, async (talk, read) => {
      this.keep(endingSeen);
      // Nobody is left to talk to, so he walks from where the first night began.
      this.place = { beside: null, hold: false };
      if (!read) return;
      const card = this.part(".town__close");
      card.hidden = false;
      again = (await talk.choose([{ id: "walk", label: "Walk the street", primary: true }, { id: "again", label: "Begin Again" }])) === "again";
      card.hidden = true;
    });
    if (closed && again) await this.beginAgain();
  }

  /** What is heard, and in the town also seen, as a line begins. */
  private readonly onLine = (line: StoryLine): void => {
    this.voicing = true;
    this.sound.say(line, () => {
      this.voicing = false;
      this.showSpeaking();
    });
    if (this.scene) {
      const { picture, shot } = line as SceneLine;
      const url = picture ? campaignArtUrl(picture) : null;
      if (shot !== undefined) this.scene.shot = shot;
      else if (url) [this.scene.picture, this.scene.shot] = [url, null];
      // Showing a shot again would begin it again.
      else if (this.scene.begun) return;
      this.scene.begun = true;
      this.updateStage();
      this.refreshBar();
    } else if (this.telling) {
      const { night } = this.telling;
      const { answer } = NIGHT_STORIES[night.level].questions.find(({ id }) => id === "dream")!;
      this.telling.line = answer.indexOf(line);
      if (this.onStreet) this.stage!.playDream(night.who, this.telling.line);
      this.sound.dream(night.who, this.telling.line);
      this.refreshBar();
    } else {
      const { picture, shows } = line as PaintedLine;
      if (picture) {
        this.painted = campaignArtUrl(picture);
        this.refreshBar();
      }
      if (!this.onStreet) return;
      if (shows) {
        // The camera stays on whoever spoke last, and nobody does now.
        this.stage!.speak(shows);
        this.stage!.speak(null);
      }
      if (line.settle) this.stage!.settle(line.settle);
    }
  };

  /** Whoever speaks moves until the line is both written and said. */
  private showSpeaking(): void {
    const who = this.writing ?? (this.voicing ? this.speaking : null);
    if (this.onStreet || this.staged) this.stage?.speak(who === "narrator" ? null : who);
  }

  private stopTelling(): void {
    const { who } = this.telling!.night;
    this.telling = null;
    if (this.onStreet) this.stage!.playDream(who, null);
    this.sound.dream(who, null);
    if (this.listOpen) this.sound.settle(true);
    this.refreshBar();
  }

  /** The painting that fills the screen, if there is one now. */
  private get painting(): string | null {
    if (this.scene) return this.staged ? null : this.scene.picture;
    if (!this.telling) return this.painted;
    return this.onStreet ? null : dreamArtUrl(this.telling.night.level);
  }

  // ── The page ────────────────────────────────────────────────────────────────

  private mount(): void {
    const root = document.createElement("section");
    root.id = "town";
    root.tabIndex = -1;
    root.setAttribute("aria-label", "The Ninth Bed");
    root.innerHTML =
      '<div class="town__stage"></div>' +
      '<div class="town__backdrop" aria-hidden="true"></div>' +
      '<div class="town__painting" aria-hidden="true"></div>' +
      '<div class="town__close" role="status" hidden><strong>The Ninth Bed</strong><span>Everyone sleeps tonight</span></div>' +
      '<header class="town__hud">' +
      '<div class="town__heading"><h1>The Ninth Bed</h1><p class="town__progress"></p></div>' +
      '<div class="town__controls">' +
      '<button type="button" data-action="notebook"></button>' +
      '<button type="button" data-action="mute"></button>' +
      '<a class="ghost" href="levels.html">All Nights</a>' +
      '<button type="button" class="ghost" data-action="begin-again">Begin Again</button>' +
      "</div></header>" +
      '<p class="town__loading" role="status"></p>' +
      '<div class="town__list">' +
      '<p class="town__notice" role="status"></p>' +
      '<button type="button" data-action="retry" hidden>Reload Nile Street</button>' +
      '<h2 tabindex="-1"></h2>' +
      '<p class="town__intro">You step into other people\'s nightmares—only when they invite you in. Listen to what keeps them awake, then face it in their place.</p>' +
      '<div class="town__acts"></div>' +
      '<button type="button" class="ghost" data-action="ending" hidden>Watch the Ending Again</button></div>';
    const night = campaignArtUrl("town_night");
    if (night) root.querySelector<HTMLElement>(".town__backdrop")!.style.backgroundImage = `url("${night}")`;
    root.addEventListener("click", this.onClick);
    this.root = root;
    this.talk = new Conversation({
      instant: this.reducedMotion,
      onSpeak: (who) => {
        this.writing = who;
        if (who) this.speaking = who;
        this.showSpeaking();
      },
      onLine: this.onLine,
      onRead: () => this.sound.hush(),
    });
    root.appendChild(this.talk.element);
    (document.getElementById("app-root") ?? document.body).appendChild(root);
  }

  private part(selector: string): HTMLElement {
    return this.root!.querySelector<HTMLElement>(selector)!;
  }

  private refresh(): void {
    this.refreshBar();
    this.refreshNotice();
    this.refreshList();
  }

  private refreshNotice(): void {
    if (!this.root) return;
    this.part(".town__notice").textContent = !this.kept
      ? "Storage is disabled in this browser, so progress cannot be saved and dreams cannot be entered from here. You can still play any night on its own via All Nights."
      : this.missing === "never"
        ? "This device cannot render the 3D street. You can still play the full campaign from this notebook."
        : this.missing === "failed"
          ? "Nile Street failed to load. You can still play the full campaign from this notebook."
          : this.missing === "lost"
            ? "The 3D street lost its graphics context. You can still play the full campaign from this notebook."
            : hasOnlyTouch()
              ? "Dreams require a keyboard and mouse to play. On touch screens, you can listen to each night's story all the way to its end."
              : "";
    this.part('[data-action="retry"]').hidden = this.missing !== "lost" && this.missing !== "failed";
  }

  private refreshBar(): void {
    const { root } = this;
    if (!root) return;
    const talking = this.talk?.isOpen ?? false;
    const waiting = this.loading && !talking && (!this.listOpen || this.scene !== null);
    root.dataset.view = this.onStreet || this.staged ? "street" : "page";
    if (this.scene || this.telling || this.painted) root.dataset.scene = this.telling ? "dream" : "played";
    else delete root.dataset.scene;
    root.dataset.talking = String(talking);
    this.showPainting(this.painting);
    this.part(".town__stage").inert = !this.onStreet || talking;
    this.part(".town__progress").textContent = `${wonCount(this.journey)}/${NIGHTS.length} at peace`;
    this.part(".town__loading").textContent = !waiting ? "" : this.rising ? "Waking up…" : "Stepping onto Nile Street…";

    const notebook = this.part('[data-action="notebook"]');
    notebook.hidden = this.busy || !(this.stage || this.loading);
    notebook.textContent = this.listOpen ? "Return to Street" : "Notebook";
    this.part('[data-action="begin-again"]').hidden = this.busy || !hasStarted(this.journey);
    this.showSound(this.options.isMuted());
  }

  /** The new painting comes up over the last one, or over the street, as soon as it is there. */
  private showPainting(url: string | null): void {
    const box = this.part(".town__painting");
    box.hidden = !url;
    if (!url) box.replaceChildren();
    else if (box.lastElementChild?.firstElementChild?.getAttribute("src") !== url) {
      const canvas = document.createElement("div");
      const picture = document.createElement("img");
      picture.src = url;
      picture.alt = "";
      const [middle, width] = heartOf(url);
      picture.style.setProperty("--middle", String(middle));
      picture.style.setProperty("--width", String(width));
      canvas.append(picture);
      const last = [...box.children].filter((one) => one.hasAttribute("data-there")).slice(-1);
      box.replaceChildren(...last, canvas);
      const show = (): void => void canvas.toggleAttribute("data-there", true);
      if (typeof picture.decode === "function") void picture.decode().then(show, show);
      else show();
    }
  }

  /** Loads paintings before their line comes. */
  private fetchAhead(urls: readonly (string | null)[]): void {
    this.ahead = [...new Set(urls)].flatMap((url) => (url ? [Object.assign(new Image(), { src: url })] : []));
    for (const image of this.ahead) if (typeof image.decode === "function") void image.decode().catch(() => undefined);
  }

  private refreshList(): void {
    if (!this.root) return;
    const allAsleep = wonCount(this.journey) === NIGHTS.length;
    const list = this.part(".town__list");
    list.hidden = (this.talk?.isOpen ?? false) || this.scene !== null || !this.listOpen;
    list.querySelector("h2")!.textContent = allAsleep ? "Everyone Sleeps Tonight" : "Still Awake Tonight";
    this.part(".town__intro").hidden = allAsleep;
    this.part('[data-action="ending"]').hidden = !(allAsleep && this.journey.endingSeen);
    this.part(".town__acts").innerHTML = ([1, 2, 3, 4] as const)
      .map((act) => {
        const nights = NIGHTS.filter((night) => night.act === act);
        return `<section aria-labelledby="act-${act}"><h3 id="act-${act}">${ACT_NAMES[act]}</h3><ul>${nights.map(({ level }) => this.nightMarkup(level)).join("")}</ul></section>`;
      })
      .join("");
  }

  /** One page of the notebook. */
  private nightMarkup(level: LevelName): string {
    if (!isOpen(this.journey, level)) {
      return '<li class="night" data-status="closed"><div class="night__body"><h4>A Sleepless Neighbour</h4><p class="night__state">Their night awaits in a later act.</p></div></li>';
    }
    const { who, name, dreamName, role, place, rumour, keepsake } = NIGHT_STORIES[level];
    const dream = escapeHtml(dreamOf({ name, dreamName }));
    const { status, tries, reached } = this.journey.nights[level];
    const stillOpen = this.isStillOpen(level);
    const gift = this.carried(level);
    const picture = campaignArtUrl(`portrait_${who}`) ?? campaignArtUrl(`entry_${who}`) ?? dreamArtUrl(level);
    const state =
      status === "won" ? "At peace"
      : status === "new" ? "Not met yet"
      : stillOpen ? `Woke in Section ${reached!.part + 1} — ${dreamName ? "your own" : "their"} dream remains open.`
      : tries > 0 ? `Woke too soon — ${dreamName ? "your own" : "their"} dream remains open.`
      : `Entrusted you with ${keepsake}`;
    const talkFirst = status === "new";
    return (
      `<li class="night" data-level="${level}" data-status="${status}">` +
      (picture ? `<img src="${escapeHtml(picture)}" alt="" loading="lazy">` : "") +
      '<div class="night__body">' +
      `<h4>${escapeHtml(name)}</h4>` +
      `<p class="night__role">${escapeHtml(role)} · ${escapeHtml(place)}</p>` +
      (talkFirst ? `<p class="night__rumour">${escapeHtml(rumour)}</p>` : "") +
      `<p class="night__state">${escapeHtml(state)}</p>` +
      (talkFirst
        ? ""
        : `<p class="night__carry">${escapeHtml(
            gift ? `Carrying ${gift.memory} (${UPGRADES[gift.upgrade].name}). Talk to ${stillOpen ? "start a new dream" : "choose another"}.` : "No memory chosen yet. Talk to select one.",
          )}</p>`) +
      '<div class="row">' +
      `<button type="button"${talkFirst ? ' class="go"' : ""} data-action="talk" aria-label="Talk to ${escapeHtml(name)}">Talk</button>` +
      (stillOpen
        ? `<button type="button" class="${status === "won" ? "ghost" : "go"}" data-action="dream" aria-label="Continue ${dream}">Continue Dream</button>`
        : status === "won"
        ? `<button type="button" class="ghost" data-action="dream" aria-label="Walk ${dream} again">Dream Again</button>`
        : `<button type="button" data-action="dream" aria-label="Enter ${dream}"${talkFirst ? ' disabled title="Talk first"' : ' class="go"'}>Enter Dream</button>`) +
      "</div></div></li>"
    );
  }

  private showSound(muted: boolean): void {
    const button = this.part('[data-action="mute"]');
    button.textContent = muted ? "Sound: Off" : "Sound: On";
    button.setAttribute("aria-pressed", String(muted));
  }

  /** Puts the keyboard where the player will want it next. */
  private settleFocus(level?: LevelName): void {
    const row = level && this.root?.querySelector(`[data-level="${level}"]`);
    const target =
      this.onStreet || (this.loading && !this.listOpen)
        ? this.root
        : ((row && (row.querySelector<HTMLElement>(".go") ?? row.querySelector("button"))) ?? this.root?.querySelector<HTMLElement>(".town__list h2"));
    target?.focus();
  }

  private readonly onClick = (event: MouseEvent): void => {
    const button = event.target instanceof Element ? event.target.closest<HTMLElement>("[data-action]") : null;
    const level = button?.closest<HTMLElement>("[data-level]")?.dataset.level ?? null;
    switch (button?.dataset.action) {
      case "talk":
        if (isLevel(level)) void this.talkTo(nightAt(level).who);
        break;
      case "dream":
        if (isLevel(level)) void this.goBackIn(level);
        break;
      case "notebook":
        this.toggleList();
        break;
      case "retry":
        // A browser may remember that a part did not load, until the page is loaded again.
        if (this.missing === "failed" && this.kept) {
          location.reload();
          break;
        }
        this.missing = null;
        this.listOpen = false;
        if (this.options.createTown) this.built = this.buildStage(this.options.createTown);
        this.refresh();
        this.settleFocus();
        break;
      case "ending":
        void this.playEnding(null);
        break;
      case "mute":
        this.showSound(this.options.onMute());
        break;
      case "begin-again":
        void this.beginAgain();
        break;
    }
  };

  /** From the notebook, on with a dream that is still open, or with the memory he carried last; somebody who never lent one is asked for it, and so is whoever has no keyboard. */
  private async goBackIn(level: LevelName): Promise<void> {
    const { visit } = this;
    const story = NIGHT_STORIES[level];
    const gift = (this.isStillOpen(level) ? "continue" : hasOnlyTouch() ? null : this.carried(level)?.upgrade) ?? (await this.converse(story, (talk) => this.offerDream(talk, story)));
    await this.goFrom(level, gift, visit);
  }

  private toggleList(): void {
    this.listOpen = !this.listOpen;
    this.sound.turnPage(this.listOpen);
    this.updateStage();
    this.refresh();
    this.settleFocus();
  }

  /** Between the street and the notebook, unless somebody is talking. Answers whether it turned. */
  private turnPage(): boolean {
    if (!this.present || !(this.stage || this.loading) || this.busy) return false;
    this.toggleList();
    return true;
  }

  /** Start on a gamepad closes a dialog, and opens or closes the notebook. */
  private onStart(): boolean {
    if (openDialog()) return false;
    this.turnPage();
    return true;
  }

  /** What a gamepad works on: a dialog, a talk or this page, and nothing while the player walks. */
  private page(): HTMLElement | null {
    const dialog = openDialog();
    if (dialog) return dialog;
    if (!this.root || !this.present) return null;
    if (this.talk?.isOpen) return this.talk.element;
    return this.onStreet ? null : this.root;
  }

  private readonly onKeyDown = (event: KeyboardEvent): void => {
    if (event.key === "Escape" && !event.defaultPrevented && !openDialog() && this.turnPage()) event.preventDefault();
  };

  private async beginAgain(): Promise<void> {
    const { visit } = this;
    const sure = await confirmChoice({
      title: "Begin Again?",
      text: "All progress will be erased. No one will remember you, and those at peace will lie awake once more.",
      yes: "Forget These Nights",
      no: "Keep Progress",
    });
    if (!sure || visit !== this.visit) return;
    this.keep(restart);
    this.chats.clear();
    this.place = { beside: null, hold: false };
    this.sound.turnPage(this.listOpen);
    await this.goOn(null);
  }
}
