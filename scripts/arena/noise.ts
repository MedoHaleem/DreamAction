/** Placeholder sounds made on the spot, so that a shot and a hit can be heard before the arena has sounds of its own. */

export type Sound = "shot" | "hit" | "weak" | "fall" | "stone" | "empty" | "reload" | "loaded" | "dodge" | "windup" | "hurt" | "over";

export function createNoise(): { wake(): void; play(sound: Sound, loud?: number): void } {
  let context: AudioContext | null = null;
  let hiss: AudioBuffer | null = null;

  const fade = (loud: number, seconds: number, after = 0): GainNode => {
    const at = context!.currentTime + after;
    const gain = context!.createGain();
    gain.gain.setValueAtTime(loud, at);
    gain.gain.exponentialRampToValueAtTime(0.0001, at + seconds);
    gain.connect(context!.destination);
    return gain;
  };
  const tone = (type: OscillatorType, from: number, to: number, seconds: number, loud: number, after = 0): void => {
    const at = context!.currentTime + after;
    const source = context!.createOscillator();
    source.type = type;
    source.frequency.setValueAtTime(from, at);
    source.frequency.exponentialRampToValueAtTime(to, at + seconds);
    source.connect(fade(loud, seconds, after));
    source.start(at);
    source.stop(at + seconds);
  };
  const rush = (pitch: number, seconds: number, loud: number, after = 0): void => {
    const source = context!.createBufferSource();
    source.buffer = hiss;
    const filter = context!.createBiquadFilter();
    filter.type = "bandpass";
    filter.frequency.value = pitch;
    filter.Q.value = 0.7;
    source.connect(filter).connect(fade(loud, seconds, after));
    source.start(context!.currentTime + after, Math.random() * 0.4, seconds);
  };

  const sounds: Record<Sound, (loud: number) => void> = {
    shot: (k) => (rush(900, 0.16, 0.5 * k), tone("triangle", 220, 48, 0.17, 0.5 * k), tone("sine", 1500, 700, 0.12, 0.07 * k)),
    hit: (k) => tone("square", 310, 150, 0.06, 0.1 * k),
    weak: (k) => (tone("sine", 1320, 1300, 0.22, 0.17 * k), tone("sine", 1980, 1960, 0.16, 0.09 * k)),
    fall: (k) => [523, 659, 880].forEach((note, i) => tone("triangle", note, note * 1.01, 0.26, 0.11 * k, i * 0.055)),
    stone: (k) => rush(2600, 0.05, 0.13 * k),
    empty: (k) => tone("square", 900, 500, 0.03, 0.06 * k),
    reload: (k) => (tone("square", 420, 260, 0.04, 0.07 * k), [0.3, 0.45, 0.6, 0.75].forEach((after) => tone("sine", 1050, 1000, 0.05, 0.05 * k, after))),
    loaded: (k) => tone("square", 520, 700, 0.05, 0.1 * k),
    dodge: (k) => rush(500, 0.24, 0.3 * k),
    windup: (k) => tone("sawtooth", 95, 190, 0.5, 0.09 * k),
    hurt: (k) => (tone("sawtooth", 150, 55, 0.3, 0.24 * k), rush(300, 0.2, 0.3 * k)),
    over: (k) => tone("triangle", 220, 55, 1.4, 0.3 * k),
  };

  return {
    /** Browsers let a page make noise only after a click. */
    wake() {
      if (!context) {
        context = new AudioContext();
        hiss = context.createBuffer(1, context.sampleRate, context.sampleRate);
        const data = hiss.getChannelData(0);
        for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
      }
      void context.resume();
    },
    play(sound, loud = 1) {
      if (context?.state === "running") sounds[sound](loud * 0.7);
    },
  };
}
