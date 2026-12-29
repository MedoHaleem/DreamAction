import { expect, test } from "vitest";
import { train } from "../../../src/levels/places/train";
import { CARS } from "../../../src/levels/places/train-plan";
import { STRIDE } from "../../../src/ui/campaign/town/mesh";
import { place } from "./train";
import { partOf, PIECE, piecesOf } from "./train-loosen";

type Corner = readonly [x: number, y: number, z: number];
const { data } = place.build(train).mesh;
const position = Array.from({ length: (data.length / STRIDE) * 3 }, (_, i) => data[Math.floor(i / 3) * STRIDE + (i % 3)]!);
const triangles = Array.from({ length: position.length / 9 }, (_, t) => [0, 1, 2].map((k): Corner => [position[t * 9 + k * 3]!, position[t * 9 + k * 3 + 1]!, position[t * 9 + k * 3 + 2]!]));
const pieces = piecesOf(position);
const show = (corners: readonly Corner[]): string => corners.map((corner) => corner.map((v) => v.toFixed(2)).join(" ")).join(" | ");

test("no triangle of the train hangs between a part that rolls away and one that stays", () => {
  expect(triangles.filter((corners) => new Set(corners.map(([x, , z]) => partOf(x, z))).size > 1).map(show)).toEqual([]);
});

test("a triangle of the train vanishes whole or not at all", () => {
  expect(triangles.filter((_, t) => new Set(pieces.subarray(t * 3, t * 3 + 3)).size > 1).map(show)).toEqual([]);
  for (const piece of [PIECE.burnt, PIECE.aside]) expect(pieces.filter((one) => one === piece).length).toBeGreaterThan(10_000);
});

test("the bellows before the passenger carriage stay when it has burnt, from the van to its door", () => {
  const [from, to] = [CARS.van[1] + 0.05, CARS.passengers[0] - 0.05];
  const folds = triangles.flatMap((corners, t) => (corners.every(([x, y, z]) => Math.abs(x) < 1.7 && y > -0.01 && z > from && z < to) ? [pieces[t * 3]] : []));
  expect(folds.length).toBeGreaterThan(40);
  expect(new Set(folds)).toEqual(new Set([PIECE.none]));
});
