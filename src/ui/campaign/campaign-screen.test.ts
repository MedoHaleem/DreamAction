// @vitest-environment happy-dom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { UPGRADES } from "../../arena/upgrades";
import {
  actSeen, agreed, endingSeen, entered, isOpen, type Journey, JOURNEY_KEY, type JourneyStorage, loadJourney, prologueSeen, reached, restart, saveJourney, told, woke,
} from "../../game/campaign/journey";
import { NIGHT_STORIES, SCENES } from "../../game/campaign/night-stories";
import { type Act, nightAt, NIGHTS } from "../../game/campaign/nights";
import type { NightStory, Waking } from "../../game/campaign/night-story";
import type { StoryLine } from "../../game/campaign/story";
import { chatWith, TOWNSPEOPLE } from "../../game/campaign/townspeople";
import type { LevelName } from "../../levels/world";
import { campaignArtUrl, dreamArtUrl } from "./campaign-art";
import { CampaignScreen, type CampaignScreenOptions } from "./campaign-screen";
import { type SoundOutput, TownSound } from "./town-sound";
import type { TownStage, TownStageFactory, TownStageOptions } from "./town-stage";

/** Scenes of every kind; the real ones belong to the writer. */
vi.mock("../../game/campaign/night-stories", async (original) => {
  const says = (text: string, more = {}) => ({ who: "narrator", text, ...more });
  return {
    ...(await original<object>()),
    SCENES: {
      prologue: [says("Night falls."), says("A room.", { picture: "scene_chair" }), says("Still that room."), says("No such painting.", { picture: "nowhere" }), says("The river.", { shot: 0 }), says("Still the river.")],
      acts: { 2: [says("Second act."), says("Somebody waits.")], 3: [says("Third act.", { shot: 1 }), says("A cat.")], 4: [says("Fourth act.", { picture: "town_night" })] },
      ending: [says("Before dawn.", { shot: 2 }), says("Light.", { picture: "town_night" })],
    },
  };
});

const { pharmacy: mariam, street: kamal, train: sayed } = NIGHT_STORIES;
const texts = (...groups: (readonly StoryLine[])[]): string[] => groups.flat().map(({ text }) => text);
const dreamOf = ({ questions }: NightStory): readonly StoryLine[] => questions.find(({ id }) => id === "dream")!.answer;

const query = <T extends HTMLElement = HTMLElement>(selector: string): T | null => document.querySelector<T>(selector);
const get = <T extends HTMLElement = HTMLElement>(selector: string): T => {
  const element = query<T>(selector);
  if (!element) throw new Error(`Missing ${selector}`);
  return element;
};
const page = (level: LevelName): HTMLElement => get(`[data-level="${level}"]`);
const row = (level: LevelName, action: string): HTMLButtonElement => page(level).querySelector(`[data-action="${action}"]`)!;
const hud = (action: string): HTMLButtonElement => get(`.town__hud [data-action="${action}"]`);
const talk = (): HTMLElement => get(".talk");
const line = (): string => get(".talk__line").textContent ?? "";
const spoken = (): string => get(".talk__spoken").textContent ?? "";
const choice = (id: string): HTMLButtonElement => get(`.talk [data-option-id="${id}"]`);
const painting = (): string | null => (get(".town__painting").hidden ? null : get(".town__painting").lastElementChild!.querySelector("img")!.getAttribute("src"));
const [FIRST, SECOND] = nightAt("pharmacy").gifts;
const settle = (): Promise<void> => new Promise((resolve) => setTimeout(resolve, 0));

function press(key: string, init: KeyboardEventInit = {}, on: Element = document.activeElement ?? document.body): KeyboardEvent {
  const event = new KeyboardEvent("keydown", { key, bubbles: true, cancelable: true, ...init });
  on.dispatchEvent(event);
  return event;
}

async function click(button: HTMLElement): Promise<void> {
  button.click();
  await settle();
}
const next = (): Promise<void> => click(get('.talk [data-action="next"]'));
const skip = (): Promise<void> => click(get('.talk [data-action="leave"]'));

/** Reads on until there is something to choose, or the panel closes. */
async function readOn(): Promise<string[]> {
  const heard: string[] = [];
  while (!talk().hidden && !query(".talk__choices button")) {
    heard.push(line());
    await next();
  }
  return heard;
}

let storage: JourneyStorage;
let screen: CampaignScreen;
let onDream: ReturnType<typeof vi.fn<CampaignScreenOptions["onDream"]>>;
let sound: { [K in keyof SoundOutput]: ReturnType<typeof vi.fn<SoundOutput[K]>> };
const saved = (): Journey => loadJourney(storage);

function openScreen(options: Partial<CampaignScreenOptions> = {}, journey?: Journey): void {
  if (journey) saveJourney(storage, journey);
  let muted = false;
  onDream = vi.fn<CampaignScreenOptions["onDream"]>();
  sound = { play: vi.fn(), music: vi.fn(), ambience: vi.fn(), speak: vi.fn((_url: string | null, onEnd?: () => void) => onEnd?.()) };
  screen = new CampaignScreen({ onDream, onMute: () => (muted = !muted), isMuted: () => muted, sound, storage, reducedMotion: true, ...options });
  screen.open();
}

function fakeTown(): { factory: TownStageFactory; stage: { [K in keyof TownStage]: ReturnType<typeof vi.fn<TownStage[K]>> }; options: () => TownStageOptions } {
  let given: TownStageOptions | null = null;
  const stage = {
    resume: vi.fn(), suspend: vi.fn(), focus: vi.fn(), speak: vi.fn(), settle: vi.fn(), playRiver: vi.fn(), playDream: vi.fn(), fallAsleep: vi.fn(async () => {}), dispose: vi.fn(),
  };
  return {
    stage,
    factory: vi.fn(async (options: TownStageOptions) => {
      given = options;
      return stage;
    }),
    options: () => given!,
  };
}
const withTown = async (journey: Journey = started, options: Partial<CampaignScreenOptions> = {}) => {
  const town = fakeTown();
  openScreen({ createTown: town.factory, ...options }, journey);
  await settle();
  return town;
};

const started = prologueSeen(restart());
const met = (journey: Journey, ...levels: LevelName[]): Journey => levels.reduce(agreed, journey);
/** Comes out of a dream, with the waking still untold. */
const outOf = (journey: Journey, level: LevelName, how: Waking): Journey => woke(entered(journey, level, nightAt(level).gifts[0]), level, how);
const won = (journey: Journey, ...levels: LevelName[]): Journey => levels.reduce((so, level) => told(outOf(so, level, "won")), journey);
const through = (act: Act): LevelName[] => NIGHTS.filter((night) => night.act <= act).map(({ level }) => level);
const pastAct = (act: 1 | 2 | 3): Journey => actSeen(won(started, ...through(act)));
const allWon = actSeen(won(pastAct(3), "shuttered"));
const finished = endingSeen(allWon);

beforeEach(() => {
  document.body.innerHTML = '<div id="app-root"></div>';
  const kept = new Map<string, string>();
  storage = { getItem: (key) => kept.get(key) ?? null, setItem: (key, value) => void kept.set(key, value) };
});

afterEach(() => {
  screen.close();
  vi.useRealTimers();
  vi.restoreAllMocks();
});

