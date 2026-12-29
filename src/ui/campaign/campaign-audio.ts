import loopSeconds from "../../assets/music/campaign/loops.json";
import type { NeighbourId } from "../../game/campaign/nights";
import { AmbienceMixer, LOOP_LEAD_S, type AmbienceMix } from "../ambience";
import { urlToArrayBuffer } from "../data-url";
import { FOLEY_KEYS, foleyUrl, type Foley } from "../foley";
import { recallSettings } from "../settings";
import { keepMuted, recallMuted } from "./muted";
import type { SoundOutput } from "./town-sound";

/** The campaign's sound engine: one piece of music at a time, the sounds of the place, and effects. `TownSound` decides what it plays. */

export type CampaignTrackKey = "town" | "ending" | "peace" | `talk_${NeighbourId}`;

export interface CampaignAudio {
  output: SoundOutput;
  readonly muted: boolean;
  /** Answers whether it is muted now. */
  toggleMute(): boolean;
  /** Browsers let a page make noise only after a click or a key. Nothing is loaded before this. */
  wake(): void;
  dispose(): void;
}

/** Length of every loop in seconds. A piece without one plays once, and the town's follows it. */
export const LOOP_SECONDS: Partial<Record<string, number>> = loopSeconds;

const URL_BY_TRACK = new Map(
  Object.entries(import.meta.glob<string>("../../assets/music/campaign/*.mp3", { eager: true, import: "default" }))
    .map(([path, url]) => [path.slice(path.lastIndexOf("/") + 1, -".mp3".length), url]),
);

export const trackUrl = (track: CampaignTrackKey): string | null => URL_BY_TRACK.get(track) ?? null;

const [MUSIC, AMBIENCE, EFFECTS, VOICE] = [0.44, 0.38, 0.46, 0.95];
/** What is left of the music while somebody speaks. */
const UNDER_VOICE = 0.55;
/** Time constant of a change of music; after three of them hardly anything is left of the old piece. */
const FADE_S = 0.35;
/** An effect that could not be ready by then has missed its moment. */
const LATEST_MS = 1000;
/** The low-pass over everything that is not `close`: wide open, and under water. */
const AWAKE = { hz: 20000, q: 0.7 };
const SUNK = { hz: 440, q: 1.4 };

interface Desk {
  ctx: AudioContext;
  master: GainNode;
  music: GainNode;
  effects: GainNode;
  /** Effects in the same room as the player, past the low-pass. */
  close: GainNode;
  voice: GainNode;
  dull: BiquadFilterNode;
  places: AmbienceMixer;
}

/** Null where there is no WebAudio, or no sound card to play on. */
function buildDesk(sunk: boolean, own: { music: number; effects: number }): Desk | null {
  let ctx: AudioContext | undefined;
  try {
    ctx = new AudioContext({ latencyHint: "interactive" });
    const bus = (volume: number, into: AudioNode): GainNode => {
      const gain = ctx!.createGain();
      gain.gain.value = volume;
      gain.connect(into);
      return gain;
    };
    const master = bus(1, ctx.destination);
    // Many sounds at once must not crackle.
    const limit = ctx.createDynamicsCompressor();
    limit.threshold.value = -14;
    limit.knee.value = 14;
    limit.ratio.value = 12;
    limit.attack.value = 0.003;
    limit.release.value = 0.18;
    limit.connect(master);
    const dull = ctx.createBiquadFilter();
    dull.type = "lowpass";
    dull.frequency.value = (sunk ? SUNK : AWAKE).hz;
    dull.Q.value = (sunk ? SUNK : AWAKE).q;
    dull.connect(limit);
    return { ctx, master, dull, music: bus(MUSIC * own.music, dull), effects: bus(EFFECTS * own.effects, dull), close: bus(EFFECTS * own.effects, limit), voice: bus(VOICE, limit), places: new AmbienceMixer(ctx, bus(AMBIENCE * own.effects, dull)) };
  } catch {
    void ctx?.close().catch(() => {});
    return null;
  }
}

