import { readdirSync, readFileSync } from "node:fs";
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

describe("every sound that is asked for", () => {
  afterEach(() => void vi.unstubAllGlobals());

  it("is heard: under its name one of its takes, under its number that very take", async () => {
    let heard: unknown[] = [];
    const node = (): object => {
      const param = (): object => ({ value: 0, setValueAtTime() {}, linearRampToValueAtTime() {}, exponentialRampToValueAtTime() {}, setTargetAtTime() {}, cancelScheduledValues() {} });
      const made: Record<string, unknown> = { connect: (to: unknown) => to, stop() {} };
      for (const name of ["gain", "frequency", "Q", "pan", "playbackRate", "threshold", "ratio", "attack", "release", "knee", "detune"]) made[name] = param();
      made.start = () => void heard.push(made.buffer);
      return made;
    };
    class Context {
      state = "running";
      currentTime = 0;
      sampleRate = 100;
      destination = node();
      resume = async (): Promise<void> => {};
      createBuffer = (): object => ({ getChannelData: () => new Float32Array(100), duration: 1 });
      decodeAudioData = async (url: unknown): Promise<object> => ({ url, duration: 1 });
      createDynamicsCompressor = node;
      createGain = node;
      createWaveShaper = node;
      createBiquadFilter = node;
      createBufferSource = node;
      createOscillator = node;
      createStereoPanner = node;
    }
    vi.stubGlobal("AudioContext", Context);
    vi.stubGlobal("fetch", async (url: string) => ({ arrayBuffer: async () => url }));
    const sounds = createSounds();
    sounds.wake();
    await new Promise((done) => setTimeout(done, 100));
    const plays = (name: string): unknown[] => {
      heard = [];
      sounds.play(name);
      return heard;
    };
    expect(plays("no such sound")).toEqual([]);
    for (let i = 0; i < 8; i++) expect(String((plays("boss-creak-2")[0] as { url: string }).url)).toContain("boss-creak-2.");
    expect(new Set(Array.from({ length: 40 }, () => (plays("boss-creak")[0] as { url: string }).url)).size).toBe(3);

    // What the pictures of the levels and of the arena ask for by name.
    const silent = new Set<string>();
    let asked = 0;
    for (const folder of ["../levels", "."]) for (const file of readdirSync(new URL(folder, import.meta.url), { recursive: true, encoding: "utf8" })) {
      if (!file.endsWith(".ts") || file.endsWith(".test.ts")) continue;
      for (const [, name] of readFileSync(new URL(`${folder}/${file.replaceAll("\\", "/")}`, import.meta.url), "utf8").matchAll(/(?:\bsound|\bsounds\.play|\bfrom|(?<![.\w])play)\(\s*"([a-z][a-z0-9-]*)"/g)) {
        asked++;
        if (plays(name!).length === 0) silent.add(`${name} in ${file}`);
      }
    }
    expect(asked).toBeGreaterThan(200);
    expect([...silent]).toEqual([]);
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

describe("horror monster sound effects", () => {
  afterEach(() => void vi.unstubAllGlobals());

  it("plays real decoded MP3 buffers for every monster family and rotates multi-take families", async () => {
    let heard: unknown[] = [];
    const node = (): object => {
      const param = (): object => ({ value: 0, setValueAtTime() {}, linearRampToValueAtTime() {}, exponentialRampToValueAtTime() {}, setTargetAtTime() {}, cancelScheduledValues() {} });
      const made: Record<string, unknown> = { connect: (to: unknown) => to, stop() {} };
      for (const name of ["gain", "frequency", "Q", "pan", "playbackRate", "threshold", "ratio", "attack", "release", "knee", "detune"]) made[name] = param();
      made.start = () => void heard.push(made.buffer);
      return made;
    };
    class Context {
      state = "running";
      currentTime = 0;
      sampleRate = 100;
      destination = node();
      resume = async (): Promise<void> => {};
      createBuffer = (): object => ({ getChannelData: () => new Float32Array(100), duration: 1 });
      decodeAudioData = async (url: unknown): Promise<object> => ({ url, duration: 1 });
      createDynamicsCompressor = node;
      createGain = node;
      createWaveShaper = node;
      createBiquadFilter = node;
      createBufferSource = node;
      createOscillator = node;
      createStereoPanner = node;
    }
    vi.stubGlobal("AudioContext", Context);
    vi.stubGlobal("fetch", async (url: string) => ({ arrayBuffer: async () => url }));
    const sounds = createSounds();
    sounds.wake();
    await new Promise((done) => setTimeout(done, 100));

    const expected: Record<string, number> = {
      fall: 4,
      "foe-pain": 4,
      "foe-pain-weak": 3,
      "boss-pain": 3,
      "foe-bark-alert": 3,
      "foe-bark-answer": 3,
      "foe-bark-flank": 3,
      windup: 3,
      rise: 3,
      slash: 3,
      "pursuer-charge": 2,
      "teeth-chatter": 2,
      "teeth-bite": 2,
      "phone-blast": 1,
      "boss-tell-sweep": 2,
      "boss-tell-leap": 2,
      "boss-tell-cast": 2,
      "music-box": 1,
      "music-box-waltz": 1,
    };

    for (const [name, takeCount] of Object.entries(expected)) {
      const urls = new Set<string>();
      for (let i = 0; i < 60; i++) {
        heard = [];
        sounds.play(name);
        expect(heard.length, `${name} should play a decoded buffer`).toBeGreaterThan(0);
        const entry = heard[0] as { url?: unknown } | undefined;
        expect(typeof entry?.url, `${name} should not fall back to a synth oscillator`).toBe("string");
        expect(String(entry?.url), `${name} should come from an .mp3 asset`).toMatch(/\.mp3(?:[?#].*)?$/);
        urls.add(String(entry?.url));
      }
      expect(urls.size, `${name} should rotate across ${takeCount} takes`).toBe(takeCount);
    }
  });
});
