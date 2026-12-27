import { createNoise, type Sound } from "./noise";

/** The arena's sounds and music. `sound/effects` holds one file per sound, or several with a number, taken in turn at random. */

const FILES = import.meta.glob<string>("./sound/{effects,music}/*.{mp3,ogg,wav}", { query: "?url", import: "default", eager: true });
export type Song = "calm" | "fight" | "boss" | "puppet" | "under";
/** A loop of a page's own. The file goes a little past both its ends, so it closes whatever silence a browser leaves around an MP3. */
export interface Tune {
  url: string;
  from: number;
  lasts: number;
}

export interface Sounds {
  /** Browsers let a page make noise only after a click. */
  wake(): void;
  /** `loud` 1 is as recorded; `pan` runs from -1, left, to 1. Silent when nobody has made the sound yet, or a stand-in is played. A `pace` below 1 plays it slower and deeper. The answer breaks it off. */
  play(name: string, loud?: number, pan?: number, pace?: number): () => void;
  /** The one sound that all others step back for. */
  thump(name: string, loud?: number, pan?: number): void;
  /** The music of a scene, which belongs to its pictures: called with every picture and its `second`, it starts there as soon as it can, and catches up when they part. Nothing steps in front of it. Null breaks it off; when the calls end, it plays to its end. */
  score(name: string, second: number | null): void;
  /** Leads over to another piece, or to silence. */
  song(name: Song | null): void;
  /** A short piece over the music, which steps back for it. */
  sting(name: "victory" | "defeat"): void;
  /** How fast time goes, 0..1: the music drags and goes dull with it. */
  drag(pace: number): void;
  setVolumes(volumes: { effects: number; music: number }): void;
  /** Silence for as long as the player wants it; until the first `wake` without it nothing is even loaded. */
  mute(on: boolean): void;
}

const STAND_IN: Record<string, Sound> = {
  shot: "shot", hit: "hit", weak: "weak", fall: "fall", stone: "stone", empty: "empty", reload: "reload", dodge: "dodge", windup: "windup", hurt: "hurt", over: "over", loaded: "loaded",
};

/** Their beats fall together with the picture: they are played exactly as fast as they were made. */
const STEADY = new Set(["boss-rise"]);
/** Seconds that a scene's music may be away from its picture. */
const PARTS = 0.12;

/** How far over full loudness the ceiling still tells sounds apart. */
const REACH = 4;
/** Leaves quiet sound as it is and bends the rest towards 0.97. */
const roundOff = (v: number): number => {
  const [knee, top] = [0.6, 0.97];
  const size = Math.abs(v);
  return size <= knee ? v : Math.sign(v) * (knee + (top - knee) * Math.tanh((size - knee) / (top - knee)));
};

