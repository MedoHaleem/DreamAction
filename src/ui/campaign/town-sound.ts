import type { NeighbourId } from "../../game/campaign/nights";
import type { Waking } from "../../game/campaign/night-story";
import type { LineSound, Speaker, StoryLine } from "../../game/campaign/story";
import type { AmbienceMix } from "../ambience";
import { noteFor, STEP_TAKES, type Foley, type Instrument } from "../foley";
import type { CampaignTrackKey } from "./campaign-audio";
import type { Footstep } from "./town/hearing";
import { voiceUrl } from "./voice-files";

/** The part of the sound engine the campaign screen needs. */
export interface SoundOutput {
  play(sound: Foley): void;
  music(track: CampaignTrackKey): void;
  ambience(mix: AmbienceMix, glideS?: number): void;
  /** Somebody speaks, and whoever spoke before stops; null is silence. `onEnd` is called once, when they are done, are cut short or cannot be heard. */
  speak(url: string | null, onEnd?: () => void): void;
}

interface Heard {
  instrument: Instrument;
  /** Fourths, fifths and octaves tell people with the same instrument apart and stay in the music's key. */
  semitones?: number;
  /** What is in their hands, or behind them, when the player stops them. */
  greeting: Foley;
  /** What they hand over to open the dream. */
  keepsake: Foley;
  /** From a few steps away: what keeps them up, and what they are about once their night is won. */
  uneasy: Foley;
  atRest: Foley;
  /** Around them in their sleep, while they tell it. */
  asleep: AmbienceMix;
  /** One thing out of the nightmare, heard as this line of the telling begins; counted from 0. */
  haunt: { line: number; sound: Foley };
}

const PEOPLE: Record<NeighbourId, Heard> = {
  mariam: {
    instrument: "qanun", greeting: { key: "shop_bell", gain: 0.3 }, keepsake: { key: "keys", gain: 0.35 }, uneasy: { key: "keys", gain: 0.3 }, atRest: { key: "tea", gain: 0.3 },
    // The tubes over the counter.
    asleep: { amb_pharmacy: { level: 0.6 } }, haunt: { line: 3, sound: { key: "shop_bell", gain: 0.22, rate: 0.7, delay: 0.5 } },
  },
  kamal: {
    instrument: "oud", greeting: { key: "chair", gain: 0.3 }, keepsake: { key: "tea", gain: 0.35 }, uneasy: { key: "dice", gain: 0.3 }, atRest: { key: "clack", gain: 0.3 },
    // The river under the classroom.
    asleep: { amb_river: { level: 0.35 } }, haunt: { line: 1, sound: { key: "page", gain: 0.5, rate: 0.85, delay: 1.1 } },
  },
  // Five of the street share one reed flute.
  hamada: {
    instrument: "ney", greeting: { key: "tray", gain: 0.3 }, keepsake: { key: "labels", gain: 0.4 }, uneasy: { key: "clock", gain: 0.3 }, atRest: { key: "tray", gain: 0.2 },
    asleep: { amb_ahwa: { level: 0.45 } }, haunt: { line: 1, sound: { key: "clock", gain: 0.4, rate: 0.8, delay: 0.8 } },
  },
  umm_karim: {
    instrument: "ney", semitones: 5, greeting: { key: "bags", gain: 0.45 }, keepsake: { key: "bags", gain: 0.4, rate: 0.9 }, uneasy: { key: "breath_out", gain: 0.3 }, atRest: { key: "bags", gain: 0.3 },
    asleep: { amb_street: { level: 0.25 } }, haunt: { line: 1, sound: { key: "shutter", gain: 0.35, rate: 0.75, delay: 0.8 } },
  },
  sayed: {
    instrument: "ney", semitones: -5, greeting: { key: "crust", gain: 0.45 }, keepsake: { key: "crust", gain: 0.5, rate: 0.9 }, uneasy: { key: "tremble", gain: 0.25 }, atRest: { key: "crust", gain: 0.3 },
    asleep: { amb_street: { level: 0.2 } }, haunt: { line: 1, sound: { key: "boxes", gain: 0.4, rate: 0.6, delay: 0.8 } },
  },
  salma: {
    instrument: "ney", semitones: 7, greeting: { key: "phone_ting", gain: 0.22, rate: 1.2 }, keepsake: { key: "paper", gain: 0.4 }, uneasy: { key: "pen", gain: 0.35 }, atRest: { key: "page", gain: 0.3 },
    asleep: {}, haunt: { line: 1, sound: { key: "knock", gain: 0.4, rate: 0.75, delay: 0.8 } },
  },
  idris: {
    instrument: "ney", semitones: -7, greeting: { key: "boat", gain: 0.25, pan: -0.3 }, keepsake: { key: "boat", gain: 0.35, rate: 1.15 }, uneasy: { key: "drip", gain: 0.3 }, atRest: { key: "boat", gain: 0.2 },
    asleep: { amb_river: { level: 0.6 } }, haunt: { line: 1, sound: { key: "drip", gain: 0.4, rate: 0.7, delay: 0.8 } },
  },
  // Samira and Mariam share the qanun, Esmat and Kamal the oud.
  samira: {
    instrument: "qanun", semitones: -5, greeting: { key: "breath_out", gain: 0.4 }, keepsake: { key: "qanun_D", gain: 0.4, rate: 0.5 }, uneasy: { key: "breath_in", gain: 0.35 }, atRest: { key: "qanun_A", gain: 0.25, rate: 0.5 },
    asleep: {}, haunt: { line: 1, sound: { key: "chair_far", gain: 0.45, rate: 0.85, delay: 0.8 } },
  },
  esmat: {
    instrument: "oud", semitones: 5, greeting: { key: "keys", gain: 0.3, rate: 0.8 }, keepsake: { key: "page", gain: 0.45, rate: 0.8 }, uneasy: { key: "desk_lock", gain: 0.3 }, atRest: { key: "keys", gain: 0.25, rate: 0.8 },
    asleep: {}, haunt: { line: 1, sound: { key: "shutter", gain: 0.4, rate: 0.6, delay: 0.8 } },
  },
};
const BANISHER = { instrument: "felt", semitones: 0 } as const;

