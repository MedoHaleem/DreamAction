import { ALL_SPELLS, type Hand, nextOf, sharing, type Spell, SPELL_NAMES, SPELLS } from "../../src/arena/cards";
import { type UpgradeId, UPGRADES } from "../../src/arena/upgrades";

/** The six cards he holds, as the page shows them, and the choice among the three of each key: at the beginning of a night, and with every awakening. */

export interface CardFace {
  name: string;
  /** What it does, in one breath. */
  does: string;
  art: string;
}

const pictures = import.meta.glob<string>(["../../assets/cards-raw/a*.jpg", "../../assets/expansion-raw/ally_blanket.jpg", "../../assets/expansion-raw/bmem_10.jpg", "../../assets/upgrades-raw/upgrade_*.jpg"], { eager: true, import: "default", query: "?url" });
/** Where a picture named in the rules lies on this page, also once the site is built. */
export const artUrl = (art: string): string => pictures[art.replace("../assets/", "../../assets/")] ?? art;
const cardArt = (stem: string): string => artUrl(`../assets/cards-raw/${stem}_0.jpg`);

export const FACES: Readonly<Record<Spell, CardFace>> = {
  sight: { name: "Lucid Sight", does: "Slows every nightmare down while you keep your own pace.", art: cardArt("ability_challenge") },
  minutes: { name: "Five More Minutes", does: "Takes you back to where you stood 4 seconds ago, with the health you had. Once every 12 seconds; it cannot undo death.", art: cardArt("ability_minutes") },
  walker: { name: "Sleepwalker", does: "A golden double walks ahead. Nightmares hunt it instead of you, and it bursts when it falls. Shooting beside them gives you away.", art: cardArt("ability_walker") },
  embrace: { name: "Embrace", does: "Arms of light hold one nightmare and turn it into starlight. Heals 15.", art: cardArt("ability_embrace") },
  cranes: { name: "Paper Cranes", does: "Seven cranes circle you for 10 seconds. Each dives once at a nightmare that comes within 4 metres: 16 damage and a stagger.", art: cardArt("ability_cranes") },
  thread: { name: "Golden Thread", does: "Sews up to 4 nightmares together. Half of what one of them suffers, the others suffer too. Needs two in sight.", art: cardArt("ability_thread") },
  angel: { name: "Guardian Angel", does: "An angel comes down where you look, and strikes all around it.", art: cardArt("ally_angel") },
  wish: { name: "Make a Wish", does: "A star falls on the nightmare you look at, 1.5 seconds later: 150 damage. Its ring stops just before, so a quick one can still leap away.", art: cardArt("ability_wish") },
  lamp: { name: "Leave the Light On", does: "A street lamp grows where you look. Its turning beam burns nightmares and lays their weak spots bare.", art: cardArt("ability_lamp") },
  stand: { name: "Stand Tall", does: "A golden wave throws back everything close to you.", art: cardArt("ability_fight") },
  kite: { name: "The Kite", does: "Lifts one nightmare into the air for 3 seconds with its weak spot open, then drops it. A boss is only dazed.", art: cardArt("ability_kite") },
  moon: { name: "Moonstep", does: "Step through a crescent moon, 10 metres to where you look. Strikes whoever stands in between and tears you out of any snare.", art: cardArt("ability_moon") },
  blanket: { name: "Weighted Blanket", does: "Heals 10, halves all damage for 6 seconds, slows whoever comes close, and frees you when you are bound.", art: artUrl("../assets/expansion-raw/ally_blanket.jpg") },
  milk: { name: "Warm Milk", does: "A steaming cup at your feet heals 8 a second while you stay in its ring, for 6 seconds. A hit stops it for a moment.", art: cardArt("ability_milk") },
  catcher: { name: "Dreamcatcher", does: "A web in front of you catches what is thrown and sends it back. Your back stays open.", art: cardArt("ability_catcher") },
  collapse: { name: "Collapse", does: "Pulls nightmares into one spot, and bursts.", art: cardArt("ability_collapse") },
  musicbox: { name: "Music Box", does: "Plays where you look for 5 seconds. Nightmares within 6 metres must dance and cannot attack. Bosses only slow down.", art: cardArt("ability_musicbox") },
  sheep: { name: "Counting Sheep", does: "Seven sheep of cloud run down a lane ahead of you. Three hits put a nightmare to sleep, and the first shot at a sleeper counts twice.", art: cardArt("ability_sheep") },
};

