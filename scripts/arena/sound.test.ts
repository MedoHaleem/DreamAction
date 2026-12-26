import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { MIDNIGHT } from "../../src/arena/waves";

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
