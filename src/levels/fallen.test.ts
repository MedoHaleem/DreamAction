import { expect, test } from "vitest";
import { fallWords, isFurther, markOf } from "./fallen";
import { LEVELS } from "./index";
import { bring, createWorld } from "./play";

const { train } = LEVELS;
const last = train.parts.length - 1;

test("on the way it counts the metres of the part he fell in", () => {
  const w = createWorld(train, { part: 2 });
  const [from, to] = [train.parts[2]!.at, train.parts[3]!.at];
  w.most = (from + to) / 2;
  expect(markOf(w)).toEqual({ stage: 0, share: 0.5 });
  // Running back does not take from him what he had reached.
  w.s = from;
  expect(markOf(w).share).toBe(0.5);
});

test("before the boss it counts the boss's health, and its second form is further than its first", () => {
  const w = createWorld(train, { part: last });
  const boss = bring(w, { who: "stoker", x: w.hero.x, y: w.hero.y, z: w.hero.z + 6 }, "stoker");
  boss.health *= 0.25;
  const first = markOf(w);
  expect(first).toMatchObject({ stage: 1, boss: "The Stoker" });
  expect(first.share).toBeCloseTo(0.75);
  boss.own.form = 1;
  const second = markOf(w);
  expect(second).toMatchObject({ stage: 2, boss: "The Uncoupled Engine" });
  expect(isFurther(second, first)).toBe(true);
});

test("the first fall has nothing to be measured by", () => {
  expect(fallWords({ stage: 0, share: 0.624 }, null)).toEqual({ said: "62% of the way through", share: 0.624, best: null, record: false });
});

test("a better try is a record, a worse one shows where the best was", () => {
  const [far, near] = [{ stage: 0, share: 0.7 }, { stage: 0, share: 0.3 }];
  expect(fallWords(far, near)).toMatchObject({ best: null, record: true });
  expect(fallWords(near, far)).toMatchObject({ best: { said: "Best: 70%", share: 0.7 }, record: false });
});

test("a best at the boss stands at the end of the way to it", () => {
  const words = fallWords({ stage: 0, share: 0.4 }, { stage: 1, share: 0.88, boss: "The Toll" });
  expect(words.best).toEqual({ said: "Best: The Toll: 12% health left", share: 1 });
});

test("nothing is called done that was not", () => {
  expect(fallWords({ stage: 1, share: 0.999, boss: "The Toll" }, null).said).toBe("The Toll: 1% health left");
  expect(fallWords({ stage: 0, share: 1 }, null).said).toBe("99% of the way through");
});