export function createCampaignAudio(): CampaignAudio {
  let desk: Desk | null = null;
  let woken = false;
  let disposed = false;
  let muted = recallMuted();
  /** As he has set it on the pause screen of a dream. */
  const own = recallSettings();
  /** What should be heard. It is kept while nothing can be, and caught up with later. */
  let wanted: CampaignTrackKey | null = null;
  let around: AmbienceMix = {};
  let sunk = false;

  let playing: { track: CampaignTrackKey; source: AudioBufferSourceNode; gain: GainNode; zero: number } | null = null;
  /** Where the town's piece was left, in seconds: after a talk it goes on and does not begin with the same bars again. */
  let townLeftAt = 0;
  const decoded = new Map<string, Promise<AudioBuffer | null>>();
  /** Effects that wait for their moment, with the time of it. */
  const upcoming = new Map<AudioBufferSourceNode, number>();
  /** The line being said, from the moment it is asked for; its source comes once it is decoded. */
  let speech: { url: string; source: AudioBufferSourceNode | null; onEnd?: () => void } | null = null;
  /** Counts the changes of music. */
  let scene = 0;

  /** Null when there is no such file or it cannot be read; the next call tries again. */
  const load = (url: string | null): Promise<AudioBuffer | null> => {
    if (!url || !desk) return Promise.resolve(null);
    const known = decoded.get(url);
    if (known) return known;
    const { ctx } = desk;
    const pending = urlToArrayBuffer(url).then((raw) => ctx.decodeAudioData(raw)).catch(() => {
      decoded.delete(url);
      return null;
    });
    decoded.set(url, pending);
    return pending;
  };

  /** A muted page and a hidden tab do no work at all. */
  const run = (): void => {
    if (!desk || desk.ctx.state === "closed") return;
    void (muted || document.hidden ? desk.ctx.suspend() : desk.ctx.resume()).catch(() => {});
  };

  /** Leads over to the wanted piece as soon as it is decoded; until then the old one plays on. */
  const lead = async (): Promise<void> => {
    const track = wanted;
    if (!desk || muted || !track || playing?.track === track) return;
    const { ctx, music } = desk;
    const sound = await load(trackUrl(track));
    if (!desk || muted || wanted !== track || playing?.track === track) return;
    const now = ctx.currentTime;
    const loop = LOOP_SECONDS[track];
    if (playing) {
      if (playing.track === "town") townLeftAt = now - playing.zero;
      playing.gain.gain.setTargetAtTime(0, now, FADE_S);
      playing.source.stop(now + FADE_S * 7);
      playing = null;
    }
    /** After a piece that plays once. */
    const goOn = (): void => {
      if (wanted !== track) return;
      wanted = "town";
      void lead();
    };
    if (!sound) {
      if (loop === undefined) goOn();
      return;
    }
    // Decoded music is large: only this piece and the town's, which always comes back, stay in memory.
    for (const other of URL_BY_TRACK.keys()) if (other !== track && other !== "town") decoded.delete(URL_BY_TRACK.get(other)!);

    const source = ctx.createBufferSource();
    source.buffer = sound;
    let from = 0;
    if (loop !== undefined) {
      source.loop = true;
      source.loopStart = LOOP_LEAD_S;
      source.loopEnd = Math.min(sound.duration, LOOP_LEAD_S + loop);
      from = track === "town" ? townLeftAt % loop : 0;
    } else void load(trackUrl("town"));
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0, now);
    gain.gain.setTargetAtTime(1, now, FADE_S);
    source.connect(gain).connect(music);
    source.onended = () => {
      gain.disconnect();
      if (playing?.source !== source) return;
      playing = null;
      goOn();
    };
    source.start(now, loop === undefined ? 0 : LOOP_LEAD_S + from);
    playing = { track, source, gain, zero: now - from };
  };

  const ring = (buffer: AudioBuffer, { gain = 1, rate = 1, pan = 0, delay = 0, close = false }: Foley): void => {
    const { ctx, close: near, effects } = desk!;
    const source = ctx.createBufferSource();
    source.buffer = buffer;
    source.playbackRate.value = rate;
    const loud = ctx.createGain();
    loud.gain.value = gain;
    const side = ctx.createStereoPanner();
    side.pan.value = Math.max(-1, Math.min(1, pan));
    source.connect(loud).connect(side).connect(close ? near : effects);
    source.onended = () => {
      upcoming.delete(source);
      side.disconnect();
    };
    const start = ctx.currentTime + delay;
    if (delay > 0) upcoming.set(source, start);
    source.start(start);
  };

  /** The player moved on: sounds that were still to come belong to the scene before. */
  const hush = (): void => {
    scene += 1;
    for (const [source, start] of upcoming) if (start > desk!.ctx.currentTime) source.stop();
    upcoming.clear();
  };

  const sink = (deep: boolean): void => {
    if (deep === sunk) return;
    sunk = deep;
    if (!desk) return;
    const { hz, q } = deep ? SUNK : AWAKE;
    const { ctx, dull } = desk;
    dull.frequency.setTargetAtTime(hz, ctx.currentTime, 0.2);
    dull.Q.setTargetAtTime(q, ctx.currentTime, 0.2);
  };

  const duck = (under: boolean): void => {
    desk?.music.gain.setTargetAtTime(MUSIC * own.music * (under ? UNDER_VOICE : 1), desk.ctx.currentTime, under ? 0.12 : 0.4);
  };

  const quiet = (): void => {
    const last = speech;
    speech = null;
    if (!last) return;
    if (last.source) {
      last.source.onended = null;
      last.source.stop();
      last.source.disconnect();
      duck(false);
    }
    last.onEnd?.();
  };

  /** Says the line that is wanted now. Before the first click it waits, so that the first line of all is heard too. */
  const utter = async (): Promise<void> => {
    const line = speech;
    if (!line || line.source || !woken) return;
    if (!desk || muted) return quiet();
    const buffer = await load(line.url);
    // Every line is said once or twice in a game: none is kept decoded.
    decoded.delete(line.url);
    if (speech !== line || line.source) return;
    if (!buffer || !desk || muted) return quiet();
    const source = desk.ctx.createBufferSource();
    source.buffer = buffer;
    source.connect(desk.voice);
    source.onended = quiet;
    line.source = source;
    duck(true);
    source.start();
  };

  const start = (): void => {
    if (!woken || muted || disposed) return;
    if (!desk) {
      desk = buildDesk(sunk, own);
      // Footsteps come with the picture, so they alone are made ready beforehand.
      for (const key of FOLEY_KEYS) if (key.startsWith("step_")) void load(foleyUrl(key));
    }
    if (!desk) return;
    run();
    void lead();
    void utter();
    desk.places.set(around);
  };

  document.addEventListener("visibilitychange", run);

  return {
    output: {
      play(sound) {
        // Falling asleep takes the music and the street down with it; the next piece of music comes up again.
        if (sound.key === "asleep") sink(true);
        if (!desk || muted || document.hidden) return;
        const [asked, own] = [performance.now(), scene];
        void Promise.all([load(foleyUrl(sound.key)), desk.ctx.resume()]).then(([buffer]) => {
          if (!buffer || !desk || muted || document.hidden || performance.now() - asked > LATEST_MS) return;
          if (!sound.delay || own === scene) ring(buffer, sound);
        }).catch(() => {});
      },
      music(track) {
        sink(false);
        if (track !== wanted) hush();
        wanted = track;
        void lead();
      },
      ambience(mix, glideS) {
        around = mix;
        if (!muted) desk?.places.set(mix, glideS);
      },
      speak(url, onEnd) {
        quiet();
        if (!url) return onEnd?.();
        // Unheard until the first click, so nobody should wait for the end of it.
        if (!woken) onEnd?.();
        speech = { url, source: null, ...(woken && onEnd && { onEnd }) };
        void utter();
      },
    },
    get muted() {
      return muted;
    },
    toggleMute() {
      muted = !muted;
      keepMuted(muted);
      // Turning the sound on is a click too.
      if (!muted) woken = true;
      if (muted) quiet();
      if (desk) {
        desk.master.gain.setTargetAtTime(muted ? 0 : 1, desk.ctx.currentTime, 0.04);
        // Not before it has faded.
        if (muted) setTimeout(run, 250);
      }
      start();
      return muted;
    },
    wake() {
      woken = true;
      start();
    },
    dispose() {
      disposed = true;
      quiet();
      document.removeEventListener("visibilitychange", run);
      const old = desk;
      desk = null;
      old?.places.stop();
      void old?.ctx.close().catch(() => {});
      decoded.clear();
      upcoming.clear();
    },
  };
}