describe("the first start", () => {
  it("plays the prologue once, holding each painting until a line names another picture", async () => {
    const scene = vi.spyOn(TownSound.prototype, "scene");
    const town = fakeTown();
    openScreen({ createTown: town.factory });
    expect(scene).toHaveBeenCalledExactlyOnceWith("prologue");
    expect(get('.talk [data-action="leave"]').textContent).toBe("Skip");
    expect(get(".town__list").hidden).toBe(true);
    expect([hud("notebook").hidden, hud("begin-again").hidden]).toEqual([true, true]);
    const seen: unknown[] = [];
    for (const _ of SCENES.prologue) {
      seen.push(painting());
      await next();
    }
    const room = campaignArtUrl("scene_chair");
    expect(room).not.toBeNull();
    // A painting that does not exist changes nothing, and the river needs none.
    expect(seen).toEqual([campaignArtUrl("town_night"), room, room, room, null, null]);
    expect(town.stage.playRiver, "a held shot is not begun again").toHaveBeenCalledExactlyOnceWith(0);
    expect(saved().prologueSeen).toBe(true);
    expect([talk().hidden, get("#town").dataset.scene, get("#town").dataset.view]).toEqual([true, undefined, "street"]);
    expect(town.stage.resume).toHaveBeenCalledTimes(1);

    screen.close();
    screen.open();
    await settle();
    expect(talk().hidden).toBe(true);
  });

  it("can be skipped, by keyboard as well", async () => {
    for (const leave of [skip, async () => void press("Escape")]) {
      openScreen({}, restart());
      await leave();
      await settle();
      expect(talk().hidden).toBe(true);
      expect(get(".town__list").hidden).toBe(false);
      expect(saved()).toEqual(started);
      screen.close();
    }
  });

  it("is owed again to a player who closed the page in the middle of it", async () => {
    openScreen();
    await next();
    screen.close();
    await settle();
    expect(saved().prologueSeen).toBe(false);
    screen.open();
    expect(line()).toBe(SCENES.prologue[0]!.text);
  });

  it("keeps the painting where the river cannot be drawn", async () => {
    openScreen();
    for (let i = 0; i < 4; i++) await next();
    expect(line()).toBe("The river.");
    expect(painting()).toBe(campaignArtUrl("scene_chair"));
  });
});

describe("notebook", () => {
  it("is the whole campaign when no town can be drawn, and hides who comes later", () => {
    openScreen({}, started);
    expect(document.querySelectorAll("#app-root > #town")).toHaveLength(1);
    expect(get(".town__list").hidden).toBe(false);
    expect(hud("notebook").hidden).toBe(true);
    expect(get(".town__progress").textContent).toBe("0/9 at peace");
    expect(get<HTMLAnchorElement>(".town__hud a").getAttribute("href")).toBe("levels.html");
    expect([...document.querySelectorAll(".town__acts section")].map((act) => act.querySelectorAll("li").length)).toEqual([3, 3, 2, 1]);
    for (const text of [kamal.name, kamal.role, kamal.place, kamal.rumour, "Not met yet"]) expect(page("street").textContent).toContain(text);
    expect(row("pharmacy", "talk").disabled).toBe(false);
    expect(row("pharmacy", "dream").disabled).toBe(true);
    const closed = [...document.querySelectorAll('[data-status="closed"]')];
    expect(closed).toHaveLength(6);
    expect(new Set(closed.map((one) => one.querySelector("h4")!.textContent))).toEqual(new Set(["A Sleepless Neighbour"]));
    expect(closed.some((one) => one.querySelector("button, img"))).toBe(false);
    expect(get(".town__acts").textContent).not.toContain(NIGHT_STORIES.opera.name);
    expect(document.activeElement?.tagName).toBe("H2");
  });

  it("shows a picture of everybody it names", () => {
    openScreen({}, finished);
    expect(document.querySelectorAll(".night")).toHaveLength(9);
    for (const { level } of NIGHTS) expect(page(level).querySelector("img")?.getAttribute("src"), level).toBeTruthy();
    expect(page("pharmacy").querySelector("img")!.getAttribute("src")).toBe(campaignArtUrl("portrait_mariam"));
  });

  it("goes straight back in with the memory carried last, and asks for one where there is none", async () => {
    openScreen({}, told(outOf(met(started, "street"), "pharmacy", "left")));
    expect(page("pharmacy").textContent).toContain("remains open");
    expect(page("pharmacy").textContent).toContain(mariam.gifts[0].memory);
    expect(page("street").textContent).toContain("No memory chosen yet");
    await click(row("street", "dream"));
    expect(await readOn()).toEqual(texts(kamal.offer));
    await click(choice("later"));
    expect(onDream).not.toHaveBeenCalled();
    await click(row("pharmacy", "dream"));
    expect(onDream).toHaveBeenCalledExactlyOnceWith("pharmacy", FIRST);
    expect(saved()).toMatchObject({ inside: "pharmacy", nights: { pharmacy: { tries: 2 } } });
  });

  it("calls the last dream his own", () => {
    openScreen({}, told(outOf(pastAct(3), "shuttered", "left")));
    expect(page("shuttered").textContent).toContain("your own dream remains open");
    expect(row("shuttered", "dream").getAttribute("aria-label")).toBe("Enter your own dream");
    expect(row("opera", "dream").getAttribute("aria-label")).toBe(`Walk ${NIGHT_STORIES.opera.name}'s dream again`);
  });

  it("shows how each night went, and offers a won one only as a second walk", () => {
    openScreen({}, won(started, "pharmacy"));
    expect(get(".town__progress").textContent).toBe("1/9 at peace");
    expect(page("pharmacy").textContent).toContain("At peace");
    expect(page("pharmacy").textContent).not.toContain(mariam.rumour);
    expect(row("pharmacy", "dream").textContent).toBe("Dream Again");
    expect(row("pharmacy", "dream").classList).not.toContain("go");
    expect(get(".town__intro").hidden).toBe(false);
  });

  it("starts over only after a confirmation, and then from the prologue", async () => {
    const journey = won(started, "pharmacy");
    openScreen({}, journey);
    hud("begin-again").focus();
    await click(hud("begin-again"));
    expect(get("#veil").getAttribute("aria-labelledby")).toBe("veil-title");
    expect(document.activeElement, "a second Enter keeps it").toBe(get('#veil [data-answer="no"]'));
    await click(get('#veil [data-answer="no"]'));
    expect(query("#veil")).toBeNull();
    expect(document.activeElement).toBe(hud("begin-again"));
    expect(saved()).toEqual(journey);

    await click(hud("begin-again"));
    expect(press("Escape").defaultPrevented).toBe(true);
    await settle();
    expect(query("#veil")).toBeNull();
    expect(document.activeElement).toBe(hud("begin-again"));
    expect(saved()).toEqual(journey);

    await click(hud("begin-again"));
    await click(get('#veil [data-answer="yes"]'));
    expect(saved()).toEqual(restart());
    expect(line()).toBe(SCENES.prologue[0]!.text);
    await skip();
    expect(get(".town__progress").textContent).toBe("0/9 at peace");
    expect(row("pharmacy", "dream").disabled).toBe(true);
  });

  it("does not let the second half of a double click answer the question", async () => {
    openScreen({}, won(started, "pharmacy"));
    await click(hud("begin-again"));
    get('#veil [data-answer="yes"]').dispatchEvent(new MouseEvent("click", { bubbles: true, detail: 2 }));
    await settle();
    expect(query("#veil")).not.toBeNull();
    press("Escape");
  });

  it("starts a new campaign from a damaged save", async () => {
    storage.setItem(JOURNEY_KEY, '{"version":1,"nights":{"train":');
    openScreen();
    expect(line()).toBe(SCENES.prologue[0]!.text);
    expect(get(".town__progress").textContent).toBe("0/9 at peace");
  });

  it("mutes from the bar", async () => {
    openScreen({}, started);
    await click(hud("mute"));
    expect(hud("mute").textContent).toBe("Sound: Off");
    expect(hud("mute").getAttribute("aria-pressed")).toBe("true");
  });

  it("says so when the browser keeps nothing", async () => {
    openScreen({ storage: null });
    await skip();
    expect(get(".town__notice").textContent).toContain("Storage is disabled in this browser");
  });

  it("sends nobody into a dream that the browser would not remember", async () => {
    const full: JourneyStorage = { getItem: () => null, setItem: () => { throw new Error("full"); } };
    for (const blocked of [null, full]) {
      const town = await withTown(undefined, { storage: blocked });
      await skip();
      town.options().onTalk("sayed");
      await readOn();
      await click(choice("dream"));
      await readOn();
      await click(choice("look"));
      await readOn();
      expect(get(".town__list").hidden).toBe(true);
      await click(choice(nightAt("train").gifts[0]));
      expect(onDream).not.toHaveBeenCalled();
      expect(town.stage.fallAsleep).not.toHaveBeenCalled();
      // He was in the street; the reason stands in the notebook.
      expect([talk().hidden, get(".town__list").hidden, get("#town").dataset.asleep]).toEqual([true, false, undefined]);
      expect(get(".town__notice").textContent).toContain("dreams cannot be entered");
      expect(town.stage.focus).toHaveBeenLastCalledWith(null);
      expect(town.stage.suspend).toHaveBeenCalled();
      expect(row("train", "dream").disabled, "Sayed has agreed all the same").toBe(false);
      await click(hud("notebook"));
      expect(get("#town").dataset.view).toBe("street");
      screen.close();
    }
  });
});

