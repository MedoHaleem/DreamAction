// @vitest-environment happy-dom
import { readFileSync } from "node:fs";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { ALL_SPELLS, sharing, type Spell, SPELL_NAMES, withCard } from "../../src/arena/cards";
import { cardOn, createPicker, FACES, keysLine, PLACE_KEYS, placesOf } from "./hand";

const html = readFileSync("scripts/levels.html", "utf8");

beforeEach(() => {
  document.body.innerHTML = /<body[^>]*>([\s\S]*)<\/body>/.exec(html)![1]!.replace(/<script[\s\S]*?<\/script>/g, "");
});

describe("the hand on the page", () => {
  it("has a face for every card, with a picture of its own", () => {
    expect(Object.keys(FACES).sort()).toEqual([...ALL_SPELLS].sort());
    expect(new Set(Object.values(FACES).map(({ art }) => art)).size).toBe(18);
    for (const { art, does } of Object.values(FACES)) expect([/\.jpg/.test(art), does.length < 160]).toEqual([true, true]);
  });
  it("lies as the page is written, before anything is swapped", () => {
    const [figures, { cards }] = [[...document.querySelectorAll<HTMLElement>(".cards [data-card]")], placesOf(document.body)];
    expect(figures.map((one) => one.dataset.card)).toEqual(SPELL_NAMES);
    expect(figures.map((one) => one.querySelector("figcaption")!.textContent)).toEqual(SPELL_NAMES.map((spell) => FACES[spell].name));
    expect(figures.map((one) => `Key${one.querySelector("kbd")!.textContent}`)).toEqual(PLACE_KEYS);
    expect(document.querySelector('[data-part="keys"]')!.textContent!.replace(/\s+/g, " ")).toBe(Object.assign(document.createElement("p"), { innerHTML: keysLine(SPELL_NAMES) }).textContent!.replace(/\s+/g, " "));
    for (const spell of ALL_SPELLS) for (const other of sharing(spell)) expect(cards[spell]).toBe(cards[other]);
  });
  it("puts a swapped card in the place of the one before", () => {
    const { cards, deal } = placesOf(document.body);
    deal(withCard(SPELL_NAMES, "lamp"));
    expect(cards.lamp.dataset.card).toBe("lamp");
    expect(cards.lamp.querySelector("figcaption")!.textContent).toBe("Leave the Light On");
    expect(cards.lamp.querySelector("kbd")!.textContent).toBe("F");
    deal(SPELL_NAMES);
    expect(cards.lamp.dataset.card).toBe("angel");
  });
  it("plays what lies on the key", () => {
    expect(cardOn(withCard(SPELL_NAMES, "moon"), "KeyC")).toBe("moon");
    expect(cardOn(SPELL_NAMES, "KeyX")).toBeNull();
  });
});

describe("the picker", () => {
  const made = () => {
    const take = vi.fn<(spell: Spell) => void>();
    const host = document.querySelector<HTMLElement>('[data-part="deck"]')!;
    const picker = createPicker(host, take);
    const lit = (): (string | undefined)[] => [...host.querySelectorAll<HTMLElement>('[aria-pressed="true"]')].map((one) => one.dataset.pick);
    return { take, host, picker, lit };
  };
  it("shows the three cards of every key, and which he holds", () => {
    const { picker, host, lit } = made();
    picker.show(withCard(SPELL_NAMES, "thread"), new Set(["thread"]));
    expect([host.hidden, host.querySelectorAll("[data-pick]").length]).toEqual([false, 18]);
    expect(lit()).toEqual(["sight", "thread", "angel", "stand", "blanket", "collapse"]);
    expect([...host.querySelectorAll<HTMLElement>("[data-awake]")].map((one) => one.dataset.pick)).toEqual(["thread"]);
    picker.hide();
    expect(host.hidden).toBe(true);
  });
  it("takes another card by a click or the next by its key, and tells what it does", () => {
    const { picker, host, take } = made();
    picker.show(SPELL_NAMES, new Set());
    host.querySelector<HTMLElement>('[data-pick="sight"]')!.click();
    expect(take).not.toHaveBeenCalled();
    host.querySelector<HTMLElement>('[data-pick="walker"]')!.click();
    expect(take).toHaveBeenLastCalledWith("walker");
    expect(host.querySelector(".deck-says")!.textContent).toContain(FACES.walker.does);
    expect([picker.press("KeyV"), picker.press("KeyX")]).toEqual([true, false]);
    expect(take).toHaveBeenLastCalledWith("sheep");
    // One press after another goes through all three.
    for (const [held, next] of [["sheep", "musicbox"], ["musicbox", "collapse"]] as const) {
      picker.show(withCard(SPELL_NAMES, held), new Set());
      picker.press("KeyV");
      expect(take).toHaveBeenLastCalledWith(next);
    }
  });
});
