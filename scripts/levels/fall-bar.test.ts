// @vitest-environment happy-dom
import { expect, test } from "vitest";
import { fallWords } from "../../src/levels/fallen";
import { createFallBar } from "./fall-bar";

test("shows where he fell and where his best was, and goes when he is up again", () => {
  const at = document.createElement("div");
  const show = createFallBar(at);
  const [far, near] = [{ stage: 0, share: 0.7 }, { stage: 0, share: 0.3 }];
  const mark = at.querySelector("u")!;
  show(fallWords(near, null));
  expect([at.hidden, mark.hidden, at.querySelector("span")!.hidden]).toEqual([false, true, true]);
  show(fallWords(near, far));
  expect([mark.hidden, mark.style.left, at.textContent]).toEqual([false, "70.0%", "30% of the way throughBest: 70%"]);
  show(fallWords(far, near));
  expect([mark.hidden, at.hasAttribute("data-record"), at.querySelector("span")!.textContent]).toEqual([true, true, "Your best try yet"]);
  show(null);
  expect(at.hidden).toBe(true);
});