describe("conversation", () => {
  it("runs from the opening through the questions to a memory and the dream", async () => {
    openScreen({}, started);
    await click(row("pharmacy", "talk"));
    expect(talk().getAttribute("role")).toBe("dialog");
    expect(talk().getAttribute("aria-label")).toBe(mariam.name);
    expect(get(".town__list").hidden).toBe(true);
    expect(await readOn()).toEqual(texts(mariam.opening));

    const other = mariam.questions.find(({ id }) => id !== "dream")!;
    expect(choice("look").disabled).toBe(true);
    await click(choice(other.id));
    expect(await readOn()).toEqual(texts(other.answer));
    expect(choice(other.id).dataset.asked).toBe("true");
    expect(choice("dream").dataset.asked).toBeUndefined();
    // The keyboard waits at something not asked yet.
    expect(document.activeElement).toBe(choice(mariam.questions.find(({ id }) => id !== other.id)!.id));

    await click(choice("look"));
    expect(await readOn()).toEqual(texts(mariam.consent, mariam.offer));
    expect(saved().nights.pharmacy.status).toBe("agreed");
    expect(onDream).not.toHaveBeenCalled();
    expect([...document.querySelectorAll<HTMLElement>(".talk__choices button")].map(({ dataset }) => dataset.optionId)).toEqual([FIRST, SECOND, "later"]);
    expect(choice(SECOND).querySelector("span")!.textContent).toBe(`Enter with ${mariam.gifts[1].memory}`);
    expect(choice(SECOND).querySelector("small")!.textContent).toBe(`${UPGRADES[SECOND].name}. ${UPGRADES[SECOND].tagline}`);
    await click(choice(SECOND));
    expect(onDream).toHaveBeenCalledExactlyOnceWith("pharmacy", SECOND);
    expect(saved()).toMatchObject({ inside: "pharmacy", nights: { pharmacy: { status: "agreed", tries: 1, gift: SECOND } } });
    expect(talk().hidden).toBe(true);
  });

  it("can be declined, and then the dream stays open", async () => {
    openScreen({}, met(started, "pharmacy"));
    await click(row("pharmacy", "talk"));
    expect(await readOn()).toEqual(texts(mariam.again, mariam.offer));
    expect(get('.talk [data-action="leave"]').hidden, "Not right now says it already").toBe(true);
    await click(choice("later"));
    expect(onDream).not.toHaveBeenCalled();
    expect(get(".town__list").hidden).toBe(false);
    expect(document.activeElement).toBe(row("pharmacy", "dream"));
  });

  it("makes small talk with somebody at peace, and may walk their dream again", async () => {
    openScreen({}, won(started, "pharmacy"));
    await click(row("pharmacy", "talk"));
    expect(await readOn()).toEqual(texts(mariam.healed));
    await click(choice("later"));
    expect(talk().hidden).toBe(true);
    expect(document.activeElement).toBe(row("pharmacy", "talk"));

    await click(row("pharmacy", "talk"));
    await readOn();
    await click(choice("enter"));
    expect(await readOn()).toEqual(texts(mariam.offer));
    await click(choice(SECOND));
    expect(onDream).toHaveBeenCalledExactlyOnceWith("pharmacy", SECOND);
    expect(saved().nights.pharmacy).toMatchObject({ status: "won", gift: SECOND });
  });

  it("plays by keyboard alone", async () => {
    openScreen({}, started);
    await click(row("street", "talk"));
    const read = async (lines: readonly StoryLine[], key: string): Promise<void> => {
      for (const { text } of lines) {
        expect(line()).toBe(text);
        press(key, {}, document.body);
        await settle();
      }
    };
    await read(kamal.opening, "Enter");
    press("4");
    await settle();
    expect(query(".talk__choices button"), "4 is not open before a question").not.toBeNull();
    press("1");
    await settle();
    await read(kamal.questions[0]!.answer, " ");
    press("4");
    await settle();
    await read([...kamal.consent, ...kamal.offer], "Enter");
    press("1");
    await settle();
    expect(onDream).toHaveBeenCalledExactlyOnceWith("street", nightAt("street").gifts[0]);
  });

  it("leaves on Escape without giving permission, and stops listening", async () => {
    openScreen({}, started);
    await click(row("street", "talk"));
    press("Escape");
    await settle();
    expect(talk().hidden).toBe(true);
    expect(saved().nights.street.status).toBe("new");
    expect(document.activeElement).toBe(row("street", "talk"));
    expect(press("Enter").defaultPrevented).toBe(false);
  });

  it("does not run on while a key is held, or while a dialog is over it", async () => {
    openScreen({}, started);
    await click(row("street", "talk"));
    const veil = document.createElement("div");
    veil.id = "veil";
    press("Enter", { repeat: true }, document.body);
    document.body.append(veil);
    press("Enter", {}, document.body);
    press("Escape", {}, document.body);
    await settle();
    expect(line()).toBe(kamal.opening[0]!.text);
    expect(talk().hidden).toBe(false);
  });

  it("does not let a double click on Next press the answer that takes its place", async () => {
    vi.useFakeTimers();
    openScreen({}, met(started, "pharmacy"));
    row("pharmacy", "talk").click();
    const tap = async (button: HTMLElement): Promise<void> => {
      button.dispatchEvent(new MouseEvent("click", { bubbles: true, detail: 1 }));
      await vi.advanceTimersByTimeAsync(0);
    };
    for (const _ of [...mariam.again, ...mariam.offer]) await tap(get('.talk [data-action="next"]'));
    await tap(choice("later"));
    expect(talk().hidden).toBe(false);
    await vi.advanceTimersByTimeAsync(1000);
    await tap(choice("later"));
    expect(talk().hidden).toBe(true);
  });

  it("does not let quick tapping of Enter press the answer after the last line", async () => {
    vi.useFakeTimers();
    openScreen({}, met(started, "pharmacy"));
    row("pharmacy", "talk").click();
    for (const _ of [...mariam.again, ...mariam.offer]) {
      press("Enter", {}, document.body);
      await vi.advanceTimersByTimeAsync(0);
    }
    const passes = (key: string): boolean => !press(key, {}, choice(FIRST)).defaultPrevented;
    await vi.advanceTimersByTimeAsync(130);
    expect([passes("Enter"), passes(" ")]).toEqual([false, false]);
    await vi.advanceTimersByTimeAsync(400);
    expect(passes("Enter")).toBe(true);
  });

  it("writes a line out, but tells screen readers once", async () => {
    vi.useFakeTimers();
    openScreen({ reducedMotion: false }, started);
    row("pharmacy", "talk").click();
    const { text } = mariam.opening[0]!;
    const written = (): string => get(".talk__line > span").textContent ?? "";
    expect(written()).toBe("");
    expect(line()).toBe(text);
    expect(spoken()).toContain(text);
    expect(get(".talk__line").getAttribute("aria-hidden")).toBe("true");
    vi.advanceTimersByTime(48);
    expect(written().length).toBeGreaterThan(1);
    expect(written().length).toBeLessThan(text.length);
    // The first press finishes the line, the second moves on.
    press("Enter", {}, document.body);
    expect([written(), line()]).toEqual([text, text]);
    press("Enter", {}, document.body);
    await vi.advanceTimersByTimeAsync(0);
    if (mariam.opening[1]) expect([written(), line()]).toEqual(["", mariam.opening[1].text]);
    else expect(query(".talk__choices button")).not.toBeNull();
  });

  it("shows the dream over the page while somebody tells it", async () => {
    openScreen({}, started);
    const dream = vi.spyOn(TownSound.prototype, "dream");
    await click(row("train", "talk"));
    await readOn();
    await click(choice(sayed.questions.find(({ id }) => id !== "dream")!.id));
    await readOn();
    expect(painting()).toBeNull();
    await click(choice("dream"));
    expect([painting(), get("#town").dataset.scene]).toEqual([dreamArtUrl("train"), "dream"]);
    expect(painting()).toBeTruthy();
    await readOn();
    expect([painting(), get("#town").dataset.scene]).toEqual([null, undefined]);
    expect(dream.mock.calls).toEqual([...dreamOf(sayed).keys(), null].map((at) => ["sayed", at]));
  });
});

