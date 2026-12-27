import type { LevelName } from "../../levels/world";

const paintings = import.meta.glob<string>("../../assets/campaign/*.webp", { eager: true, import: "default" });
/** One picture out of each level, as the levels' own menu shows it. */
const levels = import.meta.glob<string>("../../../docs/arena/levels/page/*-game-1.jpg", { eager: true, query: "?url", import: "default" });

/** Resolves a campaign painting (e.g. `portrait_mariam`, `entry_kamal`, `town_night`). */
export const campaignArtUrl = (stem: string): string | null => paintings[`../../assets/campaign/${stem}.webp`] ?? null;

/**
 * What of a painting must stay in the picture on a screen that is higher than wide: the middle of it and its width, as shares of the whole.
 * The painting is shown no higher than leaves room for that.
 */
export const HEARTS: Record<string, readonly [middle: number, width: number]> = {
  town_night: [0.57, 0.36],
  scene_chair: [0.545, 0.63], scene_question: [0.575, 0.58], scene_window: [0.61, 0.54], scene_steps: [0.4, 0.42],
  scene_watch: [0.5, 1], scene_breakfast: [0.56, 0.46], scene_lamp_out: [0.5, 0.4], entry_esmat: [0.33, 0.46],
  dream_train: [0.61, 0.36], dream_rooftops: [0.65, 0.56], dream_stairwell: [0.5, 0.4],
  dream_bridge: [0.54, 0.48], dream_midnight: [0.58, 0.4], dream_opera: [0.675, 0.52], dream_shuttered: [0.49, 0.3],
};
const heartByUrl = new Map(Object.entries(HEARTS).flatMap(([stem, heart]) => (campaignArtUrl(stem) ? [[campaignArtUrl(stem)!, heart] as const] : [])));
export const heartOf = (url: string): readonly [middle: number, width: number] => heartByUrl.get(url) ?? [0.5, 0.5];

/** What somebody sees in their sleep: the painting of it, or a picture of the level. */
export const dreamArtUrl = (level: LevelName): string | null =>
  campaignArtUrl(`dream_${level}`) ?? levels[`../../../docs/arena/levels/page/${level}-game-1.jpg`] ?? null;
