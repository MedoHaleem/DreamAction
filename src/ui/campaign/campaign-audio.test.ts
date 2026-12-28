// @vitest-environment happy-dom
import { readdirSync } from "node:fs";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { NIGHTS } from "../../game/campaign/nights";
import { type CampaignAudio, type CampaignTrackKey, createCampaignAudio, LOOP_SECONDS, trackUrl } from "./campaign-audio";
import { MUTED_KEY } from "./muted";

const FILES = readdirSync("src/assets/music/campaign").filter((name) => name.endsWith(".mp3")).map((name) => name.slice(0, -4));
const ONCE = ["peace"];
const TALKS = NIGHTS.map(({ who }) => `talk_${who}` as const);

describe("the tracks of the campaign", () => {
  it("has a file for every moment, and none that is never heard", () => {
    const moments: CampaignTrackKey[] = ["town", "ending", "peace", ...TALKS];
    for (const key of moments) expect(trackUrl(key), key).toBeTruthy();
    expect(FILES.sort()).toEqual([...moments].sort());
  });

  it("knows how long every loop is, and which pieces play once", () => {
    expect(FILES.filter((key) => LOOP_SECONDS[key] === undefined).sort()).toEqual(ONCE);
    for (const [key, seconds] of Object.entries(LOOP_SECONDS)) {
      expect(FILES).toContain(key);
      expect(seconds, key).toBeGreaterThan(30);
    }
  });
});

// ---------- The engine, against a small stand-in for WebAudio ----------

class Param {
  /** Everything that was ever asked of it, as [value, time, time constant]. */
  asked: number[][] = [];
  constructor(public value = 1) {}
  setValueAtTime = (value: number, time: number): void => this.ask(value, time);
  setTargetAtTime = (value: number, time: number, constant: number): void => this.ask(value, time, constant);
  cancelScheduledValues = (): void => {};
  private ask(...what: [number, number, number?]): void {
    this.value = what[0];
    this.asked.push(what as number[]);
  }
}

class Node {
  to: Node[] = [];
  gain = new Param();
  frequency = new Param();
  Q = new Param();
  pan = new Param(0);
  threshold = new Param();
  knee = new Param();
  ratio = new Param();
  attack = new Param();
  release = new Param();
  playbackRate = new Param();
  type = "";
  buffer: { duration: number; url: string } | null = null;
  loop = false;
  loopStart = 0;
  loopEnd = 0;
  onended: (() => void) | null = null;
  started: number[] = [];
  stoppedAt: number | null = null;
  constructor(readonly kind: string, private readonly ctx: Context) {}
  connect(node: Node): Node {
    this.to.push(node);
    return node;
  }
  disconnect(): void {}
  start(...when: number[]): void {
    this.started = when;
  }
  stop(when = this.ctx.currentTime): void {
    this.stoppedAt = when;
  }
  /** Every node its sound goes through. */
  path(): Node[] {
    return [this, ...this.to.flatMap((node) => node.path())];
  }
}

let nodes: Node[] = [];
let contexts: Context[] = [];
let fetched: string[] = [];
/** Parts of the names of files that are damaged. */
let damaged: string[] = [];

class Context {
  currentTime = 1;
  state = "running";
  destination = new Node("destination", this);
  constructor() {
    contexts.push(this);
  }
  private make = (kind: string) => (): Node => {
    const node = new Node(kind, this);
    nodes.push(node);
    return node;
  };
  createGain = this.make("gain");
  createBiquadFilter = this.make("filter");
  createDynamicsCompressor = this.make("compressor");
  createStereoPanner = this.make("panner");
  createBufferSource = this.make("source");
  decodeAudioData = async ({ url }: { url: string }) => {
    if (damaged.some((name) => url.includes(name))) throw new Error("cannot decode");
    return { duration: 90, url };
  };
  resume = async () => void (this.state = "running");
  suspend = async () => void (this.state = "suspended");
  close = async () => void (this.state = "closed");
}