describe("coming back from a dream", () => {
  it("tells of a dream he left, and offers it again", async () => {
    openScreen({}, outOf(started, "pharmacy", "left"));
    expect(line()).toBe(mariam.waking.left[0]!.text);
    expect(await readOn()).toEqual(texts(mariam.waking.left, mariam.offer));
    expect(saved().waking).toBeNull();
    await click(choice(SECOND));
    expect(onDream).toHaveBeenCalledExactlyOnceWith("pharmacy", SECOND);
    expect(saved().nights.pharmacy).toEqual({ status: "agreed", tries: 2, gift: SECOND });
  });

  it("takes a page that was closed in the middle of a dream for one he left", async () => {
    openScreen({}, entered(started, "pharmacy", FIRST));
    expect(saved()).toMatchObject({ inside: null, waking: { level: "pharmacy", how: "left" } });
    expect(await readOn()).toEqual(texts(mariam.waking.left, mariam.offer));
    await click(choice("later"));
    expect(document.activeElement).toBe(row("pharmacy", "dream"));
  });

  it("tells of a dream he won, and asks nothing", async () => {
    openScreen({}, outOf(started, "pharmacy", "won"));
    expect(await readOn()).toEqual(texts(mariam.waking.won));
    expect(talk().hidden).toBe(true);
    expect(saved()).toEqual(won(started, "pharmacy"));
    expect(document.activeElement).toBe(row("pharmacy", "talk"));
  });

  it("tells it again if the page closed before the end, but not once he walked away from it", async () => {
    openScreen({}, outOf(started, "pharmacy", "won"));
    screen.close();
    await settle();
    expect(saved().waking).not.toBeNull();
    screen.open();
    expect(line()).toBe(mariam.waking.won[0]!.text);
    press("Escape");
    await settle();
    expect(saved().waking).toBeNull();
  });

  it("does not tell the story of somebody at peace a second time", async () => {
    for (const how of ["won", "left"] as const) {
      const town = await withTown(outOf(won(started, "pharmacy"), "pharmacy", how));
      expect(talk().hidden).toBe(true);
      expect(saved().waking).toBeNull();
      expect(town.stage.resume).toHaveBeenCalledExactlyOnceWith(expect.anything(), { beside: "mariam", hold: false });
      screen.close();
    }
  });

  it("waits for the town to wake up in, beside them and with the camera on them", async () => {
    const wake = vi.spyOn(TownSound.prototype, "wake");
    const town = fakeTown();
    let arrive = (): void => {};
    openScreen({ createTown: (options) => new Promise((resolve) => (arrive = () => void town.factory(options).then(resolve))) }, outOf(started, "pharmacy", "won"));
    await settle();
    expect(talk().hidden).toBe(true);
    expect(get(".town__loading").textContent).toContain("Waking");
    expect([hud("notebook").hidden, hud("begin-again").hidden]).toEqual([true, true]);
    expect(press("Escape").defaultPrevented).toBe(false);
    arrive();
    await settle();
    expect(town.stage.resume).toHaveBeenCalledExactlyOnceWith(expect.objectContaining({ people: expect.objectContaining({ mariam: "rests", kamal: "waiting" }) }), { beside: "mariam", hold: true });
    expect(town.stage.focus).toHaveBeenLastCalledWith("mariam");
    expect(wake).toHaveBeenCalledExactlyOnceWith("mariam", "won");
    expect(town.stage.settle).not.toHaveBeenCalled();
    await readOn();
    expect(town.stage.settle).toHaveBeenLastCalledWith("mariam");
    expect(town.stage.focus).toHaveBeenLastCalledWith(null);
    expect(town.stage.resume.mock.lastCall![1]).toBeUndefined();
    expect(document.activeElement).toBe(get("#town"));
  });

  it("does not wait for ever, and wakes on the notebook then", async () => {
    vi.useFakeTimers();
    openScreen({ createTown: () => new Promise(() => {}) }, outOf(started, "pharmacy", "won"));
    expect(talk().hidden).toBe(true);
    await vi.advanceTimersByTimeAsync(20_000);
    expect(line()).toBe(mariam.waking.won[0]!.text);
    expect(get("#town").dataset.view).toBe("page");
  });

  it("changes the place of Mariam and Kamal at the line that tells of it", async () => {
    for (const [level, story, mark] of [["pharmacy", mariam, "sits"], ["street", kamal, "company"]] as const) {
      const town = await withTown(outOf(started, level, "won"));
      const changes = story.waking.won.findIndex(({ sound }) => sound === mark);
      expect(story.waking.won[changes]?.settle).toBe(story.who);
      for (let at = 0; !talk().hidden; at++) {
        expect(town.stage.settle.mock.calls).toEqual(changes >= 0 && at >= changes ? [[story.who]] : []);
        await next();
      }
      expect(town.stage.settle).toHaveBeenLastCalledWith(story.who);
      screen.close();
    }
  });
});