/** The keys of the six places, in the order of `SPELL_NAMES`. */
export const PLACE_KEYS = ["KeyQ", "KeyE", "KeyF", "KeyC", "KeyG", "KeyV"] as const;
const letter = (place: number): string => PLACE_KEYS[place]!.slice(3);
const placeAt = (code: string): number => (PLACE_KEYS as readonly string[]).indexOf(code);
/** The card on this key, or null for a key without one. */
export const cardOn = (hand: Hand, code: string): Spell | null => hand[placeAt(code)] ?? null;
/** The order in which the page has always listed them: by what they cost. */
const BY_COST = [0, 3, 1, 4, 2, 5] as const;
/** The line of the pause screen that tells what lies on which key. */
export const keysLine = (hand: Hand): string => BY_COST.map((i) => `<kbd>${letter(i)}</kbd> ${FACES[hand[i]!].name} (${SPELLS[hand[i]!].cost})`).join(" &nbsp;·&nbsp; ");

/** Every card of a key is played from the same place in the picture. */
export function placesOf(root: HTMLElement): { cards: Readonly<Record<Spell, HTMLElement>>; deal(hand: Hand): void } {
  const figures = SPELL_NAMES.map((spell) => root.querySelector<HTMLElement>(`.cards [data-card="${spell}"]`)!);
  const cards = Object.fromEntries(ALL_SPELLS.map((spell, i) => [spell, figures[i % figures.length]!])) as Record<Spell, HTMLElement>;
  return {
    cards,
    deal(hand) {
      hand.forEach((spell, i) => {
        const figure = figures[i]!;
        if (figure.dataset.card === spell) return;
        figure.dataset.card = spell;
        figure.querySelector("img")!.src = FACES[spell].art;
        figure.querySelector("figcaption")!.textContent = FACES[spell].name;
        figure.animate?.([{ transform: "rotateY(90deg)" }, { transform: "none" }], { duration: 260, easing: "ease-out" });
      });
    },
  };
}

export interface Picker {
  show(hand: Hand, owned: ReadonlySet<UpgradeId>): void;
  hide(): void;
  /** Takes the next card on this key; true when it is one of the six. */
  press(code: string): boolean;
}

/** Six keys side by side with three cards each, the one he holds lit. A press on another takes it into his hand; the line below tells what it does. */
export function createPicker(host: HTMLElement, take: (spell: Spell) => void): Picker {
  let hand: Hand = SPELL_NAMES;
  let owned: ReadonlySet<UpgradeId> = new Set();
  const chips = new Map<Spell, HTMLButtonElement>();
  const told = document.createElement("p");
  told.className = "deck-says";
  told.setAttribute("aria-live", "polite");
  const tell = (spell: Spell | null): void => {
    if (!spell) {
      told.innerHTML = "Every key has three cards, and you carry one of them. Click a card, or press the key for the next one.";
      return;
    }
    const { name, does } = FACES[spell];
    const awake = owned.has(spell) ? ` Awakened as ${UPGRADES[spell].name}: ${UPGRADES[spell].detail}` : "";
    told.innerHTML = `<b>${name}</b> <span>${awake || does}</span>`;
  };
  const pairs = SPELL_NAMES.map((first, place) => {
    const pair = document.createElement("div");
    pair.className = "deck-pair";
    pair.setAttribute("role", "group");
    pair.setAttribute("aria-label", `Card on ${letter(place)}`);
    const { cost } = SPELLS[first];
    pair.innerHTML = `<span class="deck-key"><kbd>${letter(place)}</kbd> ${cost} ${cost === 1 ? "Candle" : "Candles"}</span>`;
    for (const spell of sharing(first)) {
      const chip = document.createElement("button");
      chip.type = "button";
      chip.className = "deck-card";
      chip.dataset.pick = spell;
      chip.innerHTML = `<img src="${FACES[spell].art}" alt="" /><span>${FACES[spell].name}</span>`;
      chip.addEventListener("click", () => {
        if (!hand.includes(spell)) take(spell);
        tell(spell);
      });
      chip.addEventListener("pointerenter", () => tell(spell));
      chip.addEventListener("focus", () => tell(spell));
      chips.set(spell, chip);
      pair.append(chip);
    }
    return pair;
  });
  const row = document.createElement("div");
  row.className = "deck-pairs";
  row.append(...pairs);
  host.replaceChildren(row, told);
  tell(null);
  return {
    show(now, awake) {
      [hand, owned] = [now, awake];
      host.hidden = false;
      for (const [spell, chip] of chips) {
        chip.setAttribute("aria-pressed", String(hand.includes(spell)));
        chip.toggleAttribute("data-awake", owned.has(spell));
      }
    },
    hide() {
      host.hidden = true;
      tell(null);
    },
    press(code) {
      const held = cardOn(hand, code);
      if (!held) return false;
      const next = nextOf(held);
      take(next);
      tell(next);
      return true;
    },
  };
}