/** Before the town has been drawn, and when it cannot be. */
const FROM_AFAR: AmbienceMix = { amb_street: { level: 0.5 }, amb_river: { level: 0.3 } };
const BY_THE_RIVER: AmbienceMix = { amb_river: { level: 0.9 } };

const quieter = (mix: AmbienceMix, share: number): AmbienceMix =>
  Object.fromEntries(Object.entries(mix).map(([key, layer]) => [key, { ...layer, level: layer.level * share }]));

/** Decides what is heard in the town, up to the door of a dream; the engine plays it. */
export class TownSound {
  private around: AmbienceMix = FROM_AFAR;
  private lastTake = 0;
  private turn = 0;
  /** From closing the eyes, or the start of a scene, until the street is back. */
  private townIsAway = false;

  constructor(
    private readonly out: SoundOutput,
    private readonly random: () => number = Math.random,
    private readonly recordingOf: (line: StoryLine) => string | null = voiceUrl,
  ) {}

  /** In the street or in the notebook, with nobody talking. */
  arrive(onList: boolean): void {
    this.out.music("town");
    this.settle(onList);
  }

  settle(onList: boolean): void {
    this.townIsAway = false;
    this.out.ambience(onList ? quieter(this.around, 0.45) : this.around, 1.2);
  }

  hear(mix: AmbienceMix): void {
    this.around = mix;
    if (!this.townIsAway) this.out.ambience(mix);
  }

  step({ ground, effort, weight, side, away }: Footstep): void {
    if (away && this.townIsAway) return;
    let take = 1 + Math.floor(this.random() * (STEP_TAKES - 1));
    if (take >= this.lastTake) take += 1;
    this.lastTake = take;
    this.out.play({
      key: `step_${ground}_${take as 1}`,
      gain: (0.55 + 0.3 * effort) * weight * (away?.level ?? 1) * (0.88 + 0.24 * this.random()),
      rate: 0.96 + 0.08 * this.random() + 0.05 * effort,
      pan: away?.pan ?? (side === "left" ? -0.08 : 0.08),
    });
  }

  /** The player walks up to somebody; `rests` once their night is won. */
  approach(who: NeighbourId, side: number, rests: boolean): void {
    this.out.play({ ...PEOPLE[who][rests ? "atRest" : "uneasy"], pan: side * 0.6 });
  }

  /** A real talk: their own music takes over from the town's. */
  talk(who: NeighbourId): void {
    this.out.music(`talk_${who}`);
    this.greet(who);
  }

  /** The player stops somebody for a word; the town goes on around them. */
  greet(who: NeighbourId): void {
    this.out.play(PEOPLE[who].greeting);
  }

  /** While somebody tells their nightmare, one line after another: the town is gone, and they hear what they hear in their sleep. */
  dream(who: NeighbourId, line: number | null): void {
    if (line === null) {
      this.settle(false);
      return;
    }
    const { asleep, haunt } = PEOPLE[who];
    if (line === 0) {
      this.townIsAway = true;
      this.out.play({ key: "felt_D", gain: 0.5, rate: 0.5 });
      this.out.ambience(asleep, 1.2);
    }
    if (line === haunt.line) this.out.play(haunt.sound);
  }

  /** A line begins: its recording, or one soft note while it has none. */
  say(line: StoryLine, onEnd?: () => void): void {
    const recording = this.recordingOf(line);
    if (line.sound) this.line(line.sound);
    else if (!recording) this.voice(line.who);
    this.out.speak(recording, onEnd);
  }