describe("a dream that is still open", () => {
  const at = { part: 3, upgrades: [FIRST, "toy" as const], spent: 200, tries: 2 };
  const asleep = (journey: Journey = started): Journey => reached(entered(journey, "pharmacy", FIRST), "pharmacy", at);
  const ids = (): (string | undefined)[] => [...document.querySelectorAll<HTMLElement>(".talk [data-option-id]")].map((one) => one.dataset.optionId);

  it("is offered as he wakes from a page that was closed, and goes on as it was", async () => {
    openScreen({}, asleep());
    expect(await readOn()).toEqual(texts(mariam.waking.left));
    expect(ids()).toEqual(["continue", "new", "later"]);
    expect(choice("continue").textContent).toContain("Resume from Section 4");
    expect(document.activeElement).toBe(choice("continue"));
    await click(choice("continue"));
    expect(onDream).toHaveBeenCalledExactlyOnceWith("pharmacy", FIRST);
    expect(saved()).toMatchObject({ inside: "pharmacy", waking: null, nights: { pharmacy: { tries: 1, gift: FIRST, reached: at } } });
  });

  it("is given up only once a memory was chosen for a new one", async () => {
    openScreen({}, told(woke(asleep(), "pharmacy", "left")));
    for (const last of ["later", SECOND]) {
      await click(row("pharmacy", "talk"));
      expect(await readOn()).toEqual(texts(mariam.again));
      await click(choice("new"));
      expect(await readOn()).toEqual(texts(mariam.offer));
      expect(saved().nights.pharmacy.reached).toEqual(at);
      await click(choice(last));
    }
    expect(onDream).toHaveBeenCalledExactlyOnceWith("pharmacy", SECOND);
    expect(saved().nights.pharmacy).toEqual({ status: "agreed", tries: 2, gift: SECOND });
  });

  it("goes on straight from the notebook, which says how far he came", async () => {
    openScreen({}, told(woke(asleep(), "pharmacy", "left")));
    expect(page("pharmacy").textContent).toContain("Woke in Section 4 — their dream remains open.");
    expect(page("pharmacy").textContent).toContain("Talk to start a new dream.");
    expect(row("pharmacy", "dream").textContent).toBe("Continue Dream");
    await click(row("pharmacy", "dream"));
    expect(onDream).toHaveBeenCalledExactlyOnceWith("pharmacy", FIRST);
    expect(saved().nights.pharmacy).toMatchObject({ tries: 1, reached: at });
  });

  it("can be a second walk through a night that was won", async () => {
    openScreen({}, told(woke(asleep(won(started, "pharmacy")), "pharmacy", "left")));
    expect(page("pharmacy").textContent).toContain("At peace");
    expect(row("pharmacy", "dream").textContent).toBe("Continue Dream");
    await click(row("pharmacy", "talk"));
    await readOn();
    await click(choice("enter"));
    expect(ids()).toEqual(["continue", "new", "later"]);
    await click(choice("later"));
    expect(onDream).not.toHaveBeenCalled();
    expect(saved().nights.pharmacy).toMatchObject({ status: "won", reached: at });
  });
});

describe("two tabs with the town", () => {
  /** What the level's page, or a town in another tab, does to the save meanwhile. */
  const meanwhile = (change: (journey: Journey) => Journey): void => void saveJourney(storage, change(saved()));

  it("do not lose a night that was won in the other one", async () => {
    openScreen({}, met(started, "train", "street"));
    meanwhile((now) => outOf(now, "train", "won"));
    await click(row("street", "dream"));
    await readOn();
    await click(choice(nightAt("street").gifts[0]));
    expect(onDream).toHaveBeenCalledTimes(1);
    expect(saved()).toMatchObject({ inside: "street", nights: { train: { status: "won", tries: 1 }, street: { status: "agreed", tries: 1 } } });
  });

  it("leave the waking to be told where he wakes, and the notebook open meanwhile", async () => {
    const town = await withTown(met(started, "pharmacy"));
    meanwhile((now) => outOf(now, "train", "won"));
    town.options().onTalk("mariam");
    await readOn();
    await click(choice("later"));
    expect(saved().waking).toEqual({ level: "train", how: "won", news: true });
    expect([hud("notebook").hidden, talk().hidden]).toEqual([false, true]);
    expect(town.stage.focus).toHaveBeenLastCalledWith(null);
  });

  it("clear only the waking that they told", async () => {
    openScreen({}, outOf(started, "pharmacy", "left"));
    meanwhile((now) => woke(now, "pharmacy", "won"));
    await readOn();
    expect(saved()).toMatchObject({ waking: { level: "pharmacy", how: "won" }, nights: { pharmacy: { status: "won" } } });
  });

  it("open the act that a night won in the other one was missing, after the talk", async () => {
    const town = await withTown(won(met(started, "pharmacy"), "train", "street"));
    meanwhile((now) => won(now, "pharmacy"));
    town.options().onTalk("mariam");
    await readOn();
    await click(choice("later"));
    expect(line()).toBe("Second act.");
    await readOn();
    expect(saved().actSeen).toBe(2);
    expect(town.stage.focus).toHaveBeenLastCalledWith(null);
    expect(get("#town").dataset.scene).toBeUndefined();
  });
});

