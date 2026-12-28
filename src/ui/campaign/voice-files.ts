import type { StoryLine } from "../../game/campaign/story";
import { voiceKey } from "../../game/campaign/voices";

const URL_BY_KEY = new Map(
  Object.entries(import.meta.glob<string>("../../assets/voices/*.mp3", { eager: true, query: "?url", import: "default" }))
    .map(([path, url]) => [path.slice(path.lastIndexOf("/") + 1, -".mp3".length), url]),
);

/** The recording of a line, or null while it has none. */
export const voiceUrl = (line: Pick<StoryLine, "who" | "text">): string | null => URL_BY_KEY.get(voiceKey(line)) ?? null;
