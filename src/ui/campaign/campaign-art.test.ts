import { describe, expect, it } from "vitest";
import { NIGHT_STORIES, SCENES } from "../../game/campaign/night-stories";
import type { PaintedLine } from "../../game/campaign/night-story";
import { NIGHTS } from "../../game/campaign/nights";
import { campaignArtUrl, HEARTS, heartOf } from "./campaign-art";

/** A painting that is named but missing changes nothing on the screen, so nobody would notice it there. */
describe("the paintings", () => {
  it("are there for every scene that names one", () => {
    const named = [SCENES.prologue, ...Object.values(SCENES.acts), SCENES.ending].flat().flatMap(({ picture }) => picture ?? []);
    expect(named.length).toBeGreaterThan(5);
    expect(named.filter((stem) => !campaignArtUrl(stem))).toEqual([]);
  });

  it("know what has to stay in the picture on a narrow screen", () => {
    const inTalks = Object.values(NIGHT_STORIES).flatMap(({ consent, offer, waking }): readonly PaintedLine[] => [...consent, ...offer, ...waking.won, ...waking.left]);
    const inScenes = [SCENES.prologue, ...Object.values(SCENES.acts), SCENES.ending].flat();
    const stems = ["town_night", ...[...inTalks, ...inScenes].flatMap(({ picture }) => picture ?? []), ...NIGHTS.flatMap(({ level }) => (campaignArtUrl(`dream_${level}`) ? [`dream_${level}`] : []))];
    expect(stems.filter((stem) => !HEARTS[stem])).toEqual([]);
    for (const [stem, [middle, width]] of Object.entries(HEARTS)) {
      expect(campaignArtUrl(stem), stem).toBeTruthy();
      expect(heartOf(campaignArtUrl(stem)!), stem).toEqual([middle, width]);
      expect(middle - width / 2, stem).toBeGreaterThanOrEqual(0);
      expect(middle + width / 2, stem).toBeLessThanOrEqual(1);
    }
  });

  it("show the banisher and everybody he helps, with what they hand him", () => {
    const stems = ["portrait_banisher", ...NIGHTS.flatMap(({ who }) => [`portrait_${who}`, `entry_${who}`])];
    expect(stems.filter((stem) => !campaignArtUrl(stem))).toEqual([]);
  });
});
