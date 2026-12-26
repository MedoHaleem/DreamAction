import { describe, expect, it } from "vitest";
import { arrives, createRack, follow, type Held } from "./rounds";
import { burn, createWicks } from "./wicks";

const held = (own: Partial<Held> = {}): Held => ({ weapon: "lamplighter", upgraded: false, shots: 6, most: 6, loading: null, ...own });

describe("the rack of ammunition", () => {
  it("tells which round was fired, from the last one on", () => {
    const rack = createRack();
    follow(rack, held(), 0.1);
    expect(follow(rack, held({ shots: 5 }), 0.1)).toEqual({ fired: [5], loaded: [] });
    expect(follow(rack, held({ shots: 5 }), 0.1)).toEqual({ fired: [], loaded: [] });
    // A slow picture can hold two shots.
    expect(follow(rack, held({ shots: 3 }), 0.1).fired).toEqual([3, 4]);
    expect(rack.rounds.map(({ full }) => full)).toEqual([true, true, true, false, false, false]);
  });
  it("shows another weapon as it is, without firing or loading anything", () => {
    const rack = createRack();
    follow(rack, held(), 0.1);
    expect(follow(rack, held({ weapon: "crescent", shots: 1, most: 2 }), 0.1)).toEqual({ fired: [], loaded: [] });
    expect(rack.rounds.map(({ full }) => full)).toEqual([true, false]);
    expect(follow(rack, held({ weapon: "crescent", upgraded: true, shots: 4, most: 4 }), 0.1)).toEqual({ fired: [], loaded: [] });
    expect(rack.up).toBe(0);
  });
  it("tells which were loaded", () => {
    const rack = createRack();
    follow(rack, held({ shots: 4 }), 0.1);
    expect(follow(rack, held(), 0.1)).toEqual({ fired: [], loaded: [4, 5] });
  });
  it("slides the missing rounds in one after another, all before the weapon is ready", () => {
    const at = (loading: number | null): number[] => Array.from({ length: 6 }, (_, i) => arrives(i, held({ shots: 2, loading })));
    expect(at(null)).toEqual([0, 0, 0, 0, 0, 0]);
    expect(at(0)).toEqual([0, 0, 0, 0, 0, 0]);
    const half = at(0.4);
    expect(half.slice(0, 2)).toEqual([0, 0]);
    expect(half[2]).toBe(1);
    expect(half[5]).toBe(0);
    expect(at(0.95).slice(2)).toEqual([1, 1, 1, 1]);
  });
});

describe("the candles", () => {
  it("light one by one and fill in between", () => {
    const wicks = createWicks(3);
    expect(burn(wicks, 1.4, 0.1)).toEqual({ lit: [0], out: [] });
    expect(wicks.map(({ full }) => Number(full.toFixed(3)))).toEqual([1, 0.4, 0]);
    expect(burn(wicks, 3, 0.1)).toEqual({ lit: [1, 2], out: [] });
  });
  it("go out from the last on, as many as the card costs", () => {
    const wicks = createWicks(3);
    burn(wicks, 3, 0.1);
    expect(burn(wicks, 1, 0.1).out).toEqual([2, 1]);
    // What was left over fills the candle that went out.
    burn(wicks, 2.5, 0.1);
    expect(burn(wicks, 1.5, 0.1).out).toEqual([1]);
    expect(wicks[1]).toMatchObject({ lit: false, full: 0.5, since: 0 });
  });
  it("burn whenever the rules would let the card be played", () => {
    const wicks = createWicks(3);
    burn(wicks, 1 - 5e-7, 0.1);
    expect(wicks[0]!.lit).toBe(true);
  });
});
