// @vitest-environment happy-dom
import { readFileSync } from "node:fs";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { UPGRADES } from "../../src/arena/upgrades";
import { entered, type Journey, JOURNEY_KEY, type JourneyStorage, loadJourney, type Reached, restart, saveJourney, woke } from "../../src/game/campaign/journey";
import { NIGHT_STORIES } from "../../src/game/campaign/night-stories";
import { dreamOf } from "../../src/game/campaign/night-story";
import { NIGHTS } from "../../src/game/campaign/nights";
import { MUTED_KEY } from "../../src/ui/campaign/muted";
import { carried, type Dream, openDream, TOWN } from "./campaign";

const CAMPAIGN = "?level=train&campaign=1";
const GIFT = NIGHTS[0]!.gifts[0];
/** The page's own veil, so that a change of its markup is noticed here. */
const PAGE = new DOMParser().parseFromString(readFileSync("scripts/levels.html", "utf8").replace(/<(style|script)[\s\S]*?<\/\1>/g, ""), "text/html");

function keeps(journey: Journey | null): JourneyStorage {
  let text = journey && JSON.stringify(journey);
  return { getItem: (key) => (key === JOURNEY_KEY ? text : null), setItem: (_key, value) => void (text = value) };
}
const asleep = (): Journey => entered(restart(), "train", GIFT);

let root: HTMLElement;
const part = <T extends HTMLElement>(name: string): T => root.querySelector<T>(`[data-part="${name}"]`)!;
const leave = (): HTMLAnchorElement => root.querySelector<HTMLAnchorElement>('[data-part="veil"] > :last-child a')!;
const heading = (): string => root.querySelector('[data-part="veil"] h1')!.textContent;
/** What the page does before the campaign has its word: see `showVeil` in page.ts. */
const veil = (dream: Dream, w: { won: number | null; over: boolean; time: number }): void => {
  [part("go-on").textContent, part("about").textContent] = ["the page's button", "the page's words"];
  Object.assign(part("next"), { hidden: w.won === null, href: "?level=street", textContent: "Next night" });
  dream.veil(w);
};
const open = (storage: JourneyStorage, search = CAMPAIGN): Dream | null => openDream(root, "train", { storage, search, reload: () => {} });

beforeEach(() => {
  root = document.importNode(PAGE.getElementById("level")!, true);
  document.body.replaceChildren(root);
  // The browser would follow the links.
  root.addEventListener("click", (event) => event.preventDefault());
});

describe("a level by itself", () => {
  it("stays as it was without the campaign, and when he is not in that dream", () => {
    const before = root.outerHTML;
    for (const [journey, search] of [
      [asleep(), "?level=train"], [asleep(), "?level=train&campaign=0"], [null, CAMPAIGN], [restart(), CAMPAIGN],
      [entered(restart(), "street", "telescope"), CAMPAIGN], [woke(asleep(), "train", "won"), CAMPAIGN],
    ] as const) expect(open(keeps(journey), search), search).toBeNull();
    expect(openDream(root, "train", { storage: null, search: CAMPAIGN })).toBeNull();
    expect(openDream(root, { who: "teeth" }, { storage: keeps(asleep()), search: CAMPAIGN })).toBeNull();
    expect(root.outerHTML).toBe(before);
  });
});