describe("the campaign's sound engine", () => {
  let audio: CampaignAudio;
  const settle = () => new Promise((resolve) => setTimeout(resolve, 10));
  const sourcesOf = (name: string) => nodes.filter(({ kind, buffer }) => kind === "source" && buffer?.url.includes(`/${name}.mp3`));
  const fetchesOf = (name: string) => fetched.filter((url) => url.includes(`/${name}.mp3`)).length;
  const kinds = (source: Node) => source.path().map(({ kind }) => kind);
  const filter = () => nodes.find(({ kind }) => kind === "filter")!;
  const music = async (track: CampaignTrackKey, after = 0) => {
    if (contexts[0]) contexts[0].currentTime += after;
    audio.output.music(track);
    await settle();
  };
  const hide = (hidden: boolean) => {
    Object.defineProperty(document, "hidden", { configurable: true, get: () => hidden });
    document.dispatchEvent(new Event("visibilitychange"));
  };

  beforeEach(() => {
    [nodes, contexts, fetched, damaged] = [[], [], [], []];
    const kept = new Map<string, string>();
    vi.stubGlobal("localStorage", { getItem: (key: string) => kept.get(key) ?? null, setItem: (key: string, value: string) => void kept.set(key, value) });
    vi.stubGlobal("AudioContext", Context);
    vi.stubGlobal("fetch", async (url: string) => {
      fetched.push(url);
      return { ok: true, arrayBuffer: async () => ({ url }) };
    });
    audio = createCampaignAudio();
  });
  afterEach(() => {
    audio.dispose();
    Reflect.deleteProperty(document, "hidden");
    vi.unstubAllGlobals();
  });

  it("loads and builds nothing before the first click, and then catches up", async () => {
    audio.output.music("talk_kamal");
    audio.output.music("town");
    audio.output.ambience({ amb_river: { level: 1 } });
    audio.output.play({ key: "keys" });
    await settle();
    expect([fetched, contexts]).toEqual([[], []]);
    audio.wake();
    await settle();
    expect(sourcesOf("town")).toHaveLength(1);
    expect(sourcesOf("amb_river")).toHaveLength(1);
    expect(fetchesOf("talk_kamal")).toBe(0);
    expect(sourcesOf("keys"), "its moment has passed").toHaveLength(0);
    audio.wake();
    await settle();
    expect([contexts.length, sourcesOf("town").length]).toEqual([1, 1]);
  });

  it("repeats every loop over exactly its own length", async () => {
    audio.wake();
    for (const track of FILES.filter((key) => !ONCE.includes(key))) {
      await music(track as CampaignTrackKey);
      const [source] = sourcesOf(track);
      expect(source, track).toMatchObject({ loop: true, loopStart: 0.25, started: [1, 0.25] });
      expect(source!.loopEnd - source!.loopStart, track).toBeCloseTo(LOOP_SECONDS[track]!, 6);
    }
  });

  it("crosses over from one piece to the next, and lets the old one play until the new one is ready", async () => {
    audio.wake();
    await music("town");
    const [town] = sourcesOf("town");
    const fade = town!.to[0]!.gain;
    expect(fade.asked[0]).toEqual([0, 1]);
    expect(fade.value).toBe(1);
    audio.output.music("talk_mariam");
    expect(town!.stoppedAt).toBeNull();
    expect(fade.value).toBe(1);
    contexts[0]!.currentTime = 5;
    await settle();
    const [talk] = sourcesOf("talk_mariam");
    expect(fade.asked.at(-1)!.slice(0, 2)).toEqual([0, 5]);
    expect(town!.stoppedAt!).toBeGreaterThan(5 + 3 * fade.asked.at(-1)![2]!);
    expect(talk!.started[0]).toBe(5);
    expect(talk!.to[0]!.gain.value).toBe(1);
  });

  it("plays only the last piece asked for, and does not begin a running one again", async () => {
    audio.wake();
    audio.output.music("ending");
    audio.output.music("talk_kamal");
    await music("town");
    expect([sourcesOf("ending"), sourcesOf("talk_kamal")]).toEqual([[], []]);
    await music("town", 3);
    expect(sourcesOf("town")).toHaveLength(1);
  });

  it("goes on with the town's piece where a talk broke it off", async () => {
    audio.wake();
    await music("town");
    await music("talk_kamal", 80);
    await music("town", 10);
    // 80 seconds into a loop of 72.
    expect(sourcesOf("town")[1]!.started).toEqual([91, 0.25 + 8]);
    expect(fetchesOf("town")).toBe(1);
  });

  it("follows a piece that plays once with the town's", async () => {
    audio.wake();
    await music("peace");
    const [peace] = sourcesOf("peace");
    expect(peace!.loop).toBe(false);
    expect(sourcesOf("town")).toHaveLength(0);
    contexts[0]!.currentTime = 20;
    peace!.onended!();
    await settle();
    expect(sourcesOf("town")).toHaveLength(1);
    await music("town");
    expect(sourcesOf("town")).toHaveLength(1);
  });

  it("says one line at a time, over quieter music, and tells when it is over", async () => {
    const ends: string[] = [];
    const speak = (name: string | null) => audio.output.speak(name && `/${name}.mp3`, () => void ends.push(name ?? "silence"));
    audio.wake();
    await music("town");
    const loudness = sourcesOf("town")[0]!.to[0]!.to[0]!.gain;
    const full = loudness.value;
    speak("one");
    await settle();
    expect(kinds(sourcesOf("one")[0]!), "never under water").not.toContain("filter");
    expect(loudness.value).toBeLessThan(full);
    speak("two");
    expect(ends).toEqual(["one"]);
    expect(sourcesOf("one")[0]!.stoppedAt).not.toBeNull();
    await settle();
    sourcesOf("two")[0]!.onended!();
    expect(ends).toEqual(["one", "two"]);
    expect(loudness.value).toBe(full);
  });

  it("drops a line that was read before it was loaded, and says none while muted", async () => {
    audio.wake();
    audio.output.speak("/one.mp3");
    audio.output.speak(null);
    await settle();
    expect(sourcesOf("one")).toEqual([]);
    audio.toggleMute();
    const over = vi.fn();
    audio.output.speak("/two.mp3", over);
    await settle();
    expect(sourcesOf("two")).toEqual([]);
    expect(over).toHaveBeenCalledOnce();
  });

  it("still says the line that stands there at the first click", async () => {
    const over = vi.fn();
    audio.output.speak("/one.mp3", over);
    expect(over).toHaveBeenCalledOnce();
    audio.wake();
    await settle();
    expect(sourcesOf("one")).toHaveLength(1);
  });

  it("does not bring the town in when a piece was cut short by another", async () => {
    audio.wake();
    await music("peace");
    await music("talk_mariam");
    sourcesOf("peace")[0]!.onended!();
    await settle();
    expect(sourcesOf("town")).toHaveLength(0);
    expect(sourcesOf("talk_mariam")[0]!.stoppedAt).toBeNull();
  });

  it("sinks when somebody falls asleep, except for what is close, and comes up with the next music", async () => {
    audio.wake();
    await music("talk_kamal");
    const { frequency } = filter();
    const open = frequency.value;
    audio.output.play({ key: "asleep", close: true });
    audio.output.play({ key: "tea" });
    await settle();
    expect(frequency.value).toBeLessThan(open / 10);
    expect(kinds(sourcesOf("asleep")[0]!)).not.toContain("filter");
    expect(kinds(sourcesOf("asleep")[0]!)).toContain("compressor");
    for (const name of ["tea", "talk_kamal"]) expect(kinds(sourcesOf(name)[0]!), name).toContain("filter");
    await music("talk_kamal");
    expect(frequency.value).toBe(open);
  });

  it("plays an effect as it was asked for", async () => {
    audio.wake();
    audio.output.play({ key: "boat", gain: 0.35, rate: 1.2, pan: -0.4, delay: 3 });
    await settle();
    const [boat] = sourcesOf("boat");
    expect(boat!.started).toEqual([4]);
    expect(boat!.playbackRate.value).toBe(1.2);
    expect(boat!.to[0]!.gain.value).toBe(0.35);
    expect(boat!.path().find(({ kind }) => kind === "panner")!.pan.value).toBe(-0.4);
    audio.output.play({ key: "boat" });
    await settle();
    expect(fetchesOf("boat")).toBe(1);
  });

  it("drops sounds that were still to come when the music changes, and lets the others finish", async () => {
    audio.wake();
    await music("ending");
    audio.output.play({ key: "step_stone_1", delay: 1 });
    audio.output.play({ key: "boat", delay: 5 });
    audio.output.play({ key: "keys" });
    await settle();
    audio.output.play({ key: "tea", delay: 5 });
    await music("town", 2);
    expect(sourcesOf("boat")[0]!.stoppedAt).not.toBeNull();
    expect(sourcesOf("tea"), "not even loaded in time").toHaveLength(0);
    for (const name of ["step_stone_1", "keys"]) expect(sourcesOf(name)[0]!.stoppedAt, name).toBeNull();
  });

  it("does not play an effect that comes far too late", async () => {
    audio.wake();
    const clock = vi.spyOn(performance, "now").mockReturnValue(0);
    audio.output.play({ key: "keys" });
    clock.mockReturnValue(5000);
    await settle();
    clock.mockRestore();
    expect(sourcesOf("keys")).toHaveLength(0);
  });

  it("falls silent when muted, remembers it, and comes back to where the story is", async () => {
    audio.wake();
    await music("town");
    const master = sourcesOf("town")[0]!.path().at(-2)!;
    expect(audio.toggleMute()).toBe(true);
    expect([audio.muted, master.gain.value]).toEqual([true, 0]);
    expect(localStorage.getItem(MUTED_KEY)).toBe("1");
    await new Promise((resolve) => setTimeout(resolve, 300));
    expect(contexts[0]!.state).toBe("suspended");
    audio.output.play({ key: "keys" });
    audio.output.ambience({ amb_street: { level: 1 } });
    await music("talk_mariam");
    expect([sourcesOf("keys"), sourcesOf("amb_street"), sourcesOf("talk_mariam")]).toEqual([[], [], []]);
    expect(audio.toggleMute()).toBe(false);
    await settle();
    expect([contexts[0]!.state, master.gain.value]).toEqual(["running", 1]);
    expect([sourcesOf("keys").length, sourcesOf("amb_street").length, sourcesOf("talk_mariam").length]).toEqual([0, 1, 1]);
    expect(localStorage.getItem(MUTED_KEY)).toBe("0");
  });

  it("starts nothing for somebody who muted it last time, until they turn it on", async () => {
    localStorage.setItem(MUTED_KEY, "1");
    const quiet = createCampaignAudio();
    expect(quiet.muted).toBe(true);
    quiet.output.music("town");
    quiet.wake();
    await settle();
    expect([fetched, contexts]).toEqual([[], []]);
    quiet.toggleMute();
    await settle();
    expect(sourcesOf("town")).toHaveLength(1);
    quiet.dispose();
  });

  it("is silent behind a hidden tab", async () => {
    audio.wake();
    hide(true);
    await settle();
    expect(contexts[0]!.state).toBe("suspended");
    audio.output.play({ key: "keys" });
    await settle();
    expect(sourcesOf("keys")).toHaveLength(0);
    hide(false);
    await settle();
    expect(contexts[0]!.state).toBe("running");
  });

  it("goes quiet when a loop cannot be decoded, and tries again the next time", async () => {
    audio.wake();
    await music("town");
    damaged = ["talk_mariam", "keys"];
    audio.output.play({ key: "keys" });
    await music("talk_mariam");
    expect([sourcesOf("talk_mariam"), sourcesOf("keys")]).toEqual([[], []]);
    expect(sourcesOf("town")[0]!.stoppedAt).not.toBeNull();
    damaged = [];
    await music("talk_mariam");
    expect(sourcesOf("talk_mariam")).toHaveLength(1);
  });

  it("goes straight to the town when a piece that plays once cannot be decoded", async () => {
    damaged = ["peace"];
    audio.wake();
    await music("peace");
    expect(sourcesOf("town")).toHaveLength(1);
  });

  it("survives a network that is down", async () => {
    vi.stubGlobal("fetch", async () => Promise.reject(new Error("offline")));
    audio.wake();
    audio.output.ambience({ amb_river: { level: 1 } });
    audio.output.play({ key: "keys" });
    await music("peace");
    expect(nodes.filter(({ kind }) => kind === "source")).toEqual([]);
  });

  it.each([["is missing", undefined], ["refuses", class { constructor() { throw new Error("no device"); } }]])("does without WebAudio when it %s", async (_, broken) => {
    vi.stubGlobal("AudioContext", broken);
    audio.wake();
    audio.output.ambience({ amb_river: { level: 1 } });
    audio.output.play({ key: "asleep", close: true });
    await music("town");
    expect(fetched).toEqual([]);
    expect([audio.toggleMute(), audio.toggleMute()]).toEqual([true, false]);
  });

  it("closes for good", async () => {
    audio.wake();
    audio.output.music("town");
    audio.dispose();
    audio.wake();
    audio.output.play({ key: "keys" });
    await music("ending");
    expect([contexts.length, contexts[0]!.state]).toEqual([1, "closed"]);
    expect(nodes.filter(({ kind }) => kind === "source")).toEqual([]);
  });
});
