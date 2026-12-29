import { browserStorage, type JourneyStorage } from "../game/campaign/journey";
import { prefersReducedMotion } from "./dom";

/** What the player has set for himself. The town and the levels are separate pages, so both ask here. */

export const SETTINGS_KEY = "da_settings";

export interface Settings {
  /** Shares of the loudness that was mixed, 0..1. */
  effects: number;
  music: number;
  /** How fast the mouse turns him; 1 is as made. */
  look: number;
  invert: boolean;
  /** A press turns it on and the next one off, so that nothing has to be held down. */
  aimToggle: boolean;
  sprintToggle: boolean;
  /** Sizes of the words and of what lies on the glass; 1 is as made. */
  text: number;
  hud: number;
  /** How far the glass keeps from the edges of the picture, in hundredths of it. */
  edge: number;
  contrast: boolean;
  /** How hard the picture shakes, 0..1. */
  shake: number;
  /** Weaker flashes and no moving ornaments. */
  gentle: boolean;
  /** He has begun a night before, and need not be told the keys first. */
  knows: boolean;
}

/** Least, most and step of every number. */
export const RANGES = {
  effects: [0, 1, 0.05], music: [0, 1, 0.05], look: [0.4, 2, 0.1], text: [1, 1.6, 0.1], hud: [1, 1.5, 0.1], edge: [2, 10, 1], shake: [0, 1, 0.1],
} as const satisfies Partial<Record<keyof Settings, readonly [number, number, number]>>;

export const usualSettings = (): Settings => ({
  effects: 1, music: 1, look: 1, invert: false, aimToggle: false, sprintToggle: false, text: 1, hud: 1, edge: 3, contrast: false, shake: 1, gentle: prefersReducedMotion(), knows: false,
});

/** Whatever is missing or makes no sense is as usual. */
export function recallSettings(storage: JourneyStorage | null = browserStorage()): Settings {
  const settings = usualSettings();
  let kept: unknown;
  try {
    kept = JSON.parse(storage?.getItem(SETTINGS_KEY) ?? "null");
  } catch {
    return settings;
  }
  if (typeof kept !== "object" || kept === null) return settings;
  for (const [name, value] of Object.entries(kept)) {
    if (!Object.hasOwn(settings, name) || typeof value !== typeof settings[name as keyof Settings]) continue;
    const range = (RANGES as Partial<Record<string, readonly [number, number, number]>>)[name];
    if (range && !Number.isFinite(value)) continue;
    Object.assign(settings, { [name]: range ? Math.min(range[1], Math.max(range[0], value as number)) : value });
  }
  return settings;
}

/** Only what differs from the usual is kept, so that a later change of the system's own wish for less movement still counts. */
export function keepSettings(settings: Settings, storage: JourneyStorage | null = browserStorage()): void {
  const usual = usualSettings();
  try {
    storage?.setItem(SETTINGS_KEY, JSON.stringify(Object.fromEntries(Object.entries(settings).filter(([name, value]) => value !== usual[name as keyof Settings]))));
  } catch {
    // Private mode or full storage: it holds for this visit.
  }
}