  /** The player read on, or left. */
  hush(): void {
    this.out.speak(null);
  }

  /** One soft note as each person begins to speak. */
  voice(who: Speaker): void {
    if (who === "narrator") return;
    const { instrument, semitones = 0 } = who === "banisher" ? BANISHER : PEOPLE[who];
    this.out.play({ key: noteFor(instrument, this.turn++), gain: instrument === "felt" ? 0.34 : 0.26, ...(semitones !== 0 && { rate: 2 ** (semitones / 12) }) });
  }

  line(mark: LineSound): void {
    switch (mark) {
      case "keys":
        this.out.play({ key: "keys", gain: 0.8 });
        this.out.play({ key: "qanun_D", gain: 0.4, delay: 0.75 });
        break;
      case "tea":
        this.out.play({ key: "tea", gain: 0.8 });
        this.out.play({ key: "oud_D", gain: 0.45, delay: 1.1 });
        break;
      case "sits":
        this.out.play({ key: "chair", gain: 0.7 });
        this.out.play({ key: "breath_out", gain: 0.35, delay: 0.7 });
        break;
      case "company":
        this.out.play({ key: "chair", gain: 0.7, rate: 0.94 });
        this.out.play({ key: "tea", gain: 0.5, delay: 0.9 });
        break;
      case "glasses":
        for (const [i, rate] of [1, 1.06, 0.95].entries()) this.out.play({ key: "tea", gain: 0.5 - i * 0.08, rate, delay: i * 0.75, pan: (i - 1) * 0.3 });
        break;
      case "farewell":
        // Two people walking off to the left, one quick and one slow, until only the water is left.
        for (const { steps, every, rate, first } of [{ steps: 13, every: 0.36, rate: 1.12, first: 0.3 }, { steps: 9, every: 0.52, rate: 0.88, first: 0.5 }]) {
          for (let i = 0; i < steps; i++) {
            const key = `step_stone_${(1 + ((i * 2) % STEP_TAKES)) as 1}` as const;
            this.out.play({ key, gain: 0.32 * (1 - i / steps) ** 1.5, rate, delay: first + i * every, pan: -0.2 - i * 0.05 });
          }
        }
        break;
    }
  }

  /** "May I look?" is not a question like the others. */
  ask(): void {
    this.out.play({ key: "felt_D", gain: 0.6 });
    this.out.play({ key: "felt_A", gain: 0.5, delay: 0.12 });
  }

  offer(who: NeighbourId): void {
    this.out.play(PEOPLE[who].keepsake);
  }

  asleep(who: NeighbourId): void {
    this.townIsAway = true;
    // The picture and the music sink under water here; this is what is left.
    this.out.play({ key: "asleep", gain: 0.8, close: true });
    const { keepsake } = PEOPLE[who];
    this.out.play({ ...keepsake, gain: 0.3, rate: 0.6 * (keepsake.rate ?? 1), delay: 0.5 });
    this.out.ambience({}, 1.6);
  }

  /** Beside them again: at peace when the night is won, and back in the talk when he left it part-way. */
  wake(who: NeighbourId, how: Waking): void {
    this.out.music(how === "won" ? "peace" : `talk_${who}`);
    this.settle(false);
    this.out.play({ key: "breath_in", gain: 0.6 });
    if (how === "won") this.out.play({ key: "breath_out", gain: 0.45, delay: 0.8 });
    else this.out.play({ ...PEOPLE[who].uneasy, gain: 0.45, delay: 0.6 });
  }

  /** What greeted him is also what he hears behind him. */
  leave(who: NeighbourId, onList: boolean): void {
    const { greeting } = PEOPLE[who];
    this.out.play({ ...greeting, gain: greeting.gain! * 0.7 });
    this.arrive(onList);
  }

  /** The list of nights is the banisher's notebook. */
  turnPage(onList: boolean): void {
    this.out.play({ key: "page", gain: 0.6 });
    this.settle(onList);
  }

  /** A scene that is played rather than walked through. It has the town to itself until `arrive` or `settle`. */
  scene(which: "prologue" | "act" | "ending"): void {
    this.townIsAway = true;
    if (which === "ending") {
      this.out.music("ending");
      this.out.ambience(BY_THE_RIVER, 2.5);
      this.out.play({ key: "boat", gain: 0.35, delay: 3, pan: -0.4 });
      return;
    }
    this.out.music("town");
    this.out.ambience(quieter(which === "prologue" ? FROM_AFAR : this.around, 0.6), 2.5);
    // The night begins on one low note, and every act after it on the fifth above.
    this.out.play({ key: "felt_D", gain: 0.5, rate: 0.5 });
    if (which === "act") this.out.play({ key: "felt_A", gain: 0.4, rate: 0.5, delay: 0.6 });
  }
}
