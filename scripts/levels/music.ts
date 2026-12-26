import type { LevelName } from "../../src/levels/world";
import type { Tune } from "../arena/sound";
import loops from "./music/loops.json";

/**
 * Each level has three loops of its own in `music/`: `<level>_calm`, the same melody as `<level>_fight`, and `<level>_boss`.
 * `scripts/build-campaign-music.mjs --set levels` makes them, `docs/arena/levels/MUSIC.md` tells how.
 */

const FILES = import.meta.glob<string>("./music/*.mp3", { query: "?url", import: "default", eager: true });
/** Seconds of the loop's end that stand before its beginning: LEAD in the build script. */
const LEAD = 0.25;

export function tunesOf(level: LevelName): Record<"calm" | "fight" | "boss", Tune> {
  const tune = (part: "calm" | "fight" | "boss"): Tune => ({ url: FILES[`./music/${level}_${part}.mp3`]!, from: LEAD, lasts: loops[`${level}_${part}`] });
  return { calm: tune("calm"), fight: tune("fight"), boss: tune("boss") };
}
