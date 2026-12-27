import { readdirSync } from "node:fs";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { AMBIENCE_KEYS, AMBIENCE_LOOP_SECONDS, AmbienceMixer, ambienceUrl, LOOP_LEAD_S } from "./ambience";

it("has one file for every place, and none without a name", () => {
  expect(readdirSync("src/assets/ambience").sort()).toEqual(AMBIENCE_KEYS.map((key) => `${key}.mp3`).sort());
  for (const key of AMBIENCE_KEYS) expect(ambienceUrl(key), key).toBeTruthy();
});

describe("the ambience mixer", () => {
  const param = () => ({ value: 0, cancelScheduledValues: () => {}, setTargetAtTime(value: number) { this.value = value; } });
  const node = () => ({ gain: param(), pan: param(), connect: () => {}, disconnect: () => {}, start: vi.fn(), stop: vi.fn(), loop: false, loopStart: 0, loopEnd: 0 });
  let sources: ReturnType<typeof node>[];
  let gains: ReturnType<typeof node>[];
  let panners: ReturnType<typeof node>[];
  let readable: boolean;
  let mixer: AmbienceMixer;
  const made = (list: ReturnType<typeof node>[]) => () => list[list.push(node()) - 1]!;

  beforeEach(() => {
    vi.useFakeTimers();
    vi.stubGlobal("fetch", vi.fn(async () => ({ ok: true, arrayBuffer: async () => new ArrayBuffer(8) })));
    [sources, gains, panners, readable] = [[], [], [], true];
    mixer = new AmbienceMixer({
      currentTime: 0, createGain: made(gains), createStereoPanner: made(panners), createBufferSource: made(sources),
      decodeAudioData: async () => (readable ? { duration: 25 } : Promise.reject(new Error("no sound"))),
    } as unknown as AudioContext, {} as AudioNode);
  });
  afterEach(() => {
    mixer.stop();
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  it("loads only what is heard, and repeats exactly its loop", async () => {
    mixer.set({ amb_river: { level: 0.5, pan: -0.4 }, amb_ahwa: { level: 0 } });
    await vi.advanceTimersByTimeAsync(10);
    expect(sources).toHaveLength(1);
    const [river] = sources;
    expect(river).toMatchObject({ loop: true, loopStart: LOOP_LEAD_S });
    expect(river!.loopEnd - river!.loopStart).toBe(AMBIENCE_LOOP_SECONDS);
    const from = river!.start.mock.calls[0]![1] as number;
    expect(from).toBeGreaterThanOrEqual(LOOP_LEAD_S);
    expect(from).toBeLessThan(river!.loopEnd);
    expect([gains[0]!.gain.value, panners[0]!.pan.value]).toEqual([0.5, -0.4]);
  });

  it("stops a place once it has faded out, but not when it comes back in time", async () => {
    mixer.set({ amb_street: { level: 1 } });
    await vi.advanceTimersByTimeAsync(10);
    mixer.set({}, 1);
    await vi.advanceTimersByTimeAsync(2000);
    mixer.set({ amb_street: { level: 1 } });
    await vi.advanceTimersByTimeAsync(10_000);
    expect(sources[0]!.stop).not.toHaveBeenCalled();
    mixer.set({}, 1);
    await vi.advanceTimersByTimeAsync(3600);
    expect(sources[0]!.stop).toHaveBeenCalled();
  });

  it("stays silent when a file cannot be read, and tries again the next time it is needed", async () => {
    readable = false;
    mixer.set({ amb_street: { level: 1 } });
    await vi.advanceTimersByTimeAsync(10);
    mixer.set({}, 0.1);
    await vi.advanceTimersByTimeAsync(3000);
    expect(sources).toHaveLength(0);
    readable = true;
    mixer.set({ amb_street: { level: 1 } });
    await vi.advanceTimersByTimeAsync(10);
    expect(sources).toHaveLength(1);
  });
});
