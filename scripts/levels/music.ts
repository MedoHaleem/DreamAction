import type { LevelName } from "../../src/levels/world";
import type { Tune } from "../arena/sound";
import loops from "./music/loops.json";

/**
 * Each level has three loops of its own in `music/`: `<level>_calm`, the same melody as `<level>_fight`, and `<level>_boss`.
 * Where a boss has a second form, `<level>_under` may be the music of that one.
 * `scripts/build-campaign-music.mjs --set levels` makes them, `docs/arena/levels/MUSIC.md` tells how.
 */

const FILES = import.meta.glob<string>("./music/*.mp3", { query: "?url", import: "default", eager: true });
/** Seconds of the loop's end that stand before its beginning: LEAD in the build script. */
const LEAD = 0.25;

type Part = "calm" | "fight" | "boss" | "under";
export function tunesOf(level: LevelName): Record<"calm" | "fight" | "boss", Tune> & { under?: Tune } {
  const tune = (part: Part): Tune => ({ url: FILES[`./music/${level}_${part}.mp3`]!, from: LEAD, lasts: (loops as Record<string, number>)[`${level}_${part}`]! });
  return { calm: tune("calm"), fight: tune("fight"), boss: tune("boss"), ...(`${level}_under` in loops && { under: tune("under") }) };
}
