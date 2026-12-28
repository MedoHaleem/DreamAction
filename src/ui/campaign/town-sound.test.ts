import { beforeEach, describe, expect, it } from "vitest";
import { type NeighbourId, NIGHTS } from "../../game/campaign/nights";
import type { AmbienceMix } from "../ambience";
import { foleyUrl, type Foley } from "../foley";
import { TownSound } from "./town-sound";

const NEIGHBOURS: readonly NeighbourId[] = NIGHTS.map(({ who }) => who);

const levels = (mix: AmbienceMix): Record<string, number> =>
  Object.fromEntries(Object.entries(mix).map(([key, { level }]) => [key, Number(level.toFixed(3))]));

describe("the sound of the town", () => {
  let played: Foley[];
  let music: string[];
  let around: AmbienceMix;
  let town: TownSound;
  const keys = () => played.map(({ key }) => key);

  beforeEach(() => {
    played = [];
    music = [];
    around = {};
    town = new TownSound({
      play: (sound) => void played.push(sound),
      music: (track) => void music.push(track),
      ambience: (mix) => void (around = mix),
      speak: () => {},
    });
  });

  it("never lets the same foot fall twice in a row, and keeps left and right apart", () => {
    for (let i = 0; i < 200; i++) town.step({ ground: "stone", effort: 0.5, weight: 1, side: i % 2 ? "left" : "right" });
    for (let i = 1; i < played.length; i++) expect(played[i]!.key).not.toBe(played[i - 1]!.key);
    expect(new Set(keys())).toEqual(new Set([1, 2, 3, 4, 5].map((n) => `step_stone_${n}`)));
    for (const [i, { pan, gain, rate }] of played.entries()) {
      expect(Math.sign(pan!)).toBe(i % 2 ? -1 : 1);
      expect(gain).toBeGreaterThan(0.45);
      expect(gain).toBeLessThan(0.9);
      expect(rate).toBeGreaterThan(0.95);
    }
  });

  it("lets a recording take the place of the note, but not of what the line does", () => {
    const said: (string | null)[] = [];
    const out = { play: (sound: Foley) => void played.push(sound), music: () => {}, ambience: () => {}, speak: (url: string | null) => void said.push(url) };
    const voiced = new TownSound(out, Math.random, ({ who }) => (who === "sayed" ? "sayed.mp3" : null));
    voiced.say({ who: "sayed", text: "Bread." });
    expect([said, keys()]).toEqual([["sayed.mp3"], []]);
    voiced.say({ who: "sayed", text: "Bread.", sound: "sits" });
    expect(keys()).toContain("chair");
    const before = played.length;
    voiced.say({ who: "kamal", text: "Good evening." });
    expect(said.at(-1)).toBeNull();
    expect(played).toHaveLength(before + 1);
  });

  it("hears the street from the list, only further away", () => {
    town.arrive(false);
    town.hear({ amb_ahwa: { level: 0.8, pan: 0.3 } });
    town.turnPage(true);
    expect(levels(around)).toEqual({ amb_ahwa: 0.36 });
    town.turnPage(false);
    expect(levels(around)).toEqual({ amb_ahwa: 0.8 });
    expect(keys()).toEqual(["page", "page"]);
  });

  it("stays silent around a sleeper until the street is back", () => {
    town.arrive(false);
    town.asleep("mariam");
    expect(around).toEqual({});
    town.hear({ amb_street: { level: 1 } });
    expect(around).toEqual({});
    const before = played.length;
    town.step({ ground: "stone", effort: 0, weight: 1, side: "left", away: { level: 0.5, pan: 0 } });
    expect(played).toHaveLength(before);
    town.wake("mariam", "left");
    expect(levels(around)).toEqual({ amb_street: 1 });
    expect(music).toEqual(["town", "talk_mariam"]);
  });

  it("gives each speaker their own instrument, and the narrator none", () => {
    for (const who of ["kamal", "mariam", "banisher", "narrator"] as const) town.voice(who);
    expect(keys().map((key) => key.split("_")[0])).toEqual(["oud", "qanun", "felt"]);
  });

  it("gives everybody a voice of their own, always in key", () => {
    const voices = NEIGHBOURS.map((who) => {
      town.voice(who);
      const { key, rate = 1 } = played.at(-1)!;
      const shift = 12 * Math.log2(rate);
      // Wherever they are moved to, the D, F, A and C of an instrument stay in D minor; semitones counted from D.
      for (const note of [0, 3, 7, 10]) expect([0, 2, 3, 5, 7, 8, 10], `${note} of ${who} moved by ${shift}`).toContain((note + Math.round(shift) + 24) % 12);
      return `${key.split("_")[0]} ${Math.round(shift)}`;
    });
    expect(new Set(voices).size).toBe(NEIGHBOURS.length);
  });

  it("greets everybody their own way, and only a real talk changes the music", () => {
    for (const who of NEIGHBOURS) town.greet(who);
    expect(new Set(keys()).size).toBe(NEIGHBOURS.length);
    expect(music).toEqual([]);
    for (const who of NEIGHBOURS) town.talk(who);
    expect(music).toEqual(NEIGHBOURS.map((who) => `talk_${who}`));
  });

  it("lets everybody hand over something of their own, and takes it down into their sleep", () => {
    for (const who of NEIGHBOURS) town.offer(who);
    const offered = [...played];
    expect(new Set(keys()).size).toBe(NEIGHBOURS.length);
    for (const [i, who] of NEIGHBOURS.entries()) {
      played = [];
      town.asleep(who);
      expect(keys()).toEqual(["asleep", offered[i]!.key]);
      expect(played[0]!.close).toBe(true);
      expect(played[1]!.rate!).toBeLessThan(offered[i]!.rate ?? 1);
    }
  });

  it("asks for no sound that is not there", () => {
    for (const who of NEIGHBOURS) {
      town.approach(who, 0, false);
      town.approach(who, 0, true);
      town.talk(who);
      for (const line of [0, 1, 2, 3]) town.dream(who, line);
      town.offer(who);
      town.asleep(who);
      town.wake(who, "won");
      town.wake(who, "left");
      town.leave(who, false);
    }
    for (const mark of ["keys", "tea", "sits", "company", "glasses", "farewell"] as const) town.line(mark);
    for (const which of ["prologue", "act", "ending"] as const) town.scene(which);
    for (const key of keys()) expect(foleyUrl(key as Foley["key"]), key).toBeTruthy();
  });

  it("lets the steps of others come from where they are", () => {
    town.step({ ground: "dust", effort: 0, weight: 1, side: "left" });
    town.step({ ground: "dust", effort: 0, weight: 1, side: "left", away: { level: 0.2, pan: 0.7 } });
    expect(played[1]!.gain!).toBeLessThan(played[0]!.gain! * 0.3);
    expect(played[1]!.pan).toBe(0.7);
  });

  it("swaps the street for the room that somebody dreams of, until they have told it", () => {
    town.arrive(false);
    town.hear({ amb_street: { level: 1 } });
    town.dream("mariam", 0);
    expect(Object.keys(around)).toEqual(["amb_pharmacy"]);
    town.hear({ amb_street: { level: 1 } });
    expect(Object.keys(around)).toEqual(["amb_pharmacy"]);
    town.dream("mariam", null);
    expect(levels(around)).toEqual({ amb_street: 1 });
    town.dream("kamal", 0);
    town.dream("kamal", 1);
    expect(Object.keys(around)).toEqual(["amb_river"]);
    expect(keys().at(-1)).toBe("page");
  });

  it("brings one thing out of every nightmare, once in the telling", () => {
    for (const who of NEIGHBOURS) {
      played = [];
      for (const line of [0, 1, 2, 3, 4]) town.dream(who, line);
      expect(keys(), who).toHaveLength(2);
      expect(keys()[0]).toBe("felt_D");
      town.dream(who, null);
    }
  });

  it("wakes at peace after a won night, and back in the talk after one he left", () => {
    town.wake("samira", "won");
    expect(keys()).toEqual(["breath_in", "breath_out"]);
    town.wake("samira", "left");
    expect(music).toEqual(["peace", "talk_samira"]);
    expect(keys()).toHaveLength(4);
  });

  it("gives the town its own music back when he leaves somebody", () => {
    town.talk("esmat");
    town.leave("esmat", false);
    expect(music).toEqual(["talk_esmat", "town"]);
    expect(played[1]!.key).toBe(played[0]!.key);
    expect(played[1]!.gain!).toBeLessThan(played[0]!.gain!);
  });

  it("keeps the street out of a scene until he is back in it", () => {
    town.arrive(false);
    town.hear({ amb_street: { level: 1 } });
    for (const which of ["prologue", "act", "ending"] as const) {
      town.scene(which);
      const scene = around;
      expect(Object.keys(scene), which).not.toHaveLength(0);
      town.hear({ amb_ahwa: { level: 1 } });
      expect(around, which).toBe(scene);
      town.settle(false);
      expect(levels(around), which).toEqual({ amb_ahwa: 1 });
      town.hear({ amb_street: { level: 1 } });
    }
    expect(music).toEqual(["town", "town", "town", "ending"]);
  });

  it("walks two people out of hearing at the end", () => {
    town.line("farewell");
    const steps = [...played].sort((a, b) => a.delay! - b.delay!);
    expect(steps.length).toBeGreaterThan(15);
    expect(steps.at(-1)!.gain).toBeLessThan(steps[0]!.gain! / 5);
    expect(new Set(steps.map(({ rate }) => rate)).size).toBe(2);
  });

  it("sounds different around somebody at peace, on the side where they are", () => {
    for (const who of NEIGHBOURS) {
      played = [];
      town.approach(who, 0.5, false);
      town.approach(who, -0.5, true);
      expect(keys()[0], who).not.toBe(keys()[1]);
      expect(played.map(({ pan }) => pan)).toEqual([0.3, -0.3]);
    }
  });
});