/** `tunes` are played in place of the arena's own loops, which are then not even loaded. */
export function createSounds(tunes?: Partial<Record<Song, Tune>>): Sounds {
  const stand = createNoise();
  let context: AudioContext | null = null;
  let effects: GainNode;
  let heavy: GainNode;
  let scene: GainNode;
  let scored: { name: string; source: AudioBufferSourceNode; gain: GainNode; zero: number } | null = null;
  let music: GainNode;
  let dull: BiquadFilterNode;
  let pace = 1;
  let muted = false;
  /** The short piece that is playing over the music. */
  let over: { source: AudioBufferSourceNode; gain: GainNode } | null = null;
  const NOTHING = (): void => {};
  const volumes = { effects: 0.9, music: 0.5 };
  const takes = new Map<string, AudioBuffer[]>();
  const songs = new Map<string, AudioBuffer>();
  let wanted: Song | null = null;
  let playing: { name: Song; source: AudioBufferSourceNode; gain: GainNode; zero: number } | null = null;
  /** Where a piece was left, in seconds: the next fight goes on from there and does not begin with the same bars again. */
  const leftAt = new Map<Song, number>();
  const last = new Map<string, number>();
  let noiseBuf: AudioBuffer | null = null;

  const ensureNoise = (): AudioBuffer => {
    if (!noiseBuf) {
      noiseBuf = context!.createBuffer(1, context!.sampleRate, context!.sampleRate);
      const data = noiseBuf.getChannelData(0);
      for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
    }
    return noiseBuf;
  };

  /** Procedural WebAudio cues for awakening upgrades and upgraded combat spectacles when no file take exists. */
  const synth = (name: string, loud: number, pan: number, slow: number, dest: GainNode): boolean => {
    const ctx = context!;
    const now = ctx.currentTime;
    const pitchScale = 0.65 + 0.35 * slow;
    const side = ctx.createStereoPanner();
    side.pan.value = Math.max(-0.8, Math.min(0.8, pan));
    side.connect(dest);

    const tone = (
      type: OscillatorType,
      fromHz: number,
      toHz: number,
      dur: number,
      vol: number,
      delay = 0,
      attack = 0.012,
    ): void => {
      const t0 = now + delay;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(Math.max(20, fromHz * pitchScale), t0);
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, toHz * pitchScale), t0 + dur);
      gain.gain.setValueAtTime(0.0001, t0);
      gain.gain.linearRampToValueAtTime(Math.max(0.0002, vol * loud), t0 + Math.min(attack, dur * 0.4));
      gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
      osc.connect(gain).connect(side);
      osc.start(t0);
      osc.stop(t0 + dur + 0.02);
    };

    const burstNoise = (freq: number, q: number, dur: number, vol: number, delay = 0): void => {
      const t0 = now + delay;
      const src = ctx.createBufferSource();
      src.buffer = ensureNoise();
      const filter = ctx.createBiquadFilter();
      filter.type = "bandpass";
      filter.frequency.setValueAtTime(freq, t0);
      filter.Q.value = q;
      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.0001, t0);
      gain.gain.linearRampToValueAtTime(Math.max(0.0002, vol * loud), t0 + 0.008);
      gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
      src.connect(filter).connect(gain).connect(side);
      src.start(t0, Math.random() * 0.35, dur + 0.02);
    };

    switch (name) {
      case "upgrade-open": {
        // Starry ascending dream harp arpeggio (D4 F#4 A4 C#5 E5 A5) + soft celestial swell.
        const notes = [293.66, 369.99, 440, 554.37, 659.25, 880];
        notes.forEach((hz, i) => {
          tone("sine", hz, hz * 1.003, 0.72, 0.14, i * 0.055, 0.018);
          tone("triangle", hz * 2, hz * 2.004, 0.42, 0.045, i * 0.055 + 0.01, 0.012);
        });
        tone("sine", 146.83, 146.83, 0.9, 0.1, 0, 0.08);
        burstNoise(2200, 1.8, 0.45, 0.035, 0.04);
        return true;
      }
      case "upgrade-pick": {
        // Celebratory hammered-gold harmonic chord + sparkling chime cascade.
        const chord = [293.66, 440, 587.33, 739.99, 880, 1174.66];
        chord.forEach((hz, i) => {
          tone("triangle", hz, hz * 1.002, 0.95, 0.14 - i * 0.01, i * 0.028, 0.01);
          tone("sine", hz * 2, hz * 2.005, 0.55, 0.055, i * 0.028 + 0.015, 0.008);
        });
        [1479.98, 1760, 2349.32].forEach((hz, i) => {
          tone("sine", hz, hz * 0.996, 0.42, 0.065, 0.16 + i * 0.045, 0.006);
        });
        tone("sine", 146.83, 110, 0.45, 0.2, 0, 0.008);
        return true;
      }
      case "angel-lightning": {
        // Crackling seraphic chain lightning: sharp arcs + ozone sizzle + deep sky thunder.
        burstNoise(3400, 1.1, 0.18, 0.28, 0);
        burstNoise(5200, 2.2, 0.22, 0.22, 0.05);
        burstNoise(2400, 1.4, 0.24, 0.18, 0.12);
        tone("sawtooth", 2400, 320, 0.12, 0.14, 0, 0.004);
        tone("sawtooth", 1850, 210, 0.14, 0.12, 0.055, 0.004);
        tone("triangle", 160, 46, 0.42, 0.26, 0.02, 0.01);
        return true;
      }
      case "cluster-pop": {
        // Clockwork firework sub-munition pop & brass spark crackle.
        tone("triangle", 260, 58, 0.19, 0.26, 0, 0.004);
        tone("sine", 1180, 740, 0.14, 0.11, 0.01, 0.004);
        burstNoise(2800, 0.9, 0.16, 0.24, 0.005);
        burstNoise(5600, 2.0, 0.12, 0.12, 0.04);
        return true;
      }
      case "blanket-pulse": {
        // Warm soothing hearth-starlight lullaby pulse.
        tone("sine", 261.63, 259, 0.55, 0.14, 0, 0.04);
        tone("sine", 392.0, 390, 0.5, 0.1, 0.03, 0.04);
        tone("triangle", 523.25, 520, 0.42, 0.06, 0.06, 0.03);
        return true;
      }
      case "constellation-arc": {
        // Crystalline astral resonance ping for upgraded Telescope links.
        tone("sine", 1318.5, 1975.5, 0.22, 0.11, 0, 0.005);
        tone("triangle", 880, 1318.5, 0.26, 0.08, 0.02, 0.008);
        burstNoise(4400, 2.6, 0.12, 0.09, 0.01);
        return true;
      }
      case "armor-deflect": {
        tone("triangle", 1560, 920, 0.11, 0.18, 0, 0.003);
        tone("sine", 2480, 1820, 0.08, 0.09, 0.004, 0.002);
        burstNoise(3600, 3.2, 0.075, 0.16, 0);
        return true;
      }
      case "boss-tell-sweep": {
        tone("sawtooth", 145, 340, 0.34, 0.11, 0, 0.025);
        tone("triangle", 290, 580, 0.28, 0.12, 0.02, 0.02);
        burstNoise(1350, 2.4, 0.28, 0.14, 0.01);
        return true;
      }
      case "boss-tell-leap": {
        tone("triangle", 320, 155, 0.16, 0.14, 0, 0.012);
        tone("sine", 240, 720, 0.26, 0.13, 0.12, 0.018);
        burstNoise(2200, 2.8, 0.22, 0.11, 0.11);
        return true;
      }
      case "boss-tell-cast": {
        tone("sine", 220, 216, 0.48, 0.14, 0, 0.03);
        tone("sine", 554.37, 560, 0.44, 0.09, 0.02, 0.025);
        tone("triangle", 830.61, 822, 0.38, 0.06, 0.04, 0.02);
        return true;
      }
      case "foe-bark-alert": {
        tone("sawtooth", 210, 130, 0.12, 0.11, 0, 0.008);
        tone("triangle", 315, 240, 0.1, 0.09, 0.015, 0.006);
        burstNoise(1600, 2.6, 0.09, 0.1, 0);
        return true;
      }
      case "foe-bark-answer": {
        tone("triangle", 260, 195, 0.11, 0.1, 0, 0.008);
        tone("sine", 390, 310, 0.09, 0.07, 0.02, 0.005);
        burstNoise(1950, 2.4, 0.07, 0.08, 0.01);
        return true;
      }
      case "foe-bark-flank": {
        burstNoise(2600, 1.9, 0.08, 0.14, 0);
        burstNoise(1800, 2.2, 0.07, 0.1, 0.045);
        tone("triangle", 190, 110, 0.06, 0.08, 0.01, 0.004);
        return true;
      }
      default:
        return false;
    }
  };

  const load = async (): Promise<void> => {
    const files = Object.entries(FILES).map(([path, url]) => {
      const [, folder, file] = /\/(effects|music)\/([^/]+)\.\w+$/.exec(path)!;
      return { folder: folder!, file: file!, url };
    });
    const loops = Object.entries(tunes ?? {}).map(([file, { url }]) => ({ folder: "music", file, url }));
    const wants = tunes ? [...files.filter(({ folder, file }) => folder !== "music" || file === "victory" || file === "defeat"), ...loops] : files;
    await Promise.all(wants.map(async ({ folder, file, url }) => {
      try {
        const sound = await context!.decodeAudioData(await (await fetch(url)).arrayBuffer());
        if (folder === "music") songs.set(file, sound);
        else {
          const name = file.replace(/-\d+$/, "");
          takes.set(name, [...(takes.get(name) ?? []), sound]);
        }
      } catch (error) {
        console.warn(`${file} cannot be played`, error);
      }
      if (folder === "music") lead();
    }));
  };

  const lead = (): void => {
    if (!context || playing?.name === wanted) return;
    const now = context.currentTime;
    if (playing) {
      if (playing.name === "calm" || playing.name === "fight") leftAt.set(playing.name, now - playing.zero);
      playing.gain.gain.cancelScheduledValues(now);
      playing.gain.gain.setTargetAtTime(0, now, 0.4);
      playing.source.stop(now + 2.5);
      playing = null;
    }
    // The other boss piece serves until the Marionette has its own.
    const sound = wanted && (songs.get(wanted) ?? (wanted === "puppet" ? songs.get("boss") : undefined));
    if (!wanted || !sound) return;
    const source = context.createBufferSource();
    source.buffer = sound;
    source.loop = true;
    const { from, lasts } = tunes?.[wanted] ?? { from: 0, lasts: sound.duration };
    if (tunes?.[wanted]) [source.loopStart, source.loopEnd] = [from, from + lasts];
    const second = (leftAt.get(wanted) ?? 0) % lasts;
    source.playbackRate.value = 0.62 + 0.38 * pace;
    const gain = context.createGain();
    gain.gain.setValueAtTime(0, now);
    gain.gain.setTargetAtTime(1, now, 0.35);
    source.connect(gain).connect(music);
    source.start(now, from + second);
    playing = { name: wanted, source, gain, zero: now - second };
  };

  const start = (name: string, loud: number, pan: number, slow: number, into: () => GainNode): (() => void) => {
    if (context?.state !== "running") return NOTHING;
    const all = takes.get(name);
    if (!all) {
      if (synth(name, loud, pan, slow, into())) return NOTHING;
      if (STAND_IN[name]) stand.play(STAND_IN[name], loud);
      return NOTHING;
    }
    // Never the same take twice running.
    const before = last.get(name) ?? -1;
    const take = all.length > 1 ? (before + 1 + Math.floor(Math.random() * (all.length - 1))) % all.length : 0;
    last.set(name, take);
    const source = context.createBufferSource();
    source.buffer = all[take]!;
    source.playbackRate.value = (STEADY.has(name) ? 1 : 1 + (Math.random() - 0.5) * 0.05) * (0.5 + 0.5 * slow);
    const gain = context.createGain();
    gain.gain.value = loud;
    const side = context.createStereoPanner();
    side.pan.value = Math.max(-0.8, Math.min(0.8, pan));
    source.connect(gain).connect(side).connect(into());
    source.start();
    const { currentTime } = context;
    const own = context;
    return () => {
      const now = Math.max(own.currentTime, currentTime);
      gain.gain.setTargetAtTime(0, now, 0.03);
      source.stop(now + 0.2);
    };
  };

  return {
    wake() {
      if (muted) return;
      stand.wake();
      if (!context) {
        context = new AudioContext({ latencyHint: "interactive" });
        // Many sounds at once must not crackle.
        const limit = context.createDynamicsCompressor();
        limit.threshold.value = -10;
        limit.ratio.value = 5;
        limit.attack.value = 0.004;
        limit.release.value = 0.14;
        // A compressor makes everything louder of its own accord, by 0.6 of what it would take from the loudest sound:
        // that is taken back here. What still shoots over its head is rounded off instead of cut.
        const level = context.createGain();
        level.gain.value = 10 ** ((-10 * (1 - 1 / 5) * 0.6) / 20);
        const ceiling = context.createWaveShaper();
        ceiling.curve = Float32Array.from({ length: 4097 }, (_, i) => roundOff(((i - 2048) / 2048) * REACH));
        const into = context.createGain();
        into.gain.value = 1 / REACH;
        limit.connect(level).connect(into).connect(ceiling).connect(context.destination);
        effects = context.createGain();
        music = context.createGain();
        effects.gain.value = volumes.effects;
        music.gain.value = volumes.music;
        effects.connect(limit);
        scene = context.createGain();
        scene.gain.value = volumes.effects;
        scene.connect(limit);
        heavy = context.createGain();
        heavy.gain.value = volumes.effects;
        // Past the compressor, which would press it down to the level of a shot. The ceiling still rounds it off.
        heavy.connect(into);
        dull = context.createBiquadFilter();
        dull.type = "lowpass";
        dull.frequency.value = 20000;
        music.connect(dull).connect(limit);
        void load();
      }
      void context.resume();
    },
    play: (name, loud = 1, pan = 0, slow = 1) => start(name, loud, pan, slow, () => effects),
    thump(name, loud = 1, pan = 0) {
      start(name, loud, pan, 1, () => heavy);
      if (context?.state !== "running") return;
      const now = context.currentTime;
      for (const [bus, usual] of [[effects, volumes.effects], [music, volumes.music]] as const) {
        bus.gain.cancelScheduledValues(now);
        bus.gain.setTargetAtTime(usual * 0.3, now, 0.008);
        bus.gain.setTargetAtTime(usual, now + 0.35, 0.25);
      }
    },
    score(name, second) {
      if (context?.state !== "running") return;
      const now = context.currentTime;
      if (scored && second !== null && scored.name === name && Math.abs(now - scored.zero - second) < PARTS) return;
      if (scored) {
        scored.gain.gain.setTargetAtTime(0, now, 0.03);
        scored.source.stop(now + 0.2);
        scored = null;
      }
      const sound = takes.get(name)?.[0];
      if (second === null || !sound || second >= sound.duration) return;
      const source = context.createBufferSource();
      source.buffer = sound;
      const gain = context.createGain();
      // Not with a click when it begins in the middle.
      gain.gain.setValueAtTime(second > 0.05 ? 0 : 1, now);
      gain.gain.setTargetAtTime(1, now, 0.02);
      source.connect(gain).connect(scene);
      source.start(now, second);
      scored = { name, source, gain, zero: now - second };
    },
    song(name) {
      wanted = name;
      if (context && over && name !== "calm" && name !== null) {
        // A new fight does not wait for the piece about the last one.
        const now = context.currentTime;
        over.gain.gain.cancelScheduledValues(now);
        over.gain.gain.setTargetAtTime(0, now, 0.07);
        over.source.stop(now + 0.4);
        over = null;
        music.gain.cancelScheduledValues(now);
        music.gain.setTargetAtTime(volumes.music, now, 0.2);
      }
      lead();
    },
    sting(name) {
      const sound = songs.get(name);
      if (context?.state !== "running" || !sound) return;
      const now = context.currentTime;
      const source = context.createBufferSource();
      source.buffer = sound;
      const gain = context.createGain();
      gain.gain.value = volumes.music * 1.3;
      source.connect(gain).connect(context.destination);
      source.start();
      const own = { source, gain };
      over = own;
      source.addEventListener("ended", () => {
        if (over === own) over = null;
      });
      music.gain.setTargetAtTime(volumes.music * 0.15, now, 0.1);
      music.gain.setTargetAtTime(volumes.music, now + sound.duration * 0.8, 0.8);
    },
    drag(now) {
      if (now === pace) return;
      pace = now;
      if (!context) return;
      playing?.source.playbackRate.setTargetAtTime(0.62 + 0.38 * pace, context.currentTime, 0.04);
      dull.frequency.setTargetAtTime(500 * 40 ** pace, context.currentTime, 0.04);
    },
    setVolumes(own) {
      Object.assign(volumes, own);
      if (!context) return;
      effects.gain.value = own.effects;
      heavy.gain.value = own.effects;
      scene.gain.value = own.effects;
      music.gain.value = own.music;
    },
    mute(on) {
      muted = on;
      if (on) void context?.suspend();
    },
  };
}
