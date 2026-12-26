import { execFileSync } from "node:child_process";
import { existsSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { LEVEL_NAMES } from "../../src/levels/world";
import { tunesOf } from "./music";

describe.each(LEVEL_NAMES)("the music of the %s", (level) => {
  it("is three loops of its own, each file long enough for its loop", () => {
    for (const [part, { url, from, lasts }] of Object.entries(tunesOf(level))) {
      expect(url, part).toContain(`${level}_${part}`);
      const file = `scripts/levels/music/${level}_${part}.mp3`;
      expect(existsSync(file), file).toBe(true);
      const long = Number(execFileSync("ffprobe", ["-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", file], { encoding: "utf8" }));
      expect(lasts, file).toBeGreaterThan(60);
      expect(long, file).toBeGreaterThan(from + lasts);
    }
  });
});
