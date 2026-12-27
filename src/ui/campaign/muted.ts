import { browserStorage, type JourneyStorage } from "../../game/campaign/journey";

/** Whether the player wants silence. The town and the levels are separate pages, so both ask here. */

export const MUTED_KEY = "da_muted";

export function recallMuted(storage: JourneyStorage | null = browserStorage()): boolean {
  try {
    return storage?.getItem(MUTED_KEY) === "1";
  } catch {
    return false;
  }
}

export function keepMuted(muted: boolean, storage: JourneyStorage | null = browserStorage()): void {
  try {
    storage?.setItem(MUTED_KEY, muted ? "1" : "0");
  } catch {
    // Private mode or full storage: it holds for this visit.
  }
}
