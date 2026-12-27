/** The campaign's effects: footsteps, things people handle, and notes to speak with. */

const NOTE_NAMES = ["D", "A", "F", "C"] as const;
type NoteName = (typeof NOTE_NAMES)[number];
const INSTRUMENTS = ["oud", "qanun", "felt", "ney"] as const;
export type Instrument = (typeof INSTRUMENTS)[number];
const GROUNDS = ["stone", "dust"] as const;
const TAKES = [1, 2, 3, 4, 5] as const;
export const STEP_TAKES = TAKES.length;
const THINGS = [
  "keys", "tea", "dice", "clack", "chair", "chair_far", "shop_bell",
  "paper", "page", "labels", "phone_ting", "drip", "pen", "tray", "desk_lock", "shutter", "tremble", "clock",
  "knock", "boxes", "boat", "bags", "crust", "asleep", "breath_in", "breath_out",
] as const;

export type FoleyKey =
  | `step_${(typeof GROUNDS)[number]}_${(typeof TAKES)[number]}`
  | `${Instrument}_${NoteName}`
  | (typeof THINGS)[number];

/** Every effect the campaign can play. */
export const FOLEY_KEYS: readonly FoleyKey[] = [
  ...GROUNDS.flatMap((ground) => TAKES.map((take) => `step_${ground}_${take}` as const)),
  ...INSTRUMENTS.flatMap((instrument) => NOTE_NAMES.map((note) => `${instrument}_${note}` as const)),
  ...THINGS,
];

const modules = import.meta.glob<string>("../assets/sfx/campaign/*.mp3", { eager: true, import: "default" });

const URL_BY_KEY = new Map<string, string>();
for (const [assetPath, url] of Object.entries(modules)) {
  const match = assetPath.match(/\/([^/]+)\.mp3$/);
  if (match?.[1]) URL_BY_KEY.set(match[1], url);
}

export const foleyUrl = (key: FoleyKey): string | null => URL_BY_KEY.get(key) ?? null;

/** The next note of an instrument; `turn` counts up, so nobody repeats a note straight away. */
export const noteFor = (instrument: Instrument, turn: number): FoleyKey => `${instrument}_${NOTE_NAMES[turn % NOTE_NAMES.length]!}`;

export interface Foley {
  key: FoleyKey;
  gain?: number;
  rate?: number;
  /** -1 is left, 1 right. */
  pan?: number;
  /** Seconds to wait first. */
  delay?: number;
  /** Heard past the muffling of falling asleep, as something in the same room. */
  close?: boolean;
}
