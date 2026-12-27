import { readdirSync } from "node:fs";
import { expect, it } from "vitest";
import { FOLEY_KEYS, foleyUrl, noteFor } from "./foley";

it("has one file for every effect, and none without a name", () => {
  const files = readdirSync("src/assets/sfx/campaign").map((name) => name.replace(".mp3", ""));
  expect(files.sort()).toEqual([...FOLEY_KEYS].sort());
  for (const key of FOLEY_KEYS) expect(foleyUrl(key), key).toBeTruthy();
});

it("never plays the same note of an instrument twice in a row", () => {
  const notes = [0, 1, 2, 3, 4].map((turn) => noteFor("oud", turn));
  expect(new Set(notes.slice(0, 4)).size).toBe(4);
  expect(notes[4]).toBe(notes[0]);
  for (const note of notes) expect(foleyUrl(note), note).toBeTruthy();
});