describe("the acts", () => {
  it("opens the next one after the waking that ends the last, in the same street", async () => {
    const act = vi.spyOn(TownSound.prototype, "scene");
    const town = await withTown(outOf(won(started, "train", "street"), "pharmacy", "won"));
    expect(saved().actSeen).toBe(1);
    for (const _ of mariam.waking.won) await next();
    expect(act).toHaveBeenCalledExactlyOnceWith("act");
    expect(line()).toBe("Second act.");
    // Nothing is shown for it: the street and the close-up stay as they were.
    expect(town.stage.resume).toHaveBeenCalledTimes(1);
    expect(town.stage.focus).toHaveBeenLastCalledWith("mariam");
    expect([painting(), get("#town").dataset.view, get("#town").dataset.scene]).toEqual([null, "street", "played"]);
    town.options().onTalk("kamal");
    expect(await readOn()).toEqual(texts(SCENES.acts[2]));
    expect(saved()).toMatchObject({ actSeen: 2, waking: null });
    expect(town.stage.focus).toHaveBeenLastCalledWith(null);
    expect(town.stage.resume).toHaveBeenLastCalledWith(expect.objectContaining({ people: expect.objectContaining({ idris: "waiting", hamada: "later" }) }), undefined);

    screen.close();
    screen.open();
    await settle();
    expect(talk().hidden, "it is played once").toBe(true);
  });

  it("still owes one to a player who closed the page before it, beside somebody he helped", async () => {
    const town = await withTown(won(started, ...through(1)));
    expect(line()).toBe("Second act.");
    expect(town.stage.resume).toHaveBeenLastCalledWith(expect.anything(), { beside: "mariam", hold: false });
    expect(town.stage.focus).toHaveBeenLastCalledWith("mariam");
    screen.close();

    const river = await withTown(won(pastAct(1), "rooftops", "stairwell", "bridge"));
    expect(river.stage.playRiver).toHaveBeenCalledExactlyOnceWith(1);
    await skip();
    expect(saved().actSeen).toBe(3);
    expect(river.stage.resume).toHaveBeenLastCalledWith(expect.anything(), { beside: "idris", hold: false });
  });

  it("lets nobody in before their act, in the notebook or in the street", async () => {
    const town = await withTown();
    expect(town.stage.resume).toHaveBeenLastCalledWith(
      { dawn: 0, awake: 1, lamp: true, people: { sayed: "waiting", kamal: "waiting", mariam: "waiting", umm_karim: "later", salma: "later", idris: "later", hamada: "later", samira: "later", esmat: "later" } },
      undefined,
    );
    town.options().onTalk("salma");
    expect(await readOn()).toEqual(texts(chatWith("salma", 0)));
    expect(talk().hidden).toBe(true);
    screen.close();
    // The page is new after a night; what she said before it is not.
    const later = await withTown(won(started, "train"));
    later.options().onTalk("salma");
    expect(await readOn()).toEqual(texts(chatWith("salma", 1)));
    later.options().onTalk("kamal");
    expect(line(), "whoever has a night now speaks of it").toBe(kamal.opening[0]!.text);
  });

  it("puts out the lights across the river, until the only one left is his own", async () => {
    const lights: unknown[] = [];
    for (const journey of [started, pastAct(1), pastAct(2), pastAct(3), finished]) {
      const town = await withTown(journey);
      const { awake, lamp } = town.stage.resume.mock.lastCall![0];
      lights.push([awake, lamp]);
      screen.close();
    }
    expect(lights).toEqual([[1, true], [0.5, true], [0, true], [0, true], [0, false]]);
  });

  it("brings the morning a little nearer with every night, and all of it only with the last", async () => {
    const dawns: number[] = [];
    let journey = started;
    for (const level of [...through(4), null]) {
      const town = await withTown(endingSeen(actSeen(journey)));
      dawns.push(town.stage.resume.mock.lastCall![0].dawn);
      screen.close();
      if (level) journey = won(journey, level);
    }
    expect(dawns[0]).toBe(0);
    expect(dawns[8]).toBeCloseTo(0.35);
    expect(dawns[9]).toBe(1);
    expect(dawns).toEqual([...dawns].sort((a, b) => a - b));
  });
});

describe("the ending", () => {
  it("follows the last waking, once, and can be watched again", async () => {
    const played = vi.spyOn(TownSound.prototype, "scene");
    const town = await withTown(outOf(pastAct(3), "shuttered", "won"));
    for (const _ of NIGHT_STORIES.shuttered.waking.won) await next();
    expect(line()).toBe(SCENES.ending[0]!.text);
    expect(town.stage.playRiver).toHaveBeenLastCalledWith(2);
    expect([get("#town").dataset.view, painting()]).toEqual(["street", null]);
    await next();
    expect([get("#town").dataset.view, painting()]).toEqual(["page", campaignArtUrl("town_night")]);
    expect(town.stage.suspend).toHaveBeenCalled();
    expect(get(".town__close").hidden).toBe(true);
    await readOn();
    // The name of it stands over the last picture until the player goes on; by then it is kept.
    expect([saved(), get(".town__close").hidden, painting()]).toEqual([finished, false, campaignArtUrl("town_night")]);
    await click(choice("walk"));
    expect([get(".town__close").hidden, talk().hidden]).toEqual([true, true]);
    expect(get(".town__progress").textContent).toBe("9/9 at peace");
    expect(town.stage.resume.mock.lastCall).toEqual([expect.objectContaining({ dawn: 1, awake: 0, lamp: false }), { beside: null, hold: false }]);

    await click(hud("notebook"));
    expect(get(".town__list h2").textContent).toBe("Everyone Sleeps Tonight");
    expect(get(".town__intro").hidden).toBe(true);
    await click(get('.town__list [data-action="ending"]'));
    expect(await readOn()).toEqual(texts(SCENES.ending));
    await click(choice("walk"));
    expect(played.mock.calls).toEqual([["ending"], ["ending"]]);
    expect(get(".town__list").hidden).toBe(false);
  });

  it("is still owed to a player who closed the page before it, and can be skipped", async () => {
    openScreen({}, won(pastAct(3), "shuttered"));
    expect(get('.town__list [data-action="ending"]').hidden).toBe(true);
    await settle();
    expect(line()).toBe(SCENES.ending[0]!.text);
    await skip();
    expect(saved().endingSeen).toBe(true);
    expect(get('.town__list [data-action="ending"]').hidden).toBe(false);
  });

  it("can begin again from its last picture, but only after a confirmation", async () => {
    for (const [answer, journey] of [["no", finished], ["yes", restart()]] as const) {
      const town = await withTown(allWon);
      await readOn();
      await click(choice("again"));
      await click(get(`#veil [data-answer="${answer}"]`));
      expect(saved()).toEqual(journey);
      expect(town.stage.resume).toHaveBeenLastCalledWith(expect.anything(), { beside: null, hold: false });
      expect(talk().hidden).toBe(answer === "no");
      screen.close();
    }
  });

  it("goes on over the page when the town is lost", async () => {
    const town = await withTown(allWon);
    town.options().onLost!();
    expect([get("#town").dataset.view, line()]).toEqual(["page", SCENES.ending[0]!.text]);
    expect(await readOn()).toEqual(texts(SCENES.ending));
    await click(choice("walk"));
    expect(get(".town__list").hidden).toBe(false);
  });
});

