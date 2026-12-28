import { readdirSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { spokenLines, voiceKey } from "./voices";

const FILES = readdirSync("src/assets/voices").filter((name) => name.endsWith(".mp3")).map((name) => name.slice(0, -4));

describe("the recordings of what is said", () => {
  it("never gives two different lines the same name", () => {
    const words = new Map<string, string>();
    for (const { who, text } of spokenLines()) {
      const key = voiceKey({ who, text });
      expect(words.get(key) ?? text, key).toBe(text);
      words.set(key, text);
    }
  });

  it("holds none that nobody says any more: `node scripts/voices/build.mjs` clears them away", () => {
    const wanted = new Set(spokenLines().map(voiceKey));
    expect(FILES.filter((key) => !wanted.has(key))).toEqual([]);
  });
});
