import { readFileSync } from "node:fs";
import { afterEach, describe, expect, it, vi } from "vitest";
import { MIDNIGHT } from "../../src/arena/waves";
import { createSounds } from "./sound";

describe("the music of midnight", () => {
  it("is built on the seconds of the scene", () => {
    const script = readFileSync(new URL("./sound/build-effects.py", import.meta.url), "utf8");
    const row = (start: string): number[] => script.split("\n").find((line) => line.startsWith(start))!.split("=")[1]!.match(/[\d.]+/g)!.map(Number);
    const { strikes, opens, rises, lands, ends } = MIDNIGHT;
    expect(row("STROKES =")).toEqual(strikes.slice(0, 11));
    const [, , , , opened, , rose, landed, ended] = row("RUSHES, SLAMS");
    expect([opened, rose, landed, ended]).toEqual([opens, rises, lands, ends]);
    expect(opened).toBe(strikes[11]);
  });
});

describe("silence", () => {
  afterEach(() => void vi.unstubAllGlobals());

  it("opens no way to the loudspeakers until it ends", () => {
    let made = 0;
    vi.stubGlobal("AudioContext", class {
      constructor() {
        made++;
        throw new Error("no sound card here");
      }
    });
    const sounds = createSounds();
    sounds.mute(true);
    sounds.wake();
    sounds.play("shot");
    sounds.sting("victory");
    expect(made).toBe(0);
    sounds.mute(false);
    expect(() => sounds.wake()).toThrow("no sound card");
    expect(made).toBe(1);
  });
});