describe("with a town", () => {
  it("shows that it is loading, then hands the player the street", async () => {
    const town = fakeTown();
    openScreen({ createTown: town.factory }, started);
    expect(get(".town__loading").getAttribute("role")).toBe("status");
    expect(get(".town__loading").textContent).toContain("Stepping onto Nile Street");
    expect(get(".town__list").hidden).toBe(true);
    await settle();
    expect(town.options().root.closest("#town")).not.toBeNull();
    expect(get(".town__loading").textContent).toBe("");
    expect(get("#town").dataset.view).toBe("street");
    expect(town.stage.resume).toHaveBeenCalledTimes(1);
  });

  it("holds a talk over the street, with one person close up and speaking", async () => {
    const town = await withTown(started, { reducedMotion: false });
    town.options().onTalk("kamal");
    town.options().onTalk("mariam");
    expect(talk().getAttribute("aria-label")).toBe(kamal.name);
    expect(town.stage.focus).toHaveBeenLastCalledWith("kamal");
    const { who } = kamal.opening[0]!;
    // The narrator has no mouth in town.
    expect(town.stage.speak).toHaveBeenLastCalledWith(who === "narrator" ? null : who);
    press("Enter", {}, document.body);
    expect(town.stage.speak).toHaveBeenLastCalledWith(null);
    press("Escape");
    await settle();
    expect(town.stage.focus).toHaveBeenLastCalledWith(null);
    expect(document.activeElement).toBe(get("#town"));
  });

  it("has a different word with somebody whose night comes later every time, and nothing to save", async () => {
    const town = await withTown();
    const greet = vi.spyOn(TownSound.prototype, "greet");
    town.stage.resume.mockClear();
    const heard: string[][] = [];
    for (let i = 0; i <= TOWNSPEOPLE.salma.chats.length; i++) {
      town.options().onTalk("salma");
      expect(talk().getAttribute("aria-label")).toBe(TOWNSPEOPLE.salma.name);
      expect(town.stage.focus).toHaveBeenLastCalledWith("salma");
      heard.push(await readOn());
      expect([talk().hidden, town.stage.focus.mock.lastCall]).toEqual([true, [null]]);
    }
    const chats = TOWNSPEOPLE.salma.chats.map((chat) => texts(chat));
    expect(heard).toEqual([...chats, chats[0]]);
    expect(greet).toHaveBeenLastCalledWith("salma");
    // The street simply goes on.
    expect(town.stage.resume).not.toHaveBeenCalled();
    expect(saved()).toEqual(started);
    expect(document.activeElement).toBe(get("#town"));
  });

  it("falls asleep on the street before the dream opens, with the way in saved already", async () => {
    const asleep = vi.spyOn(TownSound.prototype, "asleep");
    const town = await withTown(met(started, "pharmacy"), { reducedMotion: false });
    let dark = (): void => {};
    town.stage.fallAsleep.mockImplementation(() => new Promise((resolve) => (dark = resolve)));
    town.options().onTalk("mariam");
    while (!query(".talk__choices button")) await next();
    town.stage.resume.mockClear();
    await click(choice(FIRST));
    expect(asleep).toHaveBeenCalledExactlyOnceWith("mariam");
    expect(saved().inside).toBe("pharmacy");
    expect(get(".town__hud").inert).toBe(true);
    expect(onDream).not.toHaveBeenCalled();
    dark();
    await settle();
    expect(onDream).toHaveBeenCalledExactlyOnceWith("pharmacy", FIRST);
    // It stays dark until the level's page is there.
    expect(town.stage.suspend).toHaveBeenCalled();
    expect(town.stage.resume).not.toHaveBeenCalled();
    town.options().onTalk("kamal");
    expect(talk().hidden).toBe(true);
    expect(get("#town").dataset.asleep).toBe("true");
  });

  it("lies down for the last night: the painting stays from there into the dream, and is there when he wakes", async () => {
    const town = await withTown(actSeen(pastAct(3)), { reducedMotion: false });
    const boat = campaignArtUrl("entry_esmat");
    expect(boat).toBeTruthy();
    town.options().onTalk("esmat");
    while (!query(".talk__choices button")) await next();
    // This is the night that his answers are about, so he may not lie down before he gave them all.
    for (const { id } of NIGHT_STORIES.shuttered.questions) {
      expect(choice("look").disabled, id).toBe(true);
      await click(choice(id));
      while (!query(".talk__choices button")) await next();
    }
    expect(painting()).toBeNull();
    await click(choice("look"));
    while (!line().includes("Then he lies down")) {
      expect(painting()).toBeNull();
      await next();
    }
    while (!query(".talk__choices button")) {
      expect(painting()).toBe(boat);
      await next();
    }
    await click(choice(nightAt("shuttered").gifts[0]));
    expect(town.stage.fallAsleep).not.toHaveBeenCalled();
    expect([painting(), onDream.mock.lastCall?.[0]]).toEqual([boat, "shuttered"]);

    screen.close();
    openScreen({}, woke(saved(), "shuttered", "left"));
    await settle();
    expect(painting()).toBe(boat);
    await readOn();
    await click(choice("later"));
    expect(painting()).toBeNull();
  });

  it("turns to Samira while she hums, though the narrator tells it", async () => {
    const town = await withTown(outOf(pastAct(2), "opera", "won"));
    while (!line().startsWith("She hums")) await next();
    expect(town.stage.speak.mock.calls.slice(-2)).toEqual([["samira"], [null]]);
  });

  it("goes straight into the dream with reduced motion", async () => {
    const town = await withTown(met(started, "pharmacy"));
    town.options().onTalk("mariam");
    await readOn();
    await click(choice(FIRST));
    expect(town.stage.fallAsleep).not.toHaveBeenCalled();
    expect(onDream).toHaveBeenCalledTimes(1);
  });

  it("starts on the notebook for somebody who asked their system for less movement", async () => {
    vi.stubGlobal("matchMedia", () => ({ matches: true }));
    try {
      const town = await withTown();
      expect(get(".town__list").hidden).toBe(false);
      expect(town.stage.resume).not.toHaveBeenCalled();
      expect(hud("notebook").textContent).toBe("Return to Street");
      await click(hud("notebook"));
      expect(town.stage.resume).toHaveBeenCalled();
      expect(get(".town__list").hidden).toBe(true);
    } finally {
      vi.unstubAllGlobals();
    }
  });

  it("opens the notebook over the town, which stops until it closes", async () => {
    const town = await withTown();
    expect(hud("notebook").textContent).toBe("Notebook");
    expect(press("Escape").defaultPrevented).toBe(true);
    expect(get(".town__list").hidden).toBe(false);
    expect(town.stage.suspend).toHaveBeenCalledTimes(1);
    town.options().onTalk("mariam");
    expect(talk().hidden).toBe(true);

    // A talk from the notebook stays on the page, and its Escape ends only the talk.
    town.stage.focus.mockClear();
    await click(row("pharmacy", "talk"));
    expect(talk().hidden).toBe(false);
    press("Escape");
    await settle();
    expect(town.stage.focus).not.toHaveBeenCalled();
    expect([talk().hidden, get(".town__list").hidden]).toEqual([true, false]);
    await click(hud("notebook"));
    expect(get(".town__list").hidden).toBe(true);
    expect(town.stage.resume).toHaveBeenCalledTimes(2);
  });

  it("is played with a gamepad: Start for the notebook, B back out of it, and neither ends a talk by surprise", async () => {
    const down = new Set<number>();
    let frame = (_now: number): void => {};
    vi.stubGlobal("requestAnimationFrame", (run: typeof frame) => ((frame = run), 1));
    Object.defineProperty(navigator, "getGamepads", { configurable: true, value: () => [{ connected: true, axes: [0, 0], buttons: Array.from({ length: 16 }, (_, i) => ({ pressed: down.has(i) })) }] });
    const tap = async (button: number): Promise<void> => {
      down.add(button);
      frame(0);
      down.delete(button);
      frame(0);
      await settle();
    };
    try {
      const town = await withTown();
      frame(0);
      await tap(9);
      expect(get(".town__list").hidden).toBe(false);
      await tap(1);
      expect(get(".town__list").hidden).toBe(true);
      town.options().onTalk("kamal");
      await tap(9);
      expect(line()).toBe(kamal.opening[0]!.text);
      await tap(0);
      expect(line() === kamal.opening[0]!.text && !query(".talk__choices button"), "A reads on").toBe(false);
      await tap(1);
      expect(talk().hidden).toBe(true);
    } finally {
      vi.unstubAllGlobals();
      Reflect.deleteProperty(navigator, "getGamepads");
    }
  });

  it("leaves a player who is already using the notebook alone when the town arrives", async () => {
    const town = fakeTown();
    openScreen({ createTown: town.factory }, met(started, "pharmacy"));
    hud("notebook").click();
    const dream = row("pharmacy", "dream");
    dream.focus();
    await settle();
    expect(get(".town__loading").textContent).toBe("");
    expect(hud("notebook").textContent).toBe("Return to Street");
    expect(row("pharmacy", "dream")).toBe(dream);
    expect(document.activeElement).toBe(dream);
  });

  it("falls back to the notebook when the town cannot be drawn, and says why", async () => {
    openScreen({ createTown: async () => null }, started);
    await settle();
    expect(get(".town__list").hidden).toBe(false);
    expect(hud("notebook").hidden).toBe(true);
    expect(get(".town__notice").textContent).toContain("cannot render the 3D street");
    expect(get('[data-action="retry"]').hidden).toBe(true);
    screen.close();

    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    openScreen({ createTown: () => Promise.reject(new Error("no context")) }, started);
    await settle();
    expect(warn).toHaveBeenCalledTimes(1);
    expect(get(".town__list").hidden).toBe(false);
    // A town that did not arrive is no fault of the device, and may come the next time.
    expect(get(".town__notice").textContent).toContain("failed to load");
    const reload = vi.spyOn(location, "reload").mockImplementation(() => {});
    await click(get('[data-action="retry"]'));
    expect(reload).toHaveBeenCalledTimes(1);
  });

  it("carries on when the graphics card drops the town, and tries again when asked", async () => {
    const town = await withTown();
    town.options().onLost!();
    expect(town.stage.dispose).toHaveBeenCalledTimes(1);
    expect(get("#town").dataset.view).toBe("page");
    expect(get(".town__list").hidden).toBe(false);
    expect(get(".town__notice").textContent).toContain("lost its graphics context");
    await click(get('[data-action="retry"]'));
    expect(town.factory).toHaveBeenCalledTimes(2);
    expect(get(".town__notice").textContent).toBe("");
    expect(get(".town__list").hidden).toBe(true);
    screen.close();

    // Lost while it was still being built.
    const early = fakeTown();
    openScreen({
      createTown: async (options) => {
        options.onLost?.();
        return early.factory(options);
      },
    }, started);
    await settle();
    expect(early.stage.dispose).toHaveBeenCalledTimes(1);
    expect(get(".town__list").hidden).toBe(false);
  });

  it("throws a town away with the screen, even one that arrives late", async () => {
    const town = fakeTown();
    openScreen({ createTown: town.factory }, started);
    screen.close();
    await settle();
    expect(town.stage.dispose).toHaveBeenCalledTimes(1);
    expect(town.stage.resume).not.toHaveBeenCalled();
    expect(query("#town")).toBeNull();
  });

  it("shows every neighbour's dream in the town while walking the street", async () => {
    const acts: readonly [Act, Journey][] = [[1, started], [2, pastAct(1)], [3, pastAct(2)], [4, pastAct(3)]];
    for (const [act, journey] of acts) {
      const town = await withTown(journey);
      const shots = (): unknown[] => town.stage.playDream.mock.calls;
      for (const { who, level } of NIGHTS.filter((night) => night.act === act)) {
        town.stage.playDream.mockClear();
        const answer = dreamOf(NIGHT_STORIES[level]);
        town.options().onTalk(who);
        await readOn();
        await click(choice("dream"));
        expect(get("#town").dataset.scene, who).toBe("dream");
        expect(painting(), who).toBeNull();
        expect(await readOn(), who).toEqual(texts(answer));
        expect(shots(), who).toEqual([...answer.keys(), null].map((at) => [who, at]));
        expect(get("#town").dataset.scene, who).toBeUndefined();
        press("Escape");
        await settle();
      }
      screen.close();
    }
  });

  it("goes on telling the dream over a picture when the town is lost", async () => {
    const town = await withTown();
    town.options().onTalk("kamal");
    await readOn();
    await click(choice("dream"));
    town.options().onLost!();
    expect([get("#town").dataset.view, painting()]).toEqual(["page", dreamArtUrl("street")]);
    town.stage.playDream.mockClear();
    await readOn();
    expect(town.stage.playDream).not.toHaveBeenCalled();
    expect(choice("dream").dataset.asked).toBe("true");
  });

  it("tells the town's sound who is near and whether they sleep", async () => {
    const approach = vi.spyOn(TownSound.prototype, "approach");
    const town = await withTown(won(started, "street"));
    town.options().onApproach!("kamal", -1);
    town.options().onApproach!("sayed", 1);
    expect(approach.mock.calls).toEqual([["kamal", -1, true], ["sayed", 1, false]]);
  });
});

