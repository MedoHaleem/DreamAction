import { type UpgradeId, UPGRADES } from "../../src/arena/upgrades";
import { browserStorage, type JourneyStorage, loadJourney, type Reached, reached, saveJourney, woke } from "../../src/game/campaign/journey";
import { NIGHT_STORIES } from "../../src/game/campaign/night-stories";
import { dreamOf, type Waking } from "../../src/game/campaign/night-story";
import type { LevelName, World } from "../../src/levels/world";
import { keepMuted, recallMuted } from "../../src/ui/campaign/muted";

/**
 * The level page as one night of the campaign. The town opens `levels.html?level=train&campaign=1` once it has kept
 * who he goes to; the page keeps how far he came and how it ended, and leads back. Closing the page in between needs
 * nothing: whoever is still inside when the town opens has woken, and their dream stays open at the last part he reached.
 */

export const TOWN = "campaign.html";

export interface Dream {
  /** The memory he was lent: his from the first minute. */
  upgrades: readonly UpgradeId[];
  /** The dream is still open, and goes on from here. */
  from: Reached | null;
  /** Kept at once: he came to this part. Null is the beginning, where there is nothing to keep. */
  reach(at: Reached | null): void;
  /** Gives the veil a button for the sound, which is on or off as it was in town. `mute` hears of silence now, and then of every press. */
  sound(mute: (off: boolean) => void): void;
  /** Kept at once, whatever he does next. */
  won(): void;
  /** The words and the ways out of the campaign, put over those that the page has just set. */
  veil(w: Pick<World, "won" | "over" | "time">): void;
}

export interface Surroundings {
  search?: string;
  storage?: JourneyStorage | null;
  reload?(): void;
}

/** What he carries, or nothing to say when the save has lost it. */
export function carried(level: LevelName, gift: UpgradeId | undefined): string {
  if (!gift) return "";
  const memory = NIGHT_STORIES[level].gifts.find(({ upgrade }) => upgrade === gift)?.memory;
  return memory ? `You carry ${memory} — awakened here as ${UPGRADES[gift].name}.` : `You carry ${UPGRADES[gift].name}.`;
}

/** Null for a level that is played by itself: also when the address says campaign and the journey is somewhere else. */
export function openDream(root: HTMLElement, level: unknown, { search = location.search, storage = browserStorage(), reload = () => location.reload() }: Surroundings = {}): Dream | null {
  if (new URLSearchParams(search).get("campaign") !== "1") return null;
  const journey = loadJourney(storage);
  const { inside } = journey;
  if (inside === null || inside !== level) return null;
  const { gift } = journey.nights[inside];
  const whose = dreamOf(NIGHT_STORIES[inside]);
  const title = `${whose[0]!.toUpperCase()}${whose.slice(1)}`;
  /** Read again each time: another page may have gone on with the journey, and then this changes nothing. */
  const wake = (how: Waking): void => void saveJourney(storage, woke(loadJourney(storage), inside, how));

  const find = <T extends HTMLElement>(part: string): T => root.querySelector<T>(`[data-part="${part}"]`)!;
  const [veil, about, list, goOn, on] = [find("veil"), find("about"), find("parts"), find("go-on"), find<HTMLAnchorElement>("next")];
  // The page still fills the list, so it stays; its own style is stronger than `hidden`.
  list.style.display = "none";
  (list.previousElementSibling as HTMLElement).hidden = true;
  list.closest("details")!.hidden = true;
  const memory = document.createElement("p");
  memory.dataset.part = "memory";
  memory.textContent = carried(inside, gift);
  memory.hidden = !memory.textContent;
  about.after(memory);
  // Where the way to all nine nights was. A level that does not open keeps this line, and so a way back.
  const leave = veil.querySelector<HTMLAnchorElement>(":scope > :last-child a")!;
  [leave.href, leave.textContent] = [TOWN, "Wake Up & Leave Dream"];
  let how: Waking = "left";
  leave.addEventListener("click", () => wake(how));
  // Out of the browser's memory comes the page as it was left, and the journey has gone on since.
  window.addEventListener("pageshow", ({ persisted }) => persisted && reload());

  return {
    upgrades: gift ? [gift] : [],
    from: journey.nights[inside].reached ?? null,
    reach: (at) => void saveJourney(storage, reached(loadJourney(storage), inside, at)),
    sound(mute) {
      let muted = recallMuted(storage);
      const button = document.createElement("button");
      button.type = "button";
      button.dataset.part = "sound";
      button.style.cssText = "padding: 7px 14px; font-size: 14px; background: #2a3768; color: #f4ead0";
      const show = (): void => {
        button.textContent = muted ? "Sound: Off" : "Sound: On";
        button.setAttribute("aria-pressed", String(muted));
      };
      button.addEventListener("click", () => {
        keepMuted((muted = !muted), storage);
        mute(muted);
        show();
      });
      show();
      if (muted) mute(true);
      leave.parentElement!.before(button);
    },
    won: () => wake("won"),
    veil({ won, over, time }) {
      const done = over && won !== null;
      // The boss lies and the last seconds still run: leaving now takes nothing from him.
      how = won !== null ? "won" : "left";
      veil.querySelector("h1")!.textContent = done ? `${title} — Banished` : over ? `Fallen in ${whose}` : time > 0 ? `${title} — Paused` : title;
      if (won !== null && !done) [about.textContent, goOn.textContent] = ["The nightmare is fading.", "Resume"];
      goOn.hidden = done;
      leave.parentElement!.hidden = done;
      on.hidden = !done;
      if (done) [on.href, on.textContent] = [TOWN, "Wake Up"];
    },
  };
}