describe("a night of the campaign", () => {
  it("lends him the memory he chose, and none that the save has lost", () => {
    expect(open(keeps(asleep()))!.upgrades).toEqual([GIFT]);
    const lost = asleep();
    delete lost.nights.train.gift;
    expect(open(keeps(lost))!.upgrades).toEqual([]);
    expect(part("memory").hidden).toBe(true);
  });

  it("says whose dream it is and what he carries", () => {
    const { gifts } = NIGHT_STORIES.train;
    veil(open(keeps(asleep()))!, { won: null, over: false, time: 0 });
    expect(heading()).toBe(dreamOf(NIGHT_STORIES.train));
    expect(part("memory").hidden).toBe(false);
    expect(part("memory").textContent).toContain(gifts.find(({ upgrade }) => upgrade === GIFT)!.memory);
    expect(part("memory").textContent).toContain(UPGRADES[GIFT].name);
  });

  it("writes a name as it is spoken", () => {
    expect([dreamOf({ name: "Kamal" }), dreamOf({ name: "Rayyis Idris" })]).toEqual(["Kamal's dream", "Rayyis Idris' dream"]);
  });

  it("calls the last dream his own, whoever sends him into it", () => {
    const storage = keeps(entered(restart(), "shuttered", NIGHT_STORIES.shuttered.gifts[0].upgrade));
    const dream = openDream(root, "shuttered", { storage, search: "?level=shuttered&campaign=1" })!;
    const headings = [{ won: null, over: false, time: 0 }, { won: null, over: false, time: 9 }, { won: null, over: true, time: 9 }, { won: 3, over: true, time: 9 }].map((w) => {
      veil(dream, w);
      return heading();
    });
    expect(headings).toEqual(["Your own dream", "Your own dream — Paused", "Fallen in your own dream", "Your own dream — Banished"]);
  });

  it("has words for every memory of every night, and for one that nobody offered", () => {
    for (const { level, gifts } of NIGHTS) for (const gift of gifts) expect(carried(level, gift)).toContain(UPGRADES[gift].name);
    expect(carried("train", "collapse")).toBe(`You carry ${UPGRADES.collapse.name}.`);
    expect(carried("train", undefined)).toBe("");
  });

  it("offers no parts and no other nights", () => {
    const dream = open(keeps(asleep()))!;
    expect(part("parts").style.display).toBe("none");
    expect(root.querySelector<HTMLElement>('p:has(+ [data-part="parts"])')!.hidden).toBe(true);
    for (const w of [{ won: null, over: false, time: 0 }, { won: null, over: false, time: 9 }, { won: null, over: true, time: 9 }, { won: 0.5, over: false, time: 9 }, { won: 3, over: true, time: 9 }]) {
      veil(dream, w);
      const links = [...root.querySelectorAll<HTMLAnchorElement>("a")].filter((a) => !a.closest("[hidden]"));
      expect(links.map((a) => a.getAttribute("href")), JSON.stringify(w)).toEqual([TOWN]);
    }
  });

  it("lets him go on or leave while it is paused and after a fall", () => {
    const dream = open(keeps(asleep()))!;
    for (const over of [false, true]) {
      veil(dream, { won: null, over, time: 9 });
      expect(heading()).toContain(dreamOf(NIGHT_STORIES.train));
      expect([part("go-on").hidden, part("go-on").textContent, part("next").hidden, leave().closest("[hidden]")]).toEqual([false, "the page's button", true, null]);
    }
  });

  it("keeps how far he came, and goes on from there on a page that is loaded again or after he left", () => {
    const storage = keeps(asleep());
    const at: Reached = { part: 2, upgrades: [GIFT, "toy"], choices: ["sight"], spent: 61, tries: 2 };
    const dream = open(storage)!;
    expect(dream.from).toBeNull();
    dream.reach(at);
    expect(open(storage)!.from).toEqual(at);
    root = document.importNode(PAGE.getElementById("level")!, true);
    root.addEventListener("click", (event) => event.preventDefault());
    open(storage);
    leave().click();
    expect(loadJourney(storage)).toMatchObject({ inside: null, nights: { train: { tries: 1, reached: at } } });
    dream.reach(null);
    expect(loadJourney(storage).nights.train.reached, "the beginning is nothing to keep").toBeUndefined();
  });

  it("hides the way into a new dream until the page knows of one that is still open", () => {
    expect([part("anew").hidden, part("anew").textContent]).toEqual([true, "Start a New Dream"]);
  });

  it("keeps that he left, before the town opens", () => {
    const storage = keeps(asleep());
    veil(open(storage)!, { won: null, over: true, time: 9 });
    leave().click();
    expect(loadJourney(storage)).toMatchObject({ inside: null, waking: { level: "train", how: "left", news: true }, nights: { train: { status: "agreed", tries: 1 } } });
  });

  it("keeps the win at once, and then only wakes up", () => {
    const storage = keeps(asleep());
    const dream = open(storage)!;
    dream.won();
    expect(loadJourney(storage)).toMatchObject({ inside: null, waking: { level: "train", how: "won", news: true }, nights: { train: { status: "won" } } });
    veil(dream, { won: 3, over: true, time: 200 });
    expect([part("go-on").hidden, part("next").hidden, part("next").textContent, part("next").getAttribute("href")]).toEqual([true, false, "Wake Up", TOWN]);
    expect(leave().closest("[hidden]")).not.toBeNull();
    part("next").click();
    expect(loadJourney(storage).waking?.how).toBe("won");
  });

  it("takes nothing from him when he leaves in the last seconds, with the boss already down", () => {
    const storage = keeps(asleep());
    veil(open(storage)!, { won: 0.5, over: false, time: 200 });
    expect([part("go-on").hidden, part("go-on").textContent]).toEqual([false, "Resume"]);
    leave().click();
    expect(loadJourney(storage).nights.train.status).toBe("won");
  });

  it("keeps a win though the town was opened in another tab, or he went on after leaving", () => {
    const [closed, left] = [keeps(asleep()), keeps(asleep())];
    const dreams = [open(closed)!];
    saveJourney(closed, woke(loadJourney(closed), "train", "left"));
    root = document.importNode(PAGE.getElementById("level")!, true);
    dreams.push(open(left)!);
    veil(dreams[1]!, { won: null, over: false, time: 9 });
    root.addEventListener("click", (event) => event.preventDefault());
    leave().click();
    for (const [i, storage] of [closed, left].entries()) {
      expect(loadJourney(storage).waking?.how).toBe("left");
      dreams[i]!.won();
      expect(loadJourney(storage)).toMatchObject({ waking: { level: "train", how: "won", news: true }, nights: { train: { status: "won" } } });
    }
  });

  it("is as silent as the town was, and its button turns the sound of both on", () => {
    const kept = new Map([[JOURNEY_KEY, JSON.stringify(asleep())], [MUTED_KEY, "1"]]);
    const storage: JourneyStorage = { getItem: (key) => kept.get(key) ?? null, setItem: (key, value) => void kept.set(key, value) };
    const mute = vi.fn();
    open(storage)!.sound(mute);
    expect(mute.mock.calls).toEqual([[true]]);
    expect([part("sound").textContent, part("sound").getAttribute("aria-pressed")]).toEqual(["Sound: Off", "true"]);
    part("sound").click();
    expect([mute.mock.lastCall, kept.get(MUTED_KEY), part("sound").textContent]).toEqual([[false], "0", "Sound: On"]);
    part("sound").click();
    expect([mute.mock.lastCall, kept.get(MUTED_KEY)]).toEqual([[true], "1"]);
    expect(leave().textContent, "the way out stays the last line of the veil").toContain("Leave Dream");
  });

  it("says nothing about the sound before a press when it is on", () => {
    const mute = vi.fn();
    open(keeps(asleep()))!.sound(mute);
    expect(mute).not.toHaveBeenCalled();
    expect(part("sound").textContent).toBe("Sound: On");
  });

  it("changes nothing once the journey is somewhere else", () => {
    const storage = keeps(asleep());
    const dream = open(storage)!;
    const elsewhere = entered(woke(asleep(), "train", "left"), "street", "telescope");
    saveJourney(storage, elsewhere);
    dream.reach({ part: 2, upgrades: [GIFT], spent: 9, tries: 1 });
    dream.won();
    leave().click();
    expect(loadJourney(storage)).toEqual(elsewhere);
  });

  it("begins anew when the browser brings the page back as it was left", () => {
    const reload = vi.fn();
    openDream(root, "train", { storage: keeps(asleep()), search: CAMPAIGN, reload });
    const shown = (persisted: boolean): boolean => window.dispatchEvent(Object.assign(new Event("pageshow"), { persisted }));
    shown(false);
    expect(reload).not.toHaveBeenCalled();
    shown(true);
    expect(reload).toHaveBeenCalledTimes(1);
  });
});