describe("a screen with nothing but fingers", () => {
  beforeEach(() => void vi.stubGlobal("matchMedia", (query: string) => ({ matches: query === "(any-pointer: coarse)" })));
  afterEach(() => void vi.unstubAllGlobals());

  it("says that the dreams need a keyboard, and tells a night to its end without one", async () => {
    const town = await withTown(won(started, "train", "street"));
    expect(get(".town__notice").textContent).toContain("keyboard");
    town.options().onTalk("mariam");
    await readOn();
    await click(choice("dream"));
    await readOn();
    await click(choice("look"));
    await readOn();
    await click(choice("told"));
    expect(onDream).not.toHaveBeenCalled();
    expect(town.stage.resume).toHaveBeenLastCalledWith(expect.anything(), { beside: "mariam", hold: true });
    for (const { text } of mariam.waking.won) {
      expect(line()).toBe(text);
      await next();
    }
    expect(town.stage.settle).toHaveBeenLastCalledWith("mariam");
    // The act that this night was missing follows as it does after a dream that was played.
    expect(line()).toBe("Second act.");
    await readOn();
    expect(saved()).toEqual(pastAct(1));
  });

  it("asks at the notebook too, where a keyboard goes straight in, and still lets him try", async () => {
    openScreen({}, told(outOf(started, "pharmacy", "left")));
    await click(row("pharmacy", "dream"));
    await readOn();
    expect(choice("told").textContent).toContain("keyboard");
    await click(choice(FIRST));
    expect(onDream).toHaveBeenCalledExactlyOnceWith("pharmacy", FIRST);
  });

  it("offers a night that was won only to be played", async () => {
    openScreen({}, won(started, "pharmacy"));
    await click(row("pharmacy", "dream"));
    await readOn();
    expect(query('.talk [data-option-id="told"]')).toBeNull();
  });
});

describe("the whole campaign without a town", () => {
  it("can be played from the first page to the ending", async () => {
    openScreen();
    const heard: string[] = [];
    const readAll = async (): Promise<void> => {
      await settle();
      heard.push(...(await readOn()));
    };
    await readAll();
    for (const { level, gifts } of NIGHTS) {
      expect(isOpen(saved(), level), level).toBe(true);
      await click(row(level, "talk"));
      expect(talk().getAttribute("aria-label")).toBe(NIGHT_STORIES[level].name);
      await readAll();
      const { questions, hearAll } = NIGHT_STORIES[level];
      for (const { id } of hearAll ? questions : questions.slice(0, 1)) {
        await click(choice(id));
        await readAll();
      }
      await click(choice("look"));
      await readAll();
      await click(choice(gifts[1]));
      expect(onDream).toHaveBeenLastCalledWith(level, gifts[1]);
      screen.close();
      // The level's page.
      expect(saved().inside).toBe(level);
      saveJourney(storage, woke(saved(), level, "won"));
      screen.open();
      await readAll();
      if (level === "shuttered") await click(choice("walk"));
      expect([talk().hidden, saved().nights[level].status]).toEqual([true, "won"]);
    }
    expect(saved()).toMatchObject({ actSeen: 4, endingSeen: true, inside: null, waking: null });
    expect(heard.filter((text) => texts(...Object.values(SCENES.acts), SCENES.prologue, SCENES.ending).includes(text)))
      .toEqual(texts(SCENES.prologue, SCENES.acts[2], SCENES.acts[3], SCENES.acts[4], SCENES.ending));
    expect(get(".town__progress").textContent).toBe("9/9 at peace");
  });
});
