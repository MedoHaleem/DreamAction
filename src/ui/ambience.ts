import { urlToArrayBuffer } from "./data-url";

/** Background sounds of places: several can sound at once, each at its own level and side. */

export const AMBIENCE_KEYS = ["amb_street", "amb_river", "amb_ahwa", "amb_pharmacy"] as const;

export type AmbienceKey = (typeof AMBIENCE_KEYS)[number];

export interface AmbienceLayer {
  /** 0 is silent, 1 as loud as this sound ever gets. */
  level: number;
  /** -1 is left, 1 right. */
  pan?: number;
}

export type AmbienceMix = Partial<Record<AmbienceKey, AmbienceLayer>>;

/** Length of the repeating part of every file. */
export const AMBIENCE_LOOP_SECONDS = 24;
/**
 * Where the repeating part starts inside a file, of ambience and of music. The files carry a little of the same sound
 * before and after it, so any window of exactly its length repeats without a seam whatever padding the MP3 decoder leaves in.
 */
export const LOOP_LEAD_S = 0.25;

const modules = import.meta.glob<string>("../assets/ambience/*.mp3", { eager: true, import: "default" });

const URL_BY_KEY = new Map<string, string>();
for (const [assetPath, url] of Object.entries(modules)) {
  const match = assetPath.match(/\/([^/]+)\.mp3$/);
  if (match?.[1]) URL_BY_KEY.set(match[1], url);
}

export const ambienceUrl = (key: AmbienceKey): string | null => URL_BY_KEY.get(key) ?? null;

interface Channel {
  gain: GainNode;
  pan: StereoPannerNode | null;
  source: AudioBufferSourceNode | null;
  level: number;
  side: number;
  quiet: ReturnType<typeof setTimeout> | null;
}

/** Below this a change of level or side is not worth scheduling. */
const JUST_NOTICEABLE = 0.015;

/** Plays the ambience loops. A sound is decoded when first needed and stopped once it has faded out. */
export class AmbienceMixer {
  private readonly channels = new Map<AmbienceKey, Channel>();
  private readonly buffers = new Map<AmbienceKey, Promise<AudioBuffer | null>>();
  private stopped = false;

  constructor(private readonly ctx: AudioContext, private readonly destination: AudioNode) {}

  /** Glides every sound to its new level; one that is missing from `mix` fades out. */
  set(mix: AmbienceMix, glideS = 0.6): void {
    if (this.stopped) return;
    for (const key of AMBIENCE_KEYS) {
      const { level = 0, pan = 0 } = mix[key] ?? {};
      const channel = this.channels.get(key) ?? (level > 0 && ambienceUrl(key) ? this.open(key) : null);
      if (channel) this.glide(key, channel, Math.max(0, Math.min(1, level)), Math.max(-1, Math.min(1, pan)), glideS);
    }
  }

  stop(): void {
    this.stopped = true;
    for (const key of [...this.channels.keys()]) this.drop(key);
    this.buffers.clear();
  }

  private open(key: AmbienceKey): Channel {
    const gain = this.ctx.createGain();
    gain.gain.value = 0;
    let pan: StereoPannerNode | null = null;
    if (typeof this.ctx.createStereoPanner === "function") {
      pan = this.ctx.createStereoPanner();
      gain.connect(pan);
      pan.connect(this.destination);
    } else {
      gain.connect(this.destination);
    }
    const channel: Channel = { gain, pan, source: null, level: 0, side: 0, quiet: null };
    this.channels.set(key, channel);
    void this.load(key).then((buffer) => {
      if (!buffer || this.stopped || this.channels.get(key) !== channel) return;
      const source = this.ctx.createBufferSource();
      source.buffer = buffer;
      source.loop = true;
      source.loopStart = LOOP_LEAD_S;
      source.loopEnd = Math.min(buffer.duration, LOOP_LEAD_S + AMBIENCE_LOOP_SECONDS);
      source.connect(gain);
      // Starting anywhere keeps two visits from sounding the same.
      source.start(0, LOOP_LEAD_S + Math.random() * (source.loopEnd - LOOP_LEAD_S) * 0.9);
      channel.source = source;
    });
    return channel;
  }

  private glide(key: AmbienceKey, channel: Channel, level: number, side: number, glideS: number): void {
    const now = this.ctx.currentTime;
    if (level !== channel.level && (level === 0 || Math.abs(level - channel.level) > JUST_NOTICEABLE)) {
      channel.level = level;
      channel.gain.gain.cancelScheduledValues(now);
      channel.gain.gain.setTargetAtTime(level, now, glideS / 3);
    }
    if (channel.pan && Math.abs(side - channel.side) > JUST_NOTICEABLE) {
      channel.side = side;
      channel.pan.pan.cancelScheduledValues(now);
      channel.pan.pan.setTargetAtTime(side, now, glideS / 3);
    }
    if (channel.level > 0) {
      if (channel.quiet !== null) clearTimeout(channel.quiet);
      channel.quiet = null;
    } else if (channel.quiet === null) {
      channel.quiet = setTimeout(() => this.drop(key), glideS * 1000 + 2500);
    }
  }

  private drop(key: AmbienceKey): void {
    const channel = this.channels.get(key);
    if (!channel) return;
    this.channels.delete(key);
    if (channel.quiet !== null) clearTimeout(channel.quiet);
    try {
      channel.source?.stop();
      channel.source?.disconnect();
      channel.gain.disconnect();
      channel.pan?.disconnect();
    } catch {
      // The audio context is already gone.
    }
  }

  private load(key: AmbienceKey): Promise<AudioBuffer | null> {
    const known = this.buffers.get(key);
    if (known) return known;
    const pending = urlToArrayBuffer(ambienceUrl(key)!)
      .then((raw) => this.ctx.decodeAudioData(raw))
      .catch(() => {
        this.buffers.delete(key);
        return null;
      });
    this.buffers.set(key, pending);
    return pending;
  }
}
